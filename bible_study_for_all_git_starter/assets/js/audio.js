    // =========================================================================
    // v1.7.1: 1-Tap Study & Q.T. Audio Read-Aloud (Sticky Bar + iPadOS Fix + Neural TTS Ready)
    // =========================================================================
    (function initBsfaAudioModule() {
      const AUDIO_RATE_KEY = 'bsfa_audio_rate';
      const SUPPORTED_RATES = [1.0, 1.25];
      const MAX_CHUNK_CHARS = 180;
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
          // iPadOS 13+ reports MacIntel with multi-touch
          return n.platform === 'MacIntel' && Number(n.maxTouchPoints || 0) > 1;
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

      function isNaturalVoiceName(name) {
        return /(premium|enhanced|siri|natural|neural|wavenet|studio|google)/i.test(String(name || ''));
      }

      function selectBestVoice(voices, langCode, opts) {
        if (!Array.isArray(voices) || !voices.length) return null;
        const target = String(langCode || 'en-US').toLowerCase();
        const prefix = target.split('-')[0];
        const norm = v => String(v && v.lang || '').toLowerCase().replace('_', '-');
        const online = opts && typeof opts.online === 'boolean'
          ? opts.online
          : (typeof navigator === 'undefined' || navigator.onLine !== false);
        const isAppleMob = Boolean(opts && opts.isAppleMobile);

        const matching = voices.filter(v => {
          const nl = norm(v);
          return nl === target || nl.startsWith(prefix);
        });
        if (!matching.length) return null;

        // When offline, filter to localService === true if any exist
        const pool = (!online && matching.some(v => v && v.localService === true))
          ? matching.filter(v => v && v.localService === true)
          : matching;

        const score = (v) => {
          let s = 0;
          const nl = norm(v);
          const name = String(v && v.name || '');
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

        // iPadOS/iOS Safari safety: if best voice is NOT Enhanced/Premium/Siri/default,
        // return null so Safari uses its guaranteed working OS default voice for utt.lang
        if (isAppleMob && !isNaturalVoiceName(best.name) && best.default !== true) {
          return null;
        }
        return best;
      }

      function hasMatchingVoice(voices, langCode) {
        if (!Array.isArray(voices) || voices.length === 0) return true;
        const target = String(langCode || 'en-US').toLowerCase();
        const prefix = target.split('-')[0];
        return voices.some(v => {
          const nl = String(v && v.lang || '').toLowerCase().replace('_', '-');
          return nl === target || nl.startsWith(prefix);
        });
      }

      function cleanSpokenText(raw) {
        return String(raw || '')
          .replace(/[✦📖💡🙏🔥✨›▾▸◀▶■🔊⏸•·]+/g, ' ')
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
        return chunks;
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
          if (el.tagName === 'P' && el.closest && el.closest('li')) return;

          const clone = el.cloneNode(true);
          if (clone.querySelectorAll) {
            clone.querySelectorAll('button, .q-bible-btn, .inline-ans-btn, .inline-ans-popover, script, style, [aria-hidden="true"]').forEach(n => n.remove());
          }
          const text = cleanSpokenText(clone.textContent || '');
          if (!text || text.length < 2) return;
          seen.add(el);
          segments.push({
            el,
            text,
            chunks: chunkTextBySentence(text, MAX_CHUNK_CHARS),
            tag: (el.tagName || '').toLowerCase()
          });
        });

        return segments;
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
        chunkIndex: 0,
        runToken: 0,
        activeEl: null,
        currentUtterance: null,
        pendingSpeakTimer: null,
        watchdogTimer: null,
        voices: [],
        voiceUnavailable: false,
        engine: 'speech', // 'neural' | 'speech'
        neuralAvailable: null, // null = untested, true = live, false = fallback to speech
        htmlAudio: null,
        currentBlobUrl: null
      };

      function getCurrentLang() {
        return (typeof state !== 'undefined' && state && state.lang === 'km') ? 'km' : 'em';
      }

      function getTtsEndpoint() {
        return (typeof window.BSFA_TTS_ENDPOINT === 'string' && window.BSFA_TTS_ENDPOINT)
          ? window.BSFA_TTS_ENDPOINT
          : DEFAULT_TTS_ENDPOINT;
      }

      function ensureHtmlAudio() {
        if (!audioState.htmlAudio && typeof Audio === 'function') {
          const a = new Audio();
          a.preload = 'auto';
          a.playsInline = true;
          audioState.htmlAudio = a;
        }
        return audioState.htmlAudio;
      }

      function revokeBlobUrl() {
        if (audioState.currentBlobUrl) {
          try { URL.revokeObjectURL(audioState.currentBlobUrl); } catch (_) {}
          audioState.currentBlobUrl = null;
        }
      }

      function clearTimers() {
        if (audioState.pendingSpeakTimer !== null) {
          clearTimeout(audioState.pendingSpeakTimer);
          audioState.pendingSpeakTimer = null;
        }
        if (audioState.watchdogTimer !== null) {
          clearTimeout(audioState.watchdogTimer);
          audioState.watchdogTimer = null;
        }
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

      function syncStickyAudioOffset() {
        const reader = document.getElementById('view-reader');
        const bar = document.getElementById('reader-audio-bar');
        if (!reader) return;
        const h = (bar && !bar.classList.contains('hidden')) ? (bar.offsetHeight || 44) : 0;
        reader.style.setProperty('--audio-bar-h', `${h}px`);
      }

      function syncAudioBarUI() {
        const bar = document.getElementById('reader-audio-bar');
        if (!bar) return;

        const speechOk = isSpeechSupported(window);
        const neuralPossible = audioState.neuralAvailable === true;
        if (!speechOk && !neuralPossible) {
          bar.classList.add('hidden');
          syncStickyAudioOffset();
          return;
        }

        const isKo = getCurrentLang() === 'km';
        const langCode = getSpeechLang(getCurrentLang());
        refreshVoices();
        const voiceOk = neuralPossible || hasMatchingVoice(audioState.voices, langCode);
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
        syncStickyAudioOffset();
      }

      function stopReaderAudio() {
        audioState.runToken += 1;
        clearTimers();
        audioState.playing = false;
        audioState.paused = false;
        audioState.index = 0;
        audioState.chunkIndex = 0;
        audioState.currentUtterance = null;
        clearActiveHighlight();
        if (audioState.htmlAudio) {
          try {
            audioState.htmlAudio.onended = null;
            audioState.htmlAudio.onerror = null;
            audioState.htmlAudio.pause();
            audioState.htmlAudio.removeAttribute('src');
          } catch (_) {}
        }
        revokeBlobUrl();
        if (isSpeechSupported(window)) {
          try {
            const synth = window.speechSynthesis;
            if (synth.speaking || synth.pending || synth.paused) {
              synth.cancel();
            }
          } catch (_) {}
        }
        syncAudioBarUI();
      }

      function notifyAudioError() {
        const isKo = getCurrentLang() === 'km';
        const isAppleMob = detectAppleMobile();
        const msg = isKo
          ? (isAppleMob
              ? '음성이 시작되지 않았습니다. iPad/iPhone 제어 센터의 무음(벨) 해제와 음량을 확인해 주세요.'
              : '음성 재생을 시작할 수 없습니다. 기기 음량과 음성 설정을 확인해 주세요.')
          : (isAppleMob
              ? 'Audio did not start. Please check that iPad/iPhone Silent mode (Bell) is off and volume is up.'
              : 'Unable to play audio. Please check your device volume or voice settings.');
        if (typeof showToast === 'function') {
          try { showToast(msg); } catch (_) {}
        }
      }

      function advanceAfterChunk(segIdx, chunkIdx, chunksLen, token) {
        if (token !== audioState.runToken) return;
        if (chunkIdx + 1 < chunksLen) {
          speakChunkAt(segIdx, chunkIdx + 1, token, false);
        } else if (segIdx + 1 < audioState.segments.length) {
          speakChunkAt(segIdx + 1, 0, token, false);
        } else {
          stopReaderAudio();
        }
      }

      async function tryNeuralTtsChunk(text, langCode, segIdx, chunkIdx, chunksLen, token) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
        if (audioState.neuralAvailable === false) return false;
        const endpoint = getTtsEndpoint();
        if (!endpoint || typeof fetch !== 'function') return false;

        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = ctrl ? setTimeout(() => ctrl.abort(), 2400) : null;
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang: langCode, rate: audioState.rate }),
            signal: ctrl ? ctrl.signal : undefined
          });
          if (timeoutId) clearTimeout(timeoutId);
          const ct = String(res.headers.get('Content-Type') || '').toLowerCase();
          if (!res.ok || !ct.startsWith('audio/')) {
            if (res.status === 404 || res.status === 405 || res.status === 501) {
              audioState.neuralAvailable = false;
            }
            return false;
          }
          const blob = await res.blob();
          if (token !== audioState.runToken) return true;
          audioState.neuralAvailable = true;
          audioState.engine = 'neural';
          const a = ensureHtmlAudio();
          if (!a) return false;
          revokeBlobUrl();
          const url = URL.createObjectURL(blob);
          audioState.currentBlobUrl = url;
          a.src = url;
          a.playbackRate = audioState.rate;
          a.onended = () => {
            revokeBlobUrl();
            advanceAfterChunk(segIdx, chunkIdx, chunksLen, token);
          };
          a.onerror = () => {
            revokeBlobUrl();
            if (token !== audioState.runToken) return;
            audioState.neuralAvailable = false;
            speakWithWebSpeech(text, langCode, segIdx, chunkIdx, chunksLen, token, false, false);
          };
          await a.play();
          return true;
        } catch (_) {
          if (timeoutId) clearTimeout(timeoutId);
          if (audioState.neuralAvailable === null) audioState.neuralAvailable = false;
          return false;
        }
      }

      function speakWithWebSpeech(text, langCode, segIdx, chunkIdx, chunksLen, token, needsCancelFirst, omitVoiceRetry) {
        if (token !== audioState.runToken) return;
        if (!isSpeechSupported(window)) {
          stopReaderAudio();
          return;
        }
        audioState.engine = 'speech';
        const synth = window.speechSynthesis;
        const isAppleMob = detectAppleMobile();
        refreshVoices();
        const voice = omitVoiceRetry
          ? null
          : selectBestVoice(audioState.voices, langCode, {
              online: typeof navigator === 'undefined' || navigator.onLine !== false,
              isAppleMobile: isAppleMob
            });

        const queueUtterance = () => {
          if (token !== audioState.runToken) return;
          clearTimers();
          try {
            // Only resume when actually paused (calling resume() when not paused stalls iPadOS Safari)
            if (synth.paused && typeof synth.resume === 'function') {
              try { synth.resume(); } catch (_) {}
            }
            const utt = new window.SpeechSynthesisUtterance(text);
            utt.lang = langCode;
            utt.rate = audioState.rate;
            if (voice) utt.voice = voice;

            audioState.currentUtterance = utt;
            let started = false;

            utt.onstart = () => {
              started = true;
              if (audioState.watchdogTimer !== null) {
                clearTimeout(audioState.watchdogTimer);
                audioState.watchdogTimer = null;
              }
            };

            utt.onend = () => {
              started = true;
              clearTimers();
              advanceAfterChunk(segIdx, chunkIdx, chunksLen, token);
            };

            utt.onerror = (ev) => {
              clearTimers();
              if (token !== audioState.runToken) return;
              const errCode = ev && ev.error;
              if (errCode === 'canceled' || errCode === 'interrupted') return;
              if (!omitVoiceRetry && voice) {
                speakWithWebSpeech(text, langCode, segIdx, chunkIdx, chunksLen, token, true, true);
                return;
              }
              notifyAudioError();
              stopReaderAudio();
            };

            synth.speak(utt);

            // Watchdog: if Safari/Chrome fails to start within 1600ms, retry once with OS default voice
            audioState.watchdogTimer = setTimeout(() => {
              audioState.watchdogTimer = null;
              if (token !== audioState.runToken || started || synth.speaking) return;
              if (!omitVoiceRetry && voice) {
                speakWithWebSpeech(text, langCode, segIdx, chunkIdx, chunksLen, token, true, true);
              }
            }, 1600);
          } catch (_) {
            notifyAudioError();
            stopReaderAudio();
          }
        };

        const isBusy = Boolean(synth.speaking || synth.pending || synth.paused);
        if (needsCancelFirst && isBusy) {
          clearTimers();
          try { synth.cancel(); } catch (_) {}
          audioState.pendingSpeakTimer = setTimeout(() => {
            audioState.pendingSpeakTimer = null;
            queueUtterance();
          }, 60);
        } else {
          queueUtterance();
        }
      }

      function speakChunkAt(segIdx, chunkIdx, token, needsCancelFirst) {
        if (token !== audioState.runToken) return;
        if (segIdx < 0 || segIdx >= audioState.segments.length) {
          stopReaderAudio();
          return;
        }

        const seg = audioState.segments[segIdx];
        const chunks = Array.isArray(seg.chunks) && seg.chunks.length ? seg.chunks : [seg.text];
        if (chunkIdx < 0 || chunkIdx >= chunks.length) {
          speakChunkAt(segIdx + 1, 0, token, false);
          return;
        }

        audioState.index = segIdx;
        audioState.chunkIndex = chunkIdx;
        audioState.playing = true;
        audioState.paused = false;
        if (chunkIdx === 0 || audioState.activeEl !== seg.el) {
          setActiveHighlight(seg.el);
        }
        syncAudioBarUI();

        const langCode = getSpeechLang(getCurrentLang());
        const chunkText = chunks[chunkIdx];

        // If Neural TTS endpoint is confirmed live, use MP3 <audio> directly
        if (audioState.neuralAvailable === true) {
          tryNeuralTtsChunk(chunkText, langCode, segIdx, chunkIdx, chunks.length, token).then((ok) => {
            if (!ok && token === audioState.runToken) {
              speakWithWebSpeech(chunkText, langCode, segIdx, chunkIdx, chunks.length, token, false, false);
            }
          });
          return;
        }

        // For synchronous iPadOS gesture compliance on first tap:
        // Probe neural TTS once in background on idle if untested; speak immediately via Web Speech
        // unless window.BSFA_TTS_ENDPOINT is explicitly configured.
        if (audioState.neuralAvailable === null && typeof window.BSFA_TTS_ENDPOINT === 'string' && window.BSFA_TTS_ENDPOINT) {
          tryNeuralTtsChunk(chunkText, langCode, segIdx, chunkIdx, chunks.length, token).then((ok) => {
            if (!ok && token === audioState.runToken) {
              speakWithWebSpeech(chunkText, langCode, segIdx, chunkIdx, chunks.length, token, false, false);
            }
          });
          return;
        }

        speakWithWebSpeech(chunkText, langCode, segIdx, chunkIdx, chunks.length, token, needsCancelFirst, false);
      }

      function startOrToggleAudio() {
        if (audioState.voiceUnavailable) return;

        // Pause if currently playing
        if (audioState.playing && !audioState.paused) {
          audioState.paused = true;
          audioState.playing = false;
          if (audioState.engine === 'neural' && audioState.htmlAudio) {
            try { audioState.htmlAudio.pause(); } catch (_) {}
          } else if (isSpeechSupported(window)) {
            const synth = window.speechSynthesis;
            try {
              if (typeof synth.pause === 'function') synth.pause();
              else {
                audioState.runToken += 1;
                if (synth.speaking || synth.pending) synth.cancel();
              }
            } catch (_) {}
          }
          syncAudioBarUI();
          return;
        }

        // Resume if paused
        if (audioState.paused) {
          audioState.paused = false;
          audioState.playing = true;
          if (audioState.engine === 'neural' && audioState.htmlAudio && audioState.htmlAudio.src) {
            try {
              audioState.htmlAudio.playbackRate = audioState.rate;
              audioState.htmlAudio.play().catch(() => {});
              syncAudioBarUI();
              return;
            } catch (_) {}
          } else if (isSpeechSupported(window)) {
            const synth = window.speechSynthesis;
            try {
              if (synth.paused && typeof synth.resume === 'function') {
                synth.resume();
                syncAudioBarUI();
                return;
              }
            } catch (_) {}
          }
          const token = ++audioState.runToken;
          speakChunkAt(audioState.index, audioState.chunkIndex, token, true);
          return;
        }

        // Fresh start directly inside user tap
        const bodyEl = document.getElementById('reader-body');
        const includeLeader = Boolean(typeof state !== 'undefined' && state && state.leaderRevealed);
        audioState.segments = extractReadableSegments(bodyEl, { includeLeader });
        if (!audioState.segments.length) return;

        // Unlock HTMLAudioElement synchronously inside gesture if neural TTS is active
        if (audioState.neuralAvailable === true || (typeof window.BSFA_TTS_ENDPOINT === 'string' && window.BSFA_TTS_ENDPOINT)) {
          ensureHtmlAudio();
        }
        const token = ++audioState.runToken;
        speakChunkAt(0, 0, token, false);
      }

      function stepAudio(delta) {
        if (!audioState.segments.length) return;
        const nextIdx = Math.max(0, Math.min(audioState.segments.length - 1, audioState.index + delta));
        if (audioState.htmlAudio) {
          try { audioState.htmlAudio.pause(); } catch (_) {}
        }
        const token = ++audioState.runToken;
        speakChunkAt(nextIdx, 0, token, true);
      }

      function toggleAudioSpeed() {
        audioState.rate = nextAudioRate(audioState.rate);
        try { localStorage.setItem(AUDIO_RATE_KEY, String(audioState.rate)); } catch (_) {}
        if (audioState.playing && !audioState.paused && audioState.segments.length) {
          if (audioState.engine === 'neural' && audioState.htmlAudio) {
            try { audioState.htmlAudio.playbackRate = audioState.rate; } catch (_) {}
            syncAudioBarUI();
          } else {
            const token = ++audioState.runToken;
            speakChunkAt(audioState.index, audioState.chunkIndex, token, true);
          }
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

        window.addEventListener('resize', syncStickyAudioOffset);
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

        // Silent one-time capability probe for Neural TTS endpoint (no UI delay)
        if (typeof fetch === 'function' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          const ep = getTtsEndpoint();
          fetch(ep, { method: 'OPTIONS' })
            .then(r => { if (r.ok || r.status === 204) audioState.neuralAvailable = true; })
            .catch(() => {});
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
          chunkIndex: audioState.chunkIndex,
          total: audioState.segments.length,
          engine: audioState.engine,
          neuralAvailable: audioState.neuralAvailable,
          hasCurrentUtterance: Boolean(audioState.currentUtterance),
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
