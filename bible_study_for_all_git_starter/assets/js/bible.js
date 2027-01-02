    // =========================================================================
    // 13. v5 Always-On Slide-Over Bible Drawer (개역한글 + ESV w/ KJV Fallback + Parallel)
    // =========================================================================
    const BIBLE_CHAPTER_COUNTS = [
      50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,
      28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22
    ];

    // Verified 66-book mapping (1..66) against official bskorea.or.kr/bible/js/bible.list.js (szHANBook)
    const BSKOREA_BOOK_CODES = [
      '',
      'gen', 'exo', 'lev', 'num', 'deu', 'jos', 'jdg', 'rut', '1sa', '2sa',
      '1ki', '2ki', '1ch', '2ch', 'ezr', 'neh', 'est', 'job', 'psa', 'pro',
      'ecc', 'sng', 'isa', 'jer', 'lam', 'ezk', 'dan', 'hos', 'jol', 'amo',
      'oba', 'jnh', 'mic', 'nam', 'hab', 'zep', 'hag', 'zec', 'mal',
      'mat', 'mrk', 'luk', 'jhn', 'act', 'rom', '1co', '2co', 'gal', 'eph',
      'php', 'col', '1th', '2th', '1ti', '2ti', 'tit', 'phm', 'heb', 'jas',
      '1pe', '2pe', '1jn', '2jn', '3jn', 'jud', 'rev'
    ];

    const ESV_API_ENDPOINT = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/bible/esv';
    const ESV_FETCH_TIMEOUT_MS = 6000;
    const ESV_CACHE_STORAGE_KEY = 'bsfa_esv_chapter_cache_v1';
    const ESV_CACHE_MAX_CHAPTERS = 4;
    const ESV_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour Crossway client cache cap
    // Crossway Rule 7: never display >= 50% of any Bible book (1-chapter books & Haggai 2)
    const ESV_HALF_BOOK_CAPS = { '31:1': 10, '57:1': 12, '63:1': 6, '64:1': 7, '65:1': 12, '37:2': 19 };
    const ESV_MANDATORY_COPYRIGHT = 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.';
    const ESV_ATTRIBUTION_URL = 'https://www.esv.org';
    const NKRV_MANDATORY_COPYRIGHT_KO = "이 웹사이트에서 사용한 '성경전서 개역개정판'의 저작권은 재단법인 대한성서공회 소유이며 허락을 받고 사용하였음.";
    const NKRV_MANDATORY_COPYRIGHT_EN = "Korean Bible text: 성경전서 개역개정 (NKRV), Copyright © Korean Bible Society ((재)대한성서공회). Used with permission.";
    const BSKOREA_READ_BASE = 'https://www.bskorea.or.kr/bible/korbibReadpage.php';
    const BSKOREA_PLATFORM_URL = 'https://www.bskorea.or.kr/';

    const bibleBookCache = new Map();
    const esvMemoryCache = new Map();
    let bibleRenderSeq = 0;

    const bibleState = {
      bookOrder: 1,
      chapter: 1,
      highlightStart: null,
      highlightEnd: null,
      section: 'all',
      view: state.lang === 'km' ? 'km' : 'em',
      activeKmTranslation: 'NKRV',
      activeEnTranslation: 'ESV'
    };
    window.__bsfaActiveKmTranslation = 'NKRV';
    window.__bsfaActiveEnTranslation = 'ESV';

    function getBskoreaBookCode(bookOrder) {
      const idx = Number(bookOrder);
      if (idx >= 1 && idx <= 66 && BSKOREA_BOOK_CODES[idx]) {
        return BSKOREA_BOOK_CODES[idx];
      }
      return 'gen';
    }

    function buildBskoreaUrl(bookOrder, chapterNum) {
      const code = getBskoreaBookCode(bookOrder);
      const chap = Math.max(1, Number(chapterNum) || 1);
      return `${BSKOREA_READ_BASE}?version=GAE&book=${encodeURIComponent(code)}&chap=${encodeURIComponent(chap)}`;
    }

    function pruneEsvCacheEntries(entries) {
      const now = Date.now();
      const valid = (Array.isArray(entries) ? entries : []).filter(item =>
        item &&
        typeof item.key === 'string' &&
        Array.isArray(item.verses) &&
        item.verses.length > 0 &&
        typeof item.cachedAt === 'number' &&
        (now - item.cachedAt) <= ESV_CACHE_TTL_MS
      );
      if (valid.length > ESV_CACHE_MAX_CHAPTERS) {
        return valid.slice(valid.length - ESV_CACHE_MAX_CHAPTERS);
      }
      return valid;
    }

    function loadEsvCacheList() {
      try {
        const raw = localStorage.getItem(ESV_CACHE_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        const pruned = pruneEsvCacheEntries(parsed);
        if (pruned.length !== (Array.isArray(parsed) ? parsed.length : 0)) {
          localStorage.setItem(ESV_CACHE_STORAGE_KEY, JSON.stringify(pruned));
        }
        return pruned;
      } catch (_) {
        return [];
      }
    }

    function saveEsvCacheList(entries) {
      const pruned = pruneEsvCacheEntries(entries);
      esvMemoryCache.clear();
      pruned.forEach(item => esvMemoryCache.set(item.key, item));
      try {
        localStorage.setItem(ESV_CACHE_STORAGE_KEY, JSON.stringify(pruned));
      } catch (_) {}
    }

    function getCachedEsvChapter(bookOrder, chapterNum) {
      const key = `${Number(bookOrder)}:${Number(chapterNum)}`;
      const now = Date.now();

      if (esvMemoryCache.has(key)) {
        const hit = esvMemoryCache.get(key);
        if (hit && (now - hit.cachedAt) <= ESV_CACHE_TTL_MS) {
          return hit;
        }
        esvMemoryCache.delete(key);
      }

      const list = loadEsvCacheList();
      const idx = list.findIndex(item => item.key === key);
      if (idx === -1) return null;
      const hit = list[idx];
      // Touch LRU order without extending original cachedAt (strict 14-day TTL)
      const reordered = list.filter((_, i) => i !== idx);
      reordered.push(hit);
      saveEsvCacheList(reordered);
      return hit;
    }

    function setCachedEsvChapter(entry) {
      if (!entry || !entry.key || !Array.isArray(entry.verses) || !entry.verses.length) return;
      const list = loadEsvCacheList().filter(item => item.key !== entry.key);
      list.push(entry);
      saveEsvCacheList(list);
    }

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

    function parseLeaderAnswersMap(rootEl) {
      const result = { questions: new Map(), thinking: new Map(), thinkingFallback: '' };
      const leaderContent = rootEl || document.getElementById('leader-inner') || document.querySelector('#leader-wrap .leader-inner') || document.getElementById('leader-wrap');
      if (!leaderContent) return result;

      let bucket = 'questions';
      let currentNum = null;
      let currentNodes = [];
      const unnumberedThinkingNodes = [];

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

      const LEAD_NUM_RE = /^(?:(?:Guide|Guidance|Hint|Answer|Reflection|가이드|해설|길잡이|묵상\s*가이드|답변\s*가이드|힌트)\s*(?:for\s*)?)?(?:Q\s*)?(\d+)\s*(?:[.)\]:]|번|가이드|해설|길잡이|답변|힌트|guide|guidance|answer|hint|\s*[-–—])/i;

      const processNode = (el) => {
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

        // v0.3.20 Fix: Unwrap <blockquote> when not already inside a numbered item (restores ~70% of Critical Thinking guides)
        if (tag === 'blockquote' && currentNum == null) {
          const bqKids = Array.from(el.children);
          if (bqKids.length) {
            bqKids.forEach(processNode);
          } else if (bucket === 'thinking') {
            unnumberedThinkingNodes.push(el.outerHTML);
          }
          return;
        }

        // Handle ordered/unordered list of answers directly
        if (tag === 'ol' || tag === 'ul') {
          const lis = Array.from(el.querySelectorAll(':scope > li'));
          if (lis.length && currentNum == null) {
            lis.forEach((li, idx) => {
              const liTxt = (li.textContent || '').trim();
              const mNum = liTxt.match(LEAD_NUM_RE) || liTxt.match(/^(?:Q\s*)?(\d+)\s*[.)\]:]/i);
              const qn = mNum ? parseInt(mNum[1], 10) : (idx + 1);
              if (!result[bucket].has(qn)) {
                result[bucket].set(qn, `<p>${li.innerHTML}</p>`);
              }
            });
            return;
          }
        }

        // Detect numbered answer header: e.g., <p><strong>1. ...</strong></p>, <p><strong>Q1 가이드:</strong></p>, <p><strong>Guide for Q1:</strong></p>, <p><strong>Q1 Guidance:</strong></p>
        const mLead = txt.match(LEAD_NUM_RE);
        const leadStrong = el.querySelector(':scope > strong, :scope > b');
        const isNumberedStart = !!(mLead && (tag === 'p' || tag === 'h3' || tag === 'h4' || tag === 'div') && (leadStrong || txt.length < 220));

        if (isNumberedStart) {
          flush();
          currentNum = parseInt(mLead[1], 10);
          currentNodes.push(el.outerHTML);
        } else if (currentNum != null) {
          currentNodes.push(el.outerHTML);
        } else if (bucket === 'thinking') {
          unnumberedThinkingNodes.push(el.outerHTML);
        }
      };

      Array.from(leaderContent.children).forEach(processNode);
      flush();

      // Fallback for studies with a single general/unnumbered Critical Thinking guide paragraph
      if (result.thinking.size === 0 && unnumberedThinkingNodes.length > 0) {
        const fbHtml = unnumberedThinkingNodes.join('');
        result.thinkingFallback = fbHtml;
        result.thinking.set(0, fbHtml);
        result.thinking.set(1, fbHtml);
      }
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
          if (item.tagName === 'P' && item.closest('li')) return;
          if (txt.length < 10 || item.querySelector('.q-bible-chips-row') || item.closest('.q-answer-popover')) return;

          // Determine question number (explicit 1. / Q1. or sequential index)
          const mQNum = txt.match(/^(?:Q\s*)?(\d+)\s*[.)\]:]/i);
          const tagLower = item.tagName.toLowerCase();
          if (!mQNum && tagLower === 'p') {
            // Skip non-question intro paragraphs inside question cards
            return;
          }
          if (!mQNum && tagLower === 'li' && item.parentElement && item.parentElement.tagName.toLowerCase() === 'ul') {
            // Skip unnumbered <ul><li> sub-bullets (e.g. "* ..." converted under Q1/Q2) so they don't get a 2nd 메모 chip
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
          const croppedAnswerHtml = (isThinkingItem ? (leaderMap.thinking.get(qNum) || leaderMap.thinkingFallback || leaderMap.thinking.get(0)) : leaderMap.questions.get(qNum)) || null;
          if (!refs.length && !croppedAnswerHtml && !qNum) return;

          const row = document.createElement('div');
          row.className = 'q-bible-chips-row';

          // 1. Per-question Bible verse chip(s)
          refs.forEach(ref => {
            const vRangeStr = ref.endV && ref.endV > ref.startV ? `${ref.startV}-${ref.endV}` : `${ref.startV}`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'q-bible-chip compact';
            btn.textContent = `📖 ${ref.ch}:${vRangeStr}`;
            btn._bsfaVerseRef = { book: baseBook, ch: ref.ch, startV: ref.startV, endV: ref.endV };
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
            ansBtn._bsfaAnswerHtml = croppedAnswerHtml;
            ansBtn._bsfaAnswerLabel = ansBtn.textContent;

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

          // 3. Per-question 📝 메모 / 📝 Note chip right next to 💡 해설
          const noteBtn = document.createElement('button');
          noteBtn.type = 'button';
          noteBtn.className = 'q-note-chip';
          noteBtn.textContent = isKo ? '📝 메모' : '📝 Note';
          noteBtn.title = isKo ? '이 질문에 대한 묵상 적기' : 'Write a note for this question';
          noteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof openNotesDrawer === 'function') openNotesDrawer();
          });
          row.appendChild(noteBtn);

          item.appendChild(row);
        });
      });
    }

    async function fetchLocalBibleChapter(langCode, bookOrder, chapterNum) {
      const order = Math.max(1, Math.min(66, Number(bookOrder) || 1));
      const maxCh = BIBLE_CHAPTER_COUNTS[order - 1] || 1;
      const chap = Math.max(1, Math.min(maxCh, Number(chapterNum) || 1));
      const cacheKey = `${langCode}:${order}`;

      if (!bibleBookCache.has(cacheKey)) {
        const prodMirrorBase = (typeof PROD_DATA_BASE === 'string' && PROD_DATA_BASE)
          ? PROD_DATA_BASE.replace(/\/+$/, '')
          : 'https://biblestudyfor.me';
        const urls = [
          `./data/bible/${langCode}/${order}.json`,
          `${prodMirrorBase}/data/bible/${langCode}/${order}.json`,
        ];
        let loaded = null;
        for (const u of urls) {
          try {
            const res = await fetch(u);
            if (res.ok) {
              const data = await res.json();
              if (data && data.chapters) { loaded = data; break; }
            }
          } catch (_) {}
        }
        bibleBookCache.set(cacheKey, loaded);
      }

      const bookData = bibleBookCache.get(cacheKey);
      if (langCode === 'km' && bookData) {
        const kmTrans = bookData.translation === 'NKRV' ? 'NKRV' : 'KRV';
        bibleState.activeKmTranslation = kmTrans;
        window.__bsfaActiveKmTranslation = kmTrans;
        const kmBtn = document.getElementById('btn-bible-view-km');
        if (kmBtn) {
          const isKoUi = (typeof state !== 'undefined' && state && state.lang === 'km');
          kmBtn.textContent = kmTrans === 'NKRV'
            ? (isKoUi ? '개역개정' : 'Korean (NKRV)')
            : (isKoUi ? '개역한글' : 'Korean (KRV)');
        }
      }
      if (bookData && bookData.chapters && bookData.chapters[String(chap)]) {
        return bookData.chapters[String(chap)];
      }

      // Last-resort KJV fallback via bible-api.com only if bundled ./data/bible/em/ JSON is missing
      if (langCode === 'em') {
        const kjvCacheKey = `kjv-api:${order}:${chap}`;
        if (bibleBookCache.has(kjvCacheKey)) return bibleBookCache.get(kjvCacheKey);
        const bookMeta = BIBLE_BOOKS.find(b => b.order === order);
        if (bookMeta) {
          try {
            const q = encodeURIComponent(`${bookMeta.en} ${chap}`);
            const res = await fetch(`https://bible-api.com/${q}?translation=kjv`);
            if (res.ok) {
              const json = await res.json();
              const verses = (json.verses || [])
                .map((v, idx) => ({
                  v: Number(v.verse != null ? v.verse : idx + 1),
                  text: String(v.text || '').replace(/\s+/g, ' ').trim()
                }))
                .filter(v => v.text.length > 0);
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

    async function fetchEsvChapterDetailed(bookOrder, chapterNum, forceRefresh) {
      const order = Math.max(1, Math.min(66, Number(bookOrder) || 1));
      const maxCh = BIBLE_CHAPTER_COUNTS[order - 1] || 1;
      const chap = Math.max(1, Math.min(maxCh, Number(chapterNum) || 1));

      if (!forceRefresh) {
        const cached = getCachedEsvChapter(order, chap);
        if (cached) {
          return {
            ok: true,
            fromCache: true,
            translation: 'ESV',
            bookOrder: cached.bookOrder,
            bookName: cached.bookName,
            chapter: cached.chapter,
            reference: cached.reference,
            verses: cached.verses,
            copyright: cached.copyright || ESV_MANDATORY_COPYRIGHT,
            attributionUrl: cached.attributionUrl || ESV_ATTRIBUTION_URL
          };
        }
      }

      let controller = null;
      let timeoutId = null;
      try {
        if (typeof AbortController !== 'undefined') {
          controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), ESV_FETCH_TIMEOUT_MS);
        }
        const url = `${ESV_API_ENDPOINT}?book=${encodeURIComponent(order)}&chapter=${encodeURIComponent(chap)}`;
        const fetchOpts = { headers: { Accept: 'application/json' } };
        if (controller) fetchOpts.signal = controller.signal;
        const res = await fetch(url, fetchOpts);
        if (timeoutId) clearTimeout(timeoutId);

        let json = null;
        try {
          json = await res.json();
        } catch (_) {
          json = null;
        }

        if (res.ok && json && json.ok && Array.isArray(json.verses) && json.verses.length) {
          const verses = json.verses
            .map((v, idx) => ({
              v: Number(v.verse != null ? v.verse : (v.v != null ? v.v : idx + 1)),
              text: String(v.text || '').replace(/\s+/g, ' ').trim()
            }))
            .filter(v => v.text.length > 0);

          if (verses.length) {
            const entry = {
              key: `${order}:${chap}`,
              bookOrder: order,
              bookName: String(json.bookName || ''),
              chapter: chap,
              reference: String(json.reference || ''),
              verses,
              copyright: String(json.copyright || ESV_MANDATORY_COPYRIGHT),
              attributionUrl: String(json.attributionUrl || ESV_ATTRIBUTION_URL),
              cachedAt: Date.now()
            };
            setCachedEsvChapter(entry);
            return {
              ok: true,
              fromCache: false,
              translation: 'ESV',
              bookOrder: entry.bookOrder,
              bookName: entry.bookName,
              chapter: entry.chapter,
              reference: entry.reference,
              verses: entry.verses,
              copyright: entry.copyright,
              attributionUrl: entry.attributionUrl
            };
          }
        }

        return {
          ok: false,
          status: res.status,
          error: (json && json.error) || (res.status === 503 ? 'ESV_NOT_CONFIGURED' : (res.status === 429 ? 'ESV_RATE_LIMITED' : 'ESV_API_ERROR')),
          message: (json && json.message) || ''
        };
      } catch (err) {
        if (timeoutId) clearTimeout(timeoutId);
        return {
          ok: false,
          status: 0,
          error: (err && err.name === 'AbortError') ? 'TIMEOUT' : 'NETWORK_ERROR',
          message: (err && err.message) ? String(err.message) : ''
        };
      }
    }

    async function fetchEnglishChapterWithFallback(bookOrder, chapterNum, forceRefresh) {
      const esvResult = await fetchEsvChapterDetailed(bookOrder, chapterNum, !!forceRefresh);
      if (esvResult.ok && Array.isArray(esvResult.verses) && esvResult.verses.length) {
        const capKey = `${Number(bookOrder)}:${Number(chapterNum)}`;
        const halfBookCap = ESV_HALF_BOOK_CAPS[capKey] || 0;
        const capped = halfBookCap > 0 && esvResult.verses.length > halfBookCap;
        const finalVerses = capped ? esvResult.verses.slice(0, halfBookCap) : esvResult.verses;
        return {
          ok: true,
          translation: 'ESV',
          isFallback: false,
          fromCache: !!esvResult.fromCache,
          bookName: esvResult.bookName || '',
          verses: finalVerses,
          isHalfBookCapped: capped,
          totalChapterVerses: esvResult.verses.length,
          copyright: esvResult.copyright || ESV_MANDATORY_COPYRIGHT,
          attributionUrl: esvResult.attributionUrl || ESV_ATTRIBUTION_URL
        };
      }

      // Automatic graceful fallback to bundled KJV (./data/bible/em/<order>.json, with bible-api.com last-resort)
      const kjvVerses = await fetchLocalBibleChapter('em', bookOrder, chapterNum);
      if (Array.isArray(kjvVerses) && kjvVerses.length) {
        return {
          ok: true,
          translation: 'KJV',
          isFallback: true,
          fallbackReason: esvResult.error || 'ESV_UNAVAILABLE',
          fromCache: false,
          bookName: '',
          verses: kjvVerses,
          copyright: '',
          attributionUrl: ''
        };
      }

      return {
        ok: false,
        translation: 'KJV',
        isFallback: true,
        fallbackReason: esvResult.error || 'ESV_UNAVAILABLE',
        esvError: esvResult,
        verses: null
      };
    }

    async function fetchBibleChapter(langCode, bookOrder, chapterNum) {
      if (langCode === 'km') {
        return fetchLocalBibleChapter('km', bookOrder, chapterNum);
      }
      if (langCode === 'em') {
        const res = await fetchEnglishChapterWithFallback(bookOrder, chapterNum, false);
        return res.ok ? res.verses : null;
      }
      return null;
    }

    function stepBibleChapter(delta) {
      const step = delta < 0 ? -1 : 1;
      let nextBook = Number(bibleState.bookOrder) || 1;
      let nextCh = Number(bibleState.chapter) || 1;
      const curMax = BIBLE_CHAPTER_COUNTS[nextBook - 1] || 1;

      if (step < 0) {
        if (nextCh > 1) {
          nextCh -= 1;
        } else if (nextBook > 1) {
          nextBook -= 1;
          nextCh = BIBLE_CHAPTER_COUNTS[nextBook - 1] || 1;
        } else {
          return false;
        }
      } else {
        if (nextCh < curMax) {
          nextCh += 1;
        } else if (nextBook < 66) {
          nextBook += 1;
          nextCh = 1;
        } else {
          return false;
        }
      }

      bibleState.bookOrder = nextBook;
      bibleState.chapter = nextCh;
      bibleState.highlightStart = null;
      bibleState.highlightEnd = null;
      bibleState.section = 'all';
      return renderBibleDrawer();
    }
    window.stepBibleChapter = stepBibleChapter;

    function createBibleChapterNav(koUI) {
      const order = Number(bibleState.bookOrder) || 1;
      const chap = Number(bibleState.chapter) || 1;
      const maxCh = BIBLE_CHAPTER_COUNTS[order - 1] || 1;
      const atStart = order === 1 && chap === 1;
      const atEnd = order === 66 && chap === maxCh;

      const nav = document.createElement('div');
      nav.className = 'bsfa-bible-chap-nav';
      nav.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:16px;';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'bible-select bsfa-chap-nav-btn';
      prevBtn.disabled = atStart;
      prevBtn.textContent = koUI ? '← 이전 장' : '← Prev Ch';
      prevBtn.addEventListener('click', () => stepBibleChapter(-1));

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'bible-select bsfa-chap-nav-btn';
      nextBtn.disabled = atEnd;
      nextBtn.textContent = koUI ? '다음 장 →' : 'Next Ch →';
      nextBtn.addEventListener('click', () => stepBibleChapter(1));

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      return nav;
    }

    function syncBibleDrawerExternalAnchors(bookMeta) {
      const nkrvEl = document.getElementById('link-bible-nkrv');
      const esvEl = document.getElementById('link-bible-esv');
      const bskUrl = buildBskoreaUrl(bibleState.bookOrder, bibleState.chapter);
      const enName = bookMeta ? bookMeta.en : 'Genesis';
      const esvUrl = `${ESV_ATTRIBUTION_URL}/${encodeURIComponent(enName + ' ' + bibleState.chapter)}/`;
      if (nkrvEl) nkrvEl.href = bskUrl;
      if (esvEl) esvEl.href = esvUrl;
    }

    const RECENT_BIBLE_KEY = 'bsfa_recent_bible_books';

    function recordRecentBibleBook(bookOrder, chapterNum) {
      try {
        const order = Number(bookOrder);
        const ch = Number(chapterNum) || 1;
        if (!(order >= 1 && order <= 66)) return;
        let list = [];
        try {
          const raw = JSON.parse(localStorage.getItem(RECENT_BIBLE_KEY) || '[]');
          if (Array.isArray(raw)) list = raw;
        } catch (_) {}
        list = list.filter((x) => x && Number(x.bookOrder) !== order);
        list.unshift({ bookOrder: order, chapter: ch, ts: Date.now() });
        localStorage.setItem(RECENT_BIBLE_KEY, JSON.stringify(list.slice(0, 5)));
      } catch (_) {}
    }

    function renderRecentBibleBooks() {
      const wrap = document.getElementById('bible-recent-books');
      if (!wrap) return;
      let list = [];
      try {
        const raw = JSON.parse(localStorage.getItem(RECENT_BIBLE_KEY) || '[]');
        if (Array.isArray(raw)) list = raw.filter((x) => x && Number(x.bookOrder) >= 1 && Number(x.bookOrder) <= 66);
      } catch (_) {}
      if (list.length < 2) {
        wrap.classList.add('hidden');
        wrap.innerHTML = '';
        return;
      }
      const isKo = state.lang === 'km';
      wrap.innerHTML = '';
      const label = document.createElement('span');
      label.className = 'bible-recent-label';
      label.textContent = isKo ? '최근' : 'Recent';
      wrap.appendChild(label);
      list.slice(0, 5).forEach((item) => {
        const meta = BIBLE_BOOKS.find((b) => Number(b.order) === Number(item.bookOrder));
        if (!meta) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bible-recent-chip' + (Number(item.bookOrder) === Number(bibleState.bookOrder) && Number(item.chapter) === Number(bibleState.chapter) ? ' active' : '');
        const shortName = isKo ? (meta.shortKo || meta.ko.slice(0, 2)) : (meta.shortEn || meta.en.slice(0, 3));
        btn.textContent = `${shortName} ${item.chapter}`;
        btn.title = isKo ? `${meta.ko} ${item.chapter}장` : `${meta.en} ${item.chapter}`;
        btn.addEventListener('click', () => {
          bibleState.bookOrder = Number(item.bookOrder);
          bibleState.chapter = Number(item.chapter) || 1;
          bibleState.highlightStart = null;
          bibleState.highlightEnd = null;
          recordRecentBibleBook(bibleState.bookOrder, bibleState.chapter);
          renderBibleDrawer();
        });
        wrap.appendChild(btn);
      });
      wrap.classList.remove('hidden');
    }

    function pulseVerseRow(target) {
      if (!target) return;
      const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      target.classList.remove('bsfa-verse-pulse');
      void target.offsetWidth;
      target.classList.add('bsfa-verse-pulse');
      setTimeout(() => target.classList.remove('bsfa-verse-pulse'), 1650);
    }

    function openBibleDrawer(bookOrder, chapterNum, startV, endV) {
      if (typeof closeNotesDrawer === 'function') {
        closeNotesDrawer(true);
      } else {
        document.getElementById('notes-drawer-backdrop')?.classList.add('hidden');
      }
      document.getElementById('aa-popover')?.classList.remove('open');
      document.getElementById('more-popover')?.classList.remove('open');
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
      if (wasHidden && typeof window.bsfaPushOverlay === 'function') {
        window.bsfaPushOverlay('bible');
      }
      try {
        const orderNum = Number(bibleState.bookOrder) || 1;
        const bookMeta = (typeof BIBLE_BOOKS !== 'undefined' && Array.isArray(BIBLE_BOOKS))
          ? BIBLE_BOOKS.find(b => Number(b.order) === orderNum)
          : null;
        const chNum = Number(bibleState.chapter) || 1;
        localStorage.setItem('bsfa_lastBible', JSON.stringify({
          bookOrder: orderNum,
          chapter: chNum,
          bookKo: bookMeta ? bookMeta.ko : '',
          bookEn: bookMeta ? bookMeta.en : '',
          ts: Date.now()
        }));
        recordRecentBibleBook(orderNum, chNum);
        if (typeof window.bsfaPrecacheOfflineUrls === 'function') {
          window.bsfaPrecacheOfflineUrls([`./data/bible/em/${orderNum}.json`]);
        }
      } catch (_) {}
      syncHalfSheetBtnLabel();
      renderBibleDrawer();
    }

    function getActiveKmLabel() {
      return bibleState.activeKmTranslation === 'KRV' ? '개역한글' : '개역개정';
    }

    function getActiveKmShortCode() {
      return bibleState.activeKmTranslation === 'KRV' ? 'KRV' : 'NKRV';
    }

    function updateBibleTransBadge(view, activeEn, isFallback) {
      const badgeEl = document.getElementById('lbl-bible-trans-badge');
      if (!badgeEl) return;
      const isKo = state.lang === 'km';
      const kmLabel = isKo ? getActiveKmLabel() : getActiveKmShortCode();
      if (view === 'km') {
        if (isKo) {
          badgeEl.textContent = getActiveKmLabel() === '개역개정' ? '개역개정 · 대한성서공회' : '개역한글';
        } else {
          badgeEl.textContent = getActiveKmShortCode() === 'NKRV' ? 'NKRV · (재)대한성서공회' : 'KRV';
        }
      } else if (view === 'em') {
        badgeEl.textContent = isFallback || activeEn === 'KJV' ? (isKo ? 'KJV (임시)' : 'KJV (Temp)') : 'ESV · Crossway';
      } else {
        badgeEl.textContent = isFallback || activeEn === 'KJV' ? `${kmLabel} · KJV` : `${kmLabel} · ESV`;
      }
      const kmBtn = document.getElementById('btn-bible-view-km');
      if (kmBtn) {
        kmBtn.textContent = isKo ? getActiveKmLabel() : `Korean (${getActiveKmShortCode()})`;
      }
    }

    async function renderBibleDrawer(forceRefresh) {
      const renderToken = ++bibleRenderSeq;
      const koUI = state.lang === 'km';
      const secSel = document.getElementById('bible-sec-select');
      const bookSel = document.getElementById('bible-book-select');
      const chSel = document.getElementById('bible-ch-select');
      const bodyEl = document.getElementById('bible-drawer-body');
      const verseJumpEl = document.getElementById('bible-verse-jump');

      if (bibleState.view !== 'km' && bibleState.view !== 'em' && bibleState.view !== 'parallel') {
        bibleState.view = koUI ? 'km' : 'em';
      }
      const view = bibleState.view;

      const headingEl = document.getElementById('lbl-bible-heading');
      const hintEl = document.getElementById('lbl-bible-hint');
      if (headingEl) headingEl.textContent = koUI ? '성경 말씀' : 'Holy Bible';
      if (hintEl) hintEl.textContent = koUI ? '구절을 누르면 복사됩니다' : 'Tap any verse to copy';
      if (verseJumpEl) verseJumpEl.classList.remove('hidden');

      updateBibleTransBadge(view, bibleState.activeEnTranslation || 'ESV', false);

      document.querySelectorAll('[data-bible-view]').forEach(b => {
        b.classList.toggle('active', b.dataset.bibleView === view);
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

      const bookMeta = BIBLE_BOOKS.find(b => b.order === bibleState.bookOrder) || { order: 1, ko: '창세기', en: 'Genesis' };
      const syncEl = document.getElementById('lbl-bible-sync');
      if (syncEl) {
        syncEl.textContent = `${koUI ? bookMeta.ko : bookMeta.en} ${bibleState.chapter}${koUI ? '장' : ''}`;
      }
      syncBibleDrawerExternalAnchors(bookMeta);

      bodyEl.innerHTML = `<div class="skeleton" style="height:20px;width:60%;margin-bottom:12px;"></div><div class="skeleton" style="height:120px;width:100%;"></div>`;

      const needsKm = view === 'km' || view === 'parallel';
      const needsEm = view === 'em' || view === 'parallel';

      const [kmVerses, enResult] = await Promise.all([
        needsKm ? fetchLocalBibleChapter('km', bibleState.bookOrder, bibleState.chapter) : Promise.resolve(null),
        needsEm ? fetchEnglishChapterWithFallback(bibleState.bookOrder, bibleState.chapter, !!forceRefresh) : Promise.resolve(null)
      ]);
      if (renderToken !== bibleRenderSeq) return;

      const emVerses = (enResult && enResult.ok) ? enResult.verses : null;
      const isEnFallback = !!(enResult && enResult.ok && enResult.isFallback);
      const esvExtLink = document.getElementById('link-bible-esv');
      if (esvExtLink) {
        esvExtLink.classList.toggle('hidden', !(needsEm && isEnFallback));
      }
      if (needsEm && enResult && enResult.ok) {
        const activeEn = enResult.translation === 'KJV' ? 'KJV' : 'ESV';
        bibleState.activeEnTranslation = activeEn;
        window.__bsfaActiveEnTranslation = activeEn;
        updateBibleTransBadge(view, activeEn, isEnFallback);
      } else if (view === 'km') {
        updateBibleTransBadge('km', bibleState.activeEnTranslation || 'ESV', false);
      }

      bodyEl.innerHTML = '';

      const missingAll = (view === 'km' && !kmVerses) ||
        (view === 'em' && !emVerses) ||
        (view === 'parallel' && !kmVerses && !emVerses);

      if (missingAll) {
        const bskUrl = buildBskoreaUrl(bibleState.bookOrder, bibleState.chapter);
        const esvDirectUrl = `${ESV_ATTRIBUTION_URL}/${encodeURIComponent(bookMeta.en + ' ' + bibleState.chapter)}/`;
        const isOfflineNow = (typeof navigator !== 'undefined' && navigator.onLine === false);
        const card = document.createElement('div');
        card.className = 'bsfa-esv-status';
        card.innerHTML = `
          <h4 class="bsfa-esv-status-title">${escapeHtml(isOfflineNow
            ? (koUI ? '오프라인 상태입니다' : "You're Offline")
            : (koUI ? '성경 본문을 불러올 수 없습니다' : 'Unable to Load Bible Passage'))}</h4>
          <p class="bsfa-esv-status-msg">${escapeHtml(isOfflineNow
            ? (koUI ? '이 장은 아직 기기에 저장되지 않았습니다. 인터넷에 연결되면 바로 불러올 수 있습니다.' : "This chapter isn't saved offline yet. Reconnect to load it.")
            : (koUI ? '인터넷 연결을 확인한 뒤 다시 시도해 주세요.' : 'Please check your connection and try again.'))}</p>
          <div class="bsfa-esv-status-actions">
            <button type="button" class="bsfa-esv-retry-btn" id="btn-bible-retry">${koUI ? '↻ 다시 시도' : '↻ Retry'}</button>
            <a class="bsfa-esv-ext-link" href="${escapeHtml(view === 'km' ? bskUrl : esvDirectUrl)}" target="_blank" rel="noopener noreferrer">${view === 'km' ? '개역개정 ↗' : 'ESV.org ↗'}</a>
          </div>
        `;
        card.querySelector('#btn-bible-retry')?.addEventListener('click', () => renderBibleDrawer(true));
        bodyEl.appendChild(card);
        bodyEl.appendChild(createBibleChapterNav(koUI));
        return;
      }

      // Subtle, non-intrusive inline pill note when automatically falling back to KJV
      if (needsEm && isEnFallback) {
        const pill = document.createElement('div');
        pill.className = 'bsfa-esv-fallback-pill';
        pill.setAttribute('role', 'status');
        pill.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:6px 11px;border-radius:999px;background:var(--accent-soft);border:1px solid var(--border);font-size:12px;color:var(--text-muted);';
        pill.innerHTML = `
          <span>${escapeHtml(koUI ? 'KJV로 표시 중 (ESV 일시 연결 불가)' : 'Showing KJV (ESV temporarily unavailable)')}</span>
          <button type="button" id="btn-esv-fallback-retry" style="border:none;background:transparent;color:var(--accent);font-size:12px;font-weight:700;cursor:pointer;padding:0 2px;">${koUI ? '↻ ESV 다시 시도' : '↻ Retry ESV'}</button>
        `;
        pill.querySelector('#btn-esv-fallback-retry')?.addEventListener('click', () => renderBibleDrawer(true));
        bodyEl.appendChild(pill);
      }

      const activeEnTag = bibleState.activeEnTranslation || 'ESV';
      const enBookName = (enResult && enResult.ok && enResult.bookName) || bookMeta.en;

      if (view === 'parallel') {
        const kmMap = new Map();
        const emMap = new Map();
        const verseNums = [];
        const seenNums = new Set();

        (kmVerses || []).forEach((v, idx) => {
          const n = Number(v && v.v != null ? v.v : idx + 1);
          kmMap.set(n, v);
          if (!seenNums.has(n)) { seenNums.add(n); verseNums.push(n); }
        });
        (emVerses || []).forEach((v, idx) => {
          const n = Number(v && v.v != null ? v.v : idx + 1);
          emMap.set(n, v);
          if (!seenNums.has(n)) { seenNums.add(n); verseNums.push(n); }
        });
        verseNums.sort((a, b) => a - b);

        verseNums.forEach(vNum => {
          const kv = kmMap.get(vNum) || null;
          const ev = emMap.get(vNum) || null;
          const row = document.createElement('div');
          const isHl = bibleState.highlightStart && vNum >= bibleState.highlightStart && vNum <= (bibleState.highlightEnd || bibleState.highlightStart);
          row.className = 'bible-verse-row' + (isHl ? ' highlighted' : '');
          row.id = `bible-v-${vNum}`;
          const kvNumLabel = (kv && kv.vLabel) ? escapeHtml(kv.vLabel) : vNum;
          const kvHeadingHtml = (kv && kv.heading)
            ? `<div class="bible-sec-heading" style="font-size:0.78rem;font-weight:700;color:var(--accent);margin:6px 0 3px;">${escapeHtml(kv.heading)}</div>`
            : '';
          row.innerHTML = `${kvHeadingHtml}<div class="bible-parallel-grid">
            <div><span class="bible-vnum">${kvNumLabel}</span><span class="bible-vtext-ko">${escapeHtml(kv ? kv.text : '—')}</span></div>
            <div><span class="bible-vnum">${vNum}</span><span class="bible-vtext-en">${escapeHtml(ev ? ev.text : '—')}</span></div>
          </div>`;

          row.addEventListener('click', () => {
            const bName = koUI ? bookMeta.ko : enBookName;
            const kmLabel = getActiveKmLabel();
            const parts = [`${bName} ${bibleState.chapter}:${(kv && kv.vLabel) || vNum} (${kmLabel} · ${activeEnTag})`];
            if (kv && kv.text) parts.push(kv.text);
            if (ev && ev.text) parts.push(ev.text);
            const txt = parts.join('\n');
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
            showToast(koUI ? `${vNum}절 말씀이 복사되었습니다` : `Copied verse ${vNum}`);
          });
          bodyEl.appendChild(row);
        });
      } else {
        const list = view === 'km' ? (kmVerses || []) : (emVerses || []);
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const vNum = Number(item && item.v != null ? item.v : i + 1);
          const row = document.createElement('div');
          const isHl = bibleState.highlightStart && vNum >= bibleState.highlightStart && vNum <= (bibleState.highlightEnd || bibleState.highlightStart);
          row.className = 'bible-verse-row' + (isHl ? ' highlighted' : '');
          row.id = `bible-v-${vNum}`;

          if (view === 'km') {
            const vNumLabel = (item && item.vLabel) ? escapeHtml(item.vLabel) : vNum;
            const secHeadingHtml = (item && item.heading)
              ? `<div class="bible-sec-heading" style="font-size:0.8rem;font-weight:700;color:var(--accent);margin:8px 0 3px;width:100%;">${escapeHtml(item.heading)}</div>`
              : '';
            row.innerHTML = `${secHeadingHtml}<span class="bible-vnum">${vNumLabel}</span><span class="bible-vtext-ko">${escapeHtml(item ? item.text : '')}</span>`;
          } else {
            row.innerHTML = `<span class="bible-vnum">${vNum}</span><span class="bible-vtext-en">${escapeHtml(item ? item.text : '')}</span>`;
          }

          row.addEventListener('click', () => {
            const kmLabel = getActiveKmLabel();
            const vRefLabel = (item && item.vLabel) || vNum;
            const txt = view === 'km'
              ? `${bookMeta.ko} ${bibleState.chapter}:${vRefLabel} (${kmLabel}) — ${item ? item.text : ''}`
              : `${enBookName} ${bibleState.chapter}:${vNum} (${activeEnTag}) — ${item ? item.text : ''}`;
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
            showToast(koUI ? `${vNum}절 말씀이 복사되었습니다` : `Copied verse ${vNum}`);
          });
          bodyEl.appendChild(row);
        }
      }

      bodyEl.appendChild(createBibleChapterNav(koUI));

      // Mandatory Korean Bible Society ((재)대한성서공회) Attribution Footer whenever NKRV is rendered
      if (needsKm && kmVerses && bibleState.activeKmTranslation === 'NKRV') {
        const kmBookData = bibleBookCache.get(`km:${bibleState.bookOrder}`);
        const nkrvCopyText = koUI
          ? ((kmBookData && kmBookData.copyright) || NKRV_MANDATORY_COPYRIGHT_KO)
          : NKRV_MANDATORY_COPYRIGHT_EN;
        const kmFooter = document.createElement('footer');
        kmFooter.className = 'bsfa-esv-footer bsfa-nkrv-footer';
        kmFooter.innerHTML = `
          <p class="bsfa-esv-copyright">
            ${escapeHtml(nkrvCopyText)}
            <a href="${escapeHtml(BSKOREA_PLATFORM_URL)}" target="_blank" rel="noopener noreferrer">${koUI ? '대한성서공회 ↗' : 'bskorea.or.kr ↗'}</a>
          </p>
        `;
        bodyEl.appendChild(kmFooter);
      }

      // Mandatory Crossway ESV Attribution Footer whenever ESV text is rendered
      if (needsEm && enResult && enResult.ok && enResult.translation === 'ESV') {
        const footer = document.createElement('footer');
        footer.className = 'bsfa-esv-footer';
        const attrUrl = enResult.attributionUrl || ESV_ATTRIBUTION_URL;
        const chUrl = `${ESV_ATTRIBUTION_URL}/${encodeURIComponent(enBookName + ' ' + bibleState.chapter)}/`;
        const capNotice = enResult.isHalfBookCapped
          ? `<p class="bsfa-esv-cap-note">${koUI
              ? `Crossway 저작권 정책(한 권의 50% 미만)에 따라 ESV는 ${enResult.verses.length}절까지 표시됩니다. 전체 본문은 <a href="${escapeHtml(chUrl)}" target="_blank" rel="noopener noreferrer">ESV.org ↗</a>에서 읽을 수 있습니다.`
              : `Per Crossway ESV policy (&lt;50% of any book), verses 1–${enResult.verses.length} are shown here. Read the full chapter on <a href="${escapeHtml(chUrl)}" target="_blank" rel="noopener noreferrer">ESV.org ↗</a>.`
            }</p>`
          : '';
        footer.innerHTML = `${capNotice}
          <p class="bsfa-esv-copyright">
            ${escapeHtml(enResult.copyright || ESV_MANDATORY_COPYRIGHT)}
            <a href="${escapeHtml(attrUrl)}" target="_blank" rel="noopener noreferrer">esv.org ↗</a>
          </p>
        `;
        bodyEl.appendChild(footer);
      }

      renderRecentBibleBooks();
      if (bibleState.highlightStart) {
        const target = document.getElementById(`bible-v-${bibleState.highlightStart}`);
        if (target) setTimeout(() => pulseVerseRow(target), 60);
      }
    }

    (function initBibleDrawerControls() {
      const backdrop = document.getElementById('bible-drawer-backdrop');
      document.getElementById('dock-bible')?.addEventListener('click', () => openBibleDrawer());
      window.closeBibleDrawer = (fromPopstate) => {
        if (!backdrop || backdrop.classList.contains('hidden')) return;
        backdrop.classList.add('hidden');
        backdrop.classList.remove('is-half-sheet');
        const halfBtn = document.getElementById('btn-bible-half-sheet');
        if (halfBtn) {
          halfBtn.setAttribute('aria-pressed', 'false');
          halfBtn.classList.remove('active');
        }
        if (typeof window.bsfaPopOverlayIfTop === 'function') {
          window.bsfaPopOverlayIfTop('bible', fromPopstate);
        }
      };
      document.getElementById('btn-close-bible-drawer')?.addEventListener('click', () => window.closeBibleDrawer(false));
      backdrop?.addEventListener('click', (e) => { if (e.target === backdrop) window.closeBibleDrawer(false); });

      // v0.2.8: Native-grade background scroll lock & 60fps GPU swipe-down-to-dismiss for all mobile bottom sheets
      const SHEET_BACKDROP_IDS = [
        'bible-drawer-backdrop',
        'notes-drawer-backdrop',
        'bsfa-qt-history-modal',
        'bsfa-toc-sheet',
        'bsfa-app-guide-modal'
      ];

      function syncSheetBodyLock() {
        const shouldLock = SHEET_BACKDROP_IDS.some((id) => {
          const el = document.getElementById(id);
          if (!el) return false;
          if (el.classList.contains('hidden')) {
            el.querySelector('.bsfa-no-enter-anim')?.classList.remove('bsfa-no-enter-anim');
            return false;
          }
          // In half-sheet split mode, let user scroll the Q.T. page behind the drawer
          if (id === 'bible-drawer-backdrop' && el.classList.contains('is-half-sheet')) return false;
          return true;
        });
        document.documentElement.classList.toggle('bsfa-sheet-open', shouldLock);
        document.body.classList.toggle('bsfa-sheet-open', shouldLock);
      }

      if (typeof MutationObserver === 'function') {
        const lockObserver = new MutationObserver(syncSheetBodyLock);
        SHEET_BACKDROP_IDS.forEach((id) => {
          const el = document.getElementById(id);
          if (el) lockObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
        });
      }
      syncSheetBodyLock();

      function attachDrawerSwipeDismiss(backdropEl, getCloseFn) {
        if (!backdropEl || backdropEl.dataset.swipeDismissBound === '1') return;
        const sheet = backdropEl.querySelector('.bible-drawer, .bsfa-sheet-card, .bsfa-guide-sheet');
        const handle = backdropEl.querySelector('.drawer-drag-handle');
        const head = backdropEl.querySelector('.bible-drawer-head, .bsfa-sheet-head, .bsfa-ag-head');
        const body = backdropEl.querySelector('.bible-drawer-body, .bsfa-sheet-list, .bsfa-ag-body');
        if (!sheet) return;
        backdropEl.dataset.swipeDismissBound = '1';

        let tracking = false;
        let dragging = false;
        let dismissing = false;
        let fromHeader = false;
        let startY = 0;
        let startX = 0;
        let startTime = 0;
        let lastDy = 0;
        let rafId = 0;
        let pendingY = 0;
        let snapTimer = 0;

        function cancelRaf() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }

        function resetSheetStyles(isClosing) {
          cancelRaf();
          if (snapTimer) { clearTimeout(snapTimer); snapTimer = 0; }
          dismissing = false;
          sheet.classList.remove('is-dragging', 'is-snapping');
          if (isClosing) {
            sheet.classList.remove('bsfa-no-enter-anim');
          } else {
            // Keep entrance animation suppressed while sheet stays open so CSS never replays bsfaDrawerBottomIn
            sheet.classList.add('bsfa-no-enter-anim');
          }
          backdropEl.classList.remove('is-dragging-backdrop');
          sheet.style.transform = '';
          backdropEl.style.backgroundColor = '';
        }

        function paintFrame() {
          rafId = 0;
          const y = pendingY;
          sheet.style.transform = `translate3d(0, ${y}px, 0)`;
          if (!backdropEl.classList.contains('is-half-sheet')) {
            // Only fade backdrop tint — NEVER backdropEl.style.opacity (which fades the white sheet itself!)
            const alpha = Math.max(0.08, 0.5 * (1 - (Math.max(0, y) / 460)));
            backdropEl.style.backgroundColor = `rgba(18, 16, 14, ${alpha.toFixed(3)})`;
          }
        }

        function schedulePaint(y) {
          pendingY = y;
          if (!rafId) rafId = requestAnimationFrame(paintFrame);
        }

        function onTouchStart(e) {
          if (dismissing) return;
          if (typeof window !== 'undefined' && window.innerWidth > 640) return;
          if (!e.touches || e.touches.length !== 1) return;
          if (backdropEl.classList.contains('hidden')) return;
          if (backdropEl.classList.contains('notes-editing-mode')) return;
          const target = e.target;
          const inHandle = Boolean(handle && handle.contains(target));
          const inHead = Boolean(head && head.contains(target));
          const inBody = Boolean(body && body.contains(target));
          if (!inHandle && !inHead && !inBody) return;
          if (!inHandle && target && target.closest && target.closest('button, select, input, textarea, a, label')) return;
          if (inBody && !inHandle && !inHead && body.scrollTop > 1) return;

          if (snapTimer) { clearTimeout(snapTimer); snapTimer = 0; }
          tracking = true;
          dragging = false;
          fromHeader = inHandle || inHead;
          startY = e.touches[0].clientY;
          startX = e.touches[0].clientX;
          startTime = Date.now();
          lastDy = 0;
        }

        function onTouchMove(e) {
          if (!tracking || dismissing || !e.touches || e.touches.length !== 1) return;
          const dy = e.touches[0].clientY - startY;
          const dx = e.touches[0].clientX - startX;

          if (!dragging) {
            if (fromHeader) {
              if (Math.abs(dx) > Math.abs(dy) * 1.15 && Math.abs(dx) > 6) {
                tracking = false;
                return;
              }
              if (Math.abs(dy) < 2) return;
            } else {
              if (dy <= 0) {
                tracking = false;
                return;
              }
              if (Math.abs(dx) > Math.abs(dy) * 0.9) {
                tracking = false;
                return;
              }
              if (body && body.scrollTop > 1) {
                tracking = false;
                return;
              }
              if (dy < 2) return;
            }
            dragging = true;
            sheet.classList.remove('is-snapping');
            sheet.classList.add('is-dragging');
            backdropEl.classList.add('is-dragging-backdrop');
          }

          if (dragging) {
            if (e.cancelable) e.preventDefault();
            const renderY = dy < 0 ? Math.round(dy * 0.16) : Math.round(dy);
            lastDy = Math.max(0, dy);
            schedulePaint(renderY);
          }
        }

        function onTouchEnd() {
          if (!tracking || dismissing) return;
          const wasDragging = dragging;
          const dy = lastDy;
          const dt = Math.max(1, Date.now() - startTime);
          tracking = false;
          dragging = false;
          lastDy = 0;

          if (!wasDragging) return;
          cancelRaf();

          const velocity = dy / dt;
          const sheetH = sheet.getBoundingClientRect().height || 520;
          const shouldDismiss = dy >= Math.min(75, sheetH * 0.16) || (velocity >= 0.35 && dy >= 30);

          backdropEl.classList.remove('is-dragging-backdrop');
          sheet.classList.remove('is-dragging');
          sheet.classList.add('is-snapping');

          if (shouldDismiss) {
            dismissing = true;
            if (typeof window.bsfaHaptic === 'function') window.bsfaHaptic('light');
            sheet.style.transform = 'translate3d(0, 100%, 0)';
            if (!backdropEl.classList.contains('is-half-sheet')) {
              backdropEl.style.backgroundColor = 'rgba(18, 16, 14, 0)';
            }
            const closeFn = getCloseFn();
            snapTimer = setTimeout(() => {
              // Skip motion.js .bsfa-exiting so the already-offscreen sheet NEVER teleports back to y=0
              backdropEl.dataset.skipExitAnim = '1';
              if (typeof closeFn === 'function') closeFn(false);
              resetSheetStyles(true);
              syncSheetBodyLock();
            }, 190);
          } else {
            sheet.classList.add('bsfa-no-enter-anim');
            sheet.style.transform = 'translate3d(0, 0, 0)';
            backdropEl.style.backgroundColor = '';
            snapTimer = setTimeout(() => resetSheetStyles(false), 210);
          }
        }

        sheet.addEventListener('touchstart', onTouchStart, { passive: true });
        sheet.addEventListener('touchmove', onTouchMove, { passive: false });
        sheet.addEventListener('touchend', onTouchEnd, { passive: true });
        sheet.addEventListener('touchcancel', onTouchEnd, { passive: true });
      }

      window.bsfaAttachSheetSwipeDismiss = attachDrawerSwipeDismiss;
      attachDrawerSwipeDismiss(backdrop, () => window.closeBibleDrawer);
      attachDrawerSwipeDismiss(document.getElementById('notes-drawer-backdrop'), () => window.closeNotesDrawer);
      attachDrawerSwipeDismiss(document.getElementById('bsfa-qt-history-modal'), () => () => document.getElementById('bsfa-qt-hist-close')?.click());
      attachDrawerSwipeDismiss(document.getElementById('bsfa-toc-sheet'), () => () => document.getElementById('bsfa-toc-close')?.click());
      attachDrawerSwipeDismiss(document.getElementById('bsfa-app-guide-modal'), () => () => document.getElementById('bsfa-ag-close')?.click());

      // v0.2.8: Ensure all non-blocking modals support backdrop tap-to-close on mobile
      [
        ['report-modal', 'btn-close-report'],
        ['ios-install-modal', 'btn-close-ios-install'],
        ['cloud-sync-prompt-modal', 'btn-close-cloud-prompt'],
        ['post-install-handoff', 'btn-close-handoff'],
        ['qt-blessing-modal', 'btn-close-qt-blessing']
      ].forEach(([modalId, closeBtnId]) => {
        const m = document.getElementById(modalId);
        if (!m || m.dataset.backdropTapBound === '1') return;
        m.dataset.backdropTapBound = '1';
        m.addEventListener('click', (e) => {
          if (e.target !== m) return;
          const btn = document.getElementById(closeBtnId);
          if (btn) btn.click();
          else m.classList.add('hidden');
        });
      });

      document.getElementById('bible-sec-select')?.addEventListener('change', (e) => {
        bibleState.section = e.target.value;
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        renderBibleDrawer();
      });
      document.getElementById('bible-book-select')?.addEventListener('change', (e) => {
        bibleState.bookOrder = Number(e.target.value);
        bibleState.chapter = 1;
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        recordRecentBibleBook(bibleState.bookOrder, bibleState.chapter);
        renderBibleDrawer();
      });
      document.getElementById('bible-ch-select')?.addEventListener('change', (e) => {
        bibleState.chapter = Number(e.target.value);
        bibleState.highlightStart = null; bibleState.highlightEnd = null;
        recordRecentBibleBook(bibleState.bookOrder, bibleState.chapter);
        renderBibleDrawer();
      });
      document.getElementById('bible-verse-jump')?.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (v > 0) {
          bibleState.highlightStart = v;
          bibleState.highlightEnd = v;
          document.querySelectorAll('#bible-drawer-body .bible-verse-row.highlighted').forEach((r) => r.classList.remove('highlighted'));
          const target = document.getElementById(`bible-v-${v}`);
          if (target) {
            target.classList.add('highlighted');
            pulseVerseRow(target);
          }
        }
      });
      document.querySelectorAll('[data-bible-view]').forEach(btn => {
        btn.addEventListener('click', () => {
          const nextView = btn.dataset.bibleView;
          if (nextView === 'km' || nextView === 'em' || nextView === 'parallel') {
            bibleState.view = nextView;
            renderBibleDrawer();
          }
        });
      });

      const syncBibleBtnLabel = () => {
        const isKo = state.lang === 'km';
        const lbl = document.getElementById('lbl-dock-bible');
        if (lbl) lbl.textContent = isKo ? '성경' : 'Bible';
        const versePh = isKo ? '절' : 'v.';
        const vj = document.getElementById('bible-verse-jump');
        if (vj) vj.placeholder = versePh;
        if (backdrop && !backdrop.classList.contains('hidden')) {
          if (bibleState.view !== 'parallel') {
            bibleState.view = isKo ? 'km' : 'em';
          }
          renderBibleDrawer();
        }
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
      if (inBtn) inBtn.textContent = isKo ? '알림 받기' : 'Opt In (Turn On)';
      if (outBtn) outBtn.textContent = isKo ? '알림 끄기' : 'Opt Out (No)';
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
      const title = testPrefix + (isKo ? 'Bible Study For Me 새 업데이트' : 'Bible Study For Me — New Update');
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

      // Notification auto-popup removed per user request (never interrupts users).
    }
    wireNotiControls();

    window.bsfaGetCachedBibleVerses = function bsfaGetCachedBibleVerses() {
      const results = [];
      try {
        bibleBookCache.forEach((val, key) => {
          if (!val) return;
          if (String(key).startsWith('kjv-api:') && Array.isArray(val)) {
            const parts = String(key).split(':');
            const bookOrder = Number(parts[1]) || 0;
            const chapter = Number(parts[2]) || 0;
            val.forEach(item => {
              if (item && item.text) {
                results.push({ lang: 'em', trans: 'KJV', bookOrder, chapter, v: Number(item.v) || 1, text: String(item.text) });
              }
            });
          } else if (val.chapters && typeof val.chapters === 'object') {
            const parts = String(key).split(':');
            const lang = parts[0] || 'km';
            const bookOrder = Number(parts[1]) || 0;
            Object.keys(val.chapters).forEach(chKey => {
              const chArr = val.chapters[chKey];
              if (!Array.isArray(chArr)) return;
              const chapter = Number(chKey) || 0;
              chArr.forEach(item => {
                if (item && item.text) {
                  results.push({ lang, trans: lang === 'km' ? (val.translation === 'NKRV' ? '개역개정' : '개역한글') : 'EN', bookOrder, chapter, v: Number(item.v) || 1, text: String(item.text) });
                }
              });
            });
          }
        });
        esvMemoryCache.forEach((val, key) => {
          if (!val || !Array.isArray(val.verses)) return;
          const parts = String(val.key || key).split(':');
          const bookOrder = Number(parts[0]) || 0;
          const chapter = Number(parts[1]) || 0;
          val.verses.forEach(item => {
            if (item && item.text) {
              results.push({ lang: 'em', trans: 'ESV', bookOrder, chapter, v: Number(item.v) || 1, text: String(item.text) });
            }
          });
        });
      } catch (_) {}
      return results;
    };

    // =========================================================================
    // v0.2.6: Half-Sheet Split Toggle for #bible-drawer-backdrop & Inline Q.T. Passage Card
    // =========================================================================
    function syncHalfSheetBtnLabel() {
      const bd = document.getElementById('bible-drawer-backdrop');
      const btn = document.getElementById('btn-bible-half-sheet');
      if (!bd || !btn) return;
      const isHalf = bd.classList.contains('is-half-sheet');
      const isKo = state.lang === 'km';
      btn.setAttribute('aria-pressed', isHalf ? 'true' : 'false');
      btn.classList.toggle('is-active', isHalf);
      btn.textContent = isHalf
        ? (isKo ? '⬜ 전체' : '⬜ Full')
        : (isKo ? '⬒ 반화면' : '⬒ Split');
    }

    document.getElementById('btn-bible-half-sheet')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const bd = document.getElementById('bible-drawer-backdrop');
      if (!bd) return;
      bd.classList.toggle('is-half-sheet');
      syncHalfSheetBtnLabel();
    });

    // =========================================================================
    // v0.5.0: Inline Bible Reference Parser & Verse Lookup API (for Notes Editor)
    // =========================================================================
    window.BSFA_BIBLE_CHAPTER_COUNTS = BIBLE_CHAPTER_COUNTS;

    const BSFA_KO_BOOK_ABBRS = [
      '창','출','레','민','신','수','삿','룻','삼상','삼하','왕상','왕하','대상','대하','스','느','에','욥','시','잠',
      '전','아','사','렘','애','겔','단','호','욜','암','옵','욘','미','나','합','습','학','슥','말',
      '마','막','눅','요','행','롬','고전','고후','갈','엡','빌','골','살전','살후','딤전','딤후','딛','몬','히','약',
      '벧전','벧후','요일','요이','요삼','유','계'
    ];
    const BSFA_EN_BOOK_ALIASES = {
      1:['gen','ge','gn'], 2:['exod','exo','ex'], 3:['lev','le','lv'], 4:['num','nu','nm','nb'], 5:['deut','deu','dt'],
      6:['josh','jos','jsh'], 7:['judg','jdg','jg','jdgs'], 8:['ruth','rth','ru'],
      9:['1sam','1sa','1sm','1s'], 10:['2sam','2sa','2sm','2s'], 11:['1kgs','1ki','1k','1kings'], 12:['2kgs','2ki','2k','2kings'],
      13:['1chr','1ch','1chron'], 14:['2chr','2ch','2chron'], 15:['ezra','ezr'], 16:['neh','ne'], 17:['esth','est','es'],
      18:['job','jb'], 19:['ps','psa','psm','pss','psalm','psalms'], 20:['prov','pro','prv','pr'], 21:['eccl','ecc','ec','qoh'],
      22:['song','sos','so','sng','cant','songofsolomon','songofsongs'], 23:['isa','is'], 24:['jer','je','jr'], 25:['lam','la'],
      26:['ezek','eze','ezk'], 27:['dan','da','dn'], 28:['hos','ho'], 29:['joel','joe','jl'], 30:['amos','amo','am'],
      31:['obad','oba','ob'], 32:['jonah','jon','jnh'], 33:['mic','mc'], 34:['nah','na'], 35:['hab','hb'],
      36:['zeph','zep','zp'], 37:['hag','hg'], 38:['zech','zec','zc'], 39:['mal','ml'],
      40:['matt','mat','mt'], 41:['mark','mrk','mar','mk','mr'], 42:['luke','luk','lk'], 43:['john','joh','jhn','jn'],
      44:['acts','act','ac'], 45:['rom','ro','rm'], 46:['1cor','1co'], 47:['2cor','2co'], 48:['gal','ga'],
      49:['eph','ep'], 50:['phil','php','pp'], 51:['col','co'], 52:['1thess','1thes','1th'], 53:['2thess','2thes','2th'],
      54:['1tim','1ti'], 55:['2tim','2ti'], 56:['titus','tit','ti'], 57:['phlm','phm','pm'], 58:['heb','he'],
      59:['jas','jam','jm','james'], 60:['1pet','1pe','1pt','1p'], 61:['2pet','2pe','2pt','2p'],
      62:['1john','1jn','1jo','1j'], 63:['2john','2jn','2jo','2j'], 64:['3john','3jn','3jo','3j'],
      65:['jude','jud','jd'], 66:['rev','re','rv','revelation']
    };

    window.bsfaParseBibleRef = function bsfaParseBibleRef(rawInput) {
      const cleaned = String(rawInput || '').trim().replace(/[～~–—]/g, '-').replace(/\s+/g, ' ');
      if (!cleaned) return null;

      // Match: <book name> <chapter> (optional : or 장 <startVerse> (optional - <endVerse>))
      const m = cleaned.match(/^(.+?)\s*(\d+)\s*(?:(?:장\s*)?[:장.\s]\s*(\d+)(?:\s*[-]\s*(\d+))?\s*절?|(?:장)?)?$/);
      if (!m) return null;

      const rawBook = (m[1] || '').trim();
      const chRaw = parseInt(m[2], 10);
      const vStartRaw = m[3] ? parseInt(m[3], 10) : 1;
      const vEndRaw = m[4] ? parseInt(m[4], 10) : vStartRaw;
      if (!rawBook || !chRaw || chRaw < 1) return null;

      const normKo = rawBook.replace(/\s+/g, '');
      const normEn = rawBook.toLowerCase().replace(/[^a-z0-9]/g, '');

      let matchedBook = null;
      // 1. Exact Korean full name or standard Korean abbreviation
      for (let i = 0; i < BIBLE_BOOKS.length; i++) {
        const b = BIBLE_BOOKS[i];
        if (b.ko === normKo || BSFA_KO_BOOK_ABBRS[i] === normKo) {
          matchedBook = b;
          break;
        }
      }
      // 2. Exact English full name or alias
      if (!matchedBook && normEn) {
        for (let i = 0; i < BIBLE_BOOKS.length; i++) {
          const b = BIBLE_BOOKS[i];
          const bEnNorm = b.en.toLowerCase().replace(/[^a-z0-9]/g, '');
          const aliases = BSFA_EN_BOOK_ALIASES[b.order] || [];
          if (bEnNorm === normEn || aliases.includes(normEn)) {
            matchedBook = b;
            break;
          }
        }
      }
      // 3. Prefix match fallback (KO or EN, >= 2 chars)
      if (!matchedBook && (normKo.length >= 2 || normEn.length >= 2)) {
        for (let i = 0; i < BIBLE_BOOKS.length; i++) {
          const b = BIBLE_BOOKS[i];
          const bEnNorm = b.en.toLowerCase().replace(/[^a-z0-9]/g, '');
          if ((normKo.length >= 2 && b.ko.startsWith(normKo)) || (normEn.length >= 2 && bEnNorm.startsWith(normEn))) {
            matchedBook = b;
            break;
          }
        }
      }
      if (!matchedBook) return null;

      const maxCh = BIBLE_CHAPTER_COUNTS[matchedBook.order - 1] || 1;
      const chapter = Math.min(Math.max(1, chRaw), maxCh);
      const startVerse = Math.max(1, vStartRaw || 1);
      const endVerse = Math.min(startVerse + 9, Math.max(startVerse, vEndRaw || startVerse));
      return { bookOrder: matchedBook.order, bookMeta: matchedBook, chapter, startVerse, endVerse };
    };

    window.bsfaLookupBibleVerses = async function bsfaLookupBibleVerses(opts = {}) {
      const bookOrder = Math.min(66, Math.max(1, Number(opts.bookOrder) || 1));
      const maxCh = BIBLE_CHAPTER_COUNTS[bookOrder - 1] || 1;
      const chapter = Math.min(maxCh, Math.max(1, Number(opts.chapter) || 1));
      const startVerse = Math.max(1, Number(opts.startVerse) || 1);
      const endVerse = Math.min(startVerse + 9, Math.max(startVerse, Number(opts.endVerse) || startVerse));
      const lang = opts.lang === 'em' ? 'em' : 'km';
      const bookMeta = BIBLE_BOOKS.find(b => b.order === bookOrder) || BIBLE_BOOKS[0];

      let rawList = null;
      let transLabel = lang === 'km' ? getActiveKmLabel() : 'ESV';
      let displayBook = lang === 'km' ? bookMeta.ko : bookMeta.en;

      if (lang === 'km') {
        rawList = await fetchLocalBibleChapter('km', bookOrder, chapter);
        transLabel = getActiveKmLabel();
      } else {
        const enRes = await fetchEnglishChapterWithFallback(bookOrder, chapter, false);
        if (enRes && enRes.ok && Array.isArray(enRes.verses)) {
          rawList = enRes.verses;
          transLabel = enRes.translation === 'KJV' ? 'KJV' : 'ESV';
          if (enRes.bookName) displayBook = enRes.bookName;
        }
      }

      if (!Array.isArray(rawList) || !rawList.length) {
        return { ok: false, bookMeta, chapter, startVerse, endVerse, lang, verses: [] };
      }

      const maxV = rawList.reduce((acc, item, idx) => Math.max(acc, Number(item && item.v != null ? item.v : idx + 1)), 1);
      const clampedStart = Math.min(startVerse, maxV);
      const clampedEnd = Math.min(Math.max(clampedStart, endVerse), maxV);

      const picked = [];
      for (let i = 0; i < rawList.length; i++) {
        const item = rawList[i];
        const vNum = Number(item && item.v != null ? item.v : i + 1);
        if (vNum >= clampedStart && vNum <= clampedEnd) {
          picked.push({
            v: vNum,
            vLabel: (item && item.vLabel) ? String(item.vLabel) : String(vNum),
            text: String((item && item.text) || '').trim()
          });
        }
      }
      if (!picked.length) {
        return { ok: false, bookMeta, chapter, startVerse: clampedStart, endVerse: clampedEnd, maxVerse: maxV, lang, verses: [] };
      }

      const verseRangeLabel = picked.length === 1
        ? picked[0].vLabel
        : `${picked[0].vLabel}-${picked[picked.length - 1].vLabel}`;
      const formattedRef = `${displayBook} ${chapter}:${verseRangeLabel} (${transLabel})`;
      const bodyStr = picked.length === 1
        ? `“${picked[0].text}”`
        : picked.map(p => `[${p.vLabel}] ${p.text}`).join(' ');
      const formattedBlock = `${bodyStr}\n— ${formattedRef}`;

      return {
        ok: true,
        bookMeta,
        chapter,
        startVerse: clampedStart,
        endVerse: clampedEnd,
        maxVerse: maxV,
        lang,
        translation: transLabel,
        verses: picked,
        formattedRef,
        formattedBlock
      };
    };

