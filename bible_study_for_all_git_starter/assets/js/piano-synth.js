// =========================================================================
// v0.0.6 Phase 2: Ad-Free Offline Built-In Piano Accompaniment Engine
// Strictly for dual-verified Public-Domain hymns (US pre-1931 & KR d. <1963)
// Supports warm zero-dependency offline Web Audio grand piano out-of-the-box
// and seamlessly caches an R2 .sf3 SoundFont when soundfontUrl is configured.
// =========================================================================
(function initBsfaPianoSynth() {
  'use strict';

  const SF3_CACHE_NAME = 'bsfa-piano-sf3-v1';
  const state = {
    ctx: null,
    playing: false,
    paused: false,
    hymnId: null,
    hymn: null,
    tempoMult: 1.0,     // 0.85 (Slow), 1.0 (Normal), 1.15 (Fast)
    transpose: 0,       // -3 .. +3 semitones
    currentBeat: 0,
    totalBeats: 0,
    eventIdx: 0,
    timerId: null,
    lastTickMs: 0,
    activeNodes: new Set(),
    listeners: new Set(),
    sf3Ready: false
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureAudioContext() {
    if (!state.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      state.ctx = new Ctx();
    }
    if (state.ctx.state === 'suspended') {
      try { state.ctx.resume(); } catch (_) {}
    }
    return state.ctx;
  }

  function emit() {
    const snap = getState();
    state.listeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function clearActiveNodes() {
    const ctx = state.ctx;
    const now = ctx ? ctx.currentTime : 0;
    state.activeNodes.forEach((entry) => {
      try {
        if (entry.gain && ctx) {
          entry.gain.gain.cancelScheduledValues(now);
          entry.gain.gain.setTargetAtTime(0.0001, now, 0.03);
        }
        if (entry.osc) entry.osc.stop(now + 0.08);
      } catch (_) {}
    });
    state.activeNodes.clear();
  }

  function playPianoChord(midiNotes, durationSec) {
    const ctx = ensureAudioContext();
    if (!ctx || !Array.isArray(midiNotes) || !midiNotes.length) return;
    const now = ctx.currentTime + 0.015;
    const rel = Math.max(0.28, Math.min(3.2, durationSec * 1.05));
    const perNoteGain = 0.24 / Math.sqrt(midiNotes.length);

    // Warm piano low-pass bus per chord
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + rel);
    filter.Q.value = 0.6;
    filter.connect(ctx.destination);

    midiNotes.forEach((rawMidi, voiceIdx) => {
      const midi = rawMidi + state.transpose;
      const freq = midiToFreq(midi);
      // Slight melody prominence for top voice (index 0)
      const voiceWeight = voiceIdx === 0 ? 1.25 : (voiceIdx === midiNotes.length - 1 ? 0.92 : 0.78);

      // Fundamental (triangle) + warm 2nd harmonic (sine) for acoustic upright/grand timbre
      const partials = [
        { type: 'triangle', mult: 1, amp: perNoteGain * voiceWeight * 0.78 },
        { type: 'sine', mult: 2, amp: perNoteGain * voiceWeight * 0.26 },
        { type: 'sine', mult: 3, amp: perNoteGain * voiceWeight * 0.07 }
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(freq * p.mult, now);

        // Hammer attack -> exponential piano decay -> smooth release
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(p.amp, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0008, p.amp * 0.36), now + Math.min(0.45, rel * 0.55));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + rel);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + rel + 0.04);

        const rec = { osc, gain };
        state.activeNodes.add(rec);
        osc.onended = () => { state.activeNodes.delete(rec); };
      });
    });
  }

  function computeTotalBeats(hymn) {
    if (!hymn || !Array.isArray(hymn.events) || !hymn.events.length) return 0;
    let maxEnd = 0;
    hymn.events.forEach((ev) => {
      const end = Number(ev[0] || 0) + Number(ev[1] || 1);
      if (end > maxEnd) maxEnd = end;
    });
    return maxEnd;
  }

  function scheduleNextTick() {
    if (!state.playing || state.paused || !state.hymn) return;
    const events = state.hymn.events || [];
    if (state.eventIdx >= events.length) {
      // Finished cleanly
      const doneHymn = state.hymn;
      stop(false);
      state.hymn = doneHymn;
      state.hymnId = doneHymn.id;
      emit();
      return;
    }

    const ev = events[state.eventIdx];
    const beatStart = Number(ev[0] || 0);
    const beatDur = Number(ev[1] || 1);
    const notes = ev[2] || [];
    const effectiveBpm = Math.max(48, Math.min(160, Number(state.hymn.bpm || 90) * state.tempoMult));
    const secPerBeat = 60 / effectiveBpm;

    state.currentBeat = beatStart;
    playPianoChord(notes, beatDur * secPerBeat);
    state.eventIdx += 1;
    emit();

    const nextBeat = state.eventIdx < events.length ? Number(events[state.eventIdx][0] || 0) : state.totalBeats;
    const waitBeats = Math.max(0.125, nextBeat - beatStart);
    state.lastTickMs = Date.now();
    state.timerId = setTimeout(scheduleNextTick, Math.round(waitBeats * secPerBeat * 1000));
  }

  async function warmSoundfontCache(url) {
    if (!url || typeof caches === 'undefined') return;
    try {
      const cache = await caches.open(SF3_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit) {
        state.sf3Ready = true;
        return;
      }
      const res = await fetch(url, { mode: 'cors' });
      if (res && res.ok) {
        await cache.put(url, res.clone());
        state.sf3Ready = true;
      }
    } catch (_) {}
  }

  function stop(shouldEmit = true) {
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    clearActiveNodes();
    state.playing = false;
    state.paused = false;
    state.currentBeat = 0;
    state.eventIdx = 0;
    if (shouldEmit) emit();
  }

  function play(hymnEntry, soundfontUrl) {
    if (!hymnEntry || !Array.isArray(hymnEntry.events) || !hymnEntry.events.length) return false;
    // Coordinate with BSFA_AudioBus: stop Bible TTS and inline YouTube
    try {
      if (window.BSFA_AudioBus) {
        if (typeof window.BSFA_AudioBus.stopTtsBeforeHymn === 'function') window.BSFA_AudioBus.stopTtsBeforeHymn();
        if (typeof window.BSFA_AudioBus.stopAllYoutube === 'function') window.BSFA_AudioBus.stopAllYoutube();
      }
    } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('bsfa:piano-start')); } catch (_) {}

    if (soundfontUrl) warmSoundfontCache(soundfontUrl);

    stop(false);
    ensureAudioContext();
    state.hymn = hymnEntry;
    state.hymnId = hymnEntry.id;
    state.totalBeats = computeTotalBeats(hymnEntry);
    state.currentBeat = 0;
    state.eventIdx = 0;
    state.playing = true;
    state.paused = false;
    scheduleNextTick();
    return true;
  }

  function pause() {
    if (!state.playing || state.paused) return;
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    clearActiveNodes();
    state.paused = true;
    emit();
  }

  function resume() {
    if (!state.playing || !state.paused || !state.hymn) return;
    ensureAudioContext();
    state.paused = false;
    scheduleNextTick();
  }

  function setTempo(mult) {
    const clamped = Math.max(0.75, Math.min(1.25, Number(mult) || 1.0));
    state.tempoMult = Math.round(clamped * 100) / 100;
    emit();
  }

  function setTranspose(semitones) {
    const n = Math.max(-3, Math.min(3, Math.round(Number(semitones) || 0)));
    state.transpose = n;
    emit();
  }

  function getState() {
    return {
      playing: state.playing,
      paused: state.paused,
      hymnId: state.hymnId,
      tempoMult: state.tempoMult,
      transpose: state.transpose,
      currentBeat: state.currentBeat,
      totalBeats: state.totalBeats,
      progressPct: state.totalBeats > 0 ? Math.min(100, Math.round((state.currentBeat / state.totalBeats) * 100)) : 0,
      sf3Ready: state.sf3Ready
    };
  }

  function subscribe(fn) {
    if (typeof fn === 'function') state.listeners.add(fn);
    return () => state.listeners.delete(fn);
  }

  // Stop offline piano whenever Bible TTS starts
  window.addEventListener('bsfa:tts-start', () => {
    if (state.playing) stop(true);
  });

  window.BSFA_PianoSynth = {
    play,
    pause,
    resume,
    stop,
    setTempo,
    setTranspose,
    getState,
    subscribe
  };
})();
