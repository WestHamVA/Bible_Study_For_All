// =========================================================================
// v1.7.4 Hotfix: Holy Bible Drawer Read-Aloud (개역한글 / ESV / KJV)
// + Zero-Gap Look-Ahead Neural TTS Prefetching & Bounded MP3 Blob Cache
// + Multi-Verse Drag Selection & Tap-Range Copy in Holy Bible Drawer
// (Clear separation: Audio controls vs. Copy/Multi-Verse controls)
// =========================================================================
(function initBsfaBibleAudioAndCopyModule() {
  'use strict';

  const AUDIO_RATE_KEY = 'bsfa_audio_rate';
  const AUDIO_AUTONEXT_KEY = 'bsfa_audio_autonext';
  const AUDIO_LOOP_KEY = 'bsfa_bible_audio_loop';
  const SUPPORTED_RATES = [0.85, 1.0, 1.25];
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
    if (n === 0.85) return 0.85;
    if (n === 1.25) return 1.25;
    return 1.0;
  }

  function nextAudioRate(currentRate) {
    const cur = normalizeAudioRate(currentRate);
    const idx = SUPPORTED_RATES.indexOf(cur);
    return SUPPORTED_RATES[(idx + 1) % SUPPORTED_RATES.length];
  }

  function formatAudioRateLabel(rate, isKo) {
    const r = normalizeAudioRate(rate);
    if (r === 0.85) return isKo ? '0.85x 느리게' : '0.85x Slow';
    if (r === 1.25) return isKo ? '1.25x 빠르게' : '1.25x Fast';
    return isKo ? '1.0x 보통' : '1.0x Normal';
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

  function formatVerseRangeLabel(verseNums) {
    const sorted = [...new Set((verseNums || []).map(Number).filter((n) => n > 0))].sort((a, b) => a - b);
    if (!sorted.length) return '';
    const ranges = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i < sorted.length; i += 1) {
      const cur = sorted[i];
      if (cur === prev + 1) {
        prev = cur;
      } else {
        ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
        start = cur;
        prev = cur;
      }
    }
    ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
    return ranges.join(', ');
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
    formatVerseRangeLabel,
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
    autoNext: (() => {
      try { return localStorage.getItem(AUDIO_AUTONEXT_KEY) === '1'; } catch (_) { return false; }
    })(),
    loop: (() => {
      try { return localStorage.getItem(AUDIO_LOOP_KEY) === '1'; } catch (_) { return false; }
    })(),
    parallelVoiceLang: null, // null -> follows state.lang ('km' or 'em')
    verses: [],              // [{ verseNum, el, textKm, textEm, playBtn }]
    verseIndex: 0,
    chunkIndex: 0,
    rangeStartIndex: null,
    rangeEndIndex: null,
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

  // Multi-verse drag & multi-select copy state (isolated from audio controls)
  const verseSelection = {
    multiMode: false,
    selectedVerses: new Set(), // Set<number>
    anchorVerse: null,
    barEl: null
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

  let mediaSessionWired = false;
  function updateBibleMediaSession(playbackState) {
    try {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !navigator.mediaSession) return;
      const ms = navigator.mediaSession;
      if (playbackState === 'none') {
        ms.playbackState = 'none';
        return;
      }
      const isKo = getUiLang() === 'km';
      const curItem = bibleAudio.verses && bibleAudio.verses[bibleAudio.verseIndex];
      const vNums = curItem && curItem.verseNum ? [curItem.verseNum] : [];
      const refTitle = (typeof getCurrentBibleRefHeader === 'function' ? getCurrentBibleRefHeader(vNums) : '') || (isKo ? '성경 말씀 듣기' : 'Scripture Audio');
      if (typeof window.MediaMetadata === 'function') {
        ms.metadata = new window.MediaMetadata({
          title: refTitle,
          artist: isKo ? '나를 위한 성경공부' : 'Bible Study For Me',
          album: isKo ? '성경 오디오' : 'Holy Bible Audio',
          artwork: [
            { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }
          ]
        });
      }
      ms.playbackState = playbackState === 'paused' ? 'paused' : 'playing';
      if (!mediaSessionWired) {
        mediaSessionWired = true;
        const safeAction = (name, fn) => {
          try { ms.setActionHandler(name, fn); } catch (_) {}
        };
        safeAction('play', () => {
          if (bibleAudio.paused) resumeBibleAudio();
          else if (!bibleAudio.playing) toggleBibleAudio();
        });
        safeAction('pause', () => pauseBibleAudio());
        safeAction('stop', () => stopBibleAudio());
        safeAction('previoustrack', () => skipBibleVerse(-1));
        safeAction('nexttrack', () => skipBibleVerse(1));
      }
    } catch (_) {}
  }

  function ensureHtmlAudio() {
    if (!bibleAudio.htmlAudio && typeof Audio === 'function') {
      const a = new Audio();
      a.preload = 'auto';
      a.playsInline = true;
      // v0.3.7 Seamless pause/resume sync on OS interruptions (calls, Bluetooth disconnect, other media)
      a.addEventListener('pause', () => {
        if (bibleAudio.playing && !bibleAudio.paused && !a.ended) {
          bibleAudio.paused = true;
          clearTimers();
          updateBibleMediaSession('paused');
          syncBibleAudioUI();
        }
      });
      a.addEventListener('play', () => {
        if (bibleAudio.paused) {
          bibleAudio.paused = false;
          bibleAudio.playing = true;
          a.playbackRate = bibleAudio.rate;
          updateBibleMediaSession('playing');
          syncBibleAudioUI();
        }
      });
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
    try {
      if (document.body && typeof getComputedStyle === 'function' &&
          getComputedStyle(document.body).getPropertyValue('--bsfa-audio-css-in-main').trim() === '1') {
        bibleAudio.styleInjected = true;
        return;
      }
    } catch (_) {}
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
        margin-top: 6px;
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
        flex-wrap: wrap;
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
      .bible-copy-mode-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        border-radius: 999px;
        padding: 4px 10px;
        font-family: var(--font-sans);
        font-size: 0.74rem;
        font-weight: 700;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }
      .bible-copy-mode-btn:hover {
        border-color: #3D5A80;
        color: #3D5A80;
      }
      .bible-copy-mode-btn.active {
        background: rgba(61, 90, 128, 0.14);
        border-color: #3D5A80;
        color: #3D5A80;
      }
      [data-theme="dark"] .bible-copy-mode-btn:hover,
      [data-theme="dark"] .bible-copy-mode-btn.active {
        background: rgba(124, 162, 209, 0.18);
        border-color: #7CA2D1;
        color: #7CA2D1;
      }
      .bible-verse-row {
        user-select: text !important;
        -webkit-user-select: text !important;
      }
      .bible-verse-row.verse-multi-selected {
        background: rgba(61, 90, 128, 0.14) !important;
        border-left: 3px solid #3D5A80 !important;
        padding-left: 9px !important;
      }
      [data-theme="dark"] .bible-verse-row.verse-multi-selected {
        background: rgba(124, 162, 209, 0.18) !important;
        border-left-color: #7CA2D1 !important;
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
        opacity: 0.74;
        vertical-align: middle;
        user-select: none;
        -webkit-user-select: none;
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
      .bible-multi-copy-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 14px;
        background: var(--surface-alt);
        border-top: 1px solid var(--border);
        flex-shrink: 0;
      }
      .bible-multi-copy-bar.hidden {
        display: none !important;
      }
      .bible-multi-copy-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--text);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .bible-multi-copy-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .bible-multi-copy-cta {
        border: 1px solid var(--accent);
        background: var(--accent);
        color: #fff;
        border-radius: 999px;
        padding: 5px 12px;
        font-family: var(--font-sans);
        font-size: 0.76rem;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      [data-theme="dark"] .bible-multi-copy-cta {
        color: #141210;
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

    // 1. Dedicated Audio Read-Aloud Bar (Strictly Audio Controls Only — no copy buttons mixed in)
    const bar = document.createElement('div');
    bar.id = 'bible-audio-bar';
    bar.className = 'bible-audio-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Bible Audio Read-Aloud');
    bar.innerHTML = `
      <div class="bible-audio-row-primary">
        <div class="bible-audio-left">
          <button type="button" class="bible-audio-main-btn" id="btn-bible-audio-play">🔊 듣기</button>
          <span class="bible-audio-status" id="bible-audio-progress"></span>
        </div>
        <div class="bible-audio-transport" role="group" aria-label="Playback transport">
          <button type="button" class="bible-audio-ctl bible-audio-icon-ctl" id="btn-bible-audio-restart" title="Restart chapter" aria-label="Restart chapter">⏮</button>
          <button type="button" class="bible-audio-ctl bible-audio-icon-ctl" id="btn-bible-audio-prev" title="Previous verse" aria-label="Previous verse">‹</button>
          <button type="button" class="bible-audio-ctl bible-audio-icon-ctl" id="btn-bible-audio-next" title="Next verse" aria-label="Next verse">›</button>
          <button type="button" class="bible-audio-ctl bible-audio-icon-ctl hidden" id="btn-bible-audio-stop" title="Stop audio" aria-label="Stop audio">■</button>
        </div>
      </div>
      <div class="bible-audio-controls">
        <button type="button" class="bible-audio-ctl hidden" id="btn-bible-audio-lang" title="Switch Read-Aloud Language">한</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-audio-speed" title="Playback speed">1.0x 보통</button>
        <button type="button" class="bible-audio-ctl" id="btn-audio-loop" aria-pressed="false" title="Repeat passage">🔁 반복</button>
        <button type="button" class="bible-audio-ctl" id="btn-audio-autonext" aria-pressed="false" title="Auto-play next chapter">이어듣기</button>
      </div>
    `;
    drawerHead.appendChild(bar);
    bibleAudio.barInjected = true;

    // 2. Place Multi-Verse Copy trigger inside the bottom footer (next to "Tap any verse to copy")
    // so users never confuse multi-verse copying with reading/audio playback!
    const isKoInit = getUiLang() === 'km';
    const drawerFoot = document.querySelector('#bible-drawer-backdrop .bible-drawer-foot');
    if (drawerFoot && !document.getElementById('btn-bible-multi-select')) {
      const multiBtn = document.createElement('button');
      multiBtn.type = 'button';
      multiBtn.id = 'btn-bible-multi-select';
      multiBtn.className = 'bible-copy-mode-btn';
      multiBtn.title = isKoInit ? '여러 절을 선택해 복사' : 'Select multiple verses to copy';
      multiBtn.textContent = isKoInit ? '📋 여러절 복사' : '📋 Copy Range';
      const syncEl = document.getElementById('lbl-bible-sync');
      if (syncEl) {
        drawerFoot.insertBefore(multiBtn, syncEl);
      } else {
        drawerFoot.appendChild(multiBtn);
      }
      multiBtn.addEventListener('click', toggleMultiSelectMode);
    }
    if (drawerFoot && !document.getElementById('btn-bible-verse-card-quick')) {
      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.id = 'btn-bible-verse-card-quick';
      cardBtn.className = 'bible-copy-mode-btn';
      cardBtn.title = isKoInit ? '공유용 말씀 카드 만들기' : 'Create shareable verse image card';
      cardBtn.textContent = isKoInit ? '🖼️ 말씀 카드' : '🖼️ Verse Card';
      const syncEl2 = document.getElementById('lbl-bible-sync');
      if (syncEl2) drawerFoot.insertBefore(cardBtn, syncEl2);
      else drawerFoot.appendChild(cardBtn);
      cardBtn.addEventListener('click', () => shareVerseImageCard());
    }

    document.getElementById('btn-bible-audio-play')?.addEventListener('click', toggleBibleAudio);
    document.getElementById('btn-bible-audio-restart')?.addEventListener('click', restartBibleChapter);
    document.getElementById('btn-bible-audio-prev')?.addEventListener('click', () => skipBibleVerse(-1));
    document.getElementById('btn-bible-audio-next')?.addEventListener('click', () => skipBibleVerse(1));
    document.getElementById('btn-bible-audio-speed')?.addEventListener('click', cycleBibleAudioRate);
    document.getElementById('btn-audio-loop')?.addEventListener('click', toggleBibleLoop);
    document.getElementById('btn-audio-autonext')?.addEventListener('click', toggleBibleAutoNext);
    document.getElementById('btn-bible-audio-stop')?.addEventListener('click', stopBibleAudio);
    document.getElementById('btn-bible-audio-lang')?.addEventListener('click', toggleParallelVoiceLang);

    ensureMultiCopyBar();
    return bar;
  }

  function ensureMultiCopyBar() {
    if (verseSelection.barEl && document.getElementById('bible-multi-copy-bar')) {
      return verseSelection.barEl;
    }
    const drawer = document.querySelector('#bible-drawer-backdrop .bible-drawer');
    const foot = document.querySelector('#bible-drawer-backdrop .bible-drawer-foot');
    if (!drawer || !foot) return null;

    const isKoBar = getUiLang() === 'km';
    const bar = document.createElement('div');
    bar.id = 'bible-multi-copy-bar';
    bar.className = 'bible-multi-copy-bar hidden';
    bar.innerHTML = `
      <span class="bible-multi-copy-label" id="lbl-bible-multi-selected"></span>
      <div class="bible-multi-copy-actions">
        <button type="button" class="bible-multi-copy-cta" id="btn-bible-card-selected" title="${isKoBar ? '선택한 구절로 말씀 카드 만들기' : 'Create verse card from selection'}">${isKoBar ? '🖼️ 카드' : '🖼️ Card'}</button>
        <button type="button" class="bible-multi-copy-cta" id="btn-bible-copy-selected" title="${isKoBar ? '선택한 구절 복사' : 'Copy selected verses'}">${isKoBar ? '📋 복사' : '📋 Copy'}</button>
        <button type="button" class="bible-audio-ctl" id="btn-bible-clear-selected" aria-label="Clear selection">✕</button>
      </div>
    `;
    drawer.insertBefore(bar, foot);
    verseSelection.barEl = bar;

    document.getElementById('btn-bible-card-selected')?.addEventListener('click', () => shareVerseImageCard([...verseSelection.selectedVerses]));
    document.getElementById('btn-bible-copy-selected')?.addEventListener('click', copySelectedVerses);
    document.getElementById('btn-bible-clear-selected')?.addEventListener('click', () => {
      clearVerseSelection(true);
    });

    return bar;
  }

  function getCurrentBibleRefHeader(verseNums) {
    const isKo = getUiLang() === 'km';
    const view = getActiveBibleView();
    const order = (typeof bibleState !== 'undefined' && bibleState && Number(bibleState.bookOrder)) || 1;
    const ch = (typeof bibleState !== 'undefined' && bibleState && Number(bibleState.chapter)) || 1;
    const bookMeta = (typeof BIBLE_BOOKS !== 'undefined' && Array.isArray(BIBLE_BOOKS))
      ? BIBLE_BOOKS.find((b) => b.order === order)
      : null;
    const bookName = bookMeta ? (isKo ? bookMeta.ko : bookMeta.en) : (isKo ? '성경' : 'Bible');
    const rangeStr = formatVerseRangeLabel(verseNums);
    const kmTag = window.__bsfaActiveKmTranslation === 'KRV' ? '개역한글' : '개역개정';
    const enTag = window.__bsfaActiveEnTranslation || (typeof bibleState !== 'undefined' && bibleState && bibleState.activeEnTranslation) || 'ESV';
    const transTag = view === 'km' ? kmTag : (view === 'em' ? enTag : `${kmTag} · ${enTag}`);
    return `${bookName} ${ch}:${rangeStr} (${transTag})`;
  }

  function buildFormattedVersesCopyText(verseNums) {
    const sorted = [...new Set((verseNums || []).map(Number).filter((n) => n > 0))].sort((a, b) => a - b);
    if (!sorted.length) return '';
    const view = getActiveBibleView();
    const header = getCurrentBibleRefHeader(sorted);
    const lines = sorted.map((vNum) => {
      const item = bibleAudio.verses.find((v) => v.verseNum === vNum);
      if (!item) return '';
      if (view === 'parallel') {
        const parts = [];
        if (item.textKm) parts.push(`${vNum} ${item.textKm}`);
        if (item.textEm) parts.push(`${vNum} ${item.textEm}`);
        return parts.join('\n');
      }
      const txt = view === 'km' ? (item.textKm || item.textEm) : (item.textEm || item.textKm);
      return `${vNum} ${txt}`;
    }).filter(Boolean);

    return `${header}\n${lines.join('\n')}`;
  }

  function syncVerseSelectionUI() {
    const isKo = getUiLang() === 'km';
    const modeBtn = document.getElementById('btn-bible-multi-select');
    if (modeBtn) {
      modeBtn.classList.toggle('active', verseSelection.multiMode || verseSelection.selectedVerses.size > 0);
      modeBtn.textContent = isKo ? '📋 여러절 복사' : '📋 Copy Range';
    }
    const quickCardBtn = document.getElementById('btn-bible-verse-card-quick');
    if (quickCardBtn) {
      quickCardBtn.textContent = isKo ? '🖼️ 말씀 카드' : '🖼️ Verse Card';
    }
    const selCardBtn = document.getElementById('btn-bible-card-selected');
    if (selCardBtn) {
      selCardBtn.textContent = isKo ? '🖼️ 카드' : '🖼️ Card';
      selCardBtn.disabled = verseSelection.selectedVerses.size === 0;
    }

    bibleAudio.verses.forEach((v) => {
      if (v.el) {
        v.el.classList.toggle('verse-multi-selected', verseSelection.selectedVerses.has(v.verseNum));
      }
    });

    const bar = ensureMultiCopyBar();
    if (!bar) return;

    const count = verseSelection.selectedVerses.size;
    const showBar = verseSelection.multiMode || count > 0;
    bar.classList.toggle('hidden', !showBar);

    const lbl = document.getElementById('lbl-bible-multi-selected');
    const copyBtn = document.getElementById('btn-bible-copy-selected');
    if (lbl) {
      if (count === 0) {
        lbl.textContent = isKo
          ? '시작 절과 끝 절을 차례로 눌러주세요'
          : 'Tap the start verse, then the end verse';
      } else {
        const refHeader = getCurrentBibleRefHeader([...verseSelection.selectedVerses]);
        lbl.textContent = isKo ? `${refHeader} (${count}절 선택)` : `${refHeader} (${count} selected)`;
      }
    }
    if (copyBtn) {
      copyBtn.disabled = count === 0;
      copyBtn.textContent = isKo ? `📋 ${count}절 복사` : `📋 Copy (${count})`;
    }
  }

  function clearVerseSelection(exitMultiMode) {
    verseSelection.selectedVerses.clear();
    verseSelection.anchorVerse = null;
    if (exitMultiMode) verseSelection.multiMode = false;
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch (_) {}
    syncVerseSelectionUI();
  }

  function toggleMultiSelectMode() {
    verseSelection.multiMode = !verseSelection.multiMode;
    if (!verseSelection.multiMode) {
      verseSelection.selectedVerses.clear();
      verseSelection.anchorVerse = null;
    }
    syncVerseSelectionUI();
  }

  function selectVerseRange(startV, endV) {
    const lo = Math.min(startV, endV);
    const hi = Math.max(startV, endV);
    verseSelection.selectedVerses.clear();
    bibleAudio.verses.forEach((v) => {
      if (v.verseNum >= lo && v.verseNum <= hi) {
        verseSelection.selectedVerses.add(v.verseNum);
      }
    });
    syncVerseSelectionUI();
  }

  async function copySelectedVerses() {
    const nums = [...verseSelection.selectedVerses];
    if (!nums.length) return;
    const cappedNums = nums.slice(0, 500);
    let text = buildFormattedVersesCopyText(cappedNums);
    if (!text) return;
    const activeView = getActiveBibleView();
    const enTag = window.__bsfaActiveEnTranslation || (typeof bibleState !== 'undefined' && bibleState && bibleState.activeEnTranslation) || '';
    if ((activeView === 'em' || activeView === 'parallel') && enTag === 'ESV' && cappedNums.length > 1) {
      text += '\n\nScripture quotations are from the ESV® Bible, © 2001 by Crossway. Used by permission.';
    }
    const isKo = getUiLang() === 'km';
    const refLabel = getCurrentBibleRefHeader(nums);
    let copied = false;
    if (typeof window.bsfaCopyTextSafely === 'function') {
      copied = await window.bsfaCopyTextSafely(text);
    } else {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch (err) {
        console.warn('[BSFA:Audio]', err);
      }
      if (!copied && typeof window.bsfaLegacyCopyText === 'function') {
        copied = window.bsfaLegacyCopyText(text);
      } else if (!copied) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
          document.body.appendChild(ta);
          ta.select();
          copied = !!document.execCommand('copy');
          ta.remove();
        } catch (err) {
          console.warn('[BSFA:Audio]', err);
        }
      }
    }
    if (typeof showToast === 'function') {
      showToast(copied
        ? (isKo ? `✓ ${refLabel} 복사되었습니다!` : `✓ Copied ${refLabel}`)
        : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
    }
  }

  function syncSelectionFromBrowserDrag() {
    const bodyEl = document.getElementById('bible-drawer-body');
    const backdrop = document.getElementById('bible-drawer-backdrop');
    if (!bodyEl || !backdrop || backdrop.classList.contains('hidden')) return;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;

    const selectedText = String(sel.toString() || '').trim();
    if (!selectedText) return;

    const range = sel.getRangeAt(0);
    if (!bodyEl.contains(range.commonAncestorContainer) && !range.intersectsNode(bodyEl)) return;

    const matchedVerses = [];
    bibleAudio.verses.forEach((v) => {
      try {
        if (v.el && range.intersectsNode(v.el)) {
          matchedVerses.push(v.verseNum);
        }
      } catch (_) {}
    });

    if (matchedVerses.length >= 2) {
      verseSelection.selectedVerses = new Set(matchedVerses);
      verseSelection.anchorVerse = matchedVerses[0];
      syncVerseSelectionUI();
    }
  }

  function extractVerseTextFromRow(rowEl, verseNum) {
    const view = getActiveBibleView();
    const clone = rowEl.cloneNode(true);
    clone.querySelectorAll(
      '.bible-verse-play-btn, .bible-sec-heading, .bible-verse-heading, .bible-vhead, .bible-subhead, h1, h2, h3, h4, button, script, style'
    ).forEach((n) => n.remove());

    const stripLeadNum = (t) => t.replace(new RegExp(`^${verseNum}\\s*[.:)]?\\s*`), '').trim();

    if (view === 'parallel') {
      const koNode = clone.querySelector('.bible-vtext-ko, [data-lang="km"], .verse-km, .bible-km');
      const enNode = clone.querySelector('.bible-vtext-en, [data-lang="em"], .verse-em, .bible-em');
      let textKm = koNode ? cleanSpokenText(koNode.textContent) : '';
      let textEm = enNode ? cleanSpokenText(enNode.textContent) : '';
      if (!textKm || !textEm) {
        const blocks = Array.from(clone.querySelectorAll('div, p, span'))
          .filter((n) => !n.classList.contains('bible-vnum'))
          .map((n) => cleanSpokenText(n.textContent))
          .filter((t) => t && t !== String(verseNum));
        if (!textKm && blocks[0]) textKm = blocks[0];
        if (!textEm && blocks[1]) textEm = blocks[1];
      }
      return {
        textKm: stripLeadNum(textKm),
        textEm: stripLeadNum(textEm)
      };
    }

    const directNode = view === 'km'
      ? clone.querySelector('.bible-vtext-ko, [data-lang="km"], .verse-km, .bible-km')
      : clone.querySelector('.bible-vtext-en, [data-lang="em"], .verse-em, .bible-em');
    if (directNode) {
      const directText = stripLeadNum(cleanSpokenText(directNode.textContent || ''));
      return {
        textKm: view === 'km' ? directText : '',
        textEm: view === 'em' ? directText : ''
      };
    }

    clone.querySelectorAll('.bible-vnum, .verse-num, .bible-verse-num, sup').forEach((n) => n.remove());
    const raw = cleanSpokenText(clone.textContent || '');
    const stripped = stripLeadNum(raw);
    return {
      textKm: view === 'km' ? stripped : '',
      textEm: view === 'em' ? stripped : ''
    };
  }

  function scanBibleDrawerVerses() {
    const bodyEl = document.getElementById('bible-drawer-body');
    if (!bodyEl) {
      bibleAudio.verses = [];
      syncBibleAudioUI();
      return [];
    }

    const rowEls = Array.from(bodyEl.querySelectorAll('.bible-verse-row'));
    const candidates = rowEls.length
      ? rowEls
      : Array.from(bodyEl.children).filter((el) => {
          if (!el || el.nodeType !== 1) return false;
          const cls = String(el.className || '');
          if (/loading|empty|error|skeleton/i.test(cls)) return false;
          return Boolean(
            el.dataset.verse ||
            el.querySelector('.bible-vnum, .verse-num, .bible-verse-num, sup') ||
            /^\s*\d{1,3}\s+/.test(el.textContent || '')
          );
        });

    const parsed = [];
    candidates.forEach((el, idx) => {
      let vNum = Number(el.dataset.verse || el.dataset.v || 0);
      if (!vNum) {
        const numBadge = el.querySelector('.bible-vnum, .verse-num, .bible-verse-num, sup');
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
        const parallelCols = el.querySelector('.bible-parallel-grid');
        if (parallelCols && parallelCols.lastElementChild) {
          parallelCols.lastElementChild.appendChild(playBtn);
        } else {
          el.appendChild(playBtn);
        }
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
    syncVerseSelectionUI();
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

  function computePassageRangeEndIndex(startIdx) {
    if (!bibleAudio.verses.length) return null;
    if (typeof bibleState === 'undefined' || !bibleState || !bibleState.highlightEnd) return null;
    const hlEnd = Number(bibleState.highlightEnd);
    const hlStart = Number(bibleState.highlightStart || hlEnd);
    if (!Number.isFinite(hlEnd) || hlEnd <= 0 || hlEnd < hlStart) return null;
    const clampedStart = Math.max(0, Math.min(startIdx, bibleAudio.verses.length - 1));
    const startItem = bibleAudio.verses[clampedStart];
    if (!startItem || startItem.verseNum < hlStart || startItem.verseNum > hlEnd) {
      return null;
    }
    let endIdx = -1;
    for (let i = clampedStart; i < bibleAudio.verses.length; i += 1) {
      if (bibleAudio.verses[i].verseNum <= hlEnd) {
        endIdx = i;
      } else {
        break;
      }
    }
    return endIdx >= clampedStart ? endIdx : null;
  }

  function syncBibleAudioUI() {
    const bar = ensureBibleAudioBar();
    if (!bar) return;

    const isKo = getUiLang() === 'km';
    const view = getActiveBibleView();
    const hasVerses = bibleAudio.verses.length > 0;
    bar.classList.remove('hidden');

    const playBtn = document.getElementById('btn-bible-audio-play');
    const progEl = document.getElementById('bible-audio-progress');
    const langBtn = document.getElementById('btn-bible-audio-lang');
    const restartBtn = document.getElementById('btn-bible-audio-restart');
    const prevBtn = document.getElementById('btn-bible-audio-prev');
    const nextBtn = document.getElementById('btn-bible-audio-next');
    const speedBtn = document.getElementById('btn-bible-audio-speed');
    const loopBtn = document.getElementById('btn-audio-loop');
    const autoNextBtn = document.getElementById('btn-audio-autonext');
    const stopBtn = document.getElementById('btn-bible-audio-stop');
    const hintEl = document.getElementById('lbl-bible-hint');

    if (hintEl) {
      hintEl.textContent = isKo
        ? '구절 탭: 1절 복사 · 여러 절은 [여러절 복사]'
        : 'Tap verse to copy · Use Copy Range for multiple';
    }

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
        const boundedEndItem = (bibleAudio.rangeEndIndex !== null && bibleAudio.verses[bibleAudio.rangeEndIndex])
          ? bibleAudio.verses[bibleAudio.rangeEndIndex]
          : null;
        const totalVerses = bibleAudio.verses[bibleAudio.verses.length - 1].verseNum;
        const targetEndNum = boundedEndItem ? boundedEndItem.verseNum : totalVerses;
        if (bibleAudio.playing || bibleAudio.paused) {
          progEl.textContent = isKo
            ? `${curVerse.verseNum}절 / ${targetEndNum}절`
            : `v.${curVerse.verseNum} / ${targetEndNum}`;
        } else {
          progEl.textContent = isKo ? `총 ${totalVerses}절` : `${totalVerses} verses`;
        }
      }
    }

    if (langBtn) {
      const showLangToggle = view === 'parallel';
      langBtn.classList.toggle('hidden', !showLangToggle);
      const spokenKey = getSpokenBibleLangKey();
      langBtn.textContent = spokenKey === 'km' ? '🔊 KR' : '🔊 EN';
      langBtn.title = isKo
        ? (spokenKey === 'km' ? '음성 언어: 한국어 (탭하여 영어 전환)' : '음성 언어: 영어 (탭하여 한국어 전환)')
        : (spokenKey === 'km' ? 'Read-aloud voice: Korean (tap for English)' : 'Read-aloud voice: English (tap for Korean)');
      langBtn.classList.add('active');
    }

    if (restartBtn) restartBtn.disabled = !hasVerses;
    if (prevBtn) prevBtn.disabled = !hasVerses || bibleAudio.verseIndex <= 0;
    if (nextBtn) nextBtn.disabled = !hasVerses || bibleAudio.verseIndex >= bibleAudio.verses.length - 1;
    if (speedBtn) {
      speedBtn.textContent = formatAudioRateLabel(bibleAudio.rate, isKo);
      speedBtn.classList.toggle('active', bibleAudio.rate !== 1.0);
    }
    if (loopBtn) {
      loopBtn.textContent = isKo ? '🔁 반복' : '🔁 Loop';
      loopBtn.title = isKo ? '현재 본문 반복 듣기' : 'Loop current passage or chapter';
      loopBtn.classList.toggle('active', Boolean(bibleAudio.loop));
      loopBtn.setAttribute('aria-pressed', bibleAudio.loop ? 'true' : 'false');
    }
    if (autoNextBtn) {
      autoNextBtn.textContent = isKo ? '이어듣기' : 'Auto-Next';
      autoNextBtn.title = isKo ? '다음 장 자동 이어듣기' : 'Auto-play next chapter';
      autoNextBtn.classList.toggle('active', Boolean(bibleAudio.autoNext));
      autoNextBtn.setAttribute('aria-pressed', bibleAudio.autoNext ? 'true' : 'false');
    }
    if (stopBtn) {
      stopBtn.classList.toggle('hidden', !(bibleAudio.playing || bibleAudio.paused));
    }
    if (typeof syncVerseSelectionUI === 'function') {
      syncVerseSelectionUI();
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
    bibleAudio.rangeEndIndex = null;
    clearActiveHighlight();
    updateBibleMediaSession('none');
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
      .catch((err) => {
        if (timeoutId) clearTimeout(timeoutId);
        console.warn('[BSFA:Audio]', err);
        return null;
      })
      .finally(() => {
        ttsInflight.delete(key);
      });

    ttsInflight.set(key, reqPromise);
    return reqPromise;
  }

  function isLiveEsvSpoken() {
    const langKey = getSpokenBibleLangKey();
    const enTag = window.__bsfaActiveEnTranslation || (typeof bibleState !== 'undefined' && bibleState && bibleState.activeEnTranslation) || '';
    return langKey === 'em' && enTag === 'ESV';
  }

  function prefetchUpcomingVerses(startVerseIdx, startChunkIdx) {
    if (bibleAudio.neuralAvailable === false || isLiveEsvSpoken()) return;
    const langCode = getSpeechLang(getSpokenBibleLangKey());
    const rate = bibleAudio.rate;
    let queued = 0;

    const maxVerseIdx = (bibleAudio.rangeEndIndex !== null && bibleAudio.rangeEndIndex >= startVerseIdx)
      ? Math.min(bibleAudio.rangeEndIndex, bibleAudio.verses.length - 1)
      : (bibleAudio.verses.length - 1);
    for (let v = startVerseIdx; v <= maxVerseIdx && queued < PREFETCH_AHEAD_COUNT; v += 1) {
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
    const boundedEnd = (bibleAudio.rangeEndIndex !== null && bibleAudio.rangeEndIndex < bibleAudio.verses.length)
      ? bibleAudio.rangeEndIndex
      : null;
    const lastVerseIdx = boundedEnd !== null ? boundedEnd : (bibleAudio.verses.length - 1);
    if (cIdx + 1 < chunksLen) {
      speakBibleVerseChunk(vIdx, cIdx + 1, token, false);
    } else if (vIdx + 1 <= lastVerseIdx) {
      speakBibleVerseChunk(vIdx + 1, 0, token, false);
    } else if (bibleAudio.loop) {
      const loopStart = (boundedEnd !== null && bibleAudio.rangeStartIndex !== null && bibleAudio.rangeStartIndex >= 0 && bibleAudio.rangeStartIndex <= lastVerseIdx)
        ? bibleAudio.rangeStartIndex
        : 0;
      clearTimers();
      bibleAudio.pendingSpeakTimer = setTimeout(() => {
        bibleAudio.pendingSpeakTimer = null;
        if (token !== bibleAudio.runToken) return;
        speakBibleVerseChunk(loopStart, 0, token, false);
      }, 650);
    } else if (boundedEnd === null && bibleAudio.autoNext && typeof window.stepBibleChapter === 'function') {
      const advanced = window.stepBibleChapter(1);
      if (advanced) {
        Promise.resolve(advanced).then(() => {
          if (token !== bibleAudio.runToken) return;
          scanBibleDrawerVerses();
          if (bibleAudio.verses.length > 0) {
            startBiblePlaybackAt(0, 0, { forceFullChapter: true });
          } else {
            stopBibleAudio();
          }
        }).catch((err) => {
          console.warn('[BSFA:Audio]', err);
          if (token === bibleAudio.runToken) stopBibleAudio();
        });
        return;
      }
      bibleAudio.playing = false;
      bibleAudio.paused = false;
      bibleAudio.verseIndex = 0;
      bibleAudio.chunkIndex = 0;
      bibleAudio.rangeEndIndex = null;
      clearActiveHighlight();
      syncBibleAudioUI();
    } else {
      bibleAudio.playing = false;
      bibleAudio.paused = false;
      bibleAudio.verseIndex = 0;
      bibleAudio.chunkIndex = 0;
      bibleAudio.rangeEndIndex = null;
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
    updateBibleMediaSession('playing');
    syncBibleAudioUI();

    const langCode = getSpeechLang(getSpokenBibleLangKey());
    prefetchUpcomingVerses(clampedV, clampedC);

    const isLocal = typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');
    if (!isLocal && bibleAudio.neuralAvailable !== false && !isLiveEsvSpoken()) {
      fetchNeuralTtsBlobUrl(chunkText, langCode, bibleAudio.rate).then((blobUrl) => {
        if (token !== bibleAudio.runToken) return;
        if (!blobUrl) {
          if (!bibleAudio._fallbackToastShown && typeof showToast === 'function') {
            bibleAudio._fallbackToastShown = true;
            const isKoUi = (typeof state !== 'undefined' && state && state.lang === 'km');
            const isOff = (typeof navigator !== 'undefined' && navigator.onLine === false);
            showToast(isOff
              ? (isKoUi ? '오프라인 모드 — 기기 음성으로 읽어드립니다' : 'Offline — using device voice')
              : (isKoUi ? '기기 음성으로 전환되었습니다' : 'Switched to device voice'));
          }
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
        a.play().catch((err) => {
          console.warn('[BSFA:Audio]', err);
          if (token !== bibleAudio.runToken) return;
          speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, false, false);
        });
      });
      return;
    }

    speakWithWebSpeech(chunkText, langCode, clampedV, clampedC, chunks.length, token, needsCancelFirst, false);
  }

  function startBiblePlaybackAt(vIdx, cIdx, opts) {
    try { window.dispatchEvent(new CustomEvent('bsfa:tts-start')); } catch (_) {}
    if (!bibleAudio.verses.length) scanBibleDrawerVerses();
    if (!bibleAudio.verses.length) return;

    if (opts && opts.forceFullChapter) {
      bibleAudio.rangeStartIndex = null;
      bibleAudio.rangeEndIndex = null;
    } else if (!(opts && opts.preserveRange)) {
      bibleAudio.rangeEndIndex = computePassageRangeEndIndex(vIdx);
      bibleAudio.rangeStartIndex = bibleAudio.rangeEndIndex !== null ? vIdx : null;
    }

    ensureHtmlAudio();
    haltEngines();
    const token = ++bibleAudio.runToken;
    speakBibleVerseChunk(vIdx, cIdx || 0, token, true);
  }

  function isIosSafariSpeech() {
    if (typeof navigator === 'undefined') return false;
    const ua = String(navigator.userAgent || '');
    const isIos = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    return isIos;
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
        if (isIosSafariSpeech()) {
          // iOS/iPadOS Safari speechSynthesis.pause() is unreliable; cancel cleanly and resume from saved verseIndex/chunkIndex
          bibleAudio.runToken += 1;
          bibleAudio.currentUtterance = null;
          window.speechSynthesis.cancel();
        } else if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
        }
      } catch (_) {}
    }
    updateBibleMediaSession('paused');
    syncBibleAudioUI();
  }

  function resumeBibleAudio() {
    if (!bibleAudio.paused) return;
    bibleAudio.playing = true;
    bibleAudio.paused = false;

    if (bibleAudio.htmlAudio && bibleAudio.htmlAudio.src && bibleAudio.htmlAudio.paused && !bibleAudio.htmlAudio.ended) {
      bibleAudio.htmlAudio.playbackRate = bibleAudio.rate;
      bibleAudio.htmlAudio.play().catch((err) => {
        console.warn('[BSFA:Audio]', err);
        startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex, { preserveRange: true });
      });
      updateBibleMediaSession('playing');
      syncBibleAudioUI();
      return;
    }

    if (!isIosSafariSpeech() && isSpeechSupported(window) && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume();
        syncBibleAudioUI();
        return;
      } catch (_) {}
    }

    startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex, { preserveRange: true });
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

  function setBibleAudioRate(rate) {
    bibleAudio.rate = normalizeAudioRate(rate);
    try { localStorage.setItem(AUDIO_RATE_KEY, String(bibleAudio.rate)); } catch (_) {}
    if (bibleAudio.playing && !bibleAudio.paused) {
      startBiblePlaybackAt(bibleAudio.verseIndex, bibleAudio.chunkIndex, { preserveRange: true });
    } else {
      syncBibleAudioUI();
    }
    return bibleAudio.rate;
  }

  function cycleBibleAudioRate() {
    setBibleAudioRate(nextAudioRate(bibleAudio.rate));
  }

  function toggleBibleAutoNext() {
    bibleAudio.autoNext = !bibleAudio.autoNext;
    if (bibleAudio.autoNext && bibleAudio.loop) {
      bibleAudio.loop = false;
      try { localStorage.setItem(AUDIO_LOOP_KEY, '0'); } catch (_) {}
    }
    try { localStorage.setItem(AUDIO_AUTONEXT_KEY, bibleAudio.autoNext ? '1' : '0'); } catch (_) {}
    syncBibleAudioUI();
  }

  function toggleBibleLoop() {
    bibleAudio.loop = !bibleAudio.loop;
    if (bibleAudio.loop && bibleAudio.autoNext) {
      bibleAudio.autoNext = false;
      try { localStorage.setItem(AUDIO_AUTONEXT_KEY, '0'); } catch (_) {}
    }
    try { localStorage.setItem(AUDIO_LOOP_KEY, bibleAudio.loop ? '1' : '0'); } catch (_) {}
    syncBibleAudioUI();
  }

  async function shareVerseImageCard(explicitVerseNums) {
    if (!bibleAudio.verses.length) scanBibleDrawerVerses();
    if (!bibleAudio.verses.length) return;
    const isKo = getUiLang() === 'km';
    const view = getActiveBibleView();
    let nums = Array.isArray(explicitVerseNums) && explicitVerseNums.length
      ? [...new Set(explicitVerseNums.map(Number).filter(n => n > 0))].sort((a, b) => a - b)
      : [];
    if (!nums.length && typeof bibleState !== 'undefined' && bibleState && Number(bibleState.highlightStart) > 0) {
      const sV = Number(bibleState.highlightStart);
      const eV = Math.max(sV, Number(bibleState.highlightEnd) || sV);
      nums = bibleAudio.verses.map(v => v.verseNum).filter(n => n >= sV && n <= eV);
    }
    if (!nums.length) {
      nums = [bibleAudio.verses[0].verseNum];
    }
    nums = nums.slice(0, 6);

    const header = getCurrentBibleRefHeader(nums);
    const verseLines = nums.map((vNum) => {
      const item = bibleAudio.verses.find(v => v.verseNum === vNum);
      if (!item) return '';
      const txt = view === 'km' ? (item.textKm || item.textEm) : (item.textEm || item.textKm);
      return `${vNum}  ${(txt || '').trim()}`;
    }).filter(Boolean);
    if (!verseLines.length) return;

    let bodyText = verseLines.join('\n\n');
    if (bodyText.length > 680) bodyText = bodyText.slice(0, 677).trimEnd() + '…';

    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // v0.3.15: Theme-aware Verse Card palette (Light / Sepia / Dark) + biblestudyfor.me watermark
    const activeTheme = (document.documentElement.getAttribute('data-theme') || 'light').toLowerCase();
    const vcTheme = activeTheme === 'dark'
      ? { bg: '#101521', border1: 'rgba(138, 180, 248, 0.30)', border2: 'rgba(138, 180, 248, 0.14)', accent: '#8AB4F8', title: '#F2F5FA', body: '#E2E8F0', muted: '#A3AFC4' }
      : (activeTheme === 'sepia'
        ? { bg: '#F5EEDB', border1: 'rgba(130, 84, 43, 0.28)', border2: 'rgba(130, 84, 43, 0.14)', accent: '#82542B', title: '#2E261E', body: '#352C23', muted: '#5C4E3E' }
        : { bg: '#FAF7F2', border1: 'rgba(46, 111, 86, 0.24)', border2: 'rgba(46, 111, 86, 0.12)', accent: '#2E6F56', title: '#1F2421', body: '#262C28', muted: '#5C635E' });

    ctx.fillStyle = vcTheme.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = vcTheme.border1;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = vcTheme.border2;
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    ctx.fillStyle = vcTheme.accent;
    ctx.fillRect(108, 124, 96, 8);
    ctx.fillStyle = vcTheme.accent;
    ctx.font = '700 30px "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif';
    ctx.fillText(isKo ? '오늘의 말씀' : 'TODAY’S SCRIPTURE', 108, 184);

    ctx.fillStyle = vcTheme.title;
    ctx.font = '800 44px "Apple SD Gothic Neo", "Malgun Gothic", Georgia, serif';
    ctx.fillText(header, 108, 250);

    const maxW = W - 216;
    const fontSize = bodyText.length > 420 ? 30 : (bodyText.length > 240 ? 35 : 42);
    const lineH = Math.round(fontSize * 1.62);
    ctx.fillStyle = vcTheme.body;
    ctx.font = `500 ${fontSize}px "Apple SD Gothic Neo", "Malgun Gothic", Georgia, serif`;

    const wrapped = [];
    for (const para of bodyText.split('\n')) {
      if (!para.trim()) { wrapped.push(''); continue; }
      let cur = '';
      for (const ch of para) {
        const test = cur + ch;
        if (ctx.measureText(test).width > maxW && cur) {
          wrapped.push(cur.trimEnd());
          cur = ch === ' ' ? '' : ch;
        } else {
          cur = test;
        }
      }
      if (cur) wrapped.push(cur);
    }

    let y = 335;
    const maxY = H - 220;
    for (const ln of wrapped) {
      if (y > maxY) {
        ctx.fillText('…', 108, y);
        break;
      }
      if (ln) ctx.fillText(ln, 108, y);
      y += ln ? lineH : Math.round(lineH * 0.55);
    }

    ctx.strokeStyle = 'rgba(46, 111, 86, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(108, H - 170);
    ctx.lineTo(W - 108, H - 170);
    ctx.stroke();

    const kmTag = window.__bsfaActiveKmTranslation === 'KRV' ? '개역한글' : '개역개정';
    const enTag = window.__bsfaActiveEnTranslation || (typeof bibleState !== 'undefined' && bibleState && bibleState.activeEnTranslation) || 'ESV';
    const copyNote = (view !== 'km' && enTag === 'ESV')
      ? 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway.'
      : (isKo
          ? (kmTag === '개역개정' ? '성경전서 개역개정 · 저작권 © (재)대한성서공회 (사용 허락)' : '대한성서공회 개역한글 · Bible Study For Me 가정예배')
          : 'Bible Study For Me · Family Worship');
    ctx.fillStyle = vcTheme.muted;
    ctx.font = '500 22px "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif';
    ctx.fillText(copyNote, 108, H - 122, W - 216);
    ctx.fillStyle = vcTheme.accent;
    ctx.font = '700 24px "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif';
    ctx.fillText('Bible Study For Me · biblestudyfor.me', 108, H - 84);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const safeName = `bsfa-verse-${Date.now()}.png`;
      try {
        const file = new File([blob], safeName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: header });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('[BSFA:Share]', err);
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (typeof showToast === 'function') {
        showToast(isKo ? '🖼️ 말씀 카드 이미지가 저장되었습니다.' : '🖼️ Verse card image saved.');
      }
    }, 'image/png');
  }

  function toggleParallelVoiceLang() {
    const cur = getSpokenBibleLangKey();
    bibleAudio.parallelVoiceLang = cur === 'km' ? 'em' : 'km';
    if (bibleAudio.playing && !bibleAudio.paused) {
      startBiblePlaybackAt(bibleAudio.verseIndex, 0, { preserveRange: true });
    } else {
      syncBibleAudioUI();
    }
  }

  function wireBibleDrawerAudioAndCopy() {
    const backdrop = document.getElementById('bible-drawer-backdrop');
    const bodyEl = document.getElementById('bible-drawer-body');
    if (!backdrop || !bodyEl) return;

    ensureBibleAudioBar();
    scanBibleDrawerVerses();

    // Capture-phase click guard on #bible-drawer-body:
    // 1) If user just dragged text (window.getSelection() non-empty), DO NOT fire single-verse copy!
    // 2) If Multi-Select copy mode is on or Shift is held, select a verse range instead of single-verse copy!
    bodyEl.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.bible-verse-play-btn')) return;

      const sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && String(sel.toString() || '').trim().length > 0) {
        e.stopImmediatePropagation();
        e.preventDefault();
        syncSelectionFromBrowserDrag();
        return;
      }

      const rowEl = e.target && e.target.closest ? e.target.closest('.bible-verse-row') : null;
      if (!rowEl) return;

      const matched = bibleAudio.verses.find((v) => v.el === rowEl);
      if (!matched) return;

      if (verseSelection.multiMode || e.shiftKey) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const vNum = matched.verseNum;
        if (verseSelection.anchorVerse == null || verseSelection.selectedVerses.size > 1) {
          verseSelection.anchorVerse = vNum;
          verseSelection.selectedVerses = new Set([vNum]);
        } else if (verseSelection.anchorVerse === vNum && verseSelection.selectedVerses.has(vNum)) {
          verseSelection.selectedVerses.delete(vNum);
          verseSelection.anchorVerse = null;
        } else {
          selectVerseRange(verseSelection.anchorVerse, vNum);
        }
        syncVerseSelectionUI();
      }
    }, true);

    // Detect multi-verse mouse/touch drag selections
    document.addEventListener('mouseup', () => setTimeout(syncSelectionFromBrowserDrag, 10));
    document.addEventListener('touchend', () => setTimeout(syncSelectionFromBrowserDrag, 60));

    // Format native Ctrl+C / Cmd+C when multiple verses are dragged
    bodyEl.addEventListener('copy', (e) => {
      if (verseSelection.selectedVerses.size >= 2 && e.clipboardData) {
        const formatted = buildFormattedVersesCopyText([...verseSelection.selectedVerses]);
        if (formatted) {
          e.preventDefault();
          e.clipboardData.setData('text/plain', formatted);
        }
      }
    });

    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        clearVerseSelection(false);
        scanBibleDrawerVerses();
      }).observe(bodyEl, { childList: true });

      new MutationObserver(() => {
        if (backdrop.classList.contains('hidden')) {
          stopBibleAudio();
          clearVerseSelection(true);
        } else {
          scanBibleDrawerVerses();
        }
      }).observe(backdrop, { attributes: true, attributeFilter: ['class'] });
    }

    ['bible-sec-select', 'bible-book-select', 'bible-ch-select'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', () => {
        stopBibleAudio();
        clearVerseSelection(false);
      });
    });

    document.querySelectorAll('#bible-drawer-backdrop [data-bible-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopBibleAudio();
        clearVerseSelection(false);
      });
    });

    document.getElementById('btn-close-bible-drawer')?.addEventListener('click', () => {
      stopBibleAudio();
      clearVerseSelection(true);
    });

    if (isSpeechSupported(window) && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    }
    refreshVoices();
  }

  // Reusable custom read-aloud helper (Q.T. Reader, etc.) using the exact same
  // Cloud Neural TTS + Web Speech fallback and bsfa:tts-start mutual exclusion.
  const customTtsState = {
    active: false,
    token: 0,
    htmlAudio: null,
    onStateChange: null
  };

  function splitCustomTextChunks(rawText, maxLen) {
    const cleaned = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    const limit = maxLen || 220;
    const chunks = [];
    const parts = cleaned.split(/(?<=[.!?。다요])\s+/);
    let buf = '';
    for (const part of parts) {
      if (!part) continue;
      if ((buf + ' ' + part).trim().length <= limit) {
        buf = (buf + ' ' + part).trim();
      } else {
        if (buf) chunks.push(buf);
        if (part.length <= limit) {
          buf = part;
        } else {
          let rest = part;
          while (rest.length > limit) {
            let cut = rest.lastIndexOf(' ', limit);
            if (cut < Math.floor(limit * 0.5)) cut = limit;
            chunks.push(rest.slice(0, cut).trim());
            rest = rest.slice(cut).trim();
          }
          buf = rest;
        }
      }
    }
    if (buf) chunks.push(buf);
    return chunks;
  }

  function stopCustomReadAloud() {
    const wasActive = customTtsState.active;
    const cb = customTtsState.onStateChange;
    customTtsState.token += 1;
    customTtsState.active = false;
    customTtsState.onStateChange = null;
    if (customTtsState.htmlAudio) {
      try {
        customTtsState.htmlAudio.onended = null;
        customTtsState.htmlAudio.onerror = null;
        customTtsState.htmlAudio.pause();
        customTtsState.htmlAudio.currentTime = 0;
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
    if (wasActive && typeof cb === 'function') {
      try { cb(false); } catch (_) {}
    }
  }

  function readAloudCustomText(rawText, opts) {
    const o = opts || {};
    const text = String(rawText || '').trim();
    const onStateChange = typeof o.onStateChange === 'function' ? o.onStateChange : null;
    if (!text) {
      if (onStateChange) try { onStateChange(false); } catch (_) {}
      return false;
    }

    stopBibleAudio();
    stopCustomReadAloud();
    try { window.dispatchEvent(new CustomEvent('bsfa:tts-start', { detail: { source: 'custom' } })); } catch (_) {}

    const langKey = o.lang === 'em' || o.lang === 'km'
      ? o.lang
      : (typeof state !== 'undefined' && state && state.lang === 'em' ? 'em' : 'km');
    const langCode = getSpeechLang(langKey);
    const rate = normalizeAudioRate(o.rate || bibleAudio.rate || 1);
    const chunks = splitCustomTextChunks(text, 220);
    if (!chunks.length) {
      if (onStateChange) try { onStateChange(false); } catch (_) {}
      return false;
    }

    const token = ++customTtsState.token;
    customTtsState.active = true;
    customTtsState.onStateChange = onStateChange;
    if (onStateChange) try { onStateChange(true); } catch (_) {}

    const isLocal = typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');

    const speakChunkWebSpeech = (idx) => {
      if (token !== customTtsState.token || !customTtsState.active) return;
      if (idx >= chunks.length) {
        stopCustomReadAloud();
        return;
      }
      if (!isSpeechSupported(window)) {
        stopCustomReadAloud();
        if (typeof showToast === 'function') {
          showToast(langKey === 'km' ? '이 기기에서는 음성 읽기가 지원되지 않습니다' : 'Read-aloud is not supported on this device');
        }
        return;
      }
      try {
        const synth = window.speechSynthesis;
        const utt = new SpeechSynthesisUtterance(chunks[idx]);
        utt.lang = langCode;
        utt.rate = rate;
        utt.onend = () => {
          if (token !== customTtsState.token) return;
          speakChunkWebSpeech(idx + 1);
        };
        utt.onerror = () => {
          if (token !== customTtsState.token) return;
          stopCustomReadAloud();
        };
        synth.speak(utt);
      } catch (err) {
        console.warn('[BSFA:Audio]', err);
        if (typeof showToast === 'function') {
          const isKo = getUiLang() === 'km';
          showToast(isKo ? '음성 재생을 시작할 수 없습니다.' : 'Could not start audio playback.');
        }
        stopCustomReadAloud();
      }
    };

    const playChunk = (idx) => {
      if (token !== customTtsState.token || !customTtsState.active) return;
      if (idx >= chunks.length) {
        stopCustomReadAloud();
        return;
      }
      const chunk = chunks[idx];
      if (!isLocal && bibleAudio.neuralAvailable !== false) {
        fetchNeuralTtsBlobUrl(chunk, langCode, rate).then((blobUrl) => {
          if (token !== customTtsState.token || !customTtsState.active) return;
          if (!blobUrl) {
            speakChunkWebSpeech(idx);
            return;
          }
          try {
            if (!customTtsState.htmlAudio) {
              customTtsState.htmlAudio = new Audio();
              customTtsState.htmlAudio.preload = 'auto';
            }
            const a = customTtsState.htmlAudio;
            a.src = blobUrl;
            a.playbackRate = rate;
            a.onended = () => {
              if (token !== customTtsState.token) return;
              playChunk(idx + 1);
            };
            a.onerror = () => {
              if (token !== customTtsState.token) return;
              speakChunkWebSpeech(idx);
            };
            a.play().catch((err) => {
              console.warn('[BSFA:Audio]', err);
              if (token !== customTtsState.token) return;
              speakChunkWebSpeech(idx);
            });
          } catch (err) {
            console.warn('[BSFA:Audio]', err);
            speakChunkWebSpeech(idx);
          }
        });
        return;
      }
      speakChunkWebSpeech(idx);
    };

    playChunk(0);
    return true;
  }

  window.addEventListener('bsfa:tts-start', (e) => {
    const src = e && e.detail && e.detail.source;
    if (src !== 'custom' && customTtsState.active) {
      stopCustomReadAloud();
    }
  });

  // Compatibility hooks for core.js (study guide HTML reader never receives audio buttons)
  window.initSectionAudioButtons = function () {
    const readerBar = document.getElementById('reader-audio-bar');
    if (readerBar) readerBar.classList.add('hidden');
  };
  window.stopReaderAudio = function () {
    stopBibleAudio();
    stopCustomReadAloud();
  };
  window.stopBibleAudio = stopBibleAudio;
  window.bsfaSetAudioRate = setBibleAudioRate;
  window.bsfaReadAloudCustomText = readAloudCustomText;
  window.bsfaStopCustomReadAloud = stopCustomReadAloud;

  window.addEventListener('bsfa:langchange', () => {
    try { syncBibleAudioUI(); } catch (_) {}
    try { if (typeof syncVerseSelectionUI === 'function') syncVerseSelectionUI(); } catch (_) {}
  });

  window.addEventListener('pagehide', () => {
    try {
      if (isSpeechSupported(window) && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireBibleDrawerAudioAndCopy);
  } else {
    wireBibleDrawerAudioAndCopy();
  }
})();
