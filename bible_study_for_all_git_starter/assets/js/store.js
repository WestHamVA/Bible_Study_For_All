/* Bible Study For All v0.2.0 — Storage Facade (window.BSFA_Store)
 * Zero-dependency localStorage wrapper with safe quota pruning, change
 * subscriptions, CustomEvent dispatch, and non-destructive schema migration.
 */
(function (root) {
  'use strict';

  const SCHEMA_VER_KEY = 'bsfa_schema_ver';
  const CURRENT_SCHEMA_VER = '2';

  const EXPENDABLE_EXACT_KEYS = new Set(['bsfa_scroll_pos_v1']);
  const EXPENDABLE_PREFIXES = ['bsfa_bible_cache_', 'bsfa_esv_cache_'];

  const listeners = new Set();

  function getStorage() {
    try {
      return root && root.localStorage ? root.localStorage : null;
    } catch (_) {
      return null;
    }
  }

  function isQuotaError(err) {
    if (!err) return false;
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }

  function isExpendableKey(key) {
    if (typeof key !== 'string') return false;
    if (EXPENDABLE_EXACT_KEYS.has(key)) return true;
    for (let i = 0; i < EXPENDABLE_PREFIXES.length; i++) {
      if (key.startsWith(EXPENDABLE_PREFIXES[i])) return true;
    }
    return false;
  }

  function isKoLang() {
    try {
      const ds = root && root.document && root.document.documentElement && root.document.documentElement.dataset;
      if (ds && ds.lang) return ds.lang === 'km';
      const ls = getStorage();
      if (ls) return (ls.getItem('bsfa_lang') || 'km') === 'km';
    } catch (_) {}
    return true;
  }

  function emitChange(key, op) {
    listeners.forEach((fn) => {
      try {
        fn({ key, op });
      } catch (_) {}
    });
    try {
      if (root && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
        root.dispatchEvent(new root.CustomEvent('bsfa:store-change', { detail: { key, op } }));
      }
    } catch (_) {}
  }

  function notifyQuotaExceeded(key, op, err) {
    const isKo = isKoLang();
    const message = isKo
      ? '저장 공간이 부족합니다. 기존 노트와 북마크는 보호되며, 불필요한 캐시를 정리해 주세요.'
      : 'Storage is full. Your notes and bookmarks are protected—please clear unused cache or back up your notes.';
    try {
      if (root && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
        root.dispatchEvent(
          new root.CustomEvent('bsfa:storage-quota', {
            detail: { key, op, message, error: err ? String(err.name || err.message || err) : 'QuotaExceededError' }
          })
        );
      }
    } catch (_) {}
    try {
      if (root && typeof root.showToast === 'function') {
        root.showToast(message);
      }
    } catch (_) {}
  }

  function pruneExpendableCaches() {
    const ls = getStorage();
    if (!ls) return 0;
    const toRemove = [];
    try {
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (isExpendableKey(k)) {
          toRemove.push(k);
        }
      }
    } catch (_) {
      return 0;
    }
    let removed = 0;
    for (let i = 0; i < toRemove.length; i++) {
      try {
        ls.removeItem(toRemove[i]);
        removed++;
      } catch (_) {}
    }
    return removed;
  }

  function get(key, fallback = null) {
    const ls = getStorage();
    if (!ls) return fallback;
    try {
      const val = ls.getItem(key);
      return val === null ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }

  function getJSON(key, fallback = null) {
    const raw = get(key, null);
    if (raw === null) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function set(key, value) {
    const ls = getStorage();
    if (!ls) return false;
    const strVal = typeof value === 'string' ? value : String(value);
    try {
      ls.setItem(key, strVal);
      emitChange(key, 'set');
      return true;
    } catch (err) {
      if (!isQuotaError(err)) {
        return false;
      }
      // Prune only expendable cache keys, never user notes/bookmarks/progress
      pruneExpendableCaches();
      try {
        ls.setItem(key, strVal);
        emitChange(key, 'set');
        return true;
      } catch (retryErr) {
        notifyQuotaExceeded(key, 'set', retryErr);
        return false;
      }
    }
  }

  function setJSON(key, value) {
    let serialized;
    try {
      serialized = JSON.stringify(value);
    } catch (_) {
      return false;
    }
    return set(key, serialized);
  }

  function remove(key) {
    const ls = getStorage();
    if (!ls) return false;
    try {
      ls.removeItem(key);
      emitChange(key, 'remove');
      return true;
    } catch (_) {
      return false;
    }
  }

  function keys(prefix) {
    const ls = getStorage();
    if (!ls) return [];
    const out = [];
    const hasPrefix = typeof prefix === 'string' && prefix.length > 0;
    try {
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i);
        if (k !== null && (!hasPrefix || k.startsWith(prefix))) {
          out.push(k);
        }
      }
    } catch (_) {}
    return out;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return function () {
      listeners.delete(fn);
    };
  }

  function unsubscribe(fn) {
    listeners.delete(fn);
  }

  function migrateIfNeeded() {
    const ls = getStorage();
    if (!ls) return { migrated: false, schemaVer: CURRENT_SCHEMA_VER };

    const existingVer = get(SCHEMA_VER_KEY, null);
    let mergedBookmarks = false;

    // Non-destructive bookmark merge: bsfa_bookmarks_v1 -> bsfa_bookmarks
    const legacyBm = getJSON('bsfa_bookmarks_v1', null);
    if (Array.isArray(legacyBm) && legacyBm.length > 0) {
      const primaryBm = getJSON('bsfa_bookmarks', []);
      const baseList = Array.isArray(primaryBm) ? primaryBm : [];
      const seen = new Set(baseList);
      let added = false;
      for (let i = 0; i < legacyBm.length; i++) {
        const item = legacyBm[i];
        if (!seen.has(item)) {
          seen.add(item);
          added = true;
        }
      }
      if (added || !Array.isArray(primaryBm)) {
        setJSON('bsfa_bookmarks', Array.from(seen));
        mergedBookmarks = true;
      }
    }

    // Preserve all bsfa_notes_v2, qt_*, bsfa_progress_v1 keys untouched.
    if (existingVer !== CURRENT_SCHEMA_VER) {
      set(SCHEMA_VER_KEY, CURRENT_SCHEMA_VER);
      return { migrated: true, schemaVer: CURRENT_SCHEMA_VER, mergedBookmarks };
    }

    return { migrated: false, schemaVer: CURRENT_SCHEMA_VER, mergedBookmarks };
  }

  const BSFA_Store = {
    SCHEMA_VER: CURRENT_SCHEMA_VER,
    get,
    getJSON,
    set,
    setJSON,
    remove,
    keys,
    subscribe,
    unsubscribe,
    pruneExpendableCaches,
    migrateIfNeeded
  };

  root.BSFA_Store = BSFA_Store;

  try {
    migrateIfNeeded();
  } catch (_) {}
})(typeof window !== 'undefined' ? window : globalThis);
