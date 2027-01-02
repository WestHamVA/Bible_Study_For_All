/* =========================================================================
   Bible Study For Me — v0.1.5 Strangler-Shell Router
   Manages 4-Tab Navigation (Today / Study / Journal / More), calm 3-card
   Today Home, Past Q.T. History, Slim Reader Topbar & TOC Sheet, mobile
   Back-button tab history, System Dark Mode auto-follow, and zero-conflict
   proxies to legacy engines.
   ========================================================================= */
(function initBsfaV1Shell() {
  'use strict';

  const VALID_TABS = ['today', 'study', 'journal', 'more'];
  let activeTab = 'today';
  let qtDataCache = { living_life: null, maeil: null };
  let qtLoading = false;
  let lastCatalogRefreshKey = '';
  let qtHistoryPlan = 'living_life';
  let qtHistoryPushed = false;
  let tocSheetPushed = false;
  let lastReaderScrollY = 0;

  const SUN_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const I18N = {
    km: {
      brandSub: '가족예배 성경공부',
      search: '검색',
      nav: { today: '오늘', study: '성경·공과', journal: '기록', more: '더보기' },
      titles: { today: '오늘', study: '성경·공과', journal: '기록', more: '더보기' },
      greetingMorning: '평안한 아침입니다',
      greetingAfternoon: '은혜로운 오후입니다',
      greetingEvening: '따뜻한 저녁입니다',
      todayWord: '오늘',
      qtLiving: '생명의 삶',
      qtMaeil: '매일성경',
      qtKicker: '오늘의 10분 Q.T.',
      qtStartCta: '오늘의 Q.T. 시작하기',
      qtDoneCta: '오늘의 Q.T. 다시 보기',
      qtFallbackTitle: '오늘의 말씀 묵상',
      qtFallbackSub: '10분간 말씀과 기도로 하루를 시작해 보세요.',
      qtDoneBadge: '오늘 완료',
      streakSuffix: '일 연속',
      continueLabel: '이어서 읽기',
      continueWelcomeTitle: '성경공부 여정을 시작해 보세요',
      continueWelcomeSub: '창세기 1장부터 천천히 함께 읽어요.',
      continueStartCta: '창세기 1장부터 시작하기',
      continueStudyCta: '공과 계속하기',
      continueBiblePrefix: '성경 · ',
      worshipSteps: '1. 기도·찬송 · 2. 말씀 · 3. 나눔 · 4. 기도',
      worshipTitle: '오늘 밤 가정예배',
      worshipSub: '오늘의 랜덤 구절로 여는 기도부터 주기도문까지, 온 가족이 4단계로 함께 예배드려요.',
      worshipCta: '가정예배 시작하기',
      browseAllBooks: '66권 성경·공과 둘러보기',
      studyLibTab: '공과 66권',
      studyBibleTab: '성경',
      journalNotes: '내 노트',
      journalNotesSub: '묵상과 기도 메모 보기',
      journalFavs: '즐겨찾기',
      journalFavsSub: '저장한 구절과 공과',
      journalProg: '진도·연속 기록',
      journalProgSub: 'Q.T. 달력과 66권 기록',
      countNotes: '개',
      countFavs: '개',
      countStreak: '일',
      moreGroupDisplay: '읽기 및 화면',
      moreTheme: '화면 테마',
      themeAuto: '자동',
      themeLight: '라이트',
      themeSepia: '세피아',
      themeDark: '다크',
      themeToLight: '라이트 모드로 전환',
      themeToDark: '다크 모드로 전환',
      moreLang: '언어',
      moreSenior: '큰 글씨 · 고대비',
      moreGroupSync: '동기화 및 알림',
      moreCloud: '클라우드 노트 보관',
      moreExportMd: '내 노트 파일 저장 (텍스트)',
      syncLocal: '기기 저장 중',
      syncOn: '동기화됨',
      moreNoti: '업데이트 알림',
      moreGroupApp: '앱 및 지원',
      moreTips: '앱 사용 가이드',
      moreUpdates: '업데이트 소식 (v1.0.0)',
      moreAbout: '앱 소개 및 주석 출처',
      moreFeedback: '피드백 보내기',
      moreInstall: '앱 설치 방법',
      morePrivacyTitle: '개인정보 보호 안내',
      morePrivacyBody: '나를 위한 성경공부는 앱 개선을 위해 익명 집계 통계(기기·OS 종류, 국가·지역, 언어, 열람 페이지 수)만 수집합니다. IP 주소, 이름, 계정, 광고 추적기는 저장하지 않으며, 개인 묵상 노트는 내 기기에만 보관됩니다.',
      qtHistoryBtn: '지난 Q.T. 보기 →',
      qtHistoryTitle: '지난 Q.T. 보기',
      qtHistoryDone: '완료 ✓',
      qtHistoryHasNote: '노트 있음',
      qtHistoryEmpty: '표시할 Q.T. 기록이 없습니다.',
      readerBack: '목록',
      tocTitle: '목차 이동',
      tocEmpty: '이동할 섹션이 없습니다.',
      langToggleBtn: 'EN',
      on: '켜짐',
      off: '꺼짐'
    },
    em: {
      brandSub: 'Family Worship Guide',
      search: 'Search',
      nav: { today: 'Today', study: 'Study', journal: 'Journal', more: 'More' },
      titles: { today: 'Today', study: 'Study', journal: 'Journal', more: 'More' },
      greetingMorning: 'Good morning',
      greetingAfternoon: 'Peaceful afternoon',
      greetingEvening: 'Warm evening',
      todayWord: 'Today',
      qtLiving: 'Living Life',
      qtMaeil: 'Daily Bible',
      qtKicker: "Today's 10-Min Q.T.",
      qtStartCta: "Start Today's Q.T.",
      qtDoneCta: "Revisit Today's Q.T.",
      qtFallbackTitle: "Today's Scripture Meditation",
      qtFallbackSub: 'Begin your day with 10 calm minutes in the Word and prayer.',
      qtDoneBadge: 'Done today',
      streakSuffix: '-day streak',
      continueLabel: 'Continue Reading',
      continueWelcomeTitle: 'Begin your Bible study journey',
      continueWelcomeSub: 'Walk calmly through all 66 books together.',
      continueStartCta: 'Start from Genesis 1',
      continueStudyCta: 'Resume Study',
      continueBiblePrefix: 'Bible · ',
      worshipSteps: '1. Prayer & Hymn · 2. Word · 3. Share · 4. Prayer',
      worshipTitle: "Tonight's Family Worship",
      worshipSub: 'Gather in 4 guided steps with a random passage from opening prayer to closing prayer.',
      worshipCta: 'Start Family Worship',
      browseAllBooks: 'Browse all 66 books',
      studyLibTab: 'Study Library',
      studyBibleTab: 'Holy Bible',
      journalNotes: 'My Notes',
      journalNotesSub: 'Reflections & prayer memos',
      journalFavs: 'Favorites',
      journalFavsSub: 'Saved passages & studies',
      journalProg: 'Progress & Streak',
      journalProgSub: 'Q.T. calendar & 66-book log',
      countNotes: '',
      countFavs: '',
      countStreak: 'd',
      moreGroupDisplay: 'Reading & Display',
      moreTheme: 'Theme',
      themeAuto: 'Auto',
      themeLight: 'Light',
      themeSepia: 'Sepia',
      themeDark: 'Dark',
      themeToLight: 'Switch to Light Mode',
      themeToDark: 'Switch to Dark Mode',
      moreLang: 'Language',
      moreSenior: 'Large Text · High Contrast',
      moreGroupSync: 'Sync & Alerts',
      moreCloud: 'Save Notes Online (Sync)',
      moreExportMd: 'Download My Notes (Text File)',
      syncLocal: 'Local only',
      syncOn: 'Synced',
      moreNoti: 'Update Notifications',
      moreGroupApp: 'App & Support',
      moreTips: 'App Guide',
      moreUpdates: "What's New (v1.0.0)",
      moreAbout: 'About & Sources',
      moreFeedback: 'Send Feedback',
      moreInstall: 'Install App Guide',
      morePrivacyTitle: 'Privacy Notice',
      morePrivacyBody: 'Bible Study For Me collects only anonymous aggregate usage counts (OS/device type, country/region, language, and pages viewed) to improve the app. No IP addresses, names, accounts, or ad trackers are stored, and personal study notes stay saved locally on your device.',
      qtHistoryBtn: 'Past Q.T. History →',
      qtHistoryTitle: 'Q.T. History',
      qtHistoryDone: 'Done ✓',
      qtHistoryHasNote: 'Has Note',
      qtHistoryEmpty: 'No past Q.T. entries found.',
      readerBack: 'Back',
      tocTitle: 'Jump to Section',
      tocEmpty: 'No sections available.',
      langToggleBtn: '한',
      on: 'ON',
      off: 'OFF'
    }
  };

  function getLang() {
    const attr = document.documentElement.getAttribute('data-lang');
    if (attr === 'km' || attr === 'em') return attr;
    if (typeof state !== 'undefined' && state && (state.lang === 'km' || state.lang === 'em')) return state.lang;
    try {
      const saved = localStorage.getItem('bsfa_lang');
      if (saved === 'km' || saved === 'em') return saved;
    } catch (_) {}
    return 'km';
  }

  function getSystemPrefersDark() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (_) {
      return false;
    }
  }

  let memoryThemePref = null;

  function getThemePref() {
    try {
      const saved = localStorage.getItem('bsfa_theme');
      if (saved === 'light' || saved === 'sepia' || saved === 'dark') return saved;
      if (saved === 'auto' || saved === 'system') return 'auto';
      if (!saved && memoryThemePref) return memoryThemePref;
    } catch (_) {
      if (memoryThemePref) return memoryThemePref;
    }
    return memoryThemePref || 'auto';
  }

  function resolveThemeFromPref(pref) {
    if (pref === 'light' || pref === 'sepia' || pref === 'dark') return pref;
    return getSystemPrefersDark() ? 'dark' : 'light';
  }

  function getTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'sepia' || attr === 'dark') return attr;
    return resolveThemeFromPref(getThemePref());
  }

  function syncMetaThemeColor(resolvedTheme) {
    const meta = document.getElementById('meta-theme-color');
    const map = { dark: '#0A0D14', sepia: '#F3ECD9', light: '#EEF1F7' };
    if (meta) meta.setAttribute('content', map[resolvedTheme] || '#EEF1F7');
    if (window.bsfaPlatform && typeof window.bsfaPlatform.syncStatusBar === 'function') {
      window.bsfaPlatform.syncStatusBar(resolvedTheme);
    }
  }

  function syncTopbarThemeBtn(resolvedTheme, lang) {
    const btn = document.getElementById('bsfa-v1-theme-btn');
    if (!btn) return;
    const t = I18N[lang];
    const isDark = resolvedTheme === 'dark';
    btn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
    const label = isDark ? t.themeToLight : t.themeToDark;
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }

  function getActivePlan() {
    if (typeof getActiveQtPlan === 'function') {
      try {
        const p = getActiveQtPlan();
        if (p === 'living_life' || p === 'maeil') return p;
      } catch (_) {}
    }
    try {
      const saved = localStorage.getItem('bsfa_qt_plan');
      if (saved === 'living_life' || saved === 'maeil') return saved;
    } catch (_) {}
    return 'living_life';
  }

  function getTodayKey() {
    if (typeof getDailyQtDateKey === 'function') {
      try { return getDailyQtDateKey(); } catch (_) {}
    }
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateEyebrow(lang) {
    const d = new Date();
    const t = I18N[lang];
    if (lang === 'km') {
      return `${d.getMonth() + 1}월 ${d.getDate()}일 · ${t.todayWord}`;
    }
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()} · ${t.todayWord}`;
  }

  function getGreeting(lang) {
    const h = new Date().getHours();
    const t = I18N[lang];
    if (h < 12) return t.greetingMorning;
    if (h < 18) return t.greetingAfternoon;
    return t.greetingEvening;
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val == null ? '' : val);
  }

  function computeCounts() {
    let notesCount = 0;
    let favCount = 0;
    let streak = 0;
    let qtDoneToday = false;
    const plan = getActivePlan();
    const todayKey = getTodayKey();

    try {
      const rawNotes = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}');
      const isEmptyFn = typeof window.bsfaIsEmptyNoteText === 'function' ? window.bsfaIsEmptyNoteText : null;
      if (rawNotes && Array.isArray(rawNotes.notes)) {
        notesCount = rawNotes.notes.filter((n) => {
          if (!n || typeof n !== 'object') return false;
          const txt = String(n.text || n.body || n.content || '').trim();
          return txt.length > 0 && !(isEmptyFn && isEmptyFn(txt));
        }).length;
      } else if (rawNotes && typeof rawNotes === 'object') {
        notesCount = Object.entries(rawNotes).filter(([k, v]) => {
          if (k === 'version' || k === 'notes' || !v) return false;
          const txt = typeof v === 'string' ? v.trim() : String(v.text || v.body || v.content || '').trim();
          return txt.length > 0 && !(isEmptyFn && isEmptyFn(txt));
        }).length;
      }
    } catch (_) {}

    try {
      const primaryBm = JSON.parse(localStorage.getItem('bsfa_bookmarks') || '[]');
      const legacyBm = JSON.parse(localStorage.getItem('bsfa_bookmarks_v1') || '[]');
      const bmSet = new Set([
        ...(Array.isArray(primaryBm) ? primaryBm : []),
        ...(Array.isArray(legacyBm) ? legacyBm : [])
      ]);
      if (Array.isArray(legacyBm) && legacyBm.length > 0 && bmSet.size > (Array.isArray(primaryBm) ? primaryBm.length : 0)) {
        try { localStorage.setItem('bsfa_bookmarks', JSON.stringify(Array.from(bmSet))); } catch (_) {}
      }
      favCount = bmSet.size;
    } catch (_) {}

    const dateSet = new Set();
    try {
      const prog = JSON.parse(localStorage.getItem('bsfa_progress_v1') || 'null');
      if (prog && prog.qtDates) {
        if (Array.isArray(prog.qtDates.living_life)) prog.qtDates.living_life.forEach((d) => dateSet.add(d));
        if (Array.isArray(prog.qtDates.maeil)) prog.qtDates.maeil.forEach((d) => dateSet.add(d));
      }
    } catch (_) {}

    try {
      const legPlan = localStorage.getItem(`bsfa_qt_done_${plan}`);
      const legDate = localStorage.getItem('bsfa_qt_done_date');
      if (legPlan && /^\d{4}-\d{2}-\d{2}$/.test(legPlan)) dateSet.add(legPlan);
      if (legDate && /^\d{4}-\d{2}-\d{2}$/.test(legDate)) dateSet.add(legDate);
      if (legPlan === todayKey || (plan === 'living_life' && legDate === todayKey)) {
        qtDoneToday = true;
      }
    } catch (_) {}

    if (dateSet.has(todayKey)) qtDoneToday = true;

    // Calculate current streak ending today or yesterday
    if (dateSet.size > 0) {
      const cursor = new Date();
      if (!dateSet.has(todayKey)) {
        cursor.setDate(cursor.getDate() - 1);
      }
      for (let i = 0; i < 365; i++) {
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
        if (!dateSet.has(key)) break;
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    return { notesCount, favCount, streak, qtDone: dateSet.size, qtDoneToday, completedDates: dateSet };
  }

  function pickQtEntry(data, todayKey) {
    if (!data || !data.entries || typeof data.entries !== 'object') return null;
    if (data.entries[todayKey]) return data.entries[todayKey];
    const keys = Object.keys(data.entries).sort();
    if (!keys.length) return null;
    return data.entries[keys[keys.length - 1]];
  }

  async function fetchFreshQtJson(fileName) {
    const prodOrigin = (typeof PROD_DATA_ORIGIN !== 'undefined' && PROD_DATA_ORIGIN)
      ? PROD_DATA_ORIGIN
      : 'https://biblestudyfor.me';
    const todayKey = getTodayKey();
    const isNativeHost = !!window.BSFA_IS_NATIVE_DATA_HOST;
    const bases = isNativeHost ? [prodOrigin, '.'] : ['.', prodOrigin];
    let best = null;
    let bestLatest = '';
    for (const base of bases) {
      try {
        const data = typeof window.bsfaFetchJsonWithOfflineCache === 'function'
          ? await window.bsfaFetchJsonWithOfflineCache(`${base}/data/${fileName}`, { cache: 'no-cache' })
          : await fetch(`${base}/data/${fileName}`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null);
        if (!data) continue;
        if (!data || !data.entries) continue;
        const keys = Object.keys(data.entries).sort();
        const latest = keys[keys.length - 1] || '';
        if (!best || latest > bestLatest || (latest === bestLatest && keys.length > Object.keys(best.entries).length)) {
          best = data;
          bestLatest = latest;
        }
        if (data.entries[todayKey] && keys.length >= 5) return data;
      } catch (_) {}
    }
    return best;
  }

  async function ensureQtData() {
    if (qtLoading || (qtDataCache.living_life && qtDataCache.maeil)) return;
    qtLoading = true;
    try {
      const [llRes, mRes] = await Promise.allSettled([
        fetchFreshQtJson('living_life.json'),
        fetchFreshQtJson('maeil_bible.json')
      ]);
      if (llRes.status === 'fulfilled' && llRes.value) qtDataCache.living_life = llRes.value;
      if (mRes.status === 'fulfilled' && mRes.value) qtDataCache.maeil = mRes.value;
    } catch (_) {}
    qtLoading = false;
    renderAll();
  }

  function syncReaderTopbarTitle() {
    const titleEl = document.getElementById('bsfa-rt-title-text');
    if (!titleEl) return;
    const readerTitle = document.getElementById('reader-title');
    const stickyTitle = document.getElementById('sticky-passage-title');
    const txt = (stickyTitle && stickyTitle.textContent && stickyTitle.textContent.trim())
      || (readerTitle && readerTitle.textContent && readerTitle.textContent.trim())
      || '';
    titleEl.textContent = txt;
    syncTocButtonState();
  }

  function syncReaderState() {
    const reader = document.getElementById('view-reader');
    const inReader = Boolean(reader && !reader.classList.contains('hidden'));
    document.body.classList.toggle('bsfa-in-reader', inReader);
    const rt = document.getElementById('bsfa-reader-topbar');
    if (inReader) {
      if (rt) rt.classList.remove('is-hidden');
      lastReaderScrollY = window.scrollY || 0;
      syncReaderTopbarTitle();
    } else if (rt) {
      rt.classList.remove('is-hidden');
    }
  }

  const _tabScrollY = { today: 0, study: 0, journal: 0, more: 0 };

  function setTab(tab, opts) {
    const fromPopState = Boolean(opts && opts.fromPopState);
    const silentHistory = Boolean(opts && opts.silentHistory);
    const prevTab = activeTab;
    const next = VALID_TABS.includes(tab) ? tab : 'today';
    if (prevTab && prevTab !== next && !document.body.classList.contains('bsfa-in-reader')) {
      _tabScrollY[prevTab] = window.scrollY || window.pageYOffset || 0;
    }
    activeTab = next;
    document.body.setAttribute('data-v1-tab', next);

    // If switching tabs while inside Reader, return to library/shell synchronously
    // (never trigger async history.back() via #btn-back-library, which can pop back into Reader)
    const reader = document.getElementById('view-reader');
    const wasInReader = Boolean(reader && !reader.classList.contains('hidden'));
    if (wasInReader) {
      if (typeof window.bsfaExitReaderToHome === 'function') {
        window.bsfaExitReaderToHome();
      }
      reader.classList.add('hidden');
      const lib = document.getElementById('view-library');
      if (lib) lib.classList.remove('hidden');
      syncReaderState();
      if (!fromPopState && !silentHistory && next !== 'today') {
        try {
          history.replaceState({ bsfaV1Tab: next }, '');
        } catch (_) {}
      }
    }

    // Mobile Back-button history guard: keep exactly 1 entry above 'today'
    if (!fromPopState && !silentHistory && !wasInReader) {
      try {
        if (prevTab === 'today' && next !== 'today') {
          history.pushState({ bsfaV1Tab: next }, '');
        } else if (prevTab !== 'today' && next !== 'today' && prevTab !== next) {
          history.replaceState({ bsfaV1Tab: next }, '');
        } else if (prevTab !== 'today' && next === 'today') {
          history.replaceState({ bsfaView: 'home', bsfaSentinel: true, bsfaV1Tab: 'today' }, '');
        }
      } catch (_) {}
    }

    document.querySelectorAll('[data-v1-nav]').forEach((btn) => {
      const isAct = btn.getAttribute('data-v1-nav') === next;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-current', isAct ? 'page' : 'false');
    });

    document.querySelectorAll('.bsfa-v1-screen').forEach((el) => {
      el.classList.remove('is-active', 'bsfa-tab-enter');
    });
    const nextScreenId = next === 'today' ? 'bsfa-v1-today'
      : next === 'study' ? 'bsfa-v1-study-bar'
      : next === 'journal' ? 'bsfa-v1-journal'
      : next === 'more' ? 'bsfa-v1-more' : '';
    const nextScreenEl = nextScreenId ? document.getElementById(nextScreenId) : null;
    if (nextScreenEl) {
      nextScreenEl.classList.add('is-active');
      if (prevTab !== next) {
        void nextScreenEl.offsetWidth;
        nextScreenEl.classList.add('bsfa-tab-enter');
      }
    }

    renderAll();
    if (prevTab !== next && !wasInReader) {
      const savedY = Number(_tabScrollY[next] || 0);
      requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'auto' }));
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function formatModeLabel(mode, lang) {
    const m = String(mode || '').toLowerCase();
    if (!m) return '';
    if (typeof UI_TEXT !== 'undefined' && UI_TEXT[lang] && UI_TEXT[lang].modes && UI_TEXT[lang].modes[m]) {
      return UI_TEXT[lang].modes[m];
    }
    const fallbackKm = { chapter: '장별', disect: '구절별', story: '스토리', kids: '어린이', youth: '청소년', theology: '신학', leader: '리더' };
    const fallbackEn = { chapter: 'Chapter', disect: 'Verse-by-Verse', story: 'Story', kids: 'Kids', youth: 'Youth', theology: 'Theology', leader: 'Leader' };
    return (lang === 'km' ? fallbackKm[m] : fallbackEn[m]) || '';
  }

  function formatFallbackStudyTitle(rawId, lang) {
    const cleaned = String(rawId || '')
      .replace(/\.html?$/i, '')
      .replace(/^(?:km|em)[-_]/i, '')
      .trim();
    if (!cleaned) return '';
    const parts = cleaned.split(/[-_]+/).filter(Boolean);
    const knownModes = new Set(['chapter', 'disect', 'story', 'kids', 'youth', 'theology', 'leader', 'study']);
    let mode = '';
    if (parts.length > 1 && knownModes.has(parts[0].toLowerCase())) {
      mode = parts.shift().toLowerCase();
    }
    const title = parts
      .map((p) => (/^\d+$/.test(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
      .join(' ');
    return { title: title || (lang === 'km' ? '최근 공과' : 'Recent Study'), modeLabel: formatModeLabel(mode, lang) };
  }

  function resolveLastReadDisplay(lastRead, lang) {
    if (!lastRead) return null;
    const rawId = lastRead.id || lastRead.studyId || '';
    const catalog = (typeof state !== 'undefined' && state && state.studiesByLang && Array.isArray(state.studiesByLang[lang]))
      ? state.studiesByLang[lang]
      : null;
    if (catalog && rawId) {
      const canon = String(rawId).replace(/^(?:km|em)[-_]/i, '').toLowerCase();
      const match = catalog.find((s) => s && (
        s.id === rawId ||
        String(s.id || '').replace(/^(?:km|em)[-_]/i, '').toLowerCase() === canon
      ));
      if (match && match.label) {
        const modeLabel = formatModeLabel(match.mode, lang);
        return {
          title: match.label,
          sub: modeLabel || match.subtitle || match.book || ''
        };
      }
    }
    if (lastRead.title && !/\.html?$/i.test(lastRead.title) && !/^(?:km|em)-/i.test(lastRead.title)) {
      return {
        title: lastRead.title,
        sub: lastRead.ref || lastRead.book || ''
      };
    }
    if (rawId) {
      const fb = formatFallbackStudyTitle(rawId, lang);
      return { title: fb.title, sub: fb.modeLabel || '' };
    }
    return null;
  }

  function renderTodayRhythmStrip(counts, lang) {
    const strip = document.getElementById('bsfa-today-rhythm-strip');
    if (!strip) return;
    const isKo = lang === 'km';
    const doneSet = (counts && counts.completedDates instanceof Set) ? counts.completedDates : new Set();
    const weekdays = isKo ? ['일', '월', '화', '수', '목', '금', '토'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const today = new Date();
    const days = [];
    let doneCount = 0;

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const isDone = doneSet.has(key);
      if (isDone) doneCount++;
      days.push({
        key,
        weekday: weekdays[d.getDay()],
        isDone,
        isToday: offset === 0,
        label: isKo
          ? `${d.getMonth() + 1}월 ${d.getDate()}일 ${isDone ? '묵상 완료' : '미완료'}`
          : `${d.getMonth() + 1}/${d.getDate()} ${isDone ? 'completed' : 'not yet completed'}`
      });
    }

    const summary = isKo ? `7일 · ${doneCount}/7` : `7d · ${doneCount}/7`;
    const ariaSummary = isKo ? `최근 7일 중 ${doneCount}일 묵상` : `${doneCount} of 7 days meditated`;

    strip.setAttribute('aria-label', isKo ? `최근 7일 Q.T. 리듬: ${ariaSummary}` : `7-day Q.T. rhythm: ${ariaSummary}`);
    strip.innerHTML = `<div class="bsfa-rhythm-days">${days.map((day) => `<span class="bsfa-rhythm-day${day.isDone ? ' is-done' : ''}${day.isToday ? ' is-today' : ''}" data-rhythm-date="${day.key}"${day.isToday ? ' aria-current="date"' : ''} title="${day.weekday} · ${day.label}" aria-label="${day.label}"><span class="bsfa-rhythm-dot" aria-hidden="true"></span></span>`).join('')}</div><span class="bsfa-rhythm-summary">${summary}</span>`;

    if (!strip.dataset.bsfaBound) {
      strip.dataset.bsfaBound = '1';
      strip.addEventListener('click', () => {
        launchTodayQt();
      });
    }
  }

  function renderAll() {
    const lang = getLang();
    const themePref = getThemePref();
    const resolvedTheme = getTheme();
    const plan = getActivePlan();
    const t = I18N[lang];
    const counts = computeCounts();

    // Topbar & rail labels
    setText('bsfa-v1-topbar-title', t.titles[activeTab] || t.titles.today);
    setText('bsfa-v1-lang-btn', t.langToggleBtn);
    setText('bsfa-v1-rail-brand-sub', t.brandSub);
    setText('bsfa-v1-rail-search-lbl', t.search);
    setText('bsfa-v1-rail-lang-btn', lang === 'km' ? '한 / EN' : 'EN / 한');
    syncTopbarThemeBtn(resolvedTheme, lang);
    syncMetaThemeColor(resolvedTheme);

    VALID_TABS.forEach((key) => {
      setText(`bsfa-v1-nav-lbl-${key}`, t.nav[key]);
    });

    // Today screen
    setText('bsfa-today-eyebrow', formatDateEyebrow(lang));
    setText('bsfa-today-greeting', getGreeting(lang));
    syncTodayPwaBar();
    renderTodayRhythmStrip(counts, lang);
    setText('bsfa-qt-pill-living', t.qtLiving);
    setText('bsfa-qt-pill-maeil', t.qtMaeil);
    document.getElementById('bsfa-qt-pill-living')?.classList.toggle('is-active', plan === 'living_life');
    document.getElementById('bsfa-qt-pill-maeil')?.classList.toggle('is-active', plan === 'maeil');
    setText('bsfa-qt-kicker', t.qtKicker);

    const badge = document.getElementById('bsfa-qt-badge');
    if (badge) {
      const ico = (name, fb) => (window.BSFAIcons && typeof window.BSFAIcons.svg === 'function')
        ? (window.BSFAIcons.svg(name) || fb)
        : fb;
      if (counts.qtDoneToday) {
        badge.innerHTML = counts.streak > 1
          ? `${ico('check', '✓')} ${t.qtDoneBadge} · <span class="bsfa-num">${counts.streak}</span>${t.streakSuffix}`
          : `${ico('check', '✓')} ${t.qtDoneBadge}`;
        badge.classList.remove('hidden');
      } else if (counts.streak > 0) {
        badge.innerHTML = `${ico('flame', '🔥')} <span class="bsfa-num">${counts.streak}</span>${t.streakSuffix}`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }

    const entry = pickQtEntry(qtDataCache[plan], getTodayKey());
    if (entry) {
      const ref = lang === 'km' ? (entry.refKo || entry.refEn) : (entry.refEn || entry.refKo);
      const sub = lang === 'km' ? (entry.titleKo || '') : (entry.titleEn || entry.titleKo || '');
      setText('bsfa-qt-title', ref || t.qtFallbackTitle);
      setText('bsfa-qt-theme', sub || t.qtFallbackSub);
    } else {
      setText('bsfa-qt-title', t.qtFallbackTitle);
      setText('bsfa-qt-theme', t.qtFallbackSub);
    }
    setText('bsfa-qt-start-btn', counts.qtDoneToday ? t.qtDoneCta : t.qtStartCta);

    // Card 2: Continue Reading
    let lastRead = null;
    let lastBible = null;
    try { lastRead = JSON.parse(localStorage.getItem('bsfa_lastRead') || 'null'); } catch (_) {}
    try { lastBible = JSON.parse(localStorage.getItem('bsfa_lastBible') || 'null'); } catch (_) {}

    setText('bsfa-continue-label', t.continueLabel);
    const bibleChip = document.getElementById('bsfa-continue-bible-btn');
    const resolvedLast = resolveLastReadDisplay(lastRead, lang);
    if (resolvedLast && resolvedLast.title) {
      setText('bsfa-continue-title', resolvedLast.title);
      setText('bsfa-continue-sub', resolvedLast.sub || '');
      setText('bsfa-continue-study-btn', t.continueStudyCta);
    } else {
      setText('bsfa-continue-title', t.continueWelcomeTitle);
      setText('bsfa-continue-sub', t.continueWelcomeSub);
      setText('bsfa-continue-study-btn', t.continueStartCta);
    }
    if (bibleChip) {
      if (lastBible && lastBible.bookOrder && lastBible.chapter) {
        const bibleBookMeta = (typeof BIBLE_BOOKS !== 'undefined' && Array.isArray(BIBLE_BOOKS))
          ? BIBLE_BOOKS.find(b => Number(b.order) === Number(lastBible.bookOrder))
          : null;
        const bName = lang === 'km'
          ? (bibleBookMeta?.ko || lastBible.bookKo || lastBible.bookName || `#${lastBible.bookOrder}`)
          : (bibleBookMeta?.en || lastBible.bookEn || lastBible.bookName || `#${lastBible.bookOrder}`);
        const chapSuffix = lang === 'km' ? `${lastBible.chapter}장` : `${lastBible.chapter}`;
        bibleChip.textContent = `${t.continueBiblePrefix}${bName} ${chapSuffix}`;
        bibleChip.classList.remove('hidden');
      } else {
        bibleChip.classList.add('hidden');
      }
    }

    // Card 3: Family Worship
    setText('bsfa-worship-steps', t.worshipSteps);
    setText('bsfa-worship-title', t.worshipTitle);
    setText('bsfa-worship-sub', t.worshipSub);
    setText('bsfa-worship-start-btn', t.worshipCta);
    setText('bsfa-browse-all-label', t.browseAllBooks);

    // Study bar
    setText('bsfa-study-tab-lib', t.studyLibTab);
    setText('bsfa-study-tab-bible', t.studyBibleTab);

    // Journal quick-action pills (clean badge counts, highlight non-zero)
    const isKoJ = lang === 'km';
    const setBadge = (id, text, hasVal) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.classList.toggle('is-active', !!hasVal);
    };
    setBadge('bsfa-journal-prog-stat', isKoJ ? `${counts.streak}일` : `${counts.streak}d`, counts.streak > 0);
    setText('bsfa-journal-prog-title', isKoJ ? 'Q.T. 기록' : 'Q.T. Calendar');
    setText('bsfa-more-lbl-bible-progress', isKoJ ? '성경 진도' : 'Bible Progress');
    setText('bsfa-more-bible-progress-stat', isKoJ ? '66권' : '66 Books');
    renderJournalFeed();

    // More tab
    setText('bsfa-more-lbl-display', t.moreGroupDisplay);
    setText('bsfa-more-lbl-theme', t.moreTheme);
    setText('bsfa-more-theme-auto', t.themeAuto);
    setText('bsfa-more-theme-light', t.themeLight);
    setText('bsfa-more-theme-sepia', t.themeSepia);
    setText('bsfa-more-theme-dark', t.themeDark);
    document.querySelectorAll('[data-v1-theme]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v1-theme') === themePref);
    });
    setText('bsfa-more-lbl-lang', t.moreLang);
    document.querySelectorAll('[data-v1-lang]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v1-lang') === lang);
    });
    setText('bsfa-more-lbl-senior', t.moreSenior);
    const isHigh = document.documentElement.getAttribute('data-contrast') === 'high';
    setText('bsfa-more-senior-state', isHigh ? t.on : t.off);

    setText('bsfa-more-lbl-sync', t.moreGroupSync);
    setText('bsfa-more-lbl-cloud', t.moreCloud);
    setText('bsfa-more-lbl-export-md', t.moreExportMd);
    const syncBadge = document.getElementById('left-nav-sync-badge');
    const isSynced = Boolean(syncBadge && !syncBadge.classList.contains('hidden'));
    const dot = document.getElementById('bsfa-more-sync-dot');
    if (dot) dot.classList.toggle('is-synced', isSynced);
    setText('bsfa-more-sync-state', isSynced ? t.syncOn : t.syncLocal);
    setText('bsfa-more-lbl-noti', t.moreNoti);

    setText('bsfa-more-lbl-app', t.moreGroupApp);
    setText('bsfa-more-lbl-tips', t.moreTips);
    setText('bsfa-more-lbl-updates', t.moreUpdates);
    setText('bsfa-more-lbl-about', t.moreAbout);
    setText('bsfa-more-lbl-feedback', t.moreFeedback);
    setText('bsfa-more-lbl-install', t.moreInstall);
    setText('bsfa-more-privacy-title', t.morePrivacyTitle);
    setText('bsfa-more-privacy-body', t.morePrivacyBody);
    try {
      const kbdEl = document.getElementById('bsfa-v1-rail-kbd');
      if (kbdEl) {
        const isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
        kbdEl.textContent = isApple ? '⌘K' : 'Ctrl K';
      }
    } catch (_) {}

    // v0.1.5 Q.T. History, Reader Topbar & TOC Sheet
    setText('bsfa-qt-history-btn-lbl', t.qtHistoryBtn);
    setText('bsfa-qt-share-btn-lbl', lang === 'km' ? '말씀 공유' : 'Share Q.T.');
    setText('bsfa-qt-hist-title', lang === 'km' ? `${t.qtHistoryTitle} · 최근 60일` : `${t.qtHistoryTitle} · Past 60d`);
    setText('bsfa-qt-hist-tab-living', t.qtLiving);
    setText('bsfa-qt-hist-tab-maeil', t.qtMaeil);
    setText('bsfa-rt-back-label', t.readerBack);
    setText('bsfa-reader-footer-home-lbl', lang === 'km' ? '오늘 홈으로 돌아가기' : 'Back to Today Home');
    const rtHome = document.getElementById('bsfa-rt-home-btn');
    if (rtHome) rtHome.setAttribute('aria-label', lang === 'km' ? '오늘 홈' : 'Today Home');
    setText('bsfa-toc-title', t.tocTitle);
    syncReaderTopbarTitle();
  }

  function applyTheme(nextPref) {
    const pref = (nextPref === 'auto' || nextPref === 'system' || nextPref === 'light' || nextPref === 'sepia' || nextPref === 'dark')
      ? (nextPref === 'system' ? 'auto' : nextPref)
      : 'auto';
    memoryThemePref = pref;
    const resolved = resolveThemeFromPref(pref);
    if (typeof state !== 'undefined' && state) state.theme = resolved;
    try { localStorage.setItem('bsfa_theme', pref); } catch (_) {}
    document.documentElement.dataset.theme = resolved;
    syncMetaThemeColor(resolved);
    if (typeof applyThemeAndFont === 'function') {
      applyThemeAndFont();
      document.documentElement.dataset.theme = resolved;
      syncMetaThemeColor(resolved);
    }
    renderAll();
  }

  function toggleThemeQuick() {
    const current = getTheme();
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function toggleLang() {
    const next = getLang() === 'km' ? 'em' : 'km';
    setLang(next);
  }

  function setLang(target) {
    if (target !== 'km' && target !== 'em') return;
    document.documentElement.dataset.lang = (target === 'em' ? 'em' : 'km');
    if (typeof switchLanguageInstant === 'function') {
      switchLanguageInstant(target);
      document.documentElement.dataset.lang = (target === 'em' ? 'em' : 'km');
    } else {
      try { localStorage.setItem('bsfa_lang', target); } catch (_) {}
      document.documentElement.setAttribute('data-lang', target);
      if (typeof state !== 'undefined' && state) state.lang = target;
      renderAll();
    }
  }

  function switchQtPlan(plan) {
    if (plan !== 'living_life' && plan !== 'maeil') return;
    try { localStorage.setItem('bsfa_qt_plan', plan); } catch (_) {}
    if (typeof state !== 'undefined' && state) state.activeQtPlan = plan;
    renderAll();
  }

  async function launchTodayQt() {
    const plan = getActivePlan();
    const lang = getLang();
    if (typeof resolveQtSession === 'function' && typeof loadLanguageCatalog === 'function' && typeof openStudy === 'function') {
      try {
        const studies = await loadLanguageCatalog(lang);
        const session = await resolveQtSession(plan, studies, getTodayKey());
        if (session && session.parts && session.parts.length) {
          await openStudy(session.parts[0], session.parts, { qtSession: session });
          return;
        }
      } catch (_) {}
    }
    document.getElementById('left-nav-qt')?.click();
  }

  async function launchContinueStudy() {
    const lang = getLang();
    let lastRead = null;
    try { lastRead = JSON.parse(localStorage.getItem('bsfa_lastRead') || 'null'); } catch (_) {}
    if (typeof loadLanguageCatalog === 'function' && typeof openStudy === 'function') {
      try {
        const studies = await loadLanguageCatalog(lang);
        let match = null;
        if (lastRead && lastRead.id) {
          const canon = String(lastRead.id).replace(/^(?:km|em)[-_]/i, '').toLowerCase();
          match = studies.find((s) => s.id === lastRead.id || String(s.id || '').replace(/^(?:km|em)[-_]/i, '').toLowerCase() === canon);
        }
        if (!match) {
          match = studies.find((s) => Number(s.bookOrder) === 1) || studies[0];
        }
        if (match) {
          await openStudy(match, studies.filter((s) => s.mode === match.mode));
          return;
        }
      } catch (_) {}
    }
    setTab('study');
  }

  function launchLastBible() {
    let lastBible = null;
    try { lastBible = JSON.parse(localStorage.getItem('bsfa_lastBible') || 'null'); } catch (_) {}
    if (typeof openBibleDrawer === 'function') {
      if (lastBible && lastBible.bookOrder && lastBible.chapter) {
        openBibleDrawer(Number(lastBible.bookOrder), Number(lastBible.chapter));
      } else {
        openBibleDrawer();
      }
      return;
    }
    document.getElementById('dock-bible')?.click();
  }

  async function openFamilyWorshipFromHome() {
    const lang = getLang();
    if (typeof loadLanguageCatalog === 'function' && typeof openStudy === 'function') {
      try {
        const studies = await loadLanguageCatalog(lang);
        if (Array.isArray(studies) && studies.length > 0) {
          const disectStudies = studies.filter((s) => s && String(s.mode || '').toLowerCase() === 'disect');
          const pool = disectStudies.length > 0 ? disectStudies : studies;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          if (picked) {
            await openStudy(picked, studies.filter((s) => s.mode === picked.mode));
            setTimeout(() => {
              document.getElementById('btn-worship-mode')?.click();
            }, 180);
            return;
          }
        }
      } catch (_) {}
    }
    if (typeof state !== 'undefined' && state && state.currentStudy) {
      document.getElementById('btn-worship-mode')?.click();
      return;
    }
    await launchContinueStudy();
    setTimeout(() => {
      document.getElementById('btn-worship-mode')?.click();
    }, 180);
  }

  // -------------------------------------------------------------------------
  // v0.1.5 Q.T. History Drawer (living_life.json / maeil_bible.json)
  // -------------------------------------------------------------------------
  function formatQtHistoryDate(dateStr, lang) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return String(dateStr || '');
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const day = Number(m[3]);
    const dt = new Date(y, mo - 1, day);
    if (lang === 'km') {
      const wd = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()] || '';
      return `${mo}월 ${day}일 (${wd})`;
    }
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[mo - 1] || mo} ${day}`;
  }

  function hasNonEmptyNoteForKey(notesObj, key) {
    if (!notesObj || typeof notesObj !== 'object') return false;
    const v = notesObj[key];
    if (!v) return false;
    if (typeof v === 'string') return v.trim().length > 0;
    return String(v.text || v.body || v.content || '').trim().length > 0;
  }

  function getQtCompletionAndNotes(plan) {
    const doneSet = new Set();
    let notesObj = {};
    try {
      notesObj = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}') || {};
    } catch (_) {}
    try {
      const prog = JSON.parse(localStorage.getItem('bsfa_progress_v1') || 'null');
      if (prog && prog.qtDates && Array.isArray(prog.qtDates[plan])) {
        prog.qtDates[plan].forEach((d) => doneSet.add(d));
      }
    } catch (_) {}
    try {
      const legPlan = localStorage.getItem(`bsfa_qt_done_${plan}`);
      if (legPlan && /^\d{4}-\d{2}-\d{2}$/.test(legPlan)) doneSet.add(legPlan);
      if (plan === 'living_life') {
        const legDate = localStorage.getItem('bsfa_qt_done_date');
        if (legDate && /^\d{4}-\d{2}-\d{2}$/.test(legDate)) doneSet.add(legDate);
      }
    } catch (_) {}
    return { doneSet, notesObj };
  }

  async function launchQtDate(plan, dateStr) {
    const lang = getLang();
    if (typeof resolveQtSession === 'function' && typeof loadLanguageCatalog === 'function' && typeof openStudy === 'function') {
      try {
        const studies = await loadLanguageCatalog(lang);
        const session = await resolveQtSession(plan, studies, dateStr);
        if (session && session.parts && session.parts.length) {
          await openStudy(session.parts[0], session.parts, { qtSession: session });
          return;
        }
      } catch (_) {}
    }
    await launchTodayQt();
  }

  function renderQtHistory() {
    const listEl = document.getElementById('bsfa-qt-hist-list');
    if (!listEl) return;
    const lang = getLang();
    const t = I18N[lang];
    document.getElementById('bsfa-qt-hist-tab-living')?.classList.toggle('is-active', qtHistoryPlan === 'living_life');
    document.getElementById('bsfa-qt-hist-tab-maeil')?.classList.toggle('is-active', qtHistoryPlan === 'maeil');
    setText('bsfa-qt-hist-title', t.qtHistoryTitle);
    setText('bsfa-qt-hist-tab-living', t.qtLiving);
    setText('bsfa-qt-hist-tab-maeil', t.qtMaeil);

    const data = qtDataCache[qtHistoryPlan];
    const entriesObj = (data && data.entries && typeof data.entries === 'object') ? data.entries : {};
    const dates = Object.keys(entriesObj).sort((a, b) => b.localeCompare(a));

    listEl.innerHTML = '';
    if (!dates.length) {
      const empty = document.createElement('div');
      empty.className = 'bsfa-sheet-empty';
      empty.textContent = t.qtHistoryEmpty;
      listEl.appendChild(empty);
      return;
    }

    const { doneSet, notesObj } = getQtCompletionAndNotes(qtHistoryPlan);
    dates.forEach((dateKey) => {
      const entry = entriesObj[dateKey];
      if (!entry) return;
      const d = entry.date || dateKey;
      const noteKey = `qt_${qtHistoryPlan}_${d}`;
      const hasNote = hasNonEmptyNoteForKey(notesObj, noteKey);
      const isDone = doneSet.has(d);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bsfa-qt-hist-row';
      btn.setAttribute('role', 'listitem');

      const main = document.createElement('div');
      main.className = 'bsfa-qt-hist-main';

      const dateEl = document.createElement('p');
      dateEl.className = 'bsfa-qt-hist-date';
      dateEl.textContent = formatQtHistoryDate(d, lang);
      main.appendChild(dateEl);

      const refEl = document.createElement('p');
      refEl.className = 'bsfa-qt-hist-ref';
      refEl.textContent = (lang === 'km' ? (entry.refKo || entry.refEn) : (entry.refEn || entry.refKo)) || d;
      main.appendChild(refEl);

      const titleTxt = lang === 'km' ? (entry.titleKo || '') : (entry.titleEn || entry.titleKo || '');
      if (titleTxt) {
        const subEl = document.createElement('p');
        subEl.className = 'bsfa-qt-hist-title';
        subEl.textContent = titleTxt;
        main.appendChild(subEl);
      }

      btn.appendChild(main);

      if (isDone || hasNote) {
        const meta = document.createElement('div');
        meta.className = 'bsfa-qt-hist-meta';
        if (hasNote) {
          const dot = document.createElement('span');
          dot.className = 'bsfa-qt-hist-note-dot';
          dot.textContent = t.qtHistoryHasNote;
          meta.appendChild(dot);
        }
        if (isDone) {
          const done = document.createElement('span');
          done.className = 'bsfa-qt-hist-done';
          done.textContent = t.qtHistoryDone;
          meta.appendChild(done);
        }
        btn.appendChild(meta);
      }

      btn.addEventListener('click', () => {
        closeQtHistory({ fromPopState: true, skipHistoryBack: true });
        launchQtDate(qtHistoryPlan, d);
      });

      listEl.appendChild(btn);
    });
  }

  async function openQtHistory() {
    const modal = document.getElementById('bsfa-qt-history-modal');
    if (!modal) return;
    qtHistoryPlan = getActivePlan();
    modal.classList.remove('hidden');
    if (!qtHistoryPushed) {
      qtHistoryPushed = true;
      try { history.pushState({ bsfaSheet: 'qt-history' }, ''); } catch (_) {}
    }
    if (!qtDataCache.living_life || !qtDataCache.maeil) {
      await ensureQtData();
    }
    renderQtHistory();
  }

  function closeQtHistory(opts) {
    const modal = document.getElementById('bsfa-qt-history-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    const shouldBack = qtHistoryPushed && !(opts && opts.fromPopState) && !(opts && opts.skipHistoryBack);
    qtHistoryPushed = false;
    if (shouldBack) {
      if (typeof window.bsfaSafeHistoryBack === 'function') window.bsfaSafeHistoryBack();
      else { try { history.back(); } catch (_) {} }
    }
  }

  // -------------------------------------------------------------------------
  // v0.1.5 Reader Section Quick-Jump TOC Sheet
  // -------------------------------------------------------------------------
  function collectTocItems() {
    const lang = getLang();
    const isKo = lang === 'km';
    const items = [];
    const seen = new Set();
    const bodyEl = document.getElementById('reader-body');

    const scrollToTarget = (el, isPrayer, isLeader) => {
      if (isPrayer && el.classList.contains('prayer-collapsed')) {
        document.getElementById('btn-opening-prayer-toggle')?.click();
      }
      if (isLeader) {
        const lBtn = document.getElementById('btn-leader-toggle');
        const lWrap = document.getElementById('leader-wrap');
        if (lBtn && lWrap && (lWrap.classList.contains('locked') || lWrap.classList.contains('hidden'))) {
          lBtn.click();
        }
      }
      const rt = document.getElementById('bsfa-reader-topbar');
      const offset = (rt && rt.offsetHeight ? rt.offsetHeight : 48) + 12;
      const y = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    };

    if (bodyEl) {
      const sections = bodyEl.querySelectorAll('.worship-card, .leader-section');
      sections.forEach((card, idx) => {
        const isLeader = card.classList.contains('leader-section');
        if (card.classList.contains('hidden') && !isLeader) return;
        const isPrayer = card.id === 'opening-prayer-card' || card.classList.contains('card-prayer');
        const headingEl = card.querySelector('.prayer-toggle-title, h2, h3, .leader-bar-title, .card-title');
        const rawText = headingEl && headingEl.textContent ? headingEl.textContent.trim() : '';
        let label = rawText;
        if (!label) {
          if (isPrayer) label = isKo ? '🙏 기도문' : '🙏 Opening Prayer';
          else if (isLeader) label = isKo ? '🔑 리더 해설' : '🔑 Leader Guide';
          else label = isKo ? `섹션 ${idx + 1}` : `Section ${idx + 1}`;
        }
        const key = `${label}::${idx}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({
          label,
          action: () => scrollToTarget(card, isPrayer, isLeader)
        });
      });

      if (!items.length) {
        bodyEl.querySelectorAll('h2, h3').forEach((heading, idx) => {
          if (heading.closest('.hidden')) return;
          const label = (heading.textContent || '').trim();
          if (!label) return;
          const key = `${label}::${idx}`;
          if (seen.has(key)) return;
          seen.add(key);
          items.push({
            label,
            action: () => scrollToTarget(heading, false, false)
          });
        });
      }
    }

    if (!items.length) {
      const prevBtn = document.getElementById('dock-prev');
      const nextBtn = document.getElementById('dock-next');
      if (prevBtn && !prevBtn.disabled && !prevBtn.classList.contains('hidden')) {
        items.push({
          label: isKo ? '← 이전 본문' : '← Previous Passage',
          action: () => prevBtn.click()
        });
      }
      if (nextBtn && !nextBtn.disabled && !nextBtn.classList.contains('hidden')) {
        items.push({
          label: isKo ? '다음 본문 →' : 'Next Passage →',
          action: () => nextBtn.click()
        });
      }
    }

    return items;
  }

  function syncTocButtonState() {
    const titleBtn = document.getElementById('bsfa-rt-title-btn');
    if (!titleBtn) return;
    const hasItems = collectTocItems().length > 0;
    titleBtn.disabled = !hasItems;
    titleBtn.setAttribute('aria-disabled', hasItems ? 'false' : 'true');
    const caret = titleBtn.querySelector('.bsfa-rt-caret');
    if (caret) caret.classList.toggle('hidden', !hasItems);
  }

  function renderTocSheet() {
    const listEl = document.getElementById('bsfa-toc-list');
    if (!listEl) return [];
    const lang = getLang();
    const t = I18N[lang];
    setText('bsfa-toc-title', t.tocTitle);
    listEl.innerHTML = '';

    const items = collectTocItems();
    if (!items.length) return items;

    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bsfa-toc-item';
      btn.setAttribute('role', 'listitem');
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        closeTocSheet({ skipHistoryBack: true });
        setTimeout(() => item.action(), 40);
      });
      listEl.appendChild(btn);
    });
    return items;
  }

  function openTocSheet() {
    const modal = document.getElementById('bsfa-toc-sheet');
    if (!modal) return;
    const items = renderTocSheet();
    syncTocButtonState();
    if (!items.length) return;
    modal.classList.remove('hidden');
    if (!tocSheetPushed) {
      tocSheetPushed = true;
      try { history.pushState({ bsfaSheet: 'toc' }, ''); } catch (_) {}
    }
  }

  function closeTocSheet(opts) {
    const modal = document.getElementById('bsfa-toc-sheet');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    const shouldBack = tocSheetPushed && !(opts && opts.fromPopState) && !(opts && opts.skipHistoryBack);
    tocSheetPushed = false;
    if (shouldBack) {
      if (typeof window.bsfaSafeHistoryBack === 'function') window.bsfaSafeHistoryBack();
      else { try { history.back(); } catch (_) {} }
    }
  }

  function isAnyBlockingOverlayOpen() {
    const selectors = [
      '.v31-modal-backdrop:not(.hidden)',
      '.bible-drawer-backdrop:not(.hidden)',
      '.left-drawer-backdrop:not(.hidden)',
      '.qt-float-backdrop:not(.hidden)',
      '.bsfa-worship-backdrop:not(.hidden)',
      '.tips-tour-backdrop:not(.hidden)',
      '.bsfa-sheet-backdrop:not(.hidden)',
      '.modal-backdrop:not(.hidden)',
      '.drawer-backdrop:not(.hidden)'
    ];
    return Boolean(document.querySelector(selectors.join(',')));
  }

  function bind() {
    // 4-Tab Nav
    document.querySelectorAll('[data-v1-nav]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-v1-nav')));
    });

    // v0.2.6: Shared SW update check + clean reload helper (used by Refresh button & Pull-to-Refresh)
    window.bsfaAppRefresh = async function bsfaAppRefresh() {
      const btn = document.getElementById('bsfa-v1-refresh-btn');
      if (btn) btn.classList.add('is-spinning');
      try {
        if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
          const regs = await Promise.race([
            navigator.serviceWorker.getRegistrations(),
            new Promise((resolve) => setTimeout(() => resolve([]), 900))
          ]);
          if (Array.isArray(regs) && regs.length) {
            await Promise.race([
              Promise.allSettled(regs.map((r) => r.update().catch(() => null))),
              new Promise((resolve) => setTimeout(resolve, 1100))
            ]);
          }
        }
      } catch (_) {}
      window.location.reload();
    };

    // Topbar & Rail actions
    document.getElementById('bsfa-v1-refresh-btn')?.addEventListener('click', () => {
      window.bsfaAppRefresh();
    });
    document.getElementById('bsfa-v1-feedback-btn')?.addEventListener('click', () => {
      document.getElementById('dock-report')?.click();
    });
    document.getElementById('bsfa-v1-search-btn')?.addEventListener('click', () => {
      document.getElementById('btn-global-search')?.click();
    });
    document.getElementById('bsfa-v1-rail-search-btn')?.addEventListener('click', () => {
      document.getElementById('btn-global-search')?.click();
    });
    document.getElementById('bsfa-v1-theme-btn')?.addEventListener('click', toggleThemeQuick);
    document.getElementById('bsfa-v1-lang-btn')?.addEventListener('click', toggleLang);
    document.getElementById('bsfa-v1-rail-lang-btn')?.addEventListener('click', toggleLang);

    // Slim Reader Topbar proxies (v0.1.5)
    const goReaderHome = () => {
      closeTocSheet();
      const reader = document.getElementById('view-reader');
      if (reader && !reader.classList.contains('hidden')) {
        if (typeof window.bsfaExitReaderToHome === 'function') {
          window.bsfaExitReaderToHome();
        }
      }
      setTab('today');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    document.getElementById('bsfa-rt-home-btn')?.addEventListener('click', goReaderHome);
    document.getElementById('bsfa-reader-footer-home-btn')?.addEventListener('click', goReaderHome);
    document.getElementById('bsfa-rt-back-btn')?.addEventListener('click', () => {
      document.getElementById('btn-back-library')?.click();
    });
    document.getElementById('bsfa-rt-title-btn')?.addEventListener('click', openTocSheet);
    document.getElementById('bsfa-rt-aa-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const aaPop = document.getElementById('aa-popover');
      const morePop = document.getElementById('more-popover');
      if (morePop) morePop.classList.remove('open');
      if (aaPop) {
        aaPop.classList.add('from-topbar');
        aaPop.classList.toggle('open');
      }
    });
    document.getElementById('bsfa-rt-more-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const aaPop = document.getElementById('aa-popover');
      const morePop = document.getElementById('more-popover');
      if (aaPop) aaPop.classList.remove('open');
      if (typeof window.bsfaSyncMoreMenu === 'function') window.bsfaSyncMoreMenu();
      if (morePop) {
        morePop.classList.add('from-topbar');
        morePop.classList.toggle('open');
      }
    });

    // Reader Topbar auto-hide on downward scroll > 32px, reveal on upward or near top/bottom
    window.addEventListener('scroll', () => {
      if (!document.body.classList.contains('bsfa-in-reader')) return;
      const rt = document.getElementById('bsfa-reader-topbar');
      if (!rt) return;
      const curY = Math.max(0, window.scrollY || 0);
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (curY < 48 || curY >= maxY - 32) {
        rt.classList.remove('is-hidden');
        lastReaderScrollY = curY;
        return;
      }
      const delta = curY - lastReaderScrollY;
      if (delta > 32) {
        rt.classList.add('is-hidden');
        lastReaderScrollY = curY;
      } else if (delta < -10) {
        rt.classList.remove('is-hidden');
        lastReaderScrollY = curY;
      }
    }, { passive: true });

    // Q.T. History modal bindings
    document.getElementById('bsfa-qt-history-btn')?.addEventListener('click', openQtHistory);
    document.getElementById('bsfa-qt-share-btn')?.addEventListener('click', async () => {
      const lang = getLang();
      const isKo = lang === 'km';
      const planLabel = activeQtPlan === 'maeil'
        ? (isKo ? '매일성경' : 'Daily Bible')
        : (isKo ? '생명의 삶' : 'Living Life');
      const titleEl = document.getElementById('bsfa-qt-title');
      const themeEl = document.getElementById('bsfa-qt-theme');
      const passage = (titleEl && titleEl.textContent || '').trim();
      const theme = (themeEl && themeEl.textContent || '').trim();
      const dateStr = getTodayKey();
      const shareUrl = `${window.location.origin}${window.location.pathname}`;
      const text = isKo
        ? `📖 [${planLabel} · ${dateStr}]\n${passage}${theme ? '\n' + theme : ''}\n\n오늘의 말씀을 함께 묵상해요:`
        : `📖 [${planLabel} · ${dateStr}]\n${passage}${theme ? '\n' + theme : ''}\n\nMeditate on today's Word together:`;
      if (navigator.share) {
        try {
          await navigator.share({ title: `Bible Study For Me — ${passage}`, text, url: shareUrl });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          console.warn('[BSFA:Share]', err);
        }
      }
      const payload = `${text}\n${shareUrl}`;
      const copied = typeof window.bsfaCopyTextSafely === 'function'
        ? await window.bsfaCopyTextSafely(payload)
        : false;
      if (typeof window.showToast === 'function') {
        window.showToast(copied
          ? (isKo ? '오늘의 말씀이 복사되었습니다. 카카오톡에 붙여넣어 보세요!' : 'Today\'s Q.T. copied — paste into any chat!')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      }
    });
    document.getElementById('bsfa-qt-hist-close')?.addEventListener('click', () => closeQtHistory());
    document.getElementById('bsfa-qt-history-modal')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'bsfa-qt-history-modal') closeQtHistory();
    });
    document.querySelectorAll('[data-qt-hist-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPlan = btn.getAttribute('data-qt-hist-plan');
        if (nextPlan === 'living_life' || nextPlan === 'maeil') {
          qtHistoryPlan = nextPlan;
          renderQtHistory();
        }
      });
    });

    // TOC Sheet bindings
    document.getElementById('bsfa-toc-close')?.addEventListener('click', () => closeTocSheet());
    document.getElementById('bsfa-toc-sheet')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'bsfa-toc-sheet') closeTocSheet();
    });

    // Hardware Back / Android edge-swipe handler (v0.1.5 — double-pop safe)
    window.addEventListener('popstate', () => {
      if (window._bsfaPopstateHandledAt && (Date.now() - window._bsfaPopstateHandledAt) < 120) {
        return;
      }
      if (window._bsfaIgnorePopstateCount > 0) {
        return;
      }
      const qtModal = document.getElementById('bsfa-qt-history-modal');
      if (qtModal && !qtModal.classList.contains('hidden')) {
        closeQtHistory({ fromPopState: true });
        return;
      }
      const agModal = document.getElementById('bsfa-app-guide-modal');
      if (agModal && !agModal.classList.contains('hidden')) {
        closeAppGuide({ fromPopState: true });
        return;
      }
      const tocModal = document.getElementById('bsfa-toc-sheet');
      if (tocModal && !tocModal.classList.contains('hidden')) {
        closeTocSheet({ fromPopState: true });
        return;
      }
      if (!document.body.classList.contains('bsfa-in-reader') && !isAnyBlockingOverlayOpen() && activeTab !== 'today') {
        setTab('today', { fromPopState: true });
      }
    });

    // Escape closes Q.T. History or TOC Sheet
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const qtModal = document.getElementById('bsfa-qt-history-modal');
      if (qtModal && !qtModal.classList.contains('hidden')) {
        closeQtHistory();
        return;
      }
      const agModal = document.getElementById('bsfa-app-guide-modal');
      if (agModal && !agModal.classList.contains('hidden')) {
        closeAppGuide();
        return;
      }
      const tocModal = document.getElementById('bsfa-toc-sheet');
      if (tocModal && !tocModal.classList.contains('hidden')) {
        closeTocSheet();
      }
    });

    // Live OS Dark Mode listener when preference is 'auto' / unset
    try {
      const mql = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
      if (mql) {
        const onSchemeChange = () => {
          if (getThemePref() === 'auto') {
            const resolved = mql.matches ? 'dark' : 'light';
            if (typeof state !== 'undefined' && state) state.theme = resolved;
            document.documentElement.dataset.theme = resolved;
            syncMetaThemeColor(resolved);
            renderAll();
          }
        };
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onSchemeChange);
        } else if (typeof mql.addListener === 'function') {
          mql.addListener(onSchemeChange);
        }
      }
    } catch (_) {}

    // Today Q.T. hero
    document.getElementById('bsfa-qt-pill-living')?.addEventListener('click', () => switchQtPlan('living_life'));
    document.getElementById('bsfa-qt-pill-maeil')?.addEventListener('click', () => switchQtPlan('maeil'));
    document.getElementById('bsfa-qt-start-btn')?.addEventListener('click', launchTodayQt);

    // Continue & Worship
    document.getElementById('bsfa-continue-study-btn')?.addEventListener('click', launchContinueStudy);
    document.getElementById('bsfa-continue-bible-btn')?.addEventListener('click', launchLastBible);
    document.getElementById('bsfa-worship-start-btn')?.addEventListener('click', openFamilyWorshipFromHome);
    document.getElementById('bsfa-browse-all-btn')?.addEventListener('click', () => setTab('study'));

    // Study 2-way toggle
    document.getElementById('bsfa-study-tab-lib')?.addEventListener('click', () => {
      document.getElementById('bsfa-study-tab-lib')?.classList.add('is-active');
      document.getElementById('bsfa-study-tab-bible')?.classList.remove('is-active');
    });
    document.getElementById('bsfa-study-tab-bible')?.addEventListener('click', () => {
      launchLastBible();
    });

    // Journal Q.T. Calendar card (calendar-only mode)
    document.getElementById('bsfa-journal-prog-card')?.addEventListener('click', () => {
      if (typeof window.bsfaOpenProgressModal === 'function') {
        window.bsfaOpenProgressModal('calendar', { singleMode: 'calendar' });
      } else {
        document.getElementById('left-nav-progress')?.click();
      }
    });
    document.getElementById('bsfa-jfeed-export-btn')?.addEventListener('click', () => {
      exportNotesAsMarkdown();
    });
    document.getElementById('bsfa-more-bible-progress-btn')?.addEventListener('click', () => {
      if (typeof window.bsfaOpenProgressModal === 'function') {
        window.bsfaOpenProgressModal('bible', { singleMode: 'bible' });
      } else {
        document.getElementById('left-nav-progress')?.click();
      }
    });

    // More tab controls
    document.querySelectorAll('[data-v1-theme]').forEach((btn) => {
      btn.addEventListener('click', () => applyTheme(btn.getAttribute('data-v1-theme')));
    });
    document.querySelectorAll('[data-v1-lang]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.getAttribute('data-v1-lang')));
    });
    document.getElementById('bsfa-more-senior-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-senior-preset')?.click();
      setTimeout(renderAll, 60);
    });
    document.getElementById('bsfa-more-cloud-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-cloud-sync')?.click();
    });
    document.getElementById('bsfa-more-export-md-btn')?.addEventListener('click', () => {
      exportNotesAsMarkdown();
    });
    document.getElementById('bsfa-more-noti-btn')?.addEventListener('click', () => {
      document.getElementById('btn-noti-toggle')?.click();
    });
    document.getElementById('bsfa-more-tips-btn')?.addEventListener('click', openAppGuide);
    document.getElementById('bsfa-ag-close')?.addEventListener('click', () => closeAppGuide());
    document.getElementById('bsfa-ag-done-btn')?.addEventListener('click', () => closeAppGuide());
    document.getElementById('bsfa-app-guide-modal')?.addEventListener('click', (e) => { if (e.target && e.target.id === 'bsfa-app-guide-modal') closeAppGuide(); });
    document.getElementById('bsfa-more-updates-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-updates')?.click();
    });
    document.getElementById('bsfa-more-about-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-about')?.click();
    });
    document.getElementById('bsfa-more-feedback-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-feedback')?.click();
    });
    document.getElementById('bsfa-more-install-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-install')?.click();
    });

    // Observe #view-reader visibility automatically
    const reader = document.getElementById('view-reader');
    if (reader && typeof MutationObserver !== 'undefined') {
      new MutationObserver(syncReaderState).observe(reader, { attributes: true, attributeFilter: ['class'] });
    }

    // Observe #reader-title & #sticky-passage-title so slim reader topbar always stays synced
    ['reader-title', 'sticky-passage-title'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && typeof MutationObserver !== 'undefined') {
        new MutationObserver(syncReaderTopbarTitle).observe(el, { childList: true, characterData: true, subtree: true });
      }
    });

    // Observe #library-content so Continue Reading resolves exact manifest titles immediately after load
    const libContent = document.getElementById('library-content');
    if (libContent && typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => {
        const lang = getLang();
        const catLen = (typeof state !== 'undefined' && state && state.studiesByLang && Array.isArray(state.studiesByLang[lang]))
          ? state.studiesByLang[lang].length
          : 0;
        const key = `${lang}:${catLen}`;
        if (catLen > 0 && key !== lastCatalogRefreshKey) {
          lastCatalogRefreshKey = key;
          renderAll();
        }
      }).observe(libContent, { childList: true });
    }

    // Observe language / theme / contrast changes on <html>
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => renderAll()).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-lang', 'data-theme', 'data-contrast']
      });
    }

    document.getElementById('bsfa-jfeed-new-btn')?.addEventListener('click', openQuickNoteFromJournal);
    document.getElementById('bsfa-jfeed-search')?.addEventListener('input', (e) => {
      journalFeedQuery = (e.target && e.target.value) || '';
      renderJournalFeed();
    });
    document.querySelectorAll('[data-jfeed-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        journalFeedFilter = btn.getAttribute('data-jfeed-filter') || 'all';
        renderJournalFeed();
      });
    });
    window.addEventListener('bsfa:noteschange', () => renderAll());
    const syncOfflineBanner = () => {
      const banner = document.getElementById('bsfa-offline-banner');
      const txt = document.getElementById('bsfa-offline-banner-text');
      const isOff = (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (banner) banner.classList.toggle('hidden', !isOff);
      if (txt) {
        const isKo = getLang() === 'km';
        txt.textContent = isKo
          ? '오프라인 모드 · 저장된 말씀과 노트를 볼 수 있습니다'
          : 'Offline · Saved studies & notes are available';
      }
      if (typeof window.BSFA_UpdateSyncPill === 'function') window.BSFA_UpdateSyncPill();
    };
    window.addEventListener('online', syncOfflineBanner);
    window.addEventListener('offline', syncOfflineBanner);
    document.getElementById('bsfa-journal-sync-pill')?.addEventListener('click', () => {
      document.getElementById('bsfa-more-cloud-btn')?.click();
    });
    syncOfflineBanner();
    window.addEventListener('bsfa:langchange', () => { renderAll(); syncOfflineBanner(); });
    window.addEventListener('storage', () => renderAll());
  }




  // v0.1.5 Editorial Interactive App Guide Modal
  function closeAppGuide(opts) {
    const el = document.getElementById('bsfa-app-guide-modal');
    if (el) el.classList.add('hidden');
    try { localStorage.setItem('bsfa_tips_tour_done', '1'); } catch (_) {}
    if ((!opts || !opts.fromPopState) && history.state && history.state.bsfaAppGuide) {
      if (typeof window.bsfaSafeHistoryBack === 'function') window.bsfaSafeHistoryBack();
      else { try { history.back(); } catch (_) {} }
    }
  }

  function openAppGuide() {
    const el = document.getElementById('bsfa-app-guide-modal');
    const body = document.getElementById('bsfa-ag-body');
    if (!el || !body) return;

    const isKo = getLang() === 'km';
    setText('bsfa-ag-badge', 'GUIDE · v1.0.0');
    setText('bsfa-ag-title', isKo ? '앱 사용 가이드' : 'App Guide');
    setText('bsfa-ag-sub', isKo ? '1분 만에 핵심 기능을 익히고 바로 사용해 보세요.' : 'Explore key features and jump straight in.');
    setText('bsfa-ag-done-btn', isKo ? '확인' : 'Got it');

    const cards = [
      {
        kicker: isKo ? '01 · 오늘의 Q.T. & 지난 Q.T.' : "01 · TODAY'S & PAST Q.T.",
        title: isKo ? '생명의 삶 · 매일성경 전환과 지난 말씀 보기' : 'Switch Plans & Revisit Past Q.T. Dates',
        desc: isKo
          ? '오늘 화면에서 생명의 삶과 매일성경을 눌러 본문을 미리 보고, 준비되면 [오늘의 Q.T. 시작하기]를 누르세요. [지난 Q.T. 보기]로 이전 날짜 말씀과 묵상 기록도 언제든 다시 열 수 있습니다.'
          : 'Preview Living Life or Daily Bible right on Today, tap Start Today\'s Q.T. when ready, or tap Past Q.T. to open any previous date.',
        cta: isKo ? '오늘 탭 보기' : 'Go to Today',
        action: () => { closeAppGuide(); setTab('today'); }
      },
      {
        kicker: isKo ? '02 · 4단계 가정예배' : '02 · 4-STEP FAMILY WORSHIP',
        title: isKo ? '여는 기도·찬송부터 주기도문까지 한 번에' : 'Guided Worship from Opening Prayer to Closing',
        desc: isKo
          ? '오늘 화면의 [가정예배 시작하기]를 누르면 여는 기도 & 찬송 → 말씀 읽기 → 나눔 질문 → 주기도문까지 온 가족이 함께 보기 편한 집중 화면으로 진행됩니다.'
          : 'Tap Start Family Worship on Today for a calm 4-step flow: Opening Prayer & Hymn → Scripture → Discussion → Lord\'s Prayer.',
        cta: isKo ? '가정예배 열기' : 'Try Worship',
        action: () => { closeAppGuide(); openFamilyWorshipFromHome(); }
      },
      {
        kicker: isKo ? '03 · 66권 공과 & 읽기 화면' : '03 · 66-BOOK STUDY READER',
        title: isKo ? '책 전체 · 장별 · 절별 묵상과 1-탭 홈 복귀' : 'Book, Chapter & Verse Deep Dives',
        desc: isKo
          ? '공과를 읽을 때 상단 본문 제목을 누르면 서사·질문·기도 섹션으로 바로 점프할 수 있고, 상단 홈 아이콘이나 맨 아래 [오늘 홈으로 돌아가기] 버튼으로 즉시 돌아올 수 있습니다.'
          : 'Inside any study, tap the passage title to jump sections, and tap the top Home icon or footer Back to Today Home button anytime.',
        cta: isKo ? '공과 둘러보기' : 'Browse Study',
        action: () => { closeAppGuide(); setTab('study'); }
      },
      {
        kicker: isKo ? '04 · 기록 & 실시간 묵상 노트' : '04 · LIVE JOURNAL & QUICK NOTE',
        title: isKo ? '노트 즉시 검색, 필터 & [+ 새 메모]' : 'Searchable Notes Feed & Instant Memo',
        desc: isKo
          ? '기록 탭에서 내가 쓴 Q.T.·공과·메모를 바로 검색하고 분류해 볼 수 있어요. 상단 [+ 새 메모]를 누르면 공과를 열지 않고도 기도제목이나 묵상을 즉시 남길 수 있습니다.'
          : 'Search and filter all Q.T., study, and prayer notes right inside Journal, or tap + Quick Note to write immediately.',
        cta: isKo ? '기록 탭 열기' : 'Open Journal',
        action: () => { closeAppGuide(); setTab('journal'); }
      },
      {
        kicker: isKo ? '05 · 화면 테마 & 한/EN 전환' : '05 · THEME & BILINGUAL SWITCH',
        title: isKo ? '라이트·세피아·다크 & 기기 자동 모드' : 'Auto, Light, Sepia, Dark & 한/EN',
        desc: isKo
          ? '오른쪽 위 상단바에서 검색, 다크/라이트 모드, 한/EN 전환을 한 번에 할 수 있습니다. 더보기 탭에서는 눈이 편한 세피아 테마와 기기 설정 자동 연동도 고를 수 있어요.'
          : 'Switch Search, Light/Dark mode, and 한/EN from the top-right bar, or pick Auto and Sepia in More.',
        cta: isKo ? '더보기 열기' : 'Open More',
        action: () => { closeAppGuide(); setTab('more'); }
      },
      {
        kicker: isKo ? '06 · 클라우드 동기화 & 홈 화면 설치' : '06 · CLOUD SYNC & INSTALL APP',
        title: isKo ? '로그인 없는 기기 동기화 & 원터치 앱 실행' : 'Login-Free Device Sync & Home Screen App',
        desc: isKo
          ? '더보기 → [클라우드 노트 보관]에서 동기화 코드 하나로 휴대폰·태블릿·PC의 노트를 안전하게 이어볼 수 있습니다. 아이폰 Safari나 안드로이드 Chrome에서 홈 화면에 추가해 앱처럼 사용해 보세요.'
          : 'Link devices with one encrypted Cloud Sync Code in More, and add the app to your Home Screen for full-screen access.',
        cta: isKo ? '동기화 열기' : 'Open Sync',
        action: () => { closeAppGuide(); document.getElementById('left-nav-cloud-sync')?.click(); }
      }
    ];

    body.innerHTML = '';

    cards.forEach((c) => {
      const card = document.createElement('div');
      card.className = 'bsfa-ag-card';

      const top = document.createElement('div');
      top.className = 'bsfa-ag-card-top';
      const k = document.createElement('span');
      k.className = 'bsfa-ag-card-kicker';
      k.textContent = c.kicker;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bsfa-ag-try-btn';
      btn.textContent = c.cta;
      btn.addEventListener('click', c.action);
      top.appendChild(k);
      top.appendChild(btn);

      const h3 = document.createElement('h3');
      h3.className = 'bsfa-ag-card-title';
      h3.textContent = c.title;

      const p = document.createElement('p');
      p.className = 'bsfa-ag-card-desc';
      p.textContent = c.desc;

      card.appendChild(top);
      card.appendChild(h3);
      card.appendChild(p);
      body.appendChild(card);
    });

    el.classList.remove('hidden');
    body.scrollTop = 0;
    try { history.pushState({ bsfaAppGuide: true }, ''); } catch (_) {}
  }

  // v0.1.5 Live Journal Notes Feed (reads bsfa_notes_v2 safely without mutating schema)
  let journalFeedFilter = 'all';
  let journalFeedQuery = '';

  function formatJournalDate(isoOrDate, lang) {
    const raw = String(isoOrDate || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return '';
    const parts = raw.split('-');
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (lang === 'km') return `${m}월 ${d}일`;
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${months[m - 1] || m} ${d}`;
  }

  function openSpecificNoteFromJournal(note) {
    if (!note) return;
    try {
      if (typeof openNotesDrawer === 'function') {
        openNotesDrawer('all');
        if (typeof notesState !== 'undefined' && notesState) {
          notesState.viewingNoteId = note.id;
          if (typeof renderNotesDrawer === 'function') renderNotesDrawer();
        }
        return;
      }
    } catch (_) {}
    document.getElementById('btn-fab-notes')?.click();
  }

  function openQuickNoteFromJournal() {
    try {
      if (typeof openNotesDrawer === 'function') {
        openNotesDrawer('passage');
        if (typeof createNewGeneralNote === 'function') {
          createNewGeneralNote();
        }
        return;
      }
    } catch (_) {}
    document.getElementById('btn-fab-notes')?.click();
  }

  // v0.1.13 1-Tap Markdown Export for Notes (#bsfa-more-export-md-btn)
  function collectNonEmptyNotesV2() {
    let notes = [];
    try {
      const raw = JSON.parse(localStorage.getItem('bsfa_notes_v2') || 'null');
      const isEmptyFn = typeof window.bsfaIsEmptyNoteText === 'function' ? window.bsfaIsEmptyNoteText : null;
      if (raw && Array.isArray(raw.notes)) {
        notes = raw.notes.filter((n) => n && String(n.text || '').trim().length > 0 && !(isEmptyFn && isEmptyFn(n.text)));
      } else if (raw && typeof raw === 'object') {
        Object.entries(raw).forEach(([k, v]) => {
          if (k === 'notes' || !v) return;
          const text = typeof v === 'string' ? v : String(v.text || v.body || v.content || '');
          if (text.trim().length > 0 && !(isEmptyFn && isEmptyFn(text))) {
            notes.push({
              title: (typeof v === 'object' && v.title) ? v.title : k,
              date: (typeof v === 'object' && (v.date || v.updatedAt)) ? (v.date || v.updatedAt) : '',
              updatedAt: (typeof v === 'object' && v.updatedAt) ? v.updatedAt : '',
              text
            });
          }
        });
      }
    } catch (_) {}
    return notes.sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));
  }

  function exportNotesAsMarkdown() {
    const isKo = getLang() === 'km';
    if (journalFeedFilter === 'trash') {
      const qTrash = journalFeedQuery.trim().toLowerCase();
      const filteredTrash = trashItems.filter((n) => {
        if (!qTrash) return true;
        return `${n.title || ''} ${n.text || ''} ${n.date || ''}`.toLowerCase().includes(qTrash);
      });
      listEl.innerHTML = '';
      if (!filteredTrash.length) {
        const empty = document.createElement('div');
        empty.className = 'bsfa-jfeed-empty';
        const msg = document.createElement('p');
        msg.className = 'bsfa-jfeed-empty-text';
        msg.textContent = isKo ? '휴지통이 비어 있습니다. 삭제한 메모는 72시간 동안 보관됩니다.' : 'Trash is empty. Deleted notes stay here for 72 hours.';
        empty.appendChild(msg);
        listEl.appendChild(empty);
        return;
      }
      const bar = document.createElement('div');
      bar.className = 'bsfa-jfeed-trash-bar';
      const info = document.createElement('span');
      info.textContent = isKo ? `72시간 후 영구 삭제 (${filteredTrash.length}개)` : `Auto-deleted after 72h (${filteredTrash.length})`;
      const emptyBtn = document.createElement('button');
      emptyBtn.type = 'button';
      emptyBtn.className = 'bsfa-jfeed-trash-empty-btn';
      emptyBtn.textContent = isKo ? '휴지통 비우기' : 'Empty Trash';
      emptyBtn.addEventListener('click', () => {
        if (typeof window.bsfaEmptyNotesTrash === 'function') window.bsfaEmptyNotesTrash();
        renderJournalFeed();
      });
      bar.appendChild(info);
      bar.appendChild(emptyBtn);
      listEl.appendChild(bar);

      filteredTrash.forEach((n) => {
        const card = document.createElement('div');
        card.className = 'bsfa-jfeed-item';
        card.setAttribute('data-note-type', n.type || 'general');
        const meta = document.createElement('div');
        meta.className = 'bsfa-jfeed-item-meta';
        const pill = document.createElement('span');
        pill.className = 'bsfa-jfeed-type';
        const t = n.type || 'general';
        pill.textContent = t === 'qt' ? 'Q.T.' : (t === 'study' ? (isKo ? '공과' : 'Study') : (isKo ? '개인 메모' : 'Personal Notes'));
        const rem = document.createElement('span');
        rem.className = 'bsfa-jfeed-date';
        rem.textContent = typeof window.bsfaFormatTrashRemaining === 'function' ? window.bsfaFormatTrashRemaining(n.deletedAt, isKo) : '';
        meta.appendChild(pill);
        meta.appendChild(rem);
        const title = document.createElement('h3');
        title.className = 'bsfa-jfeed-item-title';
        title.textContent = n.title || (isKo ? '개인 메모' : 'Personal Note');
        const snip = document.createElement('p');
        snip.className = 'bsfa-jfeed-item-snippet';
        snip.textContent = String(n.text || '').trim().replace(/\s+/g, ' ');
        const actions = document.createElement('div');
        actions.className = 'bsfa-jfeed-trash-actions';
        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'bsfa-jfeed-restore-btn';
        restoreBtn.textContent = isKo ? '복구' : 'Restore';
        restoreBtn.addEventListener('click', () => {
          if (typeof window.bsfaRestoreNoteFromTrash === 'function') window.bsfaRestoreNoteFromTrash(n.id);
          renderAll();
        });
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'bsfa-jfeed-perm-del-btn';
        delBtn.textContent = isKo ? '영구 삭제' : 'Delete';
        delBtn.addEventListener('click', () => {
          if (typeof window.bsfaPermanentlyDeleteTrashNote === 'function') window.bsfaPermanentlyDeleteTrashNote(n.id);
          renderJournalFeed();
        });
        actions.appendChild(restoreBtn);
        actions.appendChild(delBtn);
        card.appendChild(meta);
        card.appendChild(title);
        card.appendChild(snip);
        card.appendChild(actions);
        listEl.appendChild(card);
      });
      return;
    }

    const notes = collectNonEmptyNotesV2();
    if (!notes.length) {
      if (typeof showToast === 'function') {
        showToast(isKo ? '내보낼 노트가 아직 없습니다.' : 'No notes to export yet.');
      }
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      '# Bible Study For Me — My Notes',
      '',
      `Exported: ${today} · Total: ${notes.length}`,
      ''
    ];
    notes.forEach((n) => {
      const title = (n.title && !/\.html$/i.test(n.title)) ? String(n.title).trim() : (isKo ? '묵상 노트' : 'Reflection Note');
      const dateStr = formatJournalDate(n.updatedAt || n.date, getLang()) || String(n.date || '').slice(0, 10);
      lines.push('---');
      lines.push('');
      lines.push(`## ${title}`);
      if (dateStr) lines.push(`*${dateStr}*`);
      lines.push('');
      lines.push(String(n.text || '').trim());
      lines.push('');
    });
    const md = lines.join('\n');
    try {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bsfa-notes-${today}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (typeof showToast === 'function') {
        showToast(isKo ? `노트 ${notes.length}개를 마크다운(.md)으로 저장했습니다.` : `Exported ${notes.length} notes to Markdown (.md).`);
      }
    } catch (_) {
      if (typeof showToast === 'function') {
        showToast(isKo ? '파일 저장 중 오류가 발생했습니다.' : 'Could not export notes file.');
      }
    }
  }

  function renderJournalFeed() {
    const listEl = document.getElementById('bsfa-jfeed-list');
    if (!listEl) return;
    const lang = getLang();
    const isKo = lang === 'km';

    const trashItems = typeof window.bsfaLoadNotesTrash === 'function' ? window.bsfaLoadNotesTrash() : [];
    setText('bsfa-jfeed-heading', isKo ? '나의 묵상 기록' : 'My Journal');
    setText('bsfa-jfeed-export-lbl', isKo ? '내보내기' : 'Export');
    setText('bsfa-jfeed-new-lbl', isKo ? '새 메모' : 'New Note');
    setText('bsfa-jf-all', isKo ? '전체' : 'All');
    setText('bsfa-jf-qt', 'Q.T.');
    setText('bsfa-jf-study', isKo ? '공과' : 'Study');
    setText('bsfa-jf-general', isKo ? '개인 메모' : 'Personal Notes');
    setText('bsfa-jf-trash', trashItems.length > 0 ? (isKo ? `휴지통 (${trashItems.length})` : `Trash (${trashItems.length})`) : (isKo ? '휴지통' : 'Trash'));
    const searchEl = document.getElementById('bsfa-jfeed-search');
    if (searchEl) searchEl.placeholder = isKo ? '제목·내용 검색...' : 'Search notes...';

    document.querySelectorAll('[data-jfeed-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-jfeed-filter') === journalFeedFilter);
    });

    const notes = collectNonEmptyNotesV2();

    // Remove legacy redundant summary strip if present
    const legacyStrip = document.getElementById('bsfa-journal-stats-strip');
    if (legacyStrip && legacyStrip.parentNode) legacyStrip.parentNode.removeChild(legacyStrip);

    const q = journalFeedQuery.trim().toLowerCase();
    const filtered = notes
      .filter((n) => {
        const type = n.type || 'general';
        if (journalFeedFilter !== 'all' && type !== journalFeedFilter) return false;
        if (!q) return true;
        const hay = `${n.title || ''} ${n.text || ''} ${n.date || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')))
      .slice(0, 40);

    listEl.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'bsfa-jfeed-empty';
      const msg = document.createElement('p');
      msg.className = 'bsfa-jfeed-empty-text';
      msg.textContent = q
        ? (isKo ? '검색 결과가 없습니다.' : 'No matching notes found.')
        : (isKo ? '아직 남겨진 묵상 기록이 없습니다. 오늘 받은 은혜나 기도제목을 가볍게 적어보세요.' : 'No reflections yet. Capture a prayer, verse insight, or daily Q.T. thought.');
      empty.appendChild(msg);
      if (!q) {
        const cta = document.createElement('button');
        cta.type = 'button';
        cta.className = 'bsfa-jfeed-empty-cta';
        cta.textContent = isKo ? '+ 첫 묵상 메모 남기기' : '+ Write Your First Note';
        cta.addEventListener('click', () => document.getElementById('bsfa-jfeed-new-btn')?.click());
        empty.appendChild(cta);
      }
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((n) => {
      const card = document.createElement('div');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.className = 'bsfa-jfeed-item';
      card.setAttribute('data-note-type', n.type || 'general');

      const meta = document.createElement('div');
      meta.className = 'bsfa-jfeed-item-meta';

      const pill = document.createElement('span');
      pill.className = 'bsfa-jfeed-type';
      const t = n.type || 'general';
      pill.textContent = t === 'qt' ? 'Q.T.' : (t === 'study' ? (isKo ? '공과' : 'Study') : (isKo ? '개인 메모' : 'Personal Notes'));

      const dt = document.createElement('span');
      dt.className = 'bsfa-jfeed-date';
      dt.textContent = formatJournalDate(n.updatedAt || n.date, lang);

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'bsfa-jfeed-share-btn';
      shareBtn.setAttribute('aria-label', isKo ? '노트 공유' : 'Share Note');
      shareBtn.textContent = isKo ? '↗ 공유' : '↗ Share';

      meta.appendChild(pill);
      meta.appendChild(dt);
      meta.appendChild(shareBtn);

      const title = document.createElement('h3');
      title.className = 'bsfa-jfeed-item-title';
      const fallbackTitle = t === 'qt'
        ? (isKo ? 'Q.T. 묵상' : 'Q.T. Reflection')
        : (t === 'study' ? (isKo ? '공과 메모' : 'Study Note') : (isKo ? '개인 메모' : 'Personal Note'));
      const resolvedTitle = (n.title && !/\.html$/i.test(n.title)) ? n.title : fallbackTitle;
      title.textContent = resolvedTitle;

      const snip = document.createElement('p');
      snip.className = 'bsfa-jfeed-item-snippet';
      const cleanBody = String(n.text || '').trim();
      snip.textContent = cleanBody.replace(/\s+/g, ' ');

      shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const headerLine = dt.textContent ? `${resolvedTitle} (${dt.textContent})` : resolvedTitle;
        const payload = `${headerLine}\n\n${cleanBody}\n\n— Bible Study For Me`;
        if (window.__bsfaQtShare && typeof window.__bsfaQtShare.shareTextWithFallback === 'function') {
          window.__bsfaQtShare.shareTextWithFallback(
            payload,
            '묵상 노트가 복사되었습니다',
            'Note copied to clipboard'
          );
        } else if (typeof window.bsfaCopyTextSafely === 'function') {
          window.bsfaCopyTextSafely(payload).then((copied) => {
            if (typeof window.showToast === 'function') {
              const isKo = state.lang === 'km';
              window.showToast(copied
                ? (isKo ? '묵상 노트가 복사되었습니다' : 'Note copied to clipboard')
                : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
            }
          });
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload).catch((err) => {
            console.warn('[BSFA:Share]', err);
            if (typeof window.showToast === 'function') {
              const isKo = state.lang === 'km';
              window.showToast(isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.');
            }
          });
        }
      });

      card.appendChild(meta);
      card.appendChild(title);
      card.appendChild(snip);
      card.addEventListener('click', () => openSpecificNoteFromJournal(n));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSpecificNoteFromJournal(n);
        }
      });
      listEl.appendChild(card);
    });
  }

  // v0.1.5 Normalize inconsistent bold HTML inside study reader (all 10,384 files)
  function normalizeStudyTypography() {
    const body = document.getElementById('reader-body');
    if (!body) return;
    const cards = body.querySelectorAll('.worship-card.card-questions, .worship-card.card-thinking, .worship-card.card-narrative');
    cards.forEach((card) => {
      const isQ = card.classList.contains('card-questions') || card.classList.contains('card-thinking');
      card.querySelectorAll('strong, b').forEach((el) => {
        if (el.closest('h1, h2, h3, h4, button, .q-bible-chip, .q-answer-chip')) return;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) return;
        if (/^(?:Q\s*\d+\.?|\d+\.|\[[^\]]{1,24}\])$/i.test(txt)) {
          el.classList.add('bsfa-norm-label');
          el.classList.remove('bsfa-norm-unbold');
        } else if (isQ || txt.length >= 24) {
          el.classList.add('bsfa-norm-unbold');
          el.classList.remove('bsfa-norm-label');
        }
      });
    });
  }

  // v0.3.22 Universal PWA-First Install Engine (All Mobile & Desktop Browsers; 100% hidden inside installed PWA)
  const INSTALL_NUDGE_SESSION_KEY = 'bsfa_install_nudge_session_dismissed';
  let _installedRelatedAppDetected = false;
  let _installedNowFlag = false;

  function isRunningAsPwa() {
    if (_installedNowFlag) return true;
    try {
      const standaloneMedia = Boolean(
        window.matchMedia && (
          window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches ||
          window.matchMedia('(display-mode: window-controls-overlay)').matches
        )
      );
      const iosStandalone = window.navigator && window.navigator.standalone === true;
      const androidTwa = typeof document !== 'undefined' && typeof document.referrer === 'string' && document.referrer.startsWith('android-app://');
      const nativeCap = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      return Boolean(standaloneMedia || iosStandalone || androidTwa || nativeCap);
    } catch (_) {
      return false;
    }
  }

  function detectClientOs() {
    const ua = navigator.userAgent || '';
    const isStandalone = isRunningAsPwa();
    const isKakao = /KAKAOTALK/i.test(ua);
    const isInApp = isKakao || /Instagram|FBAN|FBAV|Line\/|NAVER\(|DaumApps|Whale\/|Twitter/i.test(ua);
    const isIpad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isIphone = !isIpad && /iPhone|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isMac = !isIpad && !isIphone && /Macintosh|Mac OS X/i.test(ua);
    const isWin = /Windows/i.test(ua);
    const os = isIpad ? 'ipad' : (isIphone ? 'ios' : (isAndroid ? 'android' : (isMac ? 'macos' : (isWin ? 'windows' : 'desktop'))));

    let browser = 'other';
    if (isKakao) browser = 'kakao';
    else if (isInApp) browser = 'inapp';
    else if (/SamsungBrowser/i.test(ua)) browser = 'samsung';
    else if (/Edg|EdgiOS|EdgA/i.test(ua)) browser = 'edge';
    else if (/FxiOS|Firefox/i.test(ua)) browser = 'firefox';
    else if (/CriOS|Chrome|Chromium/i.test(ua)) browser = 'chrome';
    else if (/Safari/i.test(ua)) browser = 'safari';

    return { os, browser, isStandalone, isKakao, isInApp };
  }

  function isNudgeDismissedThisSession() {
    try {
      return sessionStorage.getItem(INSTALL_NUDGE_SESSION_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function dismissWebInstallNudge() {
    const el = document.getElementById('bsfa-web-install-nudge');
    if (el) el.classList.add('hidden');
    try { sessionStorage.setItem(INSTALL_NUDGE_SESSION_KEY, '1'); } catch (_) {}
  }

  async function triggerUniversalInstallAction() {
    const info = detectClientOs();
    const dp = window.__bsfaDeferredPrompt;
    if (dp && typeof dp.prompt === 'function') {
      try {
        dp.prompt();
        const choice = await dp.userChoice;
        window.__bsfaDeferredPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          _installedNowFlag = true;
          refreshInstallUi({ installedNow: true });
          if (typeof window.__bsfaShowPostInstallHandoff === 'function') {
            window.__bsfaShowPostInstallHandoff(false);
          }
          return true;
        }
      } catch (_) {}
      refreshInstallUi();
      return false;
    }

    if (info.isKakao) {
      const redirectBtn = document.getElementById('btn-kakao-must-redirect');
      if (redirectBtn) {
        dismissWebInstallNudge();
        redirectBtn.click();
        return false;
      }
    }

    dismissWebInstallNudge();
    document.getElementById('left-nav-install')?.click();
    return false;
  }

  function getInstallUiCopy(info, isKo) {
    const hasNative = Boolean(window.__bsfaDeferredPrompt && typeof window.__bsfaDeferredPrompt.prompt === 'function');

    if (_installedRelatedAppDetected) {
      return {
        badge: isKo ? '앱 설치됨' : 'App Installed',
        title: isKo ? '이미 앱이 설치되어 있어요' : 'App is already installed',
        desc: isKo
          ? '브라우저 대신 휴대폰 홈 화면의 Bible Study For Me 아이콘을 눌러 열면 주소창 없이 전체 화면으로 사용할 수 있어요.'
          : 'Open the Bible Study For Me icon on your Home Screen for the full-screen app experience without the browser bar.',
        steps: '',
        primary: isKo ? '알겠습니다' : 'Got it',
        barTitle: isKo ? '이미 앱이 설치되어 있어요' : 'App is already installed',
        barSub: isKo ? '홈 화면의 앱 아이콘으로 열어주세요' : 'Open from your Home Screen icon for full screen',
        barCta: isKo ? '설치 안내' : 'Guide',
        isNative: false,
        alreadyInstalled: true
      };
    }

    if (hasNative) {
      const isDesktop = info.os !== 'android' && info.os !== 'ios';
      return {
        badge: isDesktop
          ? (isKo ? '컴퓨터 앱 · 1초 설치' : 'Desktop App · 1-Tap Install')
          : (isKo ? 'Android · 1초 앱 설치' : 'Android · 1-Tap Install'),
        title: isKo ? '앱으로 설치해 전체 화면으로 보세요' : 'Install as an App (Full Screen)',
        desc: isKo
          ? '버튼 한 번만 누르면 홈 화면에 앱이 바로 설치되어 주소창 없이 빠르고 편하게 매일 Q.T.를 볼 수 있어요.'
          : 'Tap once to install Bible Study For Me to your Home Screen—full-screen, fast, and offline-ready without the browser bar.',
        steps: '',
        primary: isKo ? '📲 지금 바로 앱 설치하기' : '📲 Install App Now',
        barTitle: isKo ? '앱으로 설치해 전체 화면으로 보세요' : 'Install the App for Full Screen',
        barSub: isKo ? '버튼 한 번으로 홈 화면에 바로 설치' : '1-tap install · no browser bar · offline ready',
        barCta: isKo ? '앱 설치' : 'Install App',
        isNative: true,
        alreadyInstalled: false
      };
    }

    if (info.isKakao || info.isInApp) {
      return {
        badge: info.isKakao
          ? (isKo ? '카카오톡 브라우저' : 'KakaoTalk Browser')
          : (isKo ? '앱 내 브라우저' : 'In-App Browser'),
        title: isKo ? 'Chrome 또는 Safari에서 열어 앱으로 설치하세요' : 'Open in Chrome or Safari to Install',
        desc: isKo
          ? '현재 앱 내 브라우저에서는 설치가 제한됩니다. 외부 브라우저로 열면 바로 앱으로 설치할 수 있어요.'
          : 'In-app browsers block app installation. Open this page in Chrome or Safari to install it as an app.',
        steps: isKo
          ? '오른쪽 위/아래 메뉴(⋮ 또는 ⋯) → "다른 브라우저로 열기" → 앱 설치'
          : 'Tap menu (⋮ or ⋯) → "Open in Chrome / Safari" → Install App',
        primary: info.isKakao
          ? (isKo ? 'Chrome/Safari로 바로 열기' : 'Open in Chrome / Safari')
          : (isKo ? '설치 방법 보기' : 'See Install Steps'),
        barTitle: isKo ? '외부 브라우저에서 앱으로 설치하세요' : 'Open in Chrome/Safari to Install App',
        barSub: isKo ? '주소창 없는 전체 화면 앱으로 사용' : 'Full-screen app experience without browser bar',
        barCta: isKo ? '열기 / 안내' : 'How to Install',
        isNative: false,
        alreadyInstalled: false
      };
    }

    if (info.os === 'ipad' || info.os === 'ios') {
      const isSafari = info.browser === 'safari';
      const isIpad = info.os === 'ipad';
      return {
        badge: isSafari ? 'Apple · Safari' : `Apple · ${info.browser.toUpperCase()}`,
        title: isKo ? '홈 화면에 앱으로 추가하세요' : 'Add to Your Apple Home Screen',
        desc: isKo
          ? '한 번만 추가하면 주소창 없이 진짜 앱처럼 전체 화면에서 빠르고 편하게 매일 Q.T.를 볼 수 있어요.'
          : 'Add once to launch full-screen like a native app right from your Home Screen—no browser bar.',
        steps: isIpad
          ? (isKo ? '오른쪽 위 주소창 옆 공유 버튼(↑) → "홈 화면에 추가(＋)" → "추가"' : 'Tap Share (↑) in the top-right address bar → "Add to Home Screen (＋)" → "Add"')
          : (isSafari
              ? (isKo ? '공유 버튼(↑, 하단 또는 주소창 옆) → "홈 화면에 추가(＋)" → "추가"' : 'Tap Share (↑, bottom or address bar) → "Add to Home Screen (＋)" → "Add"')
              : (isKo ? '주소창 오른쪽 공유 버튼(↑) → "홈 화면에 추가(＋)" → "추가"' : 'Tap Share (↑) in the top-right address bar → "Add to Home Screen (＋)" → "Add"')),
        primary: isKo ? 'Apple 설치 가이드 보기' : 'See Apple Install Guide',
        barTitle: isKo ? '홈 화면에 앱으로 추가하세요' : 'Add Bible Study For Me to Home Screen',
        barSub: isIpad
          ? (isKo ? '오른쪽 위 공유(↑) → 홈 화면에 추가 · 전체 화면 앱' : 'Top-right Share (↑) → Add to Home Screen')
          : (isKo ? '공유(↑) → 홈 화면에 추가 · 전체 화면 앱' : 'Tap Share (↑) → Add to Home Screen'),
        barCta: isKo ? '설치 가이드' : 'Install Guide',
        isNative: false,
        alreadyInstalled: false
      };
    }

    if (info.os === 'android') {
      let stepTxt = isKo
        ? '브라우저 오른쪽 위 메뉴(⋮) → "앱 설치" 또는 "홈 화면에 추가"'
        : 'Tap browser menu (⋮) → "Install app" or "Add to Home screen"';
      if (info.browser === 'samsung') {
        stepTxt = isKo
          ? '주소창 ↓(설치) 아이콘 또는 하단 메뉴(≡) → "현재 페이지 추가" → "홈 화면"'
          : 'Tap the ↓ icon in the address bar, or Menu (≡) → "Add page to" → "Home screen"';
      } else if (info.browser === 'firefox') {
        stepTxt = isKo
          ? '오른쪽 메뉴(⋮) → "설치" (또는 "홈 화면에 추가")'
          : 'Tap Menu (⋮) → "Install" (or "Add to Home screen")';
      }
      return {
        badge: info.browser === 'samsung' ? 'Android · Samsung Internet' : (info.browser === 'firefox' ? 'Android · Firefox' : 'Android'),
        title: isKo ? '휴대폰에 앱으로 설치하세요' : 'Install the App on Android',
        desc: isKo
          ? '홈 화면에 앱을 설치하면 주소창 없이 빠르고 편하게 매일 Q.T.를 볼 수 있어요.'
          : 'Install to your Home Screen for a fast, full-screen app experience with no browser bar.',
        steps: stepTxt,
        primary: isKo ? '안드로이드 설치 가이드 보기' : 'See Android Install Steps',
        barTitle: isKo ? '앱으로 설치해 전체 화면으로 보세요' : 'Install the App on Android',
        barSub: isKo ? '주소창 없이 빠르고 편하게 매일 Q.T.' : 'Full-screen app · no browser bar',
        barCta: isKo ? '설치 방법' : 'Install App',
        isNative: false,
        alreadyInstalled: false
      };
    }

    if (info.os === 'macos' && info.browser === 'safari') {
      return {
        badge: 'Mac · Safari',
        title: isKo ? 'Mac Dock에 앱으로 추가하세요' : 'Add to Your Mac Dock',
        desc: isKo
          ? 'Safari에서 Dock에 추가하면 브라우저 탭 없이 전용 앱 창으로 바로 열 수 있어요.'
          : 'Add to your Dock from Safari to open Bible Study For Me in its own clean app window.',
        steps: isKo
          ? 'Safari 상단 메뉴 "파일" → "Dock에 추가..." 클릭'
          : 'Safari menu bar: File → "Add to Dock..."',
        primary: isKo ? '확인' : 'Got it',
        barTitle: isKo ? 'Mac Dock에 앱으로 추가하세요' : 'Install as a Mac App',
        barSub: isKo ? 'Safari 상단 파일 → Dock에 추가' : 'Safari File menu → Add to Dock',
        barCta: isKo ? '방법 보기' : 'How to',
        isNative: false,
        alreadyInstalled: false
      };
    }

    return {
      badge: isKo ? '데스크톱 앱' : 'Desktop App',
      title: isKo ? '컴퓨터에 앱으로 설치해 보세요' : 'Install as a Desktop App',
      desc: isKo
        ? '주소창 오른쪽의 설치 아이콘(⊕)을 클릭하면 브라우저 없이 전용 앱으로 바로 열 수 있어요.'
        : 'Click the install icon (⊕) in the address bar (Chrome or Edge) to launch it as a dedicated app.',
      steps: info.browser === 'firefox'
        ? (isKo ? 'Chrome, Edge, 또는 Safari에서 열면 원클릭 앱 설치를 지원해요.' : 'Open in Chrome, Edge, or Safari to install as a standalone app.')
        : (isKo ? '주소창 오른쪽 설치 아이콘(⊕) 클릭 → "설치"' : 'Click the install icon (⊕) in the address bar → "Install"'),
      primary: isKo ? '확인' : 'Got it',
      barTitle: isKo ? '컴퓨터에 앱으로 설치해 보세요' : 'Install as a Desktop App',
      barSub: isKo ? '주소창 설치 아이콘(⊕)으로 전용 앱 실행' : 'Click the install icon (⊕) in your browser',
      barCta: isKo ? '설치 안내' : 'Install Guide',
      isNative: false,
      alreadyInstalled: false
    };
  }

  function syncTodayPwaBar() {
    const bar = document.getElementById('bsfa-today-pwa-bar');
    if (!bar) return;
    const info = detectClientOs();
    if (info.isStandalone) {
      bar.classList.add('hidden');
      return;
    }
    const isKo = getLang() === 'km';
    const copy = getInstallUiCopy(info, isKo);
    setText('bsfa-today-pwa-title', copy.barTitle);
    setText('bsfa-today-pwa-sub', copy.barSub);
    const cta = document.getElementById('bsfa-today-pwa-cta');
    if (cta) {
      cta.textContent = copy.barCta;
      cta.onclick = () => {
        if (copy.isNative) {
          triggerUniversalInstallAction();
        } else {
          showWebInstallNudge({ force: true });
        }
      };
    }
    bar.classList.remove('hidden');
  }

  function showWebInstallNudge(opts = {}) {
    const el = document.getElementById('bsfa-web-install-nudge');
    if (!el) return;
    const info = detectClientOs();
    if (info.isStandalone) {
      el.classList.add('hidden');
      return;
    }
    if (!opts.force) {
      if (_installedRelatedAppDetected) return;
      if (document.body.classList.contains('bsfa-in-reader')) return;
      if (isAnyBlockingOverlayOpen()) return;
      if (isNudgeDismissedThisSession()) return;
    }

    const isKo = getLang() === 'km';
    const badge = document.getElementById('bsfa-in-badge');
    const title = document.getElementById('bsfa-in-title');
    const desc = document.getElementById('bsfa-in-desc');
    const steps = document.getElementById('bsfa-in-steps');
    const primary = document.getElementById('bsfa-in-primary');
    const dismiss = document.getElementById('bsfa-in-dismiss');
    if (!badge || !title || !desc || !steps || !primary || !dismiss) return;

    const copy = getInstallUiCopy(info, isKo);
    badge.textContent = copy.badge;
    title.textContent = copy.title;
    desc.textContent = copy.desc;
    if (copy.steps) {
      steps.textContent = copy.steps;
      steps.classList.remove('hidden');
    } else {
      steps.classList.add('hidden');
    }
    primary.textContent = copy.primary;
    dismiss.textContent = isKo ? '이번만 브라우저로 계속 보기' : 'Continue in browser for now';

    if (copy.alreadyInstalled) {
      primary.onclick = dismissWebInstallNudge;
    } else {
      primary.onclick = () => { triggerUniversalInstallAction(); };
    }

    el.classList.remove('hidden');
  }

  function refreshInstallUi(opts = {}) {
    if (opts && opts.installedNow) _installedNowFlag = true;
    const info = detectClientOs();
    syncTodayPwaBar();
    const el = document.getElementById('bsfa-web-install-nudge');
    if (info.isStandalone) {
      if (el) el.classList.add('hidden');
      return;
    }
    if (opts && opts.promptJustArrived) {
      const isOpen = Boolean(el && !el.classList.contains('hidden'));
      if (isOpen) {
        showWebInstallNudge({ force: true });
      } else if (!isNudgeDismissedThisSession()) {
        showWebInstallNudge();
      }
    }
  }

  window.__bsfaRefreshInstallUi = refreshInstallUi;

  function initWebInstallNudge() {
    document.getElementById('bsfa-in-close')?.addEventListener('click', dismissWebInstallNudge);
    document.getElementById('bsfa-in-dismiss')?.addEventListener('click', dismissWebInstallNudge);
    document.getElementById('bsfa-web-install-nudge')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'bsfa-web-install-nudge') dismissWebInstallNudge();
    });

    try {
      const mq = window.matchMedia && window.matchMedia('(display-mode: standalone)');
      if (mq && typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', () => refreshInstallUi());
      }
    } catch (_) {}

    const info = detectClientOs();
    if (info.isStandalone) {
      syncTodayPwaBar();
      return;
    }

    const checkRelatedAndPrompt = async () => {
      try {
        if ('getInstalledRelatedApps' in navigator && typeof navigator.getInstalledRelatedApps === 'function') {
          const apps = await navigator.getInstalledRelatedApps();
          _installedRelatedAppDetected = Array.isArray(apps) && apps.length > 0;
        }
      } catch (_) {
        _installedRelatedAppDetected = false;
      }
      syncTodayPwaBar();
      if (!_installedRelatedAppDetected) {
        setTimeout(() => showWebInstallNudge(), 1400);
      }
    };

    checkRelatedAndPrompt();
  }

  function init() {
    document.body.classList.add('bsfa-v1-shell');
    const resolved = resolveThemeFromPref(getThemePref());
    if (typeof state !== 'undefined' && state) state.theme = resolved;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.lang = (getLang() === 'em' ? 'em' : 'km');
    syncMetaThemeColor(resolved);
    bind();
    syncReaderState();
    setTab('today', { silentHistory: true });
    ensureQtData();
    normalizeStudyTypography();
    const rb = document.getElementById('reader-body');
    if (rb && typeof MutationObserver === 'function') {
      new MutationObserver(() => {
        normalizeStudyTypography();
        syncTocButtonState();
      }).observe(rb, { childList: true, subtree: true });
    }
    initWebInstallNudge();
    window.addEventListener('bsfa:qt-done-changed', () => renderAll());
    if (typeof loadLanguageCatalog === 'function') {
      loadLanguageCatalog(getLang()).then(() => renderAll()).catch(() => {});
    }
  }

  window.BSFA_Shell = {
    setTab,
    refresh: renderAll,
    openFamilyWorshipFromHome,
    openQtHistory,
    openTocSheet,
    normalizeStudyTypography,
    detectClientOs,
    showWebInstallNudge,
    openAppGuide,
    closeAppGuide
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
