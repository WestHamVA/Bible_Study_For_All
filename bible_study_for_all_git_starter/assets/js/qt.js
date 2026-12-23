    // =========================================================================
    // 12. v8.0 Living Life (생명의 삶) Curriculum Hub & Context-Aware Q.T. Phase
    // =========================================================================
    const QT_DONE_KEY = 'bsfa_qt_done_date';
    let livingLifeCatalogCache = null;
    let maeilBibleCatalogCache = null;

    function getQtPlanDisplayName(plan, isKo) {
      if (plan === 'maeil') return isKo ? '매일성경' : 'Daily Bible';
      return isKo ? '생명의 삶' : 'Living Life';
    }

    function getDailyQtDateKey() {
      // Shift back 1 minute so the EST daily schedule flips cleanly at 00:01 America/New_York
      const shifted = new Date(Date.now() - 60000);
      try {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).formatToParts(shifted);
        const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
        return `${map.year}-${map.month}-${map.day}`;
      } catch (_) {
        return shifted.toISOString().slice(0, 10);
      }
    }

    function getActiveQtPlan() {
      return state.activeQtPlan || 'living_life';
    }

    function getQtDoneStorageKey(plan) {
      return `bsfa_qt_done_${plan || getActiveQtPlan()}`;
    }

    function isDailyQtDoneToday(plan, dateKeyOverride) {
      const targetPlan = plan || (state.qtSession && state.qtSession.plan) || getActiveQtPlan();
      const dateKey = dateKeyOverride || (state.qtSession && state.qtSession.date) || getDailyQtDateKey();
      try {
        if (localStorage.getItem(getQtDoneStorageKey(targetPlan)) === dateKey) return true;
        if (targetPlan === 'living_life' && localStorage.getItem(QT_DONE_KEY) === dateKey) return true;
      } catch (_) {}
      return false;
    }

    async function loadLivingLifeCatalog() {
      if (livingLifeCatalogCache) return livingLifeCatalogCache;
      const bases = [ACTIVE_DATA_BASE || '.'];
      if (typeof PROD_DATA_ORIGIN !== 'undefined' && !bases.includes(PROD_DATA_ORIGIN)) {
        bases.push(PROD_DATA_ORIGIN);
      }
      for (const base of bases) {
        try {
          const res = await fetch(`${base}/data/living_life.json`, { cache: 'no-cache' });
          if (res.ok) {
            const data = await res.json();
            if (data && data.entries) {
              livingLifeCatalogCache = data;
              return data;
            }
          }
        } catch (_) {}
      }
      // Graceful starter fallback until CI sync-living-life.yml commits data/living_life.json
      const todayKey = getDailyQtDateKey();
      livingLifeCatalogCache = {
        source: 'duranno_living_life',
        sourceUrl: 'https://www.duranno.com/qt/view/bible.asp',
        isFallback: true,
        entries: {
          [todayKey]: {
            date: todayKey,
            bookOrder: 47,
            bookKo: '고린도후서',
            bookEn: '2 Corinthians',
            refKo: '고린도후서 11:1~10',
            refEn: '2 Corinthians 11:1-10',
            titleKo: '값없이 전한 복음에 담긴 사랑',
            ranges: [{ chapter: 11, start: 1, end: 10 }],
            sourceUrl: 'https://www.duranno.com/qt/view/bible.asp'
          }
        }
      };
      return livingLifeCatalogCache;
    }

    function matchOverlappingStudies(entry, catalog) {
      if (!entry || !catalog || !catalog.length) return { parts: [], matchType: 'none' };
      const bookOrder = Number(entry.bookOrder);
      const ranges = Array.isArray(entry.ranges) && entry.ranges.length
        ? entry.ranges
        : [{ chapter: Number(entry.chapter || 1), start: 1, end: 999 }];

      const disects = catalog
        .filter(s => Number(s.bookOrder) === bookOrder && (s.mode || '').toLowerCase() === 'disect')
        .sort(compareStudies);

      const matchedDisects = [];
      const seenIds = new Set();
      disects.forEach(s => {
        const tup = parseVerseTuple(s);
        const sCh = tup[1] || Number(s.chapter || 0);
        const sStart = tup[2] || 1;
        const sEnd = tup[3] || sStart;
        const overlaps = ranges.some(r => Number(r.chapter) === sCh && sStart <= Number(r.end) && sEnd >= Number(r.start));
        if (overlaps && !seenIds.has(s.id)) {
          seenIds.add(s.id);
          matchedDisects.push(s);
        }
      });

      if (matchedDisects.length) {
        return { parts: matchedDisects, matchType: 'disect' };
      }

      // Automatic Chapter fallback if no Disect guide covers those verses yet
      const chapters = catalog
        .filter(s => Number(s.bookOrder) === bookOrder && (s.mode || '').toLowerCase() === 'chapter')
        .sort(compareStudies);
      const targetChs = new Set(ranges.map(r => Number(r.chapter)));
      const matchedChapters = chapters.filter(s => targetChs.has(parseVerseTuple(s)[1] || Number(s.chapter || 0)));
      if (matchedChapters.length) {
        return { parts: matchedChapters, matchType: 'chapter' };
      }

      // Full-book fallback
      const fulls = catalog.filter(s => Number(s.bookOrder) === bookOrder && (s.mode || '').toLowerCase() === 'full');
      return { parts: fulls, matchType: fulls.length ? 'full' : 'none' };
    }

    async function loadMaeilBibleCatalog() {
      if (maeilBibleCatalogCache) return maeilBibleCatalogCache;
      const bases = [ACTIVE_DATA_BASE || '.'];
      if (typeof PROD_DATA_ORIGIN !== 'undefined' && !bases.includes(PROD_DATA_ORIGIN)) {
        bases.push(PROD_DATA_ORIGIN);
      }
      for (const base of bases) {
        try {
          const res = await fetch(`${base}/data/maeil_bible.json`, { cache: 'no-cache' });
          if (res.ok) {
            const data = await res.json();
            if (data && data.entries) {
              maeilBibleCatalogCache = data;
              return data;
            }
          }
        } catch (_) {}
      }
      const todayKey = getDailyQtDateKey();
      maeilBibleCatalogCache = {
        source: 'su_maeil_bible',
        sourceUrl: 'https://sum.su.or.kr:8888/bible/today',
        isFallback: true,
        entries: {
          [todayKey]: {
            date: todayKey,
            bookOrder: 23,
            bookKo: '이사야',
            bookEn: 'Isaiah',
            refKo: '이사야 49:1~13',
            refEn: 'Isaiah 49:1-13',
            titleKo: '감추어진 종, 열방의 빛',
            ranges: [{ chapter: 49, start: 1, end: 13 }],
            sourceUrl: 'https://sum.su.or.kr:8888/bible/today'
          }
        }
      };
      return maeilBibleCatalogCache;
    }

    async function resolveQtSession(plan, catalog, dateKeyOverride) {
      const targetPlan = plan === 'maeil' ? 'maeil' : 'living_life';
      const dateKey = dateKeyOverride || getDailyQtDateKey();
      const catData = targetPlan === 'maeil' ? await loadMaeilBibleCatalog() : await loadLivingLifeCatalog();
      const entries = (catData && catData.entries) || {};
      const sortedKeys = Object.keys(entries).sort().reverse();
      const entry = entries[dateKey] || (sortedKeys.length ? entries[sortedKeys[0]] : null);
      if (!entry) return null;
      const matched = matchOverlappingStudies(entry, catalog);
      const isKo = state.lang === 'km';
      return {
        plan: targetPlan,
        date: entry.date || dateKey,
        refLabel: isKo ? (entry.refKo || entry.refEn) : (entry.refEn || entry.refKo),
        titleKo: entry.titleKo || '',
        titleEn: entry.titleEn || '',
        sourceUrl: entry.sourceUrl || (targetPlan === 'maeil' ? 'https://sum.su.or.kr:8888/bible/today' : 'https://www.duranno.com/qt/view/bible.asp'),
        isFallback: !!catData.isFallback,
        matchType: matched.matchType,
        parts: matched.parts
      };
    }

    async function resolveLivingLifeSession(catalog, dateKeyOverride) {
      return resolveQtSession('living_life', catalog, dateKeyOverride);
    }

    async function openLivingLifePart(session, partIndex, extraOpts = {}) {
      if (!session || !session.parts || !session.parts.length) return;
      const idx = Math.max(0, Math.min(Number(partIndex) || 0, session.parts.length - 1));
      const target = session.parts[idx];
      if (!target) return;
      state.selectedBookOrder = Number(target.bookOrder) || state.selectedBookOrder;
      await openStudy(target, session.parts, Object.assign({ qtSession: session }, extraOpts));
    }

    async function openRegularStudyFromQt(study) {
      if (!study) return;
      if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
      const catalog = await loadLanguageCatalog(state.lang);
      const targetMode = (study.mode || 'disect').toLowerCase();
      state.mode = targetMode;
      localStorage.setItem('bsfa_mode', targetMode);
      state.selectedBookOrder = Number(study.bookOrder) || state.selectedBookOrder;
      const modeList = (catalog || [])
        .filter(s => Number(s.bookOrder) === Number(study.bookOrder) && (s.mode || '').toLowerCase() === targetMode)
        .sort(compareStudies);
      await openStudy(study, modeList.length ? modeList : [study], { qtSession: null });
    }

    async function renderDailyQtCard(studies) {
      const slot = document.getElementById('daily-qt-slot');
      if (!slot) return;
      const isKo = state.lang === 'km';
      const dateKey = getDailyQtDateKey();
      const plan = getActiveQtPlan();

      const planTabsHtml = `
        <div class="qt-plan-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${plan === 'living_life' ? 'true' : 'false'}" class="qt-plan-tab ${plan === 'living_life' ? 'active' : ''}" data-qt-plan="living_life">${isKo ? '📖 생명의 삶' : '📖 Living Life'}</button>
          <button type="button" role="tab" aria-selected="${plan === 'maeil' ? 'true' : 'false'}" class="qt-plan-tab ${plan === 'maeil' ? 'active' : ''}" data-qt-plan="maeil">${isKo ? '📅 매일성경' : '📅 Daily Bible'}</button>
        </div>
      `;

      const session = await resolveQtSession(plan, studies, dateKey);
      if (!session) {
        slot.innerHTML = '';
        return;
      }

      const done = isDailyQtDoneToday(plan, session.date);
      const planTitle = getQtPlanDisplayName(plan, isKo);
      const planIcon = plan === 'maeil' ? '📅' : '📖';
      const eyebrow = isKo
        ? `${planIcon} 오늘의 ${planTitle} · ${session.date}`
        : `${planIcon} Today's ${planTitle} · ${session.date}`;
      const sub = session.parts.length
        ? (isKo
            ? `${session.parts.length}개의 말씀 공과가 오늘 본문과 연결됩니다 · Q.T. 중 노트가 자동 이어집니다`
            : `${session.parts.length} study guide(s) match today's reading · Your Q.T. note carries across all parts`)
        : (isKo ? '연결 가능한 공과를 찾는 중입니다.' : 'No matching study guide found for this passage yet.');

      const partsHtml = session.parts.map((p, idx) => `
        <button type="button" class="qt-part-chip" data-ll-part="${idx}">
          <span>${escapeHtml(formatQtPartLabel(p, state.lang))}</span>
        </button>
      `).join('');

      const ctaText = isKo ? '오늘의 Q.T. 시작 →' : "Start Today's Q.T. →";

      const qtFullTitleText = (isKo ? session.titleKo : session.titleEn)
        ? `${session.refLabel} — ${isKo ? session.titleKo : session.titleEn}`
        : session.refLabel;

      slot.innerHTML = `
        <div class="daily-qt-card" id="daily-qt-card-btn">
          ${planTabsHtml}
          <div class="daily-qt-info-block">
            <div class="daily-qt-eyebrow" title="${escapeHtml(eyebrow)}">${escapeHtml(eyebrow)}</div>
            <h2 class="daily-qt-title" title="${escapeHtml(qtFullTitleText)}">${escapeHtml(session.refLabel)}${(isKo ? session.titleKo : session.titleEn) ? ` <span class="daily-qt-title-sub">— ${escapeHtml(isKo ? session.titleKo : session.titleEn)}</span>` : ''}</h2>
            <p class="daily-qt-sub" title="${escapeHtml(sub)}">${escapeHtml(sub)}</p>
          </div>
          <div class="daily-qt-action-row">
            <div class="qt-plan-parts-row">${session.parts.length ? partsHtml : ''}</div>
            <button class="daily-qt-cta" id="btn-start-living-life" type="button" ${session.parts.length ? '' : 'disabled'}>${escapeHtml(ctaText)}</button>
          </div>
        </div>
      `;

      slot.querySelectorAll('[data-qt-plan]').forEach(b => {
        b.onclick = (e) => {
          e.stopPropagation();
          state.activeQtPlan = b.dataset.qtPlan;
          localStorage.setItem('bsfa_qt_plan', state.activeQtPlan);
          renderDailyQtCard(studies);
        };
      });
      const headerProgressPill = document.getElementById('btn-home-qt-progress');
      if (headerProgressPill) {
        headerProgressPill.textContent = typeof getHomeMonthlyProgressLabel === 'function'
          ? getHomeMonthlyProgressLabel(isKo)
          : (isKo ? '✨ Q.T. ›' : '✨ Q.T. ›');
        headerProgressPill.onclick = (e) => {
          e.stopPropagation();
          document.getElementById('qt-float-backdrop')?.classList.add('hidden');
          if (typeof openProgressModal === 'function') openProgressModal('calendar', { fromQt: true });
        };
      }
      const startBtn = document.getElementById('btn-start-living-life');
      if (startBtn) {
        startBtn.onclick = () => {
          document.getElementById('qt-float-backdrop')?.classList.add('hidden');
          openLivingLifePart(session, 0);
        };
      }
      slot.querySelectorAll('[data-ll-part]').forEach(btn => {
        btn.onclick = () => {
          document.getElementById('qt-float-backdrop')?.classList.add('hidden');
          openLivingLifePart(session, Number(btn.dataset.llPart));
        };
      });
      if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
    }

    function renderQtStepperBar(study) {
      const bar = document.getElementById('qt-stepper-bar');
      if (!bar) return;
      const sess = state.qtSession;
      if (!sess || !study || !sess.parts || !sess.parts.length) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        bar.onclick = null;
        return;
      }
      const isKo = state.lang === 'km';
      const curIdx = Math.max(0, sess.parts.findIndex(p => p.id === study.id));
      bar.classList.remove('hidden');
      if (typeof syncQtFloatBubble === 'function') syncQtFloatBubble();
      bar.innerHTML = `
        <div class="qt-stepper-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span>✦ ${escapeHtml(`${getQtPlanDisplayName(sess.plan, isKo)} Q.T. · ${sess.date}`)}</span>
          <div class="qt-stepper-plan-switch" role="tablist" aria-label="Switch Q.T. Plan">
            <button type="button" class="qt-stepper-plan-btn ${sess.plan === 'living_life' ? 'active' : ''}" data-qt-switch-plan="living_life">${isKo ? '📖 생명의 삶' : '📖 Living Life'}</button>
            <button type="button" class="qt-stepper-plan-btn ${sess.plan === 'maeil' ? 'active' : ''}" data-qt-switch-plan="maeil">${isKo ? '📅 매일성경' : '📅 Daily Bible'}</button>
          </div>
        </div>
        <div class="qt-stepper-title-row">
          <h1 class="qt-stepper-title">${escapeHtml(sess.refLabel || study.label)}${(isKo ? sess.titleKo : sess.titleEn) ? ` <span class="qt-stepper-qt-name" style="font-size:0.86rem;font-weight:500;color:var(--text-muted);">— ${escapeHtml(isKo ? sess.titleKo : sess.titleEn)}</span>` : ''}</h1>
          <p class="qt-stepper-sub hidden" id="qt-stepper-sub"></p>
        </div>
        ${sess.parts.length >= 1 ? `
        <div class="qt-stepper-actions">
          <div class="qt-plan-parts-row" style="margin-top:0;">
            ${sess.parts.map((p, idx) => `
              <button type="button" class="qt-part-chip ${p.id === study.id ? 'active' : ''}" data-qt-step="${idx}">
                ${escapeHtml(formatQtPartLabel(p, state.lang))}
              </button>
            `).join('')}
          </div>
        </div>` : ''}
      `;
      bar.onclick = async (e) => {
        const switchBtn = e.target.closest('[data-qt-switch-plan]');
        if (switchBtn) {
          e.preventDefault();
          const nextPlan = switchBtn.dataset.qtSwitchPlan;
          if (!nextPlan || (state.qtSession && state.qtSession.plan === nextPlan)) return;
          if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
          state.activeQtPlan = nextPlan;
          try { localStorage.setItem('bsfa_qt_plan', nextPlan); } catch (_) {}
          const catalog = await loadLanguageCatalog(state.lang);
          const nextSess = await resolveQtSession(nextPlan, catalog, getDailyQtDateKey());
          if (nextSess && nextSess.parts && nextSess.parts.length) {
            openLivingLifePart(nextSess, 0);
          } else {
            if (window.BSFA_Shell && typeof window.BSFA_Shell.setTab === 'function') window.BSFA_Shell.setTab('study');
            renderLibrary();
          }
          return;
        }
        const stepBtn = e.target.closest('[data-qt-step]');
        if (!stepBtn) return;
        e.preventDefault();
        const targetIdx = Number(stepBtn.dataset.qtStep);
        if (Number.isNaN(targetIdx) || !state.qtSession) return;
        if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
        openLivingLifePart(state.qtSession, targetIdx);
      };
    }

    function syncQtCompleteBox(study) {
      const box = document.getElementById('qt-complete-box');
      const inlineCard = document.getElementById('qt-inline-note-card');
      renderQtStepperBar(study);
      if (typeof syncStudyCompleteBox === 'function') syncStudyCompleteBox(study);
      if (!box) return;

      // Context-Aware Isolation: Q.T. UI shows ONLY when entered in Q.T. Phase (state.qtSession != null)!
      const sess = state.qtSession;
      const isQtPhase = !!(sess && study);
      box.classList.toggle('hidden', !isQtPhase);
      if (inlineCard) inlineCard.classList.add('hidden');
      if (!isQtPhase) return;

      const isKoInline = state.lang === 'km';
      const qtDateKey = sess.date || getDailyQtDateKey();
      const qtPlan = sess.plan || 'living_life';
      const savedText = getSavedTodayQtText(qtDateKey, qtPlan);
      const inTitle = document.getElementById('lbl-qt-inline-title');
      const inStatus = document.getElementById('lbl-qt-inline-status');
      const inHint = document.getElementById('lbl-qt-inline-hint');
      const inSaveBtn = document.getElementById('btn-qt-inline-save');
      const inTa = document.getElementById('qt-inline-textarea');
      if (inTitle) inTitle.textContent = isKoInline ? `📝 오늘의 ${getQtPlanDisplayName(qtPlan, true)} 묵상 노트 (${qtDateKey})` : `📝 ${getQtPlanDisplayName(qtPlan, false)} Q.T. Reflection (${qtDateKey})`;
      if (inStatus) inStatus.textContent = savedText.trim() ? (isKoInline ? '✓ 저장됨' : '✓ Saved') : (isKoInline ? '자동 저장' : 'Auto-save');
      if (inHint) inHint.textContent = isKoInline ? `오늘의 모든 ${getQtPlanDisplayName(qtPlan, true)} 본문에서 이어지며 Q.T. 나누기에 자동 포함됩니다 (개별 말씀 노트와 분리).` : 'Carries across all parts of today\'s Q.T. & auto-included when sharing (separate from regular notes).';
      if (inSaveBtn) inSaveBtn.textContent = isKoInline ? '✓ 노트 저장' : '✓ Save Note';
      if (inTa) {
        inTa.placeholder = isKoInline ? '말씀을 읽으며 받은 은혜, 적용, 기도를 바로 적어보세요...' : "Write your reflections and prayer as you read today's Q.T....";
        const ctxKey = `${qtPlan}_${qtDateKey}`;
        if (inTa.dataset.qtContext !== ctxKey) {
          inTa.dataset.qtContext = ctxKey;
          inTa.value = savedText || '';
          inTa.dataset.bsfaDirty = '';
        } else if (inTa.dataset.bsfaDirty !== '1' && savedText !== undefined && inTa.value !== savedText) {
          inTa.value = savedText;
        }
      }

      const isKo = state.lang === 'km';
      const done = isDailyQtDoneToday(qtPlan, qtDateKey);
      const titleEl = document.getElementById('lbl-qt-complete-title');
      const subEl = document.getElementById('lbl-qt-complete-sub');
      const btnEl = document.getElementById('btn-finish-qt');

      if (titleEl) titleEl.textContent = isKo ? `오늘의 ${getQtPlanDisplayName(sess.plan, true)} (${sess.refLabel})` : `Today's ${getQtPlanDisplayName(sess.plan, false)} (${sess.refLabel})`;
      if (subEl) {
        subEl.textContent = done
          ? (isKo ? `오늘의 ${getQtPlanDisplayName(sess.plan, true)} 묵상을 마쳤습니다. 언제든 다시 나누기를 보낼 수 있습니다.` : `You've completed today's ${getQtPlanDisplayName(sess.plan, false)} Q.T. Tap anytime to share.`)
          : (isKo ? `오늘의 ${getQtPlanDisplayName(sess.plan, true)} 본문과 기도를 마치셨나요?` : `Finished reading and praying through today's ${getQtPlanDisplayName(sess.plan, false)} Q.T.?`);
      }
      if (btnEl) {
        btnEl.classList.toggle('done', done);
        btnEl.textContent = done
          ? (isKo ? '✓ Q.T. 완료 / 나누기' : '✓ Q.T. Complete / Share')
          : (isKo ? '✓ 오늘의 Q.T. 마침' : "✓ Finish Today's Q.T.");
      }
    }

    function stripPassageNumberAndLabel(text) {
      let s = String(text || '').replace(/\s+/g, ' ').trim();
      // Remove leading "3)" / "3." / "③"
      s = s.replace(/^(?:[1-9]\s*[).\]:]|[①②③④⑤])\s*/, '').trim();
      // Remove leading label like "본문의 위치:" / "Position of This Chapter:" / "The Role of This Chapter:"
      s = s.replace(/^(?:본문의\s*위치|오늘\s*본문의\s*위치|구속사의\s*위치|본문\s*요약|Position\s+of\s+This\s+(?:Chapter|Passage)|(?:The\s+)?Role\s+of\s+This\s+(?:Chapter|Passage)|Focus\s+of\s+This\s+(?:Chapter|Passage)|Context\s+of\s+(?:the|This)\s+(?:Text|Passage|Chapter))\s*[:\-—]\s*/i, '').trim();
      return s;
    }

    function truncateCleanSummary(raw, maxLen) {
      const s = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!s) return '';
      if (!maxLen || s.length <= maxLen) return s;
      const slice = s.slice(0, maxLen);
      const sentEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('다.'), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
      if (sentEnd >= 45) {
        return slice.slice(0, sentEnd + (slice.slice(sentEnd, sentEnd + 2) === '다.' ? 2 : 1)).trim();
      }
      const wordEnd = slice.lastIndexOf(' ');
      return (wordEnd > 40 ? slice.slice(0, wordEnd) : slice).trim() + '…';
    }

    function extractPassagePositionSummary(rawHtml, maxLen = 240) {
      if (!rawHtml) return '';
      const body = sanitizeHtml(rawHtml);
      let inNarrative = false;
      const narrativeNodes = [];

      for (const node of [...body.childNodes]) {
        if (node.nodeType !== 1) continue;
        const tag = node.tagName.toLowerCase();
        const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
        if (node.hasAttribute('data-bsfa-leader-split') || (/^h[1-4]$/.test(tag) && /리더용\s*해설|리더\s*해설|Leader'?s?\s*(Commentary|Guide|Answers?)/i.test(txt))) break;
        if (/^h[1-4]$/.test(tag)) {
          if (/서사\s*연결|narrative\s*connection|narrative|연결|흐름|배경|요약|개요/i.test(txt)) {
            inNarrative = true;
          } else if (inNarrative) {
            break;
          }
          continue;
        }
        if (inNarrative && txt) narrativeNodes.push(node);
      }

      // Case A: <ol><li>...</li></ol> inside Narrative Connection (3rd item or matching label)
      for (const node of narrativeNodes) {
        if (node.tagName.toLowerCase() === 'ol' || node.tagName.toLowerCase() === 'ul') {
          const lis = [...node.querySelectorAll(':scope > li')].map(li => (li.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
          const labeled = lis.find(t => /본문의\s*위치|Position\s+of\s+This|Role\s+of\s+This|Focus\s+of\s+This/i.test(t));
          if (labeled) return truncateCleanSummary(stripPassageNumberAndLabel(labeled), maxLen);
          if (lis.length >= 3) return truncateCleanSummary(stripPassageNumberAndLabel(lis[2]), maxLen);
        }
      }

      // Case B: Inline "1) ... 2) ... 3) ..." inside <p> or multiple <p> blocks
      const combined = narrativeNodes.map(n => (n.textContent || '').trim()).filter(Boolean).join('\n');
      if (combined) {
        const m3 = combined.match(/(?:^|[\n\r\s])3\s*[).]\s*([\s\S]+?)(?=(?:[\n\r]+\s*4\s*[).]|$))/);
        if (m3 && m3[1]) {
          const cleaned = stripPassageNumberAndLabel(m3[1]);
          if (cleaned) return truncateCleanSummary(cleaned, maxLen);
        }
        const mLabel = combined.match(/(?:본문의\s*위치|Position\s+of\s+This\s+(?:Chapter|Passage)|(?:The\s+)?Role\s+of\s+This\s+(?:Chapter|Passage))\s*[:\-—]\s*([\s\S]+?)(?=(?:[\n\r]+\s*[4-9]\s*[).]|$))/i);
        if (mLabel && mLabel[1]) {
          const cleaned = stripPassageNumberAndLabel(mLabel[1]);
          if (cleaned) return truncateCleanSummary(cleaned, maxLen);
        }
      }

      return '';
    }

    function extractBriefStudySummary(rawHtml, maxLen = 175) {
      if (!rawHtml) return '';
      const body = sanitizeHtml(rawHtml);
      let sectionKind = 'intro';
      const buckets = { narrative: [], general: [], fallback: [] };

      for (const node of [...body.childNodes]) {
        if (node.nodeType !== 1) continue;
        const tag = node.tagName.toLowerCase();
        const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
        if (node.hasAttribute('data-bsfa-leader-split') || (/^h[1-4]$/.test(tag) && /리더용\s*해설|리더\s*해설|Leader'?s?\s*(Commentary|Guide|Answers?)/i.test(txt))) break;
        if (tag === 'hr') continue;

        if (/^h[1-4]$/.test(tag)) {
          if (/narrative|summary|context|overview|background|연결|흐름|배경|요약|개요/i.test(txt)) sectionKind = 'narrative';
          else if (/prayer|기도/i.test(txt)) sectionKind = 'prayer';
          else if (/question|질문|critical|thinking|적용|생각/i.test(txt)) sectionKind = 'questions';
          else sectionKind = 'general';
          continue;
        }

        if (!txt || txt.length < 18) continue;
        if (sectionKind === 'narrative') buckets.narrative.push(txt);
        else if (sectionKind === 'general' || sectionKind === 'intro') buckets.general.push(txt);
        else if (sectionKind !== 'prayer') buckets.fallback.push(txt);
      }

      const raw = (buckets.narrative[0] || buckets.general[0] || buckets.fallback[0] || '').trim();
      if (!raw) return '';
      if (raw.length <= maxLen) return raw;

      const slice = raw.slice(0, maxLen);
      const sentEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('다.'), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
      if (sentEnd >= 45) {
        return slice.slice(0, sentEnd + (slice.slice(sentEnd, sentEnd + 2) === '다.' ? 2 : 1)).trim();
      }
      const wordEnd = slice.lastIndexOf(' ');
      return (wordEnd > 40 ? slice.slice(0, wordEnd) : slice).trim() + '…';
    }

    const liveQtDraftCache = {};

    function getQtNoteRecordId(plan, dateKey) {
      return `qt_${plan || 'living_life'}_${dateKey || getDailyQtDateKey()}`;
    }

    function syncAllQtTextareas(textValue, sourceEl) {
      ['qt-inline-textarea', 'qt-today-textarea', 'qt-blessing-textarea'].forEach(id => {
        const el = document.getElementById(id);
        if (el && el !== sourceEl) {
          if (el.value !== textValue) el.value = textValue;
          el.dataset.bsfaDirty = '';
        }
      });
    }

    window.__bsfaSyncQtDraftCache = function(plan, dateKey, textValue) {
      const p = plan || getActiveQtPlan();
      const d = dateKey || getDailyQtDateKey();
      liveQtDraftCache[`${p}_${d}`] = String(textValue == null ? '' : textValue);
    };

    function saveTodayQtTextImmediate(textValue, dateKeyOverride, sourceEl, planOverride) {
      const sess = state.qtSession;
      const plan = planOverride || (sess && sess.plan) || getActiveQtPlan();
      const dateKey = dateKeyOverride || (sess && sess.date) || getDailyQtDateKey();
      const val = String(textValue == null ? '' : textValue);
      const cacheKey = `${plan}_${dateKey}`;
      liveQtDraftCache[cacheKey] = val;
      syncAllQtTextareas(val, sourceEl);

      if (typeof loadNotesV2 === 'function' && typeof upsertNoteV2 === 'function') {
        const v2 = loadNotesV2();
        const nid = getQtNoteRecordId(plan, dateKey);
        const prev = v2.notes.find(n => n.id === nid) || {};
        const primaryStudy = (sess && sess.parts && sess.parts[0]) || state.currentStudy;
        const anchor = primaryStudy ? extractScriptureAnchor(primaryStudy) : {};
        upsertNoteV2({
          id: nid,
          type: 'qt',
          plan,
          date: dateKey,
          studyId: (primaryStudy && primaryStudy.id) || prev.studyId || null,
          studyIds: (sess && sess.parts ? sess.parts.map(p => p.id) : prev.studyIds) || [],
          bookOrder: anchor.bookOrder || prev.bookOrder || null,
          chapter: anchor.chapter || prev.chapter || null,
          verseRange: (sess && sess.refLabel) || anchor.verseRange || prev.verseRange || '',
          title: (sess && sess.refLabel) || prev.title || (primaryStudy && primaryStudy.label) || dateKey,
          text: val,
          completedAt: prev.completedAt || (isDailyQtDoneToday(plan, dateKey) ? new Date().toISOString() : null),
          updatedAt: new Date().toISOString()
        });
      }

      const isKo = state.lang === 'km';
      const inStatus = document.getElementById('lbl-qt-inline-status');
      if (inStatus) inStatus.textContent = isKo ? '✓ 저장됨' : '✓ Saved';
      const savedBadge = document.getElementById('lbl-notes-saved');
      if (savedBadge) savedBadge.textContent = isKo ? '저장됨' : 'Saved';
    }

    function getSavedTodayQtText(dateKeyOverride, planOverride) {
      const sess = state.qtSession;
      const plan = planOverride || (sess && sess.plan) || getActiveQtPlan();
      const dateKey = dateKeyOverride || (sess && sess.date) || getDailyQtDateKey();
      const cacheKey = `${plan}_${dateKey}`;
      if (typeof loadNotesV2 === 'function') {
        const v2 = loadNotesV2();
        const exact = v2.notes.find(n => n.id === getQtNoteRecordId(plan, dateKey));
        if (exact && String(exact.text || '').trim()) return exact.text;
        const fallback = v2.notes
          .filter(n => n.type === 'qt' && n.date === dateKey && (!n.plan || n.plan === plan) && String(n.text || '').trim())
          .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0];
        if (fallback && fallback.text) return fallback.text;
      }
      return liveQtDraftCache[cacheKey] || '';
    }

    function collectBestCurrentQtText(dateKeyOverride, planOverride) {
      const sess = state.qtSession;
      const activePlan = (sess && sess.plan) || getActiveQtPlan();
      const activeDateKey = (sess && sess.date) || getDailyQtDateKey();
      const plan = planOverride || activePlan;
      const dateKey = dateKeyOverride || activeDateKey;
      const stored = getSavedTodayQtText(dateKey, plan);
      const isActiveContext = (plan === activePlan && dateKey === activeDateKey);
      if (!isActiveContext) return stored || '';

      const isElVisible = (el) => !!(el && !el.classList.contains('hidden') && !el.closest('.hidden') && el.offsetParent !== null);
      const detailEl = document.getElementById('notes-detail-textarea');
      const detailMatchesQt = !!(
        detailEl &&
        isElVisible(detailEl) &&
        detailEl.dataset.bsfaNoteType === 'qt' &&
        (!detailEl.dataset.bsfaNoteDate || detailEl.dataset.bsfaNoteDate === dateKey) &&
        (!detailEl.dataset.bsfaNotePlan || detailEl.dataset.bsfaNotePlan === plan)
      );
      const inEl = document.getElementById('qt-inline-textarea');
      const drEl = document.getElementById('qt-today-textarea');
      const mdEl = document.getElementById('qt-blessing-textarea');
      const mdVisible = isElVisible(mdEl);
      const inVisible = isElVisible(inEl);
      const drVisible = isElVisible(drEl);
      const candidates = mdVisible
        ? [mdEl.value, detailMatchesQt ? detailEl.value : '', inVisible ? inEl.value : '', drVisible ? drEl.value : '', stored]
        : [detailMatchesQt ? detailEl.value : '', inVisible ? inEl.value : '', drVisible ? drEl.value : '', stored];
      return candidates.find(v => String(v || '').trim().length > 0) || stored || '';
    }

    async function buildTodayQtShareText(dateKeyOverride, planOverride) {
      const sess = state.qtSession;
      const plan = planOverride || (sess && sess.plan) || getActiveQtPlan();
      const dateKey = dateKeyOverride || (sess && sess.date) || getDailyQtDateKey();
      const isKo = state.lang === 'km';

      const liveText = collectBestCurrentQtText(dateKey, plan);
      if (liveText && liveText !== getSavedTodayQtText(dateKey, plan)) {
        saveTodayQtTextImmediate(liveText, dateKey, null, plan);
      }

      const v2 = typeof loadNotesV2 === 'function' ? loadNotesV2() : { notes: [] };
      const entry = v2.notes.find(n => n.id === getQtNoteRecordId(plan, dateKey))
        || v2.notes.find(n => n.type === 'qt' && n.date === dateKey)
        || {};

      const primaryStudy = (sess && sess.parts && sess.parts[0]) || state.currentStudy;
      const studyId = entry.studyId || (primaryStudy && primaryStudy.id) || '';
      const title = (sess && sess.refLabel) || entry.title || (primaryStudy && primaryStudy.label) || '';
      const qtNote = (liveText || getSavedTodayQtText(dateKey, plan) || entry.text || '').trim();
      const baseUrl = window.location.origin + window.location.pathname;
      const shareUrl = studyId
        ? `${baseUrl}?id=${encodeURIComponent(studyId)}&qt=${encodeURIComponent(plan)}&qdate=${encodeURIComponent(dateKey)}`
        : baseUrl;

      let briefSummary = '';
      if (studyId) {
        try {
          let rawHtml = state.studyCache && state.studyCache.get(studyId);
          if (!rawHtml) {
            rawHtml = await fetchStudyHtml(primaryStudy || { id: studyId, label: title });
          }
          briefSummary = extractBriefStudySummary(rawHtml);
        } catch (_) {}
      }

      const planName = plan === 'maeil'
        ? (isKo ? '매일성경' : 'Daily Bible')
        : (isKo ? '생명의 삶' : 'Living Life');
      const lines = [`✦ ${planName} Q.T. (${dateKey})`];
      if (title) lines.push(`📖 ${title}`);
      if (briefSummary) lines.push('', isKo ? '💡 본문 요약' : '💡 Summary', briefSummary);
      if (qtNote) lines.push('', isKo ? '📝 나의 묵상' : '📝 My Reflection', qtNote);
      lines.push('', `🔗 ${shareUrl}`);
      return { text: lines.join('\n'), url: shareUrl, hasNote: !!qtNote, hasSummary: !!briefSummary };
    }

    function cleanNoteBodyForCombine(rawText) {
      const raw = String(rawText || '').replace(/\r\n/g, '\n').trim();
      if (!raw) return '';
      const lines = raw.split('\n');
      const kept = [];
      const isBoilerplateMeta = (l) => /^(?:📅\s*날짜|📖\s*본문|📅\s*Date|📖\s*Passage)\s*:/i.test(l.trim());
      const isTemplateHeading = (l) => /^(?:✨\s*와닿은\s*말씀|🙏\s*적용\s*및\s*기도|📝\s*핵심\s*정리\s*\/\s*배운\s*점|🙏\s*삶에\s*적용하기|✨\s*Key\s*Verse|🙏\s*Application|📝\s*Key\s*Takeaways)\s*:?\s*$/i.test(l.trim());

      for (let i = 0; i < lines.length; i++) {
        const cur = lines[i];
        if (isBoilerplateMeta(cur)) continue;
        if (isTemplateHeading(cur)) {
          // Keep heading only if followed by non-empty non-heading content before next heading
          let hasBody = false;
          for (let j = i + 1; j < lines.length; j++) {
            const nxt = lines[j].trim();
            if (!nxt) continue;
            if (isTemplateHeading(nxt) || isBoilerplateMeta(nxt)) break;
            hasBody = true;
            break;
          }
          if (!hasBody) continue;
        }
        kept.push(cur);
      }
      return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function collectAllNotesForQtSession(dateKeyOverride, planOverride) {
      const sess = state.qtSession;
      const plan = planOverride || (sess && sess.plan) || getActiveQtPlan();
      const dateKey = dateKeyOverride || (sess && sess.date) || getDailyQtDateKey();
      const isKo = state.lang === 'km';
      const v2 = typeof loadNotesV2 === 'function' ? loadNotesV2() : { notes: [] };
      const allNotes = Array.isArray(v2.notes) ? v2.notes : [];

      const items = [];
      const seenIds = new Set();

      // 1) Primary Q.T. reflection note (plus live draft cache)
      const qtRecId = getQtNoteRecordId(plan, dateKey);
      const liveText = collectBestCurrentQtText(dateKey, plan);
      const qtEntry = allNotes.find(n => n.id === qtRecId)
        || allNotes.find(n => n.type === 'qt' && n.date === dateKey && (!(n.plan || n.qtPlan) || (n.plan || n.qtPlan) === plan));
      const qtRaw = (liveText || (qtEntry && qtEntry.text) || '').trim();
      const qtClean = cleanNoteBodyForCombine(qtRaw);
      if (qtClean) {
        const recId = (qtEntry && qtEntry.id) || qtRecId;
        seenIds.add(recId);
        items.push({
          id: recId,
          studyId: (qtEntry && qtEntry.studyId) || '',
          label: isKo ? 'Q.T. 전체 묵상' : 'Q.T. Reflection',
          text: qtClean,
          isQtRecord: true
        });
      }

      // 2) Additional Q.T. notes written for the same date & plan
      allNotes.forEach(n => {
        if (!n || seenIds.has(n.id)) return;
        if (n.type === 'qt' && n.date === dateKey && (!(n.plan || n.qtPlan) || (n.plan || n.qtPlan) === plan)) {
          const cleaned = cleanNoteBodyForCombine(n.text);
          if (cleaned) {
            seenIds.add(n.id);
            items.push({
              id: n.id,
              studyId: n.studyId || '',
              label: n.title || (isKo ? 'Q.T. 노트' : 'Q.T. Note'),
              text: cleaned,
              isQtRecord: true
            });
          }
        }
      });

      // 3) Study notes attached to each part of the active Q.T. session (in exact part order)
      const parts = (sess && Array.isArray(sess.parts)) ? sess.parts : [];
      parts.forEach(part => {
        if (!part || !part.id) return;
        const matchingStudyNotes = allNotes.filter(n => n && !seenIds.has(n.id) && n.studyId === part.id);
        matchingStudyNotes.forEach(n => {
          const cleaned = cleanNoteBodyForCombine(n.text);
          if (cleaned) {
            seenIds.add(n.id);
            items.push({
              id: n.id,
              studyId: part.id,
              label: formatQtPartLabel(part, state.lang) || n.title || part.label || '',
              text: cleaned,
              isQtRecord: false
            });
          }
        });
      });

      const refLabel = (sess && sess.refLabel) || (qtEntry && qtEntry.title) || (parts[0] && parts[0].label) || '';
      const qtTitle = isKo
        ? ((sess && (sess.titleKo || sess.titleEn)) || '')
        : ((sess && (sess.titleEn || sess.titleKo)) || '');

      return {
        items,
        totalCount: items.length,
        session: sess,
        plan,
        dateKey,
        refLabel,
        qtTitle,
        partIds: new Set(parts.map(p => p && p.id).filter(Boolean))
      };
    }

    function askCombineQtShareChoice(noteCount, isKo) {
      return new Promise(resolve => {
        let backdrop = document.getElementById('bsfa-qt-combine-modal');
        if (backdrop) backdrop.remove();

        backdrop = document.createElement('div');
        backdrop.id = 'bsfa-qt-combine-modal';
        backdrop.className = 'bsfa-qt-combine-backdrop';
        backdrop.innerHTML = `
          <div class="bsfa-qt-combine-card" role="dialog" aria-modal="true">
            <h3 class="bsfa-qt-combine-title">${isKo ? '✦ 오늘의 Q.T. 노트 합치기' : '✦ Combine Today\'s Q.T. Notes?'}</h3>
            <p class="bsfa-qt-combine-desc">${isKo
              ? `오늘의 Q.T.에 연결된 노트가 <strong>${noteCount}개</strong> 있습니다. 하나의 Q.T. 나눔으로 합쳐서 공유할까요?`
              : `You have <strong>${noteCount} notes</strong> across today\'s Q.T. studies. Combine them into one shared reflection?`
            }</p>
            <div class="bsfa-qt-combine-actions">
              <button type="button" class="bsfa-qt-combine-btn primary" data-choice="combine">${isKo ? '✨ 하나로 합쳐서 공유' : '✨ Combine & Share'}</button>
              <button type="button" class="bsfa-qt-combine-btn secondary" data-choice="single">${isKo ? '이 노트만 공유' : 'This Note Only'}</button>
              <button type="button" class="bsfa-qt-combine-btn ghost" data-choice="cancel">${isKo ? '취소' : 'Cancel'}</button>
            </div>
          </div>
        `;

        const done = (val) => {
          backdrop.remove();
          resolve(val);
        };
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) done('cancel');
        });
        backdrop.querySelectorAll('[data-choice]').forEach(btn => {
          btn.addEventListener('click', () => done(btn.getAttribute('data-choice')));
        });
        document.body.appendChild(backdrop);
      });
    }

    function buildCombinedQtShareText(dateKeyOverride, planOverride) {
      const collected = collectAllNotesForQtSession(dateKeyOverride, planOverride);
      const isKo = state.lang === 'km';
      const planName = collected.plan === 'maeil'
        ? (isKo ? '매일성경' : 'Daily Bible')
        : (isKo ? '생명의 삶' : 'Living Life');

      const primaryStudy = (collected.session && collected.session.parts && collected.session.parts[0]) || state.currentStudy;
      const studyId = (primaryStudy && primaryStudy.id) || (collected.items[0] && collected.items[0].studyId) || '';
      const baseUrl = window.location.origin + window.location.pathname;
      const shareUrl = studyId
        ? `${baseUrl}?id=${encodeURIComponent(studyId)}&qt=${encodeURIComponent(collected.plan)}&qdate=${encodeURIComponent(collected.dateKey)}`
        : baseUrl;

      const lines = [`✦ ${planName} Q.T. (${collected.dateKey})`];
      const headerTitle = [collected.refLabel, collected.qtTitle].filter(Boolean).join(' — ');
      if (headerTitle) lines.push(`📖 ${headerTitle}`);

      if (collected.items.length) {
        lines.push('', isKo ? '📝 나의 묵상' : '📝 My Reflection');
        collected.items.forEach((item, idx) => {
          if (collected.items.length > 1 && item.label) {
            lines.push(`${idx > 0 ? '\n' : ''}▸ ${item.label}`);
          }
          lines.push(item.text);
        });
      }
      lines.push('', `🔗 ${shareUrl}`);
      return { text: lines.join('\n'), url: shareUrl, count: collected.items.length };
    }

    async function shareTextWithFallback(text, koToast, enToast) {
      const isKo = state.lang === 'km';
      if (navigator.share) {
        try {
          await navigator.share({ text });
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast(isKo ? (koToast || '공유 내용이 복사되었습니다.') : (enToast || 'Copied for sharing.'));
        return true;
      } catch (_) {
        showToast(isKo ? '복사에 실패했습니다.' : 'Could not copy.');
        return false;
      }
    }

    async function shareTodayQt(dateKeyOverride, planOverride) {
      const isKo = state.lang === 'km';
      const collected = collectAllNotesForQtSession(dateKeyOverride, planOverride);
      if (collected.totalCount >= 2) {
        const choice = await askCombineQtShareChoice(collected.totalCount, isKo);
        if (choice === 'cancel') return;
        if (choice === 'combine') {
          const combined = buildCombinedQtShareText(dateKeyOverride, planOverride);
          await shareTextWithFallback(
            combined.text,
            '✓ 오늘의 Q.T. 노트를 하나로 합쳐 복사했습니다.',
            '✓ Combined Q.T. reflection copied.'
          );
          return;
        }
      }
      const payload = await buildTodayQtShareText(dateKeyOverride, planOverride);
      await shareTextWithFallback(
        payload.text,
        'Q.T. 나눔 내용이 복사되었습니다.',
        'Q.T. reflection copied for sharing.'
      );
    }

    window.__bsfaQtShare = {
      collectAllNotesForQtSession,
      askCombineQtShareChoice,
      buildCombinedQtShareText,
      extractPassagePositionSummary,
      shareTextWithFallback
    };

    (function initQtBlessingModal() {
      const modal = document.getElementById('qt-blessing-modal');
      const verseEl = document.getElementById('lbl-qt-blessing-verse');
      const refEl = document.getElementById('lbl-qt-blessing-ref');
      const noteEl = document.getElementById('lbl-qt-blessing-note');
      const noteLabelEl = document.getElementById('lbl-qt-blessing-note-label');
      const modalTa = document.getElementById('qt-blessing-textarea');
      const previewEl = document.getElementById('qt-blessing-preview');
      const toggleEditBtn = document.getElementById('btn-toggle-blessing-edit');
      const pullPassageBtn = document.getElementById('btn-pull-passage-to-qt');
      const shareBtn = document.getElementById('btn-share-qt-blessing');
      const closeBtn = document.getElementById('btn-close-qt-blessing');
      const finishBtn = document.getElementById('btn-finish-qt');

      function showBlessing() {
        const isKo = state.lang === 'km';
        const sess = state.qtSession;
        const plan = (sess && sess.plan) || getActiveQtPlan();
        const todayKey = (sess && sess.date) || getDailyQtDateKey();
        const qtText = collectBestCurrentQtText(todayKey, plan);

        if (verseEl) {
          verseEl.textContent = isKo
            ? '“잘하였도다 착하고 충성된 종아”'
            : '“Well done, good and faithful servant.”';
          verseEl.style.fontFamily = isKo ? 'var(--font-serif-ko)' : 'var(--font-serif-en)';
        }
        if (refEl) refEl.textContent = isKo ? '마태복음 25장 21절' : 'Matthew 25:21';
        if (noteEl) {
          noteEl.textContent = isKo
            ? '오늘도 생명의 말씀 앞에 멈춰 선 귀한 발걸음을 주께서 기뻐하십니다.'
            : "Thank you for pausing to spend quiet time in God's Word today.";
        }
        if (noteLabelEl) {
          noteLabelEl.textContent = isKo
            ? '📝 나의 Q.T. 묵상 (나누기에 자동 포함)'
            : '📝 My Q.T. Reflection (included when sharing)';
        }
        if (modalTa) {
          modalTa.placeholder = isKo ? '오늘 말씀에서 받은 은혜나 기도를 짧게 적어보세요...' : 'Write a brief reflection or prayer to share...';
          modalTa.value = qtText;
        }
        if (previewEl && modalTa) {
          const hasText = !!qtText.trim();
          previewEl.textContent = hasText
            ? qtText.trim()
            : (isKo ? '(작성된 Q.T. 묵상이 아직 없습니다. 수정 버튼을 눌러 바로 적을 수 있어요.)' : '(No Q.T. reflection written yet. Tap Edit to add one.)');
          previewEl.style.color = hasText ? 'var(--text)' : 'var(--text-muted)';
          previewEl.classList.remove('hidden');
          modalTa.classList.add('hidden');
          if (toggleEditBtn) toggleEditBtn.textContent = isKo ? '✏️ 수정' : '✏️ Edit';
        }
        if (pullPassageBtn) {
          const store = typeof loadNotesStore === 'function' ? loadNotesStore() : { passages: {} };
          const sid = (state.currentStudy && state.currentStudy.id) || '';
          const regText = (sid && store.passages && store.passages[sid] && store.passages[sid].text || '').trim();
          const showPull = !qtText.trim() && !!regText;
          pullPassageBtn.classList.toggle('hidden', !showPull);
          pullPassageBtn.textContent = isKo ? '📋 이 본문의 일반 노트에서 가져오기' : '📋 Pull my regular note from this passage';
        }
        if (shareBtn) shareBtn.textContent = isKo ? '↗ Q.T. 나누기' : '↗ Share Q.T.';
        if (closeBtn) closeBtn.textContent = isKo ? '아멘' : 'Amen';
        if (modal) {
          const wasHidden = modal.classList.contains('hidden');
          modal.classList.remove('hidden');
          if (wasHidden && typeof window.bsfaPushOverlay === 'function') window.bsfaPushOverlay('qt-blessing');
        }
      }

      if (toggleEditBtn && modalTa && previewEl) {
        toggleEditBtn.addEventListener('click', () => {
          const isEditing = !modalTa.classList.contains('hidden');
          const isKo = state.lang === 'km';
          if (isEditing) {
            saveTodayQtTextImmediate(modalTa.value, null, modalTa);
            const hasText = !!modalTa.value.trim();
            previewEl.textContent = hasText
              ? modalTa.value.trim()
              : (isKo ? '(작성된 Q.T. 묵상이 아직 없습니다. 수정 버튼을 눌러 바로 적을 수 있어요.)' : '(No Q.T. reflection written yet. Tap Edit to add one.)');
            previewEl.style.color = hasText ? 'var(--text)' : 'var(--text-muted)';
            modalTa.classList.add('hidden');
            previewEl.classList.remove('hidden');
            toggleEditBtn.textContent = isKo ? '✏️ 수정' : '✏️ Edit';
          } else {
            previewEl.classList.add('hidden');
            modalTa.classList.remove('hidden');
            modalTa.focus();
            toggleEditBtn.textContent = isKo ? '✓ 완료' : '✓ Done';
          }
        });
      }

      if (pullPassageBtn) {
        pullPassageBtn.addEventListener('click', () => {
          const store = typeof loadNotesStore === 'function' ? loadNotesStore() : { passages: {} };
          const sid = (state.currentStudy && state.currentStudy.id) || '';
          const regText = (sid && store.passages && store.passages[sid] && store.passages[sid].text || '').trim();
          if (regText && modalTa) {
            modalTa.value = regText;
            saveTodayQtTextImmediate(regText, null, modalTa);
            if (previewEl) {
              previewEl.textContent = regText;
              previewEl.style.color = 'var(--text)';
            }
            pullPassageBtn.classList.add('hidden');
            showToast(state.lang === 'km' ? '✓ Q.T. 묵상 노트로 가져왔습니다.' : '✓ Copied into your Q.T. reflection.');
          }
        });
      }

      if (modalTa) {
        const flushModalTa = () => {
          saveTodayQtTextImmediate(modalTa.value, null, modalTa);
          if (previewEl) {
            previewEl.textContent = modalTa.value.trim();
            previewEl.style.color = 'var(--text)';
          }
        };
        ['input', 'compositionend', 'change', 'blur'].forEach(ev => modalTa.addEventListener(ev, flushModalTa));
      }

      const inlineTa = document.getElementById('qt-inline-textarea');
      const inlineSaveBtn = document.getElementById('btn-qt-inline-save');
      if (inlineTa) {
        const markAndFlushInlineTa = () => {
          inlineTa.dataset.bsfaDirty = '1';
          saveTodayQtTextImmediate(inlineTa.value, null, inlineTa);
          inlineTa.dataset.bsfaDirty = '';
        };
        ['input', 'compositionend', 'change'].forEach(ev => inlineTa.addEventListener(ev, markAndFlushInlineTa));
        inlineTa.addEventListener('blur', () => {
          if (inlineTa.dataset.bsfaDirty === '1') {
            saveTodayQtTextImmediate(inlineTa.value, null, inlineTa);
            inlineTa.dataset.bsfaDirty = '';
          }
        });
      }
      if (inlineSaveBtn && inlineTa) {
        inlineSaveBtn.addEventListener('click', () => {
          saveTodayQtTextImmediate(inlineTa.value, null, inlineTa);
          showToast(state.lang === 'km' ? '✓ 오늘의 Q.T. 묵상 노트가 저장되었습니다.' : "✓ Today's Q.T. note saved.");
        });
      }

      if (finishBtn) {
        finishBtn.addEventListener('click', () => {
          if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
          const sess = state.qtSession;
          const plan = (sess && sess.plan) || getActiveQtPlan();
          const todayKey = (sess && sess.date) || getDailyQtDateKey();
          const preservedText = collectBestCurrentQtText(todayKey, plan);
          if (preservedText) {
            saveTodayQtTextImmediate(preservedText, todayKey, null, plan);
          }
          try { localStorage.setItem(getQtDoneStorageKey(plan), todayKey); } catch (_) {}
          if (typeof recordQtDateDone === 'function') recordQtDateDone(plan, todayKey);
          if (typeof upsertNoteV2 === 'function') {
            const primaryStudy = (sess && sess.parts && sess.parts[0]) || state.currentStudy;
            const anchor = primaryStudy ? extractScriptureAnchor(primaryStudy) : {};
            const nid = getQtNoteRecordId(plan, todayKey);
            const v2 = loadNotesV2();
            const matchingNonEmpty = v2.notes
              .filter(n => n.type === 'qt' && n.date === todayKey && (n.plan === plan || (!n.plan && plan === 'living_life')) && String(n.text || '').trim())
              .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0];
            const existing = v2.notes.find(n => n.id === nid) || matchingNonEmpty || {};
            const bestText = preservedText || (matchingNonEmpty && matchingNonEmpty.text) || existing.text || '';
            upsertNoteV2({
              id: nid,
              type: 'qt',
              plan,
              date: todayKey,
              studyId: (primaryStudy && primaryStudy.id) || existing.studyId || null,
              studyIds: (sess && sess.parts ? sess.parts.map(p => p.id) : existing.studyIds) || [],
              bookOrder: anchor.bookOrder || existing.bookOrder || null,
              chapter: anchor.chapter || existing.chapter || null,
              verseRange: (sess && sess.refLabel) || anchor.verseRange || existing.verseRange || '',
              title: (sess && sess.refLabel) || existing.title || (primaryStudy && primaryStudy.label) || todayKey,
              text: bestText,
              completedAt: existing.completedAt || new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
          }
          if (state.currentStudy) syncQtCompleteBox(state.currentStudy);
          showBlessing();
        });
      }

      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          const sess = state.qtSession;
          const plan = (sess && sess.plan) || getActiveQtPlan();
          const todayKey = (sess && sess.date) || getDailyQtDateKey();
          const latestText = collectBestCurrentQtText(todayKey, plan);
          if (latestText) {
            saveTodayQtTextImmediate(latestText, todayKey, null, plan);
          }
          shareTodayQt();
        });
      }

      const closeModal = (fromPopstate) => {
        if (!modal || modal.classList.contains('hidden')) return;
        modal.classList.add('hidden');
        if (typeof window.bsfaPopOverlayIfTop === 'function') window.bsfaPopOverlayIfTop('qt-blessing', fromPopstate);
      };
      if (closeBtn) closeBtn.addEventListener('click', () => closeModal(false));
      if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(false); });
      window.openQtBlessingModal = showBlessing;
      window.closeQtBlessingModal = closeModal;
    })();

