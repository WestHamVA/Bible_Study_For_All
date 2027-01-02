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

  const bsfaIco = (name, fallback) => {
    try {
      if (window.BSFAIcons && typeof window.BSFAIcons.svg === 'function') {
        const s = window.BSFAIcons.svg(name);
        if (s) return s;
      }
    } catch (_) {}
    return fallback || '';
  };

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
  const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
  const inlineYtState = { studyOpenId: null, studyMode: null, worshipOpenId: null, worshipMode: null };

  function isIosCapacitorEmbedContext() {
    try {
      if (window.location && window.location.protocol === 'capacitor:') return true;
      if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
        return String(window.Capacitor.getPlatform() || '').toLowerCase() === 'ios';
      }
    } catch (_) {}
    return false;
  }

  // Phase 1 AudioBus: mutually exclusive playback between Bible TTS and inline YouTube hymn player
  const BSFA_AudioBus = window.BSFA_AudioBus || {
    stopAllYoutube() {
      const pauseMsg = JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' });
      const targetOrigin = isIosCapacitorEmbedContext()
        ? 'https://biblestudyfor.me'
        : 'https://www.youtube-nocookie.com';
      document.querySelectorAll('iframe.bsfa-yt-iframe').forEach((frame) => {
        try {
          frame.contentWindow?.postMessage(pauseMsg, targetOrigin);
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
  window.addEventListener('bsfa:tts-start', () => {
    BSFA_AudioBus.stopAllYoutube();
  });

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
    const embedSrc = isIosCapacitorEmbedContext()
      ? `https://biblestudyfor.me/yt-embed.html?v=${encodeURIComponent(ytId)}`
      : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?playsinline=1&rel=0&enablejsapi=1`;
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
    collapsed: true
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
            <span aria-hidden="true">${bsfaIco('music', '🎵')}</span>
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
            <span aria-hidden="true">${bsfaIco('music', '🎵')}</span>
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
                  <span aria-hidden="true">${vocalOpen ? bsfaIco('stop', '⏹') : bsfaIco('headphones', '🎤')}</span>
                  <span>${vocalOpen ? (isKo ? '닫기' : 'Close') : (isKo ? '찬양 듣기' : 'With Vocals')}</span>
                </button>
              ` : `
                <a class="bsfa-hymn-yt-link-sec" href="${esc(vocalFallbackUrl)}" target="_blank" rel="noopener noreferrer">🎤 ${isKo ? '찬양 ↗' : 'Vocals ↗'}</a>
              `}
              ${tracks.inst ? `
                <button type="button" class="bsfa-hymn-inline-btn bsfa-hymn-inst-btn${instOpen ? ' is-playing' : ''}" data-bsfa-study-play="inst" aria-expanded="${instOpen}">
                  <span aria-hidden="true">${instOpen ? bsfaIco('stop', '⏹') : bsfaIco('music', '🎹')}</span>
                  <span>${instOpen ? (isKo ? '닫기' : 'Close') : (isKo ? '반주 (MR)' : 'Instrumental')}</span>
                </button>
              ` : `
                <a class="bsfa-hymn-yt-link-sec" href="${esc(instFallbackUrl)}" target="_blank" rel="noopener noreferrer">🎹 ${isKo ? '반주 (MR) ↗' : 'Instrumental ↗'}</a>
              `}
            </div>
          </div>
          ${activePlayId ? buildInlineYtPlayerHtml(activePlayId, active.title || 'Hymn', isKo, 'data-bsfa-yt-study-close') : ''}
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
      collapsed: true
    };
    BSFA_AudioBus.stopAllYoutube();
    inlineYtState.studyOpenId = null;
    inlineYtState.worshipOpenId = null;
    const [bookData] = await Promise.all([loadBookHymns(lang, slug), loadHymnYtMap(lang)]);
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
      '히브리': 58, '야고보': 59, '베드로전': 60, '베드로후': 61, '요한계시': 66, '계시록': 66,
      'ps': 19, 'psa': 19, 'psalm': 19, 'psalms': 19, 'gen': 1, 'ex': 2, 'exod': 2, 'prov': 20,
      'isa': 23, 'matt': 40, 'mt': 40, 'mk': 41, 'lk': 42, 'jn': 43, 'john': 43, 'rom': 45,
      '1cor': 46, '2cor': 47, 'gal': 48, 'eph': 49, 'phil': 50, 'col': 51, 'heb': 58, 'jas': 59, 'rev': 66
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

    const RECENT_SEARCH_KEY = 'bsfa_recent_searches';
    const saveRecentSearch = (term) => {
      try {
        const clean = String(term || '').trim();
        if (clean.length < 2) return;
        let list = [];
        try { list = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]'); } catch (_) {}
        if (!Array.isArray(list)) list = [];
        list = list.filter((x) => typeof x === 'string' && x.toLowerCase() !== clean.toLowerCase());
        list.unshift(clean);
        localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 5)));
      } catch (_) {}
    };
    window.__bsfaSaveRecentSearch = saveRecentSearch;

    const sections = [];
    if (!q) {
      let recents = [];
      try { recents = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]'); } catch (_) {}
      if (Array.isArray(recents) && recents.length) {
        sections.push(`
          <div class="bsfa-gs-group bsfa-gs-recents-group">
            <div class="bsfa-gs-group-title">${isKo ? '최근 검색어' : 'Recent Searches'}</div>
            <div class="bsfa-gs-recent-chips">
              ${recents.slice(0, 5).map(r => `<button type="button" class="bsfa-gs-recent-chip" data-gs-recent="${esc(r)}">${esc(r)}</button>`).join('')}
            </div>
          </div>
        `);
      }
    }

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
            <span class="bsfa-gs-item-ico" aria-hidden="true">${bsfaIco('book', '📖')}</span>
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
              <span class="bsfa-gs-item-ico" aria-hidden="true">${bsfaIco('book', '📜')}</span>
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
                <span class="bsfa-gs-item-ico" aria-hidden="true">${bsfaIco('book', '📚')}</span>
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
                <span class="bsfa-gs-item-ico" aria-hidden="true">${bsfaIco('note', '📝')}</span>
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

    listEl.querySelectorAll('[data-gs-recent]').forEach(btn => {
      btn.addEventListener('click', () => {
        const term = btn.getAttribute('data-gs-recent') || '';
        gsState.query = term;
        const inp = document.getElementById('bsfa-gs-input');
        if (inp) { inp.value = term; inp.focus(); }
        renderGlobalSearchResults();
      });
    });
    if (q.length >= 2) {
      listEl.querySelectorAll('.bsfa-gs-item').forEach(el => {
        el.addEventListener('click', () => saveRecentSearch(rawQ), { once: true });
      });
    }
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
  const WP_BIGTEXT_KEY = 'bsfa_worship_bigtext';
  const WP_SCALES = ['md', 'lg', 'xl'];
  const wpState = {
    lordsPrayerOpen: false,
    step: 0,
    largeText: false,
    scale: 'md',
    leaderVisible: false
  };

  function getSavedWorshipScale() {
    try {
      const s = localStorage.getItem(WP_BIGTEXT_KEY);
      if (WP_SCALES.includes(s)) return s;
    } catch (_) {}
    return 'md';
  }

  function applyWorshipScale(scale, persist) {
    const next = WP_SCALES.includes(scale) ? scale : 'md';
    wpState.scale = next;
    wpState.largeText = next !== 'md';
    const modal = document.getElementById('bsfa-worship-modal');
    if (modal) modal.setAttribute('data-wp-scale', next);
    const shell = document.querySelector('#bsfa-worship-modal .bsfa-worship-shell');
    if (shell) shell.classList.toggle('is-large', next !== 'md');
    const isKo = isKoLang();
    const btn = document.getElementById('bsfa-wp-bigtext-btn');
    if (btn) {
      const labelMap = isKo
        ? { md: '가', lg: '가+', xl: '가++' }
        : { md: 'Aa', lg: 'Aa+', xl: 'Aa++' };
      const titleMap = isKo
        ? { md: '글씨 크기: 기본 (100%)', lg: '글씨 크기: 크게 (125%)', xl: '글씨 크기: 아주 크게 (145%)' }
        : { md: 'Text size: Standard (100%)', lg: 'Text size: Large (125%)', xl: 'Text size: Extra Large (145%)' };
      btn.textContent = labelMap[next];
      btn.title = titleMap[next];
      btn.setAttribute('aria-label', titleMap[next]);
      btn.setAttribute('aria-pressed', next !== 'md' ? 'true' : 'false');
      btn.classList.toggle('active', next !== 'md');
    }
    if (persist) {
      try { localStorage.setItem(WP_BIGTEXT_KEY, next); } catch (_) {}
    }
  }

  function syncWorshipTriggerLabel() {
    const isKo = isKoLang();
    const lbl = document.getElementById('lbl-worship-mode');
    const meta = document.getElementById('lbl-worship-meta');
    const btn = document.getElementById('btn-worship-mode');
    if (lbl) lbl.textContent = isKo ? '가정예배 시작' : 'Start Worship';
    if (meta) meta.textContent = isKo ? '4단계 →' : '4 steps →';
    if (btn) btn.title = isKo ? '찬송·말씀·나눔·기도 4단계 가정예배 시작' : 'Launch 4-step guided Family Worship';
  }

  function extractStudyContentForWorship() {
    const bodyEl = document.getElementById('reader-body');
    const study = typeof state !== 'undefined' ? state.currentStudy : null;
    const isKo = isKoLang();
    const uQt = (typeof window !== 'undefined' && window.__bsfaUnifiedQtData) || null;
    const out = {
      title: (uQt && uQt.refLabel) || study?.label || (isKo ? '가정예배' : 'Family Worship'),
      subtitle: (uQt ? uQt.title : (document.getElementById('reader-subtitle')?.textContent?.trim() || study?.subtitle || '')),
      narratives: [],
      questions: [],
      prayers: [],
      prayerOptions: (uQt && Array.isArray(uQt.prayers)) ? uQt.prayers : [],
      narrativeOptions: (uQt && Array.isArray(uQt.narratives)) ? uQt.narratives : [],
      selectedPrayerIdx: (uQt && Number(uQt.selectedPrayerIdx)) || 0,
      selectedNarrativeIdx: (uQt && Number(uQt.selectedNarrativeIdx)) || 0,
      qtPassage: uQt ? { bookOrder: uQt.bookOrder, ch: uQt.chapter, startV: uQt.startV, endV: uQt.endV } : null,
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
    applyWorshipScale(wpState.scale, false);
    if (counter) counter.textContent = `${step + 1} / 4`;
    if (fill) fill.style.width = `${(step + 1) * 25}%`;

    const stepLabels = isKo
      ? ['1. 기도·찬송', '2. 말씀', '3. 나눔', '4. 기도']
      : ['1. Prayer & Hymn', '2. Word', '3. Discuss', '4. Prayer'];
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
      nextBtn.innerHTML = step === 3
        ? (isKo ? `${bsfaIco('check', '✓')} 예배 마치기` : `${bsfaIco('check', '✓')} Finish Worship`)
        : (isKo ? '다음 →' : 'Next →');
    }

    const study = typeof state !== 'undefined' ? state.currentStudy : null;
    const data = extractStudyContentForWorship();

    if (step === 0) {
      const hasPrayerOpts = data.prayerOptions && data.prayerOptions.length >= 2;
      const activePrayerIdx = hasPrayerOpts
        ? Math.max(0, Math.min(data.selectedPrayerIdx || 0, data.prayerOptions.length - 1))
        : 0;
      const openingPrayerTexts = hasPrayerOpts
        ? (data.prayerOptions[activePrayerIdx]?.texts || data.prayers)
        : (data.prayers.length > 0
            ? data.prayers
            : [isKo
                ? '사랑의 하나님, 오늘 우리 가정이 한자리에 모여 주의 말씀을 듣습니다. 마음을 열어주시고 성령으로 인도하여 주시옵소서. 예수님의 이름으로 기도합니다. 아멘.'
                : 'Gracious God, as our family gathers around Your Word today, open our hearts and guide us by Your Spirit. In Jesus’ name we pray. Amen.'
              ]);
      const prayerOptsHtml = hasPrayerOpts ? `
        <div class="qt-opt-pills" role="tablist" style="margin:6px 0 10px;">
          ${data.prayerOptions.map((opt, idx) => `
            <button type="button" class="qt-opt-pill${idx === activePrayerIdx ? ' active' : ''}" data-wp-prayer-opt="${idx}" role="tab" aria-selected="${idx === activePrayerIdx}">
              ${esc(isKo ? `기도 ${idx + 1} · ${opt.label}` : `Prayer ${idx + 1} · ${opt.label}`)}
            </button>
          `).join('')}
        </div>
      ` : '';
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
      const wpPlayId = inlineYtState.worshipMode === 'vocal'
        ? (wpTracks.vocal && inlineYtState.worshipOpenId === wpTracks.vocal ? wpTracks.vocal : null)
        : (inlineYtState.worshipMode === 'inst' && wpTracks.inst && inlineYtState.worshipOpenId === wpTracks.inst ? wpTracks.inst : null);
      const wpVocalOpen = Boolean(wpPlayId && inlineYtState.worshipMode === 'vocal');
      const wpInstOpen = Boolean(wpPlayId && inlineYtState.worshipMode === 'inst');
      const wpVocalFallback = buildTrackSearchUrl(active, 'vocal', isKo);
      const wpInstFallback = buildTrackSearchUrl(active, 'inst', isKo);

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 1 · 여는 기도 & 찬송' : 'STEP 1 · OPENING PRAYER & HYMN'}</div>
          <div class="bsfa-wp-prayer-box" style="margin-bottom:18px;">
            <h3 class="bsfa-wp-sec-title" style="margin-top:0;">${bsfaIco('heart', '🙏')} ${isKo ? (hasPrayerOpts ? `여는 기도 (${data.prayerOptions.length}가지 선택)` : '여는 기도') : (hasPrayerOpts ? `Opening Prayer (${data.prayerOptions.length} Options)` : 'Opening Prayer')}</h3>
            ${prayerOptsHtml}
            ${openingPrayerTexts.map(p => `<p class="bsfa-wp-para">${esc(p)}</p>`).join('')}
          </div>
          <div class="bsfa-hymn-chips" style="margin-bottom:10px;">
            ${badge ? `<span class="bsfa-hymn-num-chip">${esc(badge)}</span>` : ''}
            ${active.legacyNumber ? `<span class="bsfa-hymn-legacy-chip">${esc(isKo ? `통일 ${active.legacyNumber}장` : `Legacy #${active.legacyNumber}`)}</span>` : ''}
          </div>
          <h2 class="bsfa-wp-hymn-title">${esc(active.title)}</h2>
          ${active.reason ? `<p class="bsfa-wp-lead">${esc(active.reason)}</p>` : ''}
          <div class="bsfa-wp-cta-row">
            ${wpTracks.vocal ? `
              <button type="button" class="bsfa-wp-secondary-cta${wpVocalOpen ? ' is-playing' : ''}" data-bsfa-wp-play="vocal" aria-expanded="${wpVocalOpen}">
                ${wpVocalOpen ? (isKo ? `${bsfaIco('stop', '⏹')} 닫기` : `${bsfaIco('stop', '⏹')} Close`) : (isKo ? `${bsfaIco('headphones', '🎤')} 찬양 듣기 (노래)` : `${bsfaIco('headphones', '🎤')} With Vocals`)}
              </button>
            ` : `
              <a class="bsfa-wp-secondary-cta" href="${esc(wpVocalFallback)}" target="_blank" rel="noopener noreferrer">🎤 ${isKo ? '찬양 듣기 ↗' : 'With Vocals ↗'}</a>
            `}
            ${wpTracks.inst ? `
              <button type="button" class="bsfa-wp-secondary-cta${wpInstOpen ? ' is-playing' : ''}" data-bsfa-wp-play="inst" aria-expanded="${wpInstOpen}">
                ${wpInstOpen ? (isKo ? `${bsfaIco('stop', '⏹')} 닫기` : `${bsfaIco('stop', '⏹')} Close`) : (isKo ? `${bsfaIco('music', '🎹')} 반주 (MR · 악보)` : `${bsfaIco('music', '🎹')} Instrumental (MR)`)}
              </button>
            ` : `
              <a class="bsfa-wp-secondary-cta" href="${esc(wpInstFallback)}" target="_blank" rel="noopener noreferrer">🎹 ${isKo ? '반주 (MR) ↗' : 'Instrumental ↗'}</a>
            `}
          </div>
          ${wpPlayId ? buildInlineYtPlayerHtml(wpPlayId, active.title || 'Hymn', isKo, 'data-bsfa-yt-wp-close') : ''}
        </div>
      `;

      body.querySelectorAll('[data-wp-prayer-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.wpPrayerOpt);
          if (window.__bsfaUnifiedQtData && !Number.isNaN(idx)) {
            window.__bsfaUnifiedQtData.selectedPrayerIdx = idx;
            renderWorshipStep();
          }
        });
      });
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
    } else if (step === 1) {
      const tup = getStudyPassageTuple(study);
      const bookOrder = Number(data.qtPassage?.bookOrder || study?.bookOrder) || tup[0] || 1;
      const ch = Number(data.qtPassage?.ch) || tup[1] || Number(study?.chapter) || 1;
      const startV = data.qtPassage ? data.qtPassage.startV : (tup[2] || null);
      const endV = data.qtPassage ? (data.qtPassage.endV || startV) : (tup[3] || startV);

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
              ${bsfaIco('book', '📖')} ${isKo ? '성경 본문 열기' : 'Open Scripture'}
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
      const bookOrder = Number(data.qtPassage?.bookOrder || study?.bookOrder) || tup[0] || 1;
      const ch = Number(data.qtPassage?.ch) || tup[1] || Number(study?.chapter) || 1;
      const startV = data.qtPassage ? data.qtPassage.startV : (tup[2] || null);
      const endV = data.qtPassage ? (data.qtPassage.endV || startV) : (tup[3] || startV);
      const hasNarrOpts = data.narrativeOptions && data.narrativeOptions.length >= 2;
      const activeNarrIdx = hasNarrOpts
        ? Math.max(0, Math.min(data.selectedNarrativeIdx || 0, data.narrativeOptions.length - 1))
        : 0;
      const activeNarrTexts = hasNarrOpts
        ? (data.narrativeOptions[activeNarrIdx]?.texts || data.narratives)
        : data.narratives;
      const narrOptsHtml = hasNarrOpts ? `
        <div class="qt-opt-pills" role="tablist" style="margin:6px 0 10px;">
          ${data.narrativeOptions.map((opt, idx) => `
            <button type="button" class="qt-opt-pill${idx === activeNarrIdx ? ' active' : ''}" data-wp-narr-opt="${idx}" role="tab" aria-selected="${idx === activeNarrIdx}">
              ${esc(`${idx + 1} · ${opt.label}`)}
            </button>
          `).join('')}
        </div>
      ` : '';
      let qFlatIdx = 0;
      const flatQMeta = [];

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 3 · 말씀 나눔 & 질문' : 'STEP 3 · STUDY & DISCUSSION'}</div>
          <div class="bsfa-wp-step3-tools" role="toolbar" aria-label="${isKo ? '말씀 나눔 도구' : 'Discussion Tools'}">
            <button type="button" class="bsfa-wp-tool-pill" id="bsfa-wp-s3-bible">${bsfaIco('book', '📖')} ${isKo ? '성경 보기' : 'Bible'}</button>
            ${data.leaderHtml ? `
              <button type="button" class="bsfa-wp-tool-pill${wpState.leaderVisible ? ' is-active' : ''}" id="bsfa-wp-s3-leader" aria-expanded="${wpState.leaderVisible}">
                ${bsfaIco('sparkle', '💡')} ${isKo ? '전체 해설' : 'Commentary'}
              </button>
            ` : ''}
            <button type="button" class="bsfa-wp-tool-pill" id="bsfa-wp-s3-note">${bsfaIco('note', '📝')} ${isKo ? '메모' : 'Notes'}</button>
          </div>
          ${activeNarrTexts.length > 0 ? `
            <div class="bsfa-wp-section">
              <h3 class="bsfa-wp-sec-title">${bsfaIco('compass', '🧭')} ${isKo ? '말씀의 흐름' : 'Narrative & Context'}</h3>
              ${narrOptsHtml}
              ${activeNarrTexts.map(p => `<p class="bsfa-wp-para">${esc(p)}</p>`).join('')}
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
                            : `<button type="button" class="q-bible-chip compact" data-wp-q-bible-base="1">${bsfaIco('book', '📖')} ${isKo ? '성경' : 'Bible'}</button>`
                          }
                          ${item.answerHtml ? `<button type="button" class="q-answer-chip" data-wp-q-ans="${idx}" aria-expanded="false">${esc(item.answerLabel)}</button>` : ''}
                          <button type="button" class="q-note-chip" data-wp-q-note="1">${isKo ? `${bsfaIco('note', '📝')} 메모` : `${bsfaIco('note', '📝')} Note`}</button>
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
      body.querySelectorAll('[data-wp-narr-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.wpNarrOpt);
          if (window.__bsfaUnifiedQtData && !Number.isNaN(idx)) {
            window.__bsfaUnifiedQtData.selectedNarrativeIdx = idx;
            renderWorshipStep();
          }
        });
      });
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
      const prayerPrompts = isKo ? [
        { icon: '🙌', label: '감사', text: '오늘 말씀과 한 주간 지켜주신 은혜에 감사하기' },
        { icon: '🕊️', label: '회개', text: '말씀에 비추어 돌이킬 마음과 태도를 고백하기' },
        { icon: '❤️', label: '중보', text: '가족·교회·아픈 이웃을 위해 한마음으로 기도하기' }
      ] : [
        { icon: '🙌', label: 'Thanksgiving', text: 'Thank God for today’s Word and His faithfulness this week.' },
        { icon: '🕊️', label: 'Confession', text: 'Ask the Lord to forgive and renew our hearts in light of Scripture.' },
        { icon: '❤️', label: 'Intercession', text: 'Pray together for family members, church, and neighbors in need.' }
      ];
      const lordsPrayerText = isKo
        ? '하늘에 계신 우리 아버지여,\n이름이 거룩히 여김을 받으시오며,\n나라가 임하시오며,\n뜻이 하늘에서 이루어진 것 같이\n땅에서도 이루어지이다.\n오늘 우리에게 일용할 양식을 주시옵고,\n우리가 우리에게 죄 지은 자를 사하여 준 것 같이\n우리 죄를 사하여 주시옵고,\n우리를 시험에 들게 하지 마시옵고\n다만 악에서 구하시옵소서.\n나라와 권세와 영광이 아버지께\n영원히 있사옵나이다. 아멘.'
        : 'Our Father in heaven,\nhallowed be Your name.\nYour kingdom come,\nYour will be done,\non earth as it is in heaven.\nGive us this day our daily bread,\nand forgive us our debts,\nas we also have forgiven our debtors.\nAnd lead us not into temptation,\nbut deliver us from evil.\nFor Yours is the kingdom and the power\nand the glory forever. Amen.';

      body.innerHTML = `
        <div class="bsfa-wp-card">
          <div class="bsfa-wp-step-kicker">${isKo ? 'STEP 4 · 마무리 기도 & 나눔 기록' : 'STEP 4 · CLOSING PRAYER & NOTES'}</div>
          <h2 class="bsfa-wp-passage-title">${bsfaIco('heart', '🙏')} ${isKo ? '마무리 기도' : 'Closing Family Prayer'}</h2>
          <div class="bsfa-wp-prayer-prompts">
            ${prayerPrompts.map(pr => `
              <div class="bsfa-wp-prompt-chip">
                <span class="bsfa-wp-prompt-head">${pr.icon} ${esc(pr.label)}</span>
                <span class="bsfa-wp-prompt-desc">${esc(pr.text)}</span>
              </div>
            `).join('')}
          </div>
          <div class="bsfa-wp-lords-wrap">
            <button type="button" class="bsfa-wp-lords-toggle${wpState.lordsPrayerOpen ? ' is-open' : ''}" id="bsfa-wp-lords-toggle" aria-expanded="${wpState.lordsPrayerOpen}">
              <span>${bsfaIco('book', '📖')} ${isKo ? '주기도문 함께 고백하기' : 'Recite The Lord’s Prayer Together'}</span>
              <span aria-hidden="true">${wpState.lordsPrayerOpen ? '▴' : '▾'}</span>
            </button>
            ${wpState.lordsPrayerOpen ? `
              <div class="bsfa-wp-lords-body">
                ${lordsPrayerText.split('\n').map(line => `<p>${esc(line)}</p>`).join('')}
              </div>
            ` : ''}
          </div>
          <div class="bsfa-wp-prayer-list-card">
            <div class="bsfa-wp-prayer-list-head">${isKo ? '🕊️ 우리 가족 기도 제목' : '🕊️ Saved Family Prayer List'}</div>
            <div class="bsfa-wp-prayer-add-row">
              <input type="text" id="bsfa-wp-prayer-input" class="bsfa-wp-prayer-input" maxlength="140" placeholder="${isKo ? '가족 기도 제목 추가...' : 'Add a family prayer request...'}" />
              <button type="button" id="bsfa-wp-prayer-add" class="bsfa-wp-prayer-add-btn">${isKo ? '추가' : 'Add'}</button>
            </div>
            <div id="bsfa-wp-prayer-items" class="bsfa-wp-prayer-items"></div>
          </div>
          <div class="bsfa-wp-cta-row">
            <button type="button" class="bsfa-wp-primary-cta" id="bsfa-wp-open-notes">
              ${bsfaIco('note', '📝')} ${isKo ? '오늘의 예배 노트 적기' : 'Write Worship Note'}
            </button>
            <button type="button" class="bsfa-wp-secondary-cta" id="bsfa-wp-share-btn">
              ${bsfaIco('share', '🔗')} ${isKo ? '가족·교우에게 예배 나누기' : 'Share Family Worship'}
            </button>
          </div>
        </div>
      `;
      body.querySelector('#bsfa-wp-lords-toggle')?.addEventListener('click', () => {
        wpState.lordsPrayerOpen = !wpState.lordsPrayerOpen;
        renderWorshipStep();
      });
      // v0.3.13: Persistent Family Prayer List
      (function wireFamilyPrayerList() {
        const PRAYER_KEY = 'bsfa_family_prayers';
        const itemsWrap = body.querySelector('#bsfa-wp-prayer-items');
        const inputEl = body.querySelector('#bsfa-wp-prayer-input');
        const addBtn = body.querySelector('#bsfa-wp-prayer-add');
        if (!itemsWrap) return;
        const loadPrayers = () => {
          try {
            const raw = JSON.parse(localStorage.getItem(PRAYER_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
          } catch (_) { return []; }
        };
        const savePrayers = (arr) => {
          try { localStorage.setItem(PRAYER_KEY, JSON.stringify(arr.slice(0, 30))); } catch (_) {}
        };
        const renderList = () => {
          const list = loadPrayers();
          itemsWrap.innerHTML = '';
          if (!list.length) {
            const empty = document.createElement('div');
            empty.className = 'bsfa-wp-prayer-empty';
            empty.textContent = isKo ? '아직 등록된 기도 제목이 없습니다.' : 'No saved family prayer requests yet.';
            itemsWrap.appendChild(empty);
            return;
          }
          list.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'bsfa-wp-prayer-row' + (item.answered ? ' is-answered' : '');
            const chk = document.createElement('button');
            chk.type = 'button';
            chk.className = 'bsfa-wp-prayer-chk';
            chk.setAttribute('aria-pressed', item.answered ? 'true' : 'false');
            chk.textContent = item.answered ? '✓' : '';
            chk.title = isKo ? '응답 체크' : 'Mark answered';
            chk.addEventListener('click', () => {
              const cur = loadPrayers().map((x) => x.id === item.id ? { ...x, answered: !x.answered } : x);
              savePrayers(cur);
              renderList();
            });
            const txt = document.createElement('span');
            txt.className = 'bsfa-wp-prayer-txt';
            txt.textContent = item.text;
            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'bsfa-wp-prayer-rm';
            rm.setAttribute('aria-label', isKo ? '삭제' : 'Remove');
            rm.textContent = '×';
            rm.addEventListener('click', () => {
              savePrayers(loadPrayers().filter((x) => x.id !== item.id));
              renderList();
            });
            row.appendChild(chk);
            row.appendChild(txt);
            row.appendChild(rm);
            itemsWrap.appendChild(row);
          });
        };
        const addPrayer = () => {
          const val = String((inputEl && inputEl.value) || '').trim();
          if (!val) return;
          const cur = loadPrayers();
          cur.unshift({ id: 'pr_' + Date.now(), text: val, answered: false, createdAt: Date.now() });
          savePrayers(cur);
          if (inputEl) inputEl.value = '';
          renderList();
        };
        addBtn?.addEventListener('click', addPrayer);
        inputEl?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addPrayer(); } });
        renderList();
      })();
      body.querySelector('#bsfa-wp-open-notes')?.addEventListener('click', () => {
        if (typeof openNotesDrawer === 'function') {
          openNotesDrawer();
        }
      });
      body.querySelector('#bsfa-wp-share-btn')?.addEventListener('click', async () => {
        const shareUrl = `${window.location.origin}${window.location.pathname}`;
        const passageTitle = (data && data.title) ? data.title : (isKo ? '오늘의 가정예배' : 'Family Worship');
        const firstQ = (data && Array.isArray(data.questions) && data.questions[0]) ? data.questions[0] : '';
        const text = isKo
          ? `🏠 [가정예배 나눔] ${passageTitle}${firstQ ? '\n💬 나눔 질문: ' + firstQ : ''}\n\n우리 가족과 함께 예배드려요:`
          : `🏠 [Family Worship] ${passageTitle}${firstQ ? '\n💬 Question: ' + firstQ : ''}\n\nWorship together with our family:`;
        if (navigator.share) {
          try {
            await navigator.share({ title: `Bible Study For Me — ${passageTitle}`, text, url: shareUrl });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        try {
          await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
          if (typeof window.showToast === 'function') {
            window.showToast(isKo ? '가정예배 나눔 카드가 복사되었습니다!' : 'Family Worship summary copied!');
          }
        } catch (_) {}
      });
    }

    body.scrollTop = 0;
  }

  // v0.1.13 Family Worship Read-Aloud (#bsfa-wp-listen-btn)
  let wpAudioActive = false;

  let wpWakeLock = null;

  async function acquireWorshipWakeLock() {
    try {
      if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        if (wpWakeLock && !wpWakeLock.released) return;
        wpWakeLock = await navigator.wakeLock.request('screen');
        if (wpWakeLock && typeof wpWakeLock.addEventListener === 'function') {
          wpWakeLock.addEventListener('release', () => { wpWakeLock = null; });
        }
      }
    } catch (_) {}
  }

  function releaseWorshipWakeLock() {
    try {
      if (wpWakeLock && typeof wpWakeLock.release === 'function') {
        wpWakeLock.release().catch(() => {});
      }
    } catch (_) {}
    wpWakeLock = null;
  }

  function updateWorshipMediaSession(active) {
    try {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;
      if (!active) {
        try { ms.playbackState = 'paused'; } catch (_) {}
        return;
      }
      const study = (typeof state !== 'undefined' && state.currentStudy) ? state.currentStudy : null;
      const isKo = isKoLang();
      const title = (study && (isKo ? (study.titleKo || study.title || study.passageKo) : (study.titleEn || study.title || study.passageEn)))
        || (isKo ? '가정 예배' : 'Family Worship');
      if (typeof window.MediaMetadata === 'function') {
        ms.metadata = new window.MediaMetadata({
          title: String(title),
          artist: isKo ? '나를 위한 성경공부 · 가정 예배' : 'Bible Study For Me · Family Worship',
          album: 'Bible Study For Me'
        });
      }
      try { ms.playbackState = 'playing'; } catch (_) {}
      const stepNav = (delta) => {
        try {
          if (typeof wpState !== 'undefined' && typeof wpState.step === 'number') {
            const next = Math.max(0, Math.min(4, wpState.step + delta));
            if (next !== wpState.step) {
              stopWorshipReadAloud();
              wpState.step = next;
              if (typeof renderWorshipStep === 'function') renderWorshipStep();
            }
          }
        } catch (_) {}
      };
      if (typeof ms.setActionHandler === 'function') {
        try { ms.setActionHandler('play', () => { if (!wpAudioActive) toggleWorshipReadAloud(); }); } catch (_) {}
        try { ms.setActionHandler('pause', () => { if (wpAudioActive) stopWorshipReadAloud(); }); } catch (_) {}
        try { ms.setActionHandler('nexttrack', () => stepNav(1)); } catch (_) {}
        try { ms.setActionHandler('previoustrack', () => stepNav(-1)); } catch (_) {}
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wpAudioActive) {
      acquireWorshipWakeLock();
    }
  });

  function setWorshipListenBtnState(active) {
    wpAudioActive = Boolean(active);
    if (wpAudioActive) {
      acquireWorshipWakeLock();
      updateWorshipMediaSession(true);
    } else {
      releaseWorshipWakeLock();
      updateWorshipMediaSession(false);
    }
    const btn = document.getElementById('bsfa-wp-listen-btn');
    if (!btn) return;
    const isKo = isKoLang();
    btn.setAttribute('aria-pressed', wpAudioActive ? 'true' : 'false');
    btn.innerHTML = wpAudioActive ? bsfaIco('stop', '⏹') : bsfaIco('volume', '🔊');
    const label = wpAudioActive
      ? (isKo ? '읽어주기 중지' : 'Stop read-aloud')
      : (isKo ? '이 단계 읽어주기' : 'Read this step aloud');
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }

  function stopWorshipReadAloud() {
    if (typeof window.bsfaStopCustomReadAloud === 'function') {
      try { window.bsfaStopCustomReadAloud(); } catch (_) {}
    } else if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch (_) {}
    }
    releaseWorshipWakeLock();
    setWorshipListenBtnState(false);
  }

  function collectWorshipStepText() {
    const body = document.getElementById('bsfa-wp-body');
    if (!body) return '';
    const clone = body.cloneNode(true);
    clone.querySelectorAll('button, iframe, svg, input, textarea, select, .bsfa-yt-inline-wrap, .bsfa-yt-legal-bar').forEach((el) => el.remove());
    return String(clone.innerText || clone.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toggleWorshipReadAloud() {
    if (wpAudioActive) {
      stopWorshipReadAloud();
      return;
    }
    const text = collectWorshipStepText();
    if (!text) return;
    if (typeof BSFA_AudioBus !== 'undefined' && BSFA_AudioBus.stopAllYoutube) {
      BSFA_AudioBus.stopAllYoutube();
    }
    const lang = isKoLang() ? 'km' : 'em';
    if (typeof window.bsfaReadAloudCustomText === 'function') {
      const ok = window.bsfaReadAloudCustomText(text, {
        lang,
        onStateChange: (playing) => setWorshipListenBtnState(playing)
      });
      if (!ok) setWorshipListenBtnState(false);
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = lang === 'km' ? 'ko-KR' : 'en-US';
        utt.onend = () => setWorshipListenBtnState(false);
        utt.onerror = () => setWorshipListenBtnState(false);
        setWorshipListenBtnState(true);
        window.speechSynthesis.speak(utt);
        return;
      } catch (_) {}
    }
    setWorshipListenBtnState(false);
    if (typeof showToast === 'function') {
      showToast(lang === 'km' ? '이 기기에서는 음성 읽기가 지원되지 않습니다' : 'Read-aloud is not supported on this device');
    }
  }

  window.addEventListener('bsfa:tts-start', (e) => {
    const src = e && e.detail && e.detail.source;
    if (src !== 'custom' && wpAudioActive) {
      setWorshipListenBtnState(false);
    }
  });

  function openWorshipMode() {
    const modal = document.getElementById('bsfa-worship-modal');
    if (!modal || typeof state === 'undefined' || !state.currentStudy) return;
    const wasHidden = modal.classList.contains('hidden');
    wpState.step = 0;
    wpState.leaderVisible = false;
    wpState.lordsPrayerOpen = false;
    setWorshipListenBtnState(false);
    if (wasHidden) {
      wpState.savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.documentElement.classList.add('worship-mode-open');
      document.body.classList.add('worship-mode-open');
      document.body.style.position = 'fixed';
      document.body.style.top = `-${wpState.savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
    }
    modal.classList.remove('hidden');
    applyWorshipScale(getSavedWorshipScale(), false);
    if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('worship');
    renderWorshipStep();
  }

  function closeWorshipMode(fromPopstate) {
    const modal = document.getElementById('bsfa-worship-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    stopWorshipReadAloud();
    BSFA_AudioBus.stopAllYoutube();
    inlineYtState.worshipOpenId = null;
    modal.classList.add('hidden');
    document.documentElement.classList.remove('worship-mode-open');
    document.body.classList.remove('worship-mode-open');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    if (typeof wpState.savedScrollY === 'number') {
      window.scrollTo(0, wpState.savedScrollY);
    }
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
    document.getElementById('bsfa-wp-listen-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleWorshipReadAloud();
    });
    document.getElementById('bsfa-wp-bigtext-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const idx = WP_SCALES.indexOf(wpState.scale);
      const next = WP_SCALES[(idx + 1) % WP_SCALES.length];
      applyWorshipScale(next, true);
    });
    document.querySelectorAll('[data-wp-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        stopWorshipReadAloud();
        wpState.step = Number(btn.dataset.wpStep) || 0;
        renderWorshipStep();
      });
    });
    document.getElementById('bsfa-wp-prev')?.addEventListener('click', () => {
      if (wpState.step > 0) {
        stopWorshipReadAloud();
        wpState.step -= 1;
        renderWorshipStep();
      }
    });
    document.getElementById('bsfa-wp-next')?.addEventListener('click', () => {
      stopWorshipReadAloud();
      if (wpState.step < 3) {
        wpState.step += 1;
        renderWorshipStep();
      } else {
        let marked = null;
        if (typeof window.bsfaMarkActiveSessionComplete === 'function') {
          try { marked = window.bsfaMarkActiveSessionComplete(); } catch (_) {}
        }
        closeWorshipMode();
        if (marked && marked.type !== 'none' && typeof showToast === 'function') {
          const isKo = state.lang === 'km';
          showToast(
            marked.type === 'qt'
              ? (isKo ? '✓ 가정예배를 마치고 오늘의 Q.T.를 완료했습니다!' : "✓ Worship finished & today's Q.T. marked complete!")
              : (isKo ? '✓ 가정예배를 마치고 공과를 완료 표시했습니다!' : '✓ Worship finished & study marked complete!')
          );
        }
      }
    });

    // v0.1.13 Horizontal touch swipe across Family Worship steps 0..3
    const wpBodyEl = document.getElementById('bsfa-wp-body');
    if (wpBodyEl) {
      let wpTouchStartX = 0;
      let wpTouchStartY = 0;
      let wpTouchIgnored = false;
      wpBodyEl.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) { wpTouchIgnored = true; return; }
        const tgt = e.target;
        if (tgt && tgt.closest && tgt.closest('input, textarea, select, [role="slider"], iframe, .bsfa-yt-inline-wrap')) {
          wpTouchIgnored = true;
          return;
        }
        wpTouchIgnored = false;
        wpTouchStartX = e.touches[0].clientX;
        wpTouchStartY = e.touches[0].clientY;
      }, { passive: true });
      wpBodyEl.addEventListener('touchend', (e) => {
        if (wpTouchIgnored || !e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - wpTouchStartX;
        const dy = e.changedTouches[0].clientY - wpTouchStartY;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0 && wpState.step < 3) {
            stopWorshipReadAloud();
            wpState.step += 1;
            renderWorshipStep();
          } else if (dx > 0 && wpState.step > 0) {
            stopWorshipReadAloud();
            wpState.step -= 1;
            renderWorshipStep();
          }
        }
      }, { passive: true });
    }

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
          if (wpState.step > 0) { stopWorshipReadAloud(); wpState.step -= 1; renderWorshipStep(); }
        } else if (e.key === 'ArrowRight' && document.activeElement?.tagName !== 'INPUT') {
          if (wpState.step < 3) { stopWorshipReadAloud(); wpState.step += 1; renderWorshipStep(); }
        }
      }
    });

    window.addEventListener('bsfa:langchange', () => {
      syncGlobalSearchLang();
      syncWorshipTriggerLabel();
      applyWorshipScale(wpState.scale, false);
      setWorshipListenBtnState(wpAudioActive);
      if (typeof state !== 'undefined' && state.currentStudy) {
        syncStudyHymn(state.currentStudy);
        const wpModal = document.getElementById('bsfa-worship-modal');
        if (wpModal && !wpModal.classList.contains('hidden')) renderWorshipStep();
      }
    });
    try { applyWorshipScale(wpState.scale, false); } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindEvents);
  } else {
    bindEvents();
  }
})();
