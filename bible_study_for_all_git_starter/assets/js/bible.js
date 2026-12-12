    // =========================================================================
    // 13. v5 Always-On Slide-Over Bible Drawer (개역한글 + KJV + Parallel)
    // =========================================================================
    const BIBLE_CHAPTER_COUNTS = [
      50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,
      28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22
    ];
    const bibleBookCache = new Map();
    const bibleState = {
      bookOrder: 1,
      chapter: 1,
      highlightStart: null,
      highlightEnd: null,
      section: 'all',
      view: state.lang === 'km' ? 'km' : 'em'
    };

    function extractVersesFromText(text, fallbackCh) {
      const s = String(text || '');
      const baseCh = fallbackCh || 1;
      const results = [];
      const seenKeys = new Set();
      const usedSpans = [];

      function isOverlapping(start, end) {
        return usedSpans.some(([a, b]) => start < b && end > a);
      }

      function addRef(ch, v1, v2, start, end) {
        const c = parseInt(ch, 10);
        const sV = parseInt(v1, 10);
        const eV = v2 ? Math.max(sV, parseInt(v2, 10)) : sV;
        if (!c || !sV) return;
        const key = `${c}:${sV}-${eV}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          results.push({ ch: c, startV: sV, endV: eV, idx: start });
        }
        usedSpans.push([start, end]);
      }

      // 1. Explicit Chapter + Verse(s) incl. comma-separated lists/ranges: e.g. "8:4, 7", "8:8, 21-22", "8장 8, 21-22절"
      const reChV = /(\d{1,3})\s*(?::|장\s*)(\d{1,3}(?:\s*[-–~]\s*\d{1,3})?(?:\s*(?:,|및|와|과|and|&)\s*\d{1,3}(?:\s*[-–~]\s*\d{1,3})?)*)(?:\s*절)?/gi;
      let m;
      while ((m = reChV.exec(s)) !== null) {
        if (isOverlapping(m.index, m.index + m[0].length)) continue;
        const chNum = m[1];
        const parts = m[2].split(/\s*(?:,|및|와|과|and|&)\s*/i);
        parts.forEach(part => {
          const pMatch = part.trim().match(/^(\d{1,3})(?:\s*[-–~]\s*(\d{1,3}))?$/);
          if (pMatch) addRef(chNum, pMatch[1], pMatch[2], m.index, m.index + m[0].length);
        });
      }

      // 2. Korean verse list or single/range ending in 절: e.g. "(2절)", "(3-5절)", "(2, 5절)", "(3-5, 8-10절)"
      const reKoList = /(\d{1,3}(?:\s*[-–~]\s*\d{1,3})?(?:\s*(?:,|및|와|과)\s*\d{1,3}(?:\s*[-–~]\s*\d{1,3})?)*)\s*절/g;
      while ((m = reKoList.exec(s)) !== null) {
        if (isOverlapping(m.index, m.index + m[0].length)) continue;
        const chunk = m[1];
        const parts = chunk.split(/\s*(?:,|및|와|과)\s*/);
        parts.forEach(part => {
          const pMatch = part.trim().match(/^(\d{1,3})(?:\s*[-–~]\s*(\d{1,3}))?$/);
          if (pMatch) addRef(baseCh, pMatch[1], pMatch[2], m.index, m.index + m[0].length);
        });
      }

      // 3. English verse(s): e.g. "(v. 2)", "(vv. 3-5)", "(vv. 3-5, 8-10)", "(verse 2)", "(verses 3-5 and 8)"
      const reEnList = /\b(?:vv?\.?|verses?)\s*(\d{1,3}(?:\s*[-–~]\s*\d{1,3})?(?:\s*(?:,|and|&)\s*(?:vv?\.?\s*)?\d{1,3}(?:\s*[-–~]\s*\d{1,3})?)*)/gi;
      while ((m = reEnList.exec(s)) !== null) {
        if (isOverlapping(m.index, m.index + m[0].length)) continue;
        const chunk = m[1];
        const parts = chunk.split(/\s*(?:,|and|&)\s*/i);
        parts.forEach(part => {
          const pMatch = part.trim().replace(/^vv?\.?\s*/i, '').match(/^(\d{1,3})(?:\s*[-–~]\s*(\d{1,3}))?$/);
          if (pMatch) addRef(baseCh, pMatch[1], pMatch[2], m.index, m.index + m[0].length);
        });
      }

      results.sort((a, b) => a.idx - b.idx);
      return results.map(({ ch, startV, endV }) => ({ ch, startV, endV }));
    }

    function parseLeaderAnswersMap() {
      const result = { questions: new Map(), thinking: new Map() };
      const leaderContent = document.getElementById('leader-inner') || document.querySelector('#leader-wrap .leader-inner') || document.getElementById('leader-wrap');
      if (!leaderContent) return result;

      let bucket = 'questions';
      let currentNum = null;
      let currentNodes = [];

      const flush = () => {
        if (currentNum != null && currentNodes.length) {
          const target = result[bucket];
          if (!target.has(currentNum)) {
            target.set(currentNum, currentNodes.join(''));
          }
        }
        currentNum = null;
        currentNodes = [];
      };

      const children = Array.from(leaderContent.children);
      children.forEach(el => {
        const tag = el.tagName ? el.tagName.toLowerCase() : '';
        const txt = (el.textContent || '').trim();
        if (!txt) return;

        // Skip top leader section title
        if (tag === 'h2' || tag === 'h1') {
          if (/critical\s*thinking|생각해|성찰/i.test(txt)) {
            flush();
            bucket = 'thinking';
          }
          return;
        }

        // Detect sub-section header inside leader content
        if (/^\[?\s*(?:critical\s*thinking|삶을\s*성찰|생각해\s*보기)/i.test(txt) && txt.length < 90) {
          flush();
          bucket = 'thinking';
          return;
        }
        if (/^\[?\s*(?:말씀\s*질문|bible\s*question|scripture\s*question)/i.test(txt) && txt.length < 90) {
          flush();
          bucket = 'questions';
          return;
        }

        // Handle ordered/unordered list of answers directly
        if (tag === 'ol' || tag === 'ul') {
          const lis = Array.from(el.querySelectorAll(':scope > li'));
          if (lis.length && currentNum == null) {
            lis.forEach((li, idx) => {
              const liTxt = (li.textContent || '').trim();
              const mNum = liTxt.match(/^(?:Q\s*)?(\d+)\s*[.)\]:]/i);
              const qn = mNum ? parseInt(mNum[1], 10) : (idx + 1);
              if (!result[bucket].has(qn)) {
                result[bucket].set(qn, `<p>${li.innerHTML}</p>`);
              }
            });
            return;
          }
        }

        // Detect numbered answer header: e.g., <p><strong>1. ...</strong></p> or <p><strong>Q1 가이드:</strong></p>
        const mLead = txt.match(/^(?:Q\s*)?(\d+)\s*(?:[.)\]:]|번|가이드|guide|\s*[-–—])/i);
        const leadStrong = el.querySelector(':scope > strong, :scope > b');
        const isNumberedStart = !!(mLead && (tag === 'p' || tag === 'h3' || tag === 'h4' || tag === 'div') && (leadStrong || txt.length < 180));

        if (isNumberedStart) {
          flush();
          currentNum = parseInt(mLead[1], 10);
          currentNodes.push(el.outerHTML);
        } else if (currentNum != null) {
          currentNodes.push(el.outerHTML);
        }
      });
      flush();
      return result;
    }

    function closeAllInlineAnswerPopovers() {
      document.querySelectorAll('#reader-body .q-answer-popover').forEach(p => p.remove());
      document.querySelectorAll('#reader-body .q-answer-chip.is-open').forEach(b => {
        b.classList.remove('is-open');
        b.setAttribute('aria-expanded', 'false');
      });
    }

    function injectPerQuestionBibleButtons(study) {
      const tup = parseVerseTuple(study);
      const baseBook = Number(study.bookOrder) || tup[0] || 1;
      const baseCh = tup[1] || study.chapter || 1;
      const isKo = state.lang === 'km';
      const leaderMap = parseLeaderAnswersMap();

      const cards = document.querySelectorAll('#reader-body .card-questions, #reader-body .card-thinking');
      cards.forEach(card => {
        const cardHeadTxt = (card.querySelector('h2, h3, .card-title')?.textContent || '');
        const isThinkingCard = card.classList.contains('card-thinking') || /critical\s*thinking|성찰|생각해/i.test(cardHeadTxt);
        const items = card.querySelectorAll('li, p');
        let seqIdx = 0;

        items.forEach(item => {
          const txt = (item.textContent || '').trim();
          if (txt.length < 10 || item.querySelector('.q-bible-chips-row')) return;

          // Determine question number (explicit 1. / Q1. or sequential index)
          const mQNum = txt.match(/^(?:Q\s*)?(\d+)\s*[.)\]:]/i);
          if (!mQNum && item.tagName.toLowerCase() === 'p') {
            // Skip non-question intro paragraphs inside question cards
            return;
          }
          seqIdx += 1;
          const qNum = mQNum ? parseInt(mQNum[1], 10) : seqIdx;

          // Scope verse extraction strictly to citation tags (never scrape middle narrative prose)
          let refs = [];
          const leadStrong = item.querySelector(':scope > strong, :scope > b');
          if (leadStrong) {
            const strongParens = (leadStrong.textContent || '').match(/\([^()]+\)/g);
            if (strongParens && strongParens.length) {
              refs = extractVersesFromText(strongParens.join(' '), baseCh);
            }
          }
          if (!refs.length) {
            const trailMatch = txt.match(/\(([^()]+)\)\s*$/);
            if (trailMatch) {
              refs = extractVersesFromText(trailMatch[1], baseCh);
            }
          }

          const isThinkingItem = isThinkingCard || (/^Q\s*\d+/i.test(txt) && leaderMap.thinking.has(qNum));
          const croppedAnswerHtml = (isThinkingItem ? leaderMap.thinking.get(qNum) : leaderMap.questions.get(qNum)) || null;
          if (!refs.length && !croppedAnswerHtml) return;

          const row = document.createElement('div');
          row.className = 'q-bible-chips-row';

          // 1. Per-question Bible verse chip(s)
          refs.forEach(ref => {
            const vRangeStr = ref.endV && ref.endV > ref.startV ? `${ref.startV}-${ref.endV}` : `${ref.startV}`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'q-bible-chip compact';
            btn.textContent = `📖 ${ref.ch}:${vRangeStr}`;
            btn.addEventListener('click', () => openBibleDrawer(baseBook, ref.ch, ref.startV, ref.endV));
            row.appendChild(btn);
          });

          // 2. Per-question 💡 해설 / 💡 Answer chip right next to the verse chip(s)
          if (croppedAnswerHtml) {
            const ansBtn = document.createElement('button');
            ansBtn.type = 'button';
            ansBtn.className = 'q-answer-chip';
            ansBtn.dataset.qAnswerNum = String(qNum);
            ansBtn.setAttribute('aria-expanded', 'false');
            ansBtn.textContent = isThinkingItem
              ? (isKo ? '💡 가이드' : '💡 Guide')
              : (isKo ? '💡 해설' : '💡 Answer');

            ansBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              const alreadyOpen = ansBtn.classList.contains('is-open');
              closeAllInlineAnswerPopovers();
              if (alreadyOpen) return;

              ansBtn.classList.add('is-open');
              ansBtn.setAttribute('aria-expanded', 'true');

              const pop = document.createElement('div');
              pop.className = 'q-answer-popover';
              pop.setAttribute('role', 'region');
              const popTitle = isThinkingItem
                ? (isKo ? `💡 Q${qNum} 가이드` : `💡 Q${qNum} Guide`)
                : (isKo ? `💡 ${qNum}번 해설` : `💡 Q.${qNum} Answer`);
              pop.innerHTML = `
                <div class="q-answer-pop-head">
                  <span class="q-answer-pop-title">${escapeHtml(popTitle)}</span>
                  <button type="button" class="q-answer-pop-close" aria-label="Close">✕</button>
                </div>
                <div class="q-answer-pop-body">${croppedAnswerHtml}</div>
                <div class="q-answer-pop-foot">
                  <button type="button" class="q-answer-pop-collapse">${isKo ? '▴ 닫기' : '▴ Close'}</button>
                </div>
              `;
              const closeFn = (ev) => {
                if (ev) ev.stopPropagation();
                pop.remove();
                ansBtn.classList.remove('is-open');
                ansBtn.setAttribute('aria-expanded', 'false');
              };
              pop.querySelector('.q-answer-pop-close')?.addEventListener('click', closeFn);
              pop.querySelector('.q-answer-pop-collapse')?.addEventListener('click', closeFn);
              row.insertAdjacentElement('afterend', pop);
            });
            row.appendChild(ansBtn);
          }

          item.appendChild(row);
        });
      });
    }

    async function fetchBibleChapter(langCode, bookOrder, chapterNum) {
      const cacheKey = `${langCode}:${bookOrder}`;
      if (!bibleBookCache.has(cacheKey)) {
        try {
          const res = await fetch(`./data/bible/${langCode}/${bookOrder}.json`);
          if (res.ok) {
            const data = await res.json();
            bibleBookCache.set(cacheKey, data);
          } else {
            bibleBookCache.set(cacheKey, null);
          }
        } catch (_) {
          bibleBookCache.set(cacheKey, null);
        }
      }
      const bookData = bibleBookCache.get(cacheKey);
      if (bookData && bookData.chapters && bookData.chapters[String(chapterNum)]) {
        return bookData.chapters[String(chapterNum)];
      }

      // Live KJV public-domain fallback (bible-api.com) if static data/bible/em/ isn't synced yet
      if (langCode === 'em') {
        const kjvCacheKey = `kjv-api:${bookOrder}:${chapterNum}`;
        if (bibleBookCache.has(kjvCacheKey)) return bibleBookCache.get(kjvCacheKey);
        const bookMeta = BIBLE_BOOKS.find(b => b.order === bookOrder);
        if (bookMeta) {
          try {
            const q = encodeURIComponent(`${bookMeta.en} ${chapterNum}`);
            const res = await fetch(`https://bible-api.com/${q}?translation=kjv`);
            if (res.ok) {
              const json = await res.json();
              const verses = (json.verses || []).map(v => ({ v: v.verse, text: String(v.text || '').replace(/\s+/g, ' ').trim() }));
              if (verses.length) {
                bibleBookCache.set(kjvCacheKey, verses);
                return verses;
              }
            }
          } catch (_) {}
        }
      }
      return null;
    }

    function openBibleDrawer(bookOrder, chapterNum, startV, endV) {
      if (bookOrder) {
        bibleState.bookOrder = Number(bookOrder);
        bibleState.chapter = Number(chapterNum) || 1;
        bibleState.highlightStart = startV || null;
        bibleState.highlightEnd = endV || startV || null;
      } else if (state.currentStudy) {
        const tup = parseVerseTuple(state.currentStudy);
        bibleState.bookOrder = Number(state.currentStudy.bookOrder) || tup[0] || 1;
        bibleState.chapter = tup[1] || state.currentStudy.chapter || 1;
        bibleState.highlightStart = tup[2] || null;
        bibleState.highlightEnd = tup[3] || tup[2] || null;
      }
      if (bibleState.view !== 'parallel') {
        bibleState.view = state.lang === 'km' ? 'km' : 'em';
      }
      const bd = document.getElementById('bible-drawer-backdrop');
      const wasHidden = bd.classList.contains('hidden');
      bd.classList.remove('hidden');
      if (wasHidden && (!history.state || history.state.bsfaOverlay !== 'bible')) {
        try { history.pushState({ bsfaOverlay: 'bible' }, ''); } catch (_) {}
      }
      renderBibleDrawer();
    }

    async function renderBibleDrawer() {
      const koUI = state.lang === 'km';
      const secSel = document.getElementById('bible-sec-select');
      const bookSel = document.getElementById('bible-book-select');
      const chSel = document.getElementById('bible-ch-select');
      const bodyEl = document.getElementById('bible-drawer-body');

      document.getElementById('lbl-bible-heading').textContent = koUI ? '성경 말씀' : 'Holy Bible';
      document.getElementById('lbl-bible-hint').textContent = koUI ? '구절을 누르면 복사됩니다' : 'Tap any verse to copy';
      document.getElementById('lbl-bible-trans-badge').textContent =
        bibleState.view === 'km' ? '개역한글 (1961) · Public Domain' :
        bibleState.view === 'em' ? 'KJV (1769) · Public Domain' :
        '개역한글 + KJV · Parallel';

      document.querySelectorAll('[data-bible-view]').forEach(b => {
        b.classList.toggle('active', b.dataset.bibleView === bibleState.view);
      });

      // Populate Section selector
      const sections = [...new Set(BIBLE_BOOKS.map(b => koUI ? `${b.t} · ${b.secKo}` : `${b.t} · ${b.secEn}`))];
      secSel.innerHTML = `<option value="all">${koUI ? '성경 전체 (66권)' : 'All Books (66)'}</option>` +
        sections.map(s => `<option value="${escapeHtml(s)}" ${bibleState.section === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('');

      const visibleBooks = bibleState.section === 'all'
        ? BIBLE_BOOKS
        : BIBLE_BOOKS.filter(b => (koUI ? `${b.t} · ${b.secKo}` : `${b.t} · ${b.secEn}`) === bibleState.section);

      if (!visibleBooks.some(b => b.order === bibleState.bookOrder) && visibleBooks.length) {
        bibleState.bookOrder = visibleBooks[0].order;
        bibleState.chapter = 1;
      }

      bookSel.innerHTML = visibleBooks.map(b =>
        `<option value="${b.order}" ${b.order === bibleState.bookOrder ? 'selected' : ''}>${escapeHtml(koUI ? b.ko : b.en)}</option>`
      ).join('');

      const maxCh = BIBLE_CHAPTER_COUNTS[bibleState.bookOrder - 1] || 1;
      if (bibleState.chapter > maxCh) bibleState.chapter = 1;
      chSel.innerHTML = Array.from({ length: maxCh }, (_, i) => i + 1).map(c =>
        `<option value="${c}" ${c === bibleState.chapter ? 'selected' : ''}>${koUI ? c + '장' : 'Ch ' + c}</option>`
      ).join('');

      const bookMeta = BIBLE_BOOKS.find(b => b.order === bibleState.bookOrder);
      document.getElementById('lbl-bible-sync').textContent = bookMeta
        ? `${koUI ? bookMeta.ko : bookMeta.en} ${bibleState.chapter}${koUI ? '장' : ''}`
        : '';

      bodyEl.innerHTML = `<div class="skeleton" style="height:20px;width:60%;margin-bottom:12px;"></div><div class="skeleton" style="height:120px;width:100%;"></div>`;

      const [kmVerses, emVerses] = await Promise.all([
        (bibleState.view === 'km' || bibleState.view === 'parallel') ? fetchBibleChapter('km', bibleState.bookOrder, bibleState.chapter) : Promise.resolve(null),
        (bibleState.view === 'em' || bibleState.view === 'parallel') ? fetchBibleChapter('em', bibleState.bookOrder, bibleState.chapter) : Promise.resolve(null)
      ]);

      bodyEl.innerHTML = '';
      if ((bibleState.view === 'km' && !kmVerses) || (bibleState.view === 'em' && !emVerses) || (bibleState.view === 'parallel' && !kmVerses && !emVerses)) {
        bodyEl.innerHTML = `<div class="worship-card"><p style="margin:0;font-size:0.92rem;color:var(--text-muted);">${
          koUI
            ? '성경 본문 데이터(data/bible/)가 아직 저장소에 동기화되지 않았습니다. English(KJV) 탭을 선택하면 온라인으로 바로 읽을 수 있습니다.'
            : 'Static Bible data (data/bible/) is not synced yet, or this chapter is offline. Try switching to KJV while online.'
        }</p></div>`;
        return;
      }

      const count = Math.max(kmVerses ? kmVerses.length : 0, emVerses ? emVerses.length : 0);
      for (let i = 0; i < count; i++) {
        const kv = kmVerses && kmVerses[i];
        const ev = emVerses && emVerses[i];
        const vNum = (kv && kv.v) || (ev && ev.v) || (i + 1);
        const row = document.createElement('div');
        const isHl = bibleState.highlightStart && vNum >= bibleState.highlightStart && vNum <= (bibleState.highlightEnd || bibleState.highlightStart);
        row.className = 'bible-verse-row' + (isHl ? ' highlighted' : '');
        row.id = `bible-v-${vNum}`;

        if (bibleState.view === 'km') {
          row.innerHTML = `<span class="bible-vnum">${vNum}</span><span class="bible-vtext-ko">${escapeHtml(kv ? kv.text : '')}</span>`;
        } else if (bibleState.view === 'em') {
          row.innerHTML = `<span class="bible-vnum">${vNum}</span><span class="bible-vtext-en">${escapeHtml(ev ? ev.text : '')}</span>`;
        } else {
          row.innerHTML = `<div class="bible-parallel-grid">
            <div><span class="bible-vnum">${vNum}</span><span class="bible-vtext-ko">${escapeHtml(kv ? kv.text : '—')}</span></div>
            <div><span class="bible-vnum">${vNum}</span><span class="bible-vtext-en">${escapeHtml(ev ? ev.text : '—')}</span></div>
          </div>`;
        }

        row.addEventListener('click', () => {
          const bName = bookMeta ? (bibleState.view === 'km' ? bookMeta.ko : bookMeta.en) : '';
          const txt = bibleState.view === 'km' && kv ? `${bName} ${bibleState.chapter}:${vNum} — ${kv.text}` : `${bName} ${bibleState.chapter}:${vNum} (KJV) — ${ev ? ev.text : ''}`;
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
          showToast(koUI ? `${vNum}절 말씀이 복사되었습니다` : `Copied verse ${vNum}`);
        });
        bodyEl.appendChild(row);
      }

      if (bibleState.highlightStart) {
        const target = document.getElementById(`bible-v-${bibleState.highlightStart}`);
        if (target) setTimeout(() => target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
      }
    }

    (function initBibleDrawerControls() {
      const backdrop = document.getElementById('bible-drawer-backdrop');
      document.getElementById('dock-bible')?.addEventListener('click', () => openBibleDrawer());
      document.getElementById('btn-fab-bible')?.addEventListener('click', () => openBibleDrawer());
      window.closeBibleDrawer = (fromPopstate) => {
        if (!backdrop || backdrop.classList.contains('hidden')) return;
        backdrop.classList.add('hidden');
        if (!fromPopstate && history.state && history.state.bsfaOverlay === 'bible') {
          try { history.back(); } catch (_) {}
        }
      };
      document.getElementById('btn-close-bible-drawer')?.addEventListener('click', () => window.closeBibleDrawer(false));
      backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) window.closeBibleDrawer(false); });

      document.getElementById('bible-sec-select')?.addEventListener('change', (e) => {
        bibleState.section = e.target.value;
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        renderBibleDrawer();
      });
      document.getElementById('bible-book-select')?.addEventListener('change', (e) => {
        bibleState.bookOrder = Number(e.target.value);
        bibleState.chapter = 1;
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        renderBibleDrawer();
      });
      document.getElementById('bible-ch-select')?.addEventListener('change', (e) => {
        bibleState.chapter = Number(e.target.value);
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        renderBibleDrawer();
      });
      document.getElementById('bible-verse-jump')?.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (v > 0) {
          bibleState.highlightStart = v;
          bibleState.highlightEnd = v;
          const target = document.getElementById(`bible-v-${v}`);
          if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
      document.querySelectorAll('[data-bible-view]').forEach(btn => {
        btn.addEventListener('click', () => {
          bibleState.view = btn.dataset.bibleView;
          renderBibleDrawer();
        });
      });

      const syncBibleBtnLabel = () => {
        const lbl = document.getElementById('lbl-dock-bible');
        if (lbl) lbl.textContent = state.lang === 'km' ? '성경' : 'Bible';
      };
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncBibleBtnLabel, 0)));
      syncBibleBtnLabel();
    })();

    // =========================================================================
    // 14. Update Notification Opt-In / Opt-Out (Auto-Prompt + Monday Re-Alert, Max 2 No's)
    // =========================================================================
    const NOTI_OPT_KEY = 'bsfa_noti_opt_in';
    const NOTI_NO_COUNT_KEY = 'bsfa_noti_no_count';
    const NOTI_MONDAY_KEY = 'bsfa_noti_last_monday';
    const NOTI_SENT_VER_KEY = 'bsfa_noti_last_ver';

    function getNotiOptIn() {
      try { return localStorage.getItem(NOTI_OPT_KEY); } catch (_) { return null; }
    }
    function getNotiNoCount() {
      try { return parseInt(localStorage.getItem(NOTI_NO_COUNT_KEY) || '0', 10) || 0; } catch (_) { return 0; }
    }

    function getTodayMondayInfo() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return { isMonday: now.getDay() === 1, dateKey: `${y}-${m}-${d}` };
    }

    function shouldAutoPromptNoti(opt, noCount, isMonday, dateKey, lastMondayKey) {
      if (opt === 'on') return { show: false, isMondayReminder: false };
      if (!opt) return { show: true, isMondayReminder: false };
      if (opt === 'off') {
        if (noCount >= 2) return { show: false, isMondayReminder: false };
        if (isMonday && lastMondayKey !== dateKey) return { show: true, isMondayReminder: true };
      }
      return { show: false, isMondayReminder: false };
    }

    function updateNotiUI(isMondayReminder) {
      const opt = getNotiOptIn();
      const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
      const isActive = (opt === 'on' && perm === 'granted');
      const bellBtn = document.getElementById('btn-noti-toggle');
      const bellIco = document.getElementById('ico-noti-bell');
      if (bellBtn) bellBtn.classList.toggle('noti-opt-active', isActive);
      if (bellIco) bellIco.textContent = isActive ? '🔔' : (opt === 'off' ? '🔕' : '🔔');

      const isKo = state.lang === 'km';
      const tEl = document.getElementById('lbl-noti-title');
      const dEl = document.getElementById('lbl-noti-desc');
      const sEl = document.getElementById('lbl-noti-status');
      const inBtn = document.getElementById('btn-noti-opt-in');
      const outBtn = document.getElementById('btn-noti-opt-out');

      if (tEl) tEl.textContent = isKo ? '업데이트 알림 설정' : 'Update Notifications';
      if (dEl) {
        if (isMondayReminder) {
          dEl.textContent = isKo
            ? '알림을 켜두시면 새로운 성경공부와 앱 업데이트 소식을 바로 받아보실 수 있어 큰 도움이 됩니다. 지금 알림을 켜시겠습니까?'
            : 'Turning notifications on helps you receive new Bible study guides and app updates right away. Would you like to opt in?';
        } else {
          dEl.textContent = isKo
            ? '새로운 성경공부나 앱 업데이트가 올라올 때 알림을 받으시겠습니까? 언제든 켜거나 끌 수 있습니다.'
            : 'Receive a notification when new Bible study guides or app updates are published. You can opt out anytime.';
        }
      }
      if (inBtn) inBtn.textContent = isKo ? '알림 받기 (Opt In)' : 'Opt In (Turn On)';
      if (outBtn) outBtn.textContent = isKo ? '알림 끄기 (Opt Out)' : 'Opt Out (No)';
      if (sEl) {
        if (perm === 'unsupported') {
          sEl.textContent = isKo ? '상태: 이 브라우저는 알림을 지원하지 않습니다' : 'Status: Browser notifications not supported';
        } else if (isActive) {
          sEl.textContent = isKo ? '상태: 알림 켜짐 (수신 동의됨)' : 'Status: Opted In (Enabled)';
        } else if (opt === 'off') {
          sEl.textContent = isKo ? '상태: 알림 꺼짐 (수신 거부됨)' : 'Status: Opted Out (Disabled)';
        } else {
          sEl.textContent = isKo ? '상태: 아직 설정되지 않음' : 'Status: Not set yet';
        }
      }
    }

    async function notifyReleaseIfOptedIn(releaseData) {
      if (SUPPRESS_STAGING_ALERTS) return;
      if (releaseData && releaseData.userFacing === false) return;
      if (getNotiOptIn() !== 'on') return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const ver = String((releaseData && releaseData.version) || '');
      try {
        if (!FORCE_TEST_RELEASE && ver && localStorage.getItem(NOTI_SENT_VER_KEY) === ver) return;
        if (ver) localStorage.setItem(NOTI_SENT_VER_KEY, ver);
      } catch (_) {}

      const isKo = state.lang === 'km';
      const testPrefix = (IS_STAGING && FORCE_TEST_RELEASE) ? '[TEST] ' : '';
      const title = testPrefix + (isKo ? 'Bible Study For All 새 업데이트' : 'Bible Study For All — New Update');
      const det = (typeof window._extractReleaseDetails === 'function')
        ? window._extractReleaseDetails(releaseData, isKo)
        : { summary: '', items: [] };
      const body = det.summary || (det.items && det.items[0]) || (isKo
        ? '새로운 성경공부 및 앱 업데이트가 준비되었습니다.'
        : 'New Bible study guides and app updates are ready.');
      const opts = { body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'bsfa-release-' + ver };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && reg.showNotification) {
            await reg.showNotification(title, opts);
            return;
          }
        }
        new Notification(title, opts);
      } catch (_) {}
    }

    function wireNotiControls() {
      const btn = document.getElementById('btn-noti-toggle');
      const modal = document.getElementById('noti-opt-modal');
      const closeBtn = document.getElementById('btn-close-noti-modal');
      const inBtn = document.getElementById('btn-noti-opt-in');
      const outBtn = document.getElementById('btn-noti-opt-out');

      if (btn && modal) {
        btn.addEventListener('click', () => {
          updateNotiUI(false);
          modal.classList.remove('hidden');
        });
      }
      if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
      }
      if (modal) {
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
      }
      if (inBtn) {
        inBtn.addEventListener('click', async () => {
          const isKo = state.lang === 'km';
          if (!('Notification' in window)) {
            showToast(isKo ? '이 브라우저에서는 알림을 지원하지 않습니다.' : 'Notifications are not supported in this browser.');
            return;
          }
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            try {
              localStorage.setItem(NOTI_OPT_KEY, 'on');
              localStorage.setItem(NOTI_NO_COUNT_KEY, '0');
            } catch (_) {}
            updateNotiUI(false);
            if (modal) modal.classList.add('hidden');
            showToast(isKo ? '업데이트 알림이 켜졌습니다.' : 'Update notifications enabled.');
          } else {
            const nextNo = getNotiNoCount() + 1;
            try {
              localStorage.setItem(NOTI_OPT_KEY, 'off');
              localStorage.setItem(NOTI_NO_COUNT_KEY, String(nextNo));
            } catch (_) {}
            updateNotiUI(false);
            showToast(isKo ? '브라우저 설정에서 알림 권한이 차단되어 있습니다.' : 'Notification permission was denied by browser.');
          }
        });
      }
      if (outBtn) {
        outBtn.addEventListener('click', () => {
          const isKo = state.lang === 'km';
          const nextNo = getNotiNoCount() + 1;
          try {
            localStorage.setItem(NOTI_OPT_KEY, 'off');
            localStorage.setItem(NOTI_NO_COUNT_KEY, String(nextNo));
          } catch (_) {}
          updateNotiUI(false);
          if (modal) modal.classList.add('hidden');
          showToast(isKo ? '업데이트 알림이 꺼졌습니다.' : 'Update notifications turned off.');
        });
      }
      updateNotiUI(false);

      // Auto-trigger bell if user hasn't opted in/out yet, or Monday reminder for 1st-time opt-out
      if (!SUPPRESS_STAGING_ALERTS) setTimeout(() => {
        try {
          if (sessionStorage.getItem('bsfa_noti_prompted_session') === '1') return;
        } catch (_) {}
        const releaseModal = document.getElementById('release-update-modal');
        if (releaseModal && !releaseModal.classList.contains('hidden')) return;

        const { isMonday, dateKey } = getTodayMondayInfo();
        let lastMonday = null;
        try { lastMonday = localStorage.getItem(NOTI_MONDAY_KEY); } catch (_) {}
        const decision = shouldAutoPromptNoti(getNotiOptIn(), getNotiNoCount(), isMonday, dateKey, lastMonday);
        if (decision.show && modal) {
          try { sessionStorage.setItem('bsfa_noti_prompted_session', '1'); } catch (_) {}
          if (decision.isMondayReminder) {
            try { localStorage.setItem(NOTI_MONDAY_KEY, dateKey); } catch (_) {}
          }
          updateNotiUI(decision.isMondayReminder);
          modal.classList.remove('hidden');
        }
      }, 1200);
    }
    wireNotiControls();


