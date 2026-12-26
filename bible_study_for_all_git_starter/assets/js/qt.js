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
      const normalizedRanges = Array.isArray(entry.ranges) && entry.ranges.length
        ? entry.ranges.map(r => ({ chapter: Number(r.chapter || 1), start: Number(r.start || 1), end: Number(r.end || 999) }))
        : [{ chapter: Number(entry.chapter || 1), start: 1, end: 999 }];
      return {
        plan: targetPlan,
        date: entry.date || dateKey,
        bookOrder: Number(entry.bookOrder || 0),
        ranges: normalizedRanges,
        refLabel: isKo ? (entry.refKo || entry.refEn) : (entry.refEn || entry.refKo),
        titleKo: entry.titleKo || '',
        titleEn: entry.titleEn || '',
        sourceUrl: entry.sourceUrl || (targetPlan === 'maeil' ? 'https://sum.su.or.kr:8888/bible/today' : 'https://www.duranno.com/qt/view/bible.asp'),
        isFallback: !!catData.isFallback,
        matchType: matched.matchType,
        unified: matched.parts.length >= 2,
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

    function qtRangesOverlap(refs, qtRanges) {
      if (!Array.isArray(refs) || !refs.length || !Array.isArray(qtRanges) || !qtRanges.length) return false;
      return refs.some(ref => qtRanges.some(qr =>
        Number(qr.chapter) === Number(ref.ch) &&
        Number(ref.startV) <= Number(qr.end) &&
        Number(ref.endV || ref.startV) >= Number(qr.start)
      ));
    }

    function isStudyFullyInsideQtRanges(study, qtRanges) {
      if (!study || !Array.isArray(qtRanges) || !qtRanges.length) return false;
      const tup = parseVerseTuple(study);
      const sCh = tup[1] || Number(study.chapter || 0);
      const sStart = tup[2] || 1;
      const sEnd = tup[3] || sStart;
      return qtRanges.some(qr => Number(qr.chapter) === sCh && sStart >= Number(qr.start) && sEnd <= Number(qr.end));
    }

    function stripLeadingQNumHtml(htmlStr) {
      let s = String(htmlStr || '').trim();
      // Strip leading "1. " or "<strong>1. " or "Q1. " cleanly
      s = s.replace(/^(<(?:strong|b)[^>]*>\s*)(?:Q\s*)?\d+\s*[.)\]:]\s*/i, '$1');
      s = s.replace(/^(?:Q\s*)?\d+\s*[.)\]:]\s*/i, '');
      return s.trim();
    }

    function extractQuestionsFromCard(cardEl, baseCh, leaderBucketMap, isThinking) {
      const items = [];
      if (!cardEl) return items;
      const els = cardEl.querySelectorAll('li, p');
      let seqIdx = 0;
      els.forEach(el => {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (el.tagName === 'P' && el.closest('li')) return;
        if (txt.length < 10) return;
        const mQNum = txt.match(/^(?:Q\s*)?(\d+)\s*[.)\]:]/i);
        const tagLower = el.tagName.toLowerCase();
        if (!mQNum && tagLower === 'p') return;
        if (!mQNum && tagLower === 'li' && el.parentElement && el.parentElement.tagName.toLowerCase() === 'ul') return;
        seqIdx += 1;
        const qNum = mQNum ? parseInt(mQNum[1], 10) : seqIdx;

        let refs = [];
        if (typeof extractVersesFromText === 'function') {
          const leadStrong = el.querySelector(':scope > strong, :scope > b');
          if (leadStrong) {
            const strongParens = (leadStrong.textContent || '').match(/\([^()]+\)/g);
            if (strongParens && strongParens.length) refs = extractVersesFromText(strongParens.join(' '), baseCh);
          }
          if (!refs.length) {
            const trailMatch = txt.match(/\(([^()]+)\)\s*$/);
            if (trailMatch) refs = extractVersesFromText(trailMatch[1], baseCh);
          }
        }
        const answerHtml = (leaderBucketMap && leaderBucketMap.get(qNum)) || '';
        items.push({
          origNum: qNum,
          innerHtml: el.innerHTML,
          text: txt,
          refs,
          answerHtml,
          isThinking: Boolean(isThinking)
        });
      });
      return items;
    }

    function buildUnifiedQtReader(session, partsWithHtml) {
      const isKo = state.lang === 'km';
      const qtRanges = Array.isArray(session.ranges) && session.ranges.length
        ? session.ranges
        : [{ chapter: Number(partsWithHtml[0]?.study?.chapter || 1), start: 1, end: 999 }];

      const prayerOptions = [];
      const narrativeOptions = [];
      const allFilteredQuestions = [];
      const allFallbackQuestions = [];
      const pickedThinking = [];

      partsWithHtml.forEach((entry, partIdx) => {
        const st = entry.study;
        const rawHtml = entry.html || '';
        const partLabel = typeof formatQtPartLabel === 'function'
          ? formatQtPartLabel(st, state.lang)
          : (st.verseRange || st.label || `${partIdx + 1}`);
        const tup = parseVerseTuple(st);
        const baseCh = tup[1] || Number(st.chapter || qtRanges[0]?.chapter || 1);

        const tempHost = document.createElement('div');
        tempHost.appendChild(buildStructuredReader(rawHtml));

        // 1. Opening Prayer option
        const pBody = tempHost.querySelector('#opening-prayer-card .prayer-collapsible-body');
        if (pBody && (pBody.textContent || '').trim()) {
          const pTexts = [...pBody.querySelectorAll('p')].map(p => (p.textContent || '').trim()).filter(Boolean);
          prayerOptions.push({
            idx: partIdx,
            label: partLabel,
            html: pBody.innerHTML,
            texts: pTexts.length ? pTexts : [(pBody.textContent || '').trim()]
          });
        }

        // 2. Narrative Connection option
        const nCard = tempHost.querySelector('.worship-card.card-narrative');
        if (nCard) {
          const nClone = nCard.cloneNode(true);
          nClone.querySelector('h2, h3')?.remove();
          const nTexts = [...nClone.querySelectorAll('p, li')].map(n => (n.textContent || '').trim()).filter(Boolean);
          if ((nClone.textContent || '').trim()) {
            narrativeOptions.push({
              idx: partIdx,
              label: partLabel,
              html: nClone.innerHTML,
              texts: nTexts.length ? nTexts : [(nClone.textContent || '').trim()]
            });
          }
        }

        // 3. Leader answers map for THIS study before merging
        const leaderEl = tempHost.querySelector('#leader-inner');
        const leaderMap = typeof parseLeaderAnswersMap === 'function'
          ? parseLeaderAnswersMap(leaderEl)
          : { questions: new Map(), thinking: new Map() };

        // 4. Scripture Questions filtered strictly to today's Q.T. 본문
        const fullyInside = isStudyFullyInsideQtRanges(st, qtRanges);
        const qCards = tempHost.querySelectorAll('.worship-card.card-questions');
        const partQuestions = [];
        qCards.forEach(qc => {
          partQuestions.push(...extractQuestionsFromCard(qc, baseCh, leaderMap.questions, false));
        });
        const partHasAnyCitations = partQuestions.some(q => q.refs.length > 0);
        partQuestions.forEach(q => {
          const item = { ...q, partLabel, baseCh };
          allFallbackQuestions.push(item);
          if (q.refs.length > 0) {
            if (qtRangesOverlap(q.refs, qtRanges)) {
              allFilteredQuestions.push(item);
            }
          } else if (fullyInside || !partHasAnyCitations) {
            allFilteredQuestions.push(item);
          }
        });

        // 5. Critical Thinking: pick Question #1 from each study
        const tCards = tempHost.querySelectorAll('.worship-card.card-thinking');
        let pickedForPart = false;
        tCards.forEach(tc => {
          if (pickedForPart) return;
          const tItems = extractQuestionsFromCard(tc, baseCh, leaderMap.thinking, true);
          if (tItems.length > 0) {
            pickedThinking.push({ ...tItems[0], partLabel, baseCh });
            pickedForPart = true;
          }
        });
      });

      const finalQuestions = allFilteredQuestions.length > 0 ? allFilteredQuestions : allFallbackQuestions;

      // Clear individual study subtitle so ONLY Q.T. title shows
      const regSubEl = document.getElementById('reader-subtitle');
      if (regSubEl) { regSubEl.textContent = ''; regSubEl.classList.add('hidden'); }
      const qtSubEl = document.getElementById('qt-stepper-sub');
      if (qtSubEl) { qtSubEl.textContent = ''; qtSubEl.classList.add('hidden'); }

      // Expose unified data for Family Worship (가정예배) modal
      const r0 = qtRanges[0] || { chapter: 1, start: 1, end: 999 };
      window.__bsfaUnifiedQtData = {
        refLabel: session.refLabel || '',
        title: (isKo ? session.titleKo : session.titleEn) || '',
        bookOrder: Number(session.bookOrder) || Number(partsWithHtml[0]?.study?.bookOrder) || 1,
        chapter: Number(r0.chapter) || 1,
        startV: Number(r0.start) || 1,
        endV: r0.end < 999 ? Number(r0.end) : null,
        prayers: prayerOptions,
        narratives: narrativeOptions,
        selectedPrayerIdx: 0,
        selectedNarrativeIdx: 0
      };

      const frag = document.createDocumentFragment();

      // --- A. Unified Collapsible Prayer Card with 1 / 2 / 3 Options ---
      if (prayerOptions.length > 0) {
        const pCard = document.createElement('div');
        pCard.className = 'worship-card card-prayer prayer-collapsible prayer-collapsed';
        pCard.id = 'opening-prayer-card';

        const toggleBar = document.createElement('button');
        toggleBar.type = 'button';
        toggleBar.className = 'prayer-toggle-bar';
        toggleBar.id = 'btn-opening-prayer-toggle';
        toggleBar.setAttribute('aria-expanded', 'false');
        const showLbl = isKo ? '기도문 보기 ▾' : 'Show Prayer ▾';
        const hideLbl = isKo ? '기도문 숨기기 ▴' : 'Hide Prayer ▴';
        const headingTxt = isKo
          ? (prayerOptions.length > 1 ? `가족 기도문 (${prayerOptions.length}가지 선택)` : '가족 기도문')
          : (prayerOptions.length > 1 ? `Family Prayer (${prayerOptions.length} Options)` : 'Family Prayer');
        toggleBar.innerHTML = `<span class="prayer-toggle-title"><span>🙏</span><span>${escapeHtml(headingTxt)}</span></span><span class="prayer-toggle-pill">${escapeHtml(showLbl)}</span>`;

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'prayer-collapsible-body';

        if (prayerOptions.length > 1) {
          const pillRow = document.createElement('div');
          pillRow.className = 'qt-opt-pills';
          pillRow.setAttribute('role', 'tablist');
          const contentSlot = document.createElement('div');
          contentSlot.className = 'qt-opt-content';
          contentSlot.innerHTML = prayerOptions[0].html;

          prayerOptions.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'qt-opt-pill' + (i === 0 ? ' active' : '');
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
            btn.textContent = isKo ? `기도 ${i + 1} · ${opt.label}` : `Prayer ${i + 1} · ${opt.label}`;
            btn.addEventListener('click', () => {
              pillRow.querySelectorAll('.qt-opt-pill').forEach((b, bi) => {
                b.classList.toggle('active', bi === i);
                b.setAttribute('aria-selected', bi === i ? 'true' : 'false');
              });
              contentSlot.innerHTML = opt.html;
              if (window.__bsfaUnifiedQtData) window.__bsfaUnifiedQtData.selectedPrayerIdx = i;
            });
            pillRow.appendChild(btn);
          });
          bodyWrap.appendChild(pillRow);
          bodyWrap.appendChild(contentSlot);
        } else {
          bodyWrap.innerHTML = prayerOptions[0].html;
        }

        toggleBar.addEventListener('click', () => {
          const isNowCollapsed = pCard.classList.toggle('prayer-collapsed');
          toggleBar.setAttribute('aria-expanded', String(!isNowCollapsed));
          const pill = toggleBar.querySelector('.prayer-toggle-pill');
          if (pill) pill.textContent = isNowCollapsed ? showLbl : hideLbl;
        });

        pCard.appendChild(toggleBar);
        pCard.appendChild(bodyWrap);
        frag.appendChild(pCard);
      }

      // --- B. Unified Narrative Connection Card with 1 / 2 / 3 Options ---
      if (narrativeOptions.length > 0) {
        const nCard = document.createElement('div');
        nCard.className = 'worship-card card-narrative';
        const h2 = document.createElement('h2');
        h2.textContent = isKo ? '🧭 서사 연결 & 본문 배경' : '🧭 Narrative Connection';
        nCard.appendChild(h2);

        if (narrativeOptions.length > 1) {
          const pillRow = document.createElement('div');
          pillRow.className = 'qt-opt-pills';
          pillRow.setAttribute('role', 'tablist');
          const contentSlot = document.createElement('div');
          contentSlot.className = 'qt-opt-content';
          contentSlot.innerHTML = narrativeOptions[0].html;

          narrativeOptions.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'qt-opt-pill' + (i === 0 ? ' active' : '');
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
            btn.textContent = `${i + 1} · ${opt.label}`;
            btn.addEventListener('click', () => {
              pillRow.querySelectorAll('.qt-opt-pill').forEach((b, bi) => {
                b.classList.toggle('active', bi === i);
                b.setAttribute('aria-selected', bi === i ? 'true' : 'false');
              });
              contentSlot.innerHTML = opt.html;
              if (window.__bsfaUnifiedQtData) window.__bsfaUnifiedQtData.selectedNarrativeIdx = i;
            });
            pillRow.appendChild(btn);
          });
          nCard.appendChild(pillRow);
          nCard.appendChild(contentSlot);
        } else {
          const contentSlot = document.createElement('div');
          contentSlot.innerHTML = narrativeOptions[0].html;
          nCard.appendChild(contentSlot);
        }
        frag.appendChild(nCard);
      }

      // --- C. Unified Filtered Scripture Questions Card ---
      if (finalQuestions.length > 0) {
        const qCard = document.createElement('div');
        qCard.className = 'worship-card card-questions';
        const h2 = document.createElement('h2');
        h2.textContent = isKo ? '📖 오늘의 말씀 질문' : "📖 Today's Scripture Questions";
        qCard.appendChild(h2);
        const subP = document.createElement('p');
        subP.className = 'qt-unified-note';
        subP.textContent = isKo
          ? `오늘 Q.T. 본문(${session.refLabel})에 해당하는 ${finalQuestions.length}개 질문을 모았습니다.`
          : `Showing ${finalQuestions.length} questions covering today's Q.T. passage (${session.refLabel}).`;
        qCard.appendChild(subP);

        const ol = document.createElement('ol');
        finalQuestions.forEach((q) => {
          const li = document.createElement('li');
          li.innerHTML = stripLeadingQNumHtml(q.innerHtml);
          ol.appendChild(li);
        });
        qCard.appendChild(ol);
        frag.appendChild(qCard);
      }

      // --- D. Unified Critical Thinking Card (Q1 from each study) ---
      if (pickedThinking.length > 0) {
        const tCard = document.createElement('div');
        tCard.className = 'worship-card card-thinking';
        const h2 = document.createElement('h2');
        h2.textContent = isKo ? '💡 삶을 성찰하기 (Critical Thinking)' : '💡 Critical Thinking';
        tCard.appendChild(h2);
        const subP = document.createElement('p');
        subP.className = 'qt-unified-note';
        subP.textContent = isKo
          ? `각 공과별 핵심 성찰 질문 1번씩 총 ${pickedThinking.length}개를 모았습니다.`
          : `Selected Q1 from each of the ${pickedThinking.length} matched study guides.`;
        tCard.appendChild(subP);

        const ol = document.createElement('ol');
        ol.style.listStyle = 'none';
        ol.style.paddingLeft = '0';
        pickedThinking.forEach((tItem, idx) => {
          const li = document.createElement('li');
          li.innerHTML = `<strong>Q${idx + 1}.</strong> <span class="qt-part-inline-tag">${escapeHtml(tItem.partLabel)}</span> ${stripLeadingQNumHtml(tItem.innerHtml)}`;
          ol.appendChild(li);
        });
        tCard.appendChild(ol);
        frag.appendChild(tCard);
      }

      // --- E. Global Closing Prayer Card ---
      {
        const pCard = document.createElement('div');
        pCard.className = 'closing-prayer-card';
        pCard.innerHTML = `
          <div class="closing-prayer-title">${isKo ? '🙏 마치는 기도' : '🙏 Closing Prayer'}</div>
          <p class="closing-prayer-text">${
            isKo
              ? '오늘 나눈 말씀을 마음에 새기며, 함께 기도로 가족예배 및 성경공부를 마무리해 주세요.'
              : 'Take a quiet moment to close this family worship and Bible study together in prayer.'
          }</p>
        `;
        frag.appendChild(pCard);
      }

      // --- F. Unified Leader Commentary (1-to-1 matched with filtered Qs & picked Q1s) ---
      const hasAnyLeader = finalQuestions.some(q => q.answerHtml) || pickedThinking.some(t => t.answerHtml);
      if (hasAnyLeader) {
        const t = UI_TEXT[state.lang];
        const sec = document.createElement('section');
        const showLeaderLbl = isKo ? '해설 보기 ▾' : 'Show Answers ▾';
        sec.className = 'leader-section';
        sec.innerHTML = `
          <button class="leader-toggle-bar" id="btn-inline-leader" type="button" aria-expanded="false">
            <span class="leader-toggle-title"><span>💡</span><span>${escapeHtml(t.leaderHeading)}</span></span>
            <span class="leader-toggle-pill">${escapeHtml(showLeaderLbl)}</span>
          </button>
          <div class="leader-wrap" id="leader-wrap"><div class="leader-inner" id="leader-inner"></div></div>
        `;
        const leaderInner = sec.querySelector('#leader-inner');
        if (finalQuestions.some(q => q.answerHtml)) {
          const qHead = document.createElement('h3');
          qHead.textContent = isKo ? '말씀 질문' : 'Scripture Questions';
          leaderInner.appendChild(qHead);
          finalQuestions.forEach((q, idx) => {
            if (!q.answerHtml) return;
            const wrap = document.createElement('div');
            wrap.innerHTML = q.answerHtml;
            const firstEl = wrap.firstElementChild;
            if (firstEl) {
              firstEl.innerHTML = `<strong>${idx + 1}.</strong> ` + stripLeadingQNumHtml(firstEl.innerHTML);
              [...wrap.children].forEach(ch => leaderInner.appendChild(ch));
            } else {
              const p = document.createElement('p');
              p.innerHTML = `<strong>${idx + 1}.</strong> ${q.answerHtml}`;
              leaderInner.appendChild(p);
            }
          });
        }
        if (pickedThinking.some(tItem => tItem.answerHtml)) {
          const tHead = document.createElement('h3');
          tHead.textContent = isKo ? '삶을 성찰하기 (Critical Thinking)' : 'Critical Thinking';
          leaderInner.appendChild(tHead);
          pickedThinking.forEach((tItem, idx) => {
            if (!tItem.answerHtml) return;
            const wrap = document.createElement('div');
            wrap.innerHTML = tItem.answerHtml;
            const firstEl = wrap.firstElementChild;
            if (firstEl) {
              firstEl.innerHTML = `<strong>Q${idx + 1}.</strong> ` + stripLeadingQNumHtml(firstEl.innerHTML);
              [...wrap.children].forEach(ch => leaderInner.appendChild(ch));
            } else {
              const p = document.createElement('p');
              p.innerHTML = `<strong>Q${idx + 1}.</strong> ${tItem.answerHtml}`;
              leaderInner.appendChild(p);
            }
          });
        }
        frag.appendChild(sec);
      }

      // --- G. Subtle Escape-Hatch Footer: View Individual Full Studies ---
      const origFoot = document.createElement('div');
      origFoot.className = 'qt-orig-studies-foot';
      origFoot.innerHTML = `
        <div class="qt-orig-studies-label">${escapeHtml(isKo ? '원본 공과 개별 보기' : 'Open Original Full Guides')}</div>
        <div class="qt-opt-pills" style="margin:6px 0 0;">
          ${partsWithHtml.map((entry, idx) => {
            const lbl = typeof formatQtPartLabel === 'function' ? formatQtPartLabel(entry.study, state.lang) : (entry.study.label || `${idx + 1}`);
            return `<button type="button" class="qt-opt-pill" data-qt-orig-idx="${idx}">${escapeHtml(lbl)} ↗</button>`;
          }).join('')}
        </div>
      `;
      origFoot.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-qt-orig-idx]');
        if (!btn) return;
        const idx = Number(btn.dataset.qtOrigIdx);
        const target = partsWithHtml[idx]?.study;
        if (target && typeof openRegularStudyFromQt === 'function') {
          openRegularStudyFromQt(target);
        }
      });
      frag.appendChild(origFoot);

      return frag;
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
      const sub = session.parts.length >= 2
        ? (isKo
            ? `오늘 본문에 맞춰 ${session.parts.length}개 공과를 하나로 통합해 드립니다 · Q.T. 노트가 자동 저장됩니다`
            : `Unified from ${session.parts.length} guides for today's exact passage · Auto-saved Q.T. notes`)
        : session.parts.length === 1
          ? (isKo
              ? '오늘 본문 공과가 바로 연결됩니다 · Q.T. 노트가 자동 저장됩니다'
              : "Today's study guide is ready · Auto-saved Q.T. notes")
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

    function syncQtListenBtn(playing) {
      const btn = document.getElementById('bsfa-qt-listen-btn');
      if (!btn) return;
      const isKo = state.lang === 'km';
      const isOn = Boolean(playing);
      btn.classList.toggle('is-playing', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.textContent = isOn ? (isKo ? '⏹ 멈춤' : '⏹ Stop') : (isKo ? '🔊 듣기' : '🔊 Listen');
    }

    function stopQtReadAloud() {
      if (typeof window.bsfaStopCustomReadAloud === 'function') {
        try { window.bsfaStopCustomReadAloud(); } catch (_) {}
      }
      syncQtListenBtn(false);
    }

    function collectActiveQtReadAloudText() {
      const parts = [];
      const sess = state.qtSession;
      if (sess && sess.refLabel) parts.push(String(sess.refLabel).trim());
      const body = document.getElementById('reader-body');
      if (body) {
        const clone = body.cloneNode(true);
        clone.querySelectorAll('button, script, style, .hidden, [hidden], #leader-inner, .qt-stepper-bar, .q-bible-chip, .q-answer-chip').forEach((el) => {
          try { el.remove(); } catch (_) {}
        });
        const bodyText = String(clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (bodyText) parts.push(bodyText);
      }
      if (parts.length <= 1 && sess) {
        const t = state.lang === 'km' ? (sess.titleKo || sess.titleEn) : (sess.titleEn || sess.titleKo);
        if (t) parts.push(String(t).trim());
      }
      return parts.filter(Boolean).join('. ').trim();
    }

    function renderQtStepperBar(study) {
      const bar = document.getElementById('qt-stepper-bar');
      if (!bar) return;
      const sess = state.qtSession;
      if (!sess || !study || !sess.parts || !sess.parts.length) {
        stopQtReadAloud();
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
        ${sess.unified && sess.parts.length >= 2 ? `
        <div class="qt-stepper-actions">
          <div class="qt-plan-parts-row" style="margin-top:0;align-items:center;">
            <span class="qt-unified-badge">✦ ${escapeHtml(isKo ? `통합 Q.T. (${sess.parts.length}개 공과)` : `Unified Q.T. (${sess.parts.length} guides)`)}</span>
            <button type="button" class="qt-part-chip active" data-qt-open-bible="1">📖 ${escapeHtml(isKo ? `오늘 본문 (${sess.refLabel})` : `Read Passage (${sess.refLabel})`)}</button>
            <button type="button" class="qt-part-chip qt-listen-chip" id="bsfa-qt-listen-btn" data-qt-listen="1" aria-pressed="false">${isKo ? '🔊 듣기' : '🔊 Listen'}</button>
            <button type="button" class="qt-part-chip qt-done-chip ${isDailyQtDoneToday(sess.plan || 'living_life', sess.date || getDailyQtDateKey()) ? 'is-done' : ''}" data-qt-complete="1">${isDailyQtDoneToday(sess.plan || 'living_life', sess.date || getDailyQtDateKey()) ? (isKo ? '✓ 완료됨' : '✓ Done') : (isKo ? '○ 완료 표시' : '○ Mark Done')}</button>
            <button type="button" class="qt-part-chip qt-share-chip" data-qt-share="1">↗ ${escapeHtml(isKo ? '공유' : 'Share')}</button>
          </div>
        </div>` : (sess.parts.length >= 1 ? `
        <div class="qt-stepper-actions">
          <div class="qt-plan-parts-row" style="margin-top:0;align-items:center;">
            ${sess.parts.map((p, idx) => `
              <button type="button" class="qt-part-chip ${p.id === study.id ? 'active' : ''}" data-qt-step="${idx}">
                ${escapeHtml(formatQtPartLabel(p, state.lang))}
              </button>
            `).join('')}
            <button type="button" class="qt-part-chip qt-listen-chip" id="bsfa-qt-listen-btn" data-qt-listen="1" aria-pressed="false">${isKo ? '🔊 듣기' : '🔊 Listen'}</button>
            <button type="button" class="qt-part-chip qt-done-chip ${isDailyQtDoneToday(sess.plan || 'living_life', sess.date || getDailyQtDateKey()) ? 'is-done' : ''}" data-qt-complete="1">${isDailyQtDoneToday(sess.plan || 'living_life', sess.date || getDailyQtDateKey()) ? (isKo ? '✓ 완료됨' : '✓ Done') : (isKo ? '○ 완료 표시' : '○ Mark Done')}</button>
            <button type="button" class="qt-part-chip qt-share-chip" data-qt-share="1">↗ ${escapeHtml(isKo ? '공유' : 'Share')}</button>
          </div>
        </div>` : '')}
      `;
      bar.onclick = async (e) => {
        const listenQtBtn = e.target.closest('[data-qt-listen]');
        if (listenQtBtn) {
          e.preventDefault();
          e.stopPropagation();
          const isPlaying = listenQtBtn.getAttribute('aria-pressed') === 'true';
          if (isPlaying) {
            stopQtReadAloud();
            return;
          }
          const txt = collectActiveQtReadAloudText();
          if (!txt) return;
          if (typeof window.bsfaReadAloudCustomText === 'function') {
            window.bsfaReadAloudCustomText(txt, {
              lang: state.lang === 'em' ? 'em' : 'km',
              onStateChange: (active) => syncQtListenBtn(active)
            });
          } else if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
            try {
              window.speechSynthesis.cancel();
              const utt = new SpeechSynthesisUtterance(txt.slice(0, 600));
              utt.lang = state.lang === 'em' ? 'en-US' : 'ko-KR';
              syncQtListenBtn(true);
              utt.onend = () => syncQtListenBtn(false);
              utt.onerror = () => syncQtListenBtn(false);
              window.speechSynthesis.speak(utt);
            } catch (_) {
              syncQtListenBtn(false);
            }
          } else {
            syncQtListenBtn(false);
            if (typeof showToast === 'function') {
              showToast(state.lang === 'km' ? '이 기기에서는 음성 읽기가 지원되지 않습니다' : 'Read-aloud is not supported on this device');
            }
          }
          return;
        }
        const switchBtn = e.target.closest('[data-qt-switch-plan]');
        if (switchBtn) {
          e.preventDefault();
          stopQtReadAloud();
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
        const completeQtBtn = e.target.closest('[data-qt-complete]');
        if (completeQtBtn) {
          e.preventDefault();
          document.getElementById('btn-finish-qt')?.click();
          return;
        }
        const shareQtBtn = e.target.closest('[data-qt-share]');
        if (shareQtBtn && state.qtSession) {
          e.preventDefault();
          if (typeof shareTodayQt === 'function') shareTodayQt(state.qtSession.date, state.qtSession.plan);
          return;
        }
        const openBibleBtn = e.target.closest('[data-qt-open-bible]');
        if (openBibleBtn && state.qtSession) {
          e.preventDefault();
          const r0 = (state.qtSession.ranges && state.qtSession.ranges[0]) || null;
          const bOrd = Number(state.qtSession.bookOrder) || Number(study.bookOrder) || 1;
          const ch = r0 ? Number(r0.chapter) : (Number(study.chapter) || 1);
          const sV = r0 ? Number(r0.start) : null;
          const eV = r0 && r0.end < 999 ? Number(r0.end) : sV;
          if (typeof openBibleDrawer === 'function') openBibleDrawer(bOrd, ch, sV, eV);
          return;
        }
        const stepBtn = e.target.closest('[data-qt-step]');
        if (!stepBtn) return;
        e.preventDefault();
        stopQtReadAloud();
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
      const rtDoneBtn = document.getElementById('bsfa-rt-done-btn');
      if (rtDoneBtn) {
        rtDoneBtn.classList.remove('hidden');
        rtDoneBtn.classList.toggle('is-done', done);
        rtDoneBtn.textContent = done ? (isKo ? '✓ 완료됨' : '✓ Done') : (isKo ? '○ 완료' : '○ Done');
      }
      document.querySelectorAll('#qt-stepper-bar [data-qt-complete="1"]').forEach((chip) => {
        chip.classList.toggle('is-done', done);
        chip.textContent = done ? (isKo ? '✓ 완료됨' : '✓ Done') : (isKo ? '○ 완료 표시' : '○ Mark Done');
      });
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
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          showToast(isKo ? (koToast || '공유 내용이 복사되었습니다.') : (enToast || 'Copied for sharing.'));
          return true;
        }
      } catch (_) {}
      if (typeof window.bsfaLegacyCopyText === 'function' && window.bsfaLegacyCopyText(text)) {
        showToast(isKo ? (koToast || '공유 내용이 복사되었습니다.') : (enToast || 'Copied for sharing.'));
        return true;
      }
      showToast(isKo ? '복사에 실패했습니다.' : 'Could not copy.');
      return false;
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
          try { window.dispatchEvent(new CustomEvent('bsfa:qt-done-changed', { detail: { plan, date: todayKey } })); } catch (_) {}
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

