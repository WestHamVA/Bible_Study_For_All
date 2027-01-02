    // =========================================================================
    // 10. v3.1 Auto-Detected PWA Install & Option A Report / Feedback Module
    // =========================================================================
    // Configure your hidden endpoint here (e.g. Web3Forms 'https://api.web3forms.com/submit'
    // or a Cloudflare Worker URL) so reports route privately to your Gmail +bsfa-reports label.
    const REPORT_ENDPOINT = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/feedback';
    const REPORT_MAX_FILES = 3;
    const REPORT_COOLDOWN_MS = 60000;

    const V31_COPY = {
      em: {
        install: 'Install App',
        reportPrompt: 'Spotted a typo, layout issue, or have a suggestion?',
        reportBtn: 'Report / Feedback',
        modalTitle: 'Report / Feedback',
        ctxPrefix: 'Passage:',
        catLabel: 'Category',
        cats: { typo: 'Typo / Translation', layout: 'Layout / Bug', idea: 'Feature Idea / Advice' },
        msgLabel: 'Details',
        msgPlaceholder: 'Share what you noticed or suggest an improvement...',
        emailLabel: 'Your Email (optional)',
        emailHelp: 'Leaving your email helps me know who shared great advice so we can stay in touch.',
        savedEmail: 'Remembered on this device for future reports',
        clear: 'Clear',
        privacy: 'Sent privately · No login required',
        send: 'Send Feedback',
        needMsg: 'Please enter a brief note.',
        cooldown: 'Please wait a moment before sending another report.',
        notConfigured: 'Feedback endpoint is not connected yet (test mode).',
        sentOk: 'Thank you! Your feedback has been sent.',
        sentErr: 'Could not send feedback right now. Please try again.',
        iosTitle: 'Add to Home Screen',
        iosIntro: 'Open Bible Study For Me full-screen like a native app from your iPhone or iPad Home Screen.',
        iosStep1: 'Tap the <strong>Share</strong> icon (square with upward arrow ↑) in Safari\'s toolbar.',
        iosStep2: 'Scroll down and tap <strong>"Add to Home Screen"</strong>, then tap <strong>Add</strong>.'
      },
      km: {
        install: '앱 설치',
        reportPrompt: '오타나 화면 오류, 또는 좋은 제안 사항이 있으신가요?',
        reportBtn: '의견 / 오류 제보',
        modalTitle: '의견 보내기 / 오류 제보',
        ctxPrefix: '첨부된 본문:',
        catLabel: '유형 선택',
        cats: { typo: '오타 / 번역 수정', layout: '화면 / 기능 오류', idea: '기능 제안 / 의견' },
        msgLabel: '내용',
        msgPlaceholder: '발견하신 내용이나 제안하고 싶은 아이디어를 적어주세요...',
        emailLabel: '이메일 (선택)',
        emailHelp: '남겨주시면 귀한 의견을 주신 분을 기억하고 필요 시 함께 소통하는 데 큰 도움이 됩니다.',
        savedEmail: '다음 제보 시 자동 입력되도록 이 기기에 저장됨',
        clear: '지우기',
        privacy: '로그인 없이 비공개 전달',
        send: '의견 보내기',
        needMsg: '내용을 입력해 주세요.',
        cooldown: '잠시 후 다시 제보해 주세요.',
        notConfigured: '제보 수신 주소가 아직 연결되지 않았습니다 (테스트 모드).',
        sentOk: '소중한 의견 감사합니다! 안전하게 전달되었습니다.',
        sentErr: '전송 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        iosTitle: '홈 화면에 앱 추가',
        iosIntro: '아이폰·아이패드 홈 화면에 추가하면 주소창 없이 앱처럼 전체 화면으로 열립니다.',
        iosStep1: 'Safari 하단 메뉴에서 <strong>공유(↑)</strong> 아이콘을 눌러주세요.',
        iosStep2: '아래로 스크롤해 <strong>\'홈 화면에 추가\'</strong>를 누른 뒤 <strong>추가</strong>를 선택하세요.'
      }
    };

    (function initV31Features() {
      let deferredInstallPrompt = null;
      let selectedReportCat = 'typo';
      let reportAttachments = []; // [{ name, dataUrl }]

      function updateReportAttachUi() {
        const isKo = state.lang === 'km';
        const lbl = document.getElementById('lbl-report-attach');
        const btn = document.getElementById('btn-report-add-files');
        const box = document.getElementById('report-file-previews');
        const cnt = reportAttachments.length;
        if (lbl) {
          lbl.textContent = isKo
            ? `스크린샷 첨부 (${cnt}/${REPORT_MAX_FILES}, 선택)`
            : `Attach Screenshots (${cnt}/${REPORT_MAX_FILES}, optional)`;
        }
        if (btn) btn.disabled = cnt >= REPORT_MAX_FILES;
        if (!box) return;
        box.classList.toggle('hidden', cnt === 0);
        box.innerHTML = '';
        reportAttachments.forEach((att, idx) => {
          const item = document.createElement('div');
          item.className = 'v31-attach-thumb';
          const img = document.createElement('img');
          img.src = att.dataUrl;
          img.alt = att.name || `Screenshot ${idx + 1}`;
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'v31-attach-remove';
          rm.setAttribute('aria-label', isKo ? '이미지 삭제' : 'Remove screenshot');
          rm.textContent = '✕';
          rm.addEventListener('click', () => {
            reportAttachments.splice(idx, 1);
            updateReportAttachUi();
          });
          item.appendChild(img);
          item.appendChild(rm);
          box.appendChild(item);
        });
      }

      function compressScreenshotFile(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('read_failed'));
          reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('decode_failed'));
            img.onload = () => {
              try {
                const maxDim = 1280;
                let w = img.naturalWidth || img.width || 800;
                let h = img.naturalHeight || img.height || 800;
                if (w > maxDim || h > maxDim) {
                  if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                  else { w = Math.round((w * maxDim) / h); h = maxDim; }
                }
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, w);
                canvas.height = Math.max(1, h);
                const ctx2d = canvas.getContext('2d');
                ctx2d.fillStyle = '#ffffff';
                ctx2d.fillRect(0, 0, canvas.width, canvas.height);
                ctx2d.drawImage(img, 0, 0, canvas.width, canvas.height);
                let dataUrl = canvas.toDataURL('image/jpeg', 0.76);
                if (dataUrl.length > 480000) {
                  dataUrl = canvas.toDataURL('image/jpeg', 0.56);
                }
                resolve({ name: String(file.name || 'screenshot.jpg').slice(0, 80), dataUrl });
              } catch (err) {
                reject(err);
              }
            };
            img.src = String(reader.result || '');
          };
          reader.readAsDataURL(file);
        });
      }

      const isStandalone = Boolean((window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches)) || window.navigator.standalone === true || (typeof document !== 'undefined' && typeof document.referrer === 'string' && document.referrer.startsWith('android-app://')) || Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()));
      const ua = navigator.userAgent || '';
      const isIpad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isIphone = /iPhone|iPod/.test(ua);
      const isIosDevice = isIpad || isIphone;
      const isIosSafari = isIosDevice && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);

      const installBtn = document.getElementById('btn-install-app');
      const iosModal = document.getElementById('ios-install-modal');
      const reportModal = document.getElementById('report-modal');

      function syncV31Copy() {
        const c = V31_COPY[state.lang] || V31_COPY.em;
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setTxt('lbl-install-app', c.install);
        setTxt('lbl-report-prompt', c.reportPrompt);
        setTxt('lbl-report-btn', c.reportBtn);
        setTxt('lbl-report-modal-title', c.modalTitle);
        setTxt('lbl-report-ctx-prefix', c.ctxPrefix);
        setTxt('lbl-report-cat', c.catLabel);
        setTxt('lbl-report-msg', c.msgLabel);
        setTxt('lbl-report-email', c.emailLabel);
        setTxt('lbl-report-email-help', c.emailHelp);
        setTxt('lbl-report-saved-email', c.savedEmail);
        setTxt('btn-clear-report-email', c.clear);
        setTxt('lbl-report-privacy', c.privacy);
        setTxt('btn-submit-report', c.send);
        setTxt('lbl-ios-install-title', c.iosTitle);
        setTxt('lbl-ios-install-intro', c.iosIntro);
        const msgEl = document.getElementById('report-msg');
        if (msgEl) msgEl.placeholder = c.msgPlaceholder;
        const isKo = state.lang === 'km';
        const s0 = document.getElementById('lbl-ios-step-0');
        const s1 = document.getElementById('lbl-ios-step-1');
        const s2 = document.getElementById('lbl-ios-step-2');
        const s3 = document.getElementById('lbl-ios-step-3');
        setTxt('lbl-ios-install-title', isKo ? '📱 홈 화면에 앱 저장하기 (3단계)' : '📱 Save App to Home Screen');
        setTxt('lbl-ios-install-intro', isKo
          ? '아래 1 · 2 · 3 순서대로만 누르시면 휴대폰 화면에 아이콘이 바로 생깁니다.'
          : 'Just follow these 3 easy steps to put this icon right on your phone screen.');
        setTxt('lbl-ios-pill-1', isKo ? '공유 버튼' : 'Share');
        setTxt('lbl-ios-pill-2', isKo ? '홈 화면에 추가' : 'Add to Home Screen');
        setTxt('lbl-ios-pill-3', isKo ? '추가' : 'Add');
        setTxt('btn-done-ios-install', isKo ? '알겠습니다 (닫기)' : 'Got It');
        if (s0 && s1 && s2 && s3) {
          if (isIpad) {
            s0.innerHTML = isKo
              ? '<strong>카카오톡·문자</strong>에서 여셨다면, 먼저 <strong>Safari(나침반 아이콘)</strong>로 열어주세요.'
              : '<strong>Opened from Messages or KakaoTalk?</strong> First tap the <strong>Safari</strong> compass icon to open in Safari.';
            s1.innerHTML = isKo
              ? '아이패드 <strong>오른쪽 위</strong>에 있는 <strong>공유 버튼(네모에 위쪽 화살표)</strong>을 눌러주세요.'
              : 'Look at the <strong>top-right</strong> of Safari and tap the <strong>Share</strong> button (box with upward arrow).';
            s2.innerHTML = isKo
              ? '메뉴를 <strong>아래로 살짝 내려서</strong> <strong>"홈 화면에 추가"</strong>를 찾아 눌러주세요.'
              : 'Scroll down the menu a little and tap <strong>"Add to Home Screen"</strong>.';
            s3.innerHTML = isKo
              ? '오른쪽 위의 파란색 <strong>"추가"</strong> 버튼을 누르면 바탕화면에 앱 아이콘이 저장됩니다!'
              : 'Tap the blue <strong>"Add"</strong> button at the top-right. All done!';
          } else if (isIphone || isIosDevice) {
            s0.innerHTML = isKo
              ? '<strong>카카오톡·문자</strong>에서 여셨다면, 오른쪽 아래 <strong>Safari(나침반)</strong>로 먼저 열어주세요. (이미 바탕화면에 아이콘이 있다면 거기서 바로 여세요!)'
              : '<strong>Opened from Messages or KakaoTalk?</strong> First open it in <strong>Safari</strong>. (If the icon is already on your Home Screen, open it from there!)';
            s1.innerHTML = isKo
              ? '아이폰 맨 <strong>아래 가운데</strong>에 있는 <strong>공유 버튼(네모에 위쪽 화살표)</strong>을 눌러주세요.'
              : 'Look at the <strong>very bottom</strong> of your iPhone screen and tap the <strong>Share</strong> button (box with upward arrow).';
            s2.innerHTML = isKo
              ? '나오는 메뉴를 <strong>아래로 내려서</strong> <strong>"홈 화면에 추가"</strong>(+ 모양)를 눌러주세요.'
              : 'Scroll down the menu and tap <strong>"Add to Home Screen"</strong> (the + box).';
            s3.innerHTML = isKo
              ? '오른쪽 위의 파란색 <strong>"추가"</strong> 버튼을 누르면 휴대폰 화면에 바로 저장됩니다!'
              : 'Tap the blue <strong>"Add"</strong> button at the top-right. Look on your Home Screen for the icon!';
          } else {
            s0.innerHTML = isKo
              ? '<strong>바탕화면에 이미 아이콘이 있는지</strong> 먼저 확인해 보세요!'
              : '<strong>First, check</strong> if the <em>Bible Study For Me</em> icon is already on your screen.';
            s1.innerHTML = isKo
              ? '브라우저 주소창 오른쪽의 <strong>앱 설치 아이콘</strong> 또는 <strong>메뉴(⋮)</strong>를 눌러주세요.'
              : 'Tap the <strong>Install icon</strong> in your browser address bar, or open the browser <strong>Menu (⋮)</strong>.';
            s2.innerHTML = isKo
              ? '<strong>"Bible Study For Me 설치"</strong> (또는 Safari에서는 <strong>"Dock에 추가"</strong>)를 선택하세요.'
              : 'Select <strong>"Install Bible Study For Me"</strong> (or <strong>"Add to Dock"</strong> in Mac Safari).';
            s3.innerHTML = isKo
              ? '<strong>설치 / 추가</strong>를 누르면 언제든 한 번에 열 수 있습니다!'
              : 'Tap <strong>Install / Add</strong> and you are all set!';
          }
        }
        document.querySelectorAll('[data-report-cat]').forEach((btn) => {
          btn.textContent = c.cats[btn.dataset.reportCat] || btn.textContent;
        });
        setTxt('lbl-dock-leader', isKo ? '리더' : 'Leader');
        setTxt('lbl-dock-report', isKo ? '피드백' : 'Feedback');
        setTxt('btn-report-footer', isKo ? '⚑ 오타 · 피드백 제보' : '⚑ Report Typo / Feedback');
        setTxt('lbl-dock-share', isKo ? '공유' : 'Share');
        setTxt('lbl-dock-print', isKo ? '인쇄' : 'Print');
        setTxt('lbl-dock-prev', isKo ? '이전 본문' : 'Previous');
        setTxt('lbl-dock-next', isKo ? '다음 본문' : 'Next');
        updateReportAttachUi();
      }

      const aaPop = document.getElementById('aa-popover');
      document.getElementById('dock-aa')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (aaPop) aaPop.classList.remove('from-topbar');
      });
      const dockAaBtn = document.getElementById('dock-aa');
      const rtAaBtn = document.getElementById('bsfa-rt-aa-btn');
      document.addEventListener('click', (e) => {
        if (aaPop && !aaPop.contains(e.target) && !dockAaBtn?.contains(e.target) && !rtAaBtn?.contains(e.target)) {
          aaPop.classList.remove('open');
        }
      });

      // Keep Install App visible in regular browser tabs; hide automatically once running as an installed app
      if (isStandalone && installBtn) {
        installBtn.classList.add('hidden');
      }
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        window.__bsfaDeferredPrompt = e;
        // v1.6.2: keep #btn-install-app permanently hidden in topbar (Install lives inside Left Menu)
        if (typeof window.__bsfaOnInstallPromptReady === 'function') {
          window.__bsfaOnInstallPromptReady();
        }
        if (typeof window.__bsfaRefreshInstallUi === 'function') {
          window.__bsfaRefreshInstallUi({ promptJustArrived: true });
        }
      });
      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        window.__bsfaDeferredPrompt = null;
        if (installBtn) installBtn.classList.add('hidden');
        if (typeof window.__bsfaRefreshInstallUi === 'function') {
          window.__bsfaRefreshInstallUi({ installedNow: true });
        }
      });

      if (installBtn) {
        installBtn.addEventListener('click', async () => {
          syncV31Copy();
          const promptEvt = deferredInstallPrompt || window.__bsfaDeferredPrompt;
          if (promptEvt) {
            try {
              promptEvt.prompt();
              const choice = await promptEvt.userChoice;
              deferredInstallPrompt = null;
              window.__bsfaDeferredPrompt = null;
              if (choice && choice.outcome === 'accepted') {
                installBtn.classList.add('hidden');
                if (typeof window.__bsfaShowPostInstallHandoff === 'function') {
                  window.__bsfaShowPostInstallHandoff(false);
                }
              }
            } catch (_) {}
          } else if (iosModal) {
            iosModal.classList.remove('hidden');
          }
        });
      }

      const closeIos = () => iosModal && iosModal.classList.add('hidden');
      document.getElementById('btn-close-ios-install')?.addEventListener('click', closeIos);
      iosModal?.addEventListener('click', (e) => { if (e.target === iosModal) closeIos(); });

      // Report / Feedback Modal
      function openReportModal() {
        syncV31Copy();
        const study = state.currentStudy;
        document.getElementById('report-ctx-title').textContent = study ? study.label : 'Library Home';
        document.getElementById('report-ctx-meta').textContent = study
          ? `${(state.lang || 'em').toUpperCase()} · ${study.mode || ''}`
          : (state.lang || 'em').toUpperCase();
        let savedEmail = '';
        try { savedEmail = localStorage.getItem('bsfa_contributor_email') || ''; } catch (_) {}
        document.getElementById('report-email').value = savedEmail;
        document.getElementById('report-saved-email-bar').classList.toggle('hidden', !savedEmail);
        reportModal.classList.remove('hidden');
      }
      const closeReport = () => reportModal && reportModal.classList.add('hidden');

      document.getElementById('dock-report')?.addEventListener('click', openReportModal);
      document.getElementById('btn-report-footer')?.addEventListener('click', openReportModal);
      document.getElementById('btn-close-report')?.addEventListener('click', closeReport);
      reportModal?.addEventListener('click', (e) => { if (e.target === reportModal) closeReport(); });

      document.querySelectorAll('[data-report-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedReportCat = btn.dataset.reportCat;
          document.querySelectorAll('[data-report-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });

      document.getElementById('btn-clear-report-email')?.addEventListener('click', () => {
        try { localStorage.removeItem('bsfa_contributor_email'); } catch (_) {}
        document.getElementById('report-email').value = '';
        document.getElementById('report-saved-email-bar').classList.add('hidden');
      });

      const reportFileInput = document.getElementById('report-files');
      document.getElementById('btn-report-add-files')?.addEventListener('click', () => {
        if (reportAttachments.length >= REPORT_MAX_FILES) return;
        reportFileInput?.click();
      });
      reportFileInput?.addEventListener('change', async () => {
        const isKo = state.lang === 'km';
        const files = Array.from(reportFileInput.files || []);
        reportFileInput.value = '';
        if (!files.length) return;
        const remaining = REPORT_MAX_FILES - reportAttachments.length;
        if (files.length > remaining) {
          showToast(isKo ? `스크린샷은 최대 ${REPORT_MAX_FILES}장까지 첨부할 수 있습니다.` : `You can attach up to ${REPORT_MAX_FILES} screenshots.`);
        }
        const toProcess = files.slice(0, remaining);
        for (const f of toProcess) {
          if (!/^image\//i.test(f.type || '')) continue;
          try {
            const compressed = await compressScreenshotFile(f);
            reportAttachments.push(compressed);
          } catch (_) {
            showToast(isKo ? '이미지를 불러오지 못했습니다.' : 'Could not process one of the images.');
          }
        }
        updateReportAttachUi();
      });

      document.getElementById('report-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const c = V31_COPY[state.lang] || V31_COPY.em;
        if (document.getElementById('report-hp').value.trim() !== '') return;

        const message = document.getElementById('report-msg').value.trim();
        if (!message) { showToast(c.needMsg); return; }

        let lastAt = 0;
        try { lastAt = Number(localStorage.getItem('bsfa_last_report_at') || '0'); } catch (_) {}
        if (Date.now() - lastAt < REPORT_COOLDOWN_MS) { showToast(c.cooldown); return; }

        const email = document.getElementById('report-email').value.trim();
        if (email) {
          try { localStorage.setItem('bsfa_contributor_email', email); } catch (_) {}
        }

        if (!REPORT_ENDPOINT) {
          showToast(c.notConfigured);
          closeReport();
          return;
        }

        const study = state.currentStudy;
        const capPlat = (window.Capacitor && typeof window.Capacitor.getPlatform === 'function')
          ? String(window.Capacitor.getPlatform() || '').toLowerCase()
          : '';
        const platformTag = (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
          ? `${capPlat || 'native'}-app`
          : (isStandalone ? 'web-pwa' : 'web-browser');
        const payload = {
          category: selectedReportCat,
          passage: study ? study.label : 'Library Home',
          studyId: study ? study.id : '',
          lang: state.lang || 'km',
          appVersion: '1.1.0',
          platform: platformTag,
          contributorEmail: email || '',
          message,
          pageUrl: window.location.href,
          website_url: '',
          attachments: reportAttachments.slice(0, REPORT_MAX_FILES)
        };

        const btn = document.getElementById('btn-submit-report');
        btn.disabled = true;
        try {
          const res = await fetch(REPORT_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const resData = await res.json().catch(() => ({}));
          if (!res.ok || !resData.ok) throw new Error(resData.error || resData.message || ('HTTP ' + res.status));
          try { localStorage.setItem('bsfa_last_report_at', String(Date.now())); } catch (_) {}
          document.getElementById('report-msg').value = '';
          reportAttachments = [];
          updateReportAttachUi();
          showToast(c.sentOk);
          closeReport();
        } catch (err) {
          showToast((err && err.message) ? `${c.sentErr} (${err.message})` : c.sentErr);
        } finally {
          btn.disabled = false;
        }
      });

      // Keep v3.1 copy synced whenever language toggles
      document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
        btn.addEventListener('click', () => setTimeout(syncV31Copy, 0));
      });
      syncV31Copy();
    })();

    // =========================================================================
    const IS_STAGING = /(?:^test\.|workers\.dev$|pages\.dev$|localhost$|127\.0\.0\.1$)/i.test(window.location.hostname);
    const FORCE_TEST_RELEASE = new URLSearchParams(window.location.search).get('testRelease') === '1';
    const SUPPRESS_STAGING_ALERTS = IS_STAGING && !FORCE_TEST_RELEASE;

    // 11. v4 End-User Release Update Popup + OKAY Auto Hard-Refresh
    // =========================================================================
    (function initReleaseUpdater() {
      const VERSION_KEY = 'bsfa_app_version';
      let pendingRelease = null;
      let lastCheckAt = 0;

      const modal = document.getElementById('release-update-modal');
      const titleEl = document.getElementById('lbl-release-title');
      const msgEl = document.getElementById('lbl-release-msg');
      const okayBtn = document.getElementById('btn-release-okay');

      function extractReleaseDetails(rel, isKo) {
        if (!rel || typeof rel !== 'object') return { summary: '', items: [] };
        const strCandidates = isKo
          ? [rel.messageKo, rel.summaryKo, rel.notesKo, rel.message, rel.summary, rel.notes, rel.description, rel.messageEn, rel.summaryEn, rel.notesEn]
          : [rel.messageEn, rel.summaryEn, rel.notesEn, rel.message, rel.summary, rel.notes, rel.description, rel.messageKo, rel.summaryKo, rel.notesKo];
        let summary = '';
        for (const c of strCandidates) {
          if (typeof c === 'string' && c.trim()) { summary = c.trim(); break; }
        }
        const arrCandidates = isKo
          ? [rel.changesKo, rel.highlightsKo, rel.featuresKo, rel.changes, rel.highlights, rel.features, rel.items, rel.addedStudies, rel.updatedStudies, rel.changesEn]
          : [rel.changesEn, rel.highlightsEn, rel.featuresEn, rel.changes, rel.highlights, rel.features, rel.items, rel.addedStudies, rel.updatedStudies, rel.changesKo];
        let items = [];
        for (const a of arrCandidates) {
          if (Array.isArray(a) && a.length) {
            items = a.map(x => String(x || '').trim()).filter(Boolean);
            if (items.length) break;
          }
        }
        if (!summary && !items.length && rel.title) summary = String(rel.title).trim();
        return { summary, items };
      }
      window._extractReleaseDetails = extractReleaseDetails;

      function renderReleaseModalText() {
        if (!pendingRelease) return;
        const isKo = state.lang === 'km';
        const verEl = document.getElementById('lbl-release-ver');
        const listEl = document.getElementById('release-changelog-list');
        const { summary, items } = extractReleaseDetails(pendingRelease, isKo);
        if (verEl) {
          verEl.textContent = pendingRelease.version ? `v${String(pendingRelease.version).replace(/^v/i, '')}` : '';
          verEl.style.display = verEl.textContent ? 'inline-block' : 'none';
        }
        if (titleEl) titleEl.textContent = (IS_STAGING && FORCE_TEST_RELEASE ? '[TEST] ' : '') + (isKo ? '새 업데이트 안내' : "What's New");
        if (msgEl) {
          msgEl.textContent = summary || (isKo
            ? '새로운 성경공부 업데이트와 앱 개선 사항이 반영되었습니다.'
            : 'New Bible study updates and app improvements are now available.');
        }
        if (listEl) {
          listEl.innerHTML = '';
          if (items.length) {
            items.forEach(txt => {
              const li = document.createElement('li');
              li.textContent = txt;
              listEl.appendChild(li);
            });
            listEl.style.display = 'block';
          } else {
            listEl.style.display = 'none';
          }
        }
        if (okayBtn && okayBtn.parentNode) {
          let noteEl = document.getElementById('release-storage-note');
          if (!noteEl) {
            noteEl = document.createElement('p');
            noteEl.id = 'release-storage-note';
            noteEl.style.cssText = 'margin:0 0 14px;padding:9px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:12.5px;line-height:1.5;color:var(--text-muted);text-align:left;';
            okayBtn.parentNode.insertBefore(noteEl, okayBtn);
          }
          noteEl.innerHTML = isKo
            ? '🔒 <strong>안심하세요:</strong> 사이트는 계속 업데이트되지만 <strong>업데이트로 묵상 노트가 삭제되지 않습니다.</strong> 같은 브라우저·홈 화면 아이콘을 사용하거나 <strong>☁️ 클라우드 동기화 코드</strong>를 연결해 두시면 모든 기록이 안전하게 유지됩니다.'
            : '🔒 <strong>Your notes stay safe:</strong> This site is continuously updated, and <strong>updates never delete your notes.</strong> Using the same browser/Home Screen icon or your <strong>☁️ Cloud Sync Code</strong> keeps everything intact.';
          okayBtn.textContent = isKo ? '확인 (OKAY)' : 'OKAY';
        }
      }

      async function checkRelease(force) {
        const now = Date.now();
        if (!force && now - lastCheckAt < 10000) return;
        lastCheckAt = now;
        try {
          const res = await fetch(`./data/release.json?t=${now}`, { cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          if (!data || !data.version) return;

          // Always populate latest release metadata & version tags (including staging)
          window.__bsfaLatestRelease = data;
          if (data && data.version) {
            const vt = document.getElementById('app-ver-tag'); if (vt) vt.textContent = 'v' + data.version;
            const lv = document.getElementById('left-nav-ver-btn'); if (lv) lv.textContent = 'Bible Study For Me · v' + data.version;
          }
          // Suppress staging auto-reload / update popups while keeping What's New metadata fresh
          if (SUPPRESS_STAGING_ALERTS) return;
          // Respect userFacing === false contract: silently record version without modal or notification
          if (data.userFacing === false) {
            try { localStorage.setItem(VERSION_KEY, String(data.version)); } catch (_) {}
            return;
          }

          let savedVersion = null;
          try { savedVersion = localStorage.getItem(VERSION_KEY); } catch (_) {}

          // First-time visitor: save silently, do NOT show popup (unless explicitly testing with ?testRelease=1)
          if (!savedVersion && !FORCE_TEST_RELEASE) {
            try { localStorage.setItem(VERSION_KEY, String(data.version)); } catch (_) {}
            return;
          }

          window.__bsfaLatestRelease = data;
          // Show brief confirmation toast right after an automatic silent update completes
          try {
            const justUpdated = sessionStorage.getItem('bsfa_just_updated_ver');
            if (justUpdated) {
              sessionStorage.removeItem('bsfa_just_updated_ver');
              document.getElementById('left-nav-update-badge')?.classList.remove('hidden');
              setTimeout(() => {
                const isKoUp = state.lang === 'km';
                showToast(isKoUp ? `✨ v${justUpdated} 최신 버전으로 자동 업데이트되었습니다` : `✨ Auto-updated to v${justUpdated}`);
              }, 600);
            }
          } catch (_) {}

          // v0.3.5 Smart SW Update UX: never reload while user is actively typing, in a drawer, or scrolled mid-study
          const isUserBusyForReload = () => {
            try {
              const ae = document.activeElement;
              if (ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT' || ae.isContentEditable)) return true;
              const openIds = ['notes-drawer-backdrop', 'bible-drawer-backdrop', 'bsfa-worship-overlay'];
              for (const oid of openIds) {
                const el = document.getElementById(oid);
                if (el && !el.classList.contains('hidden')) return true;
              }
              if ((window.scrollY || 0) > 220) return true;
            } catch (_) {}
            return false;
          };

          // v1.2.1 Zero-Click Silent Auto-Update (zero popup, zero topbar pill, loop-safe)
          const isLocalCiHost = /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname || '');
          const alreadyAutoReloaded = sessionStorage.getItem('bsfa_auto_updated_to') === String(data.version);
          if ((FORCE_TEST_RELEASE || String(savedVersion) !== String(data.version)) && !isLocalCiHost && !alreadyAutoReloaded) {
            pendingRelease = data;
            if (!FORCE_TEST_RELEASE && isUserBusyForReload()) {
              if (!window.__bsfaDeferredUpdateNotified) {
                window.__bsfaDeferredUpdateNotified = true;
                window.__bsfaDeferredUpdate = data;
                const isKoDef = typeof state !== 'undefined' && state && state.lang === 'km';
                if (typeof showToast === 'function') {
                  showToast(isKoDef
                    ? `✨ 새 버전(v${data.version})이 준비되었습니다 — 현재 작업을 마치면 자동 적용됩니다`
                    : `✨ Update v${data.version} ready — will apply once you finish editing`);
                }
              }
              return;
            }
            try {
              localStorage.setItem(VERSION_KEY, String(data.version));
              sessionStorage.setItem('bsfa_auto_updated_to', String(data.version));
              sessionStorage.setItem('bsfa_just_updated_ver', String(data.version));
            } catch (_) {}
            try {
              if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map((k) => caches.delete(k)));
              }
            } catch (err) {
              console.warn('[BSFA:PWA]', err);
            }
            try {
              if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) {
                  await reg.update().catch((err) => console.warn('[BSFA:PWA]', err));
                  if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
              }
            } catch (err) {
              console.warn('[BSFA:PWA]', err);
            }
            window.location.reload();
            return;
          }
        } catch (err) {
          console.warn('[BSFA:PWA]', err);
          // Offline or release.json not present yet: stay non-intrusive
        }
      }

      if (okayBtn) {
        okayBtn.addEventListener('click', async () => {
          if (!window.__bsfaHasPendingUpdate) {
            document.getElementById('release-update-modal')?.classList.add('hidden');
            return;
          }
          okayBtn.disabled = true;
          const isKo = state.lang === 'km';
          okayBtn.textContent = isKo ? '업데이트 적용 중...' : 'Updating...';

          // 1. Save new version FIRST to prevent reload loops
          if (pendingRelease && pendingRelease.version) {
            try { localStorage.setItem(VERSION_KEY, String(pendingRelease.version)); } catch (_) {}
          }

          // 2. Clear Cache Storage ONLY (never touch localStorage bookmarks/settings)
          try {
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            }
          } catch (err) {
            console.warn('[BSFA:PWA]', err);
          }

          // 3. Update / activate waiting Service Worker
          try {
            if ('serviceWorker' in navigator) {
              const reg = await navigator.serviceWorker.getRegistration();
              if (reg) {
                await reg.update().catch((err) => console.warn('[BSFA:PWA]', err));
                if (reg.waiting) {
                  reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
              }
            }
          } catch (err) {
            console.warn('[BSFA:PWA]', err);
          }

          // 4. Hard reload
          window.location.reload();
        });
      }

      // v0.3.4 Offline-First background pre-caching of today's Q.T. + active Bible book
      function scheduleOfflinePrecache(extraUrls) {
        try {
          if (typeof navigator === 'undefined' || navigator.onLine === false) return;
          if (!('serviceWorker' in navigator)) return;
          const run = () => {
            const ctrl = navigator.serviceWorker.controller;
            if (!ctrl) return;
            const urls = [
              './data/living_life.json',
              './data/maeil_bible.json',
              './data/manifest_km.json',
              './data/manifest_em.json'
            ];
            let activeBookOrder = 1;
            try {
              const last = JSON.parse(localStorage.getItem('bsfa_lastBible') || 'null');
              if (last && Number(last.bookOrder) >= 1 && Number(last.bookOrder) <= 66) {
                activeBookOrder = Number(last.bookOrder);
              }
            } catch (_) {}
            urls.push(`./data/bible/em/${activeBookOrder}.json`);
            if (Array.isArray(extraUrls)) {
              for (const u of extraUrls) {
                if (typeof u === 'string' && !urls.includes(u)) urls.push(u);
              }
            }
            ctrl.postMessage({ type: 'PRECACHE_URLS', urls });
          };
          if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(run, { timeout: 4000 });
          } else {
            setTimeout(run, 2800);
          }
        } catch (_) {}
      }
      window.bsfaPrecacheOfflineUrls = scheduleOfflinePrecache;

      // Check on initial load and when returning to the tab
      checkRelease(true);
      scheduleOfflinePrecache();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkRelease(false);
      });
      window.addEventListener('focus', () => checkRelease(false));
    })();

