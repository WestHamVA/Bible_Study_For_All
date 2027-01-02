    // =========================================================================
    // 1. Canonical 66-Book Metadata & Section Grouping
    // =========================================================================
    const BIBLE_BOOKS = [
      // Old Testament (1..39)
      { order: 1,  t: 'OT', secEn: 'Law', secKo: '모세오경', en: 'Genesis', ko: '창세기' },
      { order: 2,  t: 'OT', secEn: 'Law', secKo: '모세오경', en: 'Exodus', ko: '출애굽기' },
      { order: 3,  t: 'OT', secEn: 'Law', secKo: '모세오경', en: 'Leviticus', ko: '레위기' },
      { order: 4,  t: 'OT', secEn: 'Law', secKo: '모세오경', en: 'Numbers', ko: '민수기' },
      { order: 5,  t: 'OT', secEn: 'Law', secKo: '모세오경', en: 'Deuteronomy', ko: '신명기' },
      { order: 6,  t: 'OT', secEn: 'History', secKo: '역사서', en: 'Joshua', ko: '여호수아' },
      { order: 7,  t: 'OT', secEn: 'History', secKo: '역사서', en: 'Judges', ko: '사사기' },
      { order: 8,  t: 'OT', secEn: 'History', secKo: '역사서', en: 'Ruth', ko: '룻기' },
      { order: 9,  t: 'OT', secEn: 'History', secKo: '역사서', en: '1 Samuel', ko: '사무엘상' },
      { order: 10, t: 'OT', secEn: 'History', secKo: '역사서', en: '2 Samuel', ko: '사무엘하' },
      { order: 11, t: 'OT', secEn: 'History', secKo: '역사서', en: '1 Kings', ko: '열왕기상' },
      { order: 12, t: 'OT', secEn: 'History', secKo: '역사서', en: '2 Kings', ko: '열왕기하' },
      { order: 13, t: 'OT', secEn: 'History', secKo: '역사서', en: '1 Chronicles', ko: '역대상' },
      { order: 14, t: 'OT', secEn: 'History', secKo: '역사서', en: '2 Chronicles', ko: '역대하' },
      { order: 15, t: 'OT', secEn: 'History', secKo: '역사서', en: 'Ezra', ko: '에스라' },
      { order: 16, t: 'OT', secEn: 'History', secKo: '역사서', en: 'Nehemiah', ko: '느헤미야' },
      { order: 17, t: 'OT', secEn: 'History', secKo: '역사서', en: 'Esther', ko: '에스더' },
      { order: 18, t: 'OT', secEn: 'Wisdom', secKo: '시가서', en: 'Job', ko: '욥기' },
      { order: 19, t: 'OT', secEn: 'Wisdom', secKo: '시가서', en: 'Psalms', ko: '시편' },
      { order: 20, t: 'OT', secEn: 'Wisdom', secKo: '시가서', en: 'Proverbs', ko: '잠언' },
      { order: 21, t: 'OT', secEn: 'Wisdom', secKo: '시가서', en: 'Ecclesiastes', ko: '전도서' },
      { order: 22, t: 'OT', secEn: 'Wisdom', secKo: '시가서', en: 'Song of Solomon', ko: '아가' },
      { order: 23, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Isaiah', ko: '이사야' },
      { order: 24, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Jeremiah', ko: '예레미야' },
      { order: 25, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Lamentations', ko: '예레미야애가' },
      { order: 26, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Ezekiel', ko: '에스겔' },
      { order: 27, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Daniel', ko: '다니엘' },
      { order: 28, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Hosea', ko: '호세아' },
      { order: 29, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Joel', ko: '요엘' },
      { order: 30, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Amos', ko: '아모스' },
      { order: 31, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Obadiah', ko: '오바댜' },
      { order: 32, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Jonah', ko: '요나' },
      { order: 33, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Micah', ko: '미가' },
      { order: 34, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Nahum', ko: '나훔' },
      { order: 35, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Habakkuk', ko: '하박국' },
      { order: 36, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Zephaniah', ko: '스바냐' },
      { order: 37, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Haggai', ko: '학개' },
      { order: 38, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Zechariah', ko: '스가랴' },
      { order: 39, t: 'OT', secEn: 'Prophets', secKo: '선지서', en: 'Malachi', ko: '말라기' },
      // New Testament (40..66)
      { order: 40, t: 'NT', secEn: 'Gospels & Acts', secKo: '복음서 · 사도행전', en: 'Matthew', ko: '마태복음' },
      { order: 41, t: 'NT', secEn: 'Gospels & Acts', secKo: '복음서 · 사도행전', en: 'Mark', ko: '마가복음' },
      { order: 42, t: 'NT', secEn: 'Gospels & Acts', secKo: '복음서 · 사도행전', en: 'Luke', ko: '누가복음' },
      { order: 43, t: 'NT', secEn: 'Gospels & Acts', secKo: '복음서 · 사도행전', en: 'John', ko: '요한복음' },
      { order: 44, t: 'NT', secEn: 'Gospels & Acts', secKo: '복음서 · 사도행전', en: 'Acts', ko: '사도행전' },
      { order: 45, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Romans', ko: '로마서' },
      { order: 46, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '1 Corinthians', ko: '고린도전서' },
      { order: 47, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '2 Corinthians', ko: '고린도후서' },
      { order: 48, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Galatians', ko: '갈라디아서' },
      { order: 49, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Ephesians', ko: '에베소서' },
      { order: 50, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Philippians', ko: '빌립보서' },
      { order: 51, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Colossians', ko: '골로새서' },
      { order: 52, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '1 Thessalonians', ko: '데살로니가전서' },
      { order: 53, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '2 Thessalonians', ko: '데살로니가후서' },
      { order: 54, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '1 Timothy', ko: '디모데전서' },
      { order: 55, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: '2 Timothy', ko: '디모데후서' },
      { order: 56, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Titus', ko: '디도서' },
      { order: 57, t: 'NT', secEn: 'Pauline Epistles', secKo: '바울서신', en: 'Philemon', ko: '빌레몬서' },
      { order: 58, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: 'Hebrews', ko: '히브리서' },
      { order: 59, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: 'James', ko: '야고보서' },
      { order: 60, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: '1 Peter', ko: '베드로전서' },
      { order: 61, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: '2 Peter', ko: '베드로후서' },
      { order: 62, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: '1 John', ko: '요한일서' },
      { order: 63, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: '2 John', ko: '요한이서' },
      { order: 64, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: '3 John', ko: '요한삼서' },
      { order: 65, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: 'Jude', ko: '유다서' },
      { order: 66, t: 'NT', secEn: 'General Epistles & Prophecy', secKo: '일반서신 · 계시록', en: 'Revelation', ko: '요한계시록' }
    ];

    const BOOK_BY_ORDER = new Map(BIBLE_BOOKS.map(b => [b.order, b]));

    const UI_TEXT = {
      em: {
        sub: 'Family Worship Guide',
        searchPlaceholder: 'Search book, chapter, or verse (e.g. Genesis 15, Rom 8)...',
        ot: 'Old Testament',
        nt: 'New Testament',
        modes: { full: 'Full Book', chapter: 'Chapter', disect: 'Verse-by-Verse' },
        continueReading: 'Continue Reading',
        books: 'Books',
        chapterLabel: 'Chapter',
        guides: 'guides',
        leaderTitle: "Leader's Commentary & Answers",
        leaderHiddenMsg: 'Hidden by default so families can discuss questions first.',
        revealBtn: 'Reveal Answers',
        hideBtn: 'Hide Answers',
        peekBtn: 'Hold to Peek',
        noResults: 'No matching study guides found.',
        bookmarksEmpty: 'No saved favorites yet. Tap ⋯ → ☆ Save at the top right while reading to add a study.',
        copied: 'Share link copied!',
        saved: 'Saved to bookmarks',
        removed: 'Removed from bookmarks'
      },
      km: {
        sub: '가족 예배 가이드',
        searchPlaceholder: '성경 책, 장, 절 검색 (예: 창세기 15, 시편 23)...',
        ot: '구약성경',
        nt: '신약성경',
        modes: { full: '권별 전체', chapter: '장별 묵상', disect: '절별 깊이보기' },
        continueReading: '이어서 읽기',
        books: '성경 목록',
        chapterLabel: '장',
        guides: '개 가이드',
        leaderTitle: '리더용 해설 및 정답',
        leaderHiddenMsg: '가족이 먼저 질문에 대해 나눈 뒤 정답을 확인하세요.',
        revealBtn: '해설 보기',
        hideBtn: '해설 숨기기',
        peekBtn: '꾹 눌러 미리보기',
        noResults: '일치하는 성경 공부 가이드가 없습니다.',
        bookmarksEmpty: '저장된 즐겨찾기가 없습니다. 공과 읽기 화면 오른쪽 위 ⋯ 메뉴에서 ☆ 저장을 눌러 추가하세요.',
        copied: '공유 링크가 복사되었습니다!',
        saved: '즐겨찾기에 저장되었습니다',
        removed: '즐겨찾기에서 제거되었습니다'
      }
    };

    // =========================================================================
    // 2. State & Persistence
    // =========================================================================
    const state = {
      lang: (function detectInitialLang() {
        try {
          const saved = localStorage.getItem('bsfa_lang');
          if (saved === 'km' || saved === 'em') return saved;
        } catch (_) {}
        const navLang = (typeof navigator !== 'undefined' && (navigator.language || (Array.isArray(navigator.languages) && navigator.languages[0]) || '')) || '';
        return String(navLang).trim().toLowerCase().startsWith('ko') ? 'km' : 'em';
      })(),
      mode: localStorage.getItem('bsfa_mode') || 'disect',
      testament: 'OT',
      selectedBookOrder: null,
      showBookmarksOnly: false,
      activeQtPlan: localStorage.getItem('bsfa_qt_plan') || 'living_life',
      showLivingLifeHub: false,
      qtSession: null,
      searchQuery: '',
      theme: localStorage.getItem('bsfa_theme') || 'light',
      fontSize: Number(localStorage.getItem('bsfa_fontSize')) || 18,
      bookmarks: new Set(JSON.parse(localStorage.getItem('bsfa_bookmarks') || '[]')),
      lastRead: JSON.parse(localStorage.getItem('bsfa_lastRead') || 'null'),
      studiesByLang: { km: null, em: null },
      fullManifestLoaded: false,
      studyCache: new Map(),
      currentStudy: null,
      currentList: [],
      leaderRevealed: false
    };

    // v1.0.0 Bookmark Custom Sections (Folders) — companion to bsfa_bookmarks
    const BM_SECTIONS_KEY = 'bsfa_bookmark_sections_v1';
    function loadBookmarkSections() {
      try {
        const raw = JSON.parse(localStorage.getItem(BM_SECTIONS_KEY) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            map: (raw.map && typeof raw.map === 'object') ? { ...raw.map } : {},
            sections: Array.isArray(raw.sections) ? raw.sections.map(s => String(s || '').trim()).filter(Boolean) : []
          };
        }
      } catch (_) {}
      return { map: {}, sections: [] };
    }
    function saveBookmarkSections(data) {
      try {
        const cleanSections = Array.from(new Set((data.sections || []).map(s => String(s || '').trim()).filter(Boolean)));
        localStorage.setItem(BM_SECTIONS_KEY, JSON.stringify({ map: data.map || {}, sections: cleanSections }));
      } catch (_) {}
    }
    function syncLibFavToggleBtn() {
      const btn = document.getElementById('btn-lib-fav-toggle');
      if (!btn) return;
      const isKo = state.lang === 'km';
      const cnt = state.bookmarks ? state.bookmarks.size : 0;
      btn.classList.toggle('active', !!state.showBookmarksOnly);
      btn.setAttribute('aria-pressed', state.showBookmarksOnly ? 'true' : 'false');
      const starEl = btn.querySelector('.lib-fav-star');
      if (starEl) starEl.textContent = state.showBookmarksOnly ? '★' : '☆';
      const lbl = document.getElementById('lbl-lib-fav-toggle');
      if (lbl) {
        const base = isKo ? '즐겨찾기' : 'Favorites';
        lbl.textContent = cnt > 0 ? `${base} (${cnt})` : base;
      }
    }
    let _bmModalStudyId = null;
    function closeBookmarkSectionModal() {
      _bmModalStudyId = null;
      document.getElementById('bsfa-bm-section-modal')?.classList.add('hidden');
    }
    function openBookmarkSectionModal(studyId, opts) {
      if (!studyId) return;
      _bmModalStudyId = studyId;
      const isKo = state.lang === 'km';
      const modal = document.getElementById('bsfa-bm-section-modal');
      if (!modal) return;
      const data = loadBookmarkSections();
      const currentSec = String(data.map[studyId] || '');
      const titleEl = document.getElementById('lbl-bm-sec-title');
      const studyEl = document.getElementById('lbl-bm-sec-study');
      const chipsEl = document.getElementById('bsfa-bm-sec-chips');
      const inputEl = document.getElementById('bsfa-bm-sec-input');
      const addBtn = document.getElementById('btn-bm-sec-add');
      const remBtn = document.getElementById('btn-bm-sec-remove');
      const doneBtn = document.getElementById('btn-bm-sec-done');
      if (titleEl) titleEl.textContent = isKo ? '☆ 즐겨찾기 섹션 선택' : '☆ Favorite Section';
      if (studyEl) studyEl.textContent = (opts && opts.label) ? opts.label : '';
      if (inputEl) {
        inputEl.value = '';
        inputEl.placeholder = isKo ? '새 섹션 이름 (예: 복음, 믿음, 은혜)' : 'New section (e.g., Gospel, Faith, Grace)';
      }
      if (addBtn) addBtn.textContent = isKo ? '추가' : 'Add';
      if (remBtn) {
        remBtn.textContent = isKo ? '즐겨찾기 해제' : 'Remove';
        remBtn.classList.toggle('hidden', !state.bookmarks.has(studyId));
      }
      if (doneBtn) doneBtn.textContent = isKo ? '완료' : 'Done';

      const renderChips = () => {
        if (!chipsEl) return;
        const d = loadBookmarkSections();
        const cur = String(d.map[studyId] || '');
        const list = [''].concat(d.sections);
        chipsEl.innerHTML = '';
        list.forEach((sec) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'bsfa-bm-sec-chip' + (cur === sec ? ' is-selected' : '');
          b.textContent = sec || (isKo ? '미분류' : 'Uncategorized');
          b.onclick = () => {
            const next = loadBookmarkSections();
            if (sec) next.map[studyId] = sec;
            else delete next.map[studyId];
            saveBookmarkSections(next);
            if (!state.bookmarks.has(studyId)) {
              state.bookmarks.add(studyId);
              localStorage.setItem('bsfa_bookmarks', JSON.stringify([...state.bookmarks]));
            }
            renderChips();
            syncLibFavToggleBtn();
            updateDockState();
            if (state.showBookmarksOnly) renderLibrary();
          };
          chipsEl.appendChild(b);
        });
      };
      renderChips();
      modal.classList.remove('hidden');

      if (addBtn) {
        addBtn.onclick = () => {
          const name = String(inputEl?.value || '').trim().slice(0, 24);
          if (!name) return;
          const next = loadBookmarkSections();
          if (!next.sections.includes(name)) next.sections.push(name);
          next.map[studyId] = name;
          saveBookmarkSections(next);
          if (!state.bookmarks.has(studyId)) {
            state.bookmarks.add(studyId);
            localStorage.setItem('bsfa_bookmarks', JSON.stringify([...state.bookmarks]));
          }
          if (inputEl) inputEl.value = '';
          renderChips();
          syncLibFavToggleBtn();
          updateDockState();
          if (state.showBookmarksOnly) renderLibrary();
        };
      }
      if (inputEl) {
        inputEl.onkeydown = (e) => {
          if (e.key === 'Enter') { e.preventDefault(); addBtn?.click(); }
        };
      }
      if (remBtn) {
        remBtn.onclick = () => {
          state.bookmarks.delete(studyId);
          localStorage.setItem('bsfa_bookmarks', JSON.stringify([...state.bookmarks]));
          const next = loadBookmarkSections();
          delete next.map[studyId];
          saveBookmarkSections(next);
          closeBookmarkSectionModal();
          applyThemeAndFont();
          updateDockState();
          if (state.showBookmarksOnly) renderLibrary();
          showToast(UI_TEXT[state.lang].removed);
        };
      }
      if (doneBtn) doneBtn.onclick = closeBookmarkSectionModal;
      const closeBtn = document.getElementById('btn-close-bm-sec-modal');
      if (closeBtn) closeBtn.onclick = closeBookmarkSectionModal;
      modal.onclick = (e) => { if (e.target === modal) closeBookmarkSectionModal(); };
    }
    window.bsfaOpenBookmarkSectionModal = openBookmarkSectionModal;

    // =========================================================================
    // 3. Debug-Team Single-Verse Disect Sorting Fix
    // =========================================================================
    function parseVerseRanges(study) {
      const vr = String((study && study.verseRange) || '').trim();
      const fallbackCh = Number((study && study.chapter) || 0);
      if (!vr) {
        return [{ chapter: fallbackCh, start: 0, end: 0 }];
      }
      const out = [];
      let curCh = fallbackCh;
      const segments = vr.split(/\s*,\s*/);
      for (const seg of segments) {
        if (!seg) continue;
        // Cross-chapter range e.g. "3:16-4:1" or "6:14~7:1"
        const cross = seg.match(/^(\d+):(\d+)\s*[-~]\s*(\d+):(\d+)$/);
        if (cross) {
          const c1 = Number(cross[1]), v1 = Number(cross[2]);
          const c2 = Number(cross[3]), v2 = Number(cross[4]);
          curCh = c2;
          if (c2 > c1) {
            out.push({ chapter: c1, start: v1, end: 999 });
            for (let c = c1 + 1; c < c2; c++) out.push({ chapter: c, start: 1, end: 999 });
            out.push({ chapter: c2, start: 1, end: v2 });
          } else {
            out.push({ chapter: c1, start: v1, end: Math.max(v1, v2) });
          }
          continue;
        }
        // Same-chapter range with explicit chapter e.g. "38:1-8"
        const chRange = seg.match(/^(\d+):(\d+)\s*[-~]\s*(\d+)$/);
        if (chRange) {
          curCh = Number(chRange[1]);
          out.push({ chapter: curCh, start: Number(chRange[2]), end: Number(chRange[3]) });
          continue;
        }
        // Single verse with explicit chapter e.g. "15:6"
        const chSingle = seg.match(/^(\d+):(\d+)$/);
        if (chSingle) {
          curCh = Number(chSingle[1]);
          out.push({ chapter: curCh, start: Number(chSingle[2]), end: Number(chSingle[2]) });
          continue;
        }
        // Continuation verse range e.g. "21-22" after "38:1-8,"
        const contRange = seg.match(/^(\d+)\s*[-~]\s*(\d+)$/);
        if (contRange && curCh > 0) {
          out.push({ chapter: curCh, start: Number(contRange[1]), end: Number(contRange[2]) });
          continue;
        }
        // Continuation single verse e.g. "21"
        const contSingle = seg.match(/^(\d+)$/);
        if (contSingle) {
          const n = Number(contSingle[1]);
          out.push({ chapter: curCh || n, start: n, end: n });
        }
      }
      if (out.length) return out;
      return [{ chapter: fallbackCh, start: 0, end: 0 }];
    }

    function parseVerseTuple(study) {
      const bookOrder = Number(study.bookOrder) || 999;
      const ranges = parseVerseRanges(study);
      const first = ranges[0] || { chapter: Number(study.chapter) || 0, start: 0, end: 0 };
      return [bookOrder, first.chapter, first.start, first.end];
    }

    const BIBLE_BOOK_ABBR = {
      1:{ko:'창',en:'Gen'}, 2:{ko:'출',en:'Exod'}, 3:{ko:'레',en:'Lev'}, 4:{ko:'민',en:'Num'}, 5:{ko:'신',en:'Deut'},
      6:{ko:'수',en:'Josh'}, 7:{ko:'삿',en:'Judg'}, 8:{ko:'룻',en:'Ruth'}, 9:{ko:'삼상',en:'1 Sam'}, 10:{ko:'삼하',en:'2 Sam'},
      11:{ko:'왕상',en:'1 Kgs'}, 12:{ko:'왕하',en:'2 Kgs'}, 13:{ko:'대상',en:'1 Chr'}, 14:{ko:'대하',en:'2 Chr'},
      15:{ko:'스',en:'Ezra'}, 16:{ko:'느',en:'Neh'}, 17:{ko:'에',en:'Esth'}, 18:{ko:'욥',en:'Job'}, 19:{ko:'시',en:'Ps'},
      20:{ko:'잠',en:'Prov'}, 21:{ko:'전',en:'Eccl'}, 22:{ko:'아',en:'Song'}, 23:{ko:'사',en:'Isa'}, 24:{ko:'렘',en:'Jer'},
      25:{ko:'애',en:'Lam'}, 26:{ko:'겔',en:'Ezek'}, 27:{ko:'단',en:'Dan'}, 28:{ko:'호',en:'Hos'}, 29:{ko:'욜',en:'Joel'},
      30:{ko:'암',en:'Amos'}, 31:{ko:'옵',en:'Obad'}, 32:{ko:'욘',en:'Jonah'}, 33:{ko:'미',en:'Mic'}, 34:{ko:'나',en:'Nah'},
      35:{ko:'합',en:'Hab'}, 36:{ko:'습',en:'Zeph'}, 37:{ko:'학',en:'Hag'}, 38:{ko:'슥',en:'Zech'}, 39:{ko:'말',en:'Mal'},
      40:{ko:'마',en:'Matt'}, 41:{ko:'막',en:'Mark'}, 42:{ko:'눅',en:'Luke'}, 43:{ko:'요',en:'John'}, 44:{ko:'행',en:'Acts'},
      45:{ko:'롬',en:'Rom'}, 46:{ko:'고전',en:'1 Cor'}, 47:{ko:'고후',en:'2 Cor'}, 48:{ko:'갈',en:'Gal'}, 49:{ko:'엡',en:'Eph'},
      50:{ko:'빌',en:'Phil'}, 51:{ko:'골',en:'Col'}, 52:{ko:'살전',en:'1 Thess'}, 53:{ko:'살후',en:'2 Thess'},
      54:{ko:'딤전',en:'1 Tim'}, 55:{ko:'딤후',en:'2 Tim'}, 56:{ko:'딛',en:'Titus'}, 57:{ko:'몬',en:'Phlm'},
      58:{ko:'히',en:'Heb'}, 59:{ko:'약',en:'Jas'}, 60:{ko:'벧전',en:'1 Pet'}, 61:{ko:'벧후',en:'2 Pet'},
      62:{ko:'요일',en:'1 John'}, 63:{ko:'요이',en:'2 John'}, 64:{ko:'요삼',en:'3 John'}, 65:{ko:'유',en:'Jude'}, 66:{ko:'계',en:'Rev'}
    };

    function formatQtPartLabel(study, langOverride) {
      if (!study) return '';
      const lang = langOverride || state.lang || 'km';
      const isKo = lang === 'km';
      const order = Number(study.bookOrder || 0);
      const abbrObj = BIBLE_BOOK_ABBR[order];
      const bookMeta = BIBLE_BOOKS.find(b => b.order === order);
      const abbr = abbrObj ? (isKo ? abbrObj.ko : abbrObj.en) : (bookMeta ? (isKo ? bookMeta.ko : bookMeta.en) : (study.book || ''));
      const mode = (study.mode || '').toLowerCase();
      const tup = parseVerseTuple(study);
      const ch = tup[1] || Number(study.chapter || 0);
      const sStart = tup[2] || 0;
      const sEnd = tup[3] || sStart;
      if (mode === 'disect') {
        const rawVr = String(study.verseRange || '').trim();
        if (rawVr && (rawVr.includes(',') || /\d+:\d+\s*[-~]\s*\d+:\d+/.test(rawVr))) {
          return `${abbr} ${isKo ? rawVr.replace(/-/g, '~') : rawVr.replace(/~/g, '-')}`;
        }
        if (ch > 0 && sStart > 0) {
          if (sEnd > sStart) return `${abbr} ${ch}:${sStart}${isKo ? '~' : '-'}${sEnd}`;
          return `${abbr} ${ch}:${sStart}`;
        }
      }
      if (mode === 'chapter' && ch > 0) {
        return isKo ? `${abbr} ${ch}장` : `${abbr} ${ch}`;
      }
      if (mode === 'full') {
        return isKo ? `${abbr} 전체` : `${abbr} Full`;
      }
      return study.verseRange ? `${abbr} ${study.verseRange}` : (study.label || abbr);
    }

    function compareStudies(a, b) {
      const ta = parseVerseTuple(a);
      const tb = parseVerseTuple(b);
      for (let i = 0; i < 4; i++) {
        if (ta[i] !== tb[i]) return ta[i] - tb[i];
      }
      return String(a.label || '').localeCompare(String(b.label || ''));
    }

    // =========================================================================
    // 4. Dual-Manifest Loader (manifest_<lang>.json -> manifest.json -> Demo)
    // =========================================================================
    function normalizeManifestArray(raw) {
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.studies)) return raw.studies;
      if (raw && Array.isArray(raw.items)) return raw.items;
      return [];
    }

    const PROD_DATA_ORIGIN = 'https://biblestudyfor.me';
    const IS_NATIVE_CAPACITOR_HOST = !!(
      (typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
      (typeof window !== 'undefined' && window.location && window.location.protocol === 'capacitor:')
    );
    const IS_STAGING_DATA_HOST = /(?:^test\.|workers\.dev$|pages\.dev$|localhost$|127\.0\.0\.1$)/i.test(window.location.hostname);
    const SHOULD_MIRROR_PROD_DATA = IS_STAGING_DATA_HOST || IS_NATIVE_CAPACITOR_HOST;
    let ACTIVE_DATA_BASE = IS_NATIVE_CAPACITOR_HOST ? PROD_DATA_ORIGIN : '.';
    const NATIVE_DATA_CACHE_NAME = 'bsfa-native-data-v1';

    async function fetchJsonWithOfflineCache(url, fetchOpts) {
      try {
        const res = await fetch(url, fetchOpts || { cache: 'no-cache' });
        if (res && res.ok) {
          if (IS_NATIVE_CAPACITOR_HOST && typeof caches !== 'undefined') {
            caches.open(NATIVE_DATA_CACHE_NAME).then(c => c.put(url, res.clone())).catch(() => {});
          }
          return await res.json();
        }
      } catch (_) {}
      if (IS_NATIVE_CAPACITOR_HOST && typeof caches !== 'undefined') {
        try {
          const cached = await caches.match(url);
          if (cached && cached.ok) return await cached.json();
        } catch (_) {}
      }
      return null;
    }
    window.bsfaFetchJsonWithOfflineCache = fetchJsonWithOfflineCache;
    window.BSFA_IS_NATIVE_DATA_HOST = IS_NATIVE_CAPACITOR_HOST;

    async function loadLanguageCatalog(lang) {
      if (state.studiesByLang[lang]) return state.studiesByLang[lang];

      // 1) Try split per-language manifest first (live prod + offline cache on native apps)
      try {
        const raw = await fetchJsonWithOfflineCache(`${ACTIVE_DATA_BASE}/data/manifest_${lang}.json`, { cache: 'no-cache' });
        if (raw) {
          const data = normalizeManifestArray(raw);
          if (!SHOULD_MIRROR_PROD_DATA || data.length >= 50) {
            state.studiesByLang[lang] = data.sort(compareStudies);
            return state.studiesByLang[lang];
          }
        }
      } catch (_) {}

      // 2) Fallback to unified data/manifest.json (on staging or native with <50 starter files, mirror live prod catalog)
      if (!state.fullManifestLoaded) {
        let loadedAll = null;
        try {
          const raw = await fetchJsonWithOfflineCache(`${ACTIVE_DATA_BASE}/data/manifest.json`, { cache: 'no-cache' });
          if (raw) loadedAll = normalizeManifestArray(raw);
        } catch (_) {}

        if (SHOULD_MIRROR_PROD_DATA && (!loadedAll || loadedAll.length < 50)) {
          try {
            const prodRaw = await fetchJsonWithOfflineCache(`${PROD_DATA_ORIGIN}/data/manifest.json`, { cache: 'no-cache' });
            if (prodRaw) {
              const prodAll = normalizeManifestArray(prodRaw);
              if (prodAll.length >= 50) {
                ACTIVE_DATA_BASE = PROD_DATA_ORIGIN;
                loadedAll = prodAll;
              }
            }
          } catch (_) {}
        }

        // Offline first-launch fallback for native: read bundled starter manifest if prod unreachable
        if ((!loadedAll || !loadedAll.length) && ACTIVE_DATA_BASE !== '.') {
          try {
            const localRes = await fetch('./data/manifest.json', { cache: 'no-cache' });
            if (localRes.ok) {
              loadedAll = normalizeManifestArray(await localRes.json());
              if (loadedAll.length) ACTIVE_DATA_BASE = '.';
            }
          } catch (_) {}
        }

        if (loadedAll && loadedAll.length) {
          state.studiesByLang.km = loadedAll.filter(s => (s.lang || '').toLowerCase() === 'km').sort(compareStudies);
          state.studiesByLang.em = loadedAll.filter(s => (s.lang || '').toLowerCase() === 'em').sort(compareStudies);
          state.fullManifestLoaded = true;
          return state.studiesByLang[lang];
        }
      }

      // 3) Graceful demo fallback (if opened offline without /data)
      state.studiesByLang.km = getDemoStudies('km');
      state.studiesByLang.em = getDemoStudies('em');
      return state.studiesByLang[lang];
    }

    function getDemoStudies(lang) {
      if (lang === 'km') {
        return [
          { id: 'km-disect-genesis-15-1-5', lang: 'km', mode: 'disect', bookOrder: 1, book: '창세기', chapter: 15, verseRange: '15:1-5', label: '창세기 15:1-5' },
          { id: 'km-disect-genesis-15-6', lang: 'km', mode: 'disect', bookOrder: 1, book: '창세기', chapter: 15, verseRange: '15:6', label: '창세기 15:6' },
          { id: 'km-disect-genesis-15-7-21', lang: 'km', mode: 'disect', bookOrder: 1, book: '창세기', chapter: 15, verseRange: '15:7-21', label: '창세기 15:7-21' }
        ].sort(compareStudies);
      }
      return [
        { id: 'em-disect-genesis-15-1-5', lang: 'em', mode: 'disect', bookOrder: 1, book: 'Genesis', chapter: 15, verseRange: '15:1-5', label: 'Genesis 15:1-5' },
        { id: 'em-disect-genesis-15-6', lang: 'em', mode: 'disect', bookOrder: 1, book: 'Genesis', chapter: 15, verseRange: '15:6', label: 'Genesis 15:6' },
        { id: 'em-disect-genesis-15-7-21', lang: 'em', mode: 'disect', bookOrder: 1, book: 'Genesis', chapter: 15, verseRange: '15:7-21', label: 'Genesis 15:7-21' }
      ].sort(compareStudies);
    }

    async function fetchStudyHtml(study) {
      if (state.studyCache.has(study.id)) return state.studyCache.get(study.id);
      const studyPath = `/data/studies/${encodeURIComponent(study.id)}.json`;
      const bases = ACTIVE_DATA_BASE === PROD_DATA_ORIGIN ? [PROD_DATA_ORIGIN, '.'] : [ACTIVE_DATA_BASE, ...(SHOULD_MIRROR_PROD_DATA ? [PROD_DATA_ORIGIN] : [])];
      for (const base of bases) {
        try {
          const payload = await fetchJsonWithOfflineCache(`${base}${studyPath}`, { cache: 'default' });
          if (payload) {
            const html = payload.html || payload.content || payload.body || (payload.mainHtml ? payload.mainHtml + (payload.leaderHtml ? '\n<div data-bsfa-leader-split="1"></div>\n' + payload.leaderHtml : '') : '');
            if (html) {
              state.studyCache.set(study.id, html);
              return html;
            }
          }
        } catch (_) {}
      }
      const fallback = `<h2>Family Prayer</h2><p>Demo preview for <strong>${escapeHtml(study.label)}</strong>. Deploy to GitHub Pages to load all 10,384 synced guides.</p><div data-bsfa-leader-split="1"></div><h2>Leader's Commentary & Answers</h2><p>Single-verse sorting verified: 15:1-5 → 15:6 → 15:7-21.</p>`;
      state.studyCache.set(study.id, fallback);
      return fallback;
    }

    // =========================================================================
    // 5. Defensive HTML Sanitization, Mojibake Repair & Worship Card Styling
    // =========================================================================
    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
    }

    function repairMojibake(html) {
      return String(html || '')
        .replace(/ðŸ’¡/g, '💡')
        .replace(/ðŸ™ /g, '🙏')
        .replace(/ðŸ“–/g, '📖');
    }

    function balanceHtmlChunks(chunks) {
      const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
      const tagRe = /<\/?([a-z][a-z0-9]*)\b[^>]*\/?>/gi;
      const openStack = [];
      return chunks.map(chunk => {
        const prefix = openStack.map(item => item.open).join('');
        tagRe.lastIndex = 0;
        let m;
        while ((m = tagRe.exec(chunk)) !== null) {
          const full = m[0];
          const tag = m[1].toLowerCase();
          if (VOID_TAGS.has(tag) || full.endsWith('/>')) continue;
          if (full.startsWith('</')) {
            for (let i = openStack.length - 1; i >= 0; i--) {
              if (openStack[i].tag === tag) {
                openStack.splice(i);
                break;
              }
            }
          } else {
            openStack.push({ tag, open: full });
          }
        }
        const suffix = [...openStack].reverse().map(item => `</${item.tag}>`).join('');
        return prefix + chunk + suffix;
      });
    }

    function normalizeGluedParagraphs(doc) {
      const NUMBERED_LINE_RE = /^\s*(?:<(?:strong|b)\b[^>]*>)?\s*(?:Q\s*)?(\d{1,2})\.\s+/i;
      const MD_BULLET_RE = /^\s*[\*\-]\s{1,}(.+)$/;

      const copyParagraphAttrs = (src, dst) => {
        [...src.attributes].forEach(attr => {
          if (attr.name.toLowerCase() !== 'id') dst.setAttribute(attr.name, attr.value);
        });
      };

      // Pass 1 (Rule A): Split glued numbered lines inside <p> that do not already contain <br>
      Array.from(doc.body.querySelectorAll('p')).forEach(p => {
        if (!p.parentNode || p.querySelector('br')) return;
        const inner = p.innerHTML || '';
        if (!inner.includes('\n')) return;
        const lines = inner.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) return;

        const matched = [];
        lines.forEach((line, idx) => {
          const m = line.match(NUMBERED_LINE_RE);
          if (m) matched.push({ idx, num: parseInt(m[1], 10) });
        });
        if (matched.length < 2) return;

        let hasSequentialPair = false;
        for (let i = 0; i < matched.length - 1; i++) {
          if (matched[i + 1].num === matched[i].num + 1) {
            hasSequentialPair = true;
            break;
          }
        }
        if (!hasSequentialPair) return;

        const rawChunks = [];
        const firstIdx = matched[0].idx;
        if (firstIdx > 0) {
          rawChunks.push(lines.slice(0, firstIdx).join('\n'));
        }
        for (let i = 0; i < matched.length; i++) {
          const start = matched[i].idx;
          const end = i + 1 < matched.length ? matched[i + 1].idx : lines.length;
          rawChunks.push(lines.slice(start, end).join('\n'));
        }

        const balancedChunks = balanceHtmlChunks(rawChunks);
        const frag = doc.createDocumentFragment();
        balancedChunks.forEach(chunkHtml => {
          const newP = doc.createElement('p');
          copyParagraphAttrs(p, newP);
          newP.innerHTML = chunkHtml;
          frag.appendChild(newP);
        });
        p.replaceWith(frag);
      });

      // Pass 2 (Rule B): Convert raw Markdown bullets (\n* ... or \n- ...) inside <p> into <ul><li>
      Array.from(doc.body.querySelectorAll('p')).forEach(p => {
        if (!p.parentNode) return;
        const inner = p.innerHTML || '';
        if (!inner.includes('\n')) return;
        const lines = inner.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (!lines.length) return;

        const parsed = lines.map(line => {
          const m = line.match(MD_BULLET_RE);
          if (m && m[1].trim()) return { type: 'bullet', content: m[1].trim() };
          return { type: 'text', content: line };
        });
        if (!parsed.some(item => item.type === 'bullet')) return;

        const groups = [];
        parsed.forEach(item => {
          if (item.type === 'bullet') {
            if (!groups.length || groups[groups.length - 1].type !== 'list') {
              groups.push({ type: 'list', items: [] });
            }
            groups[groups.length - 1].items.push(item.content);
          } else {
            if (!groups.length || groups[groups.length - 1].type !== 'text') {
              groups.push({ type: 'text', lines: [] });
            }
            groups[groups.length - 1].lines.push(item.content);
          }
        });

        const flatChunks = [];
        groups.forEach(g => {
          if (g.type === 'text') flatChunks.push(g.lines.join('\n'));
          else g.items.forEach(it => flatChunks.push(it));
        });
        const balanced = balanceHtmlChunks(flatChunks);

        const frag = doc.createDocumentFragment();
        let cursor = 0;
        groups.forEach(g => {
          if (g.type === 'text') {
            const newP = doc.createElement('p');
            copyParagraphAttrs(p, newP);
            newP.innerHTML = balanced[cursor++];
            frag.appendChild(newP);
          } else {
            const ul = doc.createElement('ul');
            g.items.forEach(() => {
              const li = doc.createElement('li');
              li.innerHTML = balanced[cursor++];
              ul.appendChild(li);
            });
            frag.appendChild(ul);
          }
        });
        p.replaceWith(frag);
      });
    }

    function sanitizeHtml(rawHtml) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(repairMojibake(rawHtml), 'text/html');
      doc.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach(el => el.remove());
      doc.querySelectorAll('*').forEach(el => {
        [...el.attributes].forEach(attr => {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || (name === 'href' && attr.value.trim().toLowerCase().startsWith('javascript:'))) {
            el.removeAttribute(attr.name);
          }
        });
      });
      normalizeGluedParagraphs(doc);
      return doc.body;
    }

    function buildStructuredReader(rawHtml) {
      const body = sanitizeHtml(rawHtml);
      const mainNodes = [];
      const leaderNodes = [];
      let inLeader = false;

      [...body.childNodes].forEach(node => {
        if (!inLeader && node.nodeType === 1) {
          const tag = node.tagName.toLowerCase();
          const txt = (node.textContent || '').trim();
          if (node.hasAttribute('data-bsfa-leader-split')) {
            inLeader = true;
            return;
          }
          if (/^h[1-4]$/.test(tag) && /^\[?\s*(리더용\s*해설|리더\s*해설|Leader'?s?\s*(Commentary|Guide|Answers?))/i.test(txt)) {
            inLeader = true;
          } else if (tag === 'hr') {
            return; // Ignore decorative <hr/> dividers inside mainHtml so sections after Prayer stay visible!
          }
        }
        if (inLeader) leaderNodes.push(node);
        else mainNodes.push(node);
      });

      // v0.5.2: When leader commentary (해설) exists, remove redundant inline 힌트 / Hint: blocks from mainHtml
      if (leaderNodes.length > 0) {
        const HINT_BLOCK_RE = /^(?:\[\s*)?(?:힌트|Hint)\s*[:：\-\]]/i;
        for (let i = mainNodes.length - 1; i >= 0; i -= 1) {
          const n = mainNodes[i];
          if (n && n.nodeType === 1) {
            const t = (n.tagName || '').toLowerCase();
            if ((t === 'blockquote' || t === 'p') && HINT_BLOCK_RE.test((n.textContent || '').trim())) {
              mainNodes.splice(i, 1);
            }
          }
        }
      }

      const frag = document.createDocumentFragment();
      let currentCard = null;

      function classifyHeading(text) {
        if (/prayer|기도/i.test(text)) return 'card-prayer';
        if (/narrative|연결|흐름|배경/i.test(text)) return 'card-narrative';
        if (/critical|thinking|적용|성찰|생각/i.test(text)) return 'card-thinking';
        if (/question|질문|말씀/i.test(text)) return 'card-questions';
        return '';
      }

      // v1.2.1 Strip redundant leading study title headers ("Today's Worship - ...", duplicate <h1>)
      // and promote the clean theme subtitle into the single unified header
      let extractedThemeSubtitle = '';
      const filteredMainNodes = [];
      let passedLeadingTitles = false;
      for (const node of mainNodes) {
        if (!passedLeadingTitles) {
          if (node.nodeType === 3 && !(node.textContent || '').trim()) continue;
          if (node.nodeType === 1) {
            const tag = node.tagName;
            const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
            const isSectionHeading = /^(🙏\s*)?(가족\s*기도문|Family\s*Prayer|서사\s*연결|Narrative|핵심|Key|질문|Question|생각|Critical|적용|Application)/i.test(txt);
            const normTitle = (str) => (str || '').replace(/\s+/g, '').replace(/서(?=[0-9]+장)/g, '').replace(/[^0-9a-zA-Z가-힣]/g, '').toLowerCase();
            const curLabelNorm = normTitle(state.currentStudy?.label || '');
            const curBookBase = (state.currentStudy?.book || '').replace(/서$/, '');
            const curChNum = state.currentStudy?.chapter ? String(state.currentStudy.chapter) : '';
            const stripBookChPrefix = (str) => {
              let out = (str || '').replace(/^(가족예배|가정예배|오늘의\s*예배|장별\s*묵상|말씀\s*나눔|Family\s*Worship|Today'?s\s*Worship|Bible\s*Study)\s*[-–—:·|]?\s*/i, '').trim();
              if (state.currentStudy?.label) {
                const esc = state.currentStudy.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                out = out.replace(new RegExp('^' + esc + '\\s*[-–—:·|]?\\s*', 'i'), '').trim();
              }
              if (curBookBase && curChNum) {
                const escB = curBookBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                out = out.replace(new RegExp('^' + escB + '서?\\s*(?:제)?' + curChNum + '(?:장|편)?(?:\\s*\\([^)]*\\))?\\s*[-–—:·|]?\\s*', 'i'), '').trim();
              }
              return out;
            };
            const isDupBookChText = (str) => {
              if (!str) return true;
              const n = normTitle(str);
              if (curLabelNorm && (n === curLabelNorm || (n.includes(curLabelNorm) && str.length <= 55))) return true;
              if (curBookBase && curChNum) {
                const reExact = new RegExp('^(본문\\s*[:：]?\\s*)?' + curBookBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '서?\\s*(?:제)?' + curChNum + '(?:장|편)?(\\s*[:：-]\\s*[0-9~-]+절?)?$', 'i');
                if (reExact.test(str.trim())) return true;
              }
              return /^(Today'?s\s*Worship|오늘의\s*예배|가족예배|가정예배|Family\s*Worship|장별\s*묵상)$/i.test(str.trim());
            };
            if (tag === 'H1') {
              const cleanedTheme = stripBookChPrefix(txt);
              if (cleanedTheme && !isDupBookChText(cleanedTheme)) {
                extractedThemeSubtitle = cleanedTheme;
              }
              continue; // Always drop duplicate H1 inside body
            }
            if ((tag === 'H2' || tag === 'H3' || tag === 'H4' || (tag === 'P' && txt.length <= 65)) && !isSectionHeading) {
              if (isDupBookChText(txt)) {
                continue; // Drop duplicate chapter title banners inside body
              }
              if ((tag === 'H2' || tag === 'H3') && !extractedThemeSubtitle) {
                const cleanedSub = stripBookChPrefix(txt);
                if (!cleanedSub || isDupBookChText(cleanedSub)) continue;
                if (cleanedSub !== txt) {
                  extractedThemeSubtitle = cleanedSub;
                  continue;
                }
              }
            }
          }
          passedLeadingTitles = true;
        }
        filteredMainNodes.push(node);
      }

      // v0.2.4: Strip literal outer [...] brackets from EM study subtitles (e.g. "Family Worship – [The Sovereign Architect]")
      if (extractedThemeSubtitle) {
        extractedThemeSubtitle = extractedThemeSubtitle
          .replace(/–\s*\[([^\]]+)\]/g, '– $1')
          .replace(/^\[([^\]]+)\]$/, '$1')
          .trim();
      }

      // Sync single extracted theme subtitle to regular header or unified QT header
      const regSubEl = document.getElementById('reader-subtitle');
      if (regSubEl) {
        if (extractedThemeSubtitle) {
          regSubEl.textContent = extractedThemeSubtitle;
          regSubEl.classList.remove('hidden');
        } else {
          regSubEl.textContent = '';
          regSubEl.classList.add('hidden');
        }
      }
      const qtSubEl = document.getElementById('qt-stepper-sub');
      if (qtSubEl) {
        if (extractedThemeSubtitle) {
          qtSubEl.textContent = extractedThemeSubtitle;
          qtSubEl.classList.remove('hidden');
        } else {
          qtSubEl.textContent = '';
          qtSubEl.classList.add('hidden');
        }
      }

      filteredMainNodes.forEach(node => {
        if (node.nodeType === 1 && /^H[23]$/.test(node.tagName)) {
          const cls = classifyHeading(node.textContent || '');
          currentCard = document.createElement('div');
          currentCard.className = `worship-card ${cls}`.trim();
          currentCard.appendChild(node);
          frag.appendChild(currentCard);
        } else if (currentCard) {
          currentCard.appendChild(node);
        } else {
          frag.appendChild(node);
        }
      });

      // v7.7 Collapse opening Family Prayer (가족 기도문 / Family Prayer) by default so readers start right at 서사 연결
      const openingPrayerCard = frag.querySelector('.worship-card.card-prayer');
      if (openingPrayerCard) {
        const isKoP = state.lang === 'km';
        const headingEl = openingPrayerCard.querySelector('h2, h3');
        const rawHeading = headingEl ? (headingEl.textContent || '').trim() : (isKoP ? '가족 기도문' : 'Family Prayer');
        const cleanHeading = rawHeading.replace(/^🙏\s*/, '');
        const bodyNodes = [...openingPrayerCard.childNodes].filter(n => n !== headingEl);

        openingPrayerCard.innerHTML = '';
        openingPrayerCard.classList.add('prayer-collapsible', 'prayer-collapsed');
        openingPrayerCard.id = 'opening-prayer-card';

        const toggleBar = document.createElement('button');
        toggleBar.type = 'button';
        toggleBar.className = 'prayer-toggle-bar';
        toggleBar.id = 'btn-opening-prayer-toggle';
        toggleBar.setAttribute('aria-expanded', 'false');
        const showLabel = isKoP ? '기도문 보기 ▾' : 'Show Prayer ▾';
        const hideLabel = isKoP ? '기도문 숨기기 ▴' : 'Hide Prayer ▴';
        toggleBar.innerHTML = `<span class="prayer-toggle-title"><span>🙏</span><span>${escapeHtml(cleanHeading)}</span></span><span class="prayer-toggle-pill">${escapeHtml(showLabel)}</span>`;

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'prayer-collapsible-body';
        bodyNodes.forEach(n => bodyWrap.appendChild(n));

        toggleBar.addEventListener('click', () => {
          const isNowCollapsed = openingPrayerCard.classList.toggle('prayer-collapsed');
          toggleBar.setAttribute('aria-expanded', String(!isNowCollapsed));
          const pill = toggleBar.querySelector('.prayer-toggle-pill');
          if (pill) pill.textContent = isNowCollapsed ? showLabel : hideLabel;
        });

        openingPrayerCard.appendChild(toggleBar);
        openingPrayerCard.appendChild(bodyWrap);
      }

      // v7.1 Global Closing Prayer Reminder (always placed right above 해설 / Leader Guide)
      {
        const isKoPrayer = state.lang === 'km';
        const pCard = document.createElement('div');
        pCard.className = 'closing-prayer-card';
        pCard.innerHTML = `
          <div class="closing-prayer-title">${isKoPrayer ? '🙏 마치는 기도' : '🙏 Closing Prayer'}</div>
          <p class="closing-prayer-text">${
            isKoPrayer
              ? '오늘 나눈 말씀을 마음에 새기며, 함께 기도로 가족예배 및 성경공부를 마무리해 주세요.'
              : 'Take a quiet moment to close this family worship and Bible study together in prayer.'
          }</p>
        `;
        frag.appendChild(pCard);
      }

      if (leaderNodes.length > 0) {
        const t = UI_TEXT[state.lang];
        const sec = document.createElement('section');
        const isKoL = state.lang === 'km';
        const showLeaderLbl = isKoL ? '해설 보기 ▾' : 'Show Answers ▾';
        sec.className = 'leader-section';
        sec.innerHTML = `
          <button type="button" class="prayer-toggle-bar leader-toggle-bar" id="btn-leader-toggle" aria-expanded="false">
            <span class="prayer-toggle-title"><span>💡</span><span>${escapeHtml(t.leaderTitle)}</span></span>
            <span class="prayer-toggle-pill" id="lbl-leader-pill">${escapeHtml(showLeaderLbl)}</span>
          </button>
          <div class="leader-content-wrap locked" id="leader-wrap">
            <div class="leader-inner" id="leader-inner"></div>
          </div>
        `;
        const inner = sec.querySelector('#leader-inner');
        leaderNodes.forEach(n => inner.appendChild(n));
        frag.appendChild(sec);
      }

      return frag;
    }

    // =========================================================================
    // 6. UI Rendering
    // =========================================================================
    function applyThemeAndFont() {
      document.documentElement.setAttribute('data-theme', state.theme);
      document.documentElement.setAttribute('data-lang', state.lang);
      const activePreset = state.fontSize <= 15 ? 14 : (state.fontSize >= 26 ? 27 : (state.fontSize >= 21 ? 23 : 18));
      const rootPxMap = { 14: 13, 18: 16, 23: 19, 27: 22 };
      const scaleTagMap = { 14: '75', 18: '100', 23: '125', 27: '150' };
      document.documentElement.style.fontSize = (rootPxMap[activePreset] || 16) + 'px';
      document.documentElement.setAttribute('data-app-scale', scaleTagMap[activePreset] || '100');
      document.documentElement.style.setProperty('--reader-size', state.fontSize + 'px');
      try {
        const tb = document.getElementById('topbar');
        if (tb && tb.offsetHeight) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
      } catch (_) {}
      const lblFontEl = document.getElementById('lbl-font');
      if (lblFontEl) lblFontEl.textContent = state.lang === 'km' ? '전체 글자 크기' : 'App Text Size';
      const themeColors = { light: '#FAF9F6', sepia: '#F4ECD8', dark: '#121212' };
      document.getElementById('meta-theme-color').setAttribute('content', themeColors[state.theme] || '#FAF9F6');
      document.querySelectorAll('[data-theme-btn]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.themeBtn === state.theme);
      });
      const topThemeIco = document.getElementById('ico-topbar-theme');
      const topThemeBtn = document.getElementById('btn-topbar-theme-toggle');
      if (topThemeIco) topThemeIco.textContent = state.theme === 'dark' ? '☀️' : '🌙';
      if (topThemeBtn) {
        const isKoT = state.lang === 'km';
        topThemeBtn.title = state.theme === 'dark'
          ? (isKoT ? '라이트 모드로 전환' : 'Switch to Light Mode')
          : (isKoT ? '다크 모드로 전환' : 'Switch to Dark Mode');
      }
      document.querySelectorAll('[data-font-size]').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.fontSize) === activePreset);
      });
      document.querySelectorAll('[data-lang-btn]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.langBtn === state.lang);
      });
      const dockLangIco = document.getElementById('ico-dock-lang');
      const dockLangLbl = document.getElementById('lbl-dock-lang');
      const dockLangBtn = document.getElementById('dock-lang');
      if (dockLangIco) dockLangIco.textContent = state.lang === 'km' ? '한' : 'EN';
      if (dockLangLbl) dockLangLbl.textContent = '한/EN';
      if (dockLangBtn) {
        dockLangBtn.title = state.lang === 'km' ? 'Switch to English (영어로 전환)' : '한국어로 전환 (Switch to Korean)';
      }
      document.getElementById('bm-count').textContent = state.bookmarks.size;
      const stOt = document.getElementById('btn-sticky-ot');
      const stNt = document.getElementById('btn-sticky-nt');
      if (stOt) {
        stOt.textContent = state.lang === 'km' ? '구약' : 'OT';
        stOt.classList.toggle('active', state.testament === 'OT');
      }
      if (stNt) {
        stNt.textContent = state.lang === 'km' ? '신약' : 'NT';
        stNt.classList.toggle('active', state.testament === 'NT');
      }
      document.getElementById('btn-bookmarks-filter').classList.toggle('active', state.showBookmarksOnly);
      syncLibFavToggleBtn();
      const t = UI_TEXT[state.lang];
      document.getElementById('brand-sub').textContent = t.sub;
      document.getElementById('search-input').placeholder = t.searchPlaceholder;
      document.getElementById('lbl-back').textContent = t.books;
    }

    function renderModeSwitcher(studies) {
      const available = ['disect', 'chapter', 'full'].filter(m => studies.some(s => (s.mode || '').toLowerCase() === m));
      if (available.length > 0 && !available.includes(state.mode)) {
        state.mode = available[0];
        localStorage.setItem('bsfa_mode', state.mode);
      }
      const t = UI_TEXT[state.lang];
      const libEl = document.getElementById('view-library');
      if (libEl) libEl.setAttribute('data-mode', (state.mode || 'chapter').toLowerCase());
      const wrap = document.getElementById('mode-switcher');
      wrap.innerHTML = available.map(m =>
        `<button class="seg-btn ${state.mode === m ? 'active' : ''}" data-mode-btn="${m}">${escapeHtml(t.modes[m] || m)}</button>`
      ).join('');
      wrap.querySelectorAll('[data-mode-btn]').forEach(btn => {
        btn.onclick = () => {
          state.mode = btn.dataset.modeBtn;
          state.selectedBookOrder = null;
          localStorage.setItem('bsfa_mode', state.mode);
          renderLibrary();
        };
      });
    }

    function renderResumeCard(studies) {
      const slot = document.getElementById('resume-slot');
      if (state.searchQuery || state.showBookmarksOnly || state.selectedBookOrder) {
        slot.innerHTML = '';
        return;
      }
      const match = state.lastRead ? studies.find(s => s.id === state.lastRead.id) : null;
      let lastBible = null;
      try { lastBible = JSON.parse(localStorage.getItem('bsfa_lastBible') || 'null'); } catch (_) {}
      const bibleBookMeta = (lastBible && typeof BIBLE_BOOKS !== 'undefined' && Array.isArray(BIBLE_BOOKS))
        ? BIBLE_BOOKS.find(b => Number(b.order) === Number(lastBible.bookOrder))
        : null;
      if (!match && !bibleBookMeta) {
        slot.innerHTML = '';
        return;
      }
      const t = UI_TEXT[state.lang];
      const isKo = state.lang === 'km';
      const bibleLabel = bibleBookMeta
        ? (isKo ? `${bibleBookMeta.ko} ${lastBible.chapter}장` : `${bibleBookMeta.en} ${lastBible.chapter}`)
        : '';

      slot.innerHTML = `
        <div class="resume-row-wrap">
          ${match ? `
            <div class="resume-card resume-slim" id="resume-card-btn" role="button" tabindex="0">
              <div class="resume-slim-left">
                <span class="resume-slim-badge">↺ ${escapeHtml(t.continueReading)}</span>
                <span class="resume-slim-title">${escapeHtml(match.label)}</span>
                <span class="resume-slim-mode">· ${escapeHtml(t.modes[(match.mode || '').toLowerCase()] || match.mode)}</span>
              </div>
              <span class="resume-slim-arrow" aria-hidden="true">→</span>
            </div>
          ` : ''}
          ${bibleBookMeta ? `
            <button type="button" class="resume-bible-pill" id="resume-bible-btn" title="${isKo ? '마지막 읽던 성경 바로 열기' : 'Resume last Bible chapter'}">
              <span>📖 ${escapeHtml(bibleLabel)}</span>
              <span aria-hidden="true">→</span>
            </button>
          ` : ''}
        </div>
      `;
      if (match) {
        const el = document.getElementById('resume-card-btn');
        if (el) el.onclick = () => openStudy(match, studies.filter(s => s.mode === match.mode));
      }
      if (bibleBookMeta) {
        const bEl = document.getElementById('resume-bible-btn');
        if (bEl) bEl.onclick = () => {
          if (typeof openBibleDrawer === 'function') {
            openBibleDrawer(Number(lastBible.bookOrder), Number(lastBible.chapter) || 1);
          }
        };
      }
    }

    async function renderLibrary() {
      if (typeof window.stopReaderAudio === 'function') window.stopReaderAudio();
      state.currentStudy = null;
      state.qtSession = null;
      document.getElementById('dock-complete')?.classList.add('hidden');
      document.body.classList.remove('qt-container-mode');
      if (typeof teardownReaderSectionTabs === 'function') teardownReaderSectionTabs();
      const libViewEl = document.getElementById('view-library');
      libViewEl.classList.remove('hidden');
      libViewEl.setAttribute('data-testament', state.testament || 'OT');
      libViewEl.setAttribute('data-mode', (state.mode || 'chapter').toLowerCase());
      document.getElementById('view-reader').classList.add('hidden');
      document.getElementById('bottom-dock')?.classList.add('hidden');
      document.body.classList.remove('in-reader');
      document.getElementById('bottom-dock').classList.remove('hidden');
      document.getElementById('bottom-dock').classList.remove('dock-hidden');
      document.body.classList.add('in-reader');
      document.getElementById('aa-popover').classList.remove('open');
      const _pb0 = document.getElementById('progress-bar'); if (_pb0) _pb0.style.width = '0%';
      const backBtn = document.getElementById('btn-back-library');
      if (backBtn) backBtn.classList.add('hidden');
      const stickyTitle = document.getElementById('sticky-passage-title');
      if (stickyTitle) stickyTitle.textContent = state.lang === 'km' ? '말씀 라이브러리' : 'Study Library';
      updateDockState();

      applyThemeAndFont();
      const studies = await loadLanguageCatalog(state.lang);
      renderModeSwitcher(studies);
      if (typeof renderDailyQtCard === 'function') renderDailyQtCard(studies);
      renderResumeCard(studies);

      const container = document.getElementById('library-content');
      const t = UI_TEXT[state.lang];

      // Bookmark filter or search
      if (state.showBookmarksOnly || state.searchQuery.trim()) {
        const isKo = state.lang === 'km';
        const q = state.searchQuery.trim().toLowerCase();
        let filtered = studies;
        if (state.showBookmarksOnly) filtered = filtered.filter(s => state.bookmarks.has(s.id));
        if (q) {
          filtered = filtered.filter(s =>
            (s.label || '').toLowerCase().includes(q) ||
            (s.book || '').toLowerCase().includes(q) ||
            (s.verseRange || '').toLowerCase().includes(q)
          );
        }
        const favBannerHtml = state.showBookmarksOnly ? `
          <div class="fav-filter-banner" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;margin-bottom:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">
            <span style="font-size:0.88rem;font-weight:700;color:var(--text);">★ ${isKo ? '즐겨찾기' : 'Favorites'} (${filtered.length})</span>
            <button type="button" id="btn-exit-fav-filter" style="border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:5px 12px;font-size:0.78rem;font-weight:700;cursor:pointer;">${isKo ? '전체 공과 보기' : 'Show All'}</button>
          </div>` : '';
        if (filtered.length === 0) {
          container.innerHTML = favBannerHtml + `<p style="color:var(--text-muted);text-align:center;padding:36px 0;">${escapeHtml(state.showBookmarksOnly ? t.bookmarksEmpty : t.noResults)}</p>`;
          document.getElementById('btn-exit-fav-filter')?.addEventListener('click', () => { state.showBookmarksOnly = false; applyThemeAndFont(); renderLibrary(); });
          return;
        }
        const slice = filtered.slice(0, 120);
        if (state.showBookmarksOnly) {
          const secData = loadBookmarkSections();
          const uncatLabel = isKo ? '미분류' : 'Uncategorized';
          const groups = new Map();
          secData.sections.forEach(sec => groups.set(sec, []));
          slice.forEach(s => {
            const sec = String(secData.map[s.id] || '').trim();
            const key = sec || '__uncat__';
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(s);
          });
          const orderedKeys = [];
          secData.sections.forEach(sec => {
            if (groups.get(sec)?.length) orderedKeys.push(sec);
          });
          groups.forEach((items, k) => {
            if (k !== '__uncat__' && !orderedKeys.includes(k) && items.length) orderedKeys.push(k);
          });
          if (groups.get('__uncat__')?.length) orderedKeys.push('__uncat__');

          const groupedHtml = orderedKeys.map(k => {
            const items = groups.get(k) || [];
            const secTitle = k === '__uncat__' ? uncatLabel : k;
            return `<div class="bsfa-fav-section-group">
              <div class="bsfa-fav-section-head"><span>📁 ${escapeHtml(secTitle)} (${items.length})</span></div>
              <div class="result-list">${items.map(s => `
                <div class="result-item" data-study-id="${escapeHtml(s.id)}">
                  <div class="result-title">${escapeHtml(s.label)}</div>
                  <div class="bsfa-fav-item-right">
                    <button type="button" class="bsfa-fav-sec-edit-btn" data-edit-bm-sec="${escapeHtml(s.id)}" data-edit-bm-label="${escapeHtml(s.label)}">${isKo ? '섹션' : 'Section'}</button>
                    <span class="result-badge">${escapeHtml(t.modes[(s.mode || '').toLowerCase()] || s.mode)}</span>
                  </div>
                </div>
              `).join('')}</div>
            </div>`;
          }).join('');
          container.innerHTML = favBannerHtml + groupedHtml;
        } else {
          container.innerHTML = favBannerHtml + `<div class="result-list">${slice.map(s => `
            <div class="result-item" data-study-id="${escapeHtml(s.id)}">
              <div class="result-title">${escapeHtml(s.label)}</div>
              <span class="result-badge">${escapeHtml(t.modes[(s.mode || '').toLowerCase()] || s.mode)}</span>
            </div>
          `).join('')}</div>`;
        }
        document.getElementById('btn-exit-fav-filter')?.addEventListener('click', () => { state.showBookmarksOnly = false; applyThemeAndFont(); renderLibrary(); });
        container.querySelectorAll('[data-edit-bm-sec]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            openBookmarkSectionModal(btn.dataset.editBmSec, { label: btn.dataset.editBmLabel });
          };
        });
        container.querySelectorAll('[data-study-id]').forEach(el => {
          el.onclick = () => {
            const st = filtered.find(x => x.id === el.dataset.studyId);
            if (st) openStudy(st, filtered);
          };
        });
        return;
      }

      // Book-First Progressive Depth Hub (v1.6.2)
      const libElForHub = document.getElementById('view-library');
      if (state.selectedBookOrder) {
        libElForHub?.classList.add('in-book-hub');
        const isKo = state.lang === 'km';
        const bookMeta = BOOK_BY_ORDER.get(state.selectedBookOrder);
        const allBookStudies = studies.filter(s => Number(s.bookOrder) === state.selectedBookOrder);
        const fullStudies = allBookStudies.filter(s => (s.mode || '').toLowerCase() === 'full').sort(compareStudies);
        const chapterStudies = allBookStudies.filter(s => (s.mode || '').toLowerCase() === 'chapter').sort(compareStudies);
        const disectStudies = allBookStudies.filter(s => (s.mode || '').toLowerCase() === 'disect').sort(compareStudies);
        const bookTitle = bookMeta ? (isKo ? bookMeta.ko : bookMeta.en) : (allBookStudies[0]?.book || '');

        const disectChapterSet = new Set();
        disectStudies.forEach(st => {
          const tup = parseVerseTuple(st);
          const chNum = tup[1] || st.chapter || 0;
          if (chNum > 0) disectChapterSet.add(Number(chNum));
        });

        // Default hub tab: disect if available, else chapter, else full
        if (!state.bookHubTab || (state.bookHubTab === 'disect' && disectStudies.length === 0) || (state.bookHubTab === 'chapter' && chapterStudies.length === 0) || (state.bookHubTab === 'full' && fullStudies.length === 0)) {
          state.bookHubTab = disectStudies.length > 0 ? 'disect' : (chapterStudies.length > 0 ? 'chapter' : 'full');
        }
        state.mode = state.bookHubTab;

        const dockBackBtn = document.getElementById('btn-back-library');
        const dockBackLbl = document.getElementById('lbl-back');
        if (dockBackBtn) dockBackBtn.classList.remove('hidden');
        if (dockBackLbl) dockBackLbl.textContent = t.books;
        const dockTitle = document.getElementById('sticky-passage-title');
        if (dockTitle) dockTitle.textContent = bookTitle;

        const depthParts = [];
        if (fullStudies.length > 0) depthParts.push(isKo ? '전체 나눔' : 'Book Overview');
        if (chapterStudies.length > 0) depthParts.push(isKo ? `${chapterStudies.length}장` : `${chapterStudies.length} ch`);
        if (disectStudies.length > 0) depthParts.push(isKo ? `절별 ${disectStudies.length}` : `Deep Dive ${disectStudies.length}`);

        let innerHtml = `
          <div class="book-hub-header">
            <button type="button" class="book-hub-back" id="btn-book-hub-back">← ${escapeHtml(isKo ? '성경 목록' : 'All Books')}</button>
            <div class="book-hub-title-wrap">
              <div class="book-hub-title">${escapeHtml(bookTitle)}</div>
              <div class="book-hub-sub">${escapeHtml(depthParts.join(' · '))}</div>
            </div>
          </div>
        `;

        // Level 1: Featured Book Overview Hero Card (only when available)
        if (fullStudies.length > 0) {
          const ov = fullStudies[0];
          const ovDone = typeof isStudyDone === 'function' && isStudyDone(ov.id);
          innerHtml += `
            <button type="button" class="book-hub-overview-card${ovDone ? ' is-done' : ''}" data-hub-study-id="${escapeHtml(ov.id)}" data-hub-mode="full">
              <div class="book-hub-ov-left">
                <span class="book-hub-ov-ico" aria-hidden="true">📖</span>
                <div>
                  <div class="book-hub-ov-title">${escapeHtml(isKo ? `${bookTitle} 전체 나눔` : `${bookTitle} Book Overview`)}</div>
                  <div class="book-hub-ov-desc">${escapeHtml(isKo ? '한눈에 보는 책 전체 핵심과 가족 나눔' : 'Big-picture themes & family discussion')}</div>
                </div>
              </div>
              <span class="book-hub-ov-cta">${ovDone ? (isKo ? '✓ 완료' : '✓ Done') : (isKo ? '열기 →' : 'Open →')}</span>
            </button>
          `;
        }

        // Level 2 & 3 Switcher (only when both Chapters and Disect exist for this book)
        if (chapterStudies.length > 0 && disectStudies.length > 0) {
          innerHtml += `
            <div class="book-hub-tabs" role="tablist" aria-label="Study Depth">
              <button type="button" class="book-hub-tab${state.bookHubTab === 'disect' ? ' active' : ''}" data-hub-tab="disect">
                ✦ ${escapeHtml(isKo ? `절별 깊이보기 (${disectStudies.length})` : `Deep Dive (${disectStudies.length})`)}
              </button>
              <button type="button" class="book-hub-tab${state.bookHubTab === 'chapter' ? ' active' : ''}" data-hub-tab="chapter">
                ${escapeHtml(isKo ? `장별 묵상 (${chapterStudies.length})` : `Chapters (${chapterStudies.length})`)}
              </button>
            </div>
          `;
        }

        if (state.bookHubTab === 'chapter' && chapterStudies.length > 0) {
          innerHtml += `<div class="chapter-grid">${chapterStudies.map(st => {
            const done = typeof isStudyDone === 'function' && isStudyDone(st.id);
            const chNum = Number(st.chapter || parseVerseTuple(st)[1] || 0);
            const hasDisect = disectChapterSet.has(chNum);
            return `<button class="chapter-cell${done ? ' is-done' : ''}" data-hub-study-id="${escapeHtml(st.id)}" data-hub-mode="chapter"${hasDisect ? ` title="${isKo ? '절별 깊이보기 있음' : 'Includes Verse-by-Verse Deep Dive'}"` : ''}>${hasDisect ? '<span class="disect-spark" aria-hidden="true">✦</span>' : ''}${escapeHtml(st.chapter || st.label)}${done ? '<span class="done-check-mini">✓</span>' : ''}</button>`;
          }).join('')}</div>`;
          if (disectChapterSet.size > 0) {
            innerHtml += `<div class="book-hub-hint">${escapeHtml(isKo ? '✦ 표시된 장은 본문 안에서 절별 깊이보기로 바로 이어집니다.' : '✦ Chapters with a star include Verse-by-Verse Deep Dive inside.')}</div>`;
          }
        } else if (disectStudies.length > 0) {
          const byCh = new Map();
          disectStudies.forEach(st => {
            const tup = parseVerseTuple(st);
            const ch = tup[1] || st.chapter || 0;
            if (!byCh.has(ch)) byCh.set(ch, []);
            byCh.get(ch).push(st);
          });
          innerHtml += [...byCh.entries()].sort((a, b) => a[0] - b[0]).map(([ch, items]) => `
            <div class="disect-chapter-block">
              <div class="disect-chapter-title">${escapeHtml(isKo ? `${ch}${t.chapterLabel}` : `${t.chapterLabel} ${ch}`)}</div>
              <div class="pill-wrap">${items.map(st => {
                const done = typeof isStudyDone === 'function' && isStudyDone(st.id);
                return `<button class="verse-pill${done ? ' is-done' : ''}" data-hub-study-id="${escapeHtml(st.id)}" data-hub-mode="disect">${escapeHtml(st.verseRange || st.label)}${done ? '<span class="done-check-mini">✓</span>' : ''}</button>`;
              }).join('')}</div>
            </div>
          `).join('');
        }

        container.innerHTML = innerHtml;

        document.getElementById('btn-book-hub-back')?.addEventListener('click', () => {
          state.selectedBookOrder = null;
          renderLibrary();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        container.querySelectorAll('[data-hub-tab]').forEach(tabBtn => {
          tabBtn.onclick = () => {
            state.bookHubTab = tabBtn.dataset.hubTab;
            state.mode = state.bookHubTab;
            renderLibrary();
          };
        });

        container.querySelectorAll('[data-hub-study-id]').forEach(el => {
          el.onclick = () => {
            const m = el.dataset.hubMode;
            const pool = m === 'full' ? fullStudies : (m === 'disect' ? disectStudies : chapterStudies);
            const st = pool.find(x => x.id === el.dataset.hubStudyId) || allBookStudies.find(x => x.id === el.dataset.hubStudyId);
            if (st) {
              state.mode = m || 'chapter';
              openStudy(st, pool);
            }
          };
        });
        return;
      }

      libElForHub?.classList.remove('in-book-hub');

      // Home Screen: Clean 66-Book Picker grouped by Biblical Section (Book-First!)
      const isKoHome = state.lang === 'km';
      const bookStats = new Map();
      studies.forEach(st => {
        const ord = Number(st.bookOrder);
        if (!bookStats.has(ord)) bookStats.set(ord, { ch: 0, full: 0, disect: 0, total: 0 });
        const rec = bookStats.get(ord);
        const m = (st.mode || '').toLowerCase();
        if (m === 'chapter') rec.ch++;
        else if (m === 'full') rec.full++;
        else if (m === 'disect') rec.disect++;
        rec.total++;
      });

      const booksInTestament = BIBLE_BOOKS.filter(b => b.t === state.testament && bookStats.has(b.order));
      const sections = new Map();
      booksInTestament.forEach(b => {
        const secName = isKoHome ? b.secKo : b.secEn;
        if (!sections.has(secName)) sections.set(secName, []);
        sections.get(secName).push(b);
      });

      let html = '';
      sections.forEach((books, secName) => {
        html += `
          <div class="section-group">
            <div class="section-label">${escapeHtml(secName)}</div>
            <div class="book-grid">${books.map(b => {
              const st = bookStats.get(b.order);
              const metaLabel = st.ch > 0
                ? (isKoHome ? `${st.ch}장${st.disect > 0 ? ' · ✦ 깊이' : ''}` : `${st.ch} ch${st.disect > 0 ? ' · ✦ Deep' : ''}`)
                : (st.disect > 0 ? (isKoHome ? `절별 ${st.disect}` : `Deep ${st.disect}`) : (isKoHome ? '전체 나눔' : 'Overview'));
              return `
              <button class="book-card" data-book-order="${b.order}">
                <span class="book-name">${escapeHtml(isKoHome ? b.ko : b.en)}</span>
                <span class="book-count">${escapeHtml(metaLabel)}</span>
              </button>`;
            }).join('')}</div>
          </div>
        `;
      });

      container.innerHTML = html;
      container.querySelectorAll('[data-testament]').forEach(btn => {
        btn.onclick = () => {
          state.testament = btn.dataset.testament;
          renderLibrary();
        };
      });
      container.querySelectorAll('[data-book-order]').forEach(btn => {
        btn.onclick = () => {
          const order = Number(btn.dataset.bookOrder);
          const rec = bookStats.get(order) || { ch: 0, disect: 0 };
          state.selectedBookOrder = order;
          state.bookHubTab = rec.disect > 0 ? 'disect' : (rec.ch > 0 ? 'chapter' : 'full');
          try {
            const bookUrl = new URL(window.location.href);
            bookUrl.searchParams.delete('id');
            history.pushState({ bsfaView: 'book', bookOrder: order, mode: state.bookHubTab, bsfaFromApp: true }, '', bookUrl.pathname + bookUrl.search);
          } catch (_) {}
          renderLibrary();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
      });
    }

    // =========================================================================
    // 7. Reader View & Background Prefetching
    // =========================================================================
    function captureReaderScrollAnchor() {
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = Math.max(0, Math.min(1, scrollY / maxScroll));
      const topbarH = document.getElementById('topbar')?.offsetHeight || 46;
      const pileEl = document.getElementById('reader-sticky-pile');
      const pileH = (pileEl && !pileEl.classList.contains('hidden')) ? pileEl.offsetHeight : 0;
      const probeY = topbarH + pileH + 28;

      const prayerCard = document.getElementById('opening-prayer-card');
      const prayerOpen = !!(prayerCard && !prayerCard.classList.contains('prayer-collapsed'));
      const leaderWrap = document.getElementById('leader-wrap');
      const leaderOpen = Boolean(
        state.leaderRevealed ||
        (leaderWrap && !leaderWrap.classList.contains('locked') && !leaderWrap.classList.contains('hidden'))
      );

      let sectionKey = null;
      let liIdx = -1;
      let leaderChildIdx = -1;
      let offsetInEl = 0;

      const bodyEl = document.getElementById('reader-body');
      if (bodyEl && scrollY > 40) {
        // First try exact question <li> anchor inside questions/thinking cards
        const qLists = bodyEl.querySelectorAll('.card-questions, .card-thinking');
        for (const card of qLists) {
          const cardKey = card.classList.contains('card-questions') ? 'card-questions' : 'card-thinking';
          const lis = [...card.querySelectorAll('ol > li, ul > li')];
          for (let i = 0; i < lis.length; i++) {
            const r = lis[i].getBoundingClientRect();
            if (r.bottom > probeY && r.top <= probeY + 140) {
              sectionKey = cardKey;
              liIdx = i;
              offsetInEl = probeY - r.top;
              break;
            }
          }
          if (sectionKey) break;
        }
        // Fallback to matching section card
        if (!sectionKey) {
          const cards = [...bodyEl.querySelectorAll('.worship-card, .leader-section')];
          for (const card of cards) {
            const r = card.getBoundingClientRect();
            if (r.bottom > probeY) {
              if (card.id === 'opening-prayer-card' || card.classList.contains('card-prayer')) sectionKey = 'card-prayer';
              else if (card.classList.contains('card-narrative')) sectionKey = 'card-narrative';
              else if (card.classList.contains('card-questions')) sectionKey = 'card-questions';
              else if (card.classList.contains('card-thinking')) sectionKey = 'card-thinking';
              else if (card.classList.contains('leader-section')) {
                sectionKey = 'leader-section';
                if (leaderOpen) {
                  const lInner = document.getElementById('leader-inner');
                  const lKids = lInner ? [...lInner.querySelectorAll('h2, h3, h4, p, li')] : [];
                  for (let k = 0; k < lKids.length; k++) {
                    const kr = lKids[k].getBoundingClientRect();
                    if (kr.bottom > probeY) {
                      leaderChildIdx = k;
                      offsetInEl = Math.max(0, probeY - kr.top);
                      break;
                    }
                  }
                }
              }
              else sectionKey = 'idx:' + cards.indexOf(card);
              if (leaderChildIdx < 0) offsetInEl = Math.max(0, probeY - r.top);
              break;
            }
          }
        }
      }
      return { scrollY, scrollRatio, probeY, sectionKey, liIdx, leaderChildIdx, offsetInEl, prayerOpen, leaderOpen };
    }

    function restoreReaderScrollAnchor(anchor) {
      if (!anchor) return;
      try {
        if (anchor.prayerOpen) {
          const pc = document.getElementById('opening-prayer-card');
          if (pc && pc.classList.contains('prayer-collapsed')) {
            document.getElementById('btn-opening-prayer-toggle')?.click();
          }
        }
        if (anchor.leaderOpen) {
          const lw = document.getElementById('leader-wrap');
          if (lw && (lw.classList.contains('locked') || lw.classList.contains('hidden') || !state.leaderRevealed)) {
            document.getElementById('btn-leader-toggle')?.click();
          }
        }

        let targetY = null;
        const bodyEl = document.getElementById('reader-body');
        if (bodyEl && anchor.sectionKey && anchor.scrollY > 40) {
          let targetCard = null;
          if (anchor.sectionKey.startsWith('idx:')) {
            const idx = Number(anchor.sectionKey.slice(4));
            targetCard = bodyEl.querySelectorAll('.worship-card, .leader-section')[idx] || null;
          } else {
            targetCard = bodyEl.querySelector('.' + anchor.sectionKey)
              || (anchor.sectionKey === 'card-prayer' ? document.getElementById('opening-prayer-card') : null);
          }
          if (targetCard) {
            let targetEl = targetCard;
            if (anchor.sectionKey === 'leader-section' && anchor.leaderChildIdx >= 0) {
              const lInner = document.getElementById('leader-inner');
              const lKids = lInner ? [...lInner.querySelectorAll('h2, h3, h4, p, li')] : [];
              if (lKids.length) {
                const idx = Math.min(anchor.leaderChildIdx, lKids.length - 1);
                targetEl = lKids[idx];
              }
            } else if (anchor.liIdx >= 0) {
              const lis = targetCard.querySelectorAll('ol > li, ul > li');
              if (lis[anchor.liIdx]) targetEl = lis[anchor.liIdx];
            }
            const rect = targetEl.getBoundingClientRect();
            const elDocTop = rect.top + window.scrollY;
            targetY = Math.max(0, elDocTop - (anchor.probeY || 80) + Math.min(anchor.offsetInEl || 0, Math.max(0, rect.height - 24)));
          }
        }
        if (targetY === null) {
          const newMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          targetY = Math.min(newMax, Math.round(anchor.scrollRatio * newMax));
        }
        window.scrollTo(0, Math.max(0, Math.round(targetY)));
        if (typeof _sectionTabsScrollHandler === 'function') _sectionTabsScrollHandler();
      } catch (_) {}
    }

    async function openStudy(study, list, opts = {}) {
      if (typeof window.stopReaderAudio === 'function') window.stopReaderAudio();
      const wasInReader = !document.getElementById('view-reader').classList.contains('hidden');
      const prevStudyId = state.currentStudy ? state.currentStudy.id : null;
      state.currentStudy = study;
      state.currentList = list || [];
      state.leaderRevealed = false;
      if ('qtSession' in opts) {
        state.qtSession = opts.qtSession || null;
      } else if (!opts.preserveQtSession) {
        state.qtSession = null;
      }
      state.lastRead = { id: study.id, lang: state.lang };
      localStorage.setItem('bsfa_lastRead', JSON.stringify(state.lastRead));

      const url = new URL(window.location.href);
      url.searchParams.set('id', study.id);
      if (state.qtSession) {
        url.searchParams.set('qt', state.qtSession.plan);
        url.searchParams.set('qdate', state.qtSession.date);
      } else {
        url.searchParams.delete('qt');
        url.searchParams.delete('qdate');
      }
      const navState = {
        bsfaView: 'reader',
        studyId: study.id,
        bookOrder: state.selectedBookOrder,
        lang: state.lang,
        qtSession: state.qtSession,
        bsfaFromApp: Boolean(!opts.isBoot || opts.seedHomeFloor)
      };
      if (!opts.fromPopstate) {
        try {
          const isSameStudy = wasInReader && prevStudyId && prevStudyId === study.id;
          if ((opts.replaceState || opts.replaceOverlay || wasInReader || isSameStudy) && !opts.seedHomeFloor) {
            history.replaceState(navState, '', url.toString());
          } else {
            history.pushState(navState, '', url.toString());
          }
        } catch (_) {}
      }

      document.body.classList.toggle('qt-container-mode', !!state.qtSession);
      document.getElementById('view-library').classList.add('hidden');
      document.getElementById('view-reader').classList.remove('hidden');
      document.getElementById('bottom-dock').classList.remove('hidden');
      const backBtn = document.getElementById('btn-back-library');
      if (backBtn) backBtn.classList.remove('hidden');
      const backLbl = document.getElementById('lbl-back');
      if (backLbl) {
        backLbl.textContent = state.qtSession
          ? (state.lang === 'km' ? 'Q.T. 홈' : 'Q.T. Home')
          : (state.lang === 'km' ? '목록' : 'Books');
      }
      const prevLbl = document.getElementById('lbl-dock-prev');
      const nextLbl = document.getElementById('lbl-dock-next');
      if (prevLbl) prevLbl.textContent = state.qtSession ? (state.lang === 'km' ? '이전 Q.T. 본문' : 'Prev Q.T. Part') : (state.lang === 'km' ? '이전 본문' : 'Previous');
      if (nextLbl) nextLbl.textContent = state.qtSession ? (state.lang === 'km' ? '다음 Q.T. 본문' : 'Next Q.T. Part') : (state.lang === 'km' ? '다음 본문' : 'Next');
      if (!opts.preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });

      const t = UI_TEXT[state.lang];
      document.getElementById('reader-kicker').textContent = state.qtSession
        ? `✦ ${getQtPlanDisplayName(state.qtSession.plan, state.lang === 'km')} Q.T. · ${state.qtSession.date}`
        : (t.modes[(study.mode || '').toLowerCase()] || study.mode);
      const _isUnifiedTitle = Boolean(state.qtSession && state.qtSession.unified !== false && state.qtSession.parts && state.qtSession.parts.length >= 2);
      const _effectiveTitle = _isUnifiedTitle ? (state.qtSession.refLabel || study.label) : study.label;
      document.getElementById('reader-title').textContent = _effectiveTitle;
      const _subReset = document.getElementById('reader-subtitle');
      if (_subReset) { _subReset.textContent = ''; _subReset.classList.add('hidden'); }
      if (typeof renderQtStepperBar === 'function') renderQtStepperBar(study);
      const stickyTitleEl = document.getElementById('sticky-passage-title');
      if (stickyTitleEl) stickyTitleEl.textContent = _effectiveTitle;
      document.getElementById('reader-crumb').textContent = study.book || '';

      const bodyEl = document.getElementById('reader-body');
      if (opts.preserveScroll) {
        bodyEl.style.transition = 'opacity 0.12s ease';
        bodyEl.style.opacity = '0.62';
      } else {
        bodyEl.innerHTML = `
          <div class="skeleton" style="height:22px;width:65%;margin-bottom:14px;"></div>
          <div class="skeleton" style="height:110px;width:100%;margin-bottom:14px;"></div>
          <div class="skeleton" style="height:110px;width:100%;"></div>
        `;
      }

      updateDockState();
      if (typeof syncStudyCompleteBox === 'function') syncStudyCompleteBox(study);
      const prevBodyH = opts.preserveScroll ? bodyEl.offsetHeight : 0;
      const isUnifiedQt = Boolean(
        state.qtSession &&
        state.qtSession.unified !== false &&
        Array.isArray(state.qtSession.parts) &&
        state.qtSession.parts.length >= 2 &&
        typeof buildUnifiedQtReader === 'function'
      );
      if (isUnifiedQt) {
        const htmlList = await Promise.all(state.qtSession.parts.map(p => fetchStudyHtml(p)));
        const partsWithHtml = state.qtSession.parts.map((p, idx) => ({ study: p, html: htmlList[idx] || '' }));
        if (prevBodyH > 0) bodyEl.style.minHeight = prevBodyH + 'px';
        bodyEl.innerHTML = '';
        bodyEl.appendChild(buildUnifiedQtReader(state.qtSession, partsWithHtml));
      } else {
        window.__bsfaUnifiedQtData = null;
        const rawHtml = await fetchStudyHtml(study);
        if (prevBodyH > 0) bodyEl.style.minHeight = prevBodyH + 'px';
        bodyEl.innerHTML = '';
        bodyEl.appendChild(buildStructuredReader(rawHtml));
      }
      bodyEl.style.opacity = '';
      wireLeaderControls();
      if (typeof syncQtCompleteBox === 'function') syncQtCompleteBox(study);
      if (typeof injectPerQuestionBibleButtons === 'function') injectPerQuestionBibleButtons(study);
      if (typeof buildReaderSectionTabs === 'function') buildReaderSectionTabs();
      if (typeof renderReaderDepthBridge === 'function') renderReaderDepthBridge(study);
      if (typeof window.resetReaderAudio === 'function') window.resetReaderAudio(study);
      if (typeof window.bsfaOnStudyOpened === 'function') window.bsfaOnStudyOpened(study);
      if (opts.preserveScroll) {
        restoreReaderScrollAnchor(opts.preserveScroll);
        requestAnimationFrame(() => {
          bodyEl.style.minHeight = '';
          restoreReaderScrollAnchor(opts.preserveScroll);
        });
        setTimeout(() => restoreReaderScrollAnchor(opts.preserveScroll), 120);
      } else if (!state.qtSession && !opts.verseHash && !window.location.hash) {
        const savedY = getSavedStudyScrollPos(study.id);
        if (savedY > 80) {
          const maxScrollY = Math.max(0, (document.documentElement.scrollHeight || 0) - window.innerHeight);
          const targetY = maxScrollY > 0 ? Math.min(savedY, maxScrollY) : savedY;
          window.scrollTo({ top: targetY, behavior: 'instant' });
        }
      }

      // Silent background prefetch of next guide
      const idx = state.currentList.findIndex(x => x.id === study.id);
      if (idx >= 0 && idx + 1 < state.currentList.length) {
        fetchStudyHtml(state.currentList[idx + 1]).catch(() => {});
      }
    }

    // v0.1.13 Reader Scroll-Position Resume (bsfa_scroll_pos_v1, capped to 20 studies)
    const SCROLL_POS_KEY = 'bsfa_scroll_pos_v1';
    let _scrollSaveTimer = null;

    function loadScrollPosMap() {
      try {
        const raw = JSON.parse(localStorage.getItem(SCROLL_POS_KEY) || '{}');
        return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
      } catch (_) {
        return {};
      }
    }

    function getSavedStudyScrollPos(studyId) {
      if (!studyId) return 0;
      const map = loadScrollPosMap();
      const entry = map[studyId];
      const y = entry && typeof entry === 'object' ? Number(entry.y) : Number(entry);
      return Number.isFinite(y) && y > 80 ? Math.round(y) : 0;
    }

    function saveStudyScrollPos(studyId, y) {
      if (!studyId || !Number.isFinite(y)) return;
      try {
        const map = loadScrollPosMap();
        map[studyId] = { y: Math.max(0, Math.round(y)), ts: Date.now() };
        const entries = Object.entries(map)
          .sort((a, b) => (Number(b[1] && b[1].ts) || 0) - (Number(a[1] && a[1].ts) || 0))
          .slice(0, 20);
        const pruned = {};
        entries.forEach(([k, v]) => { pruned[k] = v; });
        localStorage.setItem(SCROLL_POS_KEY, JSON.stringify(pruned));
      } catch (_) {}
    }

    window.addEventListener('scroll', () => {
      const readerView = document.getElementById('view-reader');
      if (!readerView || readerView.classList.contains('hidden')) return;
      if (!state.currentStudy || !state.currentStudy.id || state.qtSession) return;
      if (document.body.classList.contains('worship-mode-open')) return;
      const bibleOpen = document.getElementById('bible-drawer-backdrop');
      if (bibleOpen && !bibleOpen.classList.contains('hidden')) return;
      const notesOpen = document.getElementById('notes-drawer-backdrop');
      if (notesOpen && !notesOpen.classList.contains('hidden')) return;
      const sid = state.currentStudy.id;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (_scrollSaveTimer) clearTimeout(_scrollSaveTimer);
      _scrollSaveTimer = setTimeout(() => {
        _scrollSaveTimer = null;
        if (state.currentStudy && state.currentStudy.id === sid && !state.qtSession) {
          saveStudyScrollPos(sid, y);
        }
      }, 280);
    }, { passive: true });

    function renderReaderDepthBridge(study) {
      const box = document.getElementById('reader-depth-bridge');
      if (!box) return;
      if (!study || state.qtSession) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      const catalog = (state.studiesByLang && state.studiesByLang[state.lang]) || [];
      const isKo = state.lang === 'km';
      const curMode = (study.mode || '').toLowerCase();
      const bOrd = Number(study.bookOrder || 0);
      const chNum = Number(study.chapter || parseVerseTuple(study)[1] || 0);
      const bookMeta = BOOK_BY_ORDER.get(bOrd);
      const bookName = bookMeta ? (isKo ? bookMeta.ko : bookMeta.en) : (study.book || '');

      const bookAll = catalog.filter(x => Number(x.bookOrder) === bOrd);
      const chStudies = bookAll.filter(x => (x.mode || '').toLowerCase() === 'chapter').sort(compareStudies);
      const disectAll = bookAll.filter(x => (x.mode || '').toLowerCase() === 'disect').sort(compareStudies);
      const sameChDisects = disectAll.filter(x => Number(x.chapter || parseVerseTuple(x)[1] || 0) === chNum);
      const sameChStudy = chStudies.find(x => Number(x.chapter || parseVerseTuple(x)[1] || 0) === chNum);

      let html = '';
      if (curMode === 'chapter' && sameChDisects.length > 0) {
        html = `
          <div class="reader-depth-title">✦ ${escapeHtml(isKo ? `${bookName} ${chNum}장 더 깊이보기 (절별 깊이보기)` : `Go Deeper in ${bookName} ${chNum} (Verse-by-Verse)`)}</div>
          <div class="reader-depth-pills">
            ${sameChDisects.map(d => `<button type="button" class="reader-depth-pill primary" data-bridge-id="${escapeHtml(d.id)}" data-bridge-mode="disect">${escapeHtml(d.verseRange || d.label)} →</button>`).join('')}
          </div>
        `;
      } else if (curMode === 'disect' && (sameChStudy || sameChDisects.length > 1)) {
        html = `
          <div class="reader-depth-title">📖 ${escapeHtml(isKo ? `${bookName} ${chNum}장 말씀 연결` : `${bookName} Chapter ${chNum} Study Flow`)}</div>
          <div class="reader-depth-pills">
            ${sameChStudy ? `<button type="button" class="reader-depth-pill secondary" data-bridge-id="${escapeHtml(sameChStudy.id)}" data-bridge-mode="chapter">📖 ${escapeHtml(isKo ? `${chNum}장 전체 묵상` : `Ch. ${chNum} Overview`)}</button>` : ''}
            ${sameChDisects.map(d => `<button type="button" class="reader-depth-pill${d.id === study.id ? ' is-current' : ''}" data-bridge-id="${escapeHtml(d.id)}" data-bridge-mode="disect">${escapeHtml(d.verseRange || d.label)}</button>`).join('')}
          </div>
        `;
      } else if (curMode === 'full' && chStudies.length > 0) {
        const firstCh = chStudies[0];
        html = `
          <div class="reader-depth-title">📚 ${escapeHtml(isKo ? `${bookName} 장별 묵상으로 이어가기` : `Continue into ${bookName} Chapters`)}</div>
          <div class="reader-depth-pills">
            <button type="button" class="reader-depth-pill secondary" data-bridge-id="${escapeHtml(firstCh.id)}" data-bridge-mode="chapter">${escapeHtml(isKo ? `${bookName} ${firstCh.chapter || 1}장 시작하기 →` : `Start ${bookName} Ch. ${firstCh.chapter || 1} →`)}</button>
          </div>
        `;
      }

      if (!html) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }
      box.innerHTML = html;
      box.classList.remove('hidden');
      box.querySelectorAll('[data-bridge-id]').forEach(btn => {
        btn.onclick = () => {
          const targetId = btn.dataset.bridgeId;
          const m = btn.dataset.bridgeMode;
          const pool = m === 'disect' ? disectAll : chStudies;
          const target = pool.find(x => x.id === targetId) || bookAll.find(x => x.id === targetId);
          if (target) {
            state.selectedBookOrder = bOrd;
            state.bookHubTab = m === 'disect' ? 'disect' : 'chapter';
            state.mode = state.bookHubTab;
            openStudy(target, pool);
          }
        };
      });
    }

    let _sectionTabsScrollHandler = null;
    let _sectionTabsOutsideHandler = null;

    function teardownReaderSectionTabs() {
      const pile = document.getElementById('reader-sticky-pile');
      if (pile) {
        pile.classList.add('hidden');
        pile.innerHTML = '';
      }
      if (_sectionTabsScrollHandler) {
        window.removeEventListener('scroll', _sectionTabsScrollHandler);
        _sectionTabsScrollHandler = null;
      }
      if (_sectionTabsOutsideHandler) {
        document.removeEventListener('click', _sectionTabsOutsideHandler);
        _sectionTabsOutsideHandler = null;
      }
    }

    function buildReaderSectionTabs() {
      teardownReaderSectionTabs();
      const pile = document.getElementById('reader-sticky-pile');
      const bodyEl = document.getElementById('reader-body');
      if (!pile || !bodyEl) return;

      const isKo = state.lang === 'km';
      const items = [];
      const seenKinds = new Set();

      const cards = bodyEl.querySelectorAll('.worship-card, .leader-section');
      cards.forEach((card, idx) => {
        const rawEl = card.querySelector('.prayer-toggle-title, h2, h3, .leader-bar-title');
        const rawText = rawEl ? (rawEl.textContent || '').trim() : '';
        let kind = 'theme';
        let label = '';

        if (card.id === 'opening-prayer-card' || card.classList.contains('card-prayer') || /기도|prayer/i.test(rawText)) {
          kind = 'prayer';
          label = isKo ? '🙏 기도문' : '🙏 Prayer';
        } else if (card.classList.contains('card-narrative') || /서사|연결|흐름|배경|narrative/i.test(rawText)) {
          kind = 'narrative';
          label = isKo ? '🔗 서사 연결' : '🔗 Narrative';
        } else if (/핵심|주제|theme|core|key\s*point|overview|요약/i.test(rawText)) {
          kind = 'theme';
          label = isKo ? '✨ 핵심 주제' : '✨ Key Theme';
        } else if (card.classList.contains('card-thinking') || /critical|thinking|적용|성찰|생각/i.test(rawText)) {
          kind = 'thinking';
          label = isKo ? '💭 삶에 적용하기' : '💭 Critical Thinking';
        } else if (card.classList.contains('card-questions') || /말씀\s*질문|질문|question/i.test(rawText)) {
          kind = 'questions';
          label = isKo ? '❓ 말씀 질문' : '❓ Questions';
        } else if (card.classList.contains('leader-section') || /리더|leader/i.test(rawText)) {
          kind = 'leader';
          label = isKo ? '🔑 리더 해설' : '🔑 Leader';
        } else {
          const clean = rawText.replace(/^[^\w가-힣]+/, '').slice(0, 14);
          label = clean || (isKo ? `항목 ${idx + 1}` : `Part ${idx + 1}`);
        }

        const key = kind + '_' + label;
        if (seenKinds.has(key)) return;
        seenKinds.add(key);

        if (!card.id) card.id = `bsfa-sec-${idx}`;
        items.push({ el: card, id: card.id, kind, label });
      });

      // 2) Single calm reflection card right after Critical Thinking (or Questions), before Leader Answers — works for BOTH regular studies & Q.T.
      if (!bodyEl.querySelector('#bsfa-inline-note-cta')) {
        const leaderSec = bodyEl.querySelector('.leader-section');
        const allWorshipCards = bodyEl.querySelectorAll('.worship-card');
        const anchorCard = allWorshipCards.length ? allWorshipCards[allWorshipCards.length - 1] : null;
        const noteCta = document.createElement('button');
        noteCta.type = 'button';
        noteCta.id = 'bsfa-inline-note-cta';
        noteCta.className = 'bsfa-inline-note-cta';
        noteCta.innerHTML = `
          <span class="binc-left">
            <span class="binc-ico" aria-hidden="true">📝</span>
            <span class="binc-copy">
              <strong>${escapeHtml(isKo ? '오늘의 묵상을 적어보세요' : 'Write Your Reflection')}</strong>
              <span>${escapeHtml(isKo ? '탭하면 바로 작성 · 내 기기에 자동 저장됩니다' : 'Tap to write now · Auto-saved on this device')}</span>
            </span>
          </span>
          <span class="binc-arrow" aria-hidden="true">→</span>
        `;
        noteCta.addEventListener('click', () => {
          if (typeof openNotesDrawer === 'function') openNotesDrawer();
          else document.getElementById('btn-fab-notes')?.click();
        });
        if (leaderSec && leaderSec.parentNode) {
          leaderSec.insertAdjacentElement('beforebegin', noteCta);
        } else if (anchorCard && anchorCard.parentNode) {
          anchorCard.insertAdjacentElement('afterend', noteCta);
        } else {
          bodyEl.appendChild(noteCta);
        }
      }

      if (items.length < 1) return;

      let lastSignature = '';
      const updateStickyPile = () => {
        const readerView = document.getElementById('view-reader');
        if (!readerView || readerView.classList.contains('hidden')) {
          pile.classList.add('hidden');
          return;
        }
        const topbarH = document.getElementById('topbar')?.offsetHeight || 46;
        document.documentElement.style.setProperty('--topbar-h', topbarH + 'px');
        const threshold = topbarH + (pile.classList.contains('hidden') ? 8 : pile.offsetHeight + 8);

        const passed = [];
        items.forEach(item => {
          const rect = item.el.getBoundingClientRect();
          if (rect.top < threshold) {
            passed.push(item);
          }
        });

        const sig = passed.map(p => p.id).join('|');
        if (sig === lastSignature) return;
        lastSignature = sig;

        if (passed.length === 0) {
          pile.classList.add('hidden');
          pile.innerHTML = '';
          return;
        }

        pile.innerHTML = '';
        passed.forEach((item, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sticky-pile-chip' + (idx === passed.length - 1 ? ' is-latest' : '');
          btn.textContent = item.label;
          btn.addEventListener('click', () => {
            if (item.kind === 'prayer' && item.el.classList.contains('prayer-collapsed')) {
              document.getElementById('btn-opening-prayer-toggle')?.click();
            }
            if (item.kind === 'leader') {
              const lBtn = document.getElementById('btn-leader-toggle');
              const lWrap = document.getElementById('leader-wrap');
              if (lBtn && lWrap && (lWrap.classList.contains('locked') || lWrap.classList.contains('hidden'))) lBtn.click();
            }
            const tbH = document.getElementById('topbar')?.offsetHeight || 46;
            const pileH = pile.offsetHeight || 0;
            const y = item.el.getBoundingClientRect().top + window.scrollY - tbH - pileH - 8;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          });
          pile.appendChild(btn);
        });
        pile.classList.remove('hidden');
      };

      _sectionTabsScrollHandler = updateStickyPile;
      window.addEventListener('scroll', _sectionTabsScrollHandler, { passive: true });
      updateStickyPile();
    }

        function wireLeaderControls() {
      const wrap = document.getElementById('leader-wrap');
      if (!wrap) return;
      const isKoL = state.lang === 'km';
      const toggleBtn = document.getElementById('btn-leader-toggle');
      const pill = document.getElementById('lbl-leader-pill');
      const showLbl = isKoL ? '해설 보기 ▾' : 'Show Answers ▾';
      const hideLbl = isKoL ? '해설 숨기기 ▴' : 'Hide Answers ▴';

      const setRevealed = (val) => {
        state.leaderRevealed = val;
        wrap.classList.toggle('locked', !val);
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(!!val));
        if (pill) pill.textContent = val ? hideLbl : showLbl;
        document.getElementById('dock-leader')?.classList.toggle('active', val);
        const icoL = document.getElementById('ico-dock-leader');
        if (icoL) icoL.textContent = val ? '✓' : '👁';
      };

      if (toggleBtn) toggleBtn.onclick = () => setRevealed(!state.leaderRevealed);
    }

    function updateDockState() {
      const hasStudy = !!state.currentStudy;
      const isSingleOrUnifiedQt = Boolean(
        state.qtSession &&
        (state.qtSession.unified !== false || !Array.isArray(state.qtSession.parts) || state.qtSession.parts.length <= 1)
      );
      const idx = hasStudy ? state.currentList.findIndex(x => x.id === state.currentStudy.id) : -1;
      const prevDis = !hasStudy || isSingleOrUnifiedQt || idx <= 0;
      const nextDis = !hasStudy || isSingleOrUnifiedQt || idx < 0 || idx >= state.currentList.length - 1;
      const dockPrev = document.getElementById('dock-prev');
      const dockNext = document.getElementById('dock-next');
      if (dockPrev) {
        dockPrev.disabled = prevDis;
        dockPrev.classList.toggle('hidden', isSingleOrUnifiedQt);
      }
      if (dockNext) {
        dockNext.disabled = nextDis;
        dockNext.classList.toggle('hidden', isSingleOrUnifiedQt);
      }
      const pf = document.getElementById('dock-prev-float');
      const nf = document.getElementById('dock-next-float');
      if (pf) {
        pf.disabled = prevDis;
        pf.classList.toggle('hidden', isSingleOrUnifiedQt);
      }
      if (nf) {
        nf.disabled = nextDis;
        nf.classList.toggle('hidden', isSingleOrUnifiedQt);
      }
      const topNav = document.getElementById('reader-top-nav');
      if (topNav) topNav.classList.toggle('hidden', isSingleOrUnifiedQt);
      const tp = document.getElementById('reader-top-prev');
      const tn = document.getElementById('reader-top-next');
      const tlp = document.getElementById('lbl-top-prev');
      const tln = document.getElementById('lbl-top-next');
      if (tp) tp.disabled = prevDis;
      if (tn) tn.disabled = nextDis;
      if (tlp) tlp.textContent = state.qtSession ? (state.lang === 'km' ? '이전 본문' : 'Prev Passage') : (state.lang === 'km' ? '이전 말씀' : 'Previous');
      if (tln) tln.textContent = state.qtSession ? (state.lang === 'km' ? '다음 본문' : 'Next Passage') : (state.lang === 'km' ? '다음 말씀' : 'Next');
      ['dock-leader', 'dock-bookmark', 'dock-share', 'dock-print'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = !hasStudy;
      });
      ['dock-bookmark', 'dock-share'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !hasStudy);
      });
      const isBm = hasStudy && state.bookmarks.has(state.currentStudy.id);
      const bmBtn = document.getElementById('dock-bookmark');
      if (bmBtn) {
        const icoBm = document.getElementById('ico-dock-bm');
        const lblBm = document.getElementById('lbl-dock-bm');
        const isKoDock = state.lang === 'km';
        if (icoBm) icoBm.textContent = isBm ? '★' : '☆';
        else bmBtn.textContent = isBm ? '★' : '☆';
        if (lblBm) lblBm.textContent = isBm ? (isKoDock ? '저장됨' : 'Saved') : (isKoDock ? '저장' : 'Save');
        bmBtn.classList.toggle('active', !!isBm);
      }
      document.getElementById('dock-leader').classList.toggle('active', hasStudy && state.leaderRevealed);
      const icoL = document.getElementById('ico-dock-leader');
      if (icoL) icoL.textContent = (hasStudy && state.leaderRevealed) ? '✓' : '👁';
    }

    function showToast(msg, durationMs) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => el.classList.remove('show'), Number(durationMs) || 3200);
    }

    // =========================================================================
    // 8. Global Event Listeners & Immersive Scroll Chrome
    // =========================================================================
    function findBestLanguageMatch(cur, targetStudies) {
      if (!cur || !Array.isArray(targetStudies) || !targetStudies.length) return null;
      const curBook = Number(cur.bookOrder);
      const curMode = (cur.mode || '').toLowerCase();
      const curTup = parseVerseTuple(cur); // [bookOrder, ch, v1, v2]
      const curCh = curTup[1] || Number(cur.chapter) || 0;

      // 1. Exact match: same bookOrder + same mode + same chapter + same verse tuple
      let match = targetStudies.find(s => {
        if (Number(s.bookOrder) !== curBook) return false;
        if ((s.mode || '').toLowerCase() !== curMode) return false;
        const t = parseVerseTuple(s);
        return t[1] === curTup[1] && t[2] === curTup[2] && t[3] === curTup[3];
      });
      if (match) return { study: match, fallbackNote: null };

      // 2. Overlapping verse range in same book + mode + chapter (for Disect splits that differ slightly)
      if (curMode === 'disect' && curCh > 0) {
        match = targetStudies.find(s => {
          if (Number(s.bookOrder) !== curBook || (s.mode || '').toLowerCase() !== 'disect') return false;
          const t = parseVerseTuple(s);
          return t[1] === curCh && (t[2] <= curTup[3] && t[3] >= curTup[2]);
        });
        if (match) return { study: match, fallbackNote: null };
      }

      // 3. Same book + same chapter in Chapter mode (e.g., Disect or Full -> Chapter)
      if (curCh > 0) {
        match = targetStudies.find(s =>
          Number(s.bookOrder) === curBook &&
          (s.mode || '').toLowerCase() === 'chapter' &&
          (parseVerseTuple(s)[1] === curCh || Number(s.chapter) === curCh)
        );
        if (match) return { study: match, fallbackNote: 'chapter' };
      }

      // 4. Same book (e.g., KM Full overview -> EM Chapter 1 of same book)
      match = targetStudies.find(s => Number(s.bookOrder) === curBook && (s.mode || '').toLowerCase() === 'chapter')
        || targetStudies.find(s => Number(s.bookOrder) === curBook);
      if (match) return { study: match, fallbackNote: 'book' };

      return null;
    }

    let _langSwitchInFlight = false;
    async function switchLanguageInstant(targetLang) {
      const prevLang = state.lang;
      if (!targetLang || targetLang === prevLang || _langSwitchInFlight) return;
      _langSwitchInFlight = true;
      const dockLangEl = document.getElementById('dock-lang');
      if (dockLangEl) dockLangEl.classList.add('is-switching');

      // 1) Instant 0ms optimistic UI & open-popup refresh before network fetch
      state.lang = targetLang;
      localStorage.setItem('bsfa_lang', targetLang);
      applyThemeAndFont();
      try { window.dispatchEvent(new CustomEvent('bsfa:langchange', { detail: { lang: targetLang } })); } catch (_) {}

      try {
        const targetStudies = await loadLanguageCatalog(targetLang);
        if (!targetStudies || !targetStudies.length) {
          state.lang = prevLang;
          localStorage.setItem('bsfa_lang', prevLang);
          applyThemeAndFont();
          try { window.dispatchEvent(new CustomEvent('bsfa:langchange', { detail: { lang: prevLang } })); } catch (_) {}
          showToast(targetLang === 'em'
            ? 'English study catalog could not be loaded.'
            : '한국어 성경공부 목록을 불러올 수 없습니다.');
          return;
        }

        const inReader = !document.getElementById('view-reader').classList.contains('hidden') && state.currentStudy;

        if (inReader) {
          const cur = state.currentStudy;
          const savedAnchor = captureReaderScrollAnchor();
          const prevQtSession = state.qtSession ? { ...state.qtSession } : null;
          if (prevQtSession && typeof flushAnyOpenNoteInputs === 'function') {
            flushAnyOpenNoteInputs();
          }

          state.lang = targetLang;
          localStorage.setItem('bsfa_lang', state.lang);
          applyThemeAndFont();

          // Containerized Q.T. language carry-over: stay inside the Daily Q.T. Container!
          if (prevQtSession) {
            const prevIdx = Math.max(0, (prevQtSession.parts || []).findIndex(p => p.id === cur.id));
            const curTup = parseVerseTuple(cur);
            const targetSess = await resolveQtSession(prevQtSession.plan || 'living_life', targetStudies, prevQtSession.date);
            if (targetSess && targetSess.parts && targetSess.parts.length) {
              let nextIdx = targetSess.parts.findIndex(p => {
                const pt = parseVerseTuple(p);
                return pt[0] === curTup[0] && pt[1] === curTup[1] && pt[2] <= (curTup[3] || curTup[2]) && (pt[3] || pt[2]) >= curTup[2];
              });
              if (nextIdx < 0) nextIdx = Math.min(prevIdx, targetSess.parts.length - 1);
              await openLivingLifePart(targetSess, nextIdx, { preserveScroll: savedAnchor });
              if (typeof renderDailyQtCard === 'function') await renderDailyQtCard(targetStudies);
              if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
              if (typeof renderNotesDrawer === 'function' && !document.getElementById('notes-drawer-backdrop')?.classList.contains('hidden')) {
                renderNotesDrawer();
              }
              return;
            }
          }

          const found = findBestLanguageMatch(cur, targetStudies);

          if (found && found.study) {
            const match = found.study;
            state.mode = (match.mode || state.mode || 'chapter').toLowerCase();
            localStorage.setItem('bsfa_mode', state.mode);
            const modeList = targetStudies
              .filter(s => (s.mode || '').toLowerCase() === state.mode)
              .sort(compareStudies);
            await openStudy(match, modeList, { qtSession: null, preserveScroll: savedAnchor });
            if (typeof renderDailyQtCard === 'function') await renderDailyQtCard(targetStudies);
            if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
            if (typeof renderNotesDrawer === 'function' && !document.getElementById('notes-drawer-backdrop')?.classList.contains('hidden')) {
              renderNotesDrawer();
            }
            if (found.fallbackNote === 'book') {
              showToast(targetLang === 'em'
                ? 'Switched to English (opened Chapter view for this book).'
                : '한국어 버전으로 전환되었습니다.');
            }
            return;
          }

          // No matching book in target language: switch cleanly to target Library instead of blocking
          state.selectedBookOrder = null;
          const availModes = ['chapter', 'disect', 'full'].filter(m => targetStudies.some(s => (s.mode || '').toLowerCase() === m));
          if (availModes.length && !availModes.includes((state.mode || '').toLowerCase())) {
            state.mode = availModes[0];
            localStorage.setItem('bsfa_mode', state.mode);
          }
          await renderLibrary();
          showToast(targetLang === 'em'
            ? 'Switched to English — this specific passage is not in English yet.'
            : '한국어로 전환되었습니다 — 해당 본문은 아직 준비 중입니다.');
          return;
        }

        // Library / Book Hub screen: switch language right in place without jumping to top!
        const savedLibScrollY = window.scrollY || 0;
        const availModes = ['chapter', 'disect', 'full'].filter(m => targetStudies.some(s => (s.mode || '').toLowerCase() === m));
        if (availModes.length && !availModes.includes((state.mode || '').toLowerCase())) {
          state.mode = availModes[0];
          localStorage.setItem('bsfa_mode', state.mode);
        }
        if (state.selectedBookOrder !== null) {
          const hasBook = targetStudies.some(s => Number(s.bookOrder) === Number(state.selectedBookOrder));
          if (!hasBook) state.selectedBookOrder = null;
        }

        state.lang = targetLang;
        localStorage.setItem('bsfa_lang', state.lang);
        const libContentEl = document.getElementById('library-content');
        const prevLibH = (savedLibScrollY > 0 && libContentEl) ? libContentEl.offsetHeight : 0;
        if (prevLibH > 0 && libContentEl) libContentEl.style.minHeight = prevLibH + 'px';
        await renderLibrary();
        if (savedLibScrollY > 0) {
          const restoreLibY = () => {
            const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            window.scrollTo(0, Math.min(savedLibScrollY, maxY));
          };
          restoreLibY();
          requestAnimationFrame(() => {
            if (libContentEl) libContentEl.style.minHeight = '';
            restoreLibY();
          });
          setTimeout(restoreLibY, 100);
        }
      } finally {
        _langSwitchInFlight = false;
        const dockLangEl = document.getElementById('dock-lang');
        if (dockLangEl) dockLangEl.classList.remove('is-switching');
        try { window.dispatchEvent(new CustomEvent('bsfa:langchange', { detail: { lang: state.lang } })); } catch (_) {}
      }
    }

    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
      btn.onclick = () => switchLanguageInstant(btn.dataset.langBtn);
    });

    // Background-prefetch the other language catalog after initial boot so first toggle is instant
    setTimeout(() => {
      try {
        const other = state.lang === 'km' ? 'em' : 'km';
        if (!state.studiesByLang[other]) loadLanguageCatalog(other);
      } catch (_) {}
    }, 900);

    // Centralized P2 History & Overlay Stack Helpers (Android Edge-Swipe / Mobile Back safe)
    window._bsfaIgnorePopstateCount = window._bsfaIgnorePopstateCount || 0;
    window._bsfaPopstateHandledAt = 0;
    window.bsfaMarkPopstateHandled = function bsfaMarkPopstateHandled() {
      window._bsfaPopstateHandledAt = Date.now();
    };
    window.bsfaSafeHistoryBack = function bsfaSafeHistoryBack() {
      try {
        window._bsfaIgnorePopstateCount = (window._bsfaIgnorePopstateCount || 0) + 1;
        setTimeout(() => {
          if (window._bsfaIgnorePopstateCount > 0) window._bsfaIgnorePopstateCount -= 1;
        }, 400);
        history.back();
      } catch (_) {
        if (window._bsfaIgnorePopstateCount > 0) window._bsfaIgnorePopstateCount -= 1;
      }
    };
    window.bsfaPushOverlay = function bsfaPushOverlay(name) {
      if (!name) return;
      try {
        if (!history.state || history.state.bsfaOverlay !== name) {
          history.pushState({ bsfaOverlay: name, bsfaFromApp: true }, '');
        }
      } catch (_) {}
    };
    window.bsfaPopOverlayIfTop = function bsfaPopOverlayIfTop(name, fromPopstate) {
      if (fromPopstate || !name) return;
      try {
        if (history.state && history.state.bsfaOverlay === name && !history.state.bsfaSentinel) {
          window._bsfaIgnorePopstateCount = (window._bsfaIgnorePopstateCount || 0) + 1;
          setTimeout(() => {
            if (window._bsfaIgnorePopstateCount > 0) window._bsfaIgnorePopstateCount -= 1;
          }, 400);
          history.back();
        }
      } catch (_) {
        if (window._bsfaIgnorePopstateCount > 0) window._bsfaIgnorePopstateCount -= 1;
      }
    };
    // v0.2.9: Lightweight native haptic helper (Android vibrate; safe no-op on iOS/reduced-motion)
    window.bsfaHaptic = function bsfaHaptic(kind) {
      try {
        if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (kind === 'success') navigator.vibrate([12, 28, 12]);
        else navigator.vibrate(10);
      } catch (_) {}
    };

    window.bsfaCloseTopActiveOverlay = function bsfaCloseTopActiveOverlay(fromPopstate) {
      const checks = [
        ['bsfa-app-guide-modal', () => document.getElementById('bsfa-ag-close')?.click()],
        ['bsfa-qt-history-modal', () => document.getElementById('bsfa-qt-hist-close')?.click()],
        ['bsfa-toc-sheet', () => document.getElementById('bsfa-toc-close')?.click()],
        ['qt-blessing-modal', () => window.closeQtBlessingModal && window.closeQtBlessingModal(fromPopstate)],
        ['bsfa-global-search-modal', () => window.closeGlobalSearch && window.closeGlobalSearch(fromPopstate)],
        ['progress-modal', () => window.closeProgressModal ? window.closeProgressModal(fromPopstate) : document.getElementById('progress-modal')?.classList.add('hidden')],
        ['cloud-sync-modal', () => window.closeCloudSyncModal ? window.closeCloudSyncModal(fromPopstate) : document.getElementById('cloud-sync-modal')?.classList.add('hidden')],
        ['cloud-sync-prompt-modal', () => window.closeCloudSyncPromptModal ? window.closeCloudSyncPromptModal(fromPopstate) : document.getElementById('cloud-sync-prompt-modal')?.classList.add('hidden')],
        ['ios-install-modal', () => window.closeSmartInstallGuide ? window.closeSmartInstallGuide(fromPopstate) : document.getElementById('ios-install-modal')?.classList.add('hidden')],
        ['release-update-modal', () => window.closeWhatsNewSheet ? window.closeWhatsNewSheet(fromPopstate) : document.getElementById('release-update-modal')?.classList.add('hidden')],
        ['report-modal', () => document.getElementById('report-modal')?.classList.add('hidden')],
        ['noti-opt-modal', () => document.getElementById('noti-opt-modal')?.classList.add('hidden')],
        ['tips-tour-overlay', () => document.getElementById('tips-tour-overlay')?.classList.add('hidden')],
        ['kakao-escape-modal', () => document.getElementById('kakao-escape-modal')?.classList.add('hidden')],
        ['bible-drawer-backdrop', () => window.closeBibleDrawer && window.closeBibleDrawer(fromPopstate)],
        ['notes-drawer-backdrop', () => window.closeNotesDrawer && window.closeNotesDrawer(fromPopstate)],
        ['bsfa-worship-modal', () => window.closeWorshipMode && window.closeWorshipMode(fromPopstate)],
        ['about-info-modal', () => window.closeAboutModal && window.closeAboutModal(fromPopstate)],
        ['qt-float-backdrop', () => window.closeQtFloatSheet && window.closeQtFloatSheet(fromPopstate)],
        ['left-nav-drawer-backdrop', () => window.closeLeftDrawer && window.closeLeftDrawer(fromPopstate)]
      ];
      for (const [elId, closer] of checks) {
        const el = document.getElementById(elId);
        if (el && !el.classList.contains('hidden')) {
          closer();
          return true;
        }
      }
      return false;
    };
    window.navigateBackOneStep = function navigateBackOneStep() {
      // 1. Active overlay first
      if (window.bsfaCloseTopActiveOverlay(false)) return;

      // 2. Book chapters -> Home
      const inLibBookView = !document.getElementById('view-library')?.classList.contains('hidden') && state.selectedBookOrder != null;
      if (inLibBookView) {
        if (history.state && history.state.bsfaView === 'book' && history.state.bsfaFromApp && !history.state.bsfaSentinel) {
          try { history.back(); return; } catch (_) {}
        }
        state.selectedBookOrder = null;
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('id'); cleanUrl.searchParams.delete('qt'); cleanUrl.searchParams.delete('qdate');
          history.replaceState({ bsfaView: 'home', bsfaSentinel: true }, '', cleanUrl.pathname + cleanUrl.search);
        } catch (_) {}
        renderLibrary();
        return;
      }

      // 3. Reader / Q.T. -> previous in-app view (Book Chapters or Home) without wiping stack
      const wasQt = !!state.qtSession;
      if (wasQt && typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
      if (history.state && history.state.bsfaView === 'reader' && history.state.bsfaFromApp && !history.state.bsfaSentinel) {
        try { history.back(); return; } catch (_) {}
      }

      if (wasQt) {
        state.qtSession = null;
        state.selectedBookOrder = null;
      }
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('id'); cleanUrl.searchParams.delete('qt'); cleanUrl.searchParams.delete('qdate');
        const nextView = (!wasQt && state.selectedBookOrder != null)
          ? { bsfaView: 'book', bookOrder: state.selectedBookOrder, mode: state.mode, bsfaFromApp: true }
          : { bsfaView: 'home', bsfaSentinel: true };
        history.replaceState(nextView, '', cleanUrl.pathname + cleanUrl.search);
      } catch (_) {}
      renderLibrary();
    };

    window.bsfaExitReaderToHome = function bsfaExitReaderToHome() {
      if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
      state.selectedBookOrder = null;
      state.qtSession = null;
      state.showBookmarksOnly = false;
      state.searchQuery = '';
      const searchEl = document.getElementById('search-input');
      if (searchEl) searchEl.value = '';
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('id'); cleanUrl.searchParams.delete('qt'); cleanUrl.searchParams.delete('qdate');
        history.replaceState({ bsfaView: 'home', bsfaSentinel: true, bsfaV1Tab: 'today' }, '', cleanUrl.pathname + cleanUrl.search);
      } catch (_) {}
      renderLibrary();
    };
    document.getElementById('btn-home').onclick = window.bsfaExitReaderToHome;

    document.getElementById('btn-back-library').onclick = () => {
      window.navigateBackOneStep();
    };

    document.getElementById('btn-bookmarks-filter').onclick = () => {
      state.showBookmarksOnly = !state.showBookmarksOnly;
      renderLibrary();
    };

    document.getElementById('search-input').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderLibrary();
    });

    document.getElementById('dock-prev').onclick = () => {
      if (state.qtSession && state.qtSession.parts && state.qtSession.parts.length) {
        if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
        const curIdx = state.qtSession.parts.findIndex(x => x.id === state.currentStudy?.id);
        if (curIdx > 0) openLivingLifePart(state.qtSession, curIdx - 1);
        return;
      }
      const idx = state.currentList.findIndex(x => x.id === state.currentStudy?.id);
      if (idx > 0) openStudy(state.currentList[idx - 1], state.currentList, { qtSession: null });
    };
    document.getElementById('dock-next').onclick = () => {
      if (state.qtSession && state.qtSession.parts && state.qtSession.parts.length) {
        if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
        const curIdx = state.qtSession.parts.findIndex(x => x.id === state.currentStudy?.id);
        if (curIdx >= 0 && curIdx + 1 < state.qtSession.parts.length) openLivingLifePart(state.qtSession, curIdx + 1);
        return;
      }
      const idx = state.currentList.findIndex(x => x.id === state.currentStudy?.id);
      if (idx >= 0 && idx + 1 < state.currentList.length) openStudy(state.currentList[idx + 1], state.currentList, { qtSession: null });
    };
    document.getElementById('dock-leader').onclick = () => {
      const btn = document.getElementById('btn-leader-toggle');
      if (btn) btn.click();
    };
    document.getElementById('dock-lang').onclick = () => {
      switchLanguageInstant(state.lang === 'km' ? 'em' : 'km');
    };
    document.getElementById('dock-aa').onclick = () => {
      document.getElementById('aa-popover').classList.toggle('open');
    };
    document.getElementById('btn-lib-fav-toggle')?.addEventListener('click', () => {
      state.showBookmarksOnly = !state.showBookmarksOnly;
      state.selectedBookOrder = null;
      applyThemeAndFont();
      renderLibrary();
    });
    document.getElementById('dock-bookmark').onclick = () => {
      if (!state.currentStudy) return;
      const t = UI_TEXT[state.lang];
      const sid = state.currentStudy.id;
      const wasSaved = state.bookmarks.has(sid);
      if (!wasSaved) {
        state.bookmarks.add(sid);
        localStorage.setItem('bsfa_bookmarks', JSON.stringify([...state.bookmarks]));
        applyThemeAndFont();
        updateDockState();
        showToast(t.saved);
      }
      openBookmarkSectionModal(sid, { label: state.currentStudy.label || '' });
    };
    function legacyCopyToClipboard(text) {
      try {
        const ta = document.createElement('textarea');
        ta.value = String(text || '');
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return !!ok;
      } catch (_) {
        return false;
      }
    }
    window.bsfaLegacyCopyText = legacyCopyToClipboard;
    async function copyTextSafely(text) {
      const value = String(text ?? '');
      if (!value) return false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(value);
          return true;
        }
      } catch (err) {
        console.warn('[BSFA:Clipboard]', err);
      }
      const ok = legacyCopyToClipboard(value);
      if (!ok) {
        console.warn('[BSFA:Clipboard] Legacy execCommand fallback failed');
      }
      return ok;
    }
    window.bsfaCopyTextSafely = copyTextSafely;
    document.getElementById('dock-share').onclick = async () => {
      const url = window.location.href;
      const shareTitle = state.currentStudy?.label || 'Bible Study For Me';
      if (navigator.share) {
        try {
          await navigator.share({ title: shareTitle, url });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          console.warn('[BSFA:Share]', err);
        }
      }
      if (await copyTextSafely(url)) {
        showToast(UI_TEXT[state.lang].copied);
      } else {
        showToast(state.lang === 'km' ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.');
      }
    };
    document.getElementById('dock-print').onclick = () => window.print();

    document.querySelectorAll('[data-theme-btn]').forEach(btn => {
      btn.onclick = () => {
        state.theme = btn.dataset.themeBtn;
        localStorage.setItem('bsfa_theme', state.theme);
        applyThemeAndFont();
      };
    });
    document.querySelectorAll('[data-font-size]').forEach(btn => {
      btn.onclick = () => {
        state.fontSize = Number(btn.dataset.fontSize) || 18;
        localStorage.setItem('bsfa_fontSize', state.fontSize);
        applyThemeAndFont();
      };
    });

    // Reading Progress Bar (Top Bar & Reader Controls Stay Always Pinned)
    window.addEventListener('scroll', () => {
      if (document.getElementById('view-reader').classList.contains('hidden')) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
      const _pb = document.getElementById('progress-bar'); if (_pb) _pb.style.width = pct + '%';
    }, { passive: true });

