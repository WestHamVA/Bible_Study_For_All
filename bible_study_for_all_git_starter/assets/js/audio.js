// =========================================================================
// v1.7.2 Hot Patch: Holy Bible Drawer Read-Aloud (개역한글 / KJV / 한·영)
// + Zero-Gap Look-Ahead Neural TTS Prefetching & Bounded MP3 Blob Cache
// (Removed from study guide HTML reader; scoped strictly to #bible-drawer-backdrop)
// =========================================================================
(function initBsfaBibleAudioModule() {
  'use strict';

  const AUDIO_RATE_KEY = 'bsfa_audio_rate';
  const SUPPORTED_RATES = [1.0, 1.25];
  const MAX_CHUNK_CHARS = 180;
  const MAX_BLOB_CACHE_ENTRIES = 32;
  const PREFETCH_AHEAD_COUNT = 2;
  const TTS_TIMEOUT_MS = 6500;
  const DEFAULT_TTS_ENDPOINT = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev/api/tts';

  function isSpeechSupported(win) {
    try {
      return Boolean(
        win &&
        'speechSynthesis' in win &&
        win.speechSynthesis &&
        typeof win.SpeechSynthesisUtterance === 'function'
      );
    } catch (_) {
      return false;
    }
  }

  function detectAppleMobile(nav) {
    try {
      const n = nav || (typeof navigator !== 'undefined' ? navigator : null);
      if (!n) return false;
      const ua = String(n.userAgent || '');
      if (/iPad|iPhone|iPod/i.test(ua)) return true;
      return n.platform === 'MacIntel' && Number(n.maxTouchPoints || 0) > 1;
    } catch (_) {
      return false;
    }
  }

  function getSpeechLang(langKey) {
    return langKey === 'km' ? 'ko-KR' : 'en-US';
  }

  function normalizeAudioRate(val) {
    const n = Number(val);
    return n === 1.25 ? 1.25 : 1.0;
  }

  function nextAudioRate(currentRate) {
    return normalizeAudioRate(currentRate) === 1.0 ? 1.25 : 1.0;
  }

  function isNaturalVoiceName(name) {
    return /(premium|enhanced|siri|natural|neural|wavenet|studio|google)/i.test(String(name || ''));
  }

  function selectBestVoice(voices, langCode, opts) {
    if (!Array.isArray(voices) || !voices.length) return null;
    const target = String(langCode || 'en-US').toLowerCase();
    const prefix = target.split('-')[0];
    const norm = (v) => String((v && v.lang) || '').toLowerCase().replace('_', '-');
    const online = opts && typeof opts.online === 'boolean'
      ? opts.online
      : (typeof navigator === 'undefined' || navigator.onLine !== false);
    const isAppleMob = Boolean(opts && opts.isAppleMobile);

    const matching = voices.filter((v) => {
      const nl = norm(v);
      return nl === target || nl.startsWith(prefix);
    });
    if (!matching.length) return null;

    const pool = (!online && matching.some((v) => v && v.localService === true))
      ? matching.filter((v) => v && v.localService === true)
      : matching;

    const score = (v) => {
      let s = 0;
      const nl = norm(v);
      const name = String((v && v.name) || '');
      const natural = isNaturalVoiceName(name);
      if (nl === target) s += 30;
      else s += 15;
      if (natural && (online || v.localService === true)) s += 100;
      if (/premium|enhanced|siri/i.test(name)) s += 25;
      if (/neural|natural|wavenet/i.test(name)) s += 20;
      if (v && v.default === true) s += 40;
      if (!online && v && v.localService === true) s += 50;
      if (online && !natural && v && v.localService === true) s += 5;
      return s;
    };

    const ranked = [...pool].sort((a, b) => score(b) - score(a));
    const best = ranked[0] || null;
    if (!best) return null;
    if (isAppleMob && !isNaturalVoiceName(best.name) && best.default !== true) return null;
    return best;
  }

  function hasMatchingVoice(voices, langCode) {
    if (!Array.isArray(voices) || voices.length === 0) return true;
    const target = String(langCode || 'en-US').toLowerCase();
    const prefix = target.split('-')[0];
    return voices.some((v) => {
      const nl = String((v && v.lang) || '').toLowerCase().replace('_', '-');
      return nl === target || nl.startsWith(prefix);
    });
  }

  function cleanSpokenText(raw) {
    return String(raw || '')
      .replace(/[✦📖💡🙏🔥✨›▾▸◀▶■🔊⏸⏮•·]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function chunkTextBySentence(text, maxLen = MAX_CHUNK_CHARS) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];

    const sentences = clean.split(/(?<=[.!?。？！])\s+/).filter(Boolean);
    const chunks = [];
    let buf = '';

    const flushLongPiece = (piece) => {
      let rem = piece.trim();
      while (rem.length > maxLen) {
        let cut = rem.lastIndexOf(' ', maxLen);
        if (cut < Math.floor(maxLen * 0.4)) cut = maxLen;
        chunks.push(rem.slice(0, cut).trim());
        rem = rem.slice(cut).trim();
      }
      if (rem) chunks.push(rem);
    };

    for (const s of sentences) {
      const sent = s.trim();
      if (!sent) continue;
      if (!buf) {
        if (sent.length > maxLen) flushLongPiece(sent);
        else buf = sent;
      } else if (buf.length + 1 + sent.length <= maxLen) {
        buf = `${buf} ${sent}`;
      } else {
        chunks.push(buf);
        buf = '';
        if (sent.length > maxLen) flushLongPiece(sent);
        else buf = sent;
      }
    }
    if (buf) chunks.push(buf);
    return chunks.length ? chunks : [clean];
  }

  const api = {
    isSpeechSupported,
    detectAppleMobile,
    getSpeechLang,
    normalizeAudioRate,
    nextAudioRate,
    isNaturalVoiceName,
    selectBestVoice,
    hasMatchingVoice,
    cleanSpokenText,
    chunkTextBySentence,
    SUPPORTED_RATES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Bounded LRU MP3 Blob URL cache so look-ahead prefetching eliminates inter-verse gaps
  const ttsBlobCache = new Map(); // key: `${langCode}|${rate}|${text}` -> { blobUrl, blob }
  const ttsInflight = new Map();  // key -> Promise<string|null>

  function makeTtsCacheKey(langCode, rate, text) {
    return `${langCode}|${normalizeAudioRate(rate)}|${text}`;
  }

  function getCachedBlobUrl(key) {
    const entry = ttsBlobCache.get(key);
    if (!entry) return null;
    // Refresh LRU order
    ttsBlobCache.delete(key);
    ttsBlobCache.set(key, entry);
    return entry.blobUrl;
  }

  function putCachedBlob(key, blob) {
    if (ttsBlobCache.has(key)) {
      const old = ttsBlobCache.get(key);
      if (old && old.blobUrl) {
        try { URL.revokeObjectURL(old.blobUrl); } catch (_) {}
      }
      ttsBlobCache.delete(key);
    }
    while (ttsBlobCache.size >= MAX_BLOB_CACHE_ENTRIES) {
      const oldestKey = ttsBlobCache.keys().next().value;
      const oldest = ttsBlobCache.get(oldestKey);
      if (oldest && oldest.blobUrl) {
        try { URL.revokeObjectURL(oldest.blobUrl); } catch (_) {}
      }
      ttsBlobCache.delete(oldestKey);
    }
    const blobUrl = URL.createObjectURL(blob);
    ttsBlobCache.set(key, { blobUrl, blob });
    return blobUrl;
  }

  const bibleAudio = {
    playing: false,
    paused: false,
    rate: (() => {
      try { return normalizeAudioRate(localStorage.getItem(AUDIO_RATE_KEY)); } catch (_) { return 1.0; }
    })(),
    parallelVoiceLang: null, // null -> follows state.lang ('km' or 'em')
    verses: [],              // [{ verseNum, el, textKm, textEm, playBtn }]
    verseIndex: 0,
    chunkIndex: 0,
    runToken: 0,
    activeEl: null,
    currentUtterance: null,
    pendingSpeakTimer: null,
    watchdogTimer: null,
    voices: [],
    neuralAvailable: null,
    htmlAudio: null,
    styleInjected: false,
    barInjected: false
  };

  function getUiLang() {
    return (typeof state !== 'undefined' && state && state.lang === 'km') ? 'km' : 'em';
  }

  function getActiveBibleView() {
    if (typeof bibleState !== 'undefined' && bibleState && bibleState.view) {
      return bibleState.view; // 'km' | 'em' | 'parallel'
    }
    const activeTab = document.querySelector('#bible-drawer-backdrop [data-bible-view].active');
    return activeTab ? activeTab.dataset.bibleView : getUiLang();
  }

  function getSpokenBibleLangKey() {
    const view = getActiveBibleView();
    if (view === 'km') return 'km';
    if (view === 'em') return 'em';
    return bibleAudio.parallelVoiceLang || getUiLang();
  }

  function getTtsEndpoint() {
    return (typeof window.BSFA_TTS_ENDPOINT === 'string' && window.BSFA_TTS_ENDPOINT)
      ? window.BSFA_TTS_ENDPOINT
      : DEFAULT_TTS_ENDPOINT;
  }

  function ensureHtmlAudio() {
    if (!bibleAudio.htmlAudio && typeof Audio === 'function') {
      const a = new Audio();
      a.preload = 'auto';
      a.playsInline = true;
      bibleAudio.htmlAudio = a;
    }
    return bibleAudio.htmlAudio;
  }

  function clearTimers() {
    if (bibleAudio.pendingSpeakTimer !== null) {
      clearTimeout(bibleAudio.pendingSpeakTimer);
      bibleAudio.pendingSpeakTimer = null;
    }
    if (bibleAudio.watchdogTimer !== null) {
      clearTimeout(bibleAudio.watchdogTimer);
      bibleAudio.watchdogTimer = null;
    }
  }

  function clearActiveHighlight() {
    if (bibleAudio.activeEl) {
      bibleAudio.activeEl.classList.remove('bible-verse-reading');
      bibleAudio.activeEl = null;
    }
  }

  function setActiveHighlight(el) {
    clearActiveHighlight();
    if (!el) return;
    bibleAudio.activeEl = el;
    el.classList.add('bible-verse-reading');
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {}
  }

  function refreshVoices() {
    if (!isSpeechSupported(window)) return;
    try {
      const list = window.speechSynthesis.getVoices();
      if (Array.isArray(list)) bibleAudio.voices = list;
    } catch (_) {}
  }

  function injectBibleAudioStyles() {
    if (bibleAudio.styleInjected || document.getElementById('bsfa-bible-audio-styles')) return;
    bibleAudio.styleInjected = true;
    const style = document.createElement('style');
    style.id = 'bsfa-bible-audio-styles';
    style.textContent = `
      .bible-audio-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
        padding: 7px 10px;
        border-radius: 12px;
        background: var(--surface-alt);
        border: 1px solid var(--border);
      }
      .bible-audio-bar.hidden {
        display: none !important;
      }
      .bible-audio-left {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .bible-audio-main-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 1px solid var(--accent);
        background: var(--accent);
        color: #fff;
        border-radius: 999px;
        padding: 5px 12px;
        font-family: var(--font-sans);
        font-size: 0.78rem;
        font-weight: 700;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
        transition: opacity 0.15s ease, transform 0.1s ease;
      }
      [data-theme="dark"] .bible-audio-main-btn {
        color: #141210;
      }
      .bible-audio-main-btn:active {
        transform: scale(0.97);
      }
      .bible-audio-main-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .bible-audio-status {
        font-size: 0.74rem;
        font-weight: 700;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bible-audio-controls {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .bible-audio-ctl {
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        border-radius: 999px;
        padding: 4px 8px;
        min-width: 28px;
        font-family: var(--font-sans);
        font-size: 0.74rem;
        font-weight: 700;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
      }
      .bible-audio-ctl:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .bible-audio-ctl.active {
        background: var(--accent-soft);
        border-color: var(--accent);
        color: var(--accent);
      }
      .bible-verse-play-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid transparent;
        background: transparent;
        color: var(--text-muted);
        border-radius: 999px;
        padding: 1px 6px;
        margin-left: 6px;
        font-size: 0.72rem;
        line-height: 1.2;
        cursor: pointer;
        opacity: 0.72;
        vertical-align: middle;
        transition: opacity 0.15s ease, background 0.15s ease, color 0.15s ease;
      }
      .bible-verse-play-btn:hover,
      .bible-verse-reading .bible-verse-play-btn {
        opacity: 1;
        background: var(--accent-soft);
        border-color: var(--border);
        color: var(--accent);
      }
      .bible-verse-reading {
        background: rgba(180, 134, 42, 0.14) !important;
        border-left: 3px solid var(--accent) !important;
        padding-left: 8px !important;
        border-radius: 6px;
        transition: background 0.18s ease;
      }
      [data-theme="dark"] .bible-verse-reading {
        background: rgba(212, 163, 115, 0.18) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureBibleAudioBar() {
    if (bibleAudio.barInjected && document.getElementById('bible-audio-bar')) {
      return document.getElementById('bible-audio-bar');
    }
    const drawerHead = document.querySelector('#bible-drawer-backdrop .bible-drawer-head');
    if (!drawerHead) return null;

    injectBibleAudioStyles();

    const bar = document.createElement('div');
    bar.id = 'bible-audio-bar';
    bar.className = 'bible-audio-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Bible Audio Read-Aloud');
    bar.innerHTML = `
      <div class="bible-audio-left">
        <button type="button" class="bible-audio-main-btn" id="btn-bible-audio-play">🔊 듣기</button>
        <span class="bible-audio-status" id="bible-audio-progress"></span>
      </div>
      <div class="bible-audio-controls">
        <button type="button" class="bible-audio-ctl hidden" id="btn-bible-audio-lang" title="Switch Read-Aloud Language">한</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-audio-restart" title="Restart chapter">⏮</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-audio-prev" title="Previous verse">‹</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-audio-next" title="Next verse">›</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-audio-speed" title="Playback speed">1.0x</button>
        <button type="button" class="bible-audio-ctl hidden" id="btn-bible-audio-stop" title="Stop audio">■</button>
      </div>
    `;
    drawerHead.appendChild(bar);
    bibleAudio.barInjected = true;

    document.getElementById('btn-bible-audio-play')?.addEventListener('click', toggleBibleAudio);
    document.getElementById('btn-bible-audio-restart')?.addEventListener('click', restartBibleChapter);
    document.getElementById('btn-bible-audio-prev')?.addEventListener('click', () => skipBibleVerse(-1));
    document.getElementById('btn-bible-audio-next')?.addEventListener('click', () => skipBibleVerse(1));
    document.getElementById('btn-bible-audio-speed')?.addEventListener('click', cycleBibleAudioRate);
    document.getElementById('btn-bible-audio-stop')?.addEventListener('click', stopBibleAudio);
    document.getElementById('btn-bible-audio-lang')?.addEventListener('click', toggleParallelVoiceLang);

    return bar;
  }

  function extractVerseTextFromRow(rowEl, verseNum) {
    const view = getActiveBibleView();
    const clone = rowEl.cloneNode(true);
    clone.querySelectorAll('.bible-verse-play-btn, button, script, style').forEach((n) => n.remove());

    if (view === 'parallel') {
      const koNode = clone.querySelector('[data-lang="km"], .verse-km, .bible-km');
      const enNode = clone.querySelector('[data-lang="em"], .verse-em, .bible-em');
      let textKm = koNode ? cleanSpokenText(koNode.textContent) : '';
      let textEm = enNode ? cleanSpokenText(enNode.textContent) : '';
      if (!textKm || !textEm) {
        const blocks = Array.from(clone.querySelectorAll('div, p, span'))
          .map((n) => cleanSpokenText(n.textContent))
          .filter((t) => t && t !== String(verseNum));
        if (!textKm && blocks[0]) textKm = blocks[0];
        if (!textEm && blocks[1]) textEm = blocks[1];
      }
      const stripLeadNum = (t) => t.replace(new RegExp(`^${verseNum}\\s*[.:)]?\\s*`), '').trim();
      return {
        textKm: stripLeadNum(textKm),
        textEm: stripLeadNum(textEm)
      };
    }

    // Remove leading verse number badge if present
    clone.querySelectorAll('.verse-num, .bible-verse-num, sup').forEach((n) => n.remove());
    const raw = cleanSpokenText(clone.textContent || '');
    const stripped = raw.replace(new RegExp(`^${verseNum}\\s*[.:)]?\\s*`), '').trim();
    return {
      textKm: view === 'km' ? stripped : '',
      textEm: view === 'em' ? stripped : ''
    };
  }

  function scanBibleDrawerVerses() {
    const bodyEl = document.getElementById('bible-drawer-body');
    if (!bodyEl) {
      bibleAudio.verses = [];
      return [];
    }

    const candidates = Array.from(bodyEl.children).filter((el) => {
      if (!el || el.nodeType !== 1) return false;
      const cls = String(el.className || '');
      if (/loading|empty|error|skeleton/i.test(cls)) return false;
      return Boolean(el.dataset.verse || el.querySelector('.verse-num, .bible-verse-num, sup') || /^\s*\d{1,3}\s+/.test(el.textContent || ''));
    });

    const parsed = [];
    candidates.forEach((el, idx) => {
      let vNum = Number(el.dataset.verse || el.dataset.v || 0);
      if (!vNum) {
        const numBadge = el.querySelector('.verse-num, .bible-verse-num, sup');
        if (numBadge) {
          vNum = parseInt(String(numBadge.textContent || '').trim(), 10) || 0;
        }
      }
      if (!vNum) {
        const m = String(el.textContent || '').trim().match(/^(\d{1,3})\b/);
        if (m) vNum = parseInt(m[1], 10) || 0;
      }
      if (!vNum) vNum = idx + 1;

      const { textKm, textEm } = extractVerseTextFromRow(el, vNum);
      if (!textKm && !textEm) return;

      let playBtn = el.querySelector('.bible-verse-play-btn');
      if (!playBtn) {
        playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'bible-verse-play-btn';
        playBtn.textContent = '🔊';
        playBtn.setAttribute('aria-label', `Listen from verse ${vNum}`);
        playBtn.title = getUiLang() === 'km' ? `${vNum}절부터 듣기` : `Listen from v.${vNum}`;
        playBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetIdx = bibleAudio.verses.findIndex((item) => item.verseNum === vNum);
          startBiblePlaybackAt(targetIdx >= 0 ? targetIdx : 0, 0);
        });
        el.appendChild(playBtn);
      }

      parsed.push({
        verseNum: vNum,
        el,
        textKm,
        textEm,
        playBtn
      });
    });

    bibleAudio.verses = parsed;
    if (bibleAudio.verseIndex >= parsed.length) {
      bibleAudio.verseIndex = 0;
      bibleAudio.chunkIndex = 0;
    }
    syncBibleAudioUI();
    return parsed;
  }

  function getVerseSpokenText(verseItem) {
    if (!verseItem) return '';
    const langKey = getSpokenBibleLangKey();
    if (langKey === 'km') return verseItem.textKm || verseItem.textEm || '';
    return verseItem.textEm || verseItem.textKm || '';
  }

  function getDefaultStartVerseIndex() {
    if (!bibleAudio.verses.length) return 0;
    if (typeof bibleState !== 'undefined' && bibleState && bibleState.highlightStart) {
      const targetV = Number(bibleState.highlightStart);
      const found = bibleAudio.verses.findIndex((v) => v.verseNum === targetV);
      if (found >= 0) return found;
    }
    const hlEl = document.querySelector('#bible-drawer-body .highlight, #bible-drawer-body .highlighted');
    if (hlEl) {
      const foundEl = bibleAudio.verses.findIndex((v) => v.el === hlEl || v.el.contains(hlEl));
      if (foundEl >= 0) return foundEl;
    }
    return 0;
  }

  function syncBibleAudioUI() {
    const bar = ensureBibleAudioBar();
    if (!bar) return;

    const isKo = getUiLang() === 'km';
    const view = getActiveBibleView();
    const hasVerses = bibleAudio.verses.length > 0;
    bar.classList.toggle('hidden', !hasVerses);

    const playBtn = document.getElementById('btn-bible-audio-play');
    const progEl = document.getElementById('bible-audio-progress');
    const langBtn = document.getElementById('btn-bible-audio-lang');
    const restartBtn = document.getElementById('btn-bible-audio-restart');
    const prevBtn = document.getElementById('btn-bible-audio-prev');
    const nextBtn = document.getElementById('btn-bible-audio-next');
    const speedBtn = document.getElementById('btn-bible-audio-speed');
    const stopBtn = document.getElementById('btn-bible-audio-stop');

    if (playBtn) {
      playBtn.disabled = !hasVerses;
      if (bibleAudio.playing && !bibleAudio.paused) {
        playBtn.textContent = isKo ? '⏸ 일시정지' : '⏸ Pause';
      } else if (bibleAudio.paused) {
        playBtn.textContent = isKo ? '▶ 이어 듣기' : '▶ Resume';
      } else {
        playBtn.textContent = isKo ? '🔊 듣기' : '🔊 Listen';
      }
    }

    if (progEl) {
      if (!hasVerses) {
        progEl.textContent = '';
      } else {
        const curVerse = bibleAudio.verses[Math.min(bibleAudio.verseIndex, bibleAudio.verses.length - 1)];
        const totalVerses = bibleAudio.verses[bibleAudio.verses.length - 1].verseNum;
        if (bibleAudio.playing || bibleAudio.paused) {
          progEl.textContent = isKo
            ? `${curVerse.verseNum}절 / ${totalVerses}절`
            : `v.${curVerse.verseNum} / ${totalVerses}`;
        } else {
          progEl.textContent = isKo ? `총 ${totalVerses}절` : `${totalVerses} verses`;
        }
      }
    }

    if (langBtn) {
      const showLangToggle = view === 'parallel';
      langBtn.classList.toggle('hidden', !showLangToggle);
      const spokenKey = getSpokenBibleLangKey();
      langBtn.textContent = spokenKey === 'km' ? '한' : 'EN';
      langBtn.classList.toggle('active', true);
    }

    if (restartBtn) restartBtn.disabled = !hasVerses;
    if (prevBtn) prevBtn.disabled = !hasVerses || bibleAudio.verseIndex <= 0;
    if (nextBtn) nextBtn.disabled = !hasVerses || bibleAudio.verseIndex >= bibleAudio.verses.length - 1;
    if (speedBtn) {
      speedBtn.textContent = bibleAudio.rate === 1.25 ? '1.25x' : '1.0x';
      speedBtn.classList.toggle('active', bibleAudio.rate === 1.25);
    }
    if (stopBtn) {
      stopBtn.classList.toggle('hidden', !(bibleAudio.playing || bibleAudio.paused));
    }
  }

  function haltEngines() {
    bibleAudio.runToken += 1;
    clearTimers();
    bibleAudio.currentUtterance = null;
    if (bibleAudio.htmlAudio) {
      try {
        bibleAudio.htmlAudio.onended = null;
        bibleAudio.htmlAudio.onerror = null;
        bibleAudio.htmlAudio.pause();
      } catch (_) {}
    }
    if (isSpeechSupported(window)) {
      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending || synth.paused) {
          synth.cancel();
        }
      } catch (_) {}
    }
  }

  function stopBibleAudio() {
    haltEngines();
    bibleAudio.playing = false;
    bibleAudio.paused = false;
    bibleAudio.verseIndex = 0;
    bibleAudio.chunkIndex = 0;
    clearActiveHighlight();
    syncBibleAudioUI();
  }

  function fetchNeuralTtsBlobUrl(text, langCode, rate) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null);
    if (typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '')) {
      return Promise.resolve(null);
    }
    if (bibleAudio.neuralAvailable === false) return Promise.resolve(null);

    const endpoint = getTtsEndpoint();
    if (!endpoint || typeof fetch !== 'function') return Promise.resolve(null);

    const key = makeTtsCacheKey(langCode, rate, text);
    const cached = getCachedBlobUrl(key);
    if (cached) return Promise.resolve(cached);
    if (ttsInflight.has(key)) return ttsInflight.get(key);

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timeoutId = ctrl ? setTimeout(() => ctrl.abort(), TTS_TIMEOUT_MS) : null;

    const reqPromise = fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang: langCode, rate: normalizeAudioRate(rate) }),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(async (res) => {
        if (timeoutId) clearTimeout(timeoutId);
        const ct = String(res.headers.get('Content-Type') || '').toLowerCase();
        if (!res.ok || !ct.startsWith('audio/')) {
          if (res.status === 400 || res.status === 404 || res.status === 405 || res.status === 501) {
            bibleAudio.neuralAvailable = false;
          }
          return null;
        }
        const blob = await res.blob();
        bibleAudio.neuralAvailable = true;
        return putCachedBlob(key, blob);
      })
      .catch(() => {
        if (timeoutId) clearTimeout(timeoutId);
        return null;
      })
      .finally(() => {
        ttsInflight.delete(key);
      });

    ttsInflight.set(key, reqPromise);
    return reqPromise;
  }

  function prefetchUpcomingVerses(startVerseIdx, startChunkIdx) {
    if (bibleAudio.neuralAvailable === false) return;
    const langCode = getSpeechLang(getSpokenBibleLangKey());
    const rate = bibleAudio.rate;
    let queued = 0;

    for (let v = startVerseIdx; v < bibleAudio.verses.length && queued < PREFETCH_AHEAD_COUNT; v += 1) {
      const txt = getVerseSpokenText(bibleAudio.verses[v]);
      if (!txt) continue;
      const chunks = chunkTextBySentence(txt, MAX_CHUNK_CHARS);
      const cStart = (v === startVerseIdx) ? (startChunkIdx + 1) : 0;
      for (let c = cStart; c < chunks.length && queued < PREFETCH_AHEAD_COUNT; c += 1) {
        fetchNeuralTtsBlobUrl(chunks[c], langCode, rate);
        queued += 1;
      }
    }
  }

  function advanceAfterVerseChunk(vIdx, cIdx, chunksLen, token) {
    if (token !== bibleAudio.runToken) return;
    if (cIdx + 1 < chunksLen) {
      speakBibleVerseChunk(vIdx, cIdx + 1, token, false);
    } else if (vIdx + 1 < bibleAudio.verses.length) {
      speakBibleVerseChunk(vIdx + 1, 0, token, false);
    } else {
      // Finished entire chapter cleanly
      bibleAudio.playing = false;
      bibleAudio.paused = false;
      bibleAudio.verseIndex = 0;
      bibleAudio.chunkIndex = 0;
      clearActiveHighlight();
      syncBibleAudioUI();
    }
  }

  function speakWithWebSpeech(text, langCode, vIdx, cIdx, chunksLen, token, needsCancelFirst, omitVoiceRetry) {
    if (token !== bibleAudio.runToken) return;
    if (!isSpeechSupported(window)) {
      stopBibleAudio();
      return;
    }

    const synth = window.speechSynthesis;
    const isAppleMob = detectAppleMobile();
    refreshVoices();
    const voice = omitVoiceRetry
      ? null
      : selectBestVoice(bibleAudio.voices, langCode, {
          online: typeof navigator === 'undefined' || navigator.onLine !== false,
          isAppleMobile: isAppleMob
        });

    const queueUtterance = () => {
      if (token !== bibleAudio.runToken) return;
      clearTimers();
      try {
        if (synth.paused && typeof synth.resume === 'function') {
          try { synth.resume(); } catch (_) {}
        }
        const utt = new window.SpeechSynthesisUtterance(text);
        utt.lang = langCode;
        utt.rate = bibleAudio.rate;
        if (voice) utt.voice = voice;
        bibleAudio.currentUtterance = utt;

        let started = false;
        utt.onstart = () => {
          started = true;
          if (bibleAudio.watchdogTimer !== null) {
            clearTimeout(bibleAudio.watchdogTimer);
            bibleAudio.watchdogTimer = null;
          }
        };
        utt.onend = () => {
          started = true;
          clearTimers();
          advanceAfterVerseChunk(vIdx, cIdx, chunksLen, token);
        };
        utt.onerror = (ev) => {
          clearTimers();
          if (token !== bibleAudio.runToken) return;
          const errCode = ev && ev.error;
          if (errCode === 'canceled' || errCode === 'interrupted') return;
          if (!omitVoiceRetry && voice) {
            speakWithWebSpeech(text, langCode, vIdx, cIdx, chunksLen, token, true, true);
            return;
          }
          stopBibleAudio();
        };

        synth.speak(utt);
        bibleAudio.watchdogTimer = setTimeout(() => {
          bibleAudio.watchdogTimer = null;
          if (token !== bibleAudio.runToken || started) return;
          if (!omitVoiceRetry && voice) {
            speakWithWebSpeech(text, langCode, vIdx, cIdx, chunksLen, token, true, true);
          }
        }, 2000);
      } catch (_) {
        stopBibleAudio();
      }
    };

    const isBusy = Boolean(synth.speaking || synth.pending || synth.paused);
    if (needsCancelFirst && isBusy) {
      clearTimers();
      try { synth.cancel(); } catch (_) {}
      bibleAudio.pendingSpeakTimer = setTimeout(() => {
        bibleAudio.pendingSpeakTimer = null;
        queueUtterance();
      }, 60);
    } else {
      queueUtterance();
    }
  }

  function speakBibleVerseChunk(vIdx, cIdx, token, needsCancelFirst) {
    if (token !== bibleAudio.runToken) return;
    if (!bibleAudio.verses.length) {
      scanBibleDrawerVerses();
    }
    if (!bibleAudio.verses.length) {
      stopBibleAudio();
      return;
    }

    const clampedV = Math.max(0, Math.min(bibleAudio.verses.length - 1, vIdx));
    const item = bibleAudio.verses[clampedV];
    const spokenText = getVerseSpokenText(item);
    if (!spokenText) {
      advanceAfterVerseChunk(clampedV, 0, 1, token);
      return;
    }

    const chunks = chunkTextBySentence(spokenText, MAX_CHUNK_CHARS);
    const clampedC = Math.max(0, Math.min(chunks.length - 1, cIdx));
    const chunkText = chunks[clampedC];

    bibleAudio.verseIndex = clampedV;
    bibleAudio.chunkIndex = clampedC;
    bibleAudio.playing = true;
    bibleAudio.paused = false;

    if (clampedC === 0 || bibleAudio.activeEl !== item.el) {
      setActiveHighlight(item.el);
    }
    syncBibleAudioUI();

    const langCode = getSpeechLang(getSpokenBibleLangKey());
    // Kick off look-ahead prefetch for next verses/chunks immediately
    prefetchUpcomingVerses(clampedV, clampedC);

    const isLocal = typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');
    if (!isLocal && bibleAudio.neuralAvailable !== false) {
      fetchNeuralTtsBlobUrl(chunkText, langCode, bibleAudio.rate).then((blobUrl) => {
        if (token !== bibleAudio.runToken) return;
        if (!blobUrl) {
          speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, false, false);
          return;
        }
        const a = ensureHtmlAudio();
        if (!a) {
          speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, false, false);
          return;
        }
        a.src = blobUrl;
        a.playbackRate = bibleAudio.rate;
        a.onended = () => {
          advanceAfterVerseChunk(clampedV, clampedC, chunks.length, token);
        };
        a.onerror = () => {
          if (token !== bibleAudio.runToken) return;
          speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, false, false);
        };
        a.play().catch(() => {
          if (token !== bibleAudio.runToken) return;
          speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, false, false);
        });
      });
      return;
    }

    speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, needsCancelFirst, false);
  }

  function startBiblePlaybackAt(vIdx, cIdx) {
    if (!bibleAudio.verses.length) scanBibleDrawerVerses();
    if (!bibleAudio.verses.length) return;

    // Prime HTMLAudioElement synchronously inside the user gesture
    ensureHtmlAudio();
    haltEngines();
    const token = ++bibleAudio.runToken;
    speakBibleVerseChunk(vIdx, cIdx || 0, token, true);
  }

  function pauseBibleAudio() {
    if (!bibleAudio.playing || bibleAudio.paused) return;
    bibleAudio.paused = true;
    clearTimers();
    if (bibleAudio.htmlAudio && !bibleAudio.htmlAudio.paused) {
      try { bibleAudio.htmlAudio.pause(); } catch (_) {}
    }
    if (isSpeechSupported(window)) {
      try {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
        }
      } catch (_) {}
    }
    syncBibleAudioUI();
  }

  function resumeBibleAudio() {
    if (!bibleAudio.paused) return;
    bibleAudio.playing = true;
    bibleAudio.paused = false;

    if (bibleAudio.htmlAudio && bibleAudio.htmlAudio.src && bibleAudio.htmlAudio.paused && !bibleAudio.htmlAudio.ended) {
      bibleAudio.htmlAudio.playbackRate = bibleAudio.rate;
      bibleAudio.htmlAudio.play().catch(() => {
        startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex);
      });
      syncBibleAudioUI();
      return;
    }

    if (isSpeechSupported(window) && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume();
        syncBibleAudioUI();
        return;
      } catch (_) {}
    }

    startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex);
  }

  function toggleBibleAudio() {
    if (bibleAudio.playing && !bibleAudio.paused) {
      pauseBibleAudio();
    } else if (bibleAudio.paused) {
      resumeBibleAudio();
    } else {
      const startIdx = getDefaultStartVerseIndex();
      startBiblePlaybackAt(startIdx, 0);
    }
  }

  function restartBibleChapter() {
    startBiblePlaybackAt(0, 0);
  }

  function skipBibleVerse(delta) {
    if (!bibleAudio.verses.length) return;
    const nextIdx = Math.max(0, Math.min(bibleAudio.verses.length - 1, bibleAudio.verseIndex + delta));
    startBiblePlaybackAt(nextIdx, 0);
  }

  function cycleBibleAudioRate() {
    bibleAudio.rate = nextAudioRate(bibleAudio.rate);
    try { localStorage.setItem(AUDIO_RATE_KEY, String(bibleAudio.rate)); } catch (_) {}
    if (bibleAudio.playing && !bibleAudio.paused) {
      startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex);
    } else {
      syncBibleAudioUI();
    }
  }

  function toggleParallelVoiceLang() {
    const cur = getSpokenBibleLangKey();
    bibleAudio.parallelVoiceLang = cur === 'km' ? 'em' : 'km';
    if (bibleAudio.playing && !bibleAudio.paused) {
      startBiblePlaybackAt(bibleAudio.verseIndex, 0);
    } else {
      syncBibleAudioUI();
    }
  }

  function wireBibleDrawerAudio() {
    const backdrop = document.getElementById('bible-drawer-backdrop');
    const bodyEl = document.getElementById('bible-drawer-body');
    if (!backdrop || !bodyEl) return;

    ensureBibleAudioBar();
    scanBibleDrawerVerses();

    // Observe verse re-renders when switching book, chapter, or translation
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        scanBibleDrawerVerses();
      }).observe(bodyEl, { childList: true });

      // Stop audio automatically when Bible Drawer closes
      new MutationObserver(() => {
        if (backdrop.classList.contains('hidden')) {
          stopBibleAudio();
        } else {
          scanBibleDrawerVerses();
        }
      }).observe(backdrop, { attributes: true, attributeFilter: ['class'] });
    }

    ['bible-sec-select', 'bible-book-select', 'bible-ch-select'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', () => {
        stopBibleAudio();
      });
    });

    document.querySelectorAll('#bible-drawer-backdrop [data-bible-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopBibleAudio();
      });
    });

    document.getElementById('btn-close-bible-drawer')?.addEventListener('click', stopBibleAudio);

    if (isSpeechSupported(window) && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    }
    refreshVoices();
  }

  // Compatibility hooks for core.js (study guide HTML reader never receives audio buttons)
  window.initSectionAudioButtons = function () {
    const readerBar = document.getElementById('reader-audio-bar');
    if (readerBar) readerBar.classList.add('hidden');
  };
  window.stopReaderAudio = stopBibleAudio;
  window.stopBibleAudio = stopBibleAudio;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireBibleDrawerAudio);
  } else {
    wireBibleDrawerAudio();
  }
})();
