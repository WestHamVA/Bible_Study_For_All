    // =========================================================================
    // v1.7.1: 1-Tap Offline-Friendly Study & Q.T. Audio Read-Aloud
    // =========================================================================
    (function initBsfaAudioModule() {
      const AUDIO_RATE_KEY = 'bsfa_audio_rate';
      const SUPPORTED_RATES = [1.0, 1.25];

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

      function getSpeechLang(appLang) {
        return appLang === 'km' ? 'ko-KR' : 'en-US';
      }

      function normalizeAudioRate(val) {
        const n = Number(val);
        return n === 1.25 ? 1.25 : 1.0;
      }

      function nextAudioRate(currentRate) {
        return normalizeAudioRate(currentRate) === 1.0 ? 1.25 : 1.0;
      }

      function selectBestVoice(voices, langCode) {
        if (!Array.isArray(voices) || !voices.length) return null;
        const target = String(langCode || 'en-US').toLowerCase();
        const prefix = target.split('-')[0];
        const exact = voices.find(v => String(v && v.lang || '').toLowerCase().replace('_', '-') === target);
        if (exact) return exact;
        const prefixed = voices.find(v => String(v && v.lang || '').toLowerCase().startsWith(prefix));
        return prefixed || null;
      }

      function hasMatchingVoice(voices, langCode) {
        // If voices array is empty (async load or iOS Safari OS default), treat as available
        if (!Array.isArray(voices) || voices.length === 0) return true;
        return Boolean(selectBestVoice(voices, langCode));
      }

      function cleanSpokenText(raw) {
        return String(raw || '')
          .replace(/[✦📖💡🙏🔥✨›▾▸◀▶■🔊⏸•·]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function extractReadableSegments(rootEl, opts) {
        if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return [];
        const includeLeader = Boolean(opts && opts.includeLeader);
        const candidates = rootEl.querySelectorAll('h2, h3, p, li, blockquote, .closing-prayer-title, .closing-prayer-text');
        const segments = [];
        const seen = new Set();

        candidates.forEach(el => {
          if (!el || seen.has(el)) return;
          if (!includeLeader && el.closest && el.closest('.leader-section')) return;
          if (el.closest && (
            el.closest('.prayer-collapsed .prayer-body') ||
            el.closest('.inline-ans-popover') ||
            el.closest('.hidden') ||
            el.closest('[aria-hidden="true"]') ||
            el.closest('button')
          )) return;
          // Avoid double-reading <p> inside <li>
          if (el.tagName === 'P' && el.closest && el.closest('li')) return;

          const clone = el.cloneNode(true);
          if (clone.querySelectorAll) {
            clone.querySelectorAll('button, .q-bible-btn, .inline-ans-btn, .inline-ans-popover, script, style, [aria-hidden="true"]').forEach(n => n.remove());
          }
          const text = cleanSpokenText(clone.textContent || '');
          if (!text || text.length < 2) return;
          seen.add(el);
          segments.push({ el, text, tag: (el.tagName || '').toLowerCase() });
        });

        return segments;
      }

      const api = {
        isSpeechSupported,
        getSpeechLang,
        normalizeAudioRate,
        nextAudioRate,
        selectBestVoice,
        hasMatchingVoice,
        cleanSpokenText,
        extractReadableSegments,
        SUPPORTED_RATES
      };

      if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
        return;
      }

      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const audioState = {
        playing: false,
        paused: false,
        rate: (() => {
          try { return normalizeAudioRate(localStorage.getItem(AUDIO_RATE_KEY)); } catch (_) { return 1.0; }
        })(),
        segments: [],
        index: 0,
        runToken: 0,
        activeEl: null,
        voices: [],
        voiceUnavailable: false
      };

      function getCurrentLang() {
        return (typeof state !== 'undefined' && state && state.lang === 'km') ? 'km' : 'em';
      }

      function clearActiveHighlight() {
        if (audioState.activeEl) {
          audioState.activeEl.classList.remove('audio-reading-active');
          audioState.activeEl = null;
        }
      }

      function setActiveHighlight(el) {
        clearActiveHighlight();
        if (!el) return;
        audioState.activeEl = el;
        el.classList.add('audio-reading-active');
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {}
      }

      function refreshVoices() {
        if (!isSpeechSupported(window)) return;
        try {
          const list = window.speechSynthesis.getVoices();
          if (Array.isArray(list)) audioState.voices = list;
        } catch (_) {}
      }

      function syncAudioBarUI() {
        const bar = document.getElementById('reader-audio-bar');
        if (!bar) return;

        if (!isSpeechSupported(window)) {
          bar.classList.add('hidden');
          return;
        }

        const isKo = getCurrentLang() === 'km';
        const langCode = getSpeechLang(getCurrentLang());
        refreshVoices();
        const voiceOk = hasMatchingVoice(audioState.voices, langCode);
        audioState.voiceUnavailable = !voiceOk;

        bar.classList.remove('hidden');

        const playBtn = document.getElementById('btn-audio-play');
        const stopBtn = document.getElementById('btn-audio-stop');
        const prevBtn = document.getElementById('btn-audio-prev');
        const nextBtn = document.getElementById('btn-audio-next');
        const speedBtn = document.getElementById('btn-audio-speed');
        const progPill = document.getElementById('audio-progress-pill');

        const isActive = audioState.playing || audioState.paused;

        if (playBtn) {
          playBtn.disabled = audioState.voiceUnavailable;
          playBtn.classList.toggle('active', audioState.playing && !audioState.paused);
          if (audioState.voiceUnavailable) {
            playBtn.textContent = isKo ? '🔇 음성 미지원' : '🔇 Voice Unavailable';
            playBtn.setAttribute('aria-label', isKo ? '이 기기에서 음성을 지원하지 않습니다' : 'Speech voice unavailable on this device');
          } else if (audioState.playing && !audioState.paused) {
            playBtn.textContent = isKo ? '⏸ 일시정지' : '⏸ Pause';
            playBtn.setAttribute('aria-label', isKo ? '읽기 일시정지' : 'Pause read-aloud');
          } else if (audioState.paused) {
            playBtn.textContent = isKo ? '▶ 계속 듣기' : '▶ Resume';
            playBtn.setAttribute('aria-label', isKo ? '계속 듣기' : 'Resume read-aloud');
          } else {
            playBtn.textContent = isKo ? '🔊 듣기' : '🔊 Listen';
            playBtn.setAttribute('aria-label', isKo ? '말씀·질문 읽어주기' : 'Listen to study read-aloud');
          }
        }

        if (stopBtn) {
          stopBtn.classList.toggle('hidden', !isActive);
          stopBtn.setAttribute('aria-label', isKo ? '읽기 정지' : 'Stop read-aloud');
          stopBtn.title = isKo ? '정지' : 'Stop';
        }
        if (prevBtn) {
          prevBtn.classList.toggle('hidden', !isActive);
          prevBtn.disabled = audioState.index <= 0;
          prevBtn.setAttribute('aria-label', isKo ? '이전 단락' : 'Previous section');
        }
        if (nextBtn) {
          nextBtn.classList.toggle('hidden', !isActive);
          nextBtn.disabled = audioState.segments.length === 0 || audioState.index >= audioState.segments.length - 1;
          nextBtn.setAttribute('aria-label', isKo ? '다음 단락' : 'Next section');
        }
        if (progPill) {
          progPill.classList.toggle('hidden', !isActive || audioState.segments.length === 0);
          if (isActive && audioState.segments.length > 0) {
            progPill.textContent = `${Math.min(audioState.index + 1, audioState.segments.length)} / ${audioState.segments.length}`;
          }
        }
        if (speedBtn) {
          speedBtn.textContent = `${audioState.rate === 1.25 ? '1.25x' : '1.0x'}`;
          speedBtn.classList.toggle('active', audioState.rate === 1.25);
          speedBtn.disabled = audioState.voiceUnavailable;
          speedBtn.setAttribute('aria-label', isKo ? `재생 속도 ${speedBtn.textContent}` : `Playback speed ${speedBtn.textContent}`);
        }
      }

      function stopReaderAudio() {
        audioState.runToken += 1;
        audioState.playing = false;
        audioState.paused = false;
        audioState.index = 0;
        clearActiveHighlight();
        if (isSpeechSupported(window)) {
          try { window.speechSynthesis.cancel(); } catch (_) {}
        }
        syncAudioBarUI();
      }

      function speakSegmentAt(idx, token) {
        if (token !== audioState.runToken) return;
        if (!isSpeechSupported(window)) {
          stopReaderAudio();
          return;
        }
        if (idx < 0 || idx >= audioState.segments.length) {
          stopReaderAudio();
          return;
        }

        audioState.index = idx;
        audioState.playing = true;
        audioState.paused = false;
        const seg = audioState.segments[idx];
        setActiveHighlight(seg.el);
        syncAudioBarUI();

        const langCode = getSpeechLang(getCurrentLang());
        refreshVoices();
        const voice = selectBestVoice(audioState.voices, langCode);

        try {
          window.speechSynthesis.cancel();
          const utt = new window.SpeechSynthesisUtterance(seg.text);
          utt.lang = langCode;
          utt.rate = audioState.rate;
          if (voice) utt.voice = voice;

          utt.onend = () => {
            if (token !== audioState.runToken) return;
            if (audioState.index + 1 < audioState.segments.length) {
              speakSegmentAt(audioState.index + 1, token);
            } else {
              stopReaderAudio();
            }
          };

          utt.onerror = (ev) => {
            if (token !== audioState.runToken) return;
            const errCode = ev && ev.error;
            if (errCode === 'canceled' || errCode === 'interrupted') return;
            stopReaderAudio();
          };

          window.speechSynthesis.speak(utt);
        } catch (_) {
          stopReaderAudio();
        }
      }

      function startOrToggleAudio() {
        if (!isSpeechSupported(window) || audioState.voiceUnavailable) return;

        // Pause if currently speaking
        if (audioState.playing && !audioState.paused) {
          audioState.paused = true;
          audioState.playing = false;
          try {
            if (typeof window.speechSynthesis.pause === 'function') {
              window.speechSynthesis.pause();
            } else {
              audioState.runToken += 1;
              window.speechSynthesis.cancel();
            }
          } catch (_) {}
          syncAudioBarUI();
          return;
        }

        // Resume if paused
        if (audioState.paused) {
          audioState.paused = false;
          audioState.playing = true;
          try {
            if (window.speechSynthesis.paused && typeof window.speechSynthesis.resume === 'function') {
              window.speechSynthesis.resume();
              syncAudioBarUI();
              return;
            }
          } catch (_) {}
          // Fallback if browser did not retain paused queue
          const token = ++audioState.runToken;
          speakSegmentAt(audioState.index, token);
          return;
        }

        // Fresh start
        const bodyEl = document.getElementById('reader-body');
        const includeLeader = Boolean(typeof state !== 'undefined' && state && state.leaderRevealed);
        audioState.segments = extractReadableSegments(bodyEl, { includeLeader });
        if (!audioState.segments.length) return;
        const token = ++audioState.runToken;
        speakSegmentAt(0, token);
      }

      function stepAudio(delta) {
        if (!audioState.segments.length) return;
        const nextIdx = Math.max(0, Math.min(audioState.segments.length - 1, audioState.index + delta));
        const token = ++audioState.runToken;
        speakSegmentAt(nextIdx, token);
      }

      function toggleAudioSpeed() {
        audioState.rate = nextAudioRate(audioState.rate);
        try { localStorage.setItem(AUDIO_RATE_KEY, String(audioState.rate)); } catch (_) {}
        if (audioState.playing && !audioState.paused && audioState.segments.length) {
          const token = ++audioState.runToken;
          speakSegmentAt(audioState.index, token);
        } else {
          syncAudioBarUI();
        }
      }

      function resetReaderAudio() {
        stopReaderAudio();
        audioState.segments = [];
        syncAudioBarUI();
      }

      function wireAudioControls() {
        document.getElementById('btn-audio-play')?.addEventListener('click', startOrToggleAudio);
        document.getElementById('btn-audio-stop')?.addEventListener('click', stopReaderAudio);
        document.getElementById('btn-audio-prev')?.addEventListener('click', () => stepAudio(-1));
        document.getElementById('btn-audio-next')?.addEventListener('click', () => stepAudio(1));
        document.getElementById('btn-audio-speed')?.addEventListener('click', toggleAudioSpeed);

        document.querySelectorAll('[data-lang-btn]').forEach(btn => {
          btn.addEventListener('click', () => {
            stopReaderAudio();
            setTimeout(syncAudioBarUI, 20);
          });
        });

        window.addEventListener('pagehide', stopReaderAudio);
        window.addEventListener('beforeunload', stopReaderAudio);
        window.addEventListener('popstate', () => {
          const readerEl = document.getElementById('view-reader');
          if (!readerEl || readerEl.classList.contains('hidden')) stopReaderAudio();
        });

        if (isSpeechSupported(window) && 'onvoiceschanged' in window.speechSynthesis) {
          try {
            window.speechSynthesis.addEventListener('voiceschanged', () => {
              refreshVoices();
              syncAudioBarUI();
            });
          } catch (_) {
            window.speechSynthesis.onvoiceschanged = () => {
              refreshVoices();
              syncAudioBarUI();
            };
          }
        }

        refreshVoices();
        syncAudioBarUI();
      }

      window.BSFAAudio = Object.assign({}, api, {
        getState: () => ({
          playing: audioState.playing,
          paused: audioState.paused,
          rate: audioState.rate,
          index: audioState.index,
          total: audioState.segments.length,
          voiceUnavailable: audioState.voiceUnavailable
        }),
        startOrToggleAudio,
        stopReaderAudio,
        stepAudio,
        toggleAudioSpeed,
        syncAudioBarUI
      });
      window.stopReaderAudio = stopReaderAudio;
      window.resetReaderAudio = resetReaderAudio;

      wireAudioControls();
    })();
