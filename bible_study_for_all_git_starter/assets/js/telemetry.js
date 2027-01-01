// =========================================================================
// v0.2.4: Privacy-Safe Zero-PII Anonymous Client Telemetry Ping
// Endpoint: POST https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/telemetry/ping
// Payload:  { session_token, device_type, display_mode, lang, route } — ZERO PII
// =========================================================================
(function initBsfaTelemetryModule() {
  'use strict';

  const LEGACY_DEVICE_ID_KEY = 'bsfa_device_id';
  const ANON_DEVICE_TOKEN_KEY = 'bsfa_anon_tok';
  const OPTOUT_KEY = 'bsfa_telemetry_optout';
  const DEFAULT_PING_ENDPOINT = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/telemetry/ping';
  const GLOBAL_THROTTLE_MS = 30 * 1000;
  const SAME_ROUTE_THROTTLE_MS = 5 * 60 * 1000;

  function generateUuidV4() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (_) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : ((r & 0x3) | 0x8);
      return v.toString(16);
    });
  }

  function getUtcDateStamp(nowMs) {
    const d = new Date(Number(nowMs) || Date.now());
    return d.toISOString().slice(0, 10);
  }

  function isLocalHost(hostname) {
    return /^(127\.0\.0\.1|localhost|\[::1\]|)$/i.test(String(hostname || '').trim());
  }

  function detectDeviceType(uaStr, widthPx, maxTouchPoints) {
    const ua = String(uaStr || '');
    const w = Number(widthPx) || 0;
    const touch = Number(maxTouchPoints) || 0;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
    if (/Macintosh/i.test(ua) && touch > 1) return 'tablet';
    if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'tablet';
    if (/Mobi|iPhone|iPod|Android.*Mobile/i.test(ua)) return 'mobile';
    if (w > 0 && w < 640) return 'mobile';
    if (w >= 640 && w <= 1024 && touch > 0) return 'tablet';
    return 'desktop';
  }

  function detectDisplayMode() {
    try {
      const isStandaloneMedia = Boolean(
        typeof window !== 'undefined' &&
        window.matchMedia && (
          window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches ||
          window.matchMedia('(display-mode: window-controls-overlay)').matches
        )
      );
      const isIosStandalone = Boolean(
        typeof window !== 'undefined' &&
        window.navigator &&
        window.navigator.standalone === true
      );
      const isAndroidTwa = Boolean(
        typeof document !== 'undefined' &&
        typeof document.referrer === 'string' &&
        document.referrer.startsWith('android-app://')
      );
      const isCapacitor = Boolean(
        typeof window !== 'undefined' &&
        window.Capacitor &&
        typeof window.Capacitor.isNativePlatform === 'function' &&
        window.Capacitor.isNativePlatform()
      );
      return (isStandaloneMedia || isIosStandalone || isAndroidTwa || isCapacitor) ? 'pwa' : 'browser';
    } catch (_) {
      return 'browser';
    }
  }

  function normalizeRoute(pathname, search) {
    try {
      const params = new URLSearchParams(String(search || ''));
      const id = params.get('id');
      if (id && /^[a-z0-9_-]{2,80}$/i.test(id)) {
        return `/reader/${id}`;
      }
      const qt = params.get('qt');
      if (qt && /^[a-z0-9_-]{2,40}$/i.test(qt)) {
        return `/qt/${qt}`;
      }
    } catch (_) {}
    let cleanPath = String(pathname || '/').replace(/^\/Bible_Study_For_All/i, '') || '/';
    cleanPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
    const lower = cleanPath.toLowerCase();
    if (lower === '/' || lower === '/index.html' || lower === '/indexhtml' || lower === '/index.htm' || lower === '') {
      return '/';
    }
    return cleanPath;
  }

  function shouldThrottle(tracker, route, nowMs) {
    const t = tracker || { lastSentAt: 0, lastRoute: '', lastRouteAt: 0 };
    const now = Number(nowMs) || Date.now();
    if (t.lastSentAt > 0 && (now - t.lastSentAt) < GLOBAL_THROTTLE_MS) return true;
    if (t.lastRoute === route && t.lastRouteAt > 0 && (now - t.lastRouteAt) < SAME_ROUTE_THROTTLE_MS) return true;
    return false;
  }

  const api = {
    generateUuidV4,
    getUtcDateStamp,
    isLocalHost,
    detectDeviceType,
    detectDisplayMode,
    normalizeRoute,
    shouldThrottle,
    GLOBAL_THROTTLE_MS,
    SAME_ROUTE_THROTTLE_MS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Eliminate any legacy persistent cross-day device ID immediately on init
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LEGACY_DEVICE_ID_KEY);
    }
  } catch (_) {}

  // v0.2.7 Owner Exclude toggle via /?notrack=1 (enable) or /?notrack=0 (disable)
  try {
    if (typeof location !== 'undefined' && location.search) {
      const params = new URLSearchParams(location.search);
      const nt = params.get('notrack');
      if (nt === '1' || nt === 'true') {
        localStorage.setItem(OPTOUT_KEY, '1');
        params.delete('notrack');
        const clean = location.pathname + (params.toString() ? `?${params.toString()}` : '') + (location.hash || '');
        if (typeof history !== 'undefined' && history.replaceState) history.replaceState(history.state, '', clean);
        setTimeout(() => {
          if (typeof showToast === 'function') {
            const isKo = (typeof state !== 'undefined' && state && state.lang === 'km');
            showToast(isKo ? '✓ 이 기기는 통계 집계에서 제외되었습니다 (Owner Mode)' : '✓ This device is now excluded from analytics (Owner Mode)');
          }
        }, 600);
      } else if (nt === '0' || nt === 'false') {
        localStorage.removeItem(OPTOUT_KEY);
        params.delete('notrack');
        const clean = location.pathname + (params.toString() ? `?${params.toString()}` : '') + (location.hash || '');
        if (typeof history !== 'undefined' && history.replaceState) history.replaceState(history.state, '', clean);
        setTimeout(() => {
          if (typeof showToast === 'function') {
            const isKo = (typeof state !== 'undefined' && state && state.lang === 'km');
            showToast(isKo ? '✓ 이 기기의 익명 통계 집계가 다시 활성화되었습니다' : '✓ Anonymous analytics re-enabled on this device');
          }
        }, 600);
      }
    }
  } catch (_) {}

  function isTelemetryOptedOut() {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(OPTOUT_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  const tracker = { lastSentAt: 0, lastRoute: '', lastRouteAt: 0 };
  let memoryAnonToken = '';

  function getOrCreateSessionToken() {
    try {
      const existing = localStorage.getItem(ANON_DEVICE_TOKEN_KEY);
      if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
        return existing;
      }
      const token = generateUuidV4();
      localStorage.setItem(ANON_DEVICE_TOKEN_KEY, token);
      return token;
    } catch (_) {
      if (!memoryAnonToken) memoryAnonToken = generateUuidV4();
      return memoryAnonToken;
    }
  }

  function sendTelemetryPing(explicitRoute) {
    try {
      if (isTelemetryOptedOut()) return false;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
      if (typeof location !== 'undefined' && isLocalHost(location.hostname)) return false;
      if (typeof fetch !== 'function') return false;

      const route = explicitRoute
        ? normalizeRoute(String(explicitRoute).slice(0, 100), '')
        : normalizeRoute(location.pathname, location.search);
      const now = Date.now();
      if (shouldThrottle(tracker, route, now)) return false;

      const lang = (typeof state !== 'undefined' && state && state.lang === 'em') ? 'em' : 'km';
      const deviceType = detectDeviceType(
        navigator.userAgent,
        window.innerWidth,
        navigator.maxTouchPoints
      );
      const displayMode = detectDisplayMode();

      tracker.lastSentAt = now;
      tracker.lastRoute = route;
      tracker.lastRouteAt = now;

      const endpoint = (typeof window.BSFA_TELEMETRY_ENDPOINT === 'string' && window.BSFA_TELEMETRY_ENDPOINT)
        ? window.BSFA_TELEMETRY_ENDPOINT
        : DEFAULT_PING_ENDPOINT;

      // Zero-PII payload: ONLY session_token, device_type, display_mode, lang, route
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_token: getOrCreateSessionToken(),
          device_type: deviceType,
          display_mode: displayMode,
          lang,
          route
        }),
        keepalive: true
      }).catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  window.BSFATelemetry = Object.assign({}, api, { ping: sendTelemetryPing, isOptedOut: isTelemetryOptedOut });

  // Send initial pageview ping gently after boot settles
  if (document.readyState === 'complete') {
    setTimeout(() => sendTelemetryPing(), 1200);
  } else {
    window.addEventListener('load', () => setTimeout(() => sendTelemetryPing(), 1200), { once: true });
  }
  window.addEventListener('popstate', () => setTimeout(() => sendTelemetryPing(), 300));

  // v0.1.3+ Zero-PII Foreground On-Screen Time Tracker (flushes on tab hide / pagehide)
  let visibleSince = (typeof document !== 'undefined' && document.visibilityState === 'visible') ? Date.now() : 0;
  let accumulatedMs = 0;

  function flushOnscreenTime() {
    try {
      if (visibleSince > 0) {
        accumulatedMs += Math.max(0, Date.now() - visibleSince);
        visibleSince = 0;
      }
      const activeSec = Math.min(3600, Math.round(accumulatedMs / 1000));
      if (activeSec < 5) return;
      accumulatedMs = 0;
      if (isTelemetryOptedOut()) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (typeof location !== 'undefined' && isLocalHost(location.hostname)) return;

      const endpoint = (typeof window.BSFA_TELEMETRY_ENDPOINT === 'string' && window.BSFA_TELEMETRY_ENDPOINT)
        ? window.BSFA_TELEMETRY_ENDPOINT
        : DEFAULT_PING_ENDPOINT;

      const payload = JSON.stringify({
        session_token: getOrCreateSessionToken(),
        device_type: detectDeviceType(navigator.userAgent, window.innerWidth, navigator.maxTouchPoints),
        display_mode: detectDisplayMode(),
        lang: (typeof state !== 'undefined' && state && state.lang === 'em') ? 'em' : 'km',
        route: normalizeRoute(location.pathname, location.search),
        event: 'engagement',
        active_sec: activeSec
      });

      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(endpoint, blob);
      } else if (typeof fetch === 'function') {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
          mode: 'cors'
        }).catch(() => {});
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      visibleSince = Date.now();
    } else {
      flushOnscreenTime();
    }
  });
  window.addEventListener('pagehide', flushOnscreenTime);
})();
