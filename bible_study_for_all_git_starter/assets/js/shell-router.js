/* =========================================================================
   Bible Study For All — v0.0.7 Strangler-Shell Router (Phase 1)
   Manages 4-Tab Navigation (Today / Study / Journal / More), calm 3-card
   Today Home, bilingual KM/EM sync, and zero-conflict proxies to legacy engines.
   ========================================================================= */
(function initBsfaV1Shell() {
  'use strict';

  const VALID_TABS = ['today', 'study', 'journal', 'more'];
  let activeTab = 'today';
  let qtDataCache = { living_life: null, maeil: null };
  let qtLoading = false;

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
      worshipSteps: '1. 찬송 · 2. 말씀 · 3. 나눔 · 4. 기도',
      worshipTitle: '오늘 밤 가정예배',
      worshipSub: '찬송부터 주기도문까지, 온 가족이 4단계로 함께 예배드려요.',
      worshipCta: '가정예배 시작하기',
      browseAllBooks: '66권 성경·공과 둘러보기 →',
      studyLibTab: '공과 66권',
      studyBibleTab: '성경',
      journalNotes: '내 노트',
      journalNotesSub: '묵상과 기도 메모 보기',
      journalFavs: '즐겨찾기',
      journalFavsSub: '저장한 구절과 공과',
      journalProg: '진도·스트릭',
      journalProgSub: 'Q.T. 달력과 66권 기록',
      countNotes: '개',
      countFavs: '개',
      countStreak: '일',
      moreGroupDisplay: '읽기 및 화면',
      moreTheme: '화면 테마',
      themeLight: '라이트',
      themeSepia: '세피아',
      themeDark: '다크',
      moreLang: '언어',
      moreSenior: '큰 글씨 · 고대비',
      moreGroupSync: '동기화 및 알림',
      moreCloud: '클라우드 노트 보관',
      syncLocal: '기기 저장 중',
      syncOn: '동기화됨',
      moreNoti: '매일 Q.T. 알림',
      moreGroupApp: '앱 및 지원',
      moreTips: '앱 사용 가이드 (TIPS)',
      moreUpdates: '업데이트 소식 (v0.0.7)',
      moreAbout: '앱 소개 및 주석 출처',
      moreFeedback: '피드백 보내기',
      moreInstall: '앱 설치 가이드',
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
      worshipSteps: '1. Hymn · 2. Word · 3. Share · 4. Prayer',
      worshipTitle: "Tonight's Family Worship",
      worshipSub: 'Gather together in 4 guided steps from opening hymn to closing prayer.',
      worshipCta: 'Start Family Worship',
      browseAllBooks: 'Browse all 66 books →',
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
      themeLight: 'Light',
      themeSepia: 'Sepia',
      themeDark: 'Dark',
      moreLang: 'Language',
      moreSenior: 'Large Text · High Contrast',
      moreGroupSync: 'Sync & Alerts',
      moreCloud: 'Cloud Vault Sync',
      syncLocal: 'Local only',
      syncOn: 'Synced',
      moreNoti: 'Daily Notifications',
      moreGroupApp: 'App & Support',
      moreTips: 'Tips Guide',
      moreUpdates: "What's New (v0.0.7)",
      moreAbout: 'About & Sources',
      moreFeedback: 'Send Feedback',
      moreInstall: 'Install App Guide',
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

  function getTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'sepia' || attr === 'dark') return attr;
    try {
      const saved = localStorage.getItem('bsfa_theme');
      if (saved === 'light' || saved === 'sepia' || saved === 'dark') return saved;
    } catch (_) {}
    return 'light';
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
      if (rawNotes && typeof rawNotes === 'object') {
        notesCount = Object.values(rawNotes).filter((v) => {
          if (!v) return false;
          if (typeof v === 'string') return v.trim().length > 0;
          return String(v.text || v.body || v.content || '').trim().length > 0;
        }).length;
      }
    } catch (_) {}

    try {
      const bms = JSON.parse(localStorage.getItem('bsfa_bookmarks_v1') || localStorage.getItem('bsfa_bookmarks') || '[]');
      if (Array.isArray(bms)) favCount = bms.length;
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

    return { notesCount, favCount, streak, qtDoneToday };
  }

  function pickQtEntry(data, todayKey) {
    if (!data || !data.entries || typeof data.entries !== 'object') return null;
    if (data.entries[todayKey]) return data.entries[todayKey];
    const keys = Object.keys(data.entries).sort();
    if (!keys.length) return null;
    return data.entries[keys[keys.length - 1]];
  }

  async function ensureQtData() {
    if (qtLoading || (qtDataCache.living_life && qtDataCache.maeil)) return;
    qtLoading = true;
    try {
      const [llRes, mRes] = await Promise.allSettled([
        fetch('./data/living_life.json').then((r) => (r.ok ? r.json() : null)),
        fetch('./data/maeil_bible.json').then((r) => (r.ok ? r.json() : null))
      ]);
      if (llRes.status === 'fulfilled' && llRes.value) qtDataCache.living_life = llRes.value;
      if (mRes.status === 'fulfilled' && mRes.value) qtDataCache.maeil = mRes.value;
    } catch (_) {}
    qtLoading = false;
    renderAll();
  }

  function syncReaderState() {
    const reader = document.getElementById('view-reader');
    const inReader = Boolean(reader && !reader.classList.contains('hidden'));
    document.body.classList.toggle('bsfa-in-reader', inReader);
  }

  function setTab(tab) {
    const next = VALID_TABS.includes(tab) ? tab : 'today';
    activeTab = next;
    document.body.setAttribute('data-v1-tab', next);

    // If switching tabs while inside Reader, return to library/shell cleanly
    const reader = document.getElementById('view-reader');
    if (reader && !reader.classList.contains('hidden')) {
      const backBtn = document.getElementById('btn-back-library');
      if (backBtn) backBtn.click();
      reader.classList.add('hidden');
      const lib = document.getElementById('view-library');
      if (lib) lib.classList.remove('hidden');
      syncReaderState();
    }

    document.querySelectorAll('[data-v1-nav]').forEach((btn) => {
      const isAct = btn.getAttribute('data-v1-nav') === next;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-current', isAct ? 'page' : 'false');
    });

    document.querySelectorAll('.bsfa-v1-screen').forEach((el) => {
      el.classList.remove('is-active');
    });
    if (next === 'today') document.getElementById('bsfa-v1-today')?.classList.add('is-active');
    if (next === 'study') document.getElementById('bsfa-v1-study-bar')?.classList.add('is-active');
    if (next === 'journal') document.getElementById('bsfa-v1-journal')?.classList.add('is-active');
    if (next === 'more') document.getElementById('bsfa-v1-more')?.classList.add('is-active');

    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderAll() {
    const lang = getLang();
    const theme = getTheme();
    const plan = getActivePlan();
    const t = I18N[lang];
    const counts = computeCounts();

    // Topbar & rail labels
    setText('bsfa-v1-topbar-title', t.titles[activeTab] || t.titles.today);
    setText('bsfa-v1-lang-btn', t.langToggleBtn);
    setText('bsfa-v1-rail-brand-sub', t.brandSub);
    setText('bsfa-v1-rail-search-lbl', t.search);
    setText('bsfa-v1-rail-lang-btn', lang === 'km' ? '한 / EN' : 'EN / 한');
    setText('bsfa-v1-rail-theme-btn', theme === 'dark' ? t.themeDark : (theme === 'sepia' ? t.themeSepia : t.themeLight));

    VALID_TABS.forEach((key) => {
      setText(`bsfa-v1-nav-lbl-${key}`, t.nav[key]);
    });

    // Today screen
    setText('bsfa-today-eyebrow', formatDateEyebrow(lang));
    setText('bsfa-today-greeting', getGreeting(lang));
    setText('bsfa-qt-pill-living', t.qtLiving);
    setText('bsfa-qt-pill-maeil', t.qtMaeil);
    document.getElementById('bsfa-qt-pill-living')?.classList.toggle('is-active', plan === 'living_life');
    document.getElementById('bsfa-qt-pill-maeil')?.classList.toggle('is-active', plan === 'maeil');
    setText('bsfa-qt-kicker', t.qtKicker);

    const badge = document.getElementById('bsfa-qt-badge');
    if (badge) {
      if (counts.qtDoneToday) {
        badge.textContent = counts.streak > 1 ? `✓ ${t.qtDoneBadge} · ${counts.streak}${t.streakSuffix}` : `✓ ${t.qtDoneBadge}`;
        badge.classList.remove('hidden');
      } else if (counts.streak > 0) {
        badge.textContent = `🔥 ${counts.streak}${t.streakSuffix}`;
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
    if (lastRead && (lastRead.title || lastRead.id)) {
      setText('bsfa-continue-title', lastRead.title || lastRead.id);
      setText('bsfa-continue-sub', lastRead.ref || lastRead.book || '');
      setText('bsfa-continue-study-btn', t.continueStudyCta);
    } else {
      setText('bsfa-continue-title', t.continueWelcomeTitle);
      setText('bsfa-continue-sub', t.continueWelcomeSub);
      setText('bsfa-continue-study-btn', t.continueStartCta);
    }
    if (bibleChip) {
      if (lastBible && lastBible.bookOrder && lastBible.chapter) {
        const bName = lang === 'km'
          ? (lastBible.bookKo || lastBible.bookName || `#${lastBible.bookOrder}`)
          : (lastBible.bookEn || lastBible.bookName || `#${lastBible.bookOrder}`);
        bibleChip.textContent = `${t.continueBiblePrefix}${bName} ${lastBible.chapter}`;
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
    setText('bsfa-browse-all-btn', t.browseAllBooks);

    // Study bar
    setText('bsfa-study-tab-lib', t.studyLibTab);
    setText('bsfa-study-tab-bible', t.studyBibleTab);

    // Journal cards
    setText('bsfa-journal-notes-stat', `${counts.notesCount}${t.countNotes}`);
    setText('bsfa-journal-notes-title', t.journalNotes);
    setText('bsfa-journal-notes-sub', t.journalNotesSub);
    setText('bsfa-journal-favs-stat', `${counts.favCount}${t.countFavs}`);
    setText('bsfa-journal-favs-title', t.journalFavs);
    setText('bsfa-journal-favs-sub', t.journalFavsSub);
    setText('bsfa-journal-prog-stat', `${counts.streak}${t.countStreak}`);
    setText('bsfa-journal-prog-title', t.journalProg);
    setText('bsfa-journal-prog-sub', t.journalProgSub);

    // More tab
    setText('bsfa-more-lbl-display', t.moreGroupDisplay);
    setText('bsfa-more-lbl-theme', t.moreTheme);
    setText('bsfa-more-theme-light', t.themeLight);
    setText('bsfa-more-theme-sepia', t.themeSepia);
    setText('bsfa-more-theme-dark', t.themeDark);
    document.querySelectorAll('[data-v1-theme]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-v1-theme') === theme);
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
  }

  function applyTheme(nextTheme) {
    if (typeof state !== 'undefined' && state) state.theme = nextTheme;
    try { localStorage.setItem('bsfa_theme', nextTheme); } catch (_) {}
    if (typeof applyThemeAndFont === 'function') {
      applyThemeAndFont();
    } else {
      document.documentElement.setAttribute('data-theme', nextTheme);
    }
    renderAll();
  }

  function toggleLang() {
    const next = getLang() === 'km' ? 'em' : 'km';
    setLang(next);
  }

  function setLang(target) {
    if (target !== 'km' && target !== 'em') return;
    if (typeof switchLanguageInstant === 'function') {
      switchLanguageInstant(target);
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
    const legacyPill = document.getElementById(plan === 'living_life' ? 'topbar-qt-pill-ll' : 'topbar-qt-pill-maeil');
    if (legacyPill) legacyPill.click();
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
          const canon = String(lastRead.id).replace(/^(?:km|em)-/i, '').toLowerCase();
          match = studies.find((s) => s.id === lastRead.id || s.id.replace(/^(?:km|em)-/i, '').toLowerCase() === canon);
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
    if (typeof state !== 'undefined' && state && state.currentStudy) {
      document.getElementById('btn-worship-mode')?.click();
      return;
    }
    // Load lastRead, Today's Q.T., or Genesis 1 before opening the presenter modal
    await launchContinueStudy();
    setTimeout(() => {
      document.getElementById('btn-worship-mode')?.click();
    }, 180);
  }

  function bind() {
    // 4-Tab Nav
    document.querySelectorAll('[data-v1-nav]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-v1-nav')));
    });

    // Topbar & Rail actions
    document.getElementById('bsfa-v1-search-btn')?.addEventListener('click', () => {
      document.getElementById('btn-global-search')?.click();
    });
    document.getElementById('bsfa-v1-rail-search-btn')?.addEventListener('click', () => {
      document.getElementById('btn-global-search')?.click();
    });
    document.getElementById('bsfa-v1-lang-btn')?.addEventListener('click', toggleLang);
    document.getElementById('bsfa-v1-rail-lang-btn')?.addEventListener('click', toggleLang);
    document.getElementById('bsfa-v1-rail-theme-btn')?.addEventListener('click', () => {
      const order = ['light', 'sepia', 'dark'];
      const next = order[(order.indexOf(getTheme()) + 1) % order.length];
      applyTheme(next);
    });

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

    // Journal cards
    document.getElementById('bsfa-journal-notes-card')?.addEventListener('click', () => {
      if (typeof openNotesDrawer === 'function') openNotesDrawer();
      else document.getElementById('btn-fab-notes')?.click();
    });
    document.getElementById('bsfa-journal-favs-card')?.addEventListener('click', () => {
      setTab('study');
      document.getElementById('left-nav-favorites')?.click();
    });
    document.getElementById('bsfa-journal-prog-card')?.addEventListener('click', () => {
      document.getElementById('left-nav-progress')?.click();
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
    document.getElementById('bsfa-more-noti-btn')?.addEventListener('click', () => {
      document.getElementById('btn-noti-toggle')?.click();
    });
    document.getElementById('bsfa-more-tips-btn')?.addEventListener('click', () => {
      document.getElementById('left-nav-tips')?.click();
    });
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

    // Observe language / theme / contrast changes on <html>
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => renderAll()).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-lang', 'data-theme', 'data-contrast']
      });
    }

    window.addEventListener('bsfa:langchange', () => renderAll());
    window.addEventListener('storage', () => renderAll());
  }

  function init() {
    document.body.classList.add('bsfa-v1-shell');
    bind();
    syncReaderState();
    setTab('today');
    ensureQtData();
  }

  window.BSFA_Shell = {
    setTab,
    refresh: renderAll,
    openFamilyWorshipFromHome
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
