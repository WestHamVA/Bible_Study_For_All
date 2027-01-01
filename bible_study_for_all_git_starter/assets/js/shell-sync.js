    // =========================================================================
    // 16. v7 Floating Bottom Pill Auto-Hide + More Sheet + Weekly Install Popup
    // =========================================================================
    (function wireV7UxAndWeeklyInstall() {
      const dock = document.getElementById('bottom-dock');
      const moreBtn = document.getElementById('dock-more');
      const morePop = document.getElementById('more-popover');
      const aaPop = document.getElementById('aa-popover');
      const aaBtn = document.getElementById('dock-aa');

      function syncV7Labels() {
        const isKo = state.lang === 'km';
        const setT = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setT('lbl-dock-more', isKo ? '더보기' : 'More');
        setT('lbl-dock-aa', isKo ? '글자 크기' : 'Text Size');
        setT('lbl-more-font', isKo ? '글자 크기' : 'Font Size');
        setT('lbl-dock-bible', isKo ? '성경' : 'Bible');
        setT('lbl-dock-notes', isKo ? '노트' : 'Notes');
        const hasStudy = !!(state.currentStudy && state.currentStudy.id);
        const isBmSync = !!(hasStudy && state.bookmarks.has(state.currentStudy.id));
        setT('lbl-dock-bm', isBmSync ? (isKo ? '저장됨' : 'Saved') : (isKo ? '저장' : 'Save'));
        setT('lbl-more-bm', isBmSync ? (isKo ? '저장됨' : 'Saved') : (isKo ? '저장' : 'Save'));
        setT('ico-more-bm', isBmSync ? '★' : '☆');
        const moreBmBtn = document.getElementById('more-bm-btn');
        if (moreBmBtn) {
          moreBmBtn.classList.toggle('is-saved', isBmSync);
          moreBmBtn.disabled = !hasStudy;
        }
        setT('ico-more-lang', isKo ? '한' : 'EN');
        setT('lbl-more-lang', '한/EN');
        setT('lbl-more-share', isKo ? '공유' : 'Share');
        const moreShareBtn = document.getElementById('more-share-btn');
        if (moreShareBtn) moreShareBtn.disabled = !hasStudy;
        setT('lbl-dock-print', isKo ? '인쇄' : 'Print');
        setT('lbl-top-favorites', isKo ? '즐겨찾기' : 'Favorites');
        setT('lbl-dock-noti', isKo ? '알림' : 'Alerts');
        setT('lbl-more-feedback', isKo ? '피드백' : 'Feedback');
        setT('lbl-wk-inst-title', isKo ? '📲 홈 화면에 앱 저장하기' : '📲 Save App to Your Screen');
        setT('lbl-wk-inst-desc', isKo
          ? '홈 화면에 앱을 저장해 두시면 매번 주소를 찾을 필요 없이 아이콘 한 번만 눌러 바로 열 수 있습니다.'
          : 'Save Bible Study For Me to your home screen for one-tap access and offline reading.');
        setT('lbl-wk-shot-btn', isKo ? '앱 설치' : 'Install App');
        setT('lbl-wk-shot-arrow', isKo ? '⬆ 화면 오른쪽 위 이 버튼을 눌러주세요!' : '⬆ Tap this button at the top right!');
        setT('btn-wk-inst-now', isKo ? '지금 설치 / 1-2-3 안내 보기' : 'Install / Show 1-2-3 Steps');
        setT('btn-wk-inst-later', isKo ? '다음 주에' : 'Later');
      }
      window.bsfaSyncMoreMenu = syncV7Labels;
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncV7Labels, 0)));
      syncV7Labels();

      // More sheet toggle
      if (moreBtn && morePop) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (aaPop) aaPop.classList.remove('open');
          morePop.classList.remove('from-topbar');
          syncV7Labels();
          morePop.classList.toggle('open');
        });
      }
      // Keep #more-popover open when tapping font-size buttons inside it
      morePop?.querySelectorAll('[data-font-size]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
        });
      });
      // Wire unified action buttons inside #more-popover
      document.getElementById('more-lang-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('dock-lang')?.click();
        setTimeout(syncV7Labels, 20);
      });
      document.getElementById('more-bm-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('dock-bookmark')?.click();
        setTimeout(syncV7Labels, 20);
      });
      document.getElementById('more-share-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (morePop) morePop.classList.remove('open');
        document.getElementById('dock-share')?.click();
      });
      document.getElementById('more-feedback-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (morePop) morePop.classList.remove('open');
        document.getElementById('dock-report')?.click();
      });
      // Clicking Aa+ inside legacy dock closes More and opens Aa+ popover cleanly
      if (aaBtn && morePop) {
        aaBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          morePop.classList.remove('open');
        });
      }
      // Clicking other More items closes More
      ['dock-leader', 'dock-print', 'btn-noti-toggle'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', () => {
          if (morePop) morePop.classList.remove('open');
        });
      });
      const rtMoreBtn = document.getElementById('bsfa-rt-more-btn');
      document.addEventListener('click', (e) => {
        if (morePop && !morePop.contains(e.target) && !moreBtn?.contains(e.target) && !rtMoreBtn?.contains(e.target)) {
          morePop.classList.remove('open');
        }
      });

      // v7.4 Keep floating 📖 & 📝 FABs lifted above #bottom-dock whenever it is visible
      function syncFabLift() {
        const isDockShowing = !!(dock && !dock.classList.contains('hidden') && !dock.classList.contains('dock-hidden'));
        document.body.classList.toggle('dock-visible', isDockShowing);
      }
      if (dock && typeof MutationObserver !== 'undefined') {
        new MutationObserver(syncFabLift).observe(dock, { attributes: true, attributeFilter: ['class'] });
      }
      syncFabLift();

      // Keep --topbar-h synced to exact #topbar height so sticky .nav-bar never overlaps or gaps
      const topbarEl = document.getElementById('topbar');
      function syncTopbarHeight() {
        if (!topbarEl) return;
        document.documentElement.style.setProperty('--topbar-h', topbarEl.offsetHeight + 'px');
      }
      syncTopbarHeight();
      window.addEventListener('resize', syncTopbarHeight, { passive: true });
      if (topbarEl && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(syncTopbarHeight).observe(topbarEl);
      }

      // Smart Auto-Hide on scroll down, pop back up on scroll up (or near top/bottom)
      let lastScrollY = window.scrollY;
      let scrollDelta = 0;
      window.addEventListener('scroll', () => {
        if (!dock || dock.classList.contains('hidden')) return;
        const curY = window.scrollY;
        const diff = curY - lastScrollY;
        lastScrollY = curY;

        const atTop = curY < 80;
        const atBottom = (window.innerHeight + curY) >= (document.documentElement.scrollHeight - 120);
        if (atTop || atBottom) {
          dock.classList.remove('dock-hidden');
          scrollDelta = 0;
          return;
        }
        // v1.6.2 Always-visible bottom dock: close popovers on scroll down, never hide the dock itself
        dock.classList.remove('dock-hidden');
        if (diff > 24) {
          if (morePop) morePop.classList.remove('open');
          if (aaPop) aaPop.classList.remove('open');
        }
      }, { passive: true });


    })();

    (function wireShellSyncAndTips() {
      // v1.0.1 Hotfix: Labeled FAB Sync, Prominent Install Hero Banner, and Dynamic 개역개정/ESV Links
      function syncV101Ui() {
        const isKo = state.lang === 'km';
        const bibleLbl = document.getElementById('lbl-fab-bible');
        const notesLbl = document.getElementById('lbl-fab-notes');
        if (bibleLbl) bibleLbl.textContent = isKo ? '성경' : 'Bible';
        if (notesLbl) {
          notesLbl.textContent = state.qtSession
            ? (isKo ? 'Q.T. 노트' : 'Q.T. Note')
            : (isKo ? '노트' : 'Notes');
        }
        const extHint = document.getElementById('lbl-bible-ext-hint');
        if (extHint) extHint.textContent = isKo ? '공식 번역본 바로 보기:' : 'Open Official Translations:';
      }


      // Keep 개역개정 & ESV links synced to the currently open book & chapter in Bible Drawer
      const BSKOREA_CODES = [
        '', 'gen','exo','lev','num','deu','jos','jdg','rut','1sa','2sa','1ki','2ki','1ch','2ch','ezr','neh','est','job','psa','pro','ecc','sng','isa','jer','lam','ezk','dan','hos','jol','amo','oba','jnh','mic','nam','hab','zep','hag','zec','mal',
        'mat','mrk','luk','jhn','act','rom','1co','2co','gal','eph','php','col','1th','2th','1ti','2ti','tit','phm','heb','jas','1pe','2pe','1jn','2jn','3jn','jud','rev'
      ];
      function syncBibleExternalLinks() {
        const order = Number(bibleState.bookOrder || 1);
        const ch = Number(bibleState.chapter || 1);
        const isKo = state.lang === 'km';
        const bookMeta = BIBLE_BOOKS.find(b => b.order === order) || { en: 'Genesis', ko: '창세기' };
        const bsCode = BSKOREA_CODES[order] || 'gen';
        const nkrvEl = document.getElementById('link-bible-nkrv');
        const esvEl = document.getElementById('link-bible-esv');
        const navCurEl = document.getElementById('lbl-bible-nav-cur');
        if (nkrvEl) nkrvEl.href = `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=${bsCode}&chap=${ch}`;
        if (esvEl) esvEl.href = `https://www.esv.org/${encodeURIComponent(bookMeta.en + ' ' + ch)}/`;
        if (navCurEl) {
          navCurEl.textContent = isKo
            ? `${bookMeta.ko || bookMeta.en} ${ch}장 · 변경`
            : `${bookMeta.en} ${ch} · Change`;
        }
      }
      document.getElementById('btn-toggle-bible-nav')?.addEventListener('click', () => {
        const wrap = document.getElementById('bible-selects-wrap');
        const btn = document.getElementById('btn-toggle-bible-nav');
        if (!wrap || !btn) return;
        const willOpen = wrap.classList.contains('hidden');
        wrap.classList.toggle('hidden', !willOpen);
        btn.setAttribute('aria-expanded', String(willOpen));
      });
      ['bible-book-select', 'bible-ch-select', 'bible-sec-select'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => setTimeout(syncBibleExternalLinks, 30));
      });
      const _bdSyncEl = document.getElementById('bible-drawer-backdrop');
      if (_bdSyncEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => {
          if (!_bdSyncEl.classList.contains('hidden')) {
            document.getElementById('bible-selects-wrap')?.classList.add('hidden');
            document.getElementById('btn-toggle-bible-nav')?.setAttribute('aria-expanded', 'false');
            syncBibleExternalLinks();
          }
        }).observe(_bdSyncEl, { attributes: true, attributeFilter: ['class'] });
      }
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncV101Ui, 40)));
      if (typeof MutationObserver !== 'undefined') {
        new MutationObserver(syncV101Ui).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
      // v1.1.0 KakaoTalk Auto-Escape & 3-Tab Animated Install Walkthrough Engine
      const isKakaoInApp = /KAKAOTALK/i.test(navigator.userAgent || '');
      const isAndroidDev = /Android/i.test(navigator.userAgent || '');
      const isIosDev = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isStandalonePwa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
      const heroBanner = document.getElementById('install-hero-banner');
      const heroCta = document.getElementById('btn-install-hero-cta');

      let igActiveTab = isKakaoInApp ? 'kakao' : (isAndroidDev ? 'android' : 'ios');
      let igActiveStep = 0;
      let igTimer = null;

      function openInExternalBrowserFromKakao() {
        const targetUrl = window.location.href;
        if (isKakaoInApp) {
          window.location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(targetUrl);
          setTimeout(() => {
            if (!document.hidden) {
              document.getElementById('kakao-manual-fallback')?.classList.remove('hidden');
            }
          }, 1200);
        } else {
          window.open(targetUrl, '_blank', 'noopener');
        }
      }

      async function copyAppLinkForInstall() {
        const isKo = state.lang === 'km';
        let copied = false;
        if (typeof window.bsfaCopyTextSafely === 'function') {
          copied = await window.bsfaCopyTextSafely(window.location.href);
        } else {
          try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              await navigator.clipboard.writeText(window.location.href);
              copied = true;
            }
          } catch (err) {
            console.warn('[BSFA:Clipboard]', err);
          }
        }
        showToast(copied
          ? (isKo ? '✓ 주소가 복사되었습니다! Chrome 또는 Safari 주소창에 붙여넣으세요.' : '✓ Link copied! Paste it into Chrome or Safari.')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      }

      function getInstallGuideData(tab, isKo) {
        if (tab === 'kakao') {
          return {
            steps: isKo
              ? [
                  '카카오톡 화면 오른쪽 아래 ⋮ (더보기) 버튼을 누르세요.',
                  '메뉴에서 "다른 브라우저로 열기"를 선택하세요.',
                  'Chrome 또는 Safari가 열리면 거기서 앱을 설치할 수 있어요!'
                ]
              : [
                  'Tap the bottom-right ⋮ (More) button inside KakaoTalk.',
                  'Choose "Open in Other Browser" (Chrome or Safari).',
                  'Once opened in Chrome/Safari, tap Install App!'
                ],
            frames: [
              `<div class="ig-bar-top"><span>✕ 카카오톡</span><span>bible_study...</span><span></span></div>
               <div class="ig-mock-body"><div style="font-size:11px;font-weight:700;color:var(--v1-accent);">Bible Study For Me</div><div style="font-size:9px;color:#78716C;">${isKo ? '인앱 브라우저에서는 설치 불가' : 'Cannot install inside KakaoTalk'}</div></div>
               <div class="ig-bar-bottom"><span>‹</span><span>›</span><span>↻</span><span class="ig-pulse-target">⋮</span></div>`,
              `<div class="ig-bar-top"><span>✕ 카카오톡</span><span>bible_study...</span><span></span></div>
               <div class="ig-mock-body">
                 <div class="ig-mock-sheet">
                   <div class="ig-mock-row">${isKo ? 'URL 복사' : 'Copy Link'}</div>
                   <div class="ig-mock-row hot"><span class="ig-pulse-target" style="font-size:9.5px;">🌐 ${isKo ? '다른 브라우저로 열기' : 'Open in Other Browser'}</span></div>
                 </div>
               </div>
               <div class="ig-bar-bottom"><span>‹</span><span>›</span><span>↻</span><span>⋮</span></div>`,
              `<div class="ig-bar-top" style="background:var(--v1-accent);color:var(--v1-accent-contrast);"><span>🌐 Chrome / Safari</span><span>✓</span></div>
               <div class="ig-mock-body">
                 <div style="font-size:24px;">✅</div>
                 <div style="font-size:11px;font-weight:800;color:var(--v1-accent);">${isKo ? '외부 브라우저로 전환 완료!' : 'Opened in Main Browser!'}</div>
                 <div style="font-size:9.5px;color:#57534E;">${isKo ? '이제 안드로이드 / 아이폰 탭에서 설치하세요' : 'Now follow the Android or iPhone tab'}</div>
               </div>
               <div class="ig-bar-bottom"><span style="font-size:9.5px;color:#B55239;">↓ ${isKo ? '앱 설치 가능' : 'Ready to Install'}</span></div>`
            ]
          };
        }
        if (tab === 'android') {
          const CHROME_INSTALL_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;" aria-hidden="true"><path d="M13 4H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M8 21h8"/><path d="M12 18v3"/><path d="M18 3v8"/><path d="M15 8l3 3 3-3"/></svg>';
          if (igAndroidBrowser === 'samsung') {
            return {
              steps: isKo
                ? [
                    '삼성 인터넷 아래쪽 메뉴(≡)를 누르고 "페이지 추가 (Add page to)"를 누르세요.',
                    '목록에서 "웹 앱으로 설치 (Install as web app)"를 누른 뒤 "설치"를 누르세요!'
                  ]
                : [
                    'In Samsung Internet, tap the bottom menu (≡), then tap "Add page to".',
                    'Tap "Install as web app" from the sheet, then tap "Install"!'
                  ],
              frames: [
                `<div class="ig-bar-top"><span>🔒 biblestudyfor.me</span><span>Samsung</span></div>
                 <div class="ig-mock-body">
                   <div class="ig-mock-sheet">
                     <div class="ig-mock-row" style="opacity:0.55;">${isKo ? '북마크 · 공유' : 'Bookmarks · Share'}</div>
                     <div class="ig-mock-row hot"><span class="ig-pulse-target" style="font-size:9px;">＋ ${isKo ? '페이지 추가 (Add page to)' : 'Add page to'}</span></div>
                   </div>
                 </div>
                 <div class="ig-bar-bottom"><span>‹</span><span>›</span><span>⌂</span><span class="ig-pulse-target">≡</span></div>`,
                `<div class="ig-bar-top"><span>Samsung Internet</span><span>${isKo ? '페이지 추가' : 'Add page to'}</span></div>
                 <div class="ig-mock-body">
                   <div class="ig-mock-sheet" style="background:#1F1F23;color:#F5F5F7;border-color:#3A3A40;text-align:left;padding:6px 8px;">
                     <div style="font-size:8px;opacity:0.75;margin-bottom:3px;">${isKo ? '현재 웹페이지 추가' : 'Add the current webpage to'}</div>
                     <div style="font-size:8px;opacity:0.65;padding:1px 0;">${isKo ? '북마크 · 홈 화면' : 'Bookmarks · Home screen'}</div>
                     <div class="ig-mock-row hot" style="background:rgba(181,82,57,0.28);margin-top:3px;"><span class="ig-pulse-target" style="font-size:8.5px;">${isKo ? '웹 앱으로 설치 (Install as web app)' : 'Install as web app'}</span></div>
                   </div>
                 </div>
                 <div class="ig-bar-bottom"><span>◁</span><span>○</span><span>▢</span></div>`
              ]
            };
          }
          return {
            steps: isKo
              ? [
                  'Chrome 오른쪽 위 메뉴(⋮)를 누르고 아래쪽의 "설치 및 바로가기 만들기 (Install and create shortcut)"를 누르세요.',
                  '팝업 창에서 "설치 (Install)"를 누르면 앱이 설치돼요!'
                ]
              : [
                  'In Chrome, tap the top-right menu (⋮) and tap "Install and create shortcut" near the bottom.',
                  'Tap "Install" on the popup to install the app!'
                ],
            frames: [
              `<div class="ig-bar-top"><span>🔒 biblestudyfor.me</span><span class="ig-pulse-target">⋮</span></div>
               <div class="ig-mock-body">
                 <div class="ig-mock-menu" style="background:#2B2C30;color:#F1F3F4;border-color:#3F4147;">
                   <div class="ig-mock-row" style="opacity:0.65;font-size:8.5px;">${isKo ? '읽기 모드 보기' : 'Show Reading mode'}</div>
                   <div class="ig-mock-row hot" style="background:rgba(181,82,57,0.32);"><span class="ig-pulse-target" style="font-size:8.5px;display:inline-flex;align-items:center;gap:4px;">${CHROME_INSTALL_SVG}<span>${isKo ? '설치 및 바로가기 만들기' : 'Install and create shortcut'}</span></span></div>
                   <div class="ig-mock-row" style="opacity:0.65;font-size:8.5px;">${isKo ? '데스크톱 사이트' : 'Desktop site'}</div>
                 </div>
               </div>
               <div class="ig-bar-bottom"><span>◁</span><span>○</span><span>▢</span></div>`,
              `<div class="ig-bar-top"><span>🔒 biblestudyfor.me</span><span>⋮</span></div>
               <div class="ig-mock-body">
                 <div class="ig-mock-sheet" style="text-align:center;">
                   <div style="font-size:10.5px;font-weight:800;">${isKo ? 'Bible Study For Me 설치?' : 'Install Bible Study For Me?'}</div>
                   <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;align-items:center;">
                     <span style="font-size:9.5px;color:#78716C;">${isKo ? '취소' : 'Cancel'}</span>
                     <span class="ig-pulse-target" style="font-size:9.5px;">${isKo ? '설치' : 'Install'}</span>
                   </div>
                 </div>
               </div>
               <div class="ig-bar-bottom"><span>◁</span><span>○</span><span>▢</span></div>`
            ]
          };
        }
        const IOS_SHARE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;flex-shrink:0;" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M8 10H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3"/></svg>';
        const VIEW_MORE_DOWN_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex-shrink:0;" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        return {
          steps: isKo
            ? [
                'Safari 맨 아래의 "공유" 버튼([[IOS_SHARE]])을 누르세요. (네모 위로 화살표 모양)',
                '가로로 4개 아이콘이 뜨면 맨 오른쪽의 "더 보기 (⌄ 아래 화살표)"를 누르세요.',
                '화면을 아래로 살짝 내리면 보이는 "＋ 홈 화면에 추가 (Add to Home Screen)"를 누르세요.',
                '오른쪽 위의 "추가 (Add)"를 누르면 아이폰 바탕화면에 앱 아이콘이 완성돼요!'
              ]
            : [
                'Tap the "Share" button ([[IOS_SHARE]]) at the bottom of Safari (square with an arrow pointing up).',
                'When the row of 4 icons pops up, tap "View More (⌄)" on the far right.',
                'Scroll down just a little bit and tap "＋ Add to Home Screen".',
                'Tap "Add" in the top-right corner — the app icon is now on your Home Screen!'
              ],
          frames: [
            `<div class="ig-bar-top"><span>Safari</span><span>1 / 4</span></div>
             <div class="ig-mock-body">
               <div style="font-size:12px;font-weight:800;color:var(--v1-accent);">Bible Study For Me</div>
               <div style="font-size:10px;color:#57534E;font-weight:700;">${isKo ? '맨 아래 공유 버튼 터치!' : 'Tap Share at the bottom!'}</div>
             </div>
             <div class="ig-bar-bottom" style="justify-content:space-around;">
               <span style="opacity:0.4;">‹</span>
               <span style="opacity:0.4;">›</span>
               <span class="ig-pulse-target" style="padding:3px 9px;font-size:10.5px;font-weight:800;display:inline-flex;align-items:center;gap:4px;">${IOS_SHARE_SVG}<span>${isKo ? '공유' : 'Share'}</span></span>
               <span style="opacity:0.4;">📖</span>
               <span style="opacity:0.4;">❐</span>
             </div>`,
            `<div class="ig-bar-top"><span>${isKo ? '공유 메뉴' : 'Share Menu'}</span><span>2 / 4</span></div>
             <div class="ig-mock-body">
               <div class="ig-mock-sheet" style="padding:7px 5px;">
                 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;width:100%;text-align:center;align-items:center;">
                   <div style="background:rgba(0,0,0,0.05);border-radius:8px;padding:5px 2px;font-size:7.5px;opacity:0.65;">📋<br/>${isKo ? '복사' : 'Copy'}</div>
                   <div style="background:rgba(0,0,0,0.05);border-radius:8px;padding:5px 2px;font-size:7.5px;opacity:0.65;">🔖<br/>${isKo ? '책갈피' : 'Mark'}</div>
                   <div style="background:rgba(0,0,0,0.05);border-radius:8px;padding:5px 2px;font-size:7.5px;opacity:0.65;">🔍<br/>${isKo ? '찾기' : 'Find'}</div>
                   <div class="ig-pulse-target" style="border-radius:8px;padding:5px 2px;font-size:7.5px;font-weight:800;line-height:1.15;">${VIEW_MORE_DOWN_SVG}<br/>${isKo ? '더 보기' : 'View More'}</div>
                 </div>
               </div>
             </div>
             <div class="ig-bar-bottom" style="justify-content:center;"><span style="font-size:9px;color:#57534E;">${isKo ? '맨 오른쪽 "더 보기(⌄)" 터치!' : 'Tap far-right "View More (⌄)"!'}</span></div>`,
            `<div class="ig-bar-top"><span>${isKo ? '더 보기 목록' : 'More Actions'}</span><span>3 / 4</span></div>
             <div class="ig-mock-body">
               <div class="ig-mock-sheet" style="padding:7px 8px;">
                 <div style="font-size:8.5px;color:#B55239;font-weight:800;margin-bottom:4px;">↓ ${isKo ? '아래로 살짝 내리기' : 'Scroll down a little'}</div>
                 <div class="ig-mock-row" style="opacity:0.5;font-size:9px;">${isKo ? '책갈피 추가' : 'Add Bookmark'}</div>
                 <div class="ig-mock-row hot" style="margin-top:4px;"><span class="ig-pulse-target" style="font-size:10px;font-weight:800;padding:4px 8px;">＋ ${isKo ? '홈 화면에 추가' : 'Add to Home Screen'}</span></div>
               </div>
             </div>
             <div class="ig-bar-bottom" style="justify-content:center;"><span style="font-size:9px;color:#57534E;">${isKo ? '"홈 화면에 추가" 터치!' : 'Tap "Add to Home Screen"!'}</span></div>`,
            `<div class="ig-bar-top"><span>${isKo ? '취소' : 'Cancel'}</span><span style="font-weight:800;">${isKo ? '홈 화면에 추가' : 'Add to Home'}</span><span class="ig-pulse-target" style="font-size:10.5px;font-weight:800;padding:2px 8px;">${isKo ? '추가' : 'Add'}</span></div>
             <div class="ig-mock-body">
               <div style="width:42px;height:42px;border-radius:11px;background:var(--v1-accent);color:var(--v1-accent-contrast);display:grid;place-items:center;font-weight:800;font-size:17px;box-shadow:0 4px 12px var(--v1-accent-soft);">✝</div>
               <div style="font-size:11px;font-weight:800;margin-top:4px;">Bible Study For Me</div>
             </div>
             <div class="ig-bar-bottom" style="justify-content:center;"><span style="font-size:9.5px;font-weight:700;color:var(--v1-accent);">${isKo ? '오른쪽 위 "추가"를 누르면 끝!' : 'Tap "Add" at top-right — Done!'}</span></div>`
          ]
        };
      }

      let igShowManualAndroid = false;
      let igWaitingForNativePrompt = false;
      let igWaitTimer = null;
      let igAndroidBrowser = /SamsungBrowser/i.test(navigator.userAgent || '') ? 'samsung' : 'chrome';

      function renderInstallGuideModal() {
        const isKo = state.lang === 'km';
        const titleEl = document.getElementById('lbl-ios-install-title');
        if (titleEl) titleEl.textContent = isKo ? '앱 설치하기' : 'Install App';
        const tK = document.getElementById('tab-ig-kakao');
        const tA = document.getElementById('tab-ig-android');
        const tI = document.getElementById('tab-ig-ios');
        if (tK) tK.textContent = isKo ? '💬 카카오톡' : '💬 KakaoTalk';
        if (tA) tA.textContent = isKo ? '🤖 갤럭시 / Chrome' : '🤖 Android / Chrome';
        if (tI) tI.textContent = isKo ? '🍎 아이폰' : '🍎 iPhone';
        const pBtn = document.getElementById('btn-ig-prev-step');
        const nBtn = document.getElementById('btn-ig-next-step');
        if (pBtn) pBtn.textContent = isKo ? '◀ 이전' : '◀ Prev';
        if (nBtn) nBtn.textContent = isKo ? '다음 ▶' : 'Next ▶';

        document.querySelectorAll('[data-ig-tab]').forEach(b => {
          b.classList.toggle('active', b.dataset.igTab === igActiveTab);
        });

        const directCardEl = document.getElementById('ig-direct-install-card');
        const stageEl = document.getElementById('ig-stage');
        const screenEl = document.getElementById('ig-phone-screen');
        const capEl = document.getElementById('ig-caption');
        const listEl = document.getElementById('ig-steps-list');
        const actEl = document.getElementById('ig-action-row');
        const compBtn = document.getElementById('btn-installed-complete');

        const hasNative = !!window.__bsfaDeferredPrompt;
        const showWaitingCard = (igActiveTab === 'android' && !hasNative && igWaitingForNativePrompt && !igShowManualAndroid);
        const useDirectCard = (igActiveTab === 'android' && !igShowManualAndroid && (hasNative || showWaitingCard));

        if (directCardEl) {
          if (showWaitingCard) {
            directCardEl.classList.remove('hidden');
            directCardEl.style.cursor = 'default';
            directCardEl.onclick = null;
            directCardEl.innerHTML = `
              <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 4px;">
                <img src="./icons/icon-192.png" alt="Bible Study For Me" style="width:64px;height:64px;border-radius:16px;box-shadow:0 6px 16px rgba(0,0,0,0.14);" />
                <div style="font-size:1.08rem;font-weight:800;color:var(--text);">Bible Study For Me</div>
                <div style="font-size:0.95rem;font-weight:700;color:var(--v1-accent);">⏳ ${isKo ? '1초 앱 설치 버튼 준비 중...' : 'Preparing 1-tap install button...'}</div>
              </div>
            `;
          } else if (useDirectCard) {
            directCardEl.classList.remove('hidden');
            directCardEl.style.cursor = 'pointer';
            directCardEl.innerHTML = `
              <div style="display:flex;flex-direction:column;align-items:center;gap:11px;">
                <div style="display:flex;gap:6px;justify-content:center;width:100%;margin-bottom:2px;">
                  <button type="button" data-ig-ab="chrome" style="flex:1;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid ${igAndroidBrowser === 'chrome' ? 'var(--v1-accent)' : 'var(--border)'};background:${igAndroidBrowser === 'chrome' ? 'var(--v1-accent)' : 'var(--surface)'};color:${igAndroidBrowser === 'chrome' ? 'var(--v1-accent-contrast)' : 'var(--text)'};">Chrome</button>
                  <button type="button" data-ig-ab="samsung" style="flex:1;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid ${igAndroidBrowser === 'samsung' ? 'var(--v1-accent)' : 'var(--border)'};background:${igAndroidBrowser === 'samsung' ? 'var(--v1-accent)' : 'var(--surface)'};color:${igAndroidBrowser === 'samsung' ? 'var(--v1-accent-contrast)' : 'var(--text)'};">${isKo ? '삼성 인터넷' : 'Samsung Internet'}</button>
                </div>
                <span style="display:inline-block;background:var(--v1-accent-soft);color:var(--v1-accent);font-size:0.82rem;font-weight:800;padding:4px 12px;border-radius:999px;">
                  ✨ ${isKo ? '설치 준비 완료! 아래 버튼을 누르세요' : 'Ready to Install — Tap Below'}
                </span>
                <img src="./icons/icon-192.png" alt="Bible Study For Me" style="width:64px;height:64px;border-radius:16px;box-shadow:0 6px 16px rgba(0,0,0,0.14);" />
                <div style="font-size:1.1rem;font-weight:800;color:var(--text);">Bible Study For Me</div>
                <button type="button" id="btn-ig-native-install" class="v31-submit-btn ig-hero-install-btn" style="width:100%;padding:16px 18px;font-size:1.12rem;font-weight:800;background:#B55239;color:#FAF9F6;border-radius:14px;letter-spacing:-0.01em;">
                  📲 ${isKo ? '여기를 눌러 앱 설치하기!' : 'Tap Here to Install App!'}
                </button>
                <p style="margin:0;font-size:0.92rem;color:var(--text-muted);line-height:1.45;">
                  ${isKo ? '버튼을 누르고 팝업에서 <strong>"설치"</strong>만 누르면 끝!' : 'Tap the button, then tap <strong>"Install"</strong> — done!'}
                </p>
                <div style="width:100%;background:rgba(181,82,57,0.11);border:2px solid #B55239;border-radius:12px;padding:10px 12px;font-size:0.95rem;line-height:1.45;font-weight:800;color:#8E3621;">
                  ⏳ ${isKo ? '설치 후 홈 화면에 앱 아이콘이 나타나기까지<br/>최대 30초 정도 걸릴 수 있어요. 잠시만 기다려 주세요!' : 'It may take up to 30 seconds for the app icon<br/>to show up on your Home Screen. Please wait!'}
                </div>
                <button type="button" id="btn-ig-show-manual" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;margin-top:2px;">
                  ${isKo ? '버튼이 안 뜨나요? 메뉴에서 직접 설치하기' : 'Button not working? Show manual steps'}
                </button>
              </div>
            `;
            const fireNativeInstall = async (ev) => {
              if (ev && ev.target && (ev.target.closest('#btn-ig-show-manual') || ev.target.closest('[data-ig-ab]'))) return;
              const p = window.__bsfaDeferredPrompt;
              if (!p) return;
              try {
                p.prompt();
                const choice = await p.userChoice;
                window.__bsfaDeferredPrompt = null;
                if (choice && choice.outcome === 'accepted') {
                  showPostInstallHandoff(false);
                } else {
                  renderInstallGuideModal();
                }
              } catch (_) {}
            };
            directCardEl.onclick = fireNativeInstall;
            document.getElementById('btn-ig-native-install')?.addEventListener('click', (ev) => {
              ev.stopPropagation();
              fireNativeInstall(ev);
            });
            directCardEl.querySelectorAll('[data-ig-ab]').forEach(btn => {
              btn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                igAndroidBrowser = btn.dataset.igAb;
                igActiveStep = 0;
                if (igAndroidBrowser === 'samsung') {
                  igShowManualAndroid = true;
                  igWaitingForNativePrompt = false;
                }
                renderInstallGuideModal();
                restartIgLoop();
              });
            });
            document.getElementById('btn-ig-show-manual')?.addEventListener('click', (ev) => {
              ev.stopPropagation();
              igShowManualAndroid = true;
              igWaitingForNativePrompt = false;
              renderInstallGuideModal();
              restartIgLoop();
            });
          } else {
            directCardEl.classList.add('hidden');
            directCardEl.innerHTML = '';
            directCardEl.onclick = null;
          }
        }

        if (stageEl) stageEl.classList.toggle('hidden', useDirectCard);
        if (listEl) listEl.classList.toggle('hidden', useDirectCard);
        if (compBtn) compBtn.classList.toggle('hidden', useDirectCard || igActiveTab === 'ios' || igActiveTab === 'kakao');

        if (!useDirectCard) {
          const data = getInstallGuideData(igActiveTab, isKo);
          const totalIgSteps = data.frames.length || 2;
          if (igActiveStep >= totalIgSteps) igActiveStep = 0;

          if (screenEl) screenEl.innerHTML = data.frames[igActiveStep] || data.frames[0];
          const IOS_SHARE_INLINE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin:0 2px;display:inline-block;" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M8 10H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3"/></svg>';
          if (capEl) capEl.innerHTML = `${igActiveStep + 1}. ${escapeHtml(data.steps[igActiveStep] || '').replace(/\[\[IOS_SHARE\]\]/g, IOS_SHARE_INLINE_SVG)}`;

          document.querySelectorAll('[data-ig-step]').forEach(d => {
            const stepIdx = Number(d.dataset.igStep);
            d.classList.toggle('hidden', stepIdx >= totalIgSteps);
            d.classList.toggle('active', stepIdx === igActiveStep);
          });

          if (listEl) {
            const androidBrowserToggle = (igActiveTab === 'android')
              ? `<div style="display:flex;gap:6px;justify-content:center;margin-bottom:8px;">
                  <button type="button" data-ig-ab="chrome" style="flex:1;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid ${igAndroidBrowser === 'chrome' ? 'var(--v1-accent)' : 'var(--border)'};background:${igAndroidBrowser === 'chrome' ? 'var(--v1-accent)' : 'var(--surface)'};color:${igAndroidBrowser === 'chrome' ? 'var(--v1-accent-contrast)' : 'var(--text)'};">Chrome</button>
                  <button type="button" data-ig-ab="samsung" style="flex:1;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid ${igAndroidBrowser === 'samsung' ? 'var(--v1-accent)' : 'var(--border)'};background:${igAndroidBrowser === 'samsung' ? 'var(--v1-accent)' : 'var(--surface)'};color:${igAndroidBrowser === 'samsung' ? 'var(--v1-accent-contrast)' : 'var(--text)'};">${isKo ? '삼성 인터넷' : 'Samsung Internet'}</button>
                </div>`
              : '';
            const waitNotice = (igActiveTab === 'android')
              ? `<div style="margin-top:8px;background:rgba(181,82,57,0.11);border:2px solid #B55239;border-radius:10px;padding:9px 11px;font-size:0.9rem;line-height:1.42;font-weight:800;color:#8E3621;">⏳ ${isKo ? '앱 아이콘이 바탕화면에 생성되기까지 10초~2분 정도 걸릴 수 있어요!' : 'The app icon can take 10s–2 min to appear on your phone!'}</div>`
              : (igActiveTab === 'ios'
                ? `<div style="margin-top:8px;background:var(--v1-accent-soft);border:1.5px solid var(--v1-accent);border-radius:10px;padding:10px 12px;font-size:0.88rem;line-height:1.48;font-weight:700;color:var(--text);">🍎 ${isKo ? `아이폰은 <strong>Safari 하단 공유(${IOS_SHARE_INLINE_SVG}) → 맨 오른쪽 더 보기(⌄) → 살짝 내려서 홈 화면에 추가(＋) → 추가</strong> 순서대로 누르면 바탕화면에 앱이 생깁니다.` : `On iPhone, tap <strong>Share (${IOS_SHARE_INLINE_SVG}) → far-right View More (⌄) → scroll down slightly &amp; tap Add to Home Screen (＋) → Add</strong> in Safari.`}</div>`
                : '');
            const CHROME_STEP_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin:0 3px;" aria-hidden="true"><path d="M13 4H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M8 21h8"/><path d="M12 18v3"/><path d="M18 3v8"/><path d="M15 8l3 3 3-3"/></svg>';
            listEl.innerHTML = androidBrowserToggle + data.steps.map((txt, idx) => {
              let rendered = escapeHtml(txt).replace(/\[\[IOS_SHARE\]\]/g, IOS_SHARE_INLINE_SVG);
              if (igActiveTab === 'android' && igAndroidBrowser === 'chrome' && idx === 0) {
                rendered = rendered
                  .replace('&quot;설치 및 바로가기 만들기', CHROME_STEP_SVG + '&quot;설치 및 바로가기 만들기')
                  .replace('&quot;Install and create shortcut', CHROME_STEP_SVG + '&quot;Install and create shortcut');
              }
              return `
              <div class="ig-step-item ${idx === igActiveStep ? 'active' : ''}" data-ig-pick="${idx}">
                <span class="ig-step-num">${idx + 1}</span>
                <span>${rendered}</span>
              </div>`;
            }).join('') + waitNotice;
            listEl.querySelectorAll('[data-ig-ab]').forEach(btn => {
              btn.onclick = () => {
                igAndroidBrowser = btn.dataset.igAb;
                igActiveStep = 0;
                renderInstallGuideModal();
                restartIgLoop();
              };
            });
            listEl.querySelectorAll('[data-ig-pick]').forEach(el => {
              el.onclick = () => {
                igActiveStep = Number(el.dataset.igPick);
                renderInstallGuideModal();
                restartIgLoop();
              };
            });
          }
        }

        if (actEl) {
          if (useDirectCard) {
            actEl.innerHTML = '';
          } else if (igActiveTab === 'kakao') {
            actEl.innerHTML = `
              <button type="button" class="ig-action-btn kakao" id="btn-ig-kakao-escape">🌐 ${isKo ? '외부 브라우저로 바로 열기' : 'Open External Browser'}</button>
              <button type="button" class="ig-action-btn" id="btn-ig-copy-url">🔗 ${isKo ? '주소 복사' : 'Copy Link'}</button>
            `;
            document.getElementById('btn-ig-kakao-escape')?.addEventListener('click', openInExternalBrowserFromKakao);
            document.getElementById('btn-ig-copy-url')?.addEventListener('click', copyAppLinkForInstall);
          } else if (igActiveTab === 'android' && hasNative) {
            actEl.innerHTML = `
              <button type="button" class="ig-action-btn" id="btn-ig-back-direct" style="background:var(--v1-accent);color:var(--v1-accent-contrast);border-color:var(--v1-accent);">📲 ${isKo ? '1초 바로 설치 버튼으로 돌아가기' : 'Back to 1-Tap Install'}</button>
            `;
            document.getElementById('btn-ig-back-direct')?.addEventListener('click', () => {
              igShowManualAndroid = false;
              renderInstallGuideModal();
            });
          } else {
            actEl.innerHTML = `
              <button type="button" class="ig-action-btn" id="btn-ig-copy-url">🔗 ${isKo ? '앱 주소 복사하기' : 'Copy App Link'}</button>
            `;
            document.getElementById('btn-ig-copy-url')?.addEventListener('click', copyAppLinkForInstall);
          }
        }
      }

      window.__bsfaOnInstallPromptReady = () => {
        igWaitingForNativePrompt = false;
        if (igWaitTimer) { clearTimeout(igWaitTimer); igWaitTimer = null; }
        const modal = document.getElementById('ios-install-modal');
        if (modal && !modal.classList.contains('hidden') && igActiveTab === 'android') {
          igShowManualAndroid = false;
          renderInstallGuideModal();
        }
      };

      function stopIgLoop() {
        if (igTimer) { clearInterval(igTimer); igTimer = null; }
      }
      function restartIgLoop() {
        // v0.0.3: Manual-pace install guide — never auto-flip steps mid-sentence
        stopIgLoop();
      }

      function openSmartInstallGuide(preferredTab) {
        if (preferredTab && preferredTab !== 'kakao') igActiveTab = preferredTab;
        else igActiveTab = isAndroidDev ? 'android' : 'ios';
        igShowManualAndroid = false;
        igActiveStep = 0;
        const modal = document.getElementById('ios-install-modal');
        const wasHidden = modal && modal.classList.contains('hidden');
        if (modal) modal.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('ios-install');
        renderInstallGuideModal();
        restartIgLoop();
      }
      function closeSmartInstallGuide(fromPopstate) {
        stopIgLoop();
        const modal = document.getElementById('ios-install-modal');
        const wasOpen = modal && !modal.classList.contains('hidden');
        modal?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('ios-install', fromPopstate);
      }
      window.closeSmartInstallGuide = closeSmartInstallGuide;

      document.getElementById('btn-ig-prev-step')?.addEventListener('click', () => {
        const curSteps = (getInstallGuideData(igActiveTab, state.lang === 'km').frames || []).length || 3;
        igActiveStep = (igActiveStep - 1 + curSteps) % curSteps;
        renderInstallGuideModal();
        restartIgLoop();
      });
      document.getElementById('btn-ig-next-step')?.addEventListener('click', () => {
        const curSteps = (getInstallGuideData(igActiveTab, state.lang === 'km').frames || []).length || 3;
        igActiveStep = (igActiveStep + 1) % curSteps;
        renderInstallGuideModal();
        restartIgLoop();
      });

      document.querySelectorAll('[data-ig-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          igActiveTab = btn.dataset.igTab;
          igActiveStep = 0;
          renderInstallGuideModal();
          restartIgLoop();
        });
      });
      document.querySelectorAll('[data-ig-step]').forEach(dot => {
        dot.addEventListener('click', () => {
          igActiveStep = Number(dot.dataset.igStep);
          renderInstallGuideModal();
          restartIgLoop();
        });
      });
      document.getElementById('btn-done-ios-install')?.addEventListener('click', () => closeSmartInstallGuide(false));
      document.getElementById('btn-close-ios-install')?.addEventListener('click', () => closeSmartInstallGuide(false));

      // Enhance Hero Banner for KakaoTalk In-App Browser automatically
      function syncKakaoBannerUi() {
        const isKo = state.lang === 'km';
        if (isKakaoInApp && heroBanner) {
          heroBanner.classList.remove('hidden');
          heroBanner.classList.add('kakao-mode');
          const hTitle = document.getElementById('lbl-install-hero-title');
          const hSub = document.getElementById('lbl-install-hero-sub');
          const hCta = document.getElementById('btn-install-hero-cta');
          if (hTitle) hTitle.textContent = isKo ? '💬 카카오톡 브라우저에서는 설치가 안 돼요' : '💬 Open in Chrome or Safari to Install';
          if (hSub) hSub.textContent = isKo ? '아래 버튼으로 외부 브라우저를 열면 1초 만에 앱 설치가 가능해요' : 'Tap below to open in your main browser first';
          if (hCta) hCta.textContent = isKo ? '🌐 외부 브라우저로 열기' : '🌐 Open External Browser';
        }
      }

      // Hook install modal opening so animation starts whenever #ios-install-modal becomes visible
      const _igModalEl = document.getElementById('ios-install-modal');
      if (_igModalEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => {
          if (!_igModalEl.classList.contains('hidden')) {
            if (!igTimer) {
              igActiveTab = isKakaoInApp ? 'kakao' : (isAndroidDev ? 'android' : 'ios');
              igActiveStep = 0;
              renderInstallGuideModal();
              restartIgLoop();
            }
          } else {
            stopIgLoop();
          }
        }).observe(_igModalEl, { attributes: true, attributeFilter: ['class'] });
      }

      // If in KakaoTalk, clicking Hero CTA cleanly redirects to external browser WITHOUT stacking a popup on top
      if (isKakaoInApp && heroCta) {
        heroCta.addEventListener('click', (e) => {
          e.stopImmediatePropagation();
          openInExternalBrowserFromKakao();
          // Only open fallback guide if still stuck inside KakaoTalk after 1.6s
          setTimeout(() => {
            if (!document.hidden && isKakaoInApp) openSmartInstallGuide('kakao');
          }, 1600);
        }, true);
      }

      // v1.1.1 Remember Installed State + Post-Install Handoff Screen (stop repeat install prompts!)
      const INSTALLED_FLAG_KEY = 'bsfa_pwa_installed';
      const wasMarkedInstalled = localStorage.getItem(INSTALLED_FLAG_KEY) === '1';
      if (wasMarkedInstalled && !isStandalonePwa && !isIosDev) {
        document.getElementById('btn-install-app')?.classList.add('hidden');
      }

      function showPostInstallHandoff(alreadyMode = false) {
        window.__bsfaShowPostInstallHandoff = showPostInstallHandoff;
        try { localStorage.setItem(INSTALLED_FLAG_KEY, '1'); } catch (_) {}
        if (heroBanner) heroBanner.classList.add('hidden');
        document.getElementById('btn-install-app')?.classList.add('hidden');
        stopIgLoop();
        document.getElementById('ios-install-modal')?.classList.add('hidden');

        const isKo = state.lang === 'km';
        const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setT('lbl-handoff-badge', isKo ? '📱 앱 아이콘 안내' : '📱 Home Screen Icon Guide');
        setT('lbl-handoff-title', isKo
          ? '홈 화면에 추가 또는 설치하셨다면 아이콘을 찾아 열어주세요'
          : 'Added to Home Screen or Installed? Look for the Icon');
        setT('btn-handoff-reinstall', isKo ? '아이콘이 없나요? 설치 방법 다시 보기' : 'No icon yet? Follow Install Steps Again');
        const subEl = document.getElementById('lbl-handoff-sub');
        if (subEl) {
          subEl.innerHTML = isKo
            ? '<div class="handoff-alert-box"><strong>⏳ 앱 아이콘이 나타나기까지 최대 30초 정도 걸릴 수 있어요. 잠시만 기다려 주세요!</strong><br/><br/>홈 화면에서 아래 아이콘을 찾거나 <strong>"Bible Study"</strong>를 검색해 열어주세요.</div>아직 설치되지 않았다면 아래 <strong>"설치 방법 다시 보기"</strong>를 눌러 안내를 다시 따라해 주세요.'
            : '<div class="handoff-alert-box"><strong>⏳ It may take up to 30 seconds for the app icon to show up. Please wait!</strong><br/><br/>Look for this icon on your Home Screen or search <strong>"Bible Study"</strong> to open the app.</div>If it is not there yet, tap <strong>"Follow Install Steps Again"</strong> below.';
        }
        setT('btn-handoff-close-tab', isKo ? '이 브라우저 창 닫기' : 'Close This Browser Tab');
        setT('btn-handoff-stay', isKo ? '그냥 웹에서 계속 보기' : 'Continue in browser anyway');
        setT('lbl-handoff-exit-note', isKo ? '👆 지금 홈 화면으로 나가서 위 아이콘을 눌러 실행해 주세요!' : '👆 Go to your Home Screen now and tap the Bible Study icon!');
        document.getElementById('lbl-handoff-exit-note')?.classList.add('hidden');
        document.getElementById('post-install-handoff')?.classList.remove('hidden');
      }

      window.__bsfaShowPostInstallHandoff = showPostInstallHandoff;
      window.addEventListener('appinstalled', () => {
        showPostInstallHandoff();
      });

      document.getElementById('btn-installed-complete')?.addEventListener('click', () => {
        if (isIosDev || igActiveTab === 'ios') {
          stopIgLoop();
          document.getElementById('ios-install-modal')?.classList.add('hidden');
          return;
        }
        showPostInstallHandoff();
      });

      document.getElementById('btn-handoff-close-tab')?.addEventListener('click', () => {
        try { window.close(); } catch (_) {}
        // If browser blocks programmatic tab close, guide user cleanly to Home Screen
        document.getElementById('lbl-handoff-exit-note')?.classList.remove('hidden');
      });

      document.getElementById('btn-handoff-stay')?.addEventListener('click', () => {
        document.getElementById('post-install-handoff')?.classList.add('hidden');
      });

      // Keep "✓ 설치 완료했어요!" button localized
      const _origRenderIg = renderInstallGuideModal;
      renderInstallGuideModal = function() {
        _origRenderIg();
        const isKo = state.lang === 'km';
        const compBtn = document.getElementById('btn-installed-complete');
        const closeBtn = document.getElementById('btn-done-ios-install');
        if (compBtn) compBtn.textContent = isKo ? '✓ 설치 완료했어요!' : "✓ I've Installed It!";
        if (closeBtn) closeBtn.textContent = (igActiveTab === 'ios') ? (isKo ? '✓ 확인 · Safari 공유 버튼으로 설치할게요' : "✓ Got it — I'll use Safari Share") : (isKo ? '닫기' : 'Close');
      };

      // v1.1.1 Wire Q.T. Share button inside Notes Drawer footer (전체 복사 / 다운로드 / 공유)
      document.getElementById('btn-notes-qt-share')?.addEventListener('click', () => {
        if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
        if (typeof closeNotesDrawer === 'function') closeNotesDrawer();
        const finishBtn = document.getElementById('btn-finish-qt');
        if (finishBtn && !document.getElementById('qt-complete-box')?.classList.contains('hidden')) {
          setTimeout(() => finishBtn.click(), 60);
        } else if (typeof openQtBlessingModal === 'function') {
          setTimeout(() => openQtBlessingModal(), 60);
        }
      });

      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => {
        setTimeout(() => {
          syncKakaoBannerUi();
          if (_igModalEl && !_igModalEl.classList.contains('hidden')) renderInstallGuideModal();
        }, 50);
      }));

      // v1.2.0 Left Slide-Out Navigation Drawer, Nested About Panel, Blocking KakaoTalk Redirect, Auto-Install Popup & What's New Badge
      const leftBackdrop = document.getElementById('left-nav-drawer-backdrop');
      const leftMainPanel = document.getElementById('left-nav-main-panel');
      const leftAboutPanel = document.getElementById('left-nav-about-panel');

      function renderLeftAboutContent() {
        const isKo = state.lang === 'km';
        const box = document.getElementById('left-about-content');
        if (!box) return;
        box.innerHTML = isKo
          ? `
            <h3 style="margin:0 0 8px;font-size:1.05rem;">Bible Study For Me</h3>
            <p style="margin:0 0 12px;color:var(--text-muted);">모든 가정과 성도들이 매일 말씀 안에서 교제하고 예배할 수 있도록 제작된 무료 성경공부 가이드입니다.</p>
            <div class="left-about-box">
              <div class="left-about-heading">📚 신학 연구 시 참고한 보수 정통 주석 및 자료</div>
              <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
                <li>박윤선 주석</li>
                <li>호크마 주석</li>
                <li>칼빈 주석</li>
                <li>제이미슨 주석</li>
                <li>김효성 강해</li>
              </ul>
            </div>
            <p style="margin:0 0 12px;font-size:0.82rem;color:var(--text-muted);">수년에 걸쳐 성경 본문과 위 5가지 보수 정통 신학 자료를 직접 연구·묵상한 뒤, 저작권을 준수하여 모든 질문과 해설을 가족예배·소그룹용으로 새롭게 집필한 순수 창작 공과입니다.</p>
            <div class="left-about-box" style="margin-bottom:12px;">
              <div class="left-about-heading">📖 성경 번역본 및 저작권 표시</div>
              <p style="margin:0 0 6px;font-size:0.82rem;color:var(--text-muted);line-height:1.58;"><strong>한국어 (개역개정):</strong> 이 웹사이트에서 사용한 '성경전서 개역개정판'의 저작권은 재단법인 대한성서공회 소유이며 허락을 받고 사용하였음.</p>
              <p style="margin:0;font-size:0.82rem;color:var(--text-muted);line-height:1.58;"><strong>English (ESV):</strong> Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.</p>
            </div>
            <div class="left-about-box" style="margin-bottom:12px;">
              <div class="left-about-heading">💾 업데이트 및 묵상 노트 보관 안내</div>
              <p style="margin:0;font-size:0.82rem;color:var(--text-muted);line-height:1.58;">이 사이트는 더 나은 예배와 묵상을 위해 지속적으로 업데이트되고 있습니다. <strong>앱 업데이트는 저장된 묵상 노트를 절대 삭제하지 않습니다.</strong> 항상 같은 브라우저나 홈 화면 앱 아이콘으로 열거나, <strong>☁️ 클라우드 동기화 코드</strong>를 연결해 두시면 기기 변경이나 재설치 후에도 모든 노트가 안전하게 유지됩니다.</p>
            </div>
            <p class="left-about-doxology">모든 영광을 성삼위 하나님께 올려드립니다.</p>
          `
          : `
            <h3 style="margin:0 0 8px;font-size:1.05rem;">Bible Study For Me</h3>
            <p style="margin:0 0 12px;color:var(--text-muted);">A free family worship and small-group Bible study guide designed to help believers dwell in Scripture daily.</p>
            <div class="left-about-box">
              <div class="left-about-heading">📚 Conservative Theological References Studied</div>
              <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
                <li>Park Yoon-Sun Commentary</li>
                <li>Hokma Commentary</li>
                <li>John Calvin's Commentaries</li>
                <li>Jamieson-Fausset-Brown Commentary</li>
                <li>Kim Hyo-Sung Exposition</li>
              </ul>
            </div>
            <p style="margin:0 0 12px;font-size:0.82rem;color:var(--text-muted);">Independently researched and written over nearly a few years from Scripture and these five conservative theological references—all study questions, outlines, and commentary notes are original creative works crafted in full respect of copyright.</p>
            <div class="left-about-box" style="margin-bottom:12px;">
              <div class="left-about-heading">📖 Bible Translations &amp; Copyright</div>
              <p style="margin:0 0 6px;font-size:0.82rem;color:var(--text-muted);line-height:1.58;"><strong>Korean (NKRV / 성경전서 개역개정):</strong> Copyright © Korean Bible Society ((재)대한성서공회). Used with permission.</p>
              <p style="margin:0;font-size:0.82rem;color:var(--text-muted);line-height:1.58;"><strong>English (ESV®):</strong> Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.</p>
            </div>
            <div class="left-about-box" style="margin-bottom:12px;">
              <div class="left-about-heading">💾 Updates &amp; Note Storage</div>
              <p style="margin:0;font-size:0.82rem;color:var(--text-muted);line-height:1.58;">This site is continuously updated to serve your family worship. <strong>Updates never delete your saved notes.</strong> Opening from the same browser or Home Screen icon—or linking your <strong>☁️ Cloud Sync Code</strong>—keeps your notes safe across devices and reinstalls.</p>
            </div>
            <p class="left-about-doxology">All glory to the Triune God.</p>
          `;
      }

      function syncLeftDrawerCopy() {
        const isKo = state.lang === 'km';
        const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setT('lbl-left-drawer-sub', isKo ? '가족예배 성경공부' : 'Family Worship Guide');
        setT('lbl-left-home', isKo ? '홈 (메인 화면)' : 'Home');
        setT('lbl-topbar-home', isKo ? '홈' : 'Home');
        const topHomeBtnCopy = document.getElementById('btn-topbar-home');
        if (topHomeBtnCopy) {
          topHomeBtnCopy.title = isKo ? '홈화면' : 'Home';
          topHomeBtnCopy.setAttribute('aria-label', isKo ? '홈화면' : 'Home');
        }
        setT('lbl-left-qt', isKo ? '오늘의 Q.T.' : "Today's Q.T.");
        const activePlan = getActiveQtPlan();
        const btnLiv = document.getElementById('left-nav-qt-living');
        const btnMae = document.getElementById('left-nav-qt-maeil');
        if (btnLiv) {
          btnLiv.textContent = isKo ? '📖 생명의 삶' : '📖 Living Life';
          btnLiv.classList.toggle('active', activePlan === 'living_life');
        }
        if (btnMae) {
          btnMae.textContent = isKo ? '📅 매일성경' : '📅 Daily Bible';
          btnMae.classList.toggle('active', activePlan === 'maeil');
        }
        setT('lbl-left-fav', isKo ? '내 즐겨찾기' : 'My Favorites');
        setT('lbl-left-progress', isKo ? '나의 말씀 기록' : 'My Progress');
        setT('lbl-left-tips', isKo ? '앱 사용 가이드' : 'App Guide');
        setT('lbl-brand-menu', isKo ? '메뉴' : 'Menu');
        if (typeof updateProgressBadges === 'function') updateProgressBadges();
        setT('lbl-left-about', isKo ? '앱 소개 및 주석 출처' : 'About & Sources');
        setT('lbl-left-updates', isKo ? '업데이트 소식' : "What's New");
        setT('lbl-left-feedback', isKo ? '피드백 보내기' : 'Send Feedback');
        setT('lbl-left-install', isKo ? '앱 설치 가이드' : 'Install App Guide');
        setT('lbl-left-about-back', isKo ? '메뉴' : 'Menu');
        setT('lbl-topbar-update', isKo ? '새 버전' : 'NEW');
        const bmCount = document.getElementById('bm-count')?.textContent || '0';
        setT('left-nav-bm-count', bmCount);
        setT('lbl-kakao-modal-title', isKo ? '외부 브라우저로 이동해 주세요' : 'Please Open in Chrome or Safari');
        const kDesc = document.getElementById('lbl-kakao-modal-desc');
        if (kDesc) {
          kDesc.innerHTML = isKo
            ? '카카오톡 브라우저에서는 앱 설치와 일부 기능이 제한됩니다.<br/>아래 버튼을 눌러 <strong>Chrome 또는 Safari</strong>로 이동해 주세요!'
            : 'App installation is restricted inside KakaoTalk.<br/>Tap below to open in <strong>Chrome or Safari</strong>!';
        }
        setT('btn-kakao-must-redirect', isKo ? '🌐 외부 브라우저로 이동하기' : '🌐 Open External Browser');
        setT('btn-kakao-copy-fallback', isKo ? '🔗 이동이 안 되면 주소 복사하기' : '🔗 Copy Link Instead');
      }

      function openLeftDrawer() {
        syncLeftDrawerCopy();
        const wasHidden = leftBackdrop ? leftBackdrop.classList.contains('hidden') : false;
        leftMainPanel?.classList.remove('hidden');
        leftAboutPanel?.classList.add('hidden');
        leftBackdrop?.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('left-nav');
      }
      function closeLeftDrawer(fromPopstate) {
        if (!leftBackdrop || leftBackdrop.classList.contains('hidden')) return;
        leftBackdrop.classList.add('hidden');
        if (typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('left-nav', fromPopstate);
      }
      window.closeLeftDrawer = closeLeftDrawer;

      // Clicking the top-left Bible App Icon opens the Left Slide-Out Drawer!
      const brandHomeBtn = document.getElementById('btn-home');
      if (brandHomeBtn) {
        brandHomeBtn.onclick = (e) => {
          e.preventDefault();
          openLeftDrawer();
        };
        brandHomeBtn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openLeftDrawer();
          }
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && leftBackdrop && !leftBackdrop.classList.contains('hidden')) {
          closeLeftDrawer();
        }
      });
      document.getElementById('btn-close-left-drawer')?.addEventListener('click', () => closeLeftDrawer(false));
      document.getElementById('btn-close-left-drawer-about')?.addEventListener('click', () => closeLeftDrawer(false));
      leftBackdrop?.addEventListener('click', (e) => { if (e.target === leftBackdrop) closeLeftDrawer(false); });

      function navigateToHome() {
        closeLeftDrawer(true);
        if (typeof closeQtFloatSheet === 'function') closeQtFloatSheet(true);
        state.selectedBookOrder = null;
        state.qtSession = null;
        state.showBookmarksOnly = false;
        state.searchQuery = '';
        const si = document.getElementById('search-input');
        if (si) si.value = '';
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('id'); cleanUrl.searchParams.delete('qt'); cleanUrl.searchParams.delete('qdate');
          if (!history.state || history.state.bsfaView !== 'home') {
            history.pushState({ bsfaView: 'home', bsfaFromApp: true }, '', cleanUrl.pathname + cleanUrl.search);
          }
        } catch (_) {}
        if (window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') {
          window.BSFA_Shell.setTab('today');
        }
        renderLibrary();
      }
      document.getElementById('left-nav-home')?.addEventListener('click', navigateToHome);
      document.getElementById('btn-topbar-home')?.addEventListener('click', navigateToHome);

      async function openQtPlanFromDrawer(plan) {
        state.activeQtPlan = plan === 'maeil' ? 'maeil' : 'living_life';
        try { localStorage.setItem('bsfa_qt_plan', state.activeQtPlan); } catch (_) {}
        closeLeftDrawer();
        const catalog = await loadLanguageCatalog(state.lang);
        const sess = await resolveQtSession(state.activeQtPlan, catalog, getDailyQtDateKey());
        if (sess && sess.parts && sess.parts.length) {
          openLivingLifePart(sess, 0);
        } else {
          if (window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') window.BSFA_Shell.setTab('study');
          renderLibrary();
        }
      }
      document.getElementById('left-nav-qt')?.addEventListener('click', () => {
        closeLeftDrawer();
        if (typeof openQtFloatSheet === 'function') openQtFloatSheet();
      });
      document.querySelectorAll('[data-left-qt-plan]').forEach(btn => {
        btn.addEventListener('click', () => openQtPlanFromDrawer(btn.dataset.leftQtPlan));
      });

      document.getElementById('left-nav-favorites')?.addEventListener('click', () => {
        closeLeftDrawer();
        state.selectedBookOrder = null;
        state.searchQuery = '';
        const si = document.getElementById('search-input');
        if (si) si.value = '';
        state.showBookmarksOnly = true;
        if (window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') window.BSFA_Shell.setTab('study');
        renderLibrary();
      });

      document.getElementById('left-nav-about')?.addEventListener('click', () => {
        renderLeftAboutContent();
        if (leftBackdrop && leftBackdrop.classList.contains('hidden')) {
          leftBackdrop.classList.remove('hidden');
          if (typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('left-nav');
        }
        leftMainPanel?.classList.add('hidden');
        leftAboutPanel?.classList.remove('hidden');
      });
      document.getElementById('btn-left-about-back')?.addEventListener('click', () => {
        leftAboutPanel?.classList.add('hidden');
        leftMainPanel?.classList.remove('hidden');
      });

      document.getElementById('left-nav-feedback')?.addEventListener('click', () => {
        closeLeftDrawer();
        document.getElementById('dock-report')?.click();
      });

      document.getElementById('left-nav-install')?.addEventListener('click', () => {
        closeLeftDrawer();
        openSmartInstallGuide();
      });

      function openWhatsNewSheet() {
        const isKo = state.lang === 'km';
        const rel = window.__bsfaLatestRelease || {
          version: '0.3.25',
          titleKo: "v0.2.5 — 안정성 및 오류 처리 강화",
          titleEn: "v0.2.5 — Reliability & Error Handling Hardening",
          highlightsKo: [
            "클립보드 복사 실패 시 수동 복사 안내 메시지를 정확하게 표시하도록 개선했습니다.",
            "클라우드 동기화·음성 재생·공유·업데이트 오류를 구조화된 로그로 기록하고 사용자에게 간결하게 안내합니다."
          ],
          highlightsEn: [
            "Clipboard copy now uses the Clipboard API first with accurate legacy fallback reporting and a calm bilingual failure toast.",
            "Added structured diagnostics and calm bilingual feedback for user-initiated sync, audio, share, and update errors."
          ],
          notesKo: [],
          notesEn: []
        };
        const verEl = document.getElementById('lbl-release-ver');
        const titleEl = document.getElementById('lbl-release-title');
        const msgEl = document.getElementById('lbl-release-msg');
        const listEl = document.getElementById('release-changelog-list');
        const okBtn = document.getElementById('btn-release-okay');
        const cleanVer = String(rel.version || '0.3.25').replace(/^v/i, '');
        if (verEl) verEl.textContent = 'v' + cleanVer;
        if (titleEl) titleEl.textContent = window.__bsfaHasPendingUpdate
          ? (isKo ? '새 업데이트가 준비되었습니다' : 'New Update Available')
          : ((isKo ? rel.titleKo : rel.titleEn) || (isKo ? `v${cleanVer} 업데이트 소식` : `v${cleanVer} What's New`));

        const extracted = typeof window._extractReleaseDetails === 'function'
          ? window._extractReleaseDetails(rel, isKo)
          : { summary: '', items: [] };
        const highlights = isKo ? rel.highlightsKo : rel.highlightsEn;
        const changes = isKo ? rel.changesKo : rel.changesEn;
        const localizedNotes = isKo ? rel.notesKo : rel.notesEn;
        const summaryText = extracted.summary
          || (isKo ? rel.messageKo : rel.messageEn)
          || (Array.isArray(highlights) && highlights.length ? highlights[0] : '')
          || (typeof rel.notes === 'string' && rel.notes ? rel.notes : '')
          || (isKo ? '최신 기능이 반영되어 있습니다.' : 'You are running the latest version.');
        if (msgEl) msgEl.textContent = summaryText;

        if (listEl) {
          const items = (Array.isArray(extracted.items) && extracted.items.length)
            ? extracted.items
            : (Array.isArray(changes) && changes.length)
              ? changes
              : (Array.isArray(highlights) && highlights.length)
                ? highlights
                : (Array.isArray(localizedNotes) && localizedNotes.length)
                  ? localizedNotes
                  : (Array.isArray(rel.changelog) ? rel.changelog : []);
          if (items.length) {
            listEl.innerHTML = items.map(c => `<li>${escapeHtml(c)}</li>`).join('');
            listEl.style.display = 'block';
          } else {
            listEl.style.display = 'none';
          }
        }
        if (okBtn) {
          okBtn.textContent = window.__bsfaHasPendingUpdate
            ? (isKo ? '지금 최신 버전 적용' : 'Apply Update Now')
            : (isKo ? '확인' : 'OK');
        }
        const rm = document.getElementById('release-update-modal');
        const wasHidden = rm && rm.classList.contains('hidden');
        rm?.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('release-update');
      }
      function closeWhatsNewSheet(fromPopstate) {
        const rm = document.getElementById('release-update-modal');
        const wasOpen = rm && !rm.classList.contains('hidden');
        rm?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('release-update', fromPopstate);
      }
      window.closeWhatsNewSheet = closeWhatsNewSheet;

      document.getElementById('btn-topbar-update')?.addEventListener('click', openWhatsNewSheet);
      document.getElementById('left-nav-updates')?.addEventListener('click', () => { closeLeftDrawer(); openWhatsNewSheet(); });
      document.getElementById('btn-close-release-modal')?.addEventListener('click', () => closeWhatsNewSheet(false));
      document.getElementById('release-update-modal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeWhatsNewSheet(false);
      });

      // Override "No, keep using browser" link inside Install Guide to remember choice for 7 days
      document.getElementById('btn-done-ios-install')?.addEventListener('click', () => {
        try { localStorage.setItem('bsfa_install_popup_dismissed', String(Date.now() + 7 * 86400000)); } catch (_) {}
      });

      // v0.0.3: Removed duplicate #btn-done-ios-install override so positive iOS close label stays intact.

      // v1.3.0 Smart External Browser Escape:
      // - Android in KakaoTalk: force-open Google Chrome via intent:// (so 1-tap native install works),
      //   with automatic 650ms fallback to kakaotalk://web/openExternal if Chrome is not installed.
      // - iPhone in KakaoTalk: open Safari via kakaotalk://web/openExternal.
      function launchExternalBrowserWithInstallFlag() {
        const u = new URL(window.location.href);
        u.searchParams.set('install', '1');
        const dest = u.toString();
        if (isKakaoInApp) {
          if (isAndroidDev) {
            const noProto = dest.replace(/^https?:\/\//i, '');
            const chromeIntent = `intent://${noProto}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(dest)};end`;
            window.location.href = chromeIntent;
            setTimeout(() => {
              if (!document.hidden) {
                window.location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(dest);
              }
            }, 650);
          } else {
            window.location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(dest);
          }
          setTimeout(() => {
            if (!document.hidden) {
              document.getElementById('kakao-manual-fallback')?.classList.remove('hidden');
            }
          }, 1200);
        } else {
          window.open(dest, '_blank', 'noopener');
        }
      }
      const closeKakaoEscapeModal = () => {
        document.getElementById('kakao-escape-modal')?.classList.add('hidden');
      };
      document.getElementById('btn-close-kakao-escape')?.addEventListener('click', closeKakaoEscapeModal);
      document.getElementById('btn-kakao-read-here')?.addEventListener('click', closeKakaoEscapeModal);
      document.getElementById('kakao-escape-modal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeKakaoEscapeModal();
      });
      document.getElementById('btn-kakao-must-redirect')?.addEventListener('click', launchExternalBrowserWithInstallFlag);
      document.getElementById('btn-kakao-copy-fallback')?.addEventListener('click', copyAppLinkForInstall);

      // Wire "Uninstalled? Install Again" link on the Already-Installed Handoff modal
      document.getElementById('btn-handoff-reinstall')?.addEventListener('click', () => {
        try {
          localStorage.removeItem(INSTALLED_FLAG_KEY);
          localStorage.removeItem('bsfa_install_popup_dismissed');
        } catch (_) {}
        document.getElementById('post-install-handoff')?.classList.add('hidden');
        openSmartInstallGuide(isAndroidDev ? 'android' : 'ios');
      });

      // v1.2.1 Two-Branch Smart External-Browser Gate:
      // 1) Confirmed already installed (Android getInstalledRelatedApps OR localStorage flag) -> Direct user to open installed App
      // 2) Cannot confirm installed -> Pop up "Install the App" guide (always on ?install=1 from KakaoTalk, or when not dismissed)
      async function detectInstalledApp() {
        if (wasMarkedInstalled) return true;
        try {
          if ('getInstalledRelatedApps' in navigator) {
            const apps = await navigator.getInstalledRelatedApps();
            if (Array.isArray(apps) && apps.length > 0) return true;
          }
        } catch (_) {}
        return false;
      }

      function getLocalDayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      const BROWSER_NUDGE_DAY_KEY = 'bsfa_browser_nudge_date';
      function markBrowserNudgeShownToday() {
        try { localStorage.setItem(BROWSER_NUDGE_DAY_KEY, getLocalDayKey()); } catch (_) {}
      }

      // Mark today's nudge handled if user closes either modal
      document.getElementById('btn-close-ios-install')?.addEventListener('click', markBrowserNudgeShownToday);
      document.getElementById('btn-done-ios-install')?.addEventListener('click', markBrowserNudgeShownToday);
      document.getElementById('btn-handoff-stay')?.addEventListener('click', markBrowserNudgeShownToday);

      // =========================================================================
      // v0.0.2c Dynamic "< < < 화면에 설치하세요!" Left-Panel Install Arrow Hint
      // Disappears immediately on entering 성경공부 (#view-reader) OR after 10 min
      // =========================================================================
      (function initLeftInstallArrowHint() {
        const HINT_DISMISSED_KEY = 'bsfa_install_arrow_dismissed';
        const HINT_FIRST_SEEN_KEY = 'bsfa_install_arrow_first_seen_at';
        const TEN_MIN_MS = 10 * 60 * 1000;
        const hintEl = document.getElementById('left-install-arrow-hint');
        const hintTxt = document.getElementById('lbl-install-arrow-hint');
        const mainHintEl = document.getElementById('main-install-arrow-hint');
        const mainHintTxt = document.getElementById('lbl-main-install-arrow');
        const installRow = document.getElementById('left-nav-install');
        if (!hintEl && !mainHintEl) return;

        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        if (isStandalone) {
          if (hintEl) hintEl.classList.add('hidden');
          if (mainHintEl) mainHintEl.classList.add('hidden');
          return;
        }

        let firstSeen = 0;
        try {
          firstSeen = Number(sessionStorage.getItem(HINT_FIRST_SEEN_KEY) || 0);
          if (!firstSeen) {
            firstSeen = Date.now();
            sessionStorage.setItem(HINT_FIRST_SEEN_KEY, String(firstSeen));
          }
        } catch (_) {
          firstSeen = Date.now();
        }

        function dismissHint() {
          try { sessionStorage.setItem(HINT_DISMISSED_KEY, '1'); } catch (_) {}
          if (hintEl) hintEl.classList.add('hidden');
          if (mainHintEl) mainHintEl.classList.add('hidden');
          if (installRow) installRow.classList.remove('has-install-hint');
        }

        function syncHintState() {
          const isKo = state.lang === 'km';
          if (hintTxt) hintTxt.textContent = isKo ? '화면에 설치하세요!' : 'Install to Screen!';
          if (mainHintTxt) mainHintTxt.textContent = isKo ? '📲 화면에 설치하세요!' : '📲 Install to Screen!';

          let dismissed = false;
          try { dismissed = sessionStorage.getItem(HINT_DISMISSED_KEY) === '1'; } catch (_) {}
          const expired = (Date.now() - firstSeen) >= TEN_MIN_MS;
          const readerEl = document.getElementById('view-reader');
          const inStudy = !!(readerEl && !readerEl.classList.contains('hidden'));

          if (inStudy || expired || dismissed) {
            dismissHint();
            return;
          }
          if (hintEl) hintEl.classList.remove('hidden');
          if (mainHintEl) mainHintEl.classList.remove('hidden');
          if (installRow) installRow.classList.add('has-install-hint');
        }

        document.getElementById('btn-dismiss-main-install-hint')?.addEventListener('click', (e) => {
          e.stopPropagation();
          dismissHint();
        });

        mainHintEl?.addEventListener('click', () => {
          dismissHint();
          openSmartInstallGuide(isAndroidDev ? 'android' : 'ios');
        });

        // Hide immediately if user enters 성경공부 (#view-reader becomes visible)
        const readerTarget = document.getElementById('view-reader');
        if (readerTarget && typeof MutationObserver !== 'undefined') {
          new MutationObserver(() => {
            if (!readerTarget.classList.contains('hidden')) dismissHint();
          }).observe(readerTarget, { attributes: true, attributeFilter: ['class'] });
        }

        // Hide when user clicks Install Guide
        installRow?.addEventListener('click', dismissHint);

        // Re-sync whenever Left Drawer opens or language toggles
        const leftBackdrop = document.getElementById('left-nav-drawer-backdrop');
        if (leftBackdrop && typeof MutationObserver !== 'undefined') {
          new MutationObserver(() => {
            if (!leftBackdrop.classList.contains('hidden')) syncHintState();
          }).observe(leftBackdrop, { attributes: true, attributeFilter: ['class'] });
        }
        document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncHintState, 60)));
        document.getElementById('dock-lang')?.addEventListener('click', () => setTimeout(syncHintState, 60));

        // Auto-expire timer at exact 10-minute mark
        const remaining = TEN_MIN_MS - (Date.now() - firstSeen);
        if (remaining > 0) {
          setTimeout(dismissHint, remaining + 50);
        }
        syncHintState();
      })();


      const urlParamsV120 = new URLSearchParams(window.location.search);
      const forcedInstallPopup = urlParamsV120.get('install') === '1';
      const isLocalSmoke = /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname || '');
      const nudgedToday = localStorage.getItem(BROWSER_NUDGE_DAY_KEY) === getLocalDayKey();

      if (isKakaoInApp) {
        syncLeftDrawerCopy();
        document.getElementById('kakao-escape-modal')?.classList.remove('hidden');
      } else if (!isStandalonePwa && forcedInstallPopup) {
        try {
          const clean = new URL(window.location.href);
          clean.searchParams.delete('install');
          history.replaceState(history.state, '', clean.pathname + clean.search);
        } catch (_) {}
        openSmartInstallGuide(isAndroidDev ? 'android' : 'ios');
      }

      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => {
        setTimeout(() => {
          syncLeftDrawerCopy();
          if (leftAboutPanel && !leftAboutPanel.classList.contains('hidden')) renderLeftAboutContent();
        }, 50);
      }));

      document.querySelectorAll('#testament-switcher [data-testament]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.testament = btn.dataset.testament;
          state.selectedBookOrder = null;
          state.showBookmarksOnly = false;
          renderLibrary();
          const libContent = document.getElementById('library-content');
          if (libContent && window.scrollY > 180) {
            const topbarH = (document.getElementById('topbar')?.offsetHeight || 54) + (document.querySelector('.nav-bar')?.offsetHeight || 56) + 8;
            const y = libContent.getBoundingClientRect().top + window.scrollY - topbarH;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          }
        });
      });

      syncV101Ui();
      syncLeftDrawerCopy();
      syncBibleExternalLinks();

      // =========================================================================
      // v1.5.0 Zero-Knowledge Cloud Note Sync (Cloudflare Worker + D1 Vault)
      // - Zero Google login, zero email, zero passwords
      // - Memorable Sync Code (e.g. GRACE-4829) -> SHA-256 vault_id + PBKDF2/AES-GCM-256 encryption
      // - Auto-syncs bsfa_notes_v2, bsfa_bookmarks, and Q.T. completion on changes
      // =========================================================================
      const BSFA_VAULT_API = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev';
      const SYNC_CODE_KEY = 'bsfa_sync_code';
      const SYNC_LAST_AT_KEY = 'bsfa_sync_last_at';
      const SYNC_PENDING_KEY = 'bsfa_sync_pending_push';
      const SYNC_WORDS = [
        'GRACE','PEACE','FAITH','LIGHT','TRUTH','MERCY','PSALM','GLORY','HOPE','WORD',
        'BLESS','PRAISE','AMEN','ZION','CROWN','RIVER','OLIVE','CEDAR','JOY','LOVE'
      ];
      let cloudSyncDebounceTimer = null;
      let cloudSyncBusy = false;

      function normalizeSyncCode(raw) {
        const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        return cleaned;
      }

      function generateSyncCode() {
        const arr = new Uint32Array(2);
        (window.crypto || window.msCrypto).getRandomValues(arr);
        const word = SYNC_WORDS[arr[0] % SYNC_WORDS.length];
        const num = String(1000 + (arr[1] % 9000));
        return `${word}-${num}`;
      }

      function bufToHex(buf) {
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
      function bufToB64(buf) {
        let bin = '';
        const bytes = new Uint8Array(buf);
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin);
      }
      function b64ToBytes(b64) {
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }

      async function deriveVaultCredentials(code) {
        const norm = normalizeSyncCode(code);
        const enc = new TextEncoder();
        const idHash = await crypto.subtle.digest('SHA-256', enc.encode('bsfa-vault-id:' + norm));
        const vaultId = bufToHex(idHash);
        const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(norm), { name: 'PBKDF2' }, false, ['deriveKey']);
        const aesKey = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: enc.encode('bsfa-e2ee-salt-v1'), iterations: 100000, hash: 'SHA-256' },
          keyMaterial,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt']
        );
        return { vaultId, aesKey, norm };
      }

      function readUnifiedBookmarksLocal() {
        let primary = [];
        let legacy = [];
        try { primary = JSON.parse(localStorage.getItem('bsfa_bookmarks') || '[]') || []; } catch (_) {}
        try { legacy = JSON.parse(localStorage.getItem('bsfa_bookmarks_v1') || '[]') || []; } catch (_) {}
        const merged = Array.from(new Set([
          ...(Array.isArray(primary) ? primary : []),
          ...(Array.isArray(legacy) ? legacy : [])
        ]));
        if (Array.isArray(legacy) && legacy.length > 0 && merged.length > (Array.isArray(primary) ? primary.length : 0)) {
          try { _origLocalStorageSetItem('bsfa_bookmarks', JSON.stringify(merged)); } catch (_) {}
        }
        return merged;
      }

      function collectLocalVaultPayload() {
        let notes = {};
        let bookmarks = [];
        try { notes = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}') || {}; } catch (_) {}
        bookmarks = readUnifiedBookmarksLocal();
        const qtDone = {};
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('bsfa_qt_done')) qtDone[k] = localStorage.getItem(k);
          }
        } catch (_) {}
        let progress = null;
        try { progress = JSON.parse(localStorage.getItem('bsfa_progress_v1') || 'null'); } catch (_) {}
        return { v: 1, notes, bookmarks, qtDone, progress, savedAt: Date.now() };
      }

      function mergeVaultPayload(remote) {
        if (!remote || typeof remote !== 'object') return false;
        let changed = false;
        // 1. Merge notes (per-key newest updatedAt wins)
        let localNotes = {};
        try { localNotes = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}') || {}; } catch (_) {}
        const remoteNotes = (remote.notes && typeof remote.notes === 'object') ? remote.notes : {};
        for (const [k, rVal] of Object.entries(remoteNotes)) {
          if (!rVal || typeof rVal !== 'object') continue;
          const lVal = localNotes[k];
          const rTs = Number(rVal.updatedAt || 0);
          const lTs = lVal ? Number(lVal.updatedAt || 0) : -1;
          if (!lVal || rTs > lTs || (rTs === lTs && (rVal.text || '').length > (lVal.text || '').length)) {
            localNotes[k] = rVal;
            changed = true;
          }
        }
        // 2. Union bookmarks (canonical bsfa_bookmarks + legacy bsfa_bookmarks_v1)
        const localBm = readUnifiedBookmarksLocal();
        const remoteBm = Array.isArray(remote.bookmarks) ? remote.bookmarks : [];
        const bmSet = new Set([...localBm, ...remoteBm]);
        if (bmSet.size !== localBm.length) changed = true;

        // 3. Merge Q.T. done flags (keep latest YYYY-MM-DD)
        if (remote.qtDone && typeof remote.qtDone === 'object') {
          for (const [k, v] of Object.entries(remote.qtDone)) {
            if (k.startsWith('bsfa_qt_done') && typeof v === 'string') {
              const cur = localStorage.getItem(k) || '';
              if (v > cur) {
                _origLocalStorageSetItem(k, v);
                changed = true;
              }
            }
          }
        }

        // 4. Union progress (Q.T. Calendar dates + completed Bible studies)
        if (remote.progress && typeof remote.progress === 'object') {
          const curP = typeof loadProgressV1 === 'function' ? loadProgressV1() : { qtDates: { living_life: [], maeil: [] }, studies: {} };
          const rQt = remote.progress.qtDates || {};
          ['living_life', 'maeil'].forEach(pl => {
            const mergedSet = new Set([...(curP.qtDates[pl] || []), ...(Array.isArray(rQt[pl]) ? rQt[pl] : [])]);
            if (mergedSet.size !== (curP.qtDates[pl] || []).length) {
              curP.qtDates[pl] = Array.from(mergedSet).sort();
              changed = true;
            }
          });
          const rSt = remote.progress.studies || {};
          for (const [sid, info] of Object.entries(rSt)) {
            if (!curP.studies[sid] && info) {
              curP.studies[sid] = info;
              changed = true;
            }
          }
          if (changed) {
            _origLocalStorageSetItem('bsfa_progress_v1', JSON.stringify(curP));
            if (typeof updateProgressBadges === 'function') updateProgressBadges();
          }
        }

        if (changed) {
          _origLocalStorageSetItem('bsfa_notes_v2', JSON.stringify(localNotes));
          _origLocalStorageSetItem('bsfa_bookmarks', JSON.stringify(Array.from(bmSet)));
          if (typeof state !== 'undefined') {
            state.bookmarks = bmSet;
            if (typeof updateBookmarkCount === 'function') updateBookmarkCount();
          }
        }
        return changed;
      }

      async function encryptVaultPayload(aesKey, payloadObj) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const plain = new TextEncoder().encode(JSON.stringify(payloadObj));
        const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plain);
        return {
          ciphertext: bufToB64(cipherBuf),
          iv: bufToB64(iv),
          updatedAt: Date.now()
        };
      }

      async function decryptVaultPayload(aesKey, ciphertextB64, ivB64) {
        const cipherBytes = b64ToBytes(ciphertextB64);
        const ivBytes = b64ToBytes(ivB64);
        const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, aesKey, cipherBytes);
        return JSON.parse(new TextDecoder().decode(plainBuf));
      }

      function updateCloudSyncIndicators() {
        const isKo = state.lang === 'km';
        const code = localStorage.getItem(SYNC_CODE_KEY) || '';
        const linked = !!code;
        const leftLbl = document.getElementById('lbl-left-cloud-sync');
        const leftBadge = document.getElementById('left-nav-sync-badge');
        const notesBtn = document.getElementById('btn-notes-cloud-sync');
        const notesLbl = document.getElementById('lbl-notes-cloud-btn');
        if (leftLbl) leftLbl.textContent = isKo ? '내 노트 안전 보관' : 'Safe Note Backup';
        if (leftBadge) {
          leftBadge.classList.toggle('hidden', !linked);
          leftBadge.textContent = isKo ? '동기화 중' : 'SYNCED';
        }
        if (notesBtn) notesBtn.classList.toggle('synced', linked);
        if (notesLbl) notesLbl.textContent = linked ? (isKo ? '동기화 중' : 'Synced') : (isKo ? '클라우드' : 'Sync');
        const jPill = document.getElementById('bsfa-journal-sync-pill');
        const jLbl = document.getElementById('bsfa-journal-sync-lbl');
        const isOff = (typeof navigator !== 'undefined' && navigator.onLine === false);
        if (jPill) {
          jPill.classList.toggle('is-synced', linked && !isOff);
          jPill.classList.toggle('is-offline', isOff);
        }
        if (jLbl) {
          if (isOff) jLbl.textContent = isKo ? '오프라인' : 'Offline';
          else if (linked) jLbl.textContent = isKo ? '동기화됨' : 'Synced';
          else jLbl.textContent = isKo ? '클라우드 연결' : 'Cloud Sync';
        }
      }
      window.BSFA_UpdateSyncPill = updateCloudSyncIndicators;

      async function pullAndMergeCloudVault(codeOverride, silent = true) {
        const code = normalizeSyncCode(codeOverride || localStorage.getItem(SYNC_CODE_KEY) || '');
        if (!code || !window.crypto || !crypto.subtle) return { ok: false, reason: 'no_code' };
        try {
          const { vaultId, aesKey } = await deriveVaultCredentials(code);
          const res = await fetch(`${BSFA_VAULT_API}/v1/vault/${vaultId}`, { cache: 'no-store' });
          if (res.status === 404) {
            return { ok: true, empty: true, merged: false };
          }
          if (!res.ok) return { ok: false, reason: `http_${res.status}` };
          const data = await res.json();
          if (!data || !data.ciphertext || !data.iv) return { ok: false, reason: 'bad_data' };
          const remotePayload = await decryptVaultPayload(aesKey, data.ciphertext, data.iv);
          const merged = mergeVaultPayload(remotePayload);
          _origLocalStorageSetItem(SYNC_LAST_AT_KEY, String(Date.now()));
          updateCloudSyncIndicators();
          return { ok: true, empty: false, merged };
        } catch (err) {
          if (!silent) console.warn('[BSFA:Sync]', err);
          return { ok: false, reason: 'error' };
        }
      }

      async function pushCloudVault(codeOverride, allowRetry = true) {
        const code = normalizeSyncCode(codeOverride || localStorage.getItem(SYNC_CODE_KEY) || '');
        if (!code || !window.crypto || !crypto.subtle || cloudSyncBusy) return { ok: false };
        cloudSyncBusy = true;
        try {
          const { vaultId, aesKey } = await deriveVaultCredentials(code);
          const payload = collectLocalVaultPayload();
          const body = await encryptVaultPayload(aesKey, payload);
          const res = await fetch(`${BSFA_VAULT_API}/v1/vault/${vaultId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (res.status === 409 && allowRetry) {
            cloudSyncBusy = false;
            await pullAndMergeCloudVault(code, true);
            return await pushCloudVault(code, false);
          }
          if (!res.ok) {
            try { _origLocalStorageSetItem(SYNC_PENDING_KEY, '1'); } catch (_) {}
            return { ok: false, status: res.status };
          }
          _origLocalStorageSetItem(SYNC_LAST_AT_KEY, String(Date.now()));
          try { localStorage.removeItem(SYNC_PENDING_KEY); } catch (_) {}
          updateCloudSyncIndicators();
          return { ok: true };
        } catch (err) {
          console.warn('[BSFA:Sync]', err);
          try { _origLocalStorageSetItem(SYNC_PENDING_KEY, '1'); } catch (_) {}
          return { ok: false, reason: 'error' };
        } finally {
          cloudSyncBusy = false;
        }
      }

      function scheduleCloudVaultPush() {
        if (!localStorage.getItem(SYNC_CODE_KEY)) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          try { _origLocalStorageSetItem(SYNC_PENDING_KEY, '1'); } catch (_) {}
          return;
        }
        if (cloudSyncDebounceTimer) clearTimeout(cloudSyncDebounceTimer);
        cloudSyncDebounceTimer = setTimeout(() => {
          pushCloudVault();
        }, 2200);
      }

      // v0.3.12: Auto-flush queued offline Cloud Sync pushes once connectivity returns (merge-first for conflict safety)
      window.addEventListener('online', async () => {
        try {
          const code = localStorage.getItem(SYNC_CODE_KEY);
          if (!code || localStorage.getItem(SYNC_PENDING_KEY) !== '1') return;
          await pullAndMergeCloudVault(code, true);
          const r = await pushCloudVault(code, true);
          if (r && r.ok && typeof showToast === 'function') {
            const isKoOn = typeof state !== 'undefined' && state && state.lang === 'km';
            showToast(isKoOn ? '☁️ 온라인 복구 — 대기 중이던 묵상 동기화를 완료했습니다' : '☁️ Back online — synced queued study changes');
          }
        } catch (err) {
          console.warn('[BSFA:Sync:OnlineRetry]', err);
        }
      });

      // Subscribe Cloud Vault sync cleanly to BSFA_Store (and bsfa:store-change), keeping fallback only if BSFA_Store is unavailable
      const _origLocalStorageSetItem = Storage.prototype.setItem.bind(localStorage);
      function isVaultSyncKey(k) {
        return (
          k === 'bsfa_notes_v2' ||
          k === 'bsfa_bookmarks' ||
          k === 'bsfa_progress_v1' ||
          (typeof k === 'string' && k.startsWith('bsfa_qt_done'))
        );
      }
      let _lastQuotaToastAt = 0;
      window.addEventListener('bsfa:storage-quota', (ev) => {
        const now = Date.now();
        if (now - _lastQuotaToastAt < 3000) return;
        _lastQuotaToastAt = now;
        if (typeof showToast === 'function' && typeof window.showToast !== 'function') {
          const isKo = state.lang === 'km';
          const msg = (ev && ev.detail && ev.detail.message) || (isKo
            ? '저장 공간이 부족합니다. 기존 노트와 북마크는 보호되며, 불필요한 캐시를 정리해 주세요.'
            : 'Storage is full. Your notes and bookmarks are protected—please clear unused cache.');
          showToast(msg);
        }
      });
      if (window.BSFA_Store && typeof window.BSFA_Store.subscribe === 'function') {
        window.BSFA_Store.subscribe(({ key }) => {
          if (isVaultSyncKey(key)) scheduleCloudVaultPush();
        });
        window.addEventListener('bsfa:store-change', (ev) => {
          const key = ev && ev.detail ? ev.detail.key : '';
          if (isVaultSyncKey(key)) scheduleCloudVaultPush();
        });
      } else {
        try {
          window.addEventListener('bsfa:store-change', (ev) => {
            const key = ev && ev.detail ? ev.detail.key : '';
            if (isVaultSyncKey(key)) scheduleCloudVaultPush();
          });
          const origSet = localStorage.setItem.bind(localStorage);
          localStorage.setItem = function(k, v) {
            origSet(k, v);
            if (isVaultSyncKey(k)) {
              scheduleCloudVaultPush();
            }
          };
        } catch (_) {}
      }

      function formatSyncTimeAgo(ts, isKo) {
        if (!ts) return isKo ? '동기화 기록 없음' : 'Not synced yet';
        const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
        if (diffSec < 60) return isKo ? '방금 동기화됨' : 'Synced just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return isKo ? `${diffMin}분 전 동기화됨` : `Synced ${diffMin}m ago`;
        const d = new Date(Number(ts));
        return isKo ? `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} 동기화` : `Synced ${d.toLocaleString()}`;
      }

      function renderCloudSyncModal() {
        const isKo = state.lang === 'km';
        const titleEl = document.getElementById('lbl-cloud-sync-title');
        if (titleEl) titleEl.textContent = isKo ? '☁️ 노트 클라우드 동기화' : '☁️ Cloud Note Sync';
        const body = document.getElementById('cloud-sync-body');
        if (!body) return;
        const code = localStorage.getItem(SYNC_CODE_KEY) || '';
        const lastAt = localStorage.getItem(SYNC_LAST_AT_KEY) || '';

        if (code) {
          const magicUrl = `${window.location.origin}${window.location.pathname}?sync=${encodeURIComponent(code)}`;
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="text-align:center;font-size:0.86rem;color:var(--text-muted);line-height:1.5;">
                ${isKo ? '이 기기의 모든 묵상 노트와 즐겨찾기가 자동으로 암호화 저장됩니다.<br/>새 휴대폰이나 태블릿에서 아래 코드를 입력하면 바로 복원돼요.' : 'All notes and favorites auto-sync with end-to-end encryption.<br/>Enter this code on any other phone or tablet to restore.'}
              </div>
              <div class="cloud-code-box" id="cloud-active-code">${escapeHtml(code)}</div>
              <div style="text-align:center;font-size:0.8rem;font-weight:700;color:var(--v1-accent);">✓ ${escapeHtml(formatSyncTimeAgo(lastAt, isKo))}</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" id="btn-cloud-copy-code" class="v31-submit-btn" style="padding:10px;font-size:13.5px;background:var(--v1-accent);color:var(--v1-accent-contrast);">📋 ${isKo ? '코드 복사' : 'Copy Code'}</button>
                <button type="button" id="btn-cloud-share-link" class="v31-submit-btn" style="padding:10px;font-size:13.5px;background:#B55239;">🔗 ${isKo ? '복원 링크 공유' : 'Share Link'}</button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" id="btn-cloud-sync-now" style="padding:9px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:13px;font-weight:700;cursor:pointer;">🔄 ${isKo ? '지금 동기화' : 'Sync Now'}</button>
                <button type="button" id="btn-cloud-disconnect" style="padding:9px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);font-size:13px;font-weight:700;cursor:pointer;">${isKo ? '연결 해제' : 'Disconnect'}</button>
              </div>
              <div class="cloud-steps-box">
                <div style="font-size:0.78rem;font-weight:800;color:var(--v1-accent);margin-bottom:2px;">📖 ${isKo ? '다른 기기에서 노트 불러오는 방법' : 'How to See Your Notes on Another Device'}</div>
                <div class="cloud-step-row"><span class="cloud-step-num">1</span><span>${isKo ? '위 <strong>코드 복사</strong> 또는 <strong>복원 링크 공유</strong>를 눌러 나에게(메모장·카톡) 저장해 두세요.' : 'Tap <strong>Copy Code</strong> or <strong>Share Link</strong> and save it somewhere safe (Notes or message to yourself).'}</span></div>
                <div class="cloud-step-row"><span class="cloud-step-num">2</span><span>${isKo ? '새 휴대폰·태블릿·PC에서 앱을 열고 <strong>복원 링크를 열거나</strong> <strong>더보기 → 클라우드 노트 보관</strong>에 코드를 입력하세요.' : 'On your new phone, tablet, or computer, open the <strong>Restore Link</strong> or enter this code under <strong>More → Save Notes Online (Sync)</strong>.'}</span></div>
                <div class="cloud-step-row"><span class="cloud-step-num">3</span><span>${isKo ? '그때부터 모든 기기의 묵상 노트, 즐겨찾기, Q.T. 진도가 자동으로 동기화됩니다.' : 'Your notes, favorites, and Q.T. progress will stay automatically synced everywhere.'}</span></div>
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);background:var(--surface-alt);border-radius:10px;padding:8px 11px;line-height:1.45;">
                🔒 ${isKo ? '내 동기화 코드는 기기 암호화 키로만 사용되므로 서버에서도 개인 기도제목이나 노트를 볼 수 없습니다.' : 'Encrypted on your device before upload—even the server cannot read your notes.'}
              </div>
              <div style="display:flex;justify-content:center;gap:14px;padding-top:4px;border-top:1px solid var(--border);">
                <button type="button" id="btn-cloud-export-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">💾 ${isKo ? '파일 백업 (.json)' : 'Export File'}</button>
                <button type="button" id="btn-cloud-import-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">📂 ${isKo ? '파일 복원' : 'Import File'}</button>
              </div>
            </div>
          `;
          document.getElementById('btn-cloud-copy-code')?.addEventListener('click', async () => {
            const copied = typeof window.bsfaCopyTextSafely === 'function'
              ? await window.bsfaCopyTextSafely(code)
              : false;
            showToast(copied
              ? (isKo ? `✓ 코드(${code})가 복사되었습니다!` : `✓ Code (${code}) copied!`)
              : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
          });
          document.getElementById('btn-cloud-share-link')?.addEventListener('click', async () => {
            const shareText = isKo
              ? `내 Bible Study For Me 노트 동기화 코드: ${code}\n아래 링크를 열면 내 노트가 자동 복원됩니다:`
              : `My Bible Study For Me Sync Code: ${code}\nOpen this link to restore my notes:`;
            if (navigator.share) {
              try {
                await navigator.share({ title: 'Bible Study For Me Sync', text: shareText, url: magicUrl });
                return;
              } catch (err) {
                if (err && err.name === 'AbortError') return;
                console.warn('[BSFA:Share]', err);
              }
            }
            const payload = `${shareText}\n${magicUrl}`;
            const copied = typeof window.bsfaCopyTextSafely === 'function'
              ? await window.bsfaCopyTextSafely(payload)
              : false;
            showToast(copied
              ? (isKo ? '✓ 복원 링크가 복사되었습니다!' : '✓ Restore link copied!')
              : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
          });
          document.getElementById('btn-cloud-sync-now')?.addEventListener('click', async () => {
            showToast(isKo ? '☁️ 동기화 중...' : '☁️ Syncing...');
            await pullAndMergeCloudVault(code, false);
            const r = await pushCloudVault(code, true);
            renderCloudSyncModal();
            showToast(r.ok ? (isKo ? '✓ 클라우드 동기화 완료!' : '✓ Cloud sync complete!') : (isKo ? '동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.' : 'Sync failed. Please try again.'));
          });
          document.getElementById('btn-cloud-disconnect')?.addEventListener('click', () => {
            localStorage.removeItem(SYNC_CODE_KEY);
            localStorage.removeItem(SYNC_LAST_AT_KEY);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            showToast(isKo ? '클라우드 연결이 해제되었습니다. (기기 노트는 유지됩니다)' : 'Disconnected. Local notes are kept.');
          });
        } else {
          let isEmptyDevice = true;
          try {
            const existingNotes = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}');
            const existingBms = JSON.parse(localStorage.getItem('bsfa_bookmarks') || localStorage.getItem('bsfa_bookmarks_v1') || '[]');
            isEmptyDevice = Object.keys(existingNotes || {}).length === 0 && (!Array.isArray(existingBms) || existingBms.length === 0);
          } catch (_) {}
          const restoreBlock = `
              <div style="padding:12px 13px;border-radius:12px;border:1.5px solid rgba(181,82,57,0.35);background:rgba(181,82,57,0.06);display:flex;flex-direction:column;gap:8px;">
                <label for="inp-cloud-sync-code" style="display:block;font-size:0.9rem;font-weight:800;color:var(--text);margin:0;">
                  🔑 ${isKo ? '기존 고유번호(동기화 코드)로 복원' : 'Restore with Existing Sync Code'}
                </label>
                <p style="margin:0;font-size:0.8rem;color:var(--text-muted);line-height:1.48;">
                  ${isKo
                    ? '이미 사용하던 코드가 있다면 <strong>새 코드를 만들지 말고</strong> 아래에 기존 코드를 입력해 저장된 노트를 복원하세요.'
                    : 'Returning user or new browser? Enter your existing Sync Code below instead of creating a new empty code.'}
                </p>
                <input id="inp-cloud-sync-code" type="text" placeholder="GRACE-4829" autocomplete="off" style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface);color:var(--text);font-size:14.5px;font-weight:700;text-transform:uppercase;" />
                <button type="button" id="btn-cloud-connect-code" class="v31-submit-btn" style="width:100%;padding:12px 16px;font-size:14.5px;font-weight:800;background:#B55239;">
                  🔑 ${isKo ? '기존 고유번호(동기화 코드)로 복원' : 'Restore with Existing Sync Code'}
                </button>
              </div>`;
          const createBlock = `
              <div style="padding:12px 13px;border-radius:12px;border:1.5px solid var(--border);background:var(--bg);display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:0.9rem;font-weight:800;color:var(--text);">
                  ✨ ${isKo ? '처음 시작하기 · 새 동기화 코드 만들기' : 'First Time? Create a New Sync Code'}
                </div>
                <p style="margin:0;font-size:0.8rem;color:var(--text-muted);line-height:1.48;">
                  ${isKo
                    ? '기존 코드가 없으신 분만 눌러주세요. 1초 만에 암호화 동기화 코드가 생성됩니다.'
                    : 'Only choose this if you have never created a Sync Code before. Generates your private code in 1 second.'}
                </p>
                <button type="button" id="btn-cloud-create-code" class="v31-submit-btn" style="width:100%;padding:12px 16px;font-size:14.5px;font-weight:800;background:var(--v1-accent);color:var(--v1-accent-contrast);">
                  ✨ ${isKo ? '새 동기화 코드 만들기 (1초 시작)' : 'Create New Sync Code'}
                </button>
              </div>`;
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <p style="margin:0;font-size:0.86rem;color:var(--text-muted);line-height:1.52;">
                ${isKo ? '구글 로그인이나 회원가입 없이 <strong>나만의 동기화 코드</strong> 하나로 어디서나 내 묵상 노트와 Q.T. 진도를 안전하게 이어서 보세요.' : 'Keep your notes and Q.T. progress synced <strong>everywhere</strong> with one personal <strong>Sync Code</strong>—no account or password needed.'}
              </p>
              ${isEmptyDevice ? (restoreBlock + createBlock) : (createBlock + restoreBlock)}
              <div style="display:flex;justify-content:center;gap:14px;padding-top:6px;border-top:1px solid var(--border);">
                <button type="button" id="btn-cloud-export-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">💾 ${isKo ? '파일 백업 (.json)' : 'Export File'}</button>
                <button type="button" id="btn-cloud-import-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">📂 ${isKo ? '파일 복원' : 'Import File'}</button>
              </div>
            </div>
          `;
          document.getElementById('btn-cloud-create-code')?.addEventListener('click', async () => {
            const newCode = generateSyncCode();
            _origLocalStorageSetItem(SYNC_CODE_KEY, newCode);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            const r = await pushCloudVault(newCode, true);
            renderCloudSyncModal();
            showToast(r.ok ? (isKo ? `✓ 동기화 코드(${newCode}) 생성 및 저장 완료!` : `✓ Created & synced (${newCode})!`) : (isKo ? '코드가 생성되었습니다. 온라인 시 자동 동기화됩니다.' : 'Code created. Will sync once online.'));
          });
          document.getElementById('btn-cloud-connect-code')?.addEventListener('click', async () => {
            const raw = document.getElementById('inp-cloud-sync-code')?.value || '';
            const norm = normalizeSyncCode(raw);
            if (norm.length < 5) {
              showToast(isKo ? '올바른 동기화 코드(예: GRACE-4829)를 입력해 주세요.' : 'Please enter a valid Sync Code (e.g. GRACE-4829).');
              return;
            }
            showToast(isKo ? '☁️ 클라우드 노트 불러오는 중...' : '☁️ Restoring cloud notes...');
            const pullRes = await pullAndMergeCloudVault(norm, false);
            if (!pullRes.ok) {
              showToast(isKo ? '코드를 확인하거나 잠시 후 다시 시도해 주세요.' : 'Could not connect. Check the code and try again.');
              return;
            }
            _origLocalStorageSetItem(SYNC_CODE_KEY, norm);
            await pushCloudVault(norm, true);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            showToast(pullRes.empty
              ? (isKo ? `✓ 새 코드(${norm})로 클라우드 동기화를 시작했습니다!` : `✓ Started cloud sync with ${norm}!`)
              : (isKo ? `✓ 클라우드 노트를 성공적으로 복원했습니다!` : `✓ Notes restored & synced!`));
          });
          document.getElementById('inp-cloud-sync-code')?.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') { ev.preventDefault(); document.getElementById('btn-cloud-connect-code')?.click(); }
          });
        }

        // Wire offline JSON export / import safety net
        document.getElementById('btn-cloud-export-json')?.addEventListener('click', () => {
          try {
            const data = collectLocalVaultPayload();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `bible_study_notes_backup_${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            showToast(isKo ? '✓ 백업 파일(.json)이 저장되었습니다!' : '✓ Backup file downloaded!');
          } catch (err) {
            console.warn('[BSFA:Sync]', err);
            showToast(isKo ? '백업 파일 저장에 실패했습니다. 다시 시도해 주세요.' : 'Could not export backup file. Please try again.');
          }
        });
        document.getElementById('btn-cloud-import-json')?.addEventListener('click', () => {
          document.getElementById('cloud-sync-file-input')?.click();
        });
      }

      function openCloudSyncModal() {
        renderCloudSyncModal();
        const m = document.getElementById('cloud-sync-modal');
        const wasHidden = m && m.classList.contains('hidden');
        m?.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('cloud-sync');
      }
      function closeCloudSyncModal(fromPopstate) {
        const m = document.getElementById('cloud-sync-modal');
        const wasOpen = m && !m.classList.contains('hidden');
        m?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('cloud-sync', fromPopstate);
      }
      window.closeCloudSyncModal = closeCloudSyncModal;

      document.getElementById('btn-close-cloud-sync')?.addEventListener('click', closeCloudSyncModal);
      document.getElementById('cloud-sync-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('cloud-sync-modal')) closeCloudSyncModal();
      });
      document.getElementById('left-nav-cloud-sync')?.addEventListener('click', () => {
        closeLeftDrawer();
        openCloudSyncModal();
      });
      document.getElementById('btn-notes-cloud-sync')?.addEventListener('click', () => {
        if (typeof closeNotesDrawer === 'function') closeNotesDrawer(false);
        openCloudSyncModal();
      });

      document.getElementById('cloud-sync-file-input')?.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const isKo = state.lang === 'km';
        try {
          const parsed = JSON.parse(await file.text());
          mergeVaultPayload(parsed);
          if (localStorage.getItem(SYNC_CODE_KEY)) await pushCloudVault();
          showToast(isKo ? '✓ 백업 파일에서 노트를 복원했습니다!' : '✓ Notes restored from backup file!');
        } catch (err) {
          console.warn('[BSFA:Sync]', err);
          showToast(isKo ? '올바른 백업(.json) 파일이 아닙니다.' : 'Invalid backup (.json) file.');
        }
        e.target.value = '';
      });

      // =========================================================================
      // v1.5.0 First-Run Cloud Sync Onboarding Prompt ("Ask First" -> "No" Warning)
      // =========================================================================
      const SYNC_PROMPT_DISMISSED_KEY = 'bsfa_sync_prompt_dismissed';
      let cloudPromptStep = 'ask'; // 'ask' | 'warn'

      function renderCloudSyncPromptModal() {
        const isKo = state.lang === 'km';
        const body = document.getElementById('cloud-sync-prompt-body');
        if (!body) return;

        if (cloudPromptStep === 'warn') {
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="display:inline-flex;align-items:center;gap:6px;margin:0 auto;padding:4px 12px;border-radius:999px;background:rgba(181,82,57,0.12);color:#B55239;font-size:0.78rem;font-weight:800;">
                ⚠️ ${isKo ? '잠깐만요! 확인해 주세요' : 'Just a Quick Heads-Up'}
              </div>
              <h3 class="v31-modal-title" id="lbl-cloud-prompt-title" style="margin:0;font-size:1.1rem;line-height:1.35;">
                ${isKo ? '노트가 새 기기로 옮겨지지 않아요' : "Your Notes Won't Transfer to New Devices"}
              </h3>
              <div class="cloud-warn-banner">
                ${isKo
                  ? '동기화 없이 사용하시면 묵상 노트와 진도가 <strong>지금 이 기기에만 저장</strong>되어, 새 휴대폰이나 다른 기기로 옮겨지지 않습니다.<br/><br/>나만의 <strong>동기화 코드</strong> 하나만 있으면 로그인 없이 <strong>어디서나(휴대폰·태블릿·PC)</strong> 내 노트와 진도를 그대로 볼 수 있어요.'
                  : 'Without a Sync Code, your notes and progress stay on <strong>this device only</strong> and <strong>won\'t be transferred over to new devices</strong>.<br/><br/>With your personal <strong>Sync Code</strong>, you can see your notes and progress <strong>everywhere</strong>—on your phone, tablet, or computer—with no login needed.'}
              </div>
              <button type="button" id="btn-prompt-warn-yes" class="v31-submit-btn" style="width:100%;padding:13px 16px;font-size:14.5px;font-weight:800;background:var(--v1-accent);color:var(--v1-accent-contrast);">
                ✨ ${isKo ? '지금 동기화 코드 만들기' : 'Create My Sync Code Now'}
              </button>
              <button type="button" id="btn-prompt-warn-skip" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);font-size:0.84rem;font-weight:700;cursor:pointer;">
                ${isKo ? '이해했어요, 이 기기에만 저장할게요' : 'I understand, keep on this device only'}
              </button>
            </div>
          `;
          document.getElementById('btn-prompt-warn-yes')?.addEventListener('click', async () => {
            await acceptCloudSyncFromPrompt();
          });
          document.getElementById('btn-prompt-warn-skip')?.addEventListener('click', () => {
            try { _origLocalStorageSetItem(SYNC_PROMPT_DISMISSED_KEY, '1'); } catch (_) {}
            closeCloudSyncPromptModal();
            showToast(isKo
              ? '언제든 더보기 → 클라우드 노트 보관에서 켜실 수 있어요.'
              : 'You can turn this on anytime in More → Save Notes Online (Sync).', 4700);
          });
        } else {
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="display:inline-flex;align-items:center;gap:6px;margin:0 auto;padding:4px 12px;border-radius:999px;background:var(--v1-accent-soft);color:var(--v1-accent);font-size:0.78rem;font-weight:800;">
                ☁️ ${isKo ? '무료 · 로그인 없음' : 'Free · No Login Needed'}
              </div>
              <h3 class="v31-modal-title" id="lbl-cloud-prompt-title" style="margin:0;font-size:1.12rem;line-height:1.35;">
                ${isKo ? '내 묵상 노트와 진도를<br/>어디서나 이어서 볼까요?' : 'Save Your Notes & Progress<br/>to See Everywhere?'}
              </h3>
              <p style="margin:0;font-size:0.85rem;color:var(--text-muted);line-height:1.5;">
                ${isKo
                  ? '구글 로그인이나 회원가입 없이 <strong>나만의 동기화 코드</strong> 하나로 휴대폰·태블릿·PC 어디서나 내 노트를 안전하게 동기화할 수 있어요.'
                  : 'Keep your study notes, favorites, and Q.T. progress synced across all your devices with one simple <strong>Sync Code</strong>—no account required.'}
              </p>
              <div class="cloud-steps-box">
                <div class="cloud-step-row"><span class="cloud-step-num">1</span><span>${isKo ? '<strong>1초 만에 코드 생성:</strong> 예) GRACE-4829 같은 기억하기 쉬운 코드가 만들어집니다.' : '<strong>1-Second Setup:</strong> Get a simple personal code like GRACE-4829.'}</span></div>
                <div class="cloud-step-row"><span class="cloud-step-num">2</span><span>${isKo ? '<strong>자동 암호화 백업:</strong> 노트를 적을 때마다 내 기기에서 암호화되어 자동 저장됩니다.' : '<strong>Private Auto-Save:</strong> Notes & progress encrypt on your device and back up automatically.'}</span></div>
                <div class="cloud-step-row"><span class="cloud-step-num">3</span><span>${isKo ? '<strong>어디서나 복원:</strong> 새 기기에서 코드만 입력하면 모든 기록이 바로 열립니다.' : '<strong>Access Everywhere:</strong> Enter your code on any new device to restore everything.'}</span></div>
              </div>
              <button type="button" id="btn-prompt-sync-yes" class="v31-submit-btn" style="width:100%;padding:13px 16px;font-size:14.5px;font-weight:800;background:var(--v1-accent);color:var(--v1-accent-contrast);">
                ✨ ${isKo ? '네, 내 동기화 코드 만들기' : 'Yes, Create My Sync Code'}
              </button>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" id="btn-prompt-sync-have" style="padding:10px 8px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);font-size:0.82rem;font-weight:700;cursor:pointer;">
                  🔗 ${isKo ? '이미 코드가 있어요' : 'I Have a Code'}
                </button>
                <button type="button" id="btn-prompt-sync-no" style="padding:10px 8px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);font-size:0.82rem;font-weight:700;cursor:pointer;">
                  ${isKo ? '아니요' : 'No, Thanks'}
                </button>
              </div>
            </div>
          `;
          document.getElementById('btn-prompt-sync-yes')?.addEventListener('click', async () => {
            await acceptCloudSyncFromPrompt();
          });
          document.getElementById('btn-prompt-sync-have')?.addEventListener('click', () => {
            try { _origLocalStorageSetItem(SYNC_PROMPT_DISMISSED_KEY, '1'); } catch (_) {}
            closeCloudSyncPromptModal();
            openCloudSyncModal();
            setTimeout(() => document.getElementById('inp-cloud-sync-code')?.focus(), 80);
          });
          document.getElementById('btn-prompt-sync-no')?.addEventListener('click', () => {
            cloudPromptStep = 'warn';
            renderCloudSyncPromptModal();
          });
        }
      }

      async function acceptCloudSyncFromPrompt() {
        const isKo = state.lang === 'km';
        const newCode = generateSyncCode();
        _origLocalStorageSetItem(SYNC_CODE_KEY, newCode);
        try { _origLocalStorageSetItem(SYNC_PROMPT_DISMISSED_KEY, '1'); } catch (_) {}
        updateCloudSyncIndicators();
        closeCloudSyncPromptModal();
        openCloudSyncModal();
        const r = await pushCloudVault(newCode, true);
        renderCloudSyncModal();
        showToast(r.ok
          ? (isKo ? `✓ 동기화 코드(${newCode}) 생성 완료! 코드를 복사해 보관해 주세요.` : `✓ Sync Code (${newCode}) ready! Copy or share it to keep safe.`)
          : (isKo ? `코드(${newCode})가 생성되었습니다. 온라인 시 자동 동기화됩니다.` : `Code (${newCode}) created. Will sync once online.`));
      }

      function openCloudSyncPromptModal() {
        cloudPromptStep = 'ask';
        renderCloudSyncPromptModal();
        const m = document.getElementById('cloud-sync-prompt-modal');
        const wasHidden = m && m.classList.contains('hidden');
        m?.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('cloud-sync-prompt');
      }
      function closeCloudSyncPromptModal(fromPopstate) {
        const m = document.getElementById('cloud-sync-prompt-modal');
        const wasOpen = m && !m.classList.contains('hidden');
        m?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('cloud-sync-prompt', fromPopstate);
      }
      window.closeCloudSyncPromptModal = closeCloudSyncPromptModal;

      function hasAnyBlockingModalOpen() {
        const ids = [
          'release-update-modal', 'kakao-escape-modal', 'post-install-handoff',
          'ios-install-modal', 'noti-opt-modal',
          'cloud-sync-modal', 'cloud-sync-prompt-modal', 'tips-tour-overlay', 'progress-modal'
        ];
        return ids.some(id => {
          const el = document.getElementById(id);
          return el && !el.classList.contains('hidden');
        });
      }

      function maybePromptCloudSyncOnboarding() {
        if (localStorage.getItem(SYNC_CODE_KEY)) return;
        if (localStorage.getItem(SYNC_PROMPT_DISMISSED_KEY)) return;
        if (!window.crypto || !crypto.subtle) return;
        if (hasAnyBlockingModalOpen()) return;
        openCloudSyncPromptModal();
      }

      // If another startup notification modal closes, gently offer Cloud Sync right after
      ['btn-release-okay', 'btn-close-release-modal', 'btn-noti-opt-in', 'btn-noti-opt-out', 'btn-close-noti-modal'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', () => {
          setTimeout(maybePromptCloudSyncOnboarding, 450);
        });
      });

      // Boot: handle ?sync=GRACE-4829 magic link OR silent background pull if already linked
      (async function initCloudSyncOnBoot() {
        updateCloudSyncIndicators();
        try {
          const u = new URL(window.location.href);
          const magicCode = normalizeSyncCode(u.searchParams.get('sync') || '');
          if (magicCode && magicCode.length >= 5) {
            u.searchParams.delete('sync');
            history.replaceState(history.state, '', u.pathname + u.search + u.hash);
            _origLocalStorageSetItem(SYNC_CODE_KEY, magicCode);
            try { _origLocalStorageSetItem(SYNC_PROMPT_DISMISSED_KEY, '1'); } catch (_) {}
            updateCloudSyncIndicators();
            const r = await pullAndMergeCloudVault(magicCode, false);
            if (r.ok) {
              await pushCloudVault(magicCode, true);
              const isKo = state.lang === 'km';
              showToast(isKo ? `☁️ 클라우드 노트(${magicCode}) 동기화 완료!` : `☁️ Cloud notes synced (${magicCode})!`);
            }
            return;
          }
        } catch (_) {}
        if (localStorage.getItem(SYNC_CODE_KEY)) {
          await pullAndMergeCloudVault(null, true);
        } else if (localStorage.getItem('bsfa_tips_tour_done')) {
          setTimeout(maybePromptCloudSyncOnboarding, 1400);
        }
      })();

      // Keep ALL open notification/onboarding modals live-translated when 한국어 | English is tapped
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => {
        setTimeout(() => {
          updateCloudSyncIndicators();
          const m = document.getElementById('cloud-sync-modal');
          if (m && !m.classList.contains('hidden')) renderCloudSyncModal();
          const pm = document.getElementById('cloud-sync-prompt-modal');
          if (pm && !pm.classList.contains('hidden')) renderCloudSyncPromptModal();
          const nm = document.getElementById('noti-opt-modal');
          if (nm && !nm.classList.contains('hidden') && typeof updateNotiUI === 'function') updateNotiUI(false);
          const rm = document.getElementById('release-update-modal');
          if (rm && !rm.classList.contains('hidden') && typeof openWhatsNewSheet === 'function') openWhatsNewSheet();
          const prm = document.getElementById('progress-modal');
          if (prm && !prm.classList.contains('hidden')) renderProgressModal();
          if (state.currentStudy) syncStudyCompleteBox(state.currentStudy);
        }, 60);
      }));

      // =========================================================================
      // v1.5.0 Option C: My Progress Hub (Q.T. Calendar + 66-Book Bible Progress)
      // =========================================================================
      const PROGRESS_KEY = 'bsfa_progress_v1';
      let progActiveTab = 'calendar'; // 'calendar' | 'bible'
      let progBibleMode = 'chapter'; // 'full' | 'chapter' | 'disect'
      let progCalYear = new Date().getFullYear();

      // Unified Korean + English canonical progress key (strips km-/em- prefix so users never read 66+66!)
      function getCanonicalStudyKey(studyOrId) {
        const raw = typeof studyOrId === 'string' ? studyOrId : (studyOrId && studyOrId.id ? String(studyOrId.id) : '');
        return raw.replace(/^(?:km|em)-/i, '').toLowerCase();
      }
      let progCalMonth = new Date().getMonth(); // 0..11
      let progSelectedDate = getDailyQtDateKey();
      let progCalPickerMode = false; // false = Day Grid, true = 12-Month Calendar Picker

      function loadProgressV1() {
        let p = { qtDates: { living_life: [], maeil: [] }, studies: {} };
        try {
          const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
          if (raw && typeof raw === 'object') {
            p.qtDates.living_life = Array.isArray(raw.qtDates?.living_life) ? raw.qtDates.living_life : [];
            p.qtDates.maeil = Array.isArray(raw.qtDates?.maeil) ? raw.qtDates.maeil : [];
            p.studies = (raw.studies && typeof raw.studies === 'object') ? raw.studies : {};
          }
        } catch (_) {}
        // One-time seamless migration of any legacy single-date Q.T. completion keys
        let migrated = false;
        try {
          const legLL = localStorage.getItem('bsfa_qt_done_living_life') || localStorage.getItem('bsfa_qt_done_date');
          if (legLL && /^\d{4}-\d{2}-\d{2}$/.test(legLL) && !p.qtDates.living_life.includes(legLL)) {
            p.qtDates.living_life.push(legLL);
            p.qtDates.living_life.sort();
            migrated = true;
          }
          const legM = localStorage.getItem('bsfa_qt_done_maeil');
          if (legM && /^\d{4}-\d{2}-\d{2}$/.test(legM) && !p.qtDates.maeil.includes(legM)) {
            p.qtDates.maeil.push(legM);
            p.qtDates.maeil.sort();
            migrated = true;
          }
          // Unify any legacy km-/em- prefixed study IDs into language-agnostic canonical keys
          if (p.studies && typeof p.studies === 'object') {
            for (const [k, val] of Object.entries({ ...p.studies })) {
              const canon = getCanonicalStudyKey(k);
              if (canon && canon !== k) {
                if (!p.studies[canon]) p.studies[canon] = val;
                delete p.studies[k];
                migrated = true;
              }
            }
          }
          if (migrated) _origLocalStorageSetItem(PROGRESS_KEY, JSON.stringify(p));
        } catch (_) {}
        return p;
      }

      function saveProgressV1(p) {
        try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch (_) {}
        updateProgressBadges();
      }

      function recordQtDateDone(plan, dateKey) {
        const target = plan === 'maeil' ? 'maeil' : 'living_life';
        if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
        const p = loadProgressV1();
        if (!p.qtDates[target].includes(dateKey)) {
          p.qtDates[target].push(dateKey);
          p.qtDates[target].sort();
          saveProgressV1(p);
        }
      }

      function toggleQtDateDone(plan, dateKey) {
        const target = plan === 'maeil' ? 'maeil' : 'living_life';
        const p = loadProgressV1();
        const idx = p.qtDates[target].indexOf(dateKey);
        if (idx >= 0) {
          p.qtDates[target].splice(idx, 1);
        } else {
          p.qtDates[target].push(dateKey);
          p.qtDates[target].sort();
        }
        saveProgressV1(p);
      }

      function isStudyDone(studyOrId) {
        const key = getCanonicalStudyKey(studyOrId);
        if (!key) return false;
        const p = loadProgressV1();
        return !!(p.studies[key] || (typeof studyOrId === 'string' && p.studies[studyOrId]));
      }

      function toggleStudyDone(study) {
        const key = getCanonicalStudyKey(study);
        if (!key) return false;
        const p = loadProgressV1();
        if (p.studies[key]) {
          delete p.studies[key];
          saveProgressV1(p);
          return false;
        } else {
          p.studies[key] = {
            doneAt: getDailyQtDateKey(),
            bookOrder: Number(study.bookOrder) || 0,
            mode: (study.mode || 'chapter').toLowerCase(),
            chapter: Number(study.chapter) || 0,
            label: study.label || ''
          };
          saveProgressV1(p);
          return true;
        }
      }

      function getHomeMonthlyProgressLabel(isKo) {
        const p = loadProgressV1();
        const now = new Date();
        const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
        const uniqueDays = new Set([
          ...p.qtDates.living_life.filter(d => d.startsWith(prefix)),
          ...p.qtDates.maeil.filter(d => d.startsWith(prefix))
        ]);
        const n = uniqueDays.size;
        if (isKo) {
          if (n <= 0) return `✨ ${now.getMonth() + 1}월 첫 Q.T. ›`;
          return `🔥 ${now.getMonth() + 1}월 · ${n}회 완료 ›`;
        }
        const mon = now.toLocaleString('en-US', { month: 'short' });
        if (n <= 0) return `✨ Start ${mon} Q.T. ›`;
        return `🔥 ${mon} · ${n} done ›`;
      }

      function updateProgressBadges() {
        const p = loadProgressV1();
        const qtUnique = new Set([...p.qtDates.living_life, ...p.qtDates.maeil]).size;
        const studyCnt = Object.keys(p.studies).length;
        const badge = document.getElementById('left-nav-progress-count');
        if (badge) badge.textContent = String(qtUnique + studyCnt);
        const homePill = document.getElementById('btn-home-qt-progress');
        if (homePill) homePill.textContent = getHomeMonthlyProgressLabel(state.lang === 'km');
      }

      function syncStudyCompleteBox(study) {
        const box = document.getElementById('study-complete-box');
        const dockBtn = document.getElementById('dock-complete');
        const dockIco = document.getElementById('ico-dock-complete');
        const dockLbl = document.getElementById('lbl-dock-complete');
        const isReading = !!(study && !state.qtSession);
        if (!isReading) {
          if (box) box.classList.add('hidden');
          if (dockBtn) dockBtn.classList.add('hidden');
          return;
        }
        const isKo = state.lang === 'km';
        const done = isStudyDone(study);
        if (box) {
          box.classList.remove('hidden');
          box.classList.toggle('is-done', done);
        }
        const btnEl = document.getElementById('btn-toggle-study-complete');
        if (btnEl) {
          btnEl.textContent = done
            ? (isKo ? '✓ 완료됨' : '✓ Done')
            : (isKo ? '○ 완료 표시' : '○ Mark Done');
        }
        if (dockBtn) {
          dockBtn.classList.remove('hidden');
          dockBtn.classList.toggle('is-done', done);
          if (dockIco) dockIco.textContent = done ? '✓' : '○';
          if (dockLbl) dockLbl.textContent = done ? (isKo ? '완료됨' : 'Done') : (isKo ? '완료' : 'Mark');
        }
        const rtDoneBtn = document.getElementById('bsfa-rt-done-btn');
        if (rtDoneBtn) {
          rtDoneBtn.classList.remove('hidden');
          rtDoneBtn.classList.toggle('is-done', done);
          rtDoneBtn.textContent = done ? (isKo ? '✓ 완료됨' : '✓ Done') : (isKo ? '○ 완료' : '○ Done');
        }
      }

      window.bsfaMarkActiveSessionComplete = function bsfaMarkActiveSessionComplete() {
        if (state.qtSession) {
          const plan = state.qtSession.plan === 'maeil' ? 'maeil' : 'living_life';
          const dateKey = state.qtSession.date || (typeof getDailyQtDateKey === 'function' ? getDailyQtDateKey() : '');
          const alreadyDone = typeof isDailyQtDoneToday === 'function' ? isDailyQtDoneToday(plan, dateKey) : false;
          try {
            if (typeof getQtDoneStorageKey === 'function' && dateKey) {
              localStorage.setItem(getQtDoneStorageKey(plan), dateKey);
            }
            if (plan === 'living_life' && dateKey) {
              localStorage.setItem('bsfa_qt_done_date', dateKey);
            }
          } catch (_) {}
          if (dateKey) recordQtDateDone(plan, dateKey);
          if (typeof syncQtCompleteBox === 'function') {
            try { syncQtCompleteBox(state.currentStudy); } catch (_) {}
          }
          if (typeof renderLivingLifeCard === 'function') {
            try { renderLivingLifeCard(); } catch (_) {}
          }
          if (window.BSFA_Shell && typeof window.BSFA_Shell.refresh === 'function') {
            try { window.BSFA_Shell.refresh(); } catch (_) {}
          }
          return { type: 'qt', newlyMarked: !alreadyDone };
        }
        if (state.currentStudy) {
          const alreadyDone = isStudyDone(state.currentStudy);
          if (!alreadyDone) {
            toggleStudyDone(state.currentStudy);
          }
          syncStudyCompleteBox(state.currentStudy);
          if (window.BSFA_Shell && typeof window.BSFA_Shell.refresh === 'function') {
            try { window.BSFA_Shell.refresh(); } catch (_) {}
          }
          return { type: 'study', newlyMarked: !alreadyDone };
        }
        return { type: 'none', newlyMarked: false };
      };

      function handleToggleStudyCompleteClick() {
        if (!state.currentStudy) return;
        document.getElementById('more-popover')?.classList.remove('open');
        const isKo = state.lang === 'km';
        const nowDone = toggleStudyDone(state.currentStudy);
        syncStudyCompleteBox(state.currentStudy);
        showToast(nowDone
          ? (isKo ? '✓ 완료 표시! (한국어·영어 통합 기록)' : '✓ Marked Done! (Synced across Korean & English)')
          : (isKo ? '완료 표시가 취소되었습니다.' : 'Completion mark removed.'));
      }
      document.getElementById('btn-toggle-study-complete')?.addEventListener('click', handleToggleStudyCompleteClick);
      document.getElementById('dock-complete')?.addEventListener('click', handleToggleStudyCompleteClick);
      document.getElementById('bsfa-rt-done-btn')?.addEventListener('click', () => {
        if (state.qtSession) {
          document.getElementById('btn-finish-qt')?.click();
        } else {
          handleToggleStudyCompleteClick();
        }
      });

      function renderProgressModal() {
        const isKo = state.lang === 'km';
        const titleEl = document.getElementById('lbl-progress-modal-title');
        const tCal = document.getElementById('tab-prog-calendar');
        const tBib = document.getElementById('tab-prog-bible');
        const body = document.getElementById('progress-modal-body');
        if (!body) return;
        if (titleEl) titleEl.textContent = isKo ? '📊 나의 말씀 기록' : '📊 My Progress';
        const backBtn = document.getElementById('btn-progress-back');
        if (backBtn) {
          backBtn.textContent = isKo ? '← 돌아가기' : '← Back';
          backBtn.setAttribute('aria-label', isKo ? '돌아가기' : 'Back');
        }
        if (tCal) {
          tCal.textContent = isKo ? '📅 Q.T. 캘린더' : '📅 Q.T. Calendar';
          tCal.classList.toggle('active', progActiveTab === 'calendar');
        }
        if (tBib) {
          tBib.textContent = isKo ? '📚 성경 진도' : '📚 Bible Progress';
          tBib.classList.toggle('active', progActiveTab === 'bible');
        }

        const p = loadProgressV1();

        if (progActiveTab === 'calendar') {
          const todayKey = getDailyQtDateKey();
          const y = progCalYear;
          const m = progCalMonth; // 0..11
          const prefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
          const llSet = new Set(p.qtDates.living_life);
          const mSet = new Set(p.qtDates.maeil);
          const monthUnique = new Set([
            ...p.qtDates.living_life.filter(d => d.startsWith(prefix)),
            ...p.qtDates.maeil.filter(d => d.startsWith(prefix))
          ]).size;

          const monthLabel = isKo
            ? `${y}년 ${m + 1}월`
            : new Date(y, m, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
          const dows = isKo ? ['일', '월', '화', '수', '목', '금', '토'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          const firstDow = new Date(y, m, 1).getDay();
          const daysInMonth = new Date(y, m + 1, 0).getDate();

          let cellsHtml = dows.map(d => `<div class="prog-cal-dow">${d}</div>`).join('');
          for (let i = 0; i < firstDow; i++) cellsHtml += `<div></div>`;
          for (let day = 1; day <= daysInMonth; day++) {
            const dk = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasLL = llSet.has(dk);
            const hasM = mSet.has(dk);
            const isFuture = dk > todayKey;
            const cls = [
              'prog-cal-day',
              dk === todayKey ? 'is-today' : '',
              dk === progSelectedDate ? 'is-selected' : '',
              isFuture ? 'is-future' : ''
            ].filter(Boolean).join(' ');
            let dots = '';
            if (hasLL && hasM) dots = `<span class="prog-dot-both" title="Both">★</span>`;
            else if (hasLL) dots = `<span class="prog-dot-ll" title="Living Life"></span>`;
            else if (hasM) dots = `<span class="prog-dot-maeil" title="Daily Bible"></span>`;
            cellsHtml += `<button type="button" class="${cls}" data-cal-date="${dk}" ${isFuture ? 'disabled' : ''}><span>${day}</span><span class="prog-cal-dots">${dots}</span></button>`;
          }

          const selLL = llSet.has(progSelectedDate);
          const selM = mSet.has(progSelectedDate);
          const nowRef = new Date();
          const isOtherMonth = (y !== nowRef.getFullYear() || m !== nowRef.getMonth());

          if (progCalPickerMode) {
            const monthNames = isKo
              ? ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월']
              : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const yearUnique = new Set([
              ...p.qtDates.living_life.filter(d => d.startsWith(`${y}-`)),
              ...p.qtDates.maeil.filter(d => d.startsWith(`${y}-`))
            ]).size;
            const monthGridHtml = monthNames.map((mn, idx) => {
              const mp = `${y}-${String(idx + 1).padStart(2, '0')}-`;
              const mCnt = new Set([
                ...p.qtDates.living_life.filter(d => d.startsWith(mp)),
                ...p.qtDates.maeil.filter(d => d.startsWith(mp))
              ]).size;
              const isAct = idx === m;
              const isRealNow = (y === nowRef.getFullYear() && idx === nowRef.getMonth());
              return `
                <button type="button" class="prog-month-cell${isAct ? ' is-active' : ''}${isRealNow ? ' is-current-real' : ''}" data-pick-month="${idx}">
                  <span style="font-size:0.92rem;font-weight:800;">${mn}</span>
                  ${mCnt > 0
                    ? `<span class="prog-month-cell-badge">✓ ${isKo ? `${mCnt}일` : `${mCnt}d`}</span>`
                    : `<span style="font-size:0.7rem;opacity:0.45;">—</span>`}
                </button>
              `;
            }).join('');

            body.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface-alt);border-radius:11px;padding:9px 12px;margin-bottom:10px;font-size:0.84rem;">
                <strong>${isKo ? `${y}년 누적 묵상: ${yearUnique}일` : `${y} Total: ${yearUnique} day(s)`}</strong>
                <button type="button" class="prog-today-pill" id="btn-prog-jump-today">${isKo ? '오늘로 이동' : 'Today'}</button>
              </div>
              <div class="prog-cal-nav">
                <button type="button" class="prog-cal-nav-btn" id="btn-prog-prev-year" aria-label="Previous year">‹</button>
                <button type="button" class="prog-month-trigger" id="btn-prog-toggle-picker" title="${isKo ? '달력으로 돌아가기' : 'Back to calendar'}">
                  <span>${isKo ? `${y}년` : `${y}`}</span><span style="font-size:0.75rem;">▴</span>
                </button>
                <button type="button" class="prog-cal-nav-btn" id="btn-prog-next-year" aria-label="Next year">›</button>
              </div>
              <div class="prog-month-grid">${monthGridHtml}</div>
              <div style="text-align:center;font-size:0.76rem;color:var(--text-muted);margin-top:4px;">
                ${isKo ? '원하는 월을 누르면 바로 해당 달력으로 이동합니다.' : 'Tap any month to jump directly to its calendar.'}
              </div>
            `;

            document.getElementById('btn-prog-prev-year')?.addEventListener('click', () => { progCalYear--; renderProgressModal(); });
            document.getElementById('btn-prog-next-year')?.addEventListener('click', () => { progCalYear++; renderProgressModal(); });
            document.getElementById('btn-prog-toggle-picker')?.addEventListener('click', () => { progCalPickerMode = false; renderProgressModal(); });
            document.getElementById('btn-prog-jump-today')?.addEventListener('click', () => {
              const n = new Date();
              progCalYear = n.getFullYear();
              progCalMonth = n.getMonth();
              progSelectedDate = getDailyQtDateKey();
              progCalPickerMode = false;
              renderProgressModal();
            });
            body.querySelectorAll('[data-pick-month]').forEach(btn => {
              btn.addEventListener('click', () => {
                progCalMonth = Number(btn.dataset.pickMonth);
                progCalPickerMode = false;
                renderProgressModal();
              });
            });
          } else {
            body.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface-alt);border-radius:11px;padding:9px 12px;margin-bottom:10px;font-size:0.84rem;gap:6px;">
                <strong>${isKo ? `이번 달 묵상 완료: ${monthUnique}일` : `Completed this month: ${monthUnique} day(s)`}</strong>
                ${isOtherMonth
                  ? `<button type="button" class="prog-today-pill" id="btn-prog-jump-today">${isKo ? '오늘' : 'Today'}</button>`
                  : `<span style="font-size:0.74rem;color:var(--text-muted);">${isKo ? '월 선택 · 좌우 스와이프' : 'Tap month or swipe'}</span>`}
              </div>
              <div class="prog-cal-nav">
                <button type="button" class="prog-cal-nav-btn" id="btn-prog-prev-month" aria-label="Previous month">‹</button>
                <button type="button" class="prog-month-trigger" id="btn-prog-toggle-picker" title="${isKo ? '월·연도 빠르게 선택' : 'Pick month & year'}">
                  <span>${escapeHtml(monthLabel)}</span><span style="font-size:0.75rem;">▾</span>
                </button>
                <button type="button" class="prog-cal-nav-btn" id="btn-prog-next-month" aria-label="Next month">›</button>
              </div>
              <div class="prog-cal-grid" id="prog-cal-swipe-area">${cellsHtml}</div>
              <div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:10px 0;font-size:0.74rem;color:var(--text-muted);">
                <span style="display:inline-flex;align-items:center;gap:4px;"><span class="prog-dot-ll"></span>${isKo ? '생명의 삶' : 'Living Life'}</span>
                <span style="display:inline-flex;align-items:center;gap:4px;"><span class="prog-dot-maeil"></span>${isKo ? '매일성경' : 'Daily Bible'}</span>
                <span style="display:inline-flex;align-items:center;gap:4px;"><span class="prog-dot-both">★</span>${isKo ? '둘 다 완료' : 'Both Done'}</span>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:10px;">
                <div style="font-size:0.8rem;font-weight:800;color:var(--text);margin-bottom:7px;">📌 ${escapeHtml(progSelectedDate)} ${isKo ? '완료 체크' : 'Check-Off'}</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                  <button type="button" id="btn-cal-toggle-ll" style="padding:9px 8px;border-radius:10px;border:1.5px solid ${selLL ? 'var(--v1-accent)' : 'var(--border)'};background:${selLL ? 'var(--v1-accent)' : 'var(--surface)'};color:${selLL ? 'var(--v1-accent-contrast)' : 'var(--text)'};font-size:0.8rem;font-weight:800;cursor:pointer;">
                    ${selLL ? '✓ ' : ''}${isKo ? '📖 생명의 삶' : '📖 Living Life'}
                  </button>
                  <button type="button" id="btn-cal-toggle-maeil" style="padding:9px 8px;border-radius:10px;border:1.5px solid ${selM ? '#B55239' : 'var(--border)'};background:${selM ? '#B55239' : 'var(--surface)'};color:${selM ? '#fff' : 'var(--text)'};font-size:0.8rem;font-weight:800;cursor:pointer;">
                    ${selM ? '✓ ' : ''}${isKo ? '📅 매일성경' : '📅 Daily Bible'}
                  </button>
                </div>
              </div>
            `;

            document.getElementById('btn-prog-prev-month')?.addEventListener('click', () => {
              progCalMonth--;
              if (progCalMonth < 0) { progCalMonth = 11; progCalYear--; }
              renderProgressModal();
            });
            document.getElementById('btn-prog-next-month')?.addEventListener('click', () => {
              progCalMonth++;
              if (progCalMonth > 11) { progCalMonth = 0; progCalYear++; }
              renderProgressModal();
            });
            document.getElementById('btn-prog-toggle-picker')?.addEventListener('click', () => {
              progCalPickerMode = true;
              renderProgressModal();
            });
            document.getElementById('btn-prog-jump-today')?.addEventListener('click', () => {
              const n = new Date();
              progCalYear = n.getFullYear();
              progCalMonth = n.getMonth();
              progSelectedDate = getDailyQtDateKey();
              renderProgressModal();
            });
            // Smooth horizontal thumb swipe between months on mobile
            const swipeEl = document.getElementById('prog-cal-swipe-area');
            if (swipeEl) {
              let sx = 0, sy = 0;
              swipeEl.addEventListener('touchstart', (ev) => {
                if (!ev.touches || !ev.touches[0]) return;
                sx = ev.touches[0].clientX;
                sy = ev.touches[0].clientY;
              }, { passive: true });
              swipeEl.addEventListener('touchend', (ev) => {
                if (!ev.changedTouches || !ev.changedTouches[0]) return;
                const dx = ev.changedTouches[0].clientX - sx;
                const dy = ev.changedTouches[0].clientY - sy;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  if (dx < 0) {
                    progCalMonth++;
                    if (progCalMonth > 11) { progCalMonth = 0; progCalYear++; }
                  } else {
                    progCalMonth--;
                    if (progCalMonth < 0) { progCalMonth = 11; progCalYear--; }
                  }
                  renderProgressModal();
                }
              }, { passive: true });
            }
            body.querySelectorAll('[data-cal-date]').forEach(btn => {
              btn.addEventListener('click', () => {
                progSelectedDate = btn.dataset.calDate;
                renderProgressModal();
              });
            });
            document.getElementById('btn-cal-toggle-ll')?.addEventListener('click', () => {
              toggleQtDateDone('living_life', progSelectedDate);
              renderProgressModal();
            });
            document.getElementById('btn-cal-toggle-maeil')?.addEventListener('click', () => {
              toggleQtDateDone('maeil', progSelectedDate);
              renderProgressModal();
            });
          }
        } else {
          // Tab 2: Clean Unified (KOR+ENG) Bible Progress by Mode (Full 66 | Chapter 1,189 | Disect)
          const CANONICAL_CHAPTERS = [
            0,
            50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,
            28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22
          ];
          const curCatalog = (typeof state !== 'undefined' && state.studiesByLang && (state.studiesByLang[state.lang] || state.studiesByLang.km || state.studiesByLang.em)) || [];
          const hasFullStudies = curCatalog.some(s => (s.mode || '').toLowerCase() === 'full');
          const hideFullPill = (!isKo && !hasFullStudies);
          if (hideFullPill && progBibleMode === 'full') {
            progBibleMode = 'chapter';
          }
          const totalByBook = new Map();
          curCatalog.forEach(s => {
            if ((s.mode || '').toLowerCase() === progBibleMode) {
              const ord = Number(s.bookOrder || 0);
              if (ord > 0) totalByBook.set(ord, (totalByBook.get(ord) || 0) + 1);
            }
          });
          if (progBibleMode === 'chapter') {
            for (let ord = 1; ord <= 66; ord++) {
              if (!totalByBook.get(ord)) totalByBook.set(ord, CANONICAL_CHAPTERS[ord] || 0);
            }
          } else if (progBibleMode === 'full') {
            for (let ord = 1; ord <= 66; ord++) {
              totalByBook.set(ord, 1);
            }
          }
          // Deduplicate strictly by canonical key so legacy km-/em- keys never double-count!
          const seenCanon = new Set();
          const doneByBook = new Map();
          let modeDoneTotal = 0;
          Object.entries(p.studies).forEach(([k, st]) => {
            const canon = getCanonicalStudyKey(k);
            if (!canon || seenCanon.has(canon)) return;
            const m = (st && st.mode ? String(st.mode).toLowerCase() : (canon.split('-')[0] || 'chapter'));
            if (m !== progBibleMode) return;
            seenCanon.add(canon);
            modeDoneTotal++;
            const ord = Number(st.bookOrder || 0);
            if (ord > 0) doneByBook.set(ord, (doneByBook.get(ord) || 0) + 1);
          });
          let modeGrandTotal = 0;
          totalByBook.forEach(v => { modeGrandTotal += v; });
          if (!modeGrandTotal) modeGrandTotal = progBibleMode === 'full' ? 66 : (progBibleMode === 'chapter' ? 1189 : 3961);
          const overallPct = Math.min(100, Math.round((modeDoneTotal / Math.max(1, modeGrandTotal)) * 100));

          const renderBookGroup = (testament, heading) => {
            const books = BIBLE_BOOKS.filter(b => b.t === testament);
            const cards = books.map(b => {
              const cnt = doneByBook.get(b.order) || 0;
              const tot = totalByBook.get(b.order) || (progBibleMode === 'full' ? 1 : 0);
              const pct = tot > 0 ? Math.min(100, Math.round((cnt / tot) * 100)) : (cnt > 0 ? 25 : 0);
              const badgeTxt = progBibleMode === 'full'
                ? (cnt > 0 ? '✓' : '')
                : (cnt > 0 ? `${cnt}/${tot || '?'}` : '');
              return `
                <button type="button" class="prog-book-card${cnt > 0 ? ' has-progress' : ''}" data-prog-book="${b.order}" data-prog-testament="${b.t}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                    <span style="font-size:0.78rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(isKo ? b.ko : b.en)}</span>
                    ${badgeTxt ? `<span style="font-size:0.68rem;font-weight:800;color:#2E7D5B;white-space:nowrap;">${badgeTxt}</span>` : ''}
                  </div>
                  <div class="prog-book-bar-bg"><div class="prog-book-bar-fill" style="width:${pct}%;"></div></div>
                </button>
              `;
            }).join('');
            return `
              <div style="font-size:0.8rem;font-weight:800;color:var(--text-muted);margin:10px 0 6px;">${heading}</div>
              <div class="prog-book-grid">${cards}</div>
            `;
          };

          body.innerHTML = `
            <div class="prog-mode-pills" role="tablist" aria-label="Progress Study Mode">
              ${hideFullPill ? '' : `<button type="button" class="prog-mode-pill${progBibleMode === 'full' ? ' active' : ''}" data-prog-mode="full">${isKo ? '📖 권별 (66)' : '📖 Full (66)'}</button>`}
              <button type="button" class="prog-mode-pill${progBibleMode === 'chapter' ? ' active' : ''}" data-prog-mode="chapter">${isKo ? '📑 장별 (1,189)' : '📑 Chapter'}</button>
              <button type="button" class="prog-mode-pill${progBibleMode === 'disect' ? ' active' : ''}" data-prog-mode="disect">${isKo ? '🔍 구절별' : '🔍 Verse-by-Verse'}</button>
            </div>
            <div style="background:var(--surface-alt);border-radius:11px;padding:9px 12px;margin-bottom:6px;">
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.82rem;margin-bottom:5px;">
                <strong>${isKo ? `완료: ${modeDoneTotal} / ${modeGrandTotal}` : `Done: ${modeDoneTotal} / ${modeGrandTotal}`}</strong>
                <span style="font-size:0.74rem;font-weight:700;color:#2E7D5B;">${overallPct}% · ${isKo ? '한/영 통합' : 'KOR+ENG'}</span>
              </div>
              <div class="prog-book-bar-bg" style="height:6px;"><div class="prog-book-bar-fill" style="width:${overallPct}%;"></div></div>
            </div>
            ${renderBookGroup('OT', isKo ? '구약 성경 (39권)' : 'Old Testament (39)')}
            ${renderBookGroup('NT', isKo ? '신약 성경 (27권)' : 'New Testament (27)')}
          `;

          body.querySelectorAll('[data-prog-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
              progBibleMode = btn.dataset.progMode;
              renderProgressModal();
            });
          });
          body.querySelectorAll('[data-prog-book]').forEach(btn => {
            btn.addEventListener('click', () => {
              const ord = Number(btn.dataset.progBook);
              const t = btn.dataset.progTestament;
              closeProgressModal(false);
              state.mode = progBibleMode;
              state.testament = t;
              state.selectedBookOrder = ord;
              state.showBookmarksOnly = false;
              if (window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') {
                window.BSFA_Shell.setTab('study');
              }
              renderLibrary();
            });
          });
        }
      }

      let progressOpenedFromQt = false;
      function openProgressModal(tab, opts) {
        progressOpenedFromQt = !!(opts && opts.fromQt);
        if (tab === 'calendar' || tab === 'bible') progActiveTab = tab;
        if (state && state.mode && ['full', 'chapter', 'disect'].includes(String(state.mode).toLowerCase())) {
          progBibleMode = String(state.mode).toLowerCase();
        }
        const now = new Date();
        progCalYear = now.getFullYear();
        progCalMonth = now.getMonth();
        progSelectedDate = getDailyQtDateKey();
        progCalPickerMode = false;
        renderProgressModal();
        const pm = document.getElementById('progress-modal');
        const wasHidden = pm && pm.classList.contains('hidden');
        pm?.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('progress');
      }
      function closeProgressModal(fromPopstate) {
        progressOpenedFromQt = false;
        const pm = document.getElementById('progress-modal');
        const wasOpen = pm && !pm.classList.contains('hidden');
        pm?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('progress', fromPopstate);
      }
      window.closeProgressModal = closeProgressModal;

      document.getElementById('btn-progress-back')?.addEventListener('click', () => {
        const shouldReturnToQt = progressOpenedFromQt;
        closeProgressModal();
        if (shouldReturnToQt && typeof openQtFloatSheet === 'function') {
          openQtFloatSheet();
        }
      });
      document.getElementById('btn-close-progress-modal')?.addEventListener('click', closeProgressModal);
      document.getElementById('progress-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('progress-modal')) closeProgressModal();
      });
      document.getElementById('left-nav-progress')?.addEventListener('click', () => {
        closeLeftDrawer();
        openProgressModal('calendar');
      });
      document.querySelectorAll('[data-prog-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          progActiveTab = btn.dataset.progTab;
          renderProgressModal();
        });
      });

      updateProgressBadges();

      // =========================================================================
      // v1.5.0 BIG Push: Interactive Spotlight "💡 TIPS!" Walkthrough + Left-Edge Swipe
      // =========================================================================
      const TIPS_TOUR_DONE_KEY = 'bsfa_tips_tour_done';
      let tipsTourIdx = 0;

      function getTipsTourSteps(isKo) {
        return [
          {
            selector: '#bsfa-qt-start-btn',
            tab: 'today',
            scrollTop: true,
            kicker: isKo ? 'STEP 1 · 오늘의 Q.T.' : "STEP 1 · TODAY'S Q.T.",
            title: isKo ? '생명의 삶 · 매일성경 & 지난 Q.T.' : 'Living Life, Daily Bible & Past Q.T.',
            desc: isKo
              ? '상단에서 <strong>생명의 삶</strong>과 <strong>매일성경</strong>을 전환해 본문을 미리 보고, 준비되면 <strong>오늘의 Q.T. 시작</strong>을 누르세요. <strong>지난 Q.T.</strong>에서 이전 날짜 말씀도 언제든 다시 열 수 있어요.'
              : 'Preview <strong>Living Life</strong> or <strong>Daily Bible</strong> right on Today, tap <strong>Start Today\'s Q.T.</strong> when ready, or open <strong>Past Q.T.</strong> to revisit earlier dates.'
          },
          {
            selector: '#bsfa-worship-start-btn',
            tab: 'today',
            scrollTop: false,
            kicker: isKo ? 'STEP 2 · 가정예배' : 'STEP 2 · FAMILY WORSHIP',
            title: isKo ? '한 번의 탭으로 여는 4단계 가정예배' : '4-Step Family Worship in One Tap',
            desc: isKo
              ? '<strong>가정예배 시작</strong>을 누르면 <strong>여는 기도·찬송 → 말씀 읽기 → 나눔 질문 → 주기도문</strong>까지 온 가족이 함께 보기 편한 집중 화면으로 진행됩니다.'
              : 'Tap <strong>Start Family Worship</strong> for a calm 4-step flow: <strong>Opening Prayer &amp; Hymn → Scripture → Discussion → Lord\'s Prayer</strong>.'
          },
          {
            selector: '#bsfa-v1-nav',
            tab: 'today',
            scrollTop: false,
            kicker: isKo ? 'STEP 3 · 읽기 화면 & 탐색' : 'STEP 3 · STUDY READER & TABS',
            title: isKo ? '오늘 · 성경·공과 · 기록 · 더보기 4개 탭' : '4 Simple Tabs & Calm Study Reader',
            desc: isKo
              ? '하단 탭으로 <strong>성경 66권 공과</strong>와 <strong>성경 본문</strong>을 오가세요. 공과를 읽을 때는 상단 제목을 눌러 원하는 섹션으로 이동하고, <strong>홈 아이콘</strong>으로 바로 돌아올 수 있어요.'
              : 'Use the bottom tabs to move between <strong>Today, Study, Journal, and More</strong>. Inside any study, tap the passage title to jump sections or the <strong>Home icon</strong> to return.'
          },
          {
            selector: '#bsfa-v1-nav-lbl-journal',
            tab: 'today',
            scrollTop: false,
            kicker: isKo ? 'STEP 4 · 기록 & 묵상 노트' : 'STEP 4 · JOURNAL & NOTES',
            title: isKo ? '실시간 노트 피드, 검색 & 빠른 메모' : 'Live Notes Feed, Search & Quick Memo',
            desc: isKo
              ? '<strong>기록</strong> 탭에서 그동안 적은 Q.T.·공과·메모를 바로 검색하고 필터링하세요. 상단 <strong>+ 새 메모</strong> 버튼으로 공과를 열지 않고도 즉시 기도와 묵상을 남길 수 있습니다.'
              : 'Browse, search, and filter all your Q.T., study, and prayer notes right inside <strong>Journal</strong>, or tap <strong>+ Quick Note</strong> anytime.'
          },
          {
            selector: '#bsfa-v1-topbar',
            tab: 'today',
            scrollTop: true,
            kicker: isKo ? 'STEP 5 · 테마 & 한/EN 전환' : 'STEP 5 · THEME & BILINGUAL',
            title: isKo ? '라이트·세피아·다크 & 즉시 언어 전환' : 'Light, Sepia, Dark & Instant 한/EN',
            desc: isKo
              ? '오른쪽 위 버튼으로 <strong>검색</strong>, <strong>다크/라이트 테마</strong>, <strong>한/EN</strong>을 즉시 전환할 수 있어요. <strong>더보기</strong>에서 기기 설정에 맞추는 <strong>자동</strong> 테마와 <strong>세피아</strong>도 선택할 수 있습니다.'
              : 'Use the top-right bar for instant <strong>Search</strong>, <strong>Light/Dark theme</strong>, and <strong>한/EN</strong> switching. Pick <strong>Auto</strong> or <strong>Sepia</strong> inside <strong>More</strong>.'
          },
          {
            selector: '#bsfa-v1-nav-lbl-more',
            tab: 'today',
            scrollTop: false,
            kicker: isKo ? 'STEP 6 · 동기화 & 앱 설치' : 'STEP 6 · SYNC & INSTALL',
            title: isKo ? '클라우드 동기화 & 홈 화면 추가' : 'Cloud Sync & Home Screen Install',
            desc: isKo
              ? '<strong>더보기</strong>에서 로그인 없이 <strong>클라우드 노트 보관</strong> 코드 하나로 휴대폰·태블릿·PC의 노트를 이어보고, <strong>앱 설치 방법</strong>으로 홈 화면에 바로 추가해 두세요.'
              : 'Open <strong>More</strong> to link devices with one login-free <strong>Cloud Sync Code</strong> or add Bible Study For Me to your Home Screen.'
          }
        ];
      }

      function positionTipsSpotlight(step) {
        const ov = document.getElementById('tips-tour-overlay');
        const ring = document.getElementById('tips-spotlight-ring');
        const card = document.getElementById('tips-tour-card');
        if (!ring || !card || !ov) return;
        if (step && step.tab && window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') {
          try { window.BSFA_Shell.setTab(step.tab, { silentHistory: true }); } catch (_) {}
        }
        if (step && step.scrollTop) {
          try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, 0); }
        }
        const target = step && step.selector ? document.querySelector(step.selector) : null;
        if (target && !target.classList.contains('hidden')) {
          if (!step.scrollTop) {
            const stylePos = window.getComputedStyle(target).position;
            if (stylePos !== 'fixed' && stylePos !== 'sticky') {
              try { target.scrollIntoView({ behavior: 'instant', block: 'center' }); } catch (_) {}
            }
          }
          requestAnimationFrame(() => {
            const r2 = target.getBoundingClientRect();
            if (r2.width <= 0 || r2.height <= 0) {
              ov.classList.add('no-target');
              ring.classList.add('hidden');
              card.style.bottom = 'auto';
              card.style.top = '50%';
              card.style.transform = 'translate(-50%, -50%)';
              return;
            }
            ov.classList.remove('no-target');
            const pad = 7;
            ring.style.top = Math.max(4, r2.top - pad) + 'px';
            ring.style.left = Math.max(4, r2.left - pad) + 'px';
            ring.style.width = Math.min(window.innerWidth - 8, r2.width + pad * 2) + 'px';
            ring.style.height = (r2.height + pad * 2) + 'px';
            ring.classList.remove('hidden');
            if (r2.top + r2.height / 2 < window.innerHeight * 0.48) {
              card.style.top = 'auto';
              card.style.bottom = '20px';
            } else {
              card.style.bottom = 'auto';
              card.style.top = '20px';
            }
            card.style.transform = 'translateX(-50%)';
          });
          return;
        }
        ov.classList.add('no-target');
        ring.classList.add('hidden');
        card.style.bottom = 'auto';
        card.style.top = '50%';
        card.style.transform = 'translate(-50%, -50%)';
      }

      function renderTipsTourStep() {
        const isKo = state.lang === 'km';
        const steps = getTipsTourSteps(isKo);
        if (tipsTourIdx < 0) tipsTourIdx = 0;
        if (tipsTourIdx >= steps.length) tipsTourIdx = steps.length - 1;
        const step = steps[tipsTourIdx];
        const isFirst = tipsTourIdx === 0;
        const isLast = tipsTourIdx === steps.length - 1;
        const body = document.getElementById('tips-tour-body');
        if (!body) return;

        const dotsHtml = steps.map((_, i) => `<span class="tips-dot${i === tipsTourIdx ? ' active' : ''}"></span>`).join('');
        body.innerHTML = `
          <div class="bsfa-guide-top">
            <span class="bsfa-guide-kicker">${step.kicker}</span>
            <button type="button" id="btn-tips-skip" class="bsfa-guide-skip">${isKo ? '닫기' : 'Close'}</button>
          </div>
          <h3 id="lbl-tips-tour-title" class="bsfa-guide-title">${step.title}</h3>
          <p class="bsfa-guide-desc">${step.desc}</p>
          <div class="tips-dots">${dotsHtml}</div>
          <div class="bsfa-guide-actions">
            ${!isFirst ? `<button type="button" id="btn-tips-prev" class="bsfa-guide-prev">${isKo ? '이전' : 'Back'}</button>` : ''}
            <button type="button" id="btn-tips-next" class="bsfa-guide-next ${isLast ? 'is-finish' : ''}">
              ${isLast ? (isKo ? '시작하기' : 'Get Started') : (isKo ? '다음' : 'Next')}
            </button>
          </div>
          <div class="bsfa-guide-foot">
            ${isKo ? '언제든 더보기 → 앱 사용 가이드에서 다시 볼 수 있어요.' : 'Replay anytime from More → App Guide.'}
          </div>
        `;

        document.getElementById('btn-tips-skip')?.addEventListener('click', () => finishTipsTour(true));
        document.getElementById('btn-tips-prev')?.addEventListener('click', () => {
          tipsTourIdx = Math.max(0, tipsTourIdx - 1);
          renderTipsTourStep();
        });
        document.getElementById('btn-tips-next')?.addEventListener('click', () => {
          if (isLast) {
            finishTipsTour(true);
          } else {
            tipsTourIdx++;
            renderTipsTourStep();
          }
        });

        setTimeout(() => positionTipsSpotlight(step), 40);
      }

      function openTipsTour(startIdx) {
        if (window.BSFA_Shell && typeof window.BSFA_Shell.openAppGuide === 'function') {
          window.BSFA_Shell.openAppGuide();
          return;
        }
        tipsTourIdx = Number(startIdx) || 0;
        const ov = document.getElementById('tips-tour-overlay');
        if (!ov) return;
        ov.classList.remove('hidden');
        renderTipsTourStep();
      }

      function finishTipsTour(chainCloudPrompt) {
        try { _origLocalStorageSetItem(TIPS_TOUR_DONE_KEY, '1'); } catch (_) {}
        document.getElementById('tips-tour-overlay')?.classList.add('hidden');
        document.getElementById('tips-spotlight-ring')?.classList.add('hidden');
        if (chainCloudPrompt) {
          setTimeout(maybePromptCloudSyncOnboarding, 420);
        }
      }

      document.getElementById('left-nav-tips')?.addEventListener('click', () => {
        closeLeftDrawer();
        // Jump to Home if currently inside a study so all 5 spotlight targets are visible
        if (state.currentStudy) {
          state.selectedBookOrder = null;
          renderLibrary();
          setTimeout(() => openTipsTour(0), 220);
        } else {
          openTipsTour(0);
        }
      });

      window.addEventListener('resize', () => {
        const ov = document.getElementById('tips-tour-overlay');
        if (ov && !ov.classList.contains('hidden')) {
          const steps = getTipsTourSteps(state.lang === 'km');
          positionTipsSpotlight(steps[tipsTourIdx]);
        }
      });

      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => {
        setTimeout(() => {
          const ov = document.getElementById('tips-tour-overlay');
          if (ov && !ov.classList.contains('hidden')) renderTipsTourStep();
        }, 70);
      }));

      // Natural mobile left-edge swipe right to open the Left Panel (legacy shell only)
      (function initLeftEdgeSwipe() {
        let edgeStartX = 0, edgeStartY = 0, edgeActive = false;
        document.addEventListener('touchstart', (e) => {
          if (document.body.classList.contains('bsfa-v1-shell')) return;
          if (!e.touches || e.touches.length !== 1) return;
          const t = e.touches[0];
          if (t.clientX <= 26 && !hasAnyBlockingModalOpen()) {
            edgeStartX = t.clientX;
            edgeStartY = t.clientY;
            edgeActive = true;
          } else {
            edgeActive = false;
          }
        }, { passive: true });
        document.addEventListener('touchend', (e) => {
          if (!edgeActive || !e.changedTouches || !e.changedTouches[0]) return;
          edgeActive = false;
          const dx = e.changedTouches[0].clientX - edgeStartX;
          const dy = Math.abs(e.changedTouches[0].clientY - edgeStartY);
          if (dx > 58 && dx > dy * 1.6) {
            openLeftDrawer();
          }
        }, { passive: true });
      })();

      // =========================================================================
      // v1.5.0 Behavioral-UX Floating Q.T. Bubble Controller
      // =========================================================================
      const QT_BUBBLE_CLICKED_KEY = 'bsfa_qt_bubble_clicked';

      function syncQtFloatBubble() {
        const fab = document.getElementById('qt-float-fab');
        const qtTab = document.getElementById('btn-float-qt-tab');
        const readerEl = document.getElementById('view-reader');
        const inStudyReader = readerEl && !readerEl.classList.contains('hidden');
        const hasClickedOnce = !!localStorage.getItem(QT_BUBBLE_CLICKED_KEY);

        const isKo = state.lang === 'km';
        const todayKey = getDailyQtDateKey();
        const doneLL = isDailyQtDoneToday('living_life', todayKey);
        const doneMaeil = isDailyQtDoneToday('maeil', todayKey);
        const anyDone = doneLL || doneMaeil;

        // Before first click: show roaming bubble on Home; once clicked at least once: dock right below Menu as #btn-float-qt-tab!
        if (fab) {
          fab.classList.toggle('hidden', !!inStudyReader || hasClickedOnce);
          fab.classList.toggle('is-done', anyDone);
        }
        if (qtTab) {
          qtTab.classList.toggle('visible', hasClickedOnce);
          qtTab.classList.toggle('is-done', anyDone);
          const lbl = document.getElementById('lbl-float-qt-tab');
          if (lbl) lbl.textContent = anyDone ? (isKo ? '✓ Q.T.' : '✓ Q.T.') : 'Q.T.';
        }

        const tEl = document.getElementById('lbl-qt-float-title');
        const sEl = document.getElementById('lbl-qt-float-sub');
        const hEl = document.getElementById('lbl-qt-sheet-heading');
        const topQtBtn = document.getElementById('topbar-qt-btn');
        const topQtLbl = document.getElementById('lbl-topbar-qt');
        if (topQtBtn) topQtBtn.classList.toggle('is-done', anyDone);
        if (topQtLbl) {
          topQtLbl.textContent = anyDone
            ? (isKo ? '✓ 오늘 Q.T.' : '✓ Q.T. Done')
            : (isKo ? '오늘의 Q.T.' : "Today's Q.T.");
        }
        const topHomeLbl = document.getElementById('lbl-topbar-home');
        if (topHomeLbl) topHomeLbl.textContent = isKo ? '홈' : 'Home';
        const topHomeBtn = document.getElementById('btn-topbar-home');
        if (topHomeBtn) {
          topHomeBtn.title = isKo ? '홈화면' : 'Home';
          topHomeBtn.setAttribute('aria-label', isKo ? '홈화면' : 'Home');
        }
        if (tEl) {
          tEl.textContent = anyDone
            ? (isKo ? '✓ 오늘 Q.T. 완료' : '✓ Q.T. Done Today')
            : (isKo ? '오늘의 Q.T.' : "Today's Q.T.");
        }
        if (sEl) {
          sEl.textContent = isKo ? '생명의 삶 · 매일성경 ▾' : 'Living Life · Daily Bible ▾';
        }
        if (hEl) {
          hEl.textContent = isKo ? '✨ 오늘의 10분 Q.T.' : "✨ Today's 10-Min Q.T.";
        }
        const activePlan = (state.qtSession && state.qtSession.plan) || getActiveQtPlan();
        const llPill = document.getElementById('topbar-qt-pill-ll');
        const maeilPill = document.getElementById('topbar-qt-pill-maeil');
        if (llPill) {
          llPill.textContent = isKo ? '생명' : 'Living';
          const isLL = activePlan !== 'maeil';
          llPill.classList.toggle('active', isLL);
          llPill.setAttribute('aria-selected', String(isLL));
        }
        if (maeilPill) {
          maeilPill.textContent = isKo ? '매일' : 'Daily';
          const isM = activePlan === 'maeil';
          maeilPill.classList.toggle('active', isM);
          maeilPill.setAttribute('aria-selected', String(isM));
        }
      }

      function openQtFloatSheet() {
        try { _origLocalStorageSetItem(QT_BUBBLE_CLICKED_KEY, '1'); } catch (_) {}
        const bd = document.getElementById('qt-float-backdrop');
        const fab = document.getElementById('qt-float-fab');
        if (!bd) return;
        const wasHidden = bd.classList.contains('hidden');
        bd.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('qt-sheet');
        if (fab) fab.setAttribute('aria-expanded', 'true');
        syncQtFloatBubble();
        if (typeof loadLanguageCatalog === 'function' && typeof renderDailyQtCard === 'function') {
          loadLanguageCatalog(state.lang).then(studies => {
            if (studies && studies.length) renderDailyQtCard(studies);
          }).catch(() => {});
        }
      }
      function closeQtFloatSheet(fromPopstate) {
        const bd = document.getElementById('qt-float-backdrop');
        const fab = document.getElementById('qt-float-fab');
        if (!bd || bd.classList.contains('hidden')) return;
        bd.classList.add('hidden');
        if (fab) fab.setAttribute('aria-expanded', 'false');
        if (typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('qt-sheet', fromPopstate);
      }
      window.closeQtFloatSheet = closeQtFloatSheet;

      // v0.0.3: Removed legacy initQtBubblePhysics autonomous drift/tilt physics.
      document.getElementById('btn-close-qt-float')?.addEventListener('click', () => closeQtFloatSheet(false));
      document.getElementById('qt-float-backdrop')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('qt-float-backdrop')) closeQtFloatSheet(false);
      });

      // Keep bubble visibility synced when switching between Library and Reader
      const readerViewObsTarget = document.getElementById('view-reader');
      if (readerViewObsTarget && typeof MutationObserver !== 'undefined') {
        new MutationObserver(syncQtFloatBubble).observe(readerViewObsTarget, { attributes: true, attributeFilter: ['class'] });
      }
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncQtFloatBubble, 80)));
      document.getElementById('dock-lang')?.addEventListener('click', () => setTimeout(() => {
        syncQtFloatBubble();
        syncLeftDrawerCopy();
        const prm = document.getElementById('progress-modal');
        if (prm && !prm.classList.contains('hidden')) renderProgressModal();
      }, 80));
      syncQtFloatBubble();

      // =========================================================================
      // v0.0.3 Left-Drawer Open State Sync (Legacy float-menu / float-qt tuck removed)
      // =========================================================================
      (function initDrawerOpenClassSync() {
        const leftBd = document.getElementById('left-nav-drawer-backdrop');
        function syncDrawerOpenClass() {
          const isOpen = !!(leftBd && !leftBd.classList.contains('hidden'));
          document.body.classList.toggle('v16-drawer-open', isOpen);
        }
        if (leftBd && typeof MutationObserver !== 'undefined') {
          new MutationObserver(syncDrawerOpenClass).observe(leftBd, { attributes: true, attributeFilter: ['class'] });
        }
        syncDrawerOpenClass();
      })();

      // v1.6.2 Scope Bridge: expose progress, notes, and Q.T. helpers to top-level reader/library callers
      document.getElementById('dock-prev-float')?.addEventListener('click', () => document.getElementById('dock-prev')?.click());
      document.getElementById('dock-next-float')?.addEventListener('click', () => document.getElementById('dock-next')?.click());
      document.getElementById('reader-top-prev')?.addEventListener('click', () => document.getElementById('dock-prev')?.click());
      document.getElementById('reader-top-next')?.addEventListener('click', () => document.getElementById('dock-next')?.click());
      document.getElementById('topbar-qt-btn')?.addEventListener('click', () => {
        if (typeof openQtFloatSheet === 'function') openQtFloatSheet();
        else document.getElementById('btn-float-qt-tab')?.click();
      });

      document.querySelectorAll('[data-topbar-qt-plan]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const nextPlan = btn.dataset.topbarQtPlan;
          if (!nextPlan || (state.qtSession && state.qtSession.plan === nextPlan)) return;
          if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
          state.activeQtPlan = nextPlan;
          try { localStorage.setItem('bsfa_qt_plan', nextPlan); } catch (_) {}
          const catalog = await loadLanguageCatalog(state.lang);
          const nextSess = await resolveQtSession(nextPlan, catalog, getDailyQtDateKey());
          if (nextSess && nextSess.parts && nextSess.parts.length) {
            await openLivingLifePart(nextSess, 0);
            if (typeof renderDailyQtCard === 'function') await renderDailyQtCard(catalog);
            if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
          }
        });
      });
      document.getElementById('btn-topbar-theme-toggle')?.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('bsfa_theme', state.theme); } catch (_) {}
        applyThemeAndFont();
      });
      document.getElementById('topbar-center-title')?.addEventListener('click', () => {
        if (typeof goBackToLibrary === 'function') goBackToLibrary();
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && typeof closeAllInlineAnswerPopovers === 'function') {
          closeAllInlineAnswerPopovers();
        }
      });
      window.addEventListener('bsfa:langchange', () => {
        try {
          const igModal = document.getElementById('ios-install-modal');
          if (igModal && !igModal.classList.contains('hidden') && typeof renderInstallGuideModal === 'function') {
            renderInstallGuideModal();
          }
          const progModal = document.getElementById('progress-modal');
          if (progModal && !progModal.classList.contains('hidden') && typeof renderProgressModal === 'function') {
            renderProgressModal();
          }
          if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
          if (typeof renderNotesDrawer === 'function' && !document.getElementById('notes-drawer-backdrop')?.classList.contains('hidden')) {
            renderNotesDrawer();
          }
          if (typeof renderBibleDrawer === 'function' && !document.getElementById('bible-drawer-backdrop')?.classList.contains('hidden')) {
            renderBibleDrawer();
          }
        } catch (_) {}
      });
      window.syncStudyCompleteBox = syncStudyCompleteBox;
      window.isStudyDone = isStudyDone;
      window.recordQtDateDone = recordQtDateDone;
      window.getHomeMonthlyProgressLabel = getHomeMonthlyProgressLabel;
      window.openProgressModal = openProgressModal;
      window.syncQtFloatBubble = syncQtFloatBubble;
      window.flushAnyOpenNoteInputs = flushAnyOpenNoteInputs;

      // v1.6.4 Modal Spotlight Observer: keep #dock-lang unblurred, highlighted & tappable over ANY open popup
      (function initModalLangSpotlight() {
        const modalSelectors = '.v31-modal-backdrop, .qt-float-backdrop';
        const syncModalSpot = () => {
          const anyOpen = [...document.querySelectorAll(modalSelectors)].some(el => {
            if (el.classList.contains('hidden')) return false;
            const cs = getComputedStyle(el);
            return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
          });
          document.body.classList.toggle('has-modal-lang-spot', anyOpen);
        };
        const obs = new MutationObserver(syncModalSpot);
        document.querySelectorAll(modalSelectors).forEach(el => {
          obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
        });
        document.addEventListener('click', () => setTimeout(syncModalSpot, 30), true);
        syncModalSpot();
      })();

      // v0.0.4 1-Tap Senior Reading Preset (150% Scale + High Contrast + 0.85x Audio)
      (function initSeniorReadingPreset() {
        const SENIOR_KEY = 'bsfa_senior_preset';

        function isSeniorOn() {
          try { return localStorage.getItem(SENIOR_KEY) === '1'; } catch (_) { return false; }
        }

        function syncSeniorPresetUi() {
          const on = isSeniorOn();
          const isKo = state.lang === 'km';
          const label = isKo ? '👓 큰 글씨 · 고대비' : '👓 Large Text · High Contrast';
          const shortLabel = isKo ? '큰 글씨 · 고대비' : 'Large Text · High Contrast';

          const popBtn = document.getElementById('btn-senior-preset');
          const popLbl = document.getElementById('lbl-senior-preset');
          const popState = document.getElementById('lbl-senior-preset-state');
          if (popBtn) {
            popBtn.classList.toggle('active', on);
            popBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          if (popLbl) popLbl.textContent = label;
          if (popState) popState.textContent = on ? (isKo ? '켜짐' : 'ON') : (isKo ? '꺼짐' : 'OFF');

          const morePopBtn = document.getElementById('more-senior-preset');
          const morePopLbl = document.getElementById('lbl-more-senior-preset');
          const morePopState = document.getElementById('lbl-more-senior-preset-state');
          if (morePopBtn) {
            morePopBtn.classList.toggle('active', on);
            morePopBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          if (morePopLbl) morePopLbl.textContent = label;
          if (morePopState) morePopState.textContent = on ? (isKo ? '켜짐' : 'ON') : (isKo ? '꺼짐' : 'OFF');

          const leftBtn = document.getElementById('left-nav-senior-preset');
          const leftLbl = document.getElementById('lbl-left-senior-preset');
          const leftBadge = document.getElementById('left-nav-senior-badge');
          if (leftBtn) {
            leftBtn.classList.toggle('active', on);
            leftBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          if (leftLbl) leftLbl.textContent = shortLabel;
          if (leftBadge) {
            leftBadge.textContent = on ? (isKo ? '켜짐' : 'ON') : (isKo ? '꺼짐' : 'OFF');
            leftBadge.classList.toggle('active', on);
          }
        }

        function applySeniorPreset(enable, opts) {
          const silent = Boolean(opts && opts.silent);
          try {
            if (enable) localStorage.setItem(SENIOR_KEY, '1');
            else localStorage.removeItem(SENIOR_KEY);
          } catch (_) {}

          if (enable) {
            document.documentElement.setAttribute('data-contrast', 'high');
            const btn150 = document.querySelector('#aa-popover [data-font-size="27"]');
            if (btn150) btn150.click();
            document.documentElement.setAttribute('data-app-scale', '150');
            window.bsfaSetAudioRate?.(0.85);
          } else {
            document.documentElement.removeAttribute('data-contrast');
            const btn100 = document.querySelector('#aa-popover [data-font-size="18"]');
            if (btn100) btn100.click();
            document.documentElement.setAttribute('data-app-scale', '100');
            window.bsfaSetAudioRate?.(1.0);
          }

          syncSeniorPresetUi();

          if (!silent && typeof showToast === 'function') {
            const isKo = state.lang === 'km';
            showToast(enable
              ? (isKo ? '👓 큰 글씨 · 고대비 모드가 켜졌습니다' : '👓 Large Text · High Contrast enabled')
              : (isKo ? '기본 글자 크기와 대비로 돌아왔습니다' : 'Restored default text size & contrast'));
          }
        }

        function toggleSeniorPreset() {
          applySeniorPreset(!isSeniorOn(), { silent: false });
        }

        document.getElementById('btn-senior-preset')?.addEventListener('click', toggleSeniorPreset);
        document.getElementById('more-senior-preset')?.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleSeniorPreset();
        });
        document.getElementById('left-nav-senior-preset')?.addEventListener('click', toggleSeniorPreset);
        document.querySelectorAll('[data-lang-btn]').forEach(btn => {
          btn.addEventListener('click', () => setTimeout(syncSeniorPresetUi, 40));
        });
        document.getElementById('btn-home')?.addEventListener('click', () => setTimeout(syncSeniorPresetUi, 20));

        if (isSeniorOn()) {
          applySeniorPreset(true, { silent: true });
        } else {
          syncSeniorPresetUi();
        }
        window.syncSeniorPresetUi = syncSeniorPresetUi;
      })();

      window.renderNotesDrawer = renderNotesDrawer;
      window.extractScriptureAnchor = extractScriptureAnchor;
      window.loadNotesStore = loadNotesStore;
      window.loadNotesV2 = loadNotesV2;
      window.upsertNoteV2 = upsertNoteV2;

      // Sync progress UI immediately if a study was already opened during boot
      if (state.currentStudy) syncStudyCompleteBox(state.currentStudy);
      if (typeof updateProgressBadges === 'function') updateProgressBadges();

      // v0.2.4: First-run tour is non-blocking; available on demand via More -> App Guide.
    })();
