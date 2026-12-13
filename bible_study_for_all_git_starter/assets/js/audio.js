    // =========================================================================
    // v1.7.1: Per-Section 🔊 Audio + Sticky 2nd-Line Now Playing + Resume/Restart + Neural TTS Ready
    // =========================================================================
    (function initBsfaAudioModule() {
      const AUDIO_RATE_KEY = 'bsfa_audio_rate';
      const SUPPORTED_RATES = [1.0, 1.25];
      const MAX_CHUNK_CHARS = 110;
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
        if (isAppleMob && !isNaturalVoiceName(best.name) && best.default !== true) return null;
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
          .replace(/[✦📖💡🙏🔥✨›▾▸◀▶■🔊⏸⏮•·]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }

      function chunkTextBySentence(text, maxLen = MAX_CHUNK_CHARS) {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return [];

        const sentences = clean.split(/(?<=[.!?。？！])\s+/).filter(Boolean);
        const chunks = [];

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
          if (sent.length > maxLen) flushLongPiece(sent);
          else chunks.push(sent);
        }
        return chunks.length ? chunks : [clean];
      }

      function sliceFromWordBoundary(text, charOffset) {
        const str = String(text || '');
        const off = Math.max(0, Math.floor(Number(charOffset) || 0));
        if (off <= 0 || off >= str.length - 4) return { text: str, baseOffset: 0 };
        let start = off;
        // If mid-word, step back to start of that word so it doesn't clip a syllable
        while (start > 0 && !/\s/.test(str[start - 1])) start -= 1;
        while (start < str.length && /\s/.test(str[start])) start += 1;
        if (start >= str.length - 4) return { text: str, baseOffset: 0 };
        return { text: str.slice(start), baseOffset: start };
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
            clone.querySelectorAll('button, .btn-section-audio, .q-bible-btn, .inline-ans-btn, .inline-ans-popover, script, style, [aria-hidden="true"]').forEach(n => n.remove());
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
        sliceFromWordBoundary,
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
        barVisible: false,
        rate: (() => {
          try { return normalizeAudioRate(localStorage.getItem(AUDIO_RATE_KEY)); } catch (_) { return 1.0; }
        })(),
        sections: [],          // [{ id, title, containerEl, headingEl, btnEl, segments }]
        activeSectionId: null, // currently selected section id
        savedPos: {},          // { [sectionId]: { segIdx, chunkIdx, charOffset, audioTime } }
        index: 0,
        chunkIndex: 0,
        charOffset: 0,
        audioTime: 0,
        runToken: 0,
        activeEl: null,
        currentUtterance: null,
        pendingSpeakTimer: null,
        watchdogTimer: null,
        voices: [],
        voiceUnavailable: false,
        engine: 'speech',
        neuralAvailable: null,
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

      function getActiveSection() {
        if (!audioState.activeSectionId) return null;
        return audioState.sections.find(s => s.id === audioState.activeSectionId) || null;
      }

      function syncStickyAudioOffset() {
        const reader = document.getElementById('view-reader');
        const bar = document.getElementById('reader-audio-bar');
        if (!reader) return;
        const h = (bar && !bar.classList.contains('hidden')) ? (bar.offsetHeight || 42) : 0;
        reader.style.setProperty('--audio-bar-h', `${h}px`);
      }

      function syncSectionButtonsUI() {
        const isKo = getCurrentLang() === 'km';
        audioState.sections.forEach(sec => {
          if (!sec.btnEl) return;
          const isCurrent = sec.id === audioState.activeSectionId;
          const isPlayingThis = isCurrent && audioState.playing && !audioState.paused;
          const isPausedThis = isCurrent && audioState.paused;
          const hasSavedSpot = Boolean(audioState.savedPos[sec.id] && (audioState.savedPos[sec.id].segIdx > 0 || audioState.savedPos[sec.id].chunkIdx > 0 || audioState.savedPos[sec.id].charOffset > 0 || audioState.savedPos[sec.id].audioTime > 0.25));

          sec.btnEl.classList.toggle('playing', isPlayingThis);
          sec.btnEl.classList.toggle('paused', isPausedThis);
          sec.btnEl.disabled = audioState.voiceUnavailable;

          if (isPlayingThis) {
            sec.btnEl.textContent = isKo ? '⏸ 읽는 중' : '⏸ Playing';
          } else if (isPausedThis || hasSavedSpot) {
            sec.btnEl.textContent = isKo ? '▶ 이어 듣기' : '▶ Resume';
          } else {
            sec.btnEl.textContent = isKo ? '🔊 듣기' : '🔊 Listen';
          }
        });
      }

      function syncAudioBarUI() {
        const bar = document.getElementById('reader-audio-bar');
        if (!bar) return;

        const speechOk = isSpeechSupported(window);
        const neuralPossible = audioState.neuralAvailable === true;
        const isKo = getCurrentLang() === 'km';
        const langCode = getSpeechLang(getCurrentLang());
        refreshVoices();
        const voiceOk = neuralPossible || (speechOk && hasMatchingVoice(audioState.voices, langCode));
        audioState.voiceUnavailable = !voiceOk;

        const activeSec = getActiveSection();
        const shouldShowBar = Boolean(audioState.barVisible && activeSec && (speechOk || neuralPossible));
        bar.classList.toggle('hidden', !shouldShowBar);

        const titleEl = document.getElementById('audio-section-title');
        const progPill = document.getElementById('audio-progress-pill');
        const playBtn = document.getElementById('btn-audio-play');
        const restartBtn = document.getElementById('btn-audio-restart');
        const prevBtn = document.getElementById('btn-audio-prev');
        const nextBtn = document.getElementById('btn-audio-next');
        const speedBtn = document.getElementById('btn-audio-speed');
        const stopBtn = document.getElementById('btn-audio-stop');

        const segs = activeSec ? activeSec.segments : [];

        if (titleEl && activeSec) {
          titleEl.textContent = activeSec.title;
        }
        if (progPill) {
          progPill.textContent = segs.length ? `${Math.min(audioState.index + 1, segs.length)}/${segs.length}` : '';
        }
        if (playBtn) {
          playBtn.disabled = audioState.voiceUnavailable;
          playBtn.classList.toggle('active', audioState.playing && !audioState.paused);
          if (audioState.playing && !audioState.paused) {
            playBtn.textContent = '⏸';
            playBtn.setAttribute('aria-label', isKo ? '일시정지' : 'Pause');
            playBtn.title = isKo ? '일시정지' : 'Pause';
          } else {
            playBtn.textContent = '▶';
            playBtn.setAttribute('aria-label', isKo ? '이어 듣기' : 'Resume');
            playBtn.title = isKo ? '이어 듣기' : 'Resume';
          }
        }
        if (restartBtn) {
          restartBtn.setAttribute('aria-label', isKo ? '이 섹션 처음부터 다시 듣기' : 'Restart section from beginning');
          restartBtn.title = isKo ? '처음부터' : 'Restart';
        }
        if (prevBtn) {
          prevBtn.disabled = audioState.index <= 0;
          prevBtn.setAttribute('aria-label', isKo ? '이전 단락' : 'Previous paragraph');
        }
        if (nextBtn) {
          nextBtn.disabled = segs.length === 0 || audioState.index >= segs.length - 1;
          nextBtn.setAttribute('aria-label', isKo ? '다음 단락' : 'Next paragraph');
        }
        if (speedBtn) {
          speedBtn.textContent = `${audioState.rate === 1.25 ? '1.25x' : '1.0x'}`;
          speedBtn.classList.toggle('active', audioState.rate === 1.25);
          speedBtn.disabled = audioState.voiceUnavailable;
        }
        if (stopBtn) {
          stopBtn.setAttribute('aria-label', isKo ? '오디오 바 닫기' : 'Close audio bar');
          stopBtn.title = isKo ? '닫기' : 'Close';
        }

        syncSectionButtonsUI();
        syncStickyAudioOffset();
      }

      function haltPlaybackEngines() {
        audioState.runToken += 1;
        clearTimers();
        audioState.currentUtterance = null;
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
      }

      function saveCurrentSectionPosition() {
        if (audioState.activeSectionId) {
          const curTime = (audioState.engine === 'neural' && audioState.htmlAudio && Number.isFinite(audioState.htmlAudio.currentTime))
            ? audioState.htmlAudio.currentTime
            : audioState.audioTime;
          audioState.audioTime = curTime || 0;
          audioState.savedPos[audioState.activeSectionId] = {
            segIdx: audioState.index,
            chunkIdx: audioState.chunkIndex,
            charOffset: audioState.charOffset || 0,
            audioTime: audioState.audioTime || 0
          };
        }
      }

      // Close / dismiss sticky bar (remembers exact resume spot for current section!)
      function dismissAudioBar() {
        saveCurrentSectionPosition();
        haltPlaybackEngines();
        audioState.playing = false;
        audioState.paused = false;
        audioState.barVisible = false;
        clearActiveHighlight();
        syncAudioBarUI();
      }

      // Full stop (used when leaving study, going Home, or switching language)
      function stopReaderAudio() {
        haltPlaybackEngines();
        audioState.playing = false;
        audioState.paused = false;
        audioState.barVisible = false;
        audioState.activeSectionId = null;
        audioState.savedPos = {};
        audioState.index = 0;
        audioState.chunkIndex = 0;
        audioState.charOffset = 0;
        audioState.audioTime = 0;
        clearActiveHighlight();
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

      function advanceAfterChunk(sec, segIdx, chunkIdx, chunksLen, token) {
        if (token !== audioState.runToken) return;
        audioState.charOffset = 0;
        audioState.audioTime = 0;
        if (chunkIdx + 1 < chunksLen) {
          speakSectionChunk(sec, segIdx, chunkIdx + 1, token, false, 0, 0);
        } else if (segIdx + 1 < sec.segments.length) {
          speakSectionChunk(sec, segIdx + 1, 0, token, false, 0, 0);
        } else {
          // Section finished cleanly -> clear saved spot for this section so next tap starts from 0
          delete audioState.savedPos[sec.id];
          audioState.playing = false;
          audioState.paused = false;
          audioState.index = 0;
          audioState.chunkIndex = 0;
          clearActiveHighlight();
          syncAudioBarUI();
        }
      }

      async function tryNeuralTtsChunk(sec, text, langCode, segIdx, chunkIdx, chunksLen, token, resumeTime) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
        if (typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '')) return false;
        if (audioState.neuralAvailable === false) return false;
        const endpoint = getTtsEndpoint();
        if (!endpoint || typeof fetch !== 'function') return false;

        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = ctrl ? setTimeout(() => ctrl.abort(), 2600) : null;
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
            if (res.status === 400 || res.status === 404 || res.status === 405 || res.status === 501) {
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
          if (resumeTime && resumeTime > 0.2) {
            try { a.currentTime = resumeTime; } catch (_) {}
          }
          a.onended = () => {
            revokeBlobUrl();
            advanceAfterChunk(sec, segIdx, chunkIdx, chunksLen, token);
          };
          a.onerror = () => {
            revokeBlobUrl();
            if (token !== audioState.runToken) return;
            audioState.neuralAvailable = false;
            speakWithWebSpeech(sec, text, langCode, segIdx, chunkIdx, chunksLen, token, false, false);
          };
          await a.play();
          return true;
        } catch (_) {
          if (timeoutId) clearTimeout(timeoutId);
          if (audioState.neuralAvailable === null) audioState.neuralAvailable = false;
          return false;
        }
      }

      function speakWithWebSpeech(sec, text, langCode, segIdx, chunkIdx, chunksLen, token, needsCancelFirst, omitVoiceRetry, startOffset) {
        if (token !== audioState.runToken) return;
        if (!isSpeechSupported(window)) {
          dismissAudioBar();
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
            if (synth.paused && typeof synth.resume === 'function') {
              try { synth.resume(); } catch (_) {}
            }
            const sliced = sliceFromWordBoundary(text, startOffset || 0);
            const utt = new window.SpeechSynthesisUtterance(sliced.text);
            utt.lang = langCode;
            utt.rate = audioState.rate;
            if (voice) utt.voice = voice;

            audioState.currentUtterance = utt;
            audioState.charOffset = sliced.baseOffset;
            let started = false;

            utt.onboundary = (ev) => {
              if (token !== audioState.runToken) return;
              if (ev && typeof ev.charIndex === 'number' && ev.charIndex >= 0) {
                audioState.charOffset = sliced.baseOffset + ev.charIndex;
                saveCurrentSectionPosition();
              }
            };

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
              advanceAfterChunk(sec, segIdx, chunkIdx, chunksLen, token);
            };

            utt.onerror = (ev) => {
              clearTimers();
              if (token !== audioState.runToken) return;
              const errCode = ev && ev.error;
              if (errCode === 'canceled' || errCode === 'interrupted') return;
              if (!omitVoiceRetry && voice) {
                speakWithWebSpeech(sec, text, langCode, segIdx, chunkIdx, chunksLen, token, true, true);
                return;
              }
              notifyAudioError();
              dismissAudioBar();
            };

            synth.speak(utt);

            audioState.watchdogTimer = setTimeout(() => {
              audioState.watchdogTimer = null;
              if (token !== audioState.runToken || started || synth.speaking) return;
              if (!omitVoiceRetry && voice) {
                speakWithWebSpeech(sec, text, langCode, segIdx, chunkIdx, chunksLen, token, true, true);
              }
            }, 1600);
          } catch (_) {
            notifyAudioError();
            dismissAudioBar();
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

      function speakSectionChunk(sec, segIdx, chunkIdx, token, needsCancelFirst, startOffset, resumeTime) {
        if (token !== audioState.runToken || !sec || !sec.segments.length) return;
        const clampedSeg = Math.max(0, Math.min(sec.segments.length - 1, segIdx));
        const seg = sec.segments[clampedSeg];
        const chunks = Array.isArray(seg.chunks) && seg.chunks.length ? seg.chunks : [seg.text];
        const clampedChunk = Math.max(0, Math.min(chunks.length - 1, chunkIdx));

        audioState.activeSectionId = sec.id;
        audioState.barVisible = true;
        audioState.index = clampedSeg;
        audioState.chunkIndex = clampedChunk;
        audioState.charOffset = Math.max(0, Math.floor(Number(startOffset) || 0));
        audioState.audioTime = Math.max(0, Number(resumeTime) || 0);
        audioState.playing = true;
        audioState.paused = false;
        saveCurrentSectionPosition();

        if (clampedChunk === 0 || audioState.activeEl !== seg.el) {
          setActiveHighlight(seg.el);
        }
        syncAudioBarUI();

        const langCode = getSpeechLang(getCurrentLang());
        const chunkText = chunks[clampedChunk];

        // Auto-try Neural TTS MP3 on deployed hosts (never on 127.0.0.1/localhost)
        const isLocal = typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');
        if (!isLocal && audioState.neuralAvailable !== false) {
          tryNeuralTtsChunk(sec, chunkText, langCode, clampedSeg, clampedChunk, chunks.length, token, audioState.audioTime).then((ok) => {
            if (!ok && token === audioState.runToken) {
              speakWithWebSpeech(sec, chunkText, langCode, clampedSeg, clampedChunk, chunks.length, token, false, false, audioState.charOffset);
            }
          });
          return;
        }

        speakWithWebSpeech(sec, chunkText, langCode, clampedSeg, clampedChunk, chunks.length, token, needsCancelFirst, false, audioState.charOffset);
      }

      function playOrToggleSection(sectionId) {
        const sec = audioState.sections.find(s => s.id === sectionId);
        if (!sec || !sec.segments.length || audioState.voiceUnavailable) return;

        // If user taps the CURRENTLY PLAYING section -> Pause right where they are!
        if (audioState.activeSectionId === sectionId && audioState.playing && !audioState.paused) {
          pauseActiveAudio();
          return;
        }

        // If user taps the CURRENTLY PAUSED section -> Resume right where they left off!
        if (audioState.activeSectionId === sectionId && audioState.paused) {
          resumeActiveAudio();
          return;
        }

        // Switching from another section -> save old section's spot, halt it, and start/resume new section!
        if (audioState.activeSectionId && audioState.activeSectionId !== sectionId) {
          saveCurrentSectionPosition();
        }
        const wasActive = audioState.playing || audioState.paused;
        if (wasActive) haltPlaybackEngines();

        const saved = audioState.savedPos[sectionId] || { segIdx: 0, chunkIdx: 0, charOffset: 0, audioTime: 0 };
        const token = ++audioState.runToken;
        ensureHtmlAudio();
        speakSectionChunk(sec, saved.segIdx || 0, saved.chunkIdx || 0, token, wasActive, saved.charOffset || 0, saved.audioTime || 0);
      }

      function pauseActiveAudio() {
        if (!audioState.playing || audioState.paused) return;
        saveCurrentSectionPosition();
        audioState.paused = true;
        audioState.playing = false;
        if (audioState.engine === 'neural' && audioState.htmlAudio) {
          try { audioState.htmlAudio.pause(); } catch (_) {}
        } else if (isSpeechSupported(window)) {
          // Mobile WebKit & Android Chrome speechSynthesis.pause() is unreliable/no-op;
          // invalidate runToken first and cancel cleanly while keeping exact {index, chunkIndex, charOffset}.
          audioState.runToken += 1;
          clearTimers();
          audioState.currentUtterance = null;
          const synth = window.speechSynthesis;
          try {
            if (synth.speaking || synth.pending || synth.paused) synth.cancel();
          } catch (_) {}
        }
        syncAudioBarUI();
      }

      function resumeActiveAudio() {
        const sec = getActiveSection();
        if (!sec || audioState.voiceUnavailable) return;

        const saved = audioState.savedPos[sec.id] || {
          segIdx: audioState.index || 0,
          chunkIdx: audioState.chunkIndex || 0,
          charOffset: audioState.charOffset || 0,
          audioTime: audioState.audioTime || 0
        };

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
          }
          const token = ++audioState.runToken;
          speakSectionChunk(sec, saved.segIdx || 0, saved.chunkIdx || 0, token, true, saved.charOffset || 0, saved.audioTime || 0);
          return;
        }

        const token = ++audioState.runToken;
        speakSectionChunk(sec, saved.segIdx || 0, saved.chunkIdx || 0, token, false, saved.charOffset || 0, saved.audioTime || 0);
      }

      function togglePlayPauseBar() {
        if (audioState.playing && !audioState.paused) pauseActiveAudio();
        else resumeActiveAudio();
      }

      function restartActiveSection() {
        const sec = getActiveSection();
        if (!sec || !sec.segments.length) return;
        const wasActive = audioState.playing || audioState.paused;
        if (wasActive) haltPlaybackEngines();
        audioState.charOffset = 0;
        audioState.audioTime = 0;
        audioState.savedPos[sec.id] = { segIdx: 0, chunkIdx: 0, charOffset: 0, audioTime: 0 };
        const token = ++audioState.runToken;
        speakSectionChunk(sec, 0, 0, token, wasActive, 0, 0);
      }

      function stepAudio(delta) {
        const sec = getActiveSection();
        if (!sec || !sec.segments.length) return;
        const nextIdx = Math.max(0, Math.min(sec.segments.length - 1, audioState.index + delta));
        const wasActive = audioState.playing || audioState.paused;
        if (wasActive) haltPlaybackEngines();
        audioState.charOffset = 0;
        audioState.audioTime = 0;
        const token = ++audioState.runToken;
        speakSectionChunk(sec, nextIdx, 0, token, wasActive, 0, 0);
      }

      function toggleAudioSpeed() {
        audioState.rate = nextAudioRate(audioState.rate);
        try { localStorage.setItem(AUDIO_RATE_KEY, String(audioState.rate)); } catch (_) {}
        const sec = getActiveSection();
        if (sec && audioState.playing && !audioState.paused) {
          if (audioState.engine === 'neural' && audioState.htmlAudio) {
            try { audioState.htmlAudio.playbackRate = audioState.rate; } catch (_) {}
            syncAudioBarUI();
          } else {
            const curOff = audioState.charOffset || 0;
            haltPlaybackEngines();
            const token = ++audioState.runToken;
            speakSectionChunk(sec, audioState.index, audioState.chunkIndex, token, true, curOff, 0);
          }
        } else {
          syncAudioBarUI();
        }
      }

      // Inject compact 🔊 button right next to every readable section heading inside #reader-body
      function injectPerSectionAudioButtons() {
        audioState.sections = [];
        const bodyEl = document.getElementById('reader-body');
        if (!bodyEl) return;

        // Clean any old injected buttons
        bodyEl.querySelectorAll('.btn-section-audio').forEach(b => b.remove());
        if (!isSpeechSupported(window) && audioState.neuralAvailable !== true) return;

        const includeLeader = Boolean(typeof state !== 'undefined' && state && state.leaderRevealed);
        const cards = [...bodyEl.querySelectorAll('.worship-card, .closing-prayer-card')];
        let secNum = 0;

        cards.forEach(card => {
          if (!card) return;
          if (!includeLeader && card.closest('.leader-section')) return;
          if (card.classList.contains('prayer-collapsible') && card.classList.contains('prayer-collapsed')) return;

          const headingEl = card.querySelector('h2, h3, .closing-prayer-title');
          if (!headingEl) return;

          const segs = extractReadableSegments(card, { includeLeader });
          if (!segs.length) return;

          secNum += 1;
          const secId = `sec-audio-${secNum}`;
          const rawTitle = cleanSpokenText(headingEl.textContent || '');
          const shortTitle = rawTitle.length > 26 ? `${rawTitle.slice(0, 25)}…` : rawTitle;

          headingEl.classList.add('section-audio-heading');
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-section-audio';
          btn.dataset.audioSection = secId;
          btn.setAttribute('aria-label', `${rawTitle} audio`);
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            playOrToggleSection(secId);
          });
          headingEl.appendChild(btn);

          audioState.sections.push({
            id: secId,
            title: shortTitle || `Section ${secNum}`,
            containerEl: card,
            headingEl,
            btnEl: btn,
            segments: segs
          });
        });

        syncAudioBarUI();
      }

      function resetReaderAudio() {
        stopReaderAudio();
        injectPerSectionAudioButtons();
      }

      function wireAudioControls() {
        document.getElementById('btn-audio-play')?.addEventListener('click', togglePlayPauseBar);
        document.getElementById('btn-audio-restart')?.addEventListener('click', restartActiveSection);
        document.getElementById('btn-audio-stop')?.addEventListener('click', dismissAudioBar);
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

        refreshVoices();
        syncAudioBarUI();
      }

      window.BSFAAudio = Object.assign({}, api, {
        getState: () => ({
          playing: audioState.playing,
          paused: audioState.paused,
          barVisible: audioState.barVisible,
          activeSectionId: audioState.activeSectionId,
          activeSectionTitle: getActiveSection() ? getActiveSection().title : null,
          sectionCount: audioState.sections.length,
          rate: audioState.rate,
          index: audioState.index,
          chunkIndex: audioState.chunkIndex,
          charOffset: audioState.charOffset,
          savedPos: Object.assign({}, audioState.savedPos),
          engine: audioState.engine,
          hasCurrentUtterance: Boolean(audioState.currentUtterance),
          voiceUnavailable: audioState.voiceUnavailable
        }),
        playOrToggleSection,
        togglePlayPauseBar,
        restartActiveSection,
        dismissAudioBar,
        stopReaderAudio,
        stepAudio,
        toggleAudioSpeed,
        injectPerSectionAudioButtons,
        syncAudioBarUI
      });
      window.stopReaderAudio = stopReaderAudio;
      window.resetReaderAudio = resetReaderAudio;

      wireAudioControls();
    })();
