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
      const isStandalonePwa = Boolean((window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches)) || window.navigator.standalone === true || (typeof document !== 'undefined' && typeof document.referrer === 'string' && document.referrer.startsWith('android-app://')) || Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()));
      const heroBanner = document.getElementById('install-hero-banner');
      const heroCta = document.getElementById('btn-install-hero-cta');

      // v0.3.26 Editorial Liquid Glass Universal Install Guide Engine (Android / iPhone / iPad / Mac & PC)
      const _igUa = navigator.userAgent || '';
      const isIpadDev = /iPad/i.test(_igUa) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isIphoneDev = !isIpadDev && /iPhone|iPod/i.test(_igUa);
      const isMacDev = !isIpadDev && !isIphoneDev && /Macintosh|Mac OS X/i.test(_igUa);
      const isSamsungBrowser = /SamsungBrowser/i.test(_igUa);
      const isFirefoxBrowser = /FxiOS|Firefox/i.test(_igUa);
      const isChromeOrEdge = /CriOS|Chrome|Chromium|Edg|EdgiOS|EdgA/i.test(_igUa);
      const isInAppAny = isKakaoInApp || /Instagram|FBAN|FBAV|Line\/|NAVER\(|DaumApps|Twitter/i.test(_igUa);

      function detectDefaultIgTab() {
        if (isIpadDev || isIphoneDev) return 'apple';
        if (isMacDev && !isChromeOrEdge && !isFirefoxBrowser) return 'apple';
        return 'android';
      }

      let igActiveTab = detectDefaultIgTab();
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


      let igShowManualDirect = false;
      let igSubBrowser = {
        android: isInAppAny ? 'inapp' : (isSamsungBrowser ? 'samsung' : (isFirefoxBrowser ? 'other' : 'chrome')),
        apple: isInAppAny ? 'inapp' : (isMacDev ? 'mac-safari' : (isChromeOrEdge ? 'chrome' : 'safari'))
      };

      const SHARE_ICON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;flex-shrink:0;" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M8 10H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3"/></svg>';
      const INSTALL_ICON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;flex-shrink:0;" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';

      function getDetectedDeviceLabel(isKo) {
        if (isAndroidDev) {
          if (isKakaoInApp) return isKo ? '감지됨 · Android 카카오톡' : 'Detected · Android KakaoTalk';
          if (isSamsungBrowser) return isKo ? '감지됨 · Android 삼성 인터넷' : 'Detected · Android Samsung Internet';
          return isKo ? '감지됨 · Android Chrome' : 'Detected · Android Chrome';
        }
        if (isIpadDev || isIphoneDev) {
          if (isKakaoInApp) return isKo ? '감지됨 · Apple 카카오톡' : 'Detected · Apple KakaoTalk';
          return isChromeOrEdge
            ? (isKo ? '감지됨 · Apple Chrome / Edge' : 'Detected · Apple Chrome / Edge')
            : (isKo ? '감지됨 · Apple Safari' : 'Detected · Apple Safari');
        }
        if (isMacDev) {
          return isChromeOrEdge
            ? (isKo ? '감지됨 · Mac Chrome / Edge' : 'Detected · Mac Chrome / Edge')
            : (isKo ? '감지됨 · Mac Safari' : 'Detected · Mac Safari');
        }
        return isKo ? '감지됨 · 컴퓨터 브라우저' : 'Detected · Desktop Browser';
      }

      function getUniversalInstallGuide(tab, sub, isKo) {
        if (tab === 'android') {
          const subTabs = [
            { id: 'chrome', label: 'Chrome / Edge' },
            { id: 'samsung', label: isKo ? '삼성 인터넷' : 'Samsung Internet' },
            { id: 'other', label: isKo ? 'Firefox / 기타' : 'Firefox / Other' },
            { id: 'inapp', label: isKo ? '카카오톡 / 인앱' : 'KakaoTalk / In-App' }
          ];
          if (sub === 'inapp') {
            return {
              subTabs,
              spotlight: {
                icon: '🌐',
                title: isKo ? '카카오톡 · 앱 내 브라우저에서는 설치가 막혀 있어요' : 'In-app browsers block app installation',
                sub: isKo ? '먼저 Chrome이나 삼성 인터넷으로 열면 1초 만에 앱으로 설치할 수 있어요.' : 'Open this link in Chrome or Samsung Internet first, then install in 1 tap.',
                diagramLeft: isKo ? '카카오톡 / 인앱' : 'In-App Browser',
                diagramUrl: 'biblestudyfor.me',
                diagramRight: isKo ? '⋮ 외부 브라우저' : '⋮ Open in Chrome'
              },
              steps: isKo ? [
                { title: '아래 "Chrome으로 바로 열기" 버튼을 누르세요', detail: '버튼이 작동하지 않으면 화면 오른쪽 아래 ⋮ (더보기) → "다른 브라우저로 열기"를 누르세요.' },
                { title: 'Chrome이 열리면 "지금 앱 설치하기"를 누르세요', detail: '팝업에서 "설치"만 누르면 바탕화면에 앱 아이콘이 생성돼요.' }
              ] : [
                { title: 'Tap "Open in Chrome" below', detail: 'If it does not switch automatically, tap the ⋮ menu → "Open in External Browser".' },
                { title: 'Tap "Install App" once Chrome opens', detail: 'Confirm "Install" on the popup and the app icon will appear on your Home Screen.' }
              ]
            };
          }
          if (sub === 'samsung') {
            return {
              subTabs,
              spotlight: {
                icon: INSTALL_ICON_SVG,
                title: isKo ? '삼성 인터넷 · 주소창 ↓ 또는 하단 ≡ 메뉴' : 'Samsung Internet · Address bar ↓ or Bottom ≡ Menu',
                sub: isKo ? '주소창에 ↓(설치) 아이콘이 보이면 바로 누르세요!' : 'If you see the ↓ icon in the address bar, tap it directly!',
                diagramLeft: '‹  ›',
                diagramUrl: 'biblestudyfor.me',
                diagramRight: isKo ? '↓ 설치 / ≡ 메뉴' : '↓ Install / ≡'
              },
              steps: isKo ? [
                { title: '주소창의 ↓ 아이콘 또는 하단 메뉴(≡)를 누르세요', detail: '하단 메뉴(≡)를 열었다면 "현재 페이지 추가 (Add page to)"를 선택하세요.' },
                { title: '"웹 앱으로 설치" 또는 "홈 화면"을 누르세요', detail: '확인 팝업에서 "설치" 또는 "추가"를 누르면 완료돼요!' }
              ] : [
                { title: 'Tap the ↓ icon in the address bar, or Bottom Menu (≡)', detail: 'From Menu (≡), choose "Add page to".' },
                { title: 'Tap "Install as web app" or "Home screen"', detail: 'Confirm "Install" or "Add" and you are all set!' }
              ]
            };
          }
          if (sub === 'other') {
            return {
              subTabs,
              spotlight: null,
              steps: isKo ? [
                { title: '브라우저 메뉴(⋮)를 여세요', detail: '화면 오른쪽 위 또는 오른쪽 아래의 점 세 개(⋮) 버튼을 누르세요.' },
                { title: '"앱 설치" 또는 "홈 화면에 추가"를 선택하세요', detail: '설치 옵션이 보이지 않으면 Chrome으로 열면 1초 설치가 지원돼요.' }
              ] : [
                { title: 'Open the browser menu (⋮)', detail: 'Tap the three-dot menu (⋮) in the top-right or bottom-right corner.' },
                { title: 'Choose "Install" or "Add to Home screen"', detail: 'If your browser does not show Install, open biblestudyfor.me in Chrome for 1-tap install.' }
              ]
            };
          }
          return {
            subTabs,
            spotlight: {
              icon: INSTALL_ICON_SVG,
              title: isKo ? 'Android · Desktop Chrome / Edge' : 'Android · Desktop Chrome / Edge',
              sub: isKo ? '휴대폰은 오른쪽 위 메뉴(⋮), 컴퓨터는 주소창 오른쪽 설치 아이콘(⊕)을 누르세요.' : 'On Android tap menu (⋮); on Desktop click the install icon (⊕) in the address bar.',
              diagramLeft: '🔒',
              diagramUrl: 'biblestudyfor.me',
              diagramRight: isKo ? '⊕ / ⋮ 설치' : '⊕ / ⋮ Install'
            },
            steps: isKo ? [
              { title: '오른쪽 위 메뉴(⋮) 또는 주소창 설치 아이콘(⊕)을 누르세요', detail: '휴대폰 Chrome에서는 메뉴(⋮) → "앱 설치" 또는 "홈 화면에 추가", 컴퓨터에서는 주소창 오른쪽 ⊕ 아이콘을 클릭하세요.' },
              { title: '팝업에서 "설치 (Install)"를 누르세요', detail: '잠시 기다리면 바탕화면/홈 화면에 Bible Study For Me 앱 아이콘이 생성돼요!' }
            ] : [
              { title: 'Tap Menu (⋮) on Android, or click Install (⊕) on Desktop', detail: 'In mobile Chrome choose "Install app" / "Add to Home screen"; on Desktop click the ⊕ icon in the URL bar.' },
              { title: 'Confirm "Install" on the popup', detail: 'The Bible Study For Me app icon will appear on your Home Screen or desktop!' }
            ]
          };
        }

        if (tab === 'apple') {
          const subTabs = [
            { id: 'safari', label: 'Apple Safari' },
            { id: 'chrome', label: 'Chrome / Edge' },
            { id: 'mac-safari', label: 'Mac Safari' },
            { id: 'inapp', label: isKo ? '카카오톡 / 인앱' : 'KakaoTalk / In-App' }
          ];
          if (sub === 'mac-safari') {
            return {
              subTabs,
              spotlight: {
                icon: SHARE_ICON_SVG,
                title: isKo ? 'Mac Safari · 상단 "파일" 메뉴 또는 오른쪽 위 공유(↑)' : 'Mac Safari · Top "File" Menu or Top-Right Share (↑)',
                sub: isKo ? 'Dock에 추가하면 브라우저 탭 없이 깔끔한 독립 앱 창으로 실행돼요.' : 'Adding to your Dock launches Bible Study For Me in its own clean app window.',
                diagramLeft: isKo ? '파일(File)' : 'File',
                diagramUrl: '🔒 biblestudyfor.me',
                diagramRight: SHARE_ICON_SVG + (isKo ? ' Dock에 추가' : ' Add to Dock')
              },
              steps: isKo ? [
                { title: 'Safari 상단 메뉴바에서 "파일(File)" → "Dock에 추가..."를 클릭하세요', detail: '또는 주소창 오른쪽 위 공유 버튼(↑) → "Dock에 추가"를 눌러도 돼요.' },
                { title: '"추가 (Add)" 버튼을 클릭하세요', detail: 'Mac 하단 Dock에 Bible Study For Me 전용 앱 아이콘이 등록돼요!' }
              ] : [
                { title: 'Click "File" → "Add to Dock..." in the Safari menu bar', detail: 'Or click the Share icon (↑) at the top-right of Safari → "Add to Dock".' },
                { title: 'Click "Add" to confirm', detail: 'Bible Study For Me now sits in your Mac Dock as a standalone app!' }
              ]
            };
          }
          if (sub === 'inapp') {
            return {
              subTabs,
              spotlight: {
                icon: '🧭',
                title: isKo ? '카카오톡 · 앱 내 브라우저에서는 Apple 앱 설치가 안 돼요' : 'In-app browsers block Home Screen installation on Apple devices',
                sub: isKo ? '메뉴(⋮ / ⋯)에서 "Safari로 열기"를 누르거나, 아래 버튼으로 주소를 복사해 Safari에 붙여넣어 주세요.' : 'Tap menu (⋮ / ⋯) → "Open in Safari", or copy the link below and paste it into Safari.',
                diagramLeft: isKo ? '카카오톡 / 인앱' : 'In-App Browser',
                diagramUrl: 'biblestudyfor.me',
                diagramRight: isKo ? '⋮ Safari로 열기' : '⋮ Open in Safari'
              },
              steps: isKo ? [
                { title: '오른쪽 아래 메뉴(⋮ / ⋯)에서 "Safari로 열기"를 누르세요', detail: '버튼이 보이지 않으면 아래 "앱 주소 복사하기"를 눌러 Safari 주소창에 붙여넣어 주세요.' },
                { title: 'Safari에서 공유 버튼(↑) → "＋ 홈 화면에 추가"를 누르세요', detail: '오른쪽 위 "추가"를 누르면 홈 화면에 앱 아이콘이 생겨요!' }
              ] : [
                { title: 'Tap ⋮ / ⋯ → "Open in Safari"', detail: 'Or tap "Copy App Link" below and paste it directly into Safari.' },
                { title: 'In Safari, tap Share (↑) → "＋ Add to Home Screen"', detail: 'Tap "Add" at the top-right and the app icon is ready!' }
              ]
            };
          }
          if (sub === 'chrome') {
            return {
              subTabs,
              spotlight: {
                icon: SHARE_ICON_SVG,
                title: isKo ? 'Apple Chrome / Edge · 주소창 오른쪽 위 공유(↑)' : 'Apple Chrome / Edge · Share icon (↑) at Top-Right of URL Bar',
                sub: isKo ? '주소창 오른쪽의 네모+위화살표(↑) 버튼을 누르면 바로 홈 화면에 앱을 추가할 수 있어요.' : 'Tap the square + up-arrow Share icon (↑) on the right side of the address bar to install.',
                diagramLeft: '🔒',
                diagramUrl: 'biblestudyfor.me',
                diagramRight: SHARE_ICON_SVG + (isKo ? ' 공유' : ' Share')
              },
              steps: isKo ? [
                { title: '주소창 오른쪽 위의 공유 버튼(↑)을 누르세요', detail: '네모 위로 화살표가 올라간 아이콘입니다.' },
                { title: '아래로 살짝 내려 "＋ 홈 화면에 추가"를 누르세요', detail: '메뉴에 안 보이면 "더 보기(⋯)"를 누르거나 Safari에서 열어 주세요.' },
                { title: '오른쪽 위 "추가 (Add)"를 누르세요', detail: '이제 홈 화면 아이콘으로 주소창 없이 전체 화면 앱처럼 실행돼요!' }
              ] : [
                { title: 'Tap the Share icon (↑) in the top-right address bar', detail: 'Look for the square with an upward arrow on the right side of the URL bar.' },
                { title: 'Scroll down slightly and tap "＋ Add to Home Screen"', detail: 'If hidden, tap "More (⋯)" or open biblestudyfor.me in Safari.' },
                { title: 'Tap "Add" at the top-right', detail: 'Launch from your Home Screen icon for the full-screen app!' }
              ]
            };
          }
          return {
            subTabs,
            spotlight: {
              icon: SHARE_ICON_SVG,
              title: isKo ? 'Apple Safari · 공유 버튼(↑)을 찾으세요' : 'Apple Safari · Find the Share Button (↑)',
              sub: isKo
                ? '기기마다 위치가 조금 다릅니다: 화면 맨 아래 가운데, 또는 오른쪽 위 주소창 옆의 네모+위화살표(↑) 버튼이에요!'
                : 'Its position varies by Apple device & layout: look for the square + up-arrow icon (↑) either at the bottom center or next to the top-right URL bar.',
              diagramLeft: '‹  ›',
              diagramUrl: '🔒 biblestudyfor.me',
              diagramRight: SHARE_ICON_SVG + (isKo ? ' 공유' : ' Share')
            },
            steps: isKo ? [
              { title: 'Safari의 공유 버튼(↑)을 누르세요', detail: '네모 위로 화살표가 올라간 아이콘입니다. (기기 설정에 따라 하단 가운데 또는 오른쪽 위 주소창 옆에 있어요!)' },
              { title: '"＋ 홈 화면에 추가 (Add to Home Screen)"를 누르세요', detail: '처음에 안 보이면 "더 보기(⌄ / ⋯)"를 누르거나 메뉴를 아래로 살짝 스크롤하세요.' },
              { title: '오른쪽 위 "추가 (Add)"를 누르세요', detail: '홈 화면에 Bible Study For Me 아이콘이 생기며 주소창 없는 전체 화면 앱으로 열려요!' }
            ] : [
              { title: 'Tap the Share button (↑) in Safari', detail: 'Look for the square with an upward arrow (at the bottom center on mobile Safari, or top-right next to the address bar on larger screens / top-bar mode).' },
              { title: 'Tap "＋ Add to Home Screen"', detail: 'If you do not see it immediately, tap "View More (⌄ / ⋯)" or scroll down slightly.' },
              { title: 'Tap "Add" in the top-right corner', detail: 'Bible Study For Me is now on your Home Screen as a full-screen app!' }
            ]
          };
        }

        return getUniversalInstallGuide('android', 'chrome', isKo);
      }

      function renderInstallGuideModal() {
        const isKo = state.lang === 'km';
        if (!['android', 'apple'].includes(igActiveTab)) {
          igActiveTab = detectDefaultIgTab();
        }
        const titleEl = document.getElementById('lbl-ios-install-title');
        if (titleEl) titleEl.textContent = isKo ? '홈 화면에 앱 설치하기' : 'Install Bible Study For Me';
        const pillEl = document.getElementById('ig-detected-pill');
        if (pillEl) pillEl.textContent = getDetectedDeviceLabel(isKo);

        const tabLabels = {
          android: 'Android / Desktop',
          apple: 'Apple'
        };
        document.querySelectorAll('[data-ig-tab]').forEach(b => {
          const k = b.dataset.igTab;
          if (tabLabels[k]) b.textContent = tabLabels[k];
          const active = k === igActiveTab;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        const directCardEl = document.getElementById('ig-direct-install-card');
        const subTabsEl = document.getElementById('ig-v2-subtabs');
        const spotEl = document.getElementById('ig-v2-spotlight');
        const listEl = document.getElementById('ig-steps-list');
        const waitEl = document.getElementById('ig-v2-wait-note');
        const actEl = document.getElementById('ig-action-row');
        const compBtn = document.getElementById('btn-installed-complete');
        const doneBtn = document.getElementById('btn-done-ios-install');

        if (compBtn) compBtn.textContent = isKo ? '✓ 설치 완료했어요!' : "✓ I've Installed It!";
        if (doneBtn) doneBtn.textContent = isKo ? '이번만 브라우저에서 계속 보기' : 'Continue in browser for now';

        const hasNative = Boolean(window.__bsfaDeferredPrompt && typeof window.__bsfaDeferredPrompt.prompt === 'function');
        const supportsDirectOnTab = (igActiveTab === 'android');
        const showDirectHero = supportsDirectOnTab && hasNative && !igShowManualDirect;

        if (directCardEl) {
          if (showDirectHero) {
            directCardEl.classList.remove('hidden');
            directCardEl.innerHTML = `
              <div class="ig-v2-hero-card">
                <button type="button" id="btn-ig-native-install" class="ig-v2-hero-btn">
                  📲 ${isKo ? '지금 바로 1초 만에 앱 설치하기' : 'Tap Here to Install App (1-Tap)'}
                </button>
                <p class="ig-v2-hero-sub">
                  ${isKo ? '버튼을 누르고 팝업에서 <strong>"설치"</strong>만 누르면 주소창 없는 앱이 바로 설치돼요.' : 'Tap the button, then confirm <strong>"Install"</strong> for the full-screen app experience.'}
                </p>
                <button type="button" id="btn-ig-show-manual" class="ig-v2-hero-link">
                  ${isKo ? '직접 메뉴에서 설치하는 방법 보기' : 'Show manual browser steps instead'}
                </button>
              </div>
            `;
            document.getElementById('btn-ig-native-install')?.addEventListener('click', async () => {
              const p = window.__bsfaDeferredPrompt;
              if (!p) return;
              try {
                p.prompt();
                const choice = await p.userChoice;
                window.__bsfaDeferredPrompt = null;
                if (choice && choice.outcome === 'accepted') {
                  if (typeof window.__bsfaRefreshInstallUi === 'function') window.__bsfaRefreshInstallUi({ installedNow: true });
                  showPostInstallHandoff(false);
                } else {
                  renderInstallGuideModal();
                }
              } catch (_) {}
            });
            document.getElementById('btn-ig-show-manual')?.addEventListener('click', () => {
              igShowManualDirect = true;
              renderInstallGuideModal();
            });
          } else {
            directCardEl.classList.add('hidden');
            directCardEl.innerHTML = '';
          }
        }

        const curSub = igSubBrowser[igActiveTab] || 'safari';
        const data = getUniversalInstallGuide(igActiveTab, curSub, isKo);

        if (subTabsEl) {
          if (showDirectHero || !data.subTabs || data.subTabs.length <= 1) {
            subTabsEl.classList.add('hidden');
            subTabsEl.innerHTML = '';
          } else {
            subTabsEl.classList.remove('hidden');
            subTabsEl.innerHTML = data.subTabs.map(st =>
              `<button type="button" class="ig-v2-subtab ${st.id === curSub ? 'active' : ''}" data-ig-sub="${st.id}">${escapeHtml(st.label)}</button>`
            ).join('');
            subTabsEl.querySelectorAll('[data-ig-sub]').forEach(btn => {
              btn.addEventListener('click', () => {
                igSubBrowser[igActiveTab] = btn.dataset.igSub;
                renderInstallGuideModal();
              });
            });
          }
        }

        if (spotEl) {
          if (showDirectHero || !data.spotlight) {
            spotEl.classList.add('hidden');
            spotEl.innerHTML = '';
          } else {
            spotEl.classList.remove('hidden');
            spotEl.innerHTML = `
              <div class="ig-v2-spot-head">
                <div class="ig-v2-spot-icon">${data.spotlight.icon}</div>
                <div>
                  <h4 class="ig-v2-spot-title">${escapeHtml(data.spotlight.title)}</h4>
                  <p class="ig-v2-spot-sub">${escapeHtml(data.spotlight.sub)}</p>
                </div>
              </div>
              <div class="ig-v2-bar-diagram" aria-hidden="true">
                <span>${escapeHtml(data.spotlight.diagramLeft)}</span>
                <span class="ig-v2-bar-url">${escapeHtml(data.spotlight.diagramUrl)}</span>
                <span class="ig-v2-bar-highlight">${data.spotlight.diagramRight}</span>
              </div>
            `;
          }
        }

        if (listEl) {
          if (showDirectHero) {
            listEl.classList.add('hidden');
            listEl.innerHTML = '';
          } else {
            listEl.classList.remove('hidden');
            listEl.innerHTML = data.steps.map((st, idx) => `
              <div class="ig-v2-step-card">
                <span class="ig-v2-step-num">${idx + 1}</span>
                <div class="ig-v2-step-content">
                  <h4 class="ig-v2-step-title">${escapeHtml(st.title)}</h4>
                  <p class="ig-v2-step-detail">${escapeHtml(st.detail)}</p>
                </div>
              </div>
            `).join('');
          }
        }

        if (waitEl) {
          waitEl.textContent = isKo
            ? '⏳ 설치 후 홈 화면에 앱 아이콘이 나타나기까지 최대 30초 정도 걸릴 수 있어요. 잠시만 기다려 주세요!'
            : '⏳ It may take up to 30 seconds for the app icon to show up on your Home Screen. Please wait!';
        }

        if (compBtn) compBtn.classList.toggle('hidden', showDirectHero);

        if (actEl) {
          const btns = [];
          if (supportsDirectOnTab && hasNative && igShowManualDirect) {
            btns.push(`<button type="button" class="ig-v2-action-btn primary" id="btn-ig-back-direct">📲 ${isKo ? '1초 바로 설치로 돌아가기' : 'Back to 1-Tap Install'}</button>`);
          }
          if (isKakaoInApp && curSub === 'inapp') {
            btns.push(`<button type="button" class="ig-v2-action-btn primary" id="btn-ig-kakao-escape">🌐 ${isKo ? 'Chrome / Safari로 바로 열기' : 'Open in Chrome / Safari'}</button>`);
          }
          btns.push(`<button type="button" class="ig-v2-action-btn" id="btn-ig-copy-url">🔗 ${isKo ? '앱 주소 복사하기' : 'Copy App Link'}</button>`);
          actEl.innerHTML = btns.join('');
          document.getElementById('btn-ig-back-direct')?.addEventListener('click', () => {
            igShowManualDirect = false;
            renderInstallGuideModal();
          });
          document.getElementById('btn-ig-kakao-escape')?.addEventListener('click', openInExternalBrowserFromKakao);
          document.getElementById('btn-ig-copy-url')?.addEventListener('click', copyAppLinkForInstall);
        }
      }

      window.__bsfaOnInstallPromptReady = () => {
        const modal = document.getElementById('ios-install-modal');
        if (modal && !modal.classList.contains('hidden') && igActiveTab === 'android') {
          igShowManualDirect = false;
          renderInstallGuideModal();
        }
      };

      function stopIgLoop() {
        if (igTimer) { clearInterval(igTimer); igTimer = null; }
      }
      function restartIgLoop() {
        stopIgLoop();
      }

      function openSmartInstallGuide(preferredTab) {
        if (preferredTab === 'ios' || preferredTab === 'iphone' || preferredTab === 'ipad' || preferredTab === 'apple') igActiveTab = 'apple';
        else if (preferredTab === 'android' || preferredTab === 'desktop') igActiveTab = 'android';
        else igActiveTab = detectDefaultIgTab();
        igShowManualDirect = false;
        const modal = document.getElementById('ios-install-modal');
        const wasHidden = modal && modal.classList.contains('hidden');
        _igOpenedViaHelper = true;
        if (modal) modal.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('ios-install');
        renderInstallGuideModal();
      }
      function closeSmartInstallGuide(fromPopstate) {
        stopIgLoop();
        const modal = document.getElementById('ios-install-modal');
        const wasOpen = modal && !modal.classList.contains('hidden');
        modal?.classList.add('hidden');
        if (wasOpen && typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('ios-install', fromPopstate);
      }
      window.closeSmartInstallGuide = closeSmartInstallGuide;

      document.querySelectorAll('[data-ig-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          igActiveTab = btn.dataset.igTab;
          igShowManualDirect = false;
          renderInstallGuideModal();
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

      // Hook direct DOM unhide of #ios-install-modal without clobbering preferredTab from openSmartInstallGuide
      const _igModalEl = document.getElementById('ios-install-modal');
      let _igOpenedViaHelper = false;
      if (_igModalEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => {
          if (!_igModalEl.classList.contains('hidden')) {
            if (_igOpenedViaHelper) {
              _igOpenedViaHelper = false;
              return;
            }
            if (!['android', 'apple'].includes(igActiveTab)) {
              igActiveTab = detectDefaultIgTab();
            }
            renderInstallGuideModal();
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
        showPostInstallHandoff(false);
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
          version: '1.0.0',
          titleKo: "v1.1 — Cloudflare 피드백(스크린샷 3장) 및 공과 힌트 정리",
          titleEn: "v1.1 — Cloudflare Feedback with Screenshots & Study Hint Cleanup",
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
        const cleanVer = String(rel.version || '1.0.0').replace(/^v/i, '');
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

        const isStandalone = Boolean((window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches)) || window.navigator.standalone === true || (typeof document !== 'undefined' && typeof document.referrer === 'string' && document.referrer.startsWith('android-app://')) || Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()));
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
      const GOOGLE_CLIENT_ID = '749394269948-35cs057rm9eaptn8prtqe6lcqj4h5vh6.apps.googleusercontent.com';
      const GOOGLE_IOS_CLIENT_ID = '749394269948-kek4vtf8vuu07p3bubukvt20304pqp66.apps.googleusercontent.com';
      const GOOGLE_USER_KEY = 'bsfa_google_user';
      let pendingGoogleAction = 'signin';
      let googleBtnMountTimer = null;

      function isNativeCapacitorWebView() {
        return !!(
          (window.bsfaPlatform && window.bsfaPlatform.isNative) ||
          (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
        );
      }

      function isIosCapacitorWebView() {
        if (!isNativeCapacitorWebView()) return false;
        const p = (window.bsfaPlatform && window.bsfaPlatform.platform)
          || (window.Capacitor && typeof window.Capacitor.getPlatform === 'function' && window.Capacitor.getPlatform())
          || '';
        return String(p).toLowerCase() === 'ios';
      }

      let cachedSocialLoginPlugin = null;
      function getSocialLoginPlugin() {
        if (cachedSocialLoginPlugin) return cachedSocialLoginPlugin;
        const cap = window.Capacitor;
        if (!cap) return null;
        if (cap.Plugins && cap.Plugins.SocialLogin) {
          cachedSocialLoginPlugin = cap.Plugins.SocialLogin;
          return cachedSocialLoginPlugin;
        }
        if (typeof cap.registerPlugin === 'function') {
          try {
            const p = cap.registerPlugin('SocialLogin');
            if (p) {
              cachedSocialLoginPlugin = p;
              return cachedSocialLoginPlugin;
            }
          } catch (_) {}
        }
        return null;
      }

      function getGoogleIosClientId() {
        const fromGlobal = String(window.BSFA_GOOGLE_IOS_CLIENT_ID || '').trim();
        if (fromGlobal) return fromGlobal;
        const meta = document.querySelector('meta[name="bsfa-google-ios-client-id"]');
        const fromMeta = String((meta && meta.getAttribute('content')) || '').trim();
        return fromMeta || GOOGLE_IOS_CLIENT_ID;
      }

      let nativeSocialLoginInited = false;
      async function ensureNativeSocialLoginInitialized(plugin) {
        if (nativeSocialLoginInited || !plugin || typeof plugin.initialize !== 'function') return;
        const isIos = isIosCapacitorWebView();
        const googleCfg = { webClientId: GOOGLE_CLIENT_ID, mode: 'online' };
        if (isIos) {
          const iosClientId = getGoogleIosClientId();
          if (iosClientId) {
            googleCfg.iOSClientId = iosClientId;
            googleCfg.iOSServerClientId = GOOGLE_CLIENT_ID;
          }
        }
        const initOpts = { google: googleCfg };
        if (isIos) initOpts.apple = {};
        await plugin.initialize(initOpts);
        nativeSocialLoginInited = true;
      }

      async function triggerNativeGoogleSignIn(actionMode = 'signin') {
        const isKo = state.lang === 'km';
        const plugin = getSocialLoginPlugin();
        if (!plugin || typeof plugin.login !== 'function') {
          showToast(isKo
            ? '네이티브 로그인 플러그인이 아직 설치되지 않았습니다. 앱을 최신 버전으로 업데이트해 주세요.'
            : 'Native sign-in plugin is not available in this build yet.');
          return;
        }
        try {
          await ensureNativeSocialLoginInitialized(plugin);
          pendingGoogleAction = actionMode;
          const res = await plugin.login({
            provider: 'google',
            options: {}
          });
          const idToken = res?.result?.idToken || res?.idToken || '';
          if (!idToken) {
            pendingGoogleAction = 'signin';
            showToast(isKo ? 'Google 로그인 토큰을 가져오지 못했습니다. 다시 시도해 주세요.' : 'Could not obtain Google sign-in token. Please try again.');
            return;
          }
          await handleGoogleCredentialResponse({ credential: idToken });
        } catch (err) {
          pendingGoogleAction = 'signin';
          const msg = String(err?.message || err || '');
          if (/cancel/i.test(msg)) return;
          console.warn('[BSFA:NativeGoogle]', err);
          const shortErr = msg.replace(/\s+/g, ' ').trim().slice(0, 72);
          showToast(isKo
            ? `Google 로그인 실패${shortErr ? ` (${shortErr})` : ''}`
            : `Google sign-in failed${shortErr ? ` (${shortErr})` : ''}`);
        }
      }

      async function triggerNativeAppleSignIn(actionMode = 'signin') {
        const isKo = state.lang === 'km';
        const plugin = getSocialLoginPlugin();
        if (!plugin || typeof plugin.login !== 'function') {
          showToast(isKo
            ? '네이티브 Apple 로그인 플러그인이 아직 설치되지 않았습니다.'
            : 'Native Apple Sign-In plugin is not available in this build yet.');
          return;
        }
        try {
          await ensureNativeSocialLoginInitialized(plugin);
          pendingGoogleAction = actionMode;
          const res = await plugin.login({
            provider: 'apple',
            options: { scopes: ['email', 'name'] }
          });
          const r = res?.result || res || {};
          const identityToken = [r.idToken, r.identityToken, r.accessToken && r.accessToken.token].find((t) => typeof t === 'string' && t.split('.').length === 3) || r.idToken || r.identityToken || (r.accessToken && r.accessToken.token) || '';
          if (!identityToken) {
            pendingGoogleAction = 'signin';
            showToast(isKo ? 'Apple 로그인 토큰을 가져오지 못했습니다. 다시 시도해 주세요.' : 'Could not obtain Apple sign-in token. Please try again.');
            return;
          }
          const profile = r.profile || {};
          const fullName = [profile.givenName || r.givenName || '', profile.familyName || r.familyName || ''].filter(Boolean).join(' ').trim();
          await handleAppleCredentialResponse({
            identityToken,
            name: fullName || profile.name || '',
            email: profile.email || r.email || ''
          });
        } catch (err) {
          pendingGoogleAction = 'signin';
          const msg = String(err?.message || err || '');
          if (/cancel|1001/i.test(msg)) return;
          console.warn('[BSFA:NativeApple]', err);
          const shortErr = msg.replace(/\s+/g, ' ').trim().slice(0, 72);
          showToast(isKo
            ? `Apple 로그인 실패${shortErr ? ` (${shortErr})` : ''}`
            : `Apple sign-in failed${shortErr ? ` (${shortErr})` : ''}`);
        }
      }

      async function handleAppleCredentialResponse(payload) {
        const isKo = state.lang === 'km';
        const identityToken = String(payload?.identityToken || '').trim();
        if (!identityToken) return;
        const action = pendingGoogleAction;
        pendingGoogleAction = 'signin';

        if (action === 'unlink_delete') {
          showToast(isKo ? '☁️ Apple 연결 및 클라우드 데이터 삭제 중...' : '☁️ Removing Apple link & cloud data...');
          try {
            const res = await fetch(`${BSFA_VAULT_API}/v1/auth/apple/unlink`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ identityToken, deleteCloudData: true })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
              showToast(isKo ? '삭제 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.' : 'Could not delete cloud data. Please try again.');
              return;
            }
            clearGoogleUser();
            localStorage.removeItem(SYNC_CODE_KEY);
            localStorage.removeItem(SYNC_LAST_AT_KEY);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            showToast(isKo ? '✓ Apple 연결과 클라우드 데이터가 삭제되었습니다. (기기 노트는 유지됩니다)' : '✓ Apple link and cloud data deleted. Local notes are kept.');
          } catch (err) {
            console.warn('[BSFA:AppleUnlink]', err);
            showToast(isKo ? '네트워크 오류가 발생했습니다. 다시 시도해 주세요.' : 'Network error. Please try again.');
          }
          return;
        }

        showToast(isKo ? '☁️ Apple 계정 연결 및 동기화 중...' : '☁️ Connecting Apple account...');
        try {
          const existingSyncCode = normalizeSyncCode(localStorage.getItem(SYNC_CODE_KEY) || '');
          const res = await fetch(`${BSFA_VAULT_API}/v1/auth/apple`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              identityToken,
              name: payload?.name || '',
              email: payload?.email || '',
              existingSyncCode: existingSyncCode.length >= 5 ? existingSyncCode : undefined
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok || !data.syncCode) {
            const detail = data?.detail || data?.error || '';
            showToast(isKo
              ? `Apple 로그인 연결 실패${detail ? ` (${detail})` : ''}`
              : `Apple sign-in failed${detail ? ` (${detail})` : ''}`);
            return;
          }
          const linkedCode = normalizeSyncCode(data.syncCode);
          saveGoogleUser({ ...(data.user || {}), provider: 'apple' });
          await pullAndMergeCloudVault(linkedCode, false);
          _origLocalStorageSetItem(SYNC_CODE_KEY, linkedCode);
          await pushCloudVault(linkedCode, true);
          updateCloudSyncIndicators();
          closeCloudSyncPromptModal();
          renderCloudSyncModal();
          showToast(!data.isNewLink
            ? (isKo ? '✓ Apple 계정으로 로그인되어 노트를 동기화했습니다!' : '✓ Signed in with Apple and synced your notes!')
            : (isKo ? '✓ Apple 계정으로 클라우드 동기화를 시작했습니다!' : '✓ Signed in with Apple — cloud sync is active!'));
        } catch (err) {
          console.warn('[BSFA:AppleAuth]', err);
          showToast(isKo ? '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' : 'Network error during Apple sign-in. Please try again.');
        }
      }

      function getSavedGoogleUser() {
        try {
          const raw = localStorage.getItem(GOOGLE_USER_KEY);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          return (parsed && typeof parsed === 'object') ? parsed : null;
        } catch (_) {
          return null;
        }
      }

      function saveGoogleUser(userObj) {
        try {
          _origLocalStorageSetItem(GOOGLE_USER_KEY, JSON.stringify({
            provider: userObj?.provider === 'apple' ? 'apple' : 'google',
            name: String(userObj?.name || '').slice(0, 80),
            emailMasked: String(userObj?.emailMasked || '').slice(0, 120)
          }));
        } catch (_) {}
      }

      function clearGoogleUser() {
        try {
          localStorage.removeItem(GOOGLE_USER_KEY);
          window.google?.accounts?.id?.disableAutoSelect?.();
        } catch (_) {}
      }

      async function handleGoogleCredentialResponse(response) {
        const isKo = state.lang === 'km';
        const credential = String(response?.credential || '').trim();
        if (!credential) {
          showToast(isKo ? 'Google 인증 정보를 받지 못했습니다. 다시 시도해 주세요.' : 'Could not receive Google sign-in token. Please try again.');
          return;
        }

        const action = pendingGoogleAction;
        pendingGoogleAction = 'signin';

        if (action === 'unlink_delete') {
          showToast(isKo ? '☁️ Google 연결 및 클라우드 데이터 삭제 중...' : '☁️ Removing Google link & cloud data...');
          try {
            const res = await fetch(`${BSFA_VAULT_API}/v1/auth/google/unlink`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential, deleteCloudData: true })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
              showToast(isKo ? '삭제 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.' : 'Could not delete cloud data. Please try again.');
              return;
            }
            clearGoogleUser();
            localStorage.removeItem(SYNC_CODE_KEY);
            localStorage.removeItem(SYNC_LAST_AT_KEY);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            showToast(isKo ? '✓ Google 연결과 클라우드 데이터가 삭제되었습니다. (기기 노트는 유지됩니다)' : '✓ Google link and cloud data deleted. Local notes are kept.');
          } catch (err) {
            console.warn('[BSFA:GoogleUnlink]', err);
            showToast(isKo ? '네트워크 오류가 발생했습니다. 다시 시도해 주세요.' : 'Network error. Please try again.');
          }
          return;
        }

        showToast(isKo ? '☁️ Google 계정 연결 및 동기화 중...' : '☁️ Connecting Google account...');
        try {
          const existingSyncCode = normalizeSyncCode(localStorage.getItem(SYNC_CODE_KEY) || '');
          const res = await fetch(`${BSFA_VAULT_API}/v1/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              credential,
              existingSyncCode: existingSyncCode.length >= 5 ? existingSyncCode : undefined
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok || !data.syncCode) {
            showToast(isKo ? 'Google 로그인 연결에 실패했습니다. 다시 시도해 주세요.' : 'Google sign-in failed. Please try again.');
            return;
          }
          const linkedCode = normalizeSyncCode(data.syncCode);
          saveGoogleUser(data.user || {});
          await pullAndMergeCloudVault(linkedCode, false);
          _origLocalStorageSetItem(SYNC_CODE_KEY, linkedCode);
          await pushCloudVault(linkedCode, true);
          updateCloudSyncIndicators();
          closeCloudSyncPromptModal();
          renderCloudSyncModal();
          if (data.preservedExistingVault) {
            showToast(isKo ? '✓ 기존 동기화 코드가 Google 계정에 안전하게 연결되었습니다!' : '✓ Your existing Sync Code is now linked to your Google account!');
          } else if (!data.isNewLink) {
            showToast(isKo ? '✓ Google 계정으로 로그인되어 노트를 동기화했습니다!' : '✓ Signed in with Google and synced your notes!');
          } else {
            showToast(isKo ? '✓ Google 계정으로 클라우드 동기화를 시작했습니다!' : '✓ Signed in with Google — cloud sync is active!');
          }
        } catch (err) {
          console.warn('[BSFA:GoogleAuth]', err);
          showToast(isKo ? '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' : 'Network error during Google sign-in. Please try again.');
        }
      }

      function mountGoogleSignInButton(containerId, opts = {}) {
        if (googleBtnMountTimer) {
          clearTimeout(googleBtnMountTimer);
          googleBtnMountTimer = null;
        }
        if (isNativeCapacitorWebView()) return;
        let attempts = 0;
        const tryRender = () => {
          const el = document.getElementById(containerId);
          if (!el) return;
          if (window.google && window.google.accounts && window.google.accounts.id) {
            try {
              pendingGoogleAction = opts.action || 'signin';
              window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: handleGoogleCredentialResponse,
                ux_mode: 'popup',
                context: opts.context || 'signin',
                auto_select: false
              });
              el.innerHTML = '';
              const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
              const targetW = Math.min(320, Math.max(220, (el.parentElement?.clientWidth || 280) - 4));
              window.google.accounts.id.renderButton(el, {
                type: 'standard',
                theme: isDark ? 'filled_black' : 'outline',
                size: 'large',
                text: opts.text || 'continue_with',
                shape: 'pill',
                width: targetW,
                locale: state.lang === 'km' ? 'ko' : 'en'
              });
            } catch (err) {
              console.warn('[BSFA:GIS]', err);
            }
            return;
          }
          attempts += 1;
          if (attempts < 24) {
            googleBtnMountTimer = setTimeout(tryRender, 250);
          } else {
            const isKo = state.lang === 'km';
            el.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:6px 0;">${isKo ? 'Google 로그인을 불러오지 못했습니다. 아래 동기화 코드를 이용해 주세요.' : 'Google Sign-In could not load (offline or blocked). You can still use a Sync Code below.'}</div>`;
          }
        };
        tryRender();
      }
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
        // 1. Merge notes — supports canonical bsfa_notes_v2 ({ version: 2, notes: [...] }) AND legacy key-value map
        let localNotes = {};
        try { localNotes = JSON.parse(localStorage.getItem('bsfa_notes_v2') || '{}') || {}; } catch (_) {}
        const remoteNotes = (remote.notes && typeof remote.notes === 'object') ? remote.notes : {};
        if (Array.isArray(remoteNotes.notes) || Array.isArray(localNotes.notes)) {
          const localArr = Array.isArray(localNotes.notes) ? localNotes.notes : [];
          const remoteArr = Array.isArray(remoteNotes.notes) ? remoteNotes.notes : [];
          const byId = new Map();
          for (const item of localArr) {
            if (item && typeof item === 'object' && item.id) byId.set(String(item.id), item);
          }
          for (const rItem of remoteArr) {
            if (!rItem || typeof rItem !== 'object' || !rItem.id) continue;
            const id = String(rItem.id);
            const lItem = byId.get(id);
            const rTs = Number(rItem.updatedAt || 0);
            const lTs = lItem ? Number(lItem.updatedAt || 0) : -1;
            if (!lItem || rTs > lTs || (rTs === lTs && String(rItem.text || '').length > String(lItem.text || '').length)) {
              byId.set(id, rItem);
              changed = true;
            }
          }
          if (changed) {
            const mergedArr = Array.from(byId.values()).sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
            localNotes = { version: 2, notes: mergedArr };
          }
        } else {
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
          try { window.dispatchEvent(new CustomEvent('bsfa:noteschange', { detail: { fromCloud: true } })); } catch (_) {}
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
          const gUser = getSavedGoogleUser();
          if (isOff) jLbl.textContent = isKo ? '오프라인' : 'Offline';
          else if (linked && gUser) jLbl.textContent = isKo ? 'Google 동기화됨' : 'Google Synced';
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
      // Always listen to bsfa:noteschange (dispatched by notes.js on every save) so note edits auto-push to cloud
      window.addEventListener('bsfa:noteschange', (ev) => {
        if (ev && ev.detail && ev.detail.fromCloud) return;
        scheduleCloudVaultPush();
      });
      // Auto-pull latest cloud notes when returning to this browser tab (throttled to once per 15s)
      let _lastVisibilityPullAt = 0;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (!localStorage.getItem(SYNC_CODE_KEY)) return;
        const now = Date.now();
        if (now - _lastVisibilityPullAt < 15000) return;
        _lastVisibilityPullAt = now;
        pullAndMergeCloudVault(null, true);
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
        if (titleEl) titleEl.textContent = isKo ? '☁️ Google 클라우드 동기화' : '☁️ Google Cloud Sync';
        const body = document.getElementById('cloud-sync-body');
        if (!body) return;
        const code = localStorage.getItem(SYNC_CODE_KEY) || '';
        const lastAt = localStorage.getItem(SYNC_LAST_AT_KEY) || '';
        const googleUser = getSavedGoogleUser();
        const isNativeApp = isNativeCapacitorWebView();

        if (code && googleUser) {
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="padding:14px;border-radius:14px;border:1.5px solid rgba(52,168,83,0.35);background:rgba(52,168,83,0.08);display:flex;flex-direction:column;gap:5px;text-align:center;">
                <div style="font-size:0.94rem;font-weight:800;color:var(--text);">
                  ✓ ${isKo ? 'Google 계정으로 동기화 중' : 'Connected with Google'}
                </div>
                <div style="font-size:0.84rem;font-weight:600;color:var(--text);">
                  ${escapeHtml(googleUser.name || 'Google')}${googleUser.emailMasked ? ` (${escapeHtml(googleUser.emailMasked)})` : ''}
                </div>
                <div style="font-size:0.79rem;font-weight:700;color:var(--v1-accent);margin-top:2px;">
                  ${escapeHtml(formatSyncTimeAgo(lastAt, isKo))}
                </div>
              </div>
              <div style="text-align:center;font-size:0.83rem;color:var(--text-muted);line-height:1.5;">
                ${isKo
                  ? '모든 묵상 노트, 즐겨찾기, Q.T. 진도가 Google 계정과 자동으로 동기화됩니다.<br/>다른 기기에서도 같은 Google 계정으로 로그인하면 바로 이어서 볼 수 있어요.'
                  : 'Your notes, favorites, and Q.T. progress sync automatically.<br/>Sign in with the same Google account on any device to pick up right where you left off.'}
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" id="btn-cloud-sync-now" class="v31-submit-btn" style="padding:10px;font-size:13.5px;background:var(--v1-accent);color:var(--v1-accent-contrast);">🔄 ${isKo ? '지금 동기화' : 'Sync Now'}</button>
                <button type="button" id="btn-cloud-disconnect" style="padding:10px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);font-size:13.5px;font-weight:700;cursor:pointer;">${isKo ? '로그아웃' : 'Sign Out'}</button>
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);background:var(--surface-alt);border-radius:10px;padding:9px 11px;line-height:1.45;">
                🔒 ${isKo ? '노트는 기기에서 종단간 암호화되어 저장되므로 서버에서도 개인 기도제목이나 묵상 내용을 볼 수 없습니다.' : 'Encrypted on your device before upload—even the server cannot read your private notes.'}
              </div>
              <div style="text-align:center;">
                <button type="button" id="btn-cloud-google-delete" style="background:none;border:none;color:#b42318;font-size:0.78rem;text-decoration:underline;cursor:pointer;">
                  🗑️ ${isKo ? 'Google 연결 해제 및 클라우드 데이터 삭제' : 'Unlink Google & Delete Cloud Data'}
                </button>
                <div id="bsfa-google-reauth-wrap" class="hidden" style="margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(180,35,24,0.35);background:rgba(180,35,24,0.06);display:flex;flex-direction:column;gap:8px;align-items:center;">
                  <div style="font-size:0.77rem;color:var(--text);line-height:1.4;">
                    ${isKo ? '본인 확인을 위해 Google로 한 번 더 인증해 주세요. 클라우드 보관함만 삭제되며 이 기기의 노트는 유지됩니다.' : 'Confirm with Google below to delete your cloud backup. Your local notes on this device will stay safe.'}
                  </div>
                  ${isNativeApp
                    ? `<button type="button" id="btn-native-google-reauth" class="v31-submit-btn" style="padding:10px 16px;font-size:13px;background:#b42318;color:#fff;">Google 본인 확인 후 삭제</button>`
                    : `<div id="bsfa-google-reauth-slot" style="display:flex;justify-content:center;min-height:40px;width:100%;"></div>`}
                </div>
              </div>
              <div style="display:flex;justify-content:center;gap:14px;padding-top:6px;border-top:1px solid var(--border);">
                <button type="button" id="btn-cloud-export-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">💾 ${isKo ? '파일 백업 (.json)' : 'Export File'}</button>
                <button type="button" id="btn-cloud-import-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">📂 ${isKo ? '파일 복원' : 'Import File'}</button>
              </div>
            </div>
          `;
          document.getElementById('btn-cloud-sync-now')?.addEventListener('click', async () => {
            showToast(isKo ? '☁️ 동기화 중...' : '☁️ Syncing...');
            await pullAndMergeCloudVault(code, false);
            const r = await pushCloudVault(code, true);
            renderCloudSyncModal();
            showToast(r.ok ? (isKo ? '✓ 클라우드 동기화 완료!' : '✓ Cloud sync complete!') : (isKo ? '동기화에 실패했습니다. 잠시 후 다시 시도해 주세요.' : 'Sync failed. Please try again.'));
          });
          document.getElementById('btn-cloud-disconnect')?.addEventListener('click', async () => {
            clearGoogleUser();
            try {
              const plugin = getSocialLoginPlugin();
              const prov = (googleUser && googleUser.provider === 'apple') ? 'apple' : 'google';
              if (plugin && typeof plugin.logout === 'function') await plugin.logout({ provider: prov });
            } catch (_) {}
            localStorage.removeItem(SYNC_CODE_KEY);
            localStorage.removeItem(SYNC_LAST_AT_KEY);
            updateCloudSyncIndicators();
            renderCloudSyncModal();
            showToast(isKo ? 'Google 로그아웃되었습니다. (기기 노트는 유지됩니다)' : 'Signed out. Local notes are kept.');
          });
          document.getElementById('btn-cloud-google-delete')?.addEventListener('click', () => {
            const ok = window.confirm(isKo
              ? 'Google 계정 연결과 클라우드에 저장된 암호화 노트를 삭제할까요?\n(이 기기에 저장된 로컬 노트는 삭제되지 않습니다.)'
              : 'Remove your Google link and delete your encrypted cloud vault?\n(Your local notes on this device will not be deleted.)');
            if (!ok) return;
            const wrap = document.getElementById('bsfa-google-reauth-wrap');
            if (wrap) wrap.classList.remove('hidden');
            if (isNativeApp) {
              document.getElementById('btn-native-google-reauth')?.addEventListener('click', () => {
                if (googleUser && googleUser.provider === 'apple') {
                  triggerNativeAppleSignIn('unlink_delete');
                } else {
                  triggerNativeGoogleSignIn('unlink_delete');
                }
              }, { once: true });
            } else {
              mountGoogleSignInButton('bsfa-google-reauth-slot', { action: 'unlink_delete', context: 'use', text: 'continue_with' });
            }
          });
        } else {
          const isIosApp = isIosCapacitorWebView();
          const appleBtnHtml = isIosApp
            ? `<button type="button" id="btn-native-apple-signin" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:300px;padding:12px 18px;border-radius:999px;border:1px solid #000000;background:#000000;color:#ffffff;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,0.16);">
                <svg width="16" height="18" viewBox="0 0 170 170" fill="currentColor" aria-hidden="true"><path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.93-9.29-10.72-19.99-14.38-32.1-3.66-12.1-5.49-23.48-5.49-34.14 0-12.63 3.16-23.45 9.48-32.45 6.32-9 14.34-13.62 24.06-13.86 4.71 0 10.22 1.46 16.54 4.38 6.32 2.92 10.39 4.4 12.22 4.44 1.34 0 5.83-1.71 13.45-5.12 7.62-3.41 14.04-4.83 19.26-4.27 14.23 1.15 24.94 6.76 32.12 16.84-12.74 7.73-19.03 18.54-18.88 32.42.15 10.82 4.07 19.83 11.77 27.01 3.51 3.32 7.55 5.89 12.13 7.71-.97 2.86-2.01 5.63-3.13 8.29zM119.22 31.04c0 8.46-3.09 16.36-9.26 23.68-7.44 8.71-16.46 13.73-26.25 12.94-.13-1.02-.2-2.09-.2-3.22 0-8.12 3.53-16.81 10.58-24.79 3.38-3.88 7.68-7.11 12.89-9.69 5.21-2.57 10.14-3.99 14.79-4.26.15 1.79.22 3.57.22 5.34z"/></svg>
                <span>${isKo ? 'Apple로 계속하기' : 'Continue with Apple'}</span>
              </button>`
            : '';
          const signInActionHtml = isNativeApp
            ? `<div style="display:flex;flex-direction:column;gap:8px;width:100%;align-items:center;">
                ${appleBtnHtml}
                <button type="button" id="btn-native-google-signin" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:300px;padding:12px 18px;border-radius:999px;border:1px solid #dadce0;background:#ffffff;color:#1f1f1f;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
                  <span>${isKo ? 'Google로 계속하기' : 'Continue with Google'}</span>
                </button>
              </div>`
            : `<div id="bsfa-google-signin-slot" style="display:flex;justify-content:center;min-height:44px;width:100%;"></div>`;

          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div style="padding:18px 14px;border-radius:14px;border:1.5px solid rgba(66,133,244,0.3);background:rgba(66,133,244,0.06);display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center;">
                <div style="font-size:0.96rem;font-weight:800;color:var(--text);">
                  ☁️ ${isKo ? 'Google 계정으로 노트 동기화' : 'Sync Your Notes with Google'}
                </div>
                <p style="margin:0;font-size:0.83rem;color:var(--text-muted);line-height:1.52;">
                  ${isKo
                    ? 'Google 계정으로 로그인하면 휴대폰, 태블릿, PC 어디서나 내 묵상 노트와 즐겨찾기, Q.T. 진도가 자동으로 동기화됩니다.'
                    : 'Sign in with Google to automatically back up and sync your notes, favorites, and Q.T. progress across all your devices.'}
                </p>
                ${signInActionHtml}
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);background:var(--surface-alt);border-radius:10px;padding:9px 11px;line-height:1.45;">
                🔒 ${isKo ? '모든 노트는 기기에서 암호화되어 저장되므로 서버에서도 개인 기도제목이나 묵상 내용을 볼 수 없습니다.' : 'Encrypted on your device before upload—even the server cannot read your private notes.'}
              </div>
              <div style="display:flex;justify-content:center;gap:14px;padding-top:6px;border-top:1px solid var(--border);">
                <button type="button" id="btn-cloud-export-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">💾 ${isKo ? '파일 백업 (.json)' : 'Export File'}</button>
                <button type="button" id="btn-cloud-import-json" style="background:none;border:none;color:var(--text-muted);font-size:0.8rem;text-decoration:underline;cursor:pointer;">📂 ${isKo ? '파일 복원' : 'Import File'}</button>
              </div>
            </div>
          `;
          if (isNativeApp) {
            document.getElementById('btn-native-apple-signin')?.addEventListener('click', () => {
              triggerNativeAppleSignIn('signin');
            });
            document.getElementById('btn-native-google-signin')?.addEventListener('click', () => {
              triggerNativeGoogleSignIn('signin');
            });
          } else {
            mountGoogleSignInButton('bsfa-google-signin-slot', { action: 'signin', context: 'signin', text: 'continue_with' });
          }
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

      const GOOGLE_NUDGE_SNOOZE_KEY = 'bsfa_google_nudge_snooze_date';
      function getLocalDateKeyForNudge() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      function snoozeGoogleNudgeForToday() {
        try { _origLocalStorageSetItem(GOOGLE_NUDGE_SNOOZE_KEY, getLocalDateKeyForNudge()); } catch (_) {}
      }

      function renderCloudSyncPromptModal() {
        const isKo = state.lang === 'km';
        const body = document.getElementById('cloud-sync-prompt-body');
        if (!body) return;
        const isNativeApp = isNativeCapacitorWebView();

        const isIosApp = isIosCapacitorWebView();
        const promptAppleBtn = isIosApp
          ? `<button type="button" id="btn-prompt-native-apple" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:300px;padding:12px 18px;border-radius:999px;border:1px solid #000000;background:#000000;color:#ffffff;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.16);">
              <svg width="16" height="18" viewBox="0 0 170 170" fill="currentColor" aria-hidden="true"><path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.93-9.29-10.72-19.99-14.38-32.1-3.66-12.1-5.49-23.48-5.49-34.14 0-12.63 3.16-23.45 9.48-32.45 6.32-9 14.34-13.62 24.06-13.86 4.71 0 10.22 1.46 16.54 4.38 6.32 2.92 10.39 4.4 12.22 4.44 1.34 0 5.83-1.71 13.45-5.12 7.62-3.41 14.04-4.83 19.26-4.27 14.23 1.15 24.94 6.76 32.12 16.84-12.74 7.73-19.03 18.54-18.88 32.42.15 10.82 4.07 19.83 11.77 27.01 3.51 3.32 7.55 5.89 12.13 7.71-.97 2.86-2.01 5.63-3.13 8.29zM119.22 31.04c0 8.46-3.09 16.36-9.26 23.68-7.44 8.71-16.46 13.73-26.25 12.94-.13-1.02-.2-2.09-.2-3.22 0-8.12 3.53-16.81 10.58-24.79 3.38-3.88 7.68-7.11 12.89-9.69 5.21-2.57 10.14-3.99 14.79-4.26.15 1.79.22 3.57.22 5.34z"/></svg>
              <span>${isKo ? 'Apple로 계속하기' : 'Continue with Apple'}</span>
            </button>`
          : '';
        const signInControl = isNativeApp
          ? `<div style="display:flex;flex-direction:column;gap:8px;width:100%;align-items:center;">
              ${promptAppleBtn}
              <button type="button" id="btn-prompt-native-google" style="display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:300px;padding:12px 18px;border-radius:999px;border:1px solid #dadce0;background:#ffffff;color:#1f1f1f;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.08);">
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
                <span>${isKo ? 'Google로 계속하기' : 'Continue with Google'}</span>
              </button>
            </div>`
          : `<div id="bsfa-prompt-google-slot" style="display:flex;justify-content:center;min-height:44px;width:100%;"></div>`;

        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:12px;text-align:center;align-items:center;">
            <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:var(--v1-accent-soft);color:var(--v1-accent);font-size:0.78rem;font-weight:800;">
              ☁️ ${isKo ? '무료 클라우드 동기화' : 'Free Cloud Sync'}
            </div>
            <h3 class="v31-modal-title" id="lbl-cloud-prompt-title" style="margin:0;font-size:1.12rem;line-height:1.38;">
              ${isKo ? 'Google 로그인으로<br/>내 묵상과 Q.T. 기록을 안전하게 보관하세요' : 'Sign in with Google to<br/>Keep Your Notes & Q.T. Progress Safe'}
            </h3>
            <p style="margin:0;font-size:0.84rem;color:var(--text-muted);line-height:1.52;max-width:320px;">
              ${isKo
                ? '로그인해 두시면 휴대폰, 태블릿, PC 어디서나 묵상 노트와 Q.T. 연속 기록이 자동으로 이어지고, 기기를 바꿔도 사라지지 않아요.'
                : 'Track your daily Q.T. streak, study progress, and notes seamlessly across your phone, tablet, and computer—never lose your progress.'}
            </p>
            <div style="width:100%;display:flex;justify-content:center;margin-top:4px;">
              ${signInControl}
            </div>
            <button type="button" id="btn-prompt-snooze-today" style="width:100%;max-width:300px;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text-muted);font-size:0.83rem;font-weight:700;cursor:pointer;">
              ${isKo ? '오늘 하루 보지 않기' : 'Snooze for today'}
            </button>
          </div>
        `;

        if (isNativeApp) {
          document.getElementById('btn-prompt-native-apple')?.addEventListener('click', () => {
            triggerNativeAppleSignIn('signin');
          });
          document.getElementById('btn-prompt-native-google')?.addEventListener('click', () => {
            triggerNativeGoogleSignIn('signin');
          });
        } else {
          mountGoogleSignInButton('bsfa-prompt-google-slot', { action: 'signin', context: 'signin', text: 'continue_with' });
        }

        document.getElementById('btn-prompt-snooze-today')?.addEventListener('click', () => {
          snoozeGoogleNudgeForToday();
          closeCloudSyncPromptModal();
          showToast(isKo ? '내일 다시 안내해 드릴게요. 언제든 기록 탭에서 로그인할 수 있어요.' : 'Snoozed for today. You can sign in anytime from the Journal tab.');
        });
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
        if (wasOpen && !getSavedGoogleUser()) snoozeGoogleNudgeForToday();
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
        if (typeof navigator !== 'undefined' && navigator.webdriver) return;
        if (getSavedGoogleUser()) return;
        if (localStorage.getItem(GOOGLE_NUDGE_SNOOZE_KEY) === getLocalDateKeyForNudge()) return;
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
        }
        if (!getSavedGoogleUser()) {
          setTimeout(maybePromptCloudSyncOnboarding, 2200);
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
        const tabsWrap = document.querySelector('#progress-modal .prog-tabs');
        if (tabsWrap) tabsWrap.classList.toggle('hidden', !!progSingleMode);
        if (titleEl) {
          if (progSingleMode === 'calendar') {
            titleEl.textContent = isKo ? '📅 Q.T. 기록' : '📅 Q.T. Calendar';
          } else if (progSingleMode === 'bible') {
            titleEl.textContent = isKo ? '📚 성경 진도' : '📚 Bible Progress';
          } else {
            titleEl.textContent = isKo ? '📊 나의 말씀 기록' : '📊 My Progress';
          }
        }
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
      let progSingleMode = null;
      function openProgressModal(tab, opts) {
        progressOpenedFromQt = !!(opts && opts.fromQt);
        progSingleMode = (opts && (opts.singleMode === 'calendar' || opts.singleMode === 'bible')) ? opts.singleMode : null;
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
      window.bsfaOpenProgressModal = openProgressModal;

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
