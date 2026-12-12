    // =========================================================================
    // v1.7.1: 1-Tap Offline-Friendly Study & Q.T. Audio Read-Aloud
    // =========================================================================
    (function initBsfaAudioModule() {
      const AUDIO_RATE_KEY = 'bsfa_audio_rate';
      const SUPPORTED_RATES = [1.0, 1.25];
      const MAX_CHUNK_CHARS = 180;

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
        const norm = v => String(v && v.lang || '').toLowerCase().replace('_', '-');

        // Prefer local OS voices (localService === true) over remote cloud voices
        const exactLocal = voices.find(v => norm(v) === target && v && v.localService === true);
        if (exactLocal) return exactLocal;
        const prefixLocal = voices.find(v => norm(v).startsWith(prefix) && v && v.localService === true);
        if (prefixLocal) return prefixLocal;
        const exactAny = voices.find(v => norm(v) === target);
        if (exactAny) return exactAny;
        const prefixAny = voices.find(v => norm(v).startsWith(prefix));
        return prefixAny || null;
      }

      function hasMatchingVoice(voices, langCode) {
        if (!Array.isArray(voices) || voices.length === 0) return true;
        return Boolean(selectBestVoice(voices, langCode));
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

        // Split on sentence-ending punctuation followed by whitespace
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
        getSpeechLang,
        normalizeAudioRate,
        nextAudioRate,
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
        voices: [],
        voiceUnavailable: false
      };

      function getCurrentLang() {
        return (typeof state !== 'undefined' && state && state.lang === 'km') ? 'km' : 'em';
      }

      function clearPendingTimer() {
        if (audioState.pendingSpeakTimer !== null) {
          clearTimeout(audioState.pendingSpeakTimer);
          audioState.pendingSpeakTimer = null;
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
        clearPendingTimer();
        audioState.playing = false;
        audioState.paused = false;
        audioState.index = 0;
        audioState.chunkIndex = 0;
        audioState.currentUtterance = null;
        clearActiveHighlight();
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
        const msg = isKo
          ? '음성 재생을 시작할 수 없습니다. 기기 음량과 음성 설정을 확인해 주세요.'
          : 'Unable to play audio. Please check your device volume or voice settings.';
        if (typeof showToast === 'function') {
          try { showToast(msg); } catch (_) {}
        }
      }

      function speakChunkAt(segIdx, chunkIdx, token, needsCancelFirst) {
        if (token !== audioState.runToken) return;
        if (!isSpeechSupported(window)) {
          stopReaderAudio();
          return;
        }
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

        const synth = window.speechSynthesis;
        const langCode = getSpeechLang(getCurrentLang());
        refreshVoices();
        const voice = selectBestVoice(audioState.voices, langCode);

        const queueUtterance = () => {
          if (token !== audioState.runToken) return;
          try {
            if (typeof synth.resume === 'function') {
              try { synth.resume(); } catch (_) {}
            }
            const utt = new window.SpeechSynthesisUtterance(chunks[chunkIdx]);
            utt.lang = langCode;
            utt.rate = audioState.rate;
            if (voice) utt.voice = voice;

            // Retain strong reference so Chrome never garbage-collects mid-speech
            audioState.currentUtterance = utt;

            utt.onend = () => {
              if (token !== audioState.runToken) return;
              if (chunkIdx + 1 < chunks.length) {
                speakChunkAt(segIdx, chunkIdx + 1, token, false);
              } else if (segIdx + 1 < audioState.segments.length) {
                speakChunkAt(segIdx + 1, 0, token, false);
              } else {
                stopReaderAudio();
              }
            };

            utt.onerror = (ev) => {
              if (token !== audioState.runToken) return;
              const errCode = ev && ev.error;
              if (errCode === 'canceled' || errCode === 'interrupted') return;
              notifyAudioError();
              stopReaderAudio();
            };

            synth.speak(utt);
          } catch (_) {
            notifyAudioError();
            stopReaderAudio();
          }
        };

        // Never call cancel() unconditionally on the same tick before speak()
        const isBusy = Boolean(synth.speaking || synth.pending || synth.paused);
        if (needsCancelFirst && isBusy) {
          clearPendingTimer();
          try { synth.cancel(); } catch (_) {}
          audioState.pendingSpeakTimer = setTimeout(() => {
            audioState.pendingSpeakTimer = null;
            queueUtterance();
          }, 60);
        } else {
          queueUtterance();
        }
      }

      function startOrToggleAudio() {
        if (!isSpeechSupported(window) || audioState.voiceUnavailable) return;
        const synth = window.speechSynthesis;

        // Pause if currently speaking
        if (audioState.playing && !audioState.paused) {
          audioState.paused = true;
          audioState.playing = false;
          try {
            if (typeof synth.pause === 'function') {
              synth.pause();
            } else {
              audioState.runToken += 1;
              if (synth.speaking || synth.pending) synth.cancel();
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
            if (synth.paused && typeof synth.resume === 'function') {
              synth.resume();
              syncAudioBarUI();
              return;
            }
          } catch (_) {}
          const token = ++audioState.runToken;
          speakChunkAt(audioState.index, audioState.chunkIndex, token, true);
          return;
        }

        // Fresh start directly inside the user gesture (no unconditional cancel)
        const bodyEl = document.getElementById('reader-body');
        const includeLeader = Boolean(typeof state !== 'undefined' && state && state.leaderRevealed);
        audioState.segments = extractReadableSegments(bodyEl, { includeLeader });
        if (!audioState.segments.length) return;
        const token = ++audioState.runToken;
        speakChunkAt(0, 0, token, false);
      }

      function stepAudio(delta) {
        if (!audioState.segments.length) return;
        const nextIdx = Math.max(0, Math.min(audioState.segments.length - 1, audioState.index + delta));
        const token = ++audioState.runToken;
        speakChunkAt(nextIdx, 0, token, true);
      }

      function toggleAudioSpeed() {
        audioState.rate = nextAudioRate(audioState.rate);
        try { localStorage.setItem(AUDIO_RATE_KEY, String(audioState.rate)); } catch (_) {}
        if (audioState.playing && !audioState.paused && audioState.segments.length) {
          const token = ++audioState.runToken;
          speakChunkAt(audioState.index, audioState.chunkIndex, token, true);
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
          chunkIndex: audioState.chunkIndex,
          total: audioState.segments.length,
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
