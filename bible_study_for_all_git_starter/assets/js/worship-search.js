// =========================================================================
// v0.0.5 Global Search, 66-Book Opening Hymn Card & Family Worship Presenter
// =========================================================================
(function initWorshipAndSearch() {
  'use strict';

  const esc = (str) => {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const isKoLang = () => (typeof state !== 'undefined' && state.lang === 'km');

  function getBookSlug(study) {
    if (!study) return '';
    const order = Number(study.bookOrder || 0);
    const meta = (typeof BOOK_BY_ORDER !== 'undefined' && order) ? BOOK_BY_ORDER.get(order) : null;
    const enName = (meta && meta.en) || study.bookEn || study.book || '';
    return String(enName).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function getStudyPassageTuple(study) {
    if (!study) return [0, 0, 0, 0];
    if (typeof parseVerseTuple === 'function') return parseVerseTuple(study);
    const ch = Number(study.chapter) || 0;
    return [Number(study.bookOrder) || 0, ch, 0, 0];
  }

  // =======================================================================
  // 1. HYMN METADATA LOADER & SMART RESOLVER (Option A Metadata-Only)
  // =======================================================================
  let hymnIndexCache = undefined; // undefined = not fetched, null = unavailable
  const hymnBookCache = new Map(); // `${lang}:${slug}` -> object | null
  const hymnYtMapCache = new Map(); // lang -> { hymns: { "305": { ytId, title, channel } } } | null
  let pdPianoManifestCache = undefined; // undefined = not loaded, null = unavailable
  const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
  const inlineYtState = { studyOpenId: null, studyMode: null, worshipOpenId: null, worshipMode: null, studyPianoOpen: false, worshipPianoOpen: false };

  // Phase 1 AudioBus: mutually exclusive playback between Bible TTS and inline YouTube hymn player
  const BSFA_AudioBus = window.BSFA_AudioBus || {
    stopAllYoutube() {
      document.querySelectorAll('iframe.bsfa-yt-iframe').forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
            'https://www.youtube-nocookie.com'
          );
        } catch (_) {}
      });
    },
    stopTtsBeforeHymn() {
      try {
        if (typeof stopBiblePlayback === 'function') stopBiblePlayback();
      } catch (_) {}
      try {
        if (window.speechSynthesis && window.speechSynthesis.speaking) window.speechSynthesis.cancel();
      } catch (_) {}
    }
  };
  window.BSFA_AudioBus = BSFA_AudioBus;
  BSFA_AudioBus.stopAllPiano = function() {
    try { if (window.BSFA_PianoSynth) window.BSFA_PianoSynth.stop(); } catch (_) {}
  };
  window.addEventListener('bsfa:tts-start', () => {
    BSFA_AudioBus.stopAllYoutube();
    BSFA_AudioBus.stopAllPiano();
  });
  window.addEventListener('bsfa:piano-start', () => {
    BSFA_AudioBus.stopAllYoutube();
    inlineYtState.studyOpenId = null;
    inlineYtState.studyMode = null;
    inlineYtState.worshipOpenId = null;
    inlineYtState.worshipMode = null;
  });

  async function loadPdPianoManifest() {
    if (pdPianoManifestCache !== undefined) return pdPianoManifestCache;
    try {
      const res = await fetch('./data/hymns/pd_piano_manifest.json', { cache: 'no-cache' });
      if (!res.ok) {
        pdPianoManifestCache = null;
        return null;
      }
      const data = await res.json();
      pdPianoManifestCache = (data && Array.isArray(data.hymns)) ? data : null;
      return pdPianoManifestCache;
    } catch (_) {
      pdPianoManifestCache = null;
      return null;
    }
  }

  function resolvePdPianoTrack(hymn, lang) {
    if (!hymn || !hymn.number || !pdPianoManifestCache || !Array.isArray(pdPianoManifestCache.hymns)) return null;
    const num = Number(hymn.number);
    if (!Number.isFinite(num) || num <= 0) return null;
    const keyField = lang === 'em' ? 'emNumber' : 'kmNumber';
    return pdPianoManifestCache.hymns.find((item) => Number(item[keyField]) === num) || null;
  }

  function buildInlinePianoPlayerHtml(pdEntry, isKo, scope) {
    if (!pdEntry || !window.BSFA_PianoSynth) return '';
    const st = window.BSFA_PianoSynth.getState();
    const isThis = st.hymnId === pdEntry.id;
    const isPlaying = isThis && st.playing && !st.paused;
    const isPaused = isThis && st.playing && st.paused;
    const tempo = st.tempoMult || 1.0;
    const tr = st.transpose || 0;
    const pct = isThis ? st.progressPct : 0;
    const keyText = tr === 0 ? (isKo ? '원키' : 'Orig') : (tr > 0 ? `+${tr}` : `${tr}`);
    return `
      <div class="bsfa-piano-player" data-bsfa-piano-scope="${scope}" data-bsfa-piano-id="${esc(pdEntry.id)}">
        <div class="bsfa-piano-top">
          <div class="bsfa-piano-meta">
            <span class="bsfa-piano-badge">🎼 ${isKo ? '무광고 · 오프라인 피아노' : 'Ad-Free · Offline Piano'}</span>
            <span class="bsfa-piano-tune">${esc(pdEntry.tune || '')} · ${esc(pdEntry.keyLabel || '')}</span>
          </div>
          <button type="button" class="bsfa-yt-close-btn" data-bsfa-piano-close="${scope}">${isKo ? '닫기 ✕' : 'Close ✕'}</button>
        </div>
        <div class="bsfa-piano-progress-track" aria-hidden="true"><div class="bsfa-piano-progress-fill" style="width:${pct}%;"></div></div>
        <div class="bsfa-piano-controls">
          <div class="bsfa-piano-transport">
            <button type="button" class="bsfa-piano-ctrl-btn primary" data-bsfa-piano-toggle="${scope}">
              ${isPlaying ? (isKo ? '⏸ 일시정지' : '⏸ Pause') : (isPaused ? (isKo ? '▶ 이어 듣기' : '▶ Resume') : (isKo ? '▶ 반주 재생' : '▶ Play'))}
            </button>
            <button type="button" class="bsfa-piano-ctrl-btn" data-bsfa-piano-stop="${scope}">⏹ ${isKo ? '정지' : 'Stop'}</button>
          </div>
          <div class="bsfa-piano-group" role="group" aria-label="${isKo ? '속도' : 'Tempo'}">
            <span class="bsfa-piano-lbl">${isKo ? '속도' : 'Tempo'}</span>
            <button type="button" class="bsfa-piano-pill${tempo < 0.92 ? ' active' : ''}" data-bsfa-piano-tempo="0.85">${isKo ? '느리게' : 'Slow'}</button>
            <button type="button" class="bsfa-piano-pill${tempo >= 0.92 && tempo <= 1.08 ? ' active' : ''}" data-bsfa-piano-tempo="1.0">${isKo ? '보통' : 'Normal'}</button>
            <button type="button" class="bsfa-piano-pill${tempo > 1.08 ? ' active' : ''}" data-bsfa-piano-tempo="1.15">${isKo ? '빠르게' : 'Fast'}</button>
          </div>
          <div class="bsfa-piano-group" role="group" aria-label="${isKo ? '조옮김' : 'Key'}">
            <span class="bsfa-piano-lbl">${isKo ? '조옮김' : 'Key'}</span>
            <button type="button" class="bsfa-piano-pill" data-bsfa-piano-tr="-1" aria-label="Lower key">−</button>
            <span class="bsfa-piano-key-val">${esc(keyText)}</span>
            <button type="button" class="bsfa-piano-pill" data-bsfa-piano-tr="1" aria-label="Raise key">+</button>
          </div>
        </div>
      </div>
    `;
  }

  function wireInlinePianoControls(container, pdEntry, scope, onRerender) {
    if (!container || !pdEntry || !window.BSFA_PianoSynth) return;
    const sf3Url = (pdPianoManifestCache && pdPianoManifestCache.soundfontUrl) || window.BSFA_PIANO_SF3_URL || '';
    container.querySelector(`[data-bsfa-piano-toggle="${scope}"]`)?.addEventListener('click', () => {
      const st = window.BSFA_PianoSynth.getState();
      if (st.hymnId === pdEntry.id && st.playing && !st.paused) {
        window.BSFA_PianoSynth.pause();
      } else if (st.hymnId === pdEntry.id && st.playing && st.paused) {
        window.BSFA_PianoSynth.resume();
      } else {
        window.BSFA_PianoSynth.play(pdEntry, sf3Url);
      }
      onRerender();
    });
    container.querySelector(`[data-bsfa-piano-stop="${scope}"]`)?.addEventListener('click', () => {
      window.BSFA_PianoSynth.stop();
      onRerender();
    });
    container.querySelector(`[data-bsfa-piano-close="${scope}"]`)?.addEventListener('click', () => {
      window.BSFA_PianoSynth.stop();
      if (scope === 'study') inlineYtState.studyPianoOpen = false;
      else inlineYtState.worshipPianoOpen = false;
      onRerender();
    });
    container.querySelectorAll('[data-bsfa-piano-tempo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.BSFA_PianoSynth.setTempo(Number(btn.dataset.bsfaPianoTempo) || 1.0);
        onRerender();
      });
    });
    container.querySelectorAll('[data-bsfa-piano-tr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.bsfaPianoTr) || 0;
        const cur = window.BSFA_PianoSynth.getState().transpose || 0;
        window.BSFA_PianoSynth.setTranspose(cur + delta);
        onRerender();
      });
    });
  }

  if (window.BSFA_PianoSynth && typeof window.BSFA_PianoSynth.subscribe === 'function') {
    window.BSFA_PianoSynth.subscribe((snap) => {
      document.querySelectorAll('.bsfa-piano-player').forEach((box) => {
        const fill = box.querySelector('.bsfa-piano-progress-fill');
        if (fill && box.dataset.bsfaPianoId === snap.hymnId) {
          fill.style.width = `${snap.progressPct}%`;
        }
      });
    });
  }

  async function loadHymnYtMap(lang) {
    const key = lang === 'em' ? 'em' : 'km';
    if (hymnYtMapCache.has(key)) return hymnYtMapCache.get(key);
    try {
      const res = await fetch(`./data/hymns/yt_map_${key}.json`, { cache: 'no-cache' });
      if (!res.ok) {
        hymnYtMapCache.set(key, null);
        return null;
      }
      const data = await res.json();
      hymnYtMapCache.set(key, data && typeof data === 'object' ? data : null);
      return hymnYtMapCache.get(key);
    } catch (_) {
      hymnYtMapCache.set(key, null);
      return null;
    }
  }

  function validYtId(v) {
    return (typeof v === 'string' && YT_ID_RE.test(v)) ? v : null;
  }

  function resolveHymnTracks(hymn, lang) {
    const out = { vocal: null, inst: null };
    if (!hymn) return out;
    const map = hymnYtMapCache.get(lang === 'em' ? 'em' : 'km');
    const entry = (map && map.hymns && hymn.number) ? map.hymns[String(hymn.number)] : null;
    if (entry && typeof entry === 'object') {
      out.vocal = validYtId(entry.vocal && typeof entry.vocal === 'object' ? entry.vocal.ytId : entry.vocal);
      out.inst = validYtId(entry.inst && typeof entry.inst === 'object' ? entry.inst.ytId : entry.inst);
      // Backward compatibility with single-ytId yt_map_km.json
      const fallbackId = validYtId(entry.ytId);
      if (fallbackId && !out.vocal && !out.inst) {
        const t = String(entry.title || '');
        if (/반주|MR|피아노|연주|오르간|instrumental|piano/i.test(t)) {
          out.inst = fallbackId;
        } else {
          out.vocal = fallbackId;
        }
      }
    } else if (typeof entry === 'string') {
      out.inst = validYtId(entry);
    }
    if (!out.inst && !out.vocal && validYtId(hymn.ytId)) {
      out.inst = validYtId(hymn.ytId);
    }
    return out;
  }

  function buildTrackSearchUrl(hymn, mode, isKo) {
    const num = hymn && hymn.number ? (isKo ? `새찬송가 ${hymn.number}장` : `Hymn ${hymn.number}`) : '';
    const title = (hymn && hymn.title) || '';
    const suffix = mode === 'vocal'
      ? (isKo ? '찬양 가사 악보' : 'hymn vocal lyrics')
      : (isKo ? '피아노 반주 MR 악보' : 'hymn piano instrumental lyrics');
    return buildYoutubeSearchUrl(`${num} ${title} ${suffix}`.trim());
  }

  function buildInlineYtPlayerHtml(ytId, title, isKo, closeAttr) {
    const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?playsinline=1&rel=0&enablejsapi=1`;
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(ytId)}`;
    return `
      <div class="bsfa-yt-inline-wrap" role="region" aria-label="${esc(title)}">
        <iframe
          class="bsfa-yt-iframe"
          src="${esc(embedSrc)}"
          title="${esc(title)}"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
        <div class="bsfa-yt-legal-bar">
          <div class="bsfa-yt-sheet-hint">${isKo ? '🎼 악보·가사는 영상 우측 하단 전체화면(⛶)으로 크게 보실 수 있습니다.' : '🎼 Tap fullscreen (⛶) on the video for larger sheet music & lyrics.'}</div>
          <div class="bsfa-yt-legal-row">
          <div class="bsfa-yt-legal-links">
            <a href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">${isKo ? 'YouTube에서 열기 ↗' : 'Open on YouTube ↗'}</a>
            <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">${isKo ? 'YouTube 이용약관' : 'YouTube Terms'}</a>
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">${isKo ? 'Google 개인정보처리방침' : 'Google Privacy'}</a>
          </div>
          <button type="button" class="bsfa-yt-close-btn" ${closeAttr}="1">${isKo ? '플레이어 닫기 ✕' : 'Close Player ✕'}</button>
          </div>
        </div>
      </div>
    `;
  }

  async function loadHymnIndex() {
    if (hymnIndexCache !== undefined) return hymnIndexCache;
    try {
      const res = await fetch('./data/hymns/index.json', { cache: 'no-cache' });
      if (!res.ok) {
        hymnIndexCache = null;
        return null;
      }
      hymnIndexCache = await res.json();
      return hymnIndexCache;
    } catch (_) {
      hymnIndexCache = null;
      return null;
    }
  }

  async function loadBookHymns(lang, bookSlug) {
    if (!bookSlug) return null;
    const key = `${lang}:${bookSlug}`;
    if (hymnBookCache.has(key)) return hymnBookCache.get(key);
    try {
      // Trigger index load once in parallel/background if not yet loaded
      loadHymnIndex().catch(() => {});
      const res = await fetch(`./data/hymns/${encodeURIComponent(lang)}/${encodeURIComponent(bookSlug)}.json`, { cache: 'no-cache' });
      if (!res.ok) {
        hymnBookCache.set(key, null);
        return null;
      }
      const data = await res.json();
      hymnBookCache.set(key, data || null);
      return data || null;
    } catch (_) {
      hymnBookCache.set(key, null);
      return null;
    }
  }

  function parseRangePair(raw) {
    if (!raw) return null;
    if (typeof raw === 'object' && !Array.isArray(raw)) {
      const s = Number(raw.startVerse ?? raw.start ?? raw.from ?? 0);
      const e = Number(raw.endVerse ?? raw.end ?? raw.to ?? s);
      if (s > 0) return [s, Math.max(s, e)];
    }
    const str = String(raw).trim();
    if (!str) return null;
    // Handle "8:31 ~ 8:39", "10:1-12", "1-12", or "5"
    const parts = str.split(/[~–-]/).map(p => p.trim()).filter(Boolean);
    const parseEndpoint = (seg) => {
      const ci = seg.lastIndexOf(':');
      const vStr = ci >= 0 ? seg.slice(ci + 1) : seg;
      const m = vStr.match(/\d+/);
      return m ? Number(m[0]) : 0;
    };
    if (parts.length >= 2) {
      const s = parseEndpoint(parts[0]);
      const e = parseEndpoint(parts[parts.length - 1]);
      if (s > 0) return [s, Math.max(s, e || s)];
    }
    const s = parseEndpoint(str);
    return s > 0 ? [s, s] : null;
  }

  function normalizeHymnItem(raw, lang) {
    if (!raw) return null;
    if (typeof raw === 'number' || typeof raw === 'string') {
      const num = String(raw).trim();
      if (!num) return null;
      const isKo = lang === 'km';
      return {
        number: num,
        title: isKo ? `찬송가 ${num}장` : `Hymn #${num}`,
        legacyNumber: '',
        reason: '',
        youtubeQuery: isKo ? `새찬송가 ${num}장 반주` : `Trinity Hymnal ${num} instrumental`
      };
    }
    const num = raw.number ?? raw.chapter ?? raw.hymnNumber ?? raw.newHymn ?? raw.trinityNumber ?? raw.id ?? '';
    const title = raw.title ?? raw.name ?? raw.hymnTitle ?? '';
    const legacy = raw.oldChapter ?? raw.unifiedNumber ?? raw.tongil ?? raw.legacyNumber ?? raw.oldNumber ?? '';
    const reason = raw.reason ?? raw.why ?? raw.note ?? raw.description ?? '';
    const isKo = lang === 'km';
    const defaultQuery = isKo
      ? `새찬송가 ${num}장 ${title} 반주`.trim()
      : `${title || ('Hymn ' + num)} instrumental hymn`.trim();
    const youtubeQuery = raw.youtubeQuery || raw.youtubeQueryEn || raw.ytQuery || defaultQuery;
    return {
      number: num !== '' && num != null ? String(num) : '',
      title: String(title || ''),
      legacyNumber: legacy !== '' && legacy != null ? String(legacy) : '',
      reason: String(reason || ''),
      youtubeQuery: String(youtubeQuery || defaultQuery)
    };
  }

  function resolveStudyHymns(bookData, study, lang) {
    if (!bookData) return null;
    const tup = getStudyPassageTuple(study);
    const ch = Number(study?.chapter) || tup[1] || 0;
    const startV = tup[2] || 0;
    const endV = tup[3] || startV;

    let primaryRaw = null;
    let altsRaw = [];

    const chObj = ch > 0 && bookData.chapters ? bookData.chapters[String(ch)] : null;
    if (chObj) {
      const sections = Array.isArray(chObj.sections) ? chObj.sections : [];
      const top3 = Array.isArray(chObj.top3) ? chObj.top3 : [];
      let matchedSec = null;

      if (startV > 0 && sections.length > 0) {
        matchedSec = sections.find(sec => {
          const pair = parseRangePair(sec.startVerse ? sec : (sec.verseRange || sec.verses || sec.range));
          if (!pair) return false;
          return pair[0] <= endV && pair[1] >= startV;
        }) || null;
      }

      if (matchedSec) {
        const basePrimary = matchedSec.primary || matchedSec.hymn || matchedSec;
        primaryRaw = (basePrimary && typeof basePrimary === 'object' && !basePrimary.reason && matchedSec.reason)
          ? { ...basePrimary, reason: matchedSec.reason }
          : basePrimary;
        if (Array.isArray(matchedSec.alternates)) altsRaw = matchedSec.alternates;
        else if (Array.isArray(matchedSec.top3)) altsRaw = matchedSec.top3;
      }

      if (!primaryRaw && top3.length > 0) {
        primaryRaw = top3[0];
        altsRaw = top3.slice(1);
      } else if (!primaryRaw && sections.length > 0) {
        const basePrimary = sections[0].primary || sections[0].hymn || sections[0];
        primaryRaw = (basePrimary && typeof basePrimary === 'object' && !basePrimary.reason && sections[0].reason)
          ? { ...basePrimary, reason: sections[0].reason }
          : basePrimary;
        altsRaw = sections[0].alternates || [];
      }

      if (altsRaw.length === 0 && top3.length > 0) {
        altsRaw = top3;
      }
    }

    if (!primaryRaw && bookData.bookHymn) {
      primaryRaw = bookData.bookHymn;
      if (Array.isArray(bookData.top3)) altsRaw = bookData.top3;
      else if (Array.isArray(bookData.alternates)) altsRaw = bookData.alternates;
    }

    const primary = normalizeHymnItem(primaryRaw, lang);
    if (!primary) return null;

    const seen = new Set([`${primary.number}|${primary.title}`]);
    const list = [primary];
    altsRaw.forEach(item => {
      const norm = normalizeHymnItem(item, lang);
      if (!norm) return;
      const key = `${norm.number}|${norm.title}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(norm);
      }
    });

    return {
      primary,
      options: list.slice(0, 4)
    };
  }

  function buildYoutubeSearchUrl(query) {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(String(query || '').trim())}`;
  }

  function formatHymnBadge(hymn, lang) {
    if (!hymn || !hymn.number) return '';
    return lang === 'km' ? `새찬송가 ${hymn.number}장` : `Trinity #${hymn.number}`;
  }

  let currentHymnState = {
    studyId: null,
    lang: 'km',
    resolved: null,
    selectedIdx: 0,
    collapsed: false
  };

  function renderOpeningHymnCard() {
    const existing = document.getElementById('bsfa-opening-hymn-card');
    if (existing) existing.remove();

    const bodyEl = document.getElementById('reader-body');
    const study = typeof state !== 'undefined' ? state.currentStudy : null;
    if (!bodyEl || !bodyEl.parentNode || !study) return;

    const lang = isKoLang() ? 'km' : 'em';
    const isKo = lang === 'km';
    const resolved = currentHymnState.resolved;

    // For EM when no EM hymn JSON exists for that book yet, show clean minimal YouTube search card
    if (!resolved && isKo) {
      // If KM book JSON is 404/unavailable, stay silent and unobtrusive
      return;
    }

    const card = document.createElement('section');
    card.id = 'bsfa-opening-hymn-card';
    card.className = 'bsfa-hymn-card' + (currentHymnState.collapsed ? ' is-collapsed' : '');
    card.setAttribute('aria-label', isKo ? '추천 찬송' : 'Opening Hymn');

    if (!resolved) {
      // EM minimal fallback with 1-tap YouTube hymn search input
      card.innerHTML = `
        <button type="button" class="bsfa-hymn-toggle" id="bsfa-hymn-toggle" aria-expanded="${!currentHymnState.collapsed}">
          <span class="bsfa-hymn-toggle-left">
            <span aria-hidden="true">🎵</span>
            <span class="bsfa-hymn-heading">Opening Hymn</span>
            <span class="bsfa-hymn-mini-meta">YouTube Hymn Search</span>
          </span>
          <span class="bsfa-hymn-chev" aria-hidden="true">${currentHymnState.collapsed ? '▾' : '▴'}</span>
        </button>
        <div class="bsfa-hymn-body">
          <div class="bsfa-hymn-em-search">
            <input type="text" id="bsfa-hymn-em-input" class="bsfa-hymn-search-input" placeholder="Search a hymn on YouTube (e.g., Amazing Grace)..." aria-label="Search hymn on YouTube" />
            <button type="button" id="bsfa-hymn-em-go" class="bsfa-hymn-yt-btn">▶ YouTube</button>
          </div>
        </div>
      `;
    } else {
      const options = resolved.options || [resolved.primary];
      const activeIdx = Math.min(currentHymnState.selectedIdx, options.length - 1);
      const active = options[activeIdx] || resolved.primary;
      const badge = formatHymnBadge(active, lang);
      const tracks = resolveHymnTracks(active, lang);
      const pdPiano = resolvePdPianoTrack(active, lang);
      const studyPianoOpen = Boolean(pdPiano && inlineYtState.studyPianoOpen);
      const activePlayId = inlineYtState.studyMode === 'vocal'
        ? (tracks.vocal && inlineYtState.studyOpenId === tracks.vocal ? tracks.vocal : null)
        : (inlineYtState.studyMode === 'inst' && tracks.inst && inlineYtState.studyOpenId === tracks.inst ? tracks.inst : null);
      const vocalOpen = Boolean(activePlayId && inlineYtState.studyMode === 'vocal');
      const instOpen = Boolean(activePlayId && inlineYtState.studyMode === 'inst');
      const vocalFallbackUrl = buildTrackSearchUrl(active, 'vocal', isKo);
      const instFallbackUrl = buildTrackSearchUrl(active, 'inst', isKo);

      card.innerHTML = `
        <button type="button" class="bsfa-hymn-toggle" id="bsfa-hymn-toggle" aria-expanded="${!currentHymnState.collapsed}">
          <span class="bsfa-hymn-toggle-left">
            <span aria-hidden="true">🎵</span>
            <span class="bsfa-hymn-heading">${isKo ? '여는 찬송' : 'Opening Hymn'}</span>
            <span class="bsfa-hymn-mini-meta">${esc(badge ? `${badge} · ${active.title}` : active.title)}</span>
          </span>
          <span class="bsfa-hymn-chev" aria-hidden="true">${currentHymnState.collapsed ? '▾' : '▴'}</span>
        </button>
        <div class="bsfa-hymn-body">
          <div class="bsfa-hymn-main-row">
            <div class="bsfa-hymn-info">
              <div class="bsfa-hymn-chips">
                ${badge ? `<span class="bsfa-hymn-num-chip">${esc(badge)}</span>` : ''}
                ${active.legacyNumber ? `<span class="bsfa-hymn-legacy-chip">${esc(isKo ? `통일 ${active.legacyNumber}장` : `Legacy #${active.legacyNumber}`)}</span>` : ''}
              </div>
              <div class="bsfa-hymn-title">${esc(active.title)}</div>
              ${active.reason ? `<p class="bsfa-hymn-reason">${esc(active.reason)}</p>` : ''}
            </div>
            <div class="bsfa-hymn-cta-group">
              ${tracks.vocal ? `
                <button type="button" class="bsfa-hymn-inline-btn bsfa-hymn-vocal-btn${vocalOpen ? ' is-playing' : ''}" data-bsfa-study-play="vocal" aria-expanded="${vocalOpen}">
                  <span aria-hidden="true">${vocalOpen ? '⏹' : '🎤'}</span>
                  <span>${vocalOpen ? (isKo ? '닫기' : 'Close') : (isKo ? '찬양 듣기' : 'With Vocals')}</span>
                </button>
              ` : `
                <a class="bsfa-hymn-yt-link-sec" href="${esc(vocalFallbackUrl)}" target="_blank" rel="noopener noreferrer">🎤 ${isKo ? '찬양 ↗' : 'Vocals ↗'}</a>
              `}
              ${tracks.inst ? `
                <button type="button" class="bsfa-hymn-inline-btn bsfa-hymn-inst-btn${instOpen ? ' is-playing' : ''}" data-bsfa-study-play="inst" aria-expanded="${instOpen}">
                  <span aria-hidden="true">${instOpen ? '⏹' : '🎹'}</span>
                  <span>${instOpen ? (isKo ? '닫기' : 'Close') : (isKo ? '반주 (MR)' : 'Instrumental')}</span>
                </button>
              ` : `
                <a class="bsfa-hymn-yt-link-sec" href="${esc(instFallbackUrl)}" target="_blank" rel="noopener noreferrer">🎹 ${isKo ? '반주 (MR) ↗' : 'Instrumental ↗'}</a>
              `}
              ${pdPiano ? `
                <button type="button" class="bsfa-hymn-inline-btn bsfa-hymn-piano-btn${studyPianoOpen ? ' is-playing' : ''}" data-bsfa-study-piano="1" aria-expanded="${studyPianoOpen}">
                  <span aria-hidden="true">${studyPianoOpen ? '⏹' : '🎼'}</span>
                  <span>${studyPianoOpen ? (isKo ? '닫기' : 'Close') : (isKo ? '피아노 (무광고)' : 'Offline Piano')}</span>
                </button>
              ` : ''}
            </div>
          </div>
          ${activePlayId ? buildInlineYtPlayerHtml(activePlayId, active.title || 'Hymn', isKo, 'data-bsfa-yt-study-close') : ''}
          ${studyPianoOpen ? buildInlinePianoPlayerHtml(pdPiano, isKo, 'study') : ''}
          ${options.length > 1 ? `
            <div class="bsfa-hymn-alts" role="group" aria-label="${isKo ? '다른 추천 찬송' : 'Alternate Hymns'}">
              ${options.map((opt, idx) => `
                <button type="button" class="bsfa-hymn-alt-pill${idx === activeIdx ? ' active' : ''}" data-hymn-opt="${idx}">
                  ${esc(opt.number ? (isKo ? `${opt.number}장` : `#${opt.number}`) : '')} ${esc(opt.title)}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    bodyEl.parentNode.insertBefore(card, bodyEl);

    card.querySelector('#bsfa-hymn-toggle')?.addEventListener('click', () => {
      currentHymnState.collapsed = !currentHymnState.collapsed;
      card.classList.toggle('is-collapsed', currentHymnState.collapsed);
      const btn = card.querySelector('#bsfa-hymn-toggle');
      const chev = card.querySelector('.bsfa-hymn-chev');
      if (btn) btn.setAttribute('aria-expanded', String(!currentHymnState.collapsed));
      if (chev) chev.textContent = currentHymnState.collapsed ? '▾' : '▴';
    });

    card.querySelectorAll('[data-hymn-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        BSFA_AudioBus.stopAllYoutube();
        inlineYtState.studyOpenId = null;
        currentHymnState.selectedIdx = Number(btn.dataset.hymnOpt) || 0;
        renderOpeningHymnCard();
      });
    });
    card.querySelectorAll('[data-bsfa-study-play]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.bsfaStudyPlay;
        const options = currentHymnState.resolved?.options || [];
        const active = options[Math.min(currentHymnState.selectedIdx, Math.max(0, options.length - 1))];
        const tracks = resolveHymnTracks(active, currentHymnState.lang);
        const vid = mode === 'vocal' ? tracks.vocal : tracks.inst;
        if (!vid) return;
        if (inlineYtState.studyOpenId === vid && inlineYtState.studyMode === mode) {
          BSFA_AudioBus.stopAllYoutube();
          inlineYtState.studyOpenId = null;
          inlineYtState.studyMode = null;
        } else {
          BSFA_AudioBus.stopTtsBeforeHymn();
          BSFA_AudioBus.stopAllYoutube();
          BSFA_AudioBus.stopAllPiano();
          inlineYtState.studyPianoOpen = false;
          inlineYtState.worshipPianoOpen = false;
          inlineYtState.worshipOpenId = null;
          inlineYtState.worshipMode = null;
          inlineYtState.studyOpenId = vid;
          inlineYtState.studyMode = mode;
        }
        renderOpeningHymnCard();
      });
    });
    card.querySelector('[data-bsfa-yt-study-close]')?.addEventListener('click', () => {
      BSFA_AudioBus.stopAllYoutube();
      inlineYtState.studyOpenId = null;
      inlineYtState.studyMode = null;
      renderOpeningHymnCard();
    });
    card.querySelector('[data-bsfa-study-piano]')?.addEventListener('click', () => {
      const active = currentHymnState.resolved?.options?.[currentHymnState.selectedIdx] || currentHymnState.resolved?.primary;
      const pd = resolvePdPianoTrack(active, currentHymnState.lang);
      if (!pd || !window.BSFA_PianoSynth) return;
      if (inlineYtState.studyPianoOpen) {
        window.BSFA_PianoSynth.stop();
        inlineYtState.studyPianoOpen = false;
      } else {
        BSFA_AudioBus.stopAllYoutube();
        inlineYtState.studyOpenId = null;
        inlineYtState.studyMode = null;
        inlineYtState.worshipPianoOpen = false;
        inlineYtState.studyPianoOpen = true;
        const sf3Url = (pdPianoManifestCache && pdPianoManifestCache.soundfontUrl) || window.BSFA_PIANO_SF3_URL || '';
        window.BSFA_PianoSynth.play(pd, sf3Url);
      }
      renderOpeningHymnCard();
    });
    if (inlineYtState.studyPianoOpen) {
      const active = currentHymnState.resolved?.options?.[currentHymnState.selectedIdx] || currentHymnState.resolved?.primary;
      const pd = resolvePdPianoTrack(active, currentHymnState.lang);
      wireInlinePianoControls(card, pd, 'study', renderOpeningHymnCard);
    }

    const emInput = card.querySelector('#bsfa-hymn-em-input');
    const emGo = card.querySelector('#bsfa-hymn-em-go');
    if (emGo && emInput) {
      const openSearch = () => {
        const q = (emInput.value || '').trim() || `${study.bookEn || study.book || 'Christian'} hymn instrumental`;
        window.open(buildYoutubeSearchUrl(q), '_blank', 'noopener,noreferrer');
      };
      emGo.addEventListener('click', openSearch);
      emInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); openSearch(); }
      });
    }
  }

  async function syncStudyHymn(study) {
    if (!study) return;
    const lang = isKoLang() ? 'km' : 'em';
    const slug = getBookSlug(study);
    currentHymnState = {
      studyId: study.id,
      lang,
      resolved: null,
      selectedIdx: 0,
      collapsed: false
    };
    BSFA_AudioBus.stopAllYoutube();
    inlineYtState.studyOpenId = null;
    inlineYtState.worshipOpenId = null;
    BSFA_AudioBus.stopAllPiano();
    inlineYtState.studyPianoOpen = false;
    inlineYtState.worshipPianoOpen = false;
    const [bookData] = await Promise.all([loadBookHymns(lang, slug), loadHymnYtMap(lang), loadPdPianoManifest()]);
    // Ensure user hasn't navigated to a different study while fetching
    if (!state.currentStudy || state.currentStudy.id !== study.id) return;
    currentHymnState.resolved = resolveStudyHymns(bookData, study, lang);
    renderOpeningHymnCard();
  }

  window.bsfaOnStudyOpened = function bsfaOnStudyOpened(study) {
    syncStudyHymn(study);
    syncWorshipTriggerLabel();
  };

  // =======================================================================
  // 2. GLOBAL SEARCH (Cmd/Ctrl + K, Studies, Bible Jump & Cache, Notes)
  // =======================================================================
  const gsState = {
    tab: 'all',
    query: ''
  };

  // Build comprehensive 66-book alias lookup for Smart Bible Passage Jump
  const BOOK_ALIASES = (() => {
    const map = new Map();
    const add = (alias, order) => {
      const k = String(alias || '').trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
      if (k && !map.has(k)) map.set(k, order);
      const compact = k.replace(/\s+/g, '');
      if (compact && !map.has(compact)) map.set(compact, order);
    };
    if (typeof BIBLE_BOOKS !== 'undefined') {
      BIBLE_BOOKS.forEach(b => {
        add(b.ko, b.order);
        add(b.en, b.order);
        // Strip Korean suffix 서/기/복음 for flexible matching (e.g. 로마, 창세, 마가)
        if (b.ko.endsWith('복음')) add(b.ko.slice(0, -2), b.order);
        if (b.ko.endsWith('서') && b.ko.length >= 3) add(b.ko.slice(0, -1), b.order);
        if (b.ko.endsWith('기') && b.ko.length >= 3) add(b.ko.slice(0, -1), b.order);
      });
    }
    if (typeof BIBLE_BOOK_ABBR !== 'undefined') {
      Object.keys(BIBLE_BOOK_ABBR).forEach(ord => {
        const o = Number(ord);
        add(BIBLE_BOOK_ABBR[ord].ko, o);
        add(BIBLE_BOOK_ABBR[ord].en, o);
      });
    }
    const EXTRA_ALIASES = {
      // English common shortcuts
      'ge': 1, 'gn': 1, 'ex': 2, 'exo': 2, 'lv': 3, 'nu': 4, 'nm': 4, 'dt': 5, 'deu': 5,
      'jos': 6, 'jdg': 7, 'jgs': 7, 'ru': 8, '1sa': 9, '2sa': 10, '1ki': 11, '2ki': 12,
      '1ch': 13, '2ch': 14, 'ezr': 15, 'ne': 16, 'est': 17, 'jb': 18, 'ps': 19, 'psalm': 19,
      'pr': 20, 'pro': 20, 'ec': 21, 'ecc': 21, 'sos': 22, 'song': 22, 'is': 23, 'isa': 23,
      'je': 24, 'jer': 24, 'la': 25, 'ez': 26, 'eze': 26, 'da': 27, 'dn': 27, 'ho': 28,
      'jl': 29, 'am': 30, 'ob': 31, 'jon': 32, 'mi': 33, 'na': 34, 'hb': 35, 'zep': 36,
      'hg': 37, 'zec': 38, 'mal': 39,
      'mt': 40, 'mat': 40, 'mk': 41, 'mrk': 41, 'lk': 42, 'luk': 42, 'jn': 43, 'jhn': 43,
      'ac': 44, 'act': 44, 'ro': 45, 'rm': 45, '1co': 46, '2co': 47, 'ga': 48, 'ep': 49,
      'php': 50, 'pp': 50, 'co': 51, '1th': 52, '2th': 53, '1ti': 54, '2ti': 55,
      'ti': 56, 'phm': 57, 'he': 58, 'ja': 59, 'jm': 59, '1pe': 60, '1pt': 60,
      '2pe': 61, '2pt': 61, '1jn': 62, '1jo': 62, '2jn': 63, '3jn': 64, 'jude': 65, 're': 66, 'rv': 66,
      // Korean common shortcuts
      '창세': 1, '출애': 2, '시편': 19, '잠언': 20, '전도': 21, '아가': 22,
      '마태': 40, '마가': 41, '누가': 42, '요한': 43, '사도': 44, '로마': 45,
      '고린도전': 46, '고린도후': 47, '갈라디아': 48, '에베소': 49, '빌립보': 50, '골로새': 51,
      '데살로니가전': 52, '데살로니가후': 53, '디모데전': 54, '디모데후': 55,
      '히브리': 58, '야고보': 59, '베드로전': 60, '베드로후': 61, '요한계시': 66, '계시록': 66
    };
    Object.keys(EXTRA_ALIASES).forEach(k => add(k, EXTRA_ALIASES[k]));
    return Array.from(map.entries()).sort((a, b) => b[0].length - a[0].length);
  })();

  function parseBiblePassageQuery(raw) {
    const q = String(raw || '').trim();
    if (!q) return null;
    // Match "<book> <chapter>(:<startV>(-<endV>)?)?" or "<book> <chapter>장 <startV>절"
    const normalized = q.replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
    const m = normalized.match(/^([1-3]?\s*[a-zA-Z가-힣]+(?:\s+[a-zA-Z가-힣]+)*)\s*(\d+)\s*(?:장|편)?\s*(?:[:：\s]\s*(\d+)\s*(?:[-~–]\s*(\d+))?\s*절?)?$/i);
    if (!m) return null;
    const bookPart = m[1].trim().toLowerCase().replace(/\s+/g, ' ');
    const bookCompact = bookPart.replace(/\s+/g, '');
    let matchedOrder = null;
    for (const [alias, order] of BOOK_ALIASES) {
      if (bookPart === alias || bookCompact === alias) {
        matchedOrder = order;
        break;
      }
    }
    if (!matchedOrder) return null;
    const ch = Math.max(1, Number(m[2]) || 1);
    const startV = m[3] ? Math.max(1, Number(m[3])) : null;
    const endV = m[4] ? Math.max(startV || 1, Number(m[4])) : startV;
    const meta = typeof BOOK_BY_ORDER !== 'undefined' ? BOOK_BY_ORDER.get(matchedOrder) : null;
    return {
      bookOrder: matchedOrder,
      bookKo: meta ? meta.ko : '',
      bookEn: meta ? meta.en : '',
      chapter: ch,
      startVerse: startV,
      endVerse: endV
    };
  }

  function syncGlobalSearchLang() {
    const isKo = isKoLang();
    const topLbl = document.getElementById('lbl-topbar-search');
    const topBtn = document.getElementById('btn-global-search');
    if (topLbl) topLbl.textContent = isKo ? '검색' : 'Search';
    if (topBtn) {
      topBtn.title = isKo ? '통합 검색 (Cmd/Ctrl+K)' : 'Global Search (Cmd/Ctrl+K)';
      topBtn.setAttribute('aria-label', isKo ? '통합 검색' : 'Global Search');
    }
    const inp = document.getElementById('bsfa-gs-input');
    if (inp) {
      inp.placeholder = isKo
        ? '공과, 성경(예: 롬 8:28), 내 노트 검색...'
        : 'Search studies, Bible (e.g., Rom 8:28), notes...';
    }
    const tabMap = {
      'bsfa-gs-tab-all': isKo ? '전체' : 'All',
      'bsfa-gs-tab-studies': isKo ? '공과' : 'Studies',
      'bsfa-gs-tab-bible': isKo ? '성경' : 'Bible',
      'bsfa-gs-tab-notes': isKo ? '내 노트' : 'My Notes'
    };
    Object.keys(tabMap).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = tabMap[id];
    });
    const hint = document.getElementById('bsfa-gs-hint');
    if (hint) {
      hint.textContent = isKo
        ? '예: 로마서 8, 롬 8:28, 창세기 2, Mark 10'
        : 'Try: Rom 8:28, Gen 2, Mark 10, 로마서 8';
    }
  }

  function openGlobalSearch(initialTab) {
    const modal = document.getElementById('bsfa-global-search-modal');
    if (!modal) return;
    const wasHidden = modal.classList.contains('hidden');
    if (initialTab) gsState.tab = initialTab;
    syncGlobalSearchLang();
    modal.classList.remove('hidden');
    if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('global-search');
    document.querySelectorAll('[data-gs-tab]').forEach(btn => {
      const active = btn.dataset.gsTab === gsState.tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const inp = document.getElementById('bsfa-gs-input');
    if (inp) {
      setTimeout(() => {
        inp.focus();
        inp.select();
      }, 30);
    }
    if (typeof state !== 'undefined' && typeof loadLanguageCatalog === 'function' && !state.studiesByLang[state.lang]) {
      loadLanguageCatalog(state.lang).then(() => renderGlobalSearchResults()).catch(() => {});
    }
    renderGlobalSearchResults();
  }

  function closeGlobalSearch(fromPopstate) {
    const modal = document.getElementById('bsfa-global-search-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    if (typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('global-search', fromPopstate);
  }
  window.closeGlobalSearch = closeGlobalSearch;

  function renderGlobalSearchResults() {
    const listEl = document.getElementById('bsfa-gs-results');
    const clearBtn = document.getElementById('bsfa-gs-clear');
    if (!listEl) return;

    const isKo = isKoLang();
    const rawQ = gsState.query || '';
    const q = rawQ.trim().toLowerCase();
    if (clearBtn) clearBtn.classList.toggle('hidden', rawQ.length === 0);

    const showStudies = gsState.tab === 'all' || gsState.tab === 'studies';
    const showBible = gsState.tab === 'all' || gsState.tab === 'bible';
    const showNotes = gsState.tab === 'all' || gsState.tab === 'notes';

    const sections = [];

    // A. Bible Direct Passage Jump & Cached Verses
    if (showBible && q.length > 0) {
      const jump = parseBiblePassageQuery(rawQ);
      const bibleItems = [];
      if (jump) {
        const bName = isKo ? jump.bookKo : jump.bookEn;
        const refText = jump.startVerse
          ? (jump.endVerse && jump.endVerse > jump.startVerse
            ? `${bName} ${jump.chapter}:${jump.startVerse}-${jump.endVerse}`
            : `${bName} ${jump.chapter}:${jump.startVerse}`)
          : (isKo ? `${bName} ${jump.chapter}장` : `${bName} ${jump.chapter}`);
        bibleItems.push(`
          <button type="button" class="bsfa-gs-item bsfa-gs-jump" data-gs-bible-jump="${jump.bookOrder}:${jump.chapter}:${jump.startVerse || 0}:${jump.endVerse || 0}">
            <span class="bsfa-gs-item-ico" aria-hidden="true">📖</span>
            <span class="bsfa-gs-item-main">
              <span class="bsfa-gs-item-title">${esc(refText)}</span>
              <span class="bsfa-gs-item-sub">${esc(isKo ? '성경 본문으로 바로 이동' : 'Jump directly to passage in Bible')}</span>
            </span>
            <span class="bsfa-gs-item-badge">${isKo ? '바로가기' : 'Jump'} →</span>
          </button>
        `);
      }

      if (q.length >= 2 && typeof window.bsfaGetCachedBibleVerses === 'function') {
        const cached = window.bsfaGetCachedBibleVerses();
        const matches = [];
        for (let i = 0; i < cached.length; i++) {
          const item = cached[i];
          if (item.text.toLowerCase().includes(q)) {
            matches.push(item);
            if (matches.length >= 10) break;
          }
        }
        matches.forEach(m => {
          const meta = typeof BOOK_BY_ORDER !== 'undefined' ? BOOK_BY_ORDER.get(m.bookOrder) : null;
          const bName = meta ? (isKo ? meta.ko : meta.en) : '';
          bibleItems.push(`
            <button type="button" class="bsfa-gs-item" data-gs-bible-jump="${m.bookOrder}:${m.chapter}:${m.v}:${m.v}">
              <span class="bsfa-gs-item-ico" aria-hidden="true">📜</span>
              <span class="bsfa-gs-item-main">
                <span class="bsfa-gs-item-title">${esc(bName)} ${m.chapter}:${m.v} <span class="bsfa-gs-mini-tag">${esc(m.trans)}</span></span>
                <span class="bsfa-gs-item-sub">${esc(m.text.slice(0, 120))}${m.text.length > 120 ? '…' : ''}</span>
              </span>
            </button>
          `);
        });
      }

      if (bibleItems.length > 0) {
        sections.push(`
          <div class="bsfa-gs-group">
            <div class="bsfa-gs-group-title">${isKo ? '성경' : 'Bible'}</div>
            ${bibleItems.join('')}
          </div>
        `);
      }
    }

    // B. Studies Search
    if (showStudies && typeof state !== 'undefined') {
      const catalog = (state.studiesByLang && state.studiesByLang[state.lang]) || [];
      const matchedStudies = q
        ? catalog.filter(s => {
            const meta = typeof BOOK_BY_ORDER !== 'undefined' ? BOOK_BY_ORDER.get(Number(s.bookOrder)) : null;
            const hay = [
              s.book, s.bookEn, meta?.ko, meta?.en,
              s.chapter ? `${s.chapter}` : '',
              s.verseRange, s.label, s.subtitle, s.mode
            ].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(q);
          }).slice(0, 15)
        : catalog.slice(0, 6);

      if (matchedStudies.length > 0) {
        const modeLabels = isKo
          ? { full: '권별', chapter: '장별', disect: '절별' }
          : { full: 'Full', chapter: 'Chapter', disect: 'Verse' };
        sections.push(`
          <div class="bsfa-gs-group">
            <div class="bsfa-gs-group-title">${isKo ? '공과' : 'Studies'} (${matchedStudies.length})</div>
            ${matchedStudies.map(s => `
              <button type="button" class="bsfa-gs-item" data-gs-study-id="${esc(s.id)}">
                <span class="bsfa-gs-item-ico" aria-hidden="true">📚</span>
                <span class="bsfa-gs-item-main">
                  <span class="bsfa-gs-item-title">${esc(s.label || s.book)} <span class="bsfa-gs-mini-tag">${esc(modeLabels[(s.mode || '').toLowerCase()] || s.mode || '')}</span></span>
                  ${s.subtitle ? `<span class="bsfa-gs-item-sub">${esc(s.subtitle)}</span>` : ''}
                </span>
              </button>
            `).join('')}
          </div>
        `);
      }
    }

    // C. My Notes Search
    if (showNotes && typeof loadNotesV2 === 'function') {
      const v2 = loadNotesV2();
      const allNotes = (v2 && Array.isArray(v2.notes)) ? v2.notes : [];
      const matchedNotes = (q
        ? allNotes.filter(n => {
            const meta = (typeof BOOK_BY_ORDER !== 'undefined' && n.bookOrder) ? BOOK_BY_ORDER.get(Number(n.bookOrder)) : null;
            const hay = [n.title, n.verseRange, n.text, meta?.ko, meta?.en, n.date].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(q);
          })
        : allNotes.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      ).slice(0, 12);

      if (matchedNotes.length > 0) {
        sections.push(`
          <div class="bsfa-gs-group">
            <div class="bsfa-gs-group-title">${isKo ? '내 노트' : 'My Notes'} (${matchedNotes.length})</div>
            ${matchedNotes.map(n => `
              <button type="button" class="bsfa-gs-item" data-gs-note-id="${esc(n.id)}">
                <span class="bsfa-gs-item-ico" aria-hidden="true">📝</span>
                <span class="bsfa-gs-item-main">
                  <span class="bsfa-gs-item-title">${esc(n.title || n.verseRange || n.date || (isKo ? '노트' : 'Note'))}</span>
                  ${n.text ? `<span class="bsfa-gs-item-sub">${esc(String(n.text).replace(/\s+/g, ' ').slice(0, 110))}</span>` : ''}
                </span>
              </button>
            `).join('')}
          </div>
        `);
      }
    }

    if (sections.length === 0) {
      listEl.innerHTML = `
        <div class="bsfa-gs-empty">
          ${esc(q
            ? (isKo ? `"${rawQ}"에 대한 검색 결과가 없습니다.` : `No results found for "${rawQ}".`)
            : (isKo ? '검색어를 입력하거나 성경 구절(예: 롬 8:28)을 입력하세요.' : 'Type a keyword or Bible reference (e.g., Rom 8:28).')
          )}
        </div>
      `;
      return;
    }

    listEl.innerHTML = sections.join('');

    listEl.querySelectorAll('[data-gs-study-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.gsStudyId;
        const catalog = (state.studiesByLang && state.studiesByLang[state.lang]) || [];
        const target = catalog.find(x => x.id === sid);
        if (target && typeof openStudy === 'function') {
          closeGlobalSearch();
          openStudy(target, catalog.filter(x => x.mode === target.mode));
        }
      });
    });

    listEl.querySelectorAll('[data-gs-bible-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = String(btn.dataset.gsBibleJump || '').split(':').map(Number);
        const [bookOrder, chapter, startV, endV] = parts;
        if (bookOrder && typeof openBibleDrawer === 'function') {
          closeGlobalSearch();
          openBibleDrawer(bookOrder, chapter || 1, startV || null, endV || startV || null);
        }
      });
    });

    listEl.querySelectorAll('[data-gs-note-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nid = btn.dataset.gsNoteId;
        closeGlobalSearch();
        if (typeof window.bsfaOpenNoteById === 'function') {
          window.bsfaOpenNoteById(nid);
        } else if (typeof openNotesDrawer === 'function') {
          openNotesDrawer('all');
        }
      });
    });
  }

  // =======================================================================
  // 3. FAMILY WORSHIP PRESENTER MODE (#bsfa-worship-modal)
  // =======================================================================
  const wpState = {
    step: 0,
    largeText: false,
    leaderVisible: false
  };

  function syncWorshipTriggerLabel() {
    const isKo = isKoLang();
    const lbl = document.getElementById('lbl-worship-mode');
    const btn = document.getElementById('btn-worship-mode');
    if (lbl) lbl.textContent = isKo ? '가정예배' : 'Worship Mode';
    if (btn) btn.title = isKo ? '가정예배 진행 모드' : 'Family Worship Presenter Mode';
  }

  function extractStudyContentForWorship() {
    const bodyEl = document.getElementById('reader-body');
    const study = typeof state !== 'undefined' ? state.currentStudy : null;
    const isKo = isKoLang();
    const out = {
      title: study?.label || (isKo ? '가정예배' : 'Family Worship'),
      subtitle: document.getElementById('reader-subtitle')?.textContent?.trim() || study?.subtitle || '',
      narratives: [],
      questions: [],
      prayers: [],
      leaderHtml: ''
    };
    if (!bodyEl) return out;

    const narrCard = bodyEl.querySelector('.card-narrative');
    if (narrCard) {
      narrCard.querySelectorAll('p, li').forEach(el => {
        const txt = (el.textContent || '').trim();
        if (txt) out.narratives.push(txt);
      });
    }

    bodyEl.querySelectorAll('.card-questions, .card-thinking').forEach(card => {
      const heading = (card.querySelector('h2, h3')?.textContent || '').trim();
      const items = [];
      card.querySelectorAll('p, li').forEach(el => {
        if (el.closest('.q-answer-popover')) return;
        if (el.tagName === 'P' && el.closest('li')) return;
        const verseRefs = [];
        el.querySelectorAll('.q-bible-chip').forEach(chBtn => {
          if (chBtn._bsfaVerseRef) {
            verseRefs.push({
              label: (chBtn.textContent || '').trim(),
              ...chBtn._bsfaVerseRef
            });
          }
        });
        const ansBtn = el.querySelector('.q-answer-chip');
        const answerHtml = ansBtn?._bsfaAnswerHtml || '';
        const answerLabel = ansBtn?._bsfaAnswerLabel || (isKo ? '💡 해설' : '💡 Answer');
        const hasNoteChip = Boolean(el.querySelector('.q-note-chip'));
        const clone = el.cloneNode(true);
        clone.querySelectorAll('.q-bible-chips-row, .q-answer-popover').forEach(c => c.remove());
        const txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt.length >= 8) {
          items.push({
            text: txt,
            verseRefs,
            answerHtml,
            answerLabel,
            isQuestion: Boolean(verseRefs.length || answerHtml || hasNoteChip || /^(?:Q\s*)?\d+\s*[.)\]:]/i.test(txt))
          });
        }
      });
      if (items.length > 0) out.questions.push({ heading, items });
    });

    const prayerCard = bodyEl.querySelector('#opening-prayer-card .prayer-collapsible-body');
    if (prayerCard) {
      prayerCard.querySelectorAll('p').forEach(p => {
        const t = (p.textContent || '').trim();
        if (t) out.prayers.push(t);
      });
    }

    const leaderInner = bodyEl.querySelector('#leader-inner');
    if (leaderInner) {
      out.leaderHtml = leaderInner.innerHTML;
    }
    return out;
  }

  function renderWorshipStep() {
    const modal = document.getElementById('bsfa-worship-modal');
    const body = document.getElementById('bsfa-wp-body');
    const counter = document.getElementById('bsfa-wp-counter');
    const fill = document.getElementById('bsfa-wp-progress-fill');
    const prevBtn = document.getElementById('bsfa-wp-prev');
    const nextBtn = document.getElementById('bsfa-wp-next');
    const titleEl = document.getElementById('bsfa-wp-title');
    if (!modal || !body) return;

    const isKo = isKoLang();
    const lang = isKo ? 'km' : 'em';
    const step = Math.max(0, Math.min(3, wpState.step));
    wpState.step = step;

    if (titleEl) titleEl.textContent = isKo ? '가정예배' : 'Family Worship';
    if (counter) counter.textContent = `${step + 1} / 4`;
    if (fill) fill.style.width = `${(step + 1) * 25}%`;

    const stepLabels = isKo
      ? ['1. 찬송', '2. 말씀', '3. 나눔', '4. 기도']
      : ['1. Hymn', '2. Word', '3. Discuss', '4. Prayer'];
    modal.querySelectorAll('[data-wp-step]').forEach((btn, idx) => {
      btn.textContent = stepLabels[idx] || '';
      const active = idx === step;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (prevBtn) {
      prevBtn.disabled = step === 0;
      prevBtn.textContent = isKo ? '← 이전' : '← Prev';
    }
    if (nextBtn) {
      nextBtn.textContent = step === 3
        ? (isKo ? '✓ 예배 마치기' : '✓ Finish Worship')
        : (isKo ? '다음 →' : 'Next →');
    }

    const study = typeof state !== 'undefined' ? state.currentStudy : null;
    const data = extractStudyContentForWorship();

    if (step === 0) {
      const resolved = currentHymnState.resolved;
      const defaultRecommended = isKo
        ? {
            number: 393,
            legacyNumber: 447,
            title: '오 신실하신 주',
            reason: '변함없는 하나님의 신실하심과 은혜를 함께 고백하며 가정예배를 시작합니다.',
            youtubeQuery: '새찬송가 393장 오 신실하신 주 반주'
          }
        : {
            number: 32,
            legacyNumber: null,
            title: 'Great Is Thy Faithfulness',
            reason: 'Begin family worship together praising God’s unchanging faithfulness.',
            youtubeQuery: 'Great Is Thy Faithfulness hymn instrumental'
          };
      const active = resolved?.primary || resolved?.options?.[0] || defaultRecommended;
      const badge = formatHymnBadge(active, lang);
      const wpTracks = resolveHymnTracks(active, lang);
      const wpPdPiano = resolvePdPianoTrack(active, lang);
      const wpPianoOpen = Boolean(wpPdPiano && inlineYtState.worshipPianoOpen);
      const wpPlayId = inlineYtState.worshipMode === 'vocal'
        ? (wpTracks.vocal && inlineYtState.worshipOpenId === wpTracks.vocal ? wpTracks.vocal : null)
        : (inlineYtState.worshipMode === 'inst' && wpTracks.inst && inlineYtState.worshipOpenId === wpTracks.inst ? wpTracks.inst : null);
      const wpVocalOpen = Boolean(wpPlayId && inlineYtState.worshipMode === 'vocal');
      const wpInstOpen = Boolean(wpPlayId && inlineYtState.worshipMode === 'inst');
      const wpVocalFallback = buildTrackSearchUrl(active, 'vocal', isKo);
      const wpInstFallback = buildTrackSearchUrl(active, 'inst', isKo);

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 1 · 여는 찬송' : 'STEP 1 · OPENING HYMN'}</div>
          <div class="bsfa-hymn-chips" style="margin-bottom:10px;">
            ${badge ? `<span class="bsfa-hymn-num-chip">${esc(badge)}</span>` : ''}
            ${active.legacyNumber ? `<span class="bsfa-hymn-legacy-chip">${esc(isKo ? `통일 ${active.legacyNumber}장` : `Legacy #${active.legacyNumber}`)}</span>` : ''}
          </div>
          <h2 class="bsfa-wp-hymn-title">${esc(active.title)}</h2>
          ${active.reason ? `<p class="bsfa-wp-lead">${esc(active.reason)}</p>` : ''}
          <div class="bsfa-wp-cta-row">
            ${wpTracks.vocal ? `
              <button type="button" class="bsfa-wp-secondary-cta${wpVocalOpen ? ' is-playing' : ''}" data-bsfa-wp-play="vocal" aria-expanded="${wpVocalOpen}">
                ${wpVocalOpen ? (isKo ? '⏹ 닫기' : '⏹ Close') : (isKo ? '🎤 찬양 듣기 (노래)' : '🎤 With Vocals')}
              </button>
            ` : `
              <a class="bsfa-wp-secondary-cta" href="${esc(wpVocalFallback)}" target="_blank" rel="noopener noreferrer">🎤 ${isKo ? '찬양 듣기 ↗' : 'With Vocals ↗'}</a>
            `}
            ${wpTracks.inst ? `
              <button type="button" class="bsfa-wp-secondary-cta${wpInstOpen ? ' is-playing' : ''}" data-bsfa-wp-play="inst" aria-expanded="${wpInstOpen}">
                ${wpInstOpen ? (isKo ? '⏹ 닫기' : '⏹ Close') : (isKo ? '🎹 반주 (MR · 악보)' : '🎹 Instrumental (MR)')}
              </button>
            ` : `
              <a class="bsfa-wp-secondary-cta" href="${esc(wpInstFallback)}" target="_blank" rel="noopener noreferrer">🎹 ${isKo ? '반주 (MR) ↗' : 'Instrumental ↗'}</a>
            `}
            ${wpPdPiano ? `
              <button type="button" class="bsfa-wp-secondary-cta bsfa-wp-piano-cta${wpPianoOpen ? ' is-playing' : ''}" data-bsfa-wp-piano="1" aria-expanded="${wpPianoOpen}">
                ${wpPianoOpen ? (isKo ? '⏹ 닫기' : '⏹ Close') : (isKo ? '🎼 피아노 (무광고)' : '🎼 Offline Piano')}
              </button>
            ` : ''}
          </div>
          ${wpPlayId ? buildInlineYtPlayerHtml(wpPlayId, active.title || 'Hymn', isKo, 'data-bsfa-yt-wp-close') : ''}
          ${wpPianoOpen ? buildInlinePianoPlayerHtml(wpPdPiano, isKo, 'worship') : ''}
        </div>
      `;

      body.querySelectorAll('[data-bsfa-wp-play]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.bsfaWpPlay;
          const vid = mode === 'vocal' ? wpTracks.vocal : wpTracks.inst;
          if (!vid) return;
          if (inlineYtState.worshipOpenId === vid && inlineYtState.worshipMode === mode) {
            BSFA_AudioBus.stopAllYoutube();
            inlineYtState.worshipOpenId = null;
            inlineYtState.worshipMode = null;
          } else {
            BSFA_AudioBus.stopTtsBeforeHymn();
            BSFA_AudioBus.stopAllYoutube();
            BSFA_AudioBus.stopAllPiano();
            inlineYtState.studyPianoOpen = false;
            inlineYtState.worshipPianoOpen = false;
            inlineYtState.studyOpenId = null;
            inlineYtState.studyMode = null;
            inlineYtState.worshipOpenId = vid;
            inlineYtState.worshipMode = mode;
          }
          renderWorshipStep();
        });
      });
      body.querySelector('[data-bsfa-yt-wp-close]')?.addEventListener('click', () => {
        BSFA_AudioBus.stopAllYoutube();
        inlineYtState.worshipOpenId = null;
        inlineYtState.worshipMode = null;
        renderWorshipStep();
      });
      body.querySelector('[data-bsfa-wp-piano]')?.addEventListener('click', () => {
        if (!wpPdPiano || !window.BSFA_PianoSynth) return;
        if (inlineYtState.worshipPianoOpen) {
          window.BSFA_PianoSynth.stop();
          inlineYtState.worshipPianoOpen = false;
        } else {
          BSFA_AudioBus.stopAllYoutube();
          inlineYtState.worshipOpenId = null;
          inlineYtState.worshipMode = null;
          inlineYtState.studyPianoOpen = false;
          inlineYtState.worshipPianoOpen = true;
          const sf3Url = (pdPianoManifestCache && pdPianoManifestCache.soundfontUrl) || window.BSFA_PIANO_SF3_URL || '';
          window.BSFA_PianoSynth.play(wpPdPiano, sf3Url);
        }
        renderWorshipStep();
      });
      if (wpPianoOpen) {
        wireInlinePianoControls(body, wpPdPiano, 'worship', renderWorshipStep);
      }
    } else if (step === 1) {
      const tup = getStudyPassageTuple(study);
      const bookOrder = Number(study?.bookOrder) || tup[0] || 1;
      const ch = tup[1] || Number(study?.chapter) || 1;
      const startV = tup[2] || null;
      const endV = tup[3] || startV;

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 2 · 말씀 읽기' : 'STEP 2 · SCRIPTURE READING'}</div>
          <h2 class="bsfa-wp-passage-title">${esc(data.title)}</h2>
          ${data.subtitle ? `<p class="bsfa-wp-lead">${esc(data.subtitle)}</p>` : ''}
          <div class="bsfa-wp-guide-box">
            ${esc(isKo
              ? '가족 모두가 돌아가며 또는 한 목소리로 오늘의 성경 본문을 천천히 소리 내어 읽어봅시다.'
              : 'Read today’s Scripture passage aloud slowly together, taking turns or reading in unison.'
            )}
          </div>
          <div class="bsfa-wp-cta-row">
            <button type="button" class="bsfa-wp-primary-cta" id="bsfa-wp-open-bible">
              📖 ${isKo ? '성경 본문 열기' : 'Open Scripture'}
            </button>
          </div>
        </div>
      `;
      body.querySelector('#bsfa-wp-open-bible')?.addEventListener('click', () => {
        if (typeof openBibleDrawer === 'function') {
          openBibleDrawer(bookOrder, ch, startV, endV);
        }
      });
    } else if (step === 2) {
      const tup = getStudyPassageTuple(study);
      const bookOrder = Number(study?.bookOrder) || tup[0] || 1;
      const ch = tup[1] || Number(study?.chapter) || 1;
      const startV = tup[2] || null;
      const endV = tup[3] || startV;
      let qFlatIdx = 0;
      const flatQMeta = [];

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 3 · 말씀 나눔 & 질문' : 'STEP 3 · STUDY & DISCUSSION'}</div>
          <div class="bsfa-wp-step3-tools" role="toolbar" aria-label="${isKo ? '말씀 나눔 도구' : 'Discussion Tools'}">
            <button type="button" class="bsfa-wp-tool-pill" id="bsfa-wp-s3-bible">📖 ${isKo ? '성경 보기' : 'Bible'}</button>
            ${data.leaderHtml ? `
              <button type="button" class="bsfa-wp-tool-pill${wpState.leaderVisible ? ' is-active' : ''}" id="bsfa-wp-s3-leader" aria-expanded="${wpState.leaderVisible}">
                💡 ${isKo ? '전체 해설' : 'Commentary'}
              </button>
            ` : ''}
            <button type="button" class="bsfa-wp-tool-pill" id="bsfa-wp-s3-note">📝 ${isKo ? '메모' : 'Notes'}</button>
          </div>
          ${data.narratives.length > 0 ? `
            <div class="bsfa-wp-section">
              <h3 class="bsfa-wp-sec-title">🧭 ${isKo ? '말씀의 흐름' : 'Narrative & Context'}</h3>
              ${data.narratives.map(p => `<p class="bsfa-wp-para">${esc(p)}</p>`).join('')}
            </div>
          ` : ''}
          ${data.questions.map(group => `
            <div class="bsfa-wp-section">
              ${group.heading ? `<h3 class="bsfa-wp-sec-title">💬 ${esc(group.heading)}</h3>` : ''}
              <div class="bsfa-wp-q-list">
                ${group.items.map(item => {
                  const idx = qFlatIdx++;
                  flatQMeta.push(item);
                  const hasBibleRefs = item.verseRefs && item.verseRefs.length > 0;
                  return `
                    <div class="bsfa-wp-q-item">
                      <div class="bsfa-wp-q-text">${esc(item.text)}</div>
                      ${item.isQuestion ? `
                        <div class="bsfa-wp-q-actions">
                          ${hasBibleRefs
                            ? item.verseRefs.map((ref, rIdx) => `<button type="button" class="q-bible-chip compact" data-wp-q-bible="${idx}:${rIdx}">${esc(ref.label)}</button>`).join('')
                            : `<button type="button" class="q-bible-chip compact" data-wp-q-bible-base="1">📖 ${isKo ? '성경' : 'Bible'}</button>`
                          }
                          ${item.answerHtml ? `<button type="button" class="q-answer-chip" data-wp-q-ans="${idx}" aria-expanded="false">${esc(item.answerLabel)}</button>` : ''}
                          <button type="button" class="q-note-chip" data-wp-q-note="1">${isKo ? '📝 메모' : '📝 Note'}</button>
                        </div>
                        ${item.answerHtml ? `<div class="bsfa-wp-q-answer-box hidden" id="bsfa-wp-q-ans-box-${idx}">${item.answerHtml}</div>` : ''}
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
          ${data.leaderHtml ? `
            <div class="bsfa-wp-leader-wrap">
              <button type="button" class="bsfa-wp-leader-toggle" id="bsfa-wp-leader-toggle" aria-expanded="${wpState.leaderVisible}">
                💡 ${esc(wpState.leaderVisible
                  ? (isKo ? '리더용 해설 숨기기' : "Hide Leader's Commentary")
                  : (isKo ? '리더용 해설 보기' : "Show Leader's Commentary"))}
              </button>
              <div class="bsfa-wp-leader-body${wpState.leaderVisible ? '' : ' hidden'}" id="bsfa-wp-leader-body">${data.leaderHtml}</div>
            </div>
          ` : ''}
        </div>
      `;

      // Wire top Step 3 quick toolbar (Bible / Commentary / Notes)
      body.querySelector('#bsfa-wp-s3-bible')?.addEventListener('click', () => {
        if (typeof openBibleDrawer === 'function') openBibleDrawer(bookOrder, ch, startV, endV);
      });
      body.querySelector('#bsfa-wp-s3-note')?.addEventListener('click', () => {
        if (typeof openNotesDrawer === 'function') openNotesDrawer();
      });
      const toggleLeader = () => {
        wpState.leaderVisible = !wpState.leaderVisible;
        renderWorshipStep();
        if (wpState.leaderVisible) {
          document.getElementById('bsfa-wp-leader-body')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      };
      body.querySelector('#bsfa-wp-s3-leader')?.addEventListener('click', toggleLeader);
      body.querySelector('#bsfa-wp-leader-toggle')?.addEventListener('click', toggleLeader);

      // Wire per-question Bible / 해설 / 메모 chips
      body.querySelectorAll('[data-wp-q-bible]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [qi, ri] = String(btn.dataset.wpQBible || '').split(':').map(Number);
          const ref = flatQMeta[qi]?.verseRefs?.[ri];
          if (ref && typeof openBibleDrawer === 'function') {
            openBibleDrawer(ref.book, ref.ch, ref.startV, ref.endV);
          }
        });
      });
      body.querySelectorAll('[data-wp-q-bible-base]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof openBibleDrawer === 'function') openBibleDrawer(bookOrder, ch, startV, endV);
        });
      });
      body.querySelectorAll('[data-wp-q-ans]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.wpQAns);
          const box = document.getElementById(`bsfa-wp-q-ans-box-${idx}`);
          if (!box) return;
          const willOpen = box.classList.contains('hidden');
          box.classList.toggle('hidden', !willOpen);
          btn.classList.toggle('is-open', willOpen);
          btn.setAttribute('aria-expanded', String(willOpen));
        });
      });
      body.querySelectorAll('[data-wp-q-note]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (typeof openNotesDrawer === 'function') openNotesDrawer();
        });
      });
    } else if (step === 3) {
      const prayerTexts = data.prayers.length > 0
        ? data.prayers
        : [isKo
            ? '오늘 나눈 말씀을 기억하며, 우리 가정이 주님의 뜻 안에서 서로 사랑하고 순종하게 하소서. 예수님의 이름으로 기도합니다. 아멘.'
            : 'Lord, help our family carry today’s Word into our daily lives, loving and encouraging one another in Your grace. In Jesus’ name we pray. Amen.'
          ];
      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 4 · 가정 기도 & 나눔 기록' : 'STEP 4 · CLOSING PRAYER & NOTES'}</div>
          <h2 class="bsfa-wp-passage-title">🙏 ${isKo ? '함께 드리는 기도' : 'Closing Family Prayer'}</h2>
          <div class="bsfa-wp-prayer-box">
            ${prayerTexts.map(p => `<p class="bsfa-wp-para">${esc(p)}</p>`).join('')}
          </div>
          <div class="bsfa-wp-cta-row">
            <button type="button" class="bsfa-wp-primary-cta" id="bsfa-wp-open-notes">
              📝 ${isKo ? '오늘의 예배 노트 적기' : 'Write Worship Note'}
            </button>
          </div>
        </div>
      `;
      body.querySelector('#bsfa-wp-open-notes')?.addEventListener('click', () => {
        if (typeof openNotesDrawer === 'function') {
          openNotesDrawer();
        }
      });
    }

    body.scrollTop = 0;
  }

  function openWorshipMode() {
    const modal = document.getElementById('bsfa-worship-modal');
    if (!modal || typeof state === 'undefined' || !state.currentStudy) return;
    const wasHidden = modal.classList.contains('hidden');
    wpState.step = 0;
    wpState.leaderVisible = false;
    modal.classList.remove('hidden');
    if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('worship');
    renderWorshipStep();
  }

  function closeWorshipMode(fromPopstate) {
    const modal = document.getElementById('bsfa-worship-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    BSFA_AudioBus.stopAllYoutube();
    inlineYtState.worshipOpenId = null;
    modal.classList.add('hidden');
    if (typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('worship', fromPopstate);
  }
  window.closeWorshipMode = closeWorshipMode;

  // =======================================================================
  // 4. EVENT WIRING
  // =======================================================================
  function bindEvents() {
    syncGlobalSearchLang();
    syncWorshipTriggerLabel();

    document.getElementById('btn-global-search')?.addEventListener('click', () => openGlobalSearch());
    document.getElementById('bsfa-gs-close')?.addEventListener('click', () => closeGlobalSearch(false));
    document.getElementById('bsfa-global-search-modal')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'bsfa-global-search-modal') closeGlobalSearch(false);
    });
    document.getElementById('bsfa-gs-input')?.addEventListener('input', (e) => {
      gsState.query = e.target.value || '';
      renderGlobalSearchResults();
    });
    document.getElementById('bsfa-gs-clear')?.addEventListener('click', () => {
      gsState.query = '';
      const inp = document.getElementById('bsfa-gs-input');
      if (inp) { inp.value = ''; inp.focus(); }
      renderGlobalSearchResults();
    });
    document.querySelectorAll('[data-gs-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        gsState.tab = btn.dataset.gsTab || 'all';
        document.querySelectorAll('[data-gs-tab]').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderGlobalSearchResults();
      });
    });

    // Worship Presenter events
    document.getElementById('btn-worship-mode')?.addEventListener('click', openWorshipMode);
    document.getElementById('bsfa-wp-close')?.addEventListener('click', () => closeWorshipMode(false));
    document.getElementById('bsfa-wp-font-toggle')?.addEventListener('click', (e) => {
      wpState.largeText = !wpState.largeText;
      const shell = document.querySelector('#bsfa-worship-modal .bsfa-worship-shell');
      if (shell) shell.classList.toggle('is-large', wpState.largeText);
      e.currentTarget.classList.toggle('active', wpState.largeText);
      e.currentTarget.setAttribute('aria-pressed', wpState.largeText ? 'true' : 'false');
    });
    document.querySelectorAll('[data-wp-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        wpState.step = Number(btn.dataset.wpStep) || 0;
        renderWorshipStep();
      });
    });
    document.getElementById('bsfa-wp-prev')?.addEventListener('click', () => {
      if (wpState.step > 0) {
        wpState.step -= 1;
        renderWorshipStep();
      }
    });
    document.getElementById('bsfa-wp-next')?.addEventListener('click', () => {
      if (wpState.step < 3) {
        wpState.step += 1;
        renderWorshipStep();
      } else {
        closeWorshipMode();
      }
    });

    // Global Keyboard Shortcuts (Cmd/Ctrl+K, Esc, Left/Right in Worship Mode)
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && String(e.key || '').toLowerCase() === 'k') {
        e.preventDefault();
        const gsModal = document.getElementById('bsfa-global-search-modal');
        if (gsModal && !gsModal.classList.contains('hidden')) closeGlobalSearch();
        else openGlobalSearch();
        return;
      }

      const gsModal = document.getElementById('bsfa-global-search-modal');
      if (gsModal && !gsModal.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeGlobalSearch();
        }
        return;
      }

      const wpModal = document.getElementById('bsfa-worship-modal');
      const bibleOpen = !document.getElementById('bible-drawer-backdrop')?.classList.contains('hidden');
      const notesOpen = !document.getElementById('notes-drawer-backdrop')?.classList.contains('hidden');
      if (wpModal && !wpModal.classList.contains('hidden') && !bibleOpen && !notesOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeWorshipMode();
        } else if (e.key === 'ArrowLeft' && document.activeElement?.tagName !== 'INPUT') {
          if (wpState.step > 0) { wpState.step -= 1; renderWorshipStep(); }
        } else if (e.key === 'ArrowRight' && document.activeElement?.tagName !== 'INPUT') {
          if (wpState.step < 3) { wpState.step += 1; renderWorshipStep(); }
        }
      }
    });

    window.addEventListener('bsfa:langchange', () => {
      syncGlobalSearchLang();
      syncWorshipTriggerLabel();
      if (typeof state !== 'undefined' && state.currentStudy) {
        syncStudyHymn(state.currentStudy);
        const wpModal = document.getElementById('bsfa-worship-modal');
        if (wpModal && !wpModal.classList.contains('hidden')) renderWorshipStep();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindEvents);
  } else {
    bindEvents();
  }
})();
