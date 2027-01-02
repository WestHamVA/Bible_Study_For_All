    // =========================================================================
    // 15. v6 Mobile Hardware Back Handler + Persistent Cross-Study Tabbed Notes
    // =========================================================================
    var NOTES_STORAGE_KEY = 'bsfa_notes_v1';
    var NOTES_V2_KEY = 'bsfa_notes_v2';
    const notesState = { activeTab: 'passage', searchQuery: '', allFilter: 'all', viewingNoteId: null };

    function extractScriptureAnchor(study) {
      if (!study) return { bookOrder: null, chapter: null, verseRange: '' };
      const tup = typeof parseVerseTuple === 'function' ? parseVerseTuple(study) : [0, 0, 0, 0];
      return {
        bookOrder: study.bookOrder != null ? Number(study.bookOrder) : (tup[0] || null),
        chapter: study.chapter != null ? Number(study.chapter) : (tup[1] || null),
        verseRange: study.verseRange || ''
      };
    }

    function migrateV1ToV2(v1) {
      const notes = [];
      if (v1 && v1.general && v1.general.text && v1.general.text.trim()) {
        notes.push({
          id: 'general_main',
          type: 'general',
          date: (v1.general.updatedAt || new Date().toISOString()).slice(0, 10),
          studyId: null,
          bookOrder: null,
          chapter: null,
          verseRange: '',
          title: '개인 노트 / Personal Note',
          text: v1.general.text,
          completedAt: null,
          updatedAt: v1.general.updatedAt || new Date().toISOString()
        });
      }
      Object.keys((v1 && v1.passages) || {}).forEach(sid => {
        const p = v1.passages[sid];
        if (p && p.text && p.text.trim()) {
          notes.push({
            id: 'study_' + sid,
            type: 'study',
            date: (p.updatedAt || new Date().toISOString()).slice(0, 10),
            studyId: sid,
            bookOrder: p.bookOrder || null,
            chapter: p.chapter || null,
            verseRange: p.verseRange || '',
            title: p.title || sid,
            text: p.text,
            completedAt: null,
            updatedAt: p.updatedAt || new Date().toISOString()
          });
        }
      });
      Object.keys((v1 && v1.qtEntries) || {}).forEach(dateKey => {
        const q = v1.qtEntries[dateKey];
        if (q && (q.completedAt || (q.text && q.text.trim()))) {
          notes.push({
            id: 'qt_' + dateKey,
            type: 'qt',
            date: dateKey,
            studyId: q.studyId || null,
            bookOrder: q.bookOrder || null,
            chapter: q.chapter || null,
            verseRange: q.verseRange || '',
            title: q.title || dateKey,
            text: q.text || '',
            completedAt: q.completedAt || null,
            updatedAt: q.updatedAt || q.completedAt || new Date().toISOString()
          });
        }
      });
      return { version: 2, notes };
    }

    function loadNotesV2() {
      try {
        const rawV2 = localStorage.getItem(NOTES_V2_KEY);
        if (rawV2) {
          const parsed = JSON.parse(rawV2);
          if (parsed && Array.isArray(parsed.notes)) return parsed;
        }
      } catch (_) {}
      // Non-destructive auto-migration from bsfa_notes_v1
      let v1 = null;
      try {
        const rawV1 = localStorage.getItem(NOTES_STORAGE_KEY);
        if (rawV1) v1 = JSON.parse(rawV1);
      } catch (_) {}
      const v2 = migrateV1ToV2(v1);
      saveNotesV2(v2);
      return v2;
    }

    function saveNotesV2(v2) {
      try { localStorage.setItem(NOTES_V2_KEY, JSON.stringify(v2)); } catch (_) {}
      try { window.dispatchEvent(new CustomEvent('bsfa:noteschange')); } catch (_) {}
    }

    // Compatibility facade so all existing callers (Q.T. completion, Share, etc.) read/write seamlessly
    function loadNotesStore() {
      const v2 = loadNotesV2();
      const generalNote = v2.notes.find(n => n.id === 'general_main') || v2.notes.find(n => n.type === 'general');
      const passages = {};
      const qtEntries = {};
      v2.notes.forEach(n => {
        if (n.type === 'study' && n.studyId) {
          passages[n.studyId] = {
            id: n.studyId,
            title: n.title,
            text: n.text,
            bookOrder: n.bookOrder,
            chapter: n.chapter,
            verseRange: n.verseRange,
            updatedAt: n.updatedAt
          };
        } else if (n.type === 'qt' && n.date) {
          qtEntries[n.date] = {
            date: n.date,
            studyId: n.studyId || '',
            title: n.title || '',
            text: n.text || '',
            bookOrder: n.bookOrder,
            chapter: n.chapter,
            verseRange: n.verseRange,
            completedAt: n.completedAt || null,
            updatedAt: n.updatedAt || null
          };
        }
      });
      return {
        general: generalNote ? { text: generalNote.text || '', updatedAt: generalNote.updatedAt } : { text: '', updatedAt: null },
        passages,
        qtEntries
      };
    }

    function saveNotesStore(store) {
      const v2 = loadNotesV2();
      const byId = new Map(v2.notes.map(n => [n.id, n]));

      if (store.general && (store.general.text || '').trim()) {
        const prev = byId.get('general_main') || {};
        byId.set('general_main', {
          id: 'general_main',
          type: 'general',
          date: (store.general.updatedAt || new Date().toISOString()).slice(0, 10),
          studyId: null,
          bookOrder: null,
          chapter: null,
          verseRange: '',
          title: prev.title || (state.lang === 'km' ? '개인 노트' : 'Personal Note'),
          text: store.general.text,
          completedAt: null,
          updatedAt: store.general.updatedAt || new Date().toISOString()
        });
      }

      Object.keys(store.passages || {}).forEach(sid => {
        const p = store.passages[sid];
        if (!p) return;
        const nid = 'study_' + sid;
        const prev = byId.get(nid) || {};
        const anchor = (state.currentStudy && state.currentStudy.id === sid) ? extractScriptureAnchor(state.currentStudy) : {};
        byId.set(nid, {
          id: nid,
          type: 'study',
          date: (p.updatedAt || new Date().toISOString()).slice(0, 10),
          studyId: sid,
          bookOrder: p.bookOrder || anchor.bookOrder || prev.bookOrder || null,
          chapter: p.chapter || anchor.chapter || prev.chapter || null,
          verseRange: p.verseRange || anchor.verseRange || prev.verseRange || '',
          title: p.title || prev.title || sid,
          text: p.text || '',
          completedAt: null,
          updatedAt: p.updatedAt || new Date().toISOString()
        });
      });

      Object.keys(store.qtEntries || {}).forEach(dateKey => {
        const q = store.qtEntries[dateKey];
        if (!q) return;
        const nid = 'qt_' + dateKey;
        const prev = byId.get(nid) || {};
        const refStudy = (state.currentStudy && state.currentStudy.id === q.studyId)
          ? state.currentStudy
          : ((currentDailyQtStudy && currentDailyQtStudy.id === q.studyId) ? currentDailyQtStudy : null);
        const anchor = refStudy ? extractScriptureAnchor(refStudy) : {};
        byId.set(nid, {
          id: nid,
          type: 'qt',
          date: dateKey,
          studyId: q.studyId || prev.studyId || null,
          bookOrder: q.bookOrder || anchor.bookOrder || prev.bookOrder || null,
          chapter: q.chapter || anchor.chapter || prev.chapter || null,
          verseRange: q.verseRange || anchor.verseRange || prev.verseRange || '',
          title: q.title || prev.title || dateKey,
          text: q.text || '',
          completedAt: q.completedAt || prev.completedAt || null,
          updatedAt: q.updatedAt || new Date().toISOString()
        });
      });

      v2.notes = [...byId.values()];
      saveNotesV2(v2);
      // Mirror to v1 key as non-destructive fallback backup
      try { localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(store)); } catch (_) {}
    }

    function upsertNoteV2(noteObj) {
      const v2 = loadNotesV2();
      const idx = v2.notes.findIndex(n => n.id === noteObj.id);
      if (idx >= 0) v2.notes[idx] = { ...v2.notes[idx], ...noteObj };
      else v2.notes.push(noteObj);
      saveNotesV2(v2);
    }

    const NOTES_TRASH_KEY = 'bsfa_notes_trash_v1';
    const NOTES_TRASH_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

    function loadNotesTrash() {
      try {
        const raw = localStorage.getItem(NOTES_TRASH_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const now = Date.now();
        const fresh = parsed.filter(item => item && item.id && (now - Number(item.deletedAt || 0)) < NOTES_TRASH_TTL_MS);
        if (fresh.length !== parsed.length) {
          saveNotesTrash(fresh);
        }
        return fresh.sort((a, b) => Number(b.deletedAt || 0) - Number(a.deletedAt || 0));
      } catch (_) {
        return [];
      }
    }

    function saveNotesTrash(items) {
      try {
        localStorage.setItem(NOTES_TRASH_KEY, JSON.stringify(Array.isArray(items) ? items : []));
      } catch (_) {}
    }

    function deleteNoteV2(noteId) {
      const v2 = loadNotesV2();
      const target = v2.notes.find(n => n.id === noteId);
      if (target) {
        const trash = loadNotesTrash().filter(t => t.id !== noteId);
        trash.unshift({ ...target, deletedAt: Date.now() });
        saveNotesTrash(trash);
      }
      v2.notes = v2.notes.filter(n => n.id !== noteId);
      saveNotesV2(v2);
    }

    let noteUndoTimer = null;
    function showNoteUndoBanner(noteId, isKo) {
      try {
        let bar = document.getElementById('bsfa-note-undo-bar');
        if (!bar) {
          bar = document.createElement('div');
          bar.id = 'bsfa-note-undo-bar';
          bar.className = 'bsfa-undo-toast';
          bar.setAttribute('role', 'status');
          bar.setAttribute('aria-live', 'polite');
          document.body.appendChild(bar);
        }
        bar.innerHTML = '';
        const msg = document.createElement('span');
        msg.textContent = isKo ? '휴지통으로 이동했습니다.' : 'Moved to Trash.';
        const undoBtn = document.createElement('button');
        undoBtn.type = 'button';
        undoBtn.className = 'bsfa-undo-toast-btn';
        undoBtn.textContent = isKo ? '실행 취소' : 'Undo';
        undoBtn.addEventListener('click', () => {
          if (noteUndoTimer) clearTimeout(noteUndoTimer);
          bar.classList.remove('visible');
          const restored = restoreNoteFromTrash(noteId);
          if (restored) {
            if (typeof renderNotesDrawer === 'function') renderNotesDrawer();
            showToast(isKo ? '노트를 복원했습니다.' : 'Note restored.');
          }
        });
        bar.appendChild(msg);
        bar.appendChild(undoBtn);
        bar.classList.add('visible');
        if (noteUndoTimer) clearTimeout(noteUndoTimer);
        noteUndoTimer = setTimeout(() => bar.classList.remove('visible'), 5200);
      } catch (_) {
        showToast(isKo ? '휴지통으로 이동했습니다.' : 'Moved to Trash.');
      }
    }

    function exportNotesAsMarkdown() {
      const isKo = state.lang === 'km';
      const v2 = loadNotesV2();
      const list = Array.isArray(v2.notes) ? v2.notes : [];
      if (!list.length) {
        showToast(isKo ? '내보낼 노트가 없습니다.' : 'No notes to export.');
        return;
      }
      const lines = [
        isKo ? '# 나를 위한 성경공부 — 묵상 노트' : '# Bible Study For Me — Study Notes',
        `_${new Date().toISOString().slice(0, 10)}_`,
        ''
      ];
      list.forEach((n) => {
        const heading = String(n.title || n.studyTitle || n.date || 'Note').trim();
        const dateTag = n.date ? ` (${n.date})` : '';
        lines.push(`## ${heading}${dateTag}`);
        if (n.passage) lines.push(`> ${String(n.passage).trim()}`);
        lines.push('');
        lines.push(String(n.text || n.body || '').trim());
        lines.push('');
      });
      const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `biblestudyfor-me-notes-${new Date().toISOString().slice(0, 10)}.md`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 400);
      showToast(isKo ? 'Markdown(.md) 파일로 내보냈습니다.' : 'Exported notes as Markdown (.md).');
    }
    window.bsfaExportNotesMarkdown = exportNotesAsMarkdown;
    window.bsfaLoadNotesTrash = loadNotesTrash;
    window.bsfaRestoreNoteFromTrash = restoreNoteFromTrash;
    window.bsfaPermanentlyDeleteTrashNote = permanentlyDeleteTrashNote;
    window.bsfaEmptyNotesTrash = emptyNotesTrash;
    window.bsfaFormatTrashRemaining = formatTrashRemaining;

    function restoreNoteFromTrash(noteId) {
      const trash = loadNotesTrash();
      const target = trash.find(t => t.id === noteId);
      if (!target) return null;
      const restored = { ...target };
      delete restored.deletedAt;
      restored.updatedAt = new Date().toISOString();
      upsertNoteV2(restored);
      saveNotesTrash(trash.filter(t => t.id !== noteId));
      return restored;
    }

    function permanentlyDeleteTrashNote(noteId) {
      const trash = loadNotesTrash().filter(t => t.id !== noteId);
      saveNotesTrash(trash);
    }

    function emptyNotesTrash() {
      saveNotesTrash([]);
    }

    function formatTrashRemaining(deletedAt, isKo) {
      const msLeft = Math.max(0, NOTES_TRASH_TTL_MS - (Date.now() - Number(deletedAt || 0)));
      const hrs = Math.ceil(msLeft / (60 * 60 * 1000));
      if (hrs <= 1) return isKo ? '1시간 미만 남음' : '<1h left';
      return isKo ? `${hrs}시간 후 영구 삭제` : `${hrs}h left`;
    }

    function isUntouchedBlankTemplate(rawText) {
      const s = String(rawText || '').trim();
      if (!s) return true;
      // Strip auto-generated Q.T. / Study template headers to detect zero user-entered text
      const stripped = s
        .replace(/^📅\s*(?:날짜|Date)\s*:.*$/gm, '')
        .replace(/^📖\s*(?:본문|Passage)\s*:.*$/gm, '')
        .replace(/^✨\s*(?:와닿은\s*말씀|Key\s*Verse\s*&\s*Reflection)\s*:?\s*$/gm, '')
        .replace(/^📝\s*(?:핵심\s*정리\s*\/\s*배운\s*점|Key\s*Takeaways)\s*:?\s*$/gm, '')
        .replace(/^🙏\s*(?:적용\s*및\s*기도|삶에\s*적용하기|Application(?:\s*&\s*Prayer)?)\s*:?\s*$/gm, '')
        .trim();
      return !stripped;
    }
    window.bsfaIsEmptyNoteText = isUntouchedBlankTemplate;

    function cleanupEmptyGhostPersonalNotes() {
      const v2 = loadNotesV2();
      const before = v2.notes.length;
      v2.notes = v2.notes.filter(n => !isUntouchedBlankTemplate(n.text));
      if (v2.notes.length !== before) saveNotesV2(v2);
    }

    function getPastQtNotesForStudy(study) {
      if (!study) return [];
      const todayKey = getDailyQtDateKey();
      const anchor = extractScriptureAnchor(study);
      const normTitle = (study.label || '').trim().toLowerCase();
      const v2 = loadNotesV2();
      return v2.notes
        .filter(n => {
          if (n.type !== 'qt') return false;
          if (!((n.text || '').trim() || n.completedAt)) return false;
          if (state.qtSession && n.date === state.qtSession.date && (!n.plan || n.plan === state.qtSession.plan)) return false;
          if (n.studyId && n.studyId === study.id) return true;
          if (anchor.bookOrder && n.bookOrder && Number(n.bookOrder) === Number(anchor.bookOrder)) {
            if (anchor.chapter && n.chapter && Number(n.chapter) === Number(anchor.chapter)) {
              if (!anchor.verseRange || !n.verseRange || n.verseRange === anchor.verseRange) return true;
            }
          }
          if (normTitle && (n.title || '').trim().toLowerCase() === normTitle) return true;
          return false;
        })
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    }

    function mergeNoteIntoRegular(noteId) {
      const isKo = state.lang === 'km';
      const v2 = loadNotesV2();
      const src = v2.notes.find(n => n.id === noteId);
      if (!src) return;
      const bodyText = (src.text || '').trim();
      if (!bodyText) {
        showToast(isKo ? '합칠 노트 내용이 비어 있습니다.' : 'This note has no text to move.');
        return;
      }
      const stamp = `[Q.T. ${src.date || ''}${src.title ? ' · ' + src.title : ''}]`;
      const block = `${stamp}\n${bodyText}`;

      if (src.studyId) {
        const targetId = 'study_' + src.studyId;
        const existing = v2.notes.find(n => n.id === targetId);
        const merged = existing && (existing.text || '').trim()
          ? `${existing.text.trim()}\n\n${block}`
          : block;
        upsertNoteV2({
          id: targetId,
          type: 'study',
          date: new Date().toISOString().slice(0, 10),
          studyId: src.studyId,
          bookOrder: src.bookOrder || null,
          chapter: src.chapter || null,
          verseRange: src.verseRange || '',
          title: src.title || src.studyId,
          text: merged,
          completedAt: null,
          updatedAt: new Date().toISOString()
        });
        showToast(isKo ? '✓ 일반 말씀 노트에 합쳤습니다.' : '✓ Merged into regular passage notes.');
      } else {
        const existing = v2.notes.find(n => n.id === 'general_main');
        const merged = existing && (existing.text || '').trim()
          ? `${existing.text.trim()}\n\n${block}`
          : block;
        upsertNoteV2({
          id: 'general_main',
          type: 'general',
          date: new Date().toISOString().slice(0, 10),
          studyId: null,
          bookOrder: null,
          chapter: null,
          verseRange: '',
          title: isKo ? '개인 노트' : 'Personal Note',
          text: merged,
          completedAt: null,
          updatedAt: new Date().toISOString()
        });
        showToast(isKo ? '✓ 개인 노트에 합쳤습니다.' : '✓ Merged into Personal Note.');
      }
    }

    function formatNoteDate(iso) {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        return d.toLocaleDateString(state.lang === 'km' ? 'ko-KR' : 'en-US', { month: 'short', day: 'numeric' });
      } catch (_) { return ''; }
    }

    async function findStudyAcrossLanguages(studyId, noteMeta) {
      const langs = state.lang === 'km' ? ['km', 'em'] : ['em', 'km'];
      const catalogs = {};
      for (const lang of langs) {
        catalogs[lang] = (state.studiesByLang && state.studiesByLang[lang] && state.studiesByLang[lang].length)
          ? state.studiesByLang[lang]
          : await loadLanguageCatalog(lang);
      }

      // 1) Exact studyId match
      if (studyId) {
        for (const lang of langs) {
          const list = catalogs[lang] || [];
          const found = list.find(s => s.id === studyId);
          if (found) {
            const sameModeBook = list
              .filter(s => (s.mode || '').toLowerCase() === (found.mode || '').toLowerCase() && Number(s.bookOrder) === Number(found.bookOrder))
              .sort(compareStudies);
            return { study: found, lang, list: sameModeBook.length ? sameModeBook : list };
          }
        }
      }

      // 2) Canonical Scripture Anchor / Title fallback (auto-heals old test starter IDs!)
      if (noteMeta) {
        const normTitle = (noteMeta.title || '').trim().toLowerCase();
        for (const lang of langs) {
          const list = catalogs[lang] || [];
          let found = null;
          if (noteMeta.bookOrder && noteMeta.chapter) {
            found = list.find(s =>
              Number(s.bookOrder) === Number(noteMeta.bookOrder) &&
              Number(s.chapter) === Number(noteMeta.chapter) &&
              (!noteMeta.verseRange || (s.verseRange || '') === noteMeta.verseRange)
            ) || list.find(s =>
              Number(s.bookOrder) === Number(noteMeta.bookOrder) &&
              Number(s.chapter) === Number(noteMeta.chapter)
            );
          }
          if (!found && normTitle) {
            found = list.find(s => (s.label || '').trim().toLowerCase() === normTitle)
              || list.find(s => (s.label || '').trim().toLowerCase().includes(normTitle));
          }
          if (found) {
            // Auto-heal saved note's studyId and anchor
            if (noteMeta.id) {
              const anchor = extractScriptureAnchor(found);
              upsertNoteV2({ id: noteMeta.id, studyId: found.id, ...anchor });
            }
            const sameModeBook = list
              .filter(s => (s.mode || '').toLowerCase() === (found.mode || '').toLowerCase() && Number(s.bookOrder) === Number(found.bookOrder))
              .sort(compareStudies);
            return { study: found, lang, list: sameModeBook.length ? sameModeBook : list };
          }
        }
      }
      return null;
    }

    async function navigateToStudyFromNotes(studyId, noteMeta) {
      const isKo = state.lang === 'km';
      const match = await findStudyAcrossLanguages(studyId, noteMeta);
      if (!match) {
        showToast(isKo ? '해당 말씀 본문을 찾을 수 없습니다. (노트는 여기서 바로 읽고 편집할 수 있습니다.)' : 'Passage not found in current catalog. You can still read, edit, or move this note here.');
        return;
      }
      if (match.lang !== state.lang) {
        state.lang = match.lang;
        localStorage.setItem('bsfa_lang', state.lang);
        document.querySelectorAll('[data-lang-btn]').forEach(b => b.classList.toggle('active', b.dataset.langBtn === state.lang));
        applyThemeAndFont();
      }
      state.selectedBookOrder = Number(match.study.bookOrder) || state.selectedBookOrder;
      const bd = document.getElementById('notes-drawer-backdrop');
      const hadOverlayState = !!(history.state && history.state.bsfaOverlay === 'notes');
      if (bd) bd.classList.add('hidden');
      notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
      if (noteMeta && noteMeta.type === 'qt') {
        const catalog = await loadLanguageCatalog(state.lang);
        let sess = await resolveQtSession(noteMeta.plan || 'living_life', catalog, noteMeta.date);
        if (!sess || sess.date !== noteMeta.date || !sess.parts || !sess.parts.length) {
          const matchedParts = Array.isArray(noteMeta.studyIds) && noteMeta.studyIds.length
            ? noteMeta.studyIds.map(id => (catalog || []).find(s => s.id === id)).filter(Boolean)
            : [];
          const parts = matchedParts.length ? matchedParts : [match.study];
          sess = {
            plan: noteMeta.plan || 'living_life',
            date: noteMeta.date || getDailyQtDateKey(),
            refLabel: noteMeta.title || match.study.label,
            titleKo: '',
            titleEn: '',
            sourceUrl: 'https://www.duranno.com/qt/view/bible.asp',
            isFallback: false,
            matchType: (match.study.mode || 'disect').toLowerCase(),
            parts
          };
        }
        const pIdx = Math.max(0, sess.parts.findIndex(p => p.id === match.study.id));
        await openStudy(sess.parts[pIdx], sess.parts, { qtSession: sess, replaceOverlay: hadOverlayState });
        return;
      }
      await openStudy(match.study, match.list, { qtSession: null, replaceOverlay: hadOverlayState });
    }

    function syncNotesLabels() {
      const isKo = state.lang === 'km';
      const setT = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setT('lbl-dock-notes', isKo ? '노트' : 'Notes');
      setT('lbl-notes-heading', isKo ? '묵상 노트' : 'Study Notes');
      setT('tab-notes-passage', isKo ? '작성' : 'Write');
      setT('tab-notes-qt', isKo ? 'Q.T. 기록' : 'Q.T. Log');
      setT('tab-notes-all', isKo ? '전체 노트' : 'Archive');
      setT('lbl-notes-foot-hint', isKo ? '이 기기에 자동 저장됩니다' : 'Auto-saved on this device');
      setT('btn-notes-copy-all', isKo ? '전체 복사' : 'Copy All');
      setT('btn-notes-export', isKo ? '전체 다운로드' : 'Download All');
      setT('btn-notes-export-md', isKo ? 'Markdown (.md)' : 'Markdown (.md)');
      setT('btn-notes-qt-share', isKo ? '↗ 공유' : '↗ Share');
      const qtShareBtn = document.getElementById('btn-notes-qt-share');
      if (qtShareBtn) qtShareBtn.classList.add('hidden');
    }

    function openNotesDrawer(defaultTab) {
      if (typeof window.closeBibleDrawer === 'function') {
        window.closeBibleDrawer(true);
      } else {
        document.getElementById('bible-drawer-backdrop')?.classList.add('hidden');
      }
      document.getElementById('aa-popover')?.classList.remove('open');
      document.getElementById('more-popover')?.classList.remove('open');
      loadNotesTrash(); // Auto-purge any trashed notes older than 72 hours
      const bd = document.getElementById('notes-drawer-backdrop');
      if (!bd) return;
      notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
      if (defaultTab) {
        notesState.activeTab = (defaultTab === 'general' || defaultTab === 'qt') ? 'all' : defaultTab;
      } else {
        notesState.activeTab = 'passage';
      }

      const wasHidden = bd.classList.contains('hidden');
      bd.classList.remove('hidden');
      if (wasHidden && typeof window.bsfaPushOverlay === 'function') {
        window.bsfaPushOverlay('notes');
      }

      // v1.6.4 RC7: When opened from an active Q.T. screen, jump straight into today's prebuilt Q.T. note for that exact plan (매일성경 / 생명의 삶)
      const inReader = !document.getElementById('view-reader')?.classList.contains('hidden');
      if (!defaultTab && inReader && state.qtSession) {
        const sess = state.qtSession;
        const qtPlan = sess.plan || 'living_life';
        const todayKey = sess.date || getDailyQtDateKey();
        const v2 = loadNotesV2();
        const matchingQt = v2.notes
          .filter(n => n.type === 'qt' && n.date === todayKey && (n.plan === qtPlan || (!n.plan && qtPlan === 'living_life')) && ((n.text || '').trim() || n.completedAt))
          .sort((a, b) => {
            const aHasText = String(a.text || '').trim().length > 0 ? 1 : 0;
            const bHasText = String(b.text || '').trim().length > 0 ? 1 : 0;
            if (bHasText !== aHasText) return bHasText - aHasText;
            return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
          });
        const existingQt = matchingQt[0];
        if (existingQt) {
          notesState.draftNote = null;
          notesState.viewingNoteId = existingQt.id;
          renderNotesDrawer();
          return;
        }
        createQtDraftFromSession(sess, qtPlan);
        return;
      }

      // v0.0.4: Regular Bible study — jump straight into existing note or pre-filled study draft (same 1-tap UX as Q.T.)
      if (!defaultTab && inReader && state.currentStudy && !state.qtSession) {
        const v2 = loadNotesV2();
        const existingStudyNotes = getNotesForCurrentStudy(v2, state.currentStudy);
        if (existingStudyNotes.length > 0) {
          notesState.draftNote = null;
          notesState.viewingNoteId = existingStudyNotes[0].id;
          renderNotesDrawer();
          return;
        }
        createStudyDraftFromStudy(state.currentStudy);
        return;
      }

      renderNotesDrawer();
    }

    window.bsfaOpenNoteById = function bsfaOpenNoteById(noteId) {
      if (typeof window.closeBibleDrawer === 'function') {
        window.closeBibleDrawer(true);
      } else {
        document.getElementById('bible-drawer-backdrop')?.classList.add('hidden');
      }
      document.getElementById('aa-popover')?.classList.remove('open');
      document.getElementById('more-popover')?.classList.remove('open');
      cleanupEmptyGhostPersonalNotes();
      loadNotesTrash();
      const bd = document.getElementById('notes-drawer-backdrop');
      if (!bd) return;
      notesState.draftNote = null;
      notesState.pickerMode = null;
      notesState.pickerBookOrder = null;
      notesState.pickerStudyMode = null;
      notesState.activeTab = 'all';
      notesState.viewingNoteId = noteId || null;
      const wasHidden = bd.classList.contains('hidden');
      bd.classList.remove('hidden');
      if (wasHidden && typeof window.bsfaPushOverlay === 'function') {
        window.bsfaPushOverlay('notes');
      }
      renderNotesDrawer();
    };

    let bsfaIgnoreNextPopstate = false;

    function flushAnyOpenNoteInputs() {
      const detailTa = document.getElementById('notes-detail-textarea');
      if (detailTa && typeof detailTa._bsfaFlush === 'function') {
        try { detailTa._bsfaFlush(); } catch (_) {}
      }
      const inTa = document.getElementById('qt-inline-textarea');
      if (inTa && inTa.dataset.bsfaDirty === '1') {
        saveTodayQtTextImmediate(inTa.value, null, inTa);
        inTa.dataset.bsfaDirty = '';
      }
    }

    function closeNotesDrawer(fromPopstate) {
      document.body.classList.remove('bsfa-note-ta-focused');
      flushAnyOpenNoteInputs();
      const bd = document.getElementById('notes-drawer-backdrop');
      if (!bd || bd.classList.contains('hidden')) return;
      notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
      bd.classList.add('hidden');
      if (typeof window.bsfaPopOverlayIfTop === 'function') {
        window.bsfaPopOverlayIfTop('notes', fromPopstate);
      }
    }

    const NOTE_MAX_CHARS = 2000;
    const MAX_PERSONAL_NOTES = 30;

    function getNotesForCurrentStudy(v2, study) {
      if (!study) return [];
      const canon = (study.id || '').replace(/^(?:km|em)-/i, '').toLowerCase();
      const anchor = extractScriptureAnchor(study);
      return v2.notes
        .filter(n => {
          if (n.type !== 'study') return false;
          if (!((n.text || '').trim() || (n.title || '').trim())) return false;
          const nCanon = (n.studyId || '').replace(/^(?:km|em)-/i, '').toLowerCase();
          if (n.studyId && (n.studyId === study.id || (canon && nCanon === canon))) return true;
          if (anchor.bookOrder && n.bookOrder && Number(n.bookOrder) === Number(anchor.bookOrder)
              && anchor.chapter && n.chapter && Number(n.chapter) === Number(anchor.chapter)) return true;
          return false;
        })
        .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));
    }

    function getQtNotesForContext(v2, study, qtSess) {
      const todayKey = (qtSess && qtSess.date) || getDailyQtDateKey();
      const anchor = study ? extractScriptureAnchor(study) : {};
      const refLabel = ((qtSess && qtSess.refLabel) || (study && study.label) || '').trim().toLowerCase();
      return v2.notes
        .filter(n => {
          if (n.type !== 'qt') return false;
          if (!((n.text || '').trim() || n.completedAt)) return false;
          if (qtSess && n.date === todayKey) return true;
          if (study && n.studyId && n.studyId === study.id) return true;
          if (anchor.bookOrder && n.bookOrder && Number(n.bookOrder) === Number(anchor.bookOrder)
              && anchor.chapter && n.chapter && Number(n.chapter) === Number(anchor.chapter)) return true;
          if (refLabel && (n.title || '').trim().toLowerCase().includes(refLabel)) return true;
          return false;
        })
        .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));
    }

    function openDraftEditorFromPreset(draft) {
      notesState.pickerMode = null;
      notesState.pickerBookOrder = null;
      notesState.pickerStudyMode = null;
      notesState.draftNote = draft;
      notesState.viewingNoteId = draft.id;
      renderNotesDrawer();
    }

    // v0.1.5: Exposed general memo creator for Journal [+ 새 메모] / [+ Quick Note]
    window.createNewGeneralNote = function createNewGeneralNote() {
      const isKo = state.lang === 'km';
      const todayStr = (typeof getDailyQtDateKey === 'function') ? getDailyQtDateKey() : new Date().toISOString().slice(0, 10);
      const id = 'note_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      openDraftEditorFromPreset({
        id,
        type: 'general',
        date: todayStr,
        title: isKo ? `개인 메모 (${todayStr})` : `Personal Note (${todayStr})`,
        text: '',
        updatedAt: new Date().toISOString()
      });
    };

    function createQtDraftFromSession(sess, customPlan) {
      const isKo = state.lang === 'km';
      const todayStr = (sess && sess.date) || getDailyQtDateKey();
      const plan = (sess && sess.plan) || customPlan || getActiveQtPlan();
      const planName = getQtPlanDisplayName(plan, isKo);
      const primaryStudy = (sess && sess.parts && sess.parts[0]) || null;
      const anchor = primaryStudy ? extractScriptureAnchor(primaryStudy) : {};
      const refLabel = (sess && sess.refLabel) || '';
      const ts = Date.now();
      const rnd = Math.floor(Math.random() * 1000);
      const title = refLabel
        ? `[${planName}] ${refLabel} (${todayStr})`
        : (isKo ? `[${planName}] Q.T. 묵상 (${todayStr})` : `[${planName}] Q.T. Reflection (${todayStr})`);
      const template = isKo
        ? `📅 날짜: ${todayStr}\n📖 본문: ${refLabel || '(본문을 입력하세요)'} (${planName})\n\n✨ 와닿은 말씀:\n\n\n🙏 적용 및 기도:\n`
        : `📅 Date: ${todayStr}\n📖 Passage: ${refLabel || '(Enter passage)'} (${planName})\n\n✨ Key Verse & Reflection:\n\n\n🙏 Application & Prayer:\n`;
      openDraftEditorFromPreset({
        id: (typeof getQtNoteRecordId === 'function' ? getQtNoteRecordId(plan, todayStr) : `qt_${plan}_${todayStr}`),
        type: 'qt',
        plan,
        date: todayStr,
        studyId: (primaryStudy && primaryStudy.id) || null,
        studyIds: (sess && sess.parts ? sess.parts.map(p => p.id) : []),
        bookOrder: anchor.bookOrder || null,
        chapter: anchor.chapter || null,
        verseRange: refLabel || anchor.verseRange || '',
        title,
        text: template,
        completedAt: null,
        updatedAt: new Date().toISOString()
      });
    }

    function createStudyDraftFromStudy(study) {
      const isKo = state.lang === 'km';
      const todayStr = getDailyQtDateKey();
      const anchor = study ? extractScriptureAnchor(study) : {};
      const modeKey = ((study && study.mode) || 'chapter').toLowerCase();
      const modeLabel = (UI_TEXT[state.lang] && UI_TEXT[state.lang].modes && UI_TEXT[state.lang].modes[modeKey]) || modeKey;
      const label = (study && study.label) || (isKo ? '말씀 노트' : 'Study Note');
      const ts = Date.now();
      const rnd = Math.floor(Math.random() * 1000);
      const title = `${label} (${todayStr})`;
      const template = isKo
        ? `📖 본문: ${label} (${modeLabel})\n📅 날짜: ${todayStr}\n\n📝 핵심 정리 / 배운 점:\n\n\n🙏 삶에 적용하기:\n`
        : `📖 Passage: ${label} (${modeLabel})\n📅 Date: ${todayStr}\n\n📝 Key Takeaways:\n\n\n🙏 Application:\n`;
      openDraftEditorFromPreset({
        id: `study_${(study && study.id) || 'note'}_${ts}_${rnd}`,
        type: 'study',
        date: todayStr,
        studyId: (study && study.id) || null,
        bookOrder: anchor.bookOrder || null,
        chapter: anchor.chapter || null,
        verseRange: anchor.verseRange || '',
        title,
        text: template,
        completedAt: null,
        updatedAt: new Date().toISOString()
      });
    }

    function startNewDraftNote(type) {
      const isKo = state.lang === 'km';
      cleanupEmptyGhostPersonalNotes();
      const curV2 = loadNotesV2();
      if (type === 'general') {
        const pNotes = curV2.notes.filter(n => n.type === 'general');
        if (pNotes.length >= MAX_PERSONAL_NOTES) {
          showToast(isKo
            ? `개인 노트는 최대 ${MAX_PERSONAL_NOTES}개까지 저장할 수 있어요. 기존 노트를 정리해 주세요.`
            : `You can keep up to ${MAX_PERSONAL_NOTES} Personal Notes. Delete an older one to add more.`);
          return;
        }
        const todayStr = getDailyQtDateKey();
        const ts = Date.now();
        const rnd = Math.floor(Math.random() * 1000);
        openDraftEditorFromPreset({
          id: `personal_${ts}_${rnd}`,
          type: 'general',
          date: todayStr,
          studyId: null,
          bookOrder: null,
          chapter: null,
          verseRange: '',
          title: isKo ? `개인 노트 #${pNotes.length + 1}` : `Personal Note #${pNotes.length + 1}`,
          text: '',
          completedAt: null,
          updatedAt: new Date().toISOString()
        });
        return;
      }
      // For Q.T. and Study Notes, launch the Smart Picker!
      notesState.viewingNoteId = null;
      notesState.draftNote = null;
      notesState.pickerMode = type; // 'qt' | 'study'
      notesState.pickerBookOrder = null;
      notesState.pickerStudyMode = null;
      if (!notesState.pickerTestament) notesState.pickerTestament = 'OT';
      renderNotesDrawer();
    }

    function renderNotePickerView(bodyEl) {
      const isKo = state.lang === 'km';
      const mode = notesState.pickerMode;

      const bar = document.createElement('div');
      bar.className = 'note-detail-bar';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'note-detail-back';
      backBtn.textContent = isKo ? '← 목록으로' : '← Back to List';
      backBtn.addEventListener('click', () => {
        notesState.pickerMode = null;
        notesState.pickerBookOrder = null;
        notesState.pickerStudyMode = null;
        renderNotesDrawer();
      });
      const badge = document.createElement('span');
      badge.className = `notes-kind-badge ${mode}`;
      badge.textContent = mode === 'qt'
        ? (isKo ? '✦ 최신 Q.T. 선택' : '✦ Choose Latest Q.T.')
        : (isKo ? '📖 말씀 본문 선택' : '📖 Choose Passage');
      bar.appendChild(backBtn);
      bar.appendChild(badge);
      bodyEl.appendChild(bar);

      if (mode === 'qt') {
        const sub = document.createElement('div');
        sub.style.cssText = 'font-size:0.8rem;color:var(--text-muted);margin:2px 0 10px;';
        sub.textContent = isKo
          ? '최신 Q.T.를 선택하면 날짜, 본문, 묵상 양식이 노트에 자동으로 채워집니다.'
          : 'Pick a latest Q.T. plan to auto-fill the date, passage, and reflection template.';
        bodyEl.appendChild(sub);

        const wrap = document.createElement('div');
        wrap.id = 'smart-qt-picker-list';
        wrap.innerHTML = `<p style="font-size:0.84rem;color:var(--text-muted);text-align:center;padding:16px 0;">${isKo ? '최신 Q.T. 본문을 불러오는 중...' : 'Loading latest Q.T. passages...'}</p>`;
        bodyEl.appendChild(wrap);

        (async () => {
          try {
            const catalog = await loadLanguageCatalog(state.lang);
            const todayKey = getDailyQtDateKey();
            const [llSess, maeilSess] = await Promise.all([
              resolveQtSession('living_life', catalog, todayKey).catch(() => null),
              resolveQtSession('maeil', catalog, todayKey).catch(() => null)
            ]);
            if (notesState.pickerMode !== 'qt') return;
            wrap.innerHTML = '';

            const plans = [
              { key: 'living_life', icon: '📖', nameKo: '생명의 삶', nameEn: 'Living Life', sess: llSess },
              { key: 'maeil', icon: '📅', nameKo: '매일성경', nameEn: 'Daily Bible', sess: maeilSess }
            ];
            plans.forEach(p => {
              const card = document.createElement('button');
              card.type = 'button';
              card.dataset.smartQtPlan = p.key;
              card.className = 'notes-list-card';
              card.style.cssText = 'width:100%;text-align:left;cursor:pointer;display:block;margin-bottom:8px;padding:12px 14px;border:1.5px solid var(--border);';
              const refTxt = (p.sess && p.sess.refLabel) || (isKo ? '최신 본문' : 'Latest Passage');
              const dateTxt = (p.sess && p.sess.date) || todayKey;
              const qtDispTitle = p.sess ? (isKo ? p.sess.titleKo : p.sess.titleEn) : '';
              const titleSub = qtDispTitle ? ` · ${qtDispTitle}` : '';
              card.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                  <span style="font-weight:800;font-size:0.9rem;color:var(--text);">${p.icon} ${escapeHtml(isKo ? p.nameKo : p.nameEn)} <span style="font-size:0.72rem;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(154,115,32,0.14);color:#9A7320;margin-left:4px;">${isKo ? '최신' : 'Latest'}</span></span>
                  <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">${escapeHtml(dateTxt)}</span>
                </div>
                <div style="font-size:0.84rem;font-weight:700;color:var(--accent);">${escapeHtml(refTxt + titleSub)}</div>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px;">${isKo ? '탭하면 제목·본문·묵상 양식이 자동 입력됩니다 →' : 'Tap to auto-fill title, passage & template →'}</div>
              `;
              card.addEventListener('click', () => createQtDraftFromSession(p.sess, p.key));
              wrap.appendChild(card);
            });

            const customBtn = document.createElement('button');
            customBtn.type = 'button';
            customBtn.className = 'bible-select';
            customBtn.style.cssText = 'width:100%;padding:9px 12px;margin-top:4px;cursor:pointer;font-size:0.8rem;font-weight:700;text-align:center;';
            customBtn.textContent = isKo ? '✏️ 직접 입력 (다른 날짜 / 자유 Q.T.)' : '✏️ Custom Q.T. (Any Date / Passage)';
            customBtn.addEventListener('click', () => createQtDraftFromSession(null, getActiveQtPlan()));
            wrap.appendChild(customBtn);
          } catch (_) {
            if (notesState.pickerMode === 'qt') {
              wrap.innerHTML = `<p style="font-size:0.84rem;color:var(--text-muted);text-align:center;">${isKo ? 'Q.T. 정보를 불러오지 못했습니다.' : 'Could not load Q.T. info.'}</p>`;
            }
          }
        })();
        return;
      }

      // Smart Study Picker ('study')
      const curStudy = (state.currentStudy && !state.qtSession) ? state.currentStudy : null;
      if (curStudy && !notesState.pickerBookOrder) {
        const modeKey = (curStudy.mode || 'chapter').toLowerCase();
        const modeLabel = (UI_TEXT[state.lang] && UI_TEXT[state.lang].modes && UI_TEXT[state.lang].modes[modeKey]) || modeKey;
        const curCard = document.createElement('button');
        curCard.type = 'button';
        curCard.id = 'btn-smart-study-current';
        curCard.className = 'notes-list-card';
        curCard.style.cssText = 'width:100%;text-align:left;cursor:pointer;display:block;margin-bottom:12px;padding:12px 14px;border:1.8px solid #2E7D5B;background:linear-gradient(135deg,rgba(46,125,91,0.12),rgba(46,125,91,0.04));';
        curCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="font-size:0.72rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#2E7D5B;color:#fff;">✨ ${escapeHtml(isKo ? '지금 보고 있는 말씀' : 'Currently Viewing')}</span>
            <span style="font-size:0.74rem;font-weight:700;color:#2E7D5B;">${escapeHtml(modeLabel)} · ${escapeHtml(getDailyQtDateKey())}</span>
          </div>
          <div style="font-size:0.96rem;font-weight:800;color:var(--text);">${escapeHtml(curStudy.label || curStudy.id)}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:3px;">${escapeHtml(isKo ? '탭하면 이 본문과 오늘 날짜가 자동으로 채워집니다 →' : 'Tap to auto-fill this passage & today\'s date →')}</div>
        `;
        curCard.addEventListener('click', () => createStudyDraftFromStudy(curStudy));
        bodyEl.appendChild(curCard);

        const divLbl = document.createElement('div');
        divLbl.style.cssText = 'font-size:0.76rem;font-weight:700;color:var(--text-muted);margin:4px 0 8px;';
        divLbl.textContent = isKo ? '또는 다른 말씀 선택 (성경 66권)' : 'Or choose another passage (66 Books)';
        bodyEl.appendChild(divLbl);
      }

      const pickerWrap = document.createElement('div');
      pickerWrap.id = 'smart-study-picker-wrap';
      bodyEl.appendChild(pickerWrap);

      if (!notesState.pickerBookOrder) {
        // Step 1: 66-Book Selector (OT 39 / NT 27)
        const testRow = document.createElement('div');
        testRow.style.cssText = 'display:flex;gap:6px;margin-bottom:8px;';
        ['OT', 'NT'].forEach(tKey => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.pickerTestament = tKey;
          btn.className = 'notes-filter-chip' + (notesState.pickerTestament === tKey ? ' active' : '');
          btn.style.flex = '1';
          btn.textContent = tKey === 'OT'
            ? (isKo ? '구약 (39권)' : 'Old Testament (39)')
            : (isKo ? '신약 (27권)' : 'New Testament (27)');
          btn.addEventListener('click', () => {
            notesState.pickerTestament = tKey;
            renderNotesDrawer();
          });
          testRow.appendChild(btn);
        });
        pickerWrap.appendChild(testRow);

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;';
        BIBLE_BOOKS.filter(b => b.t === notesState.pickerTestament).forEach(b => {
          const bBtn = document.createElement('button');
          bBtn.type = 'button';
          bBtn.dataset.pickerBookOrder = String(b.order);
          bBtn.className = 'bible-select';
          bBtn.style.cssText = 'padding:8px 6px;font-size:0.78rem;font-weight:700;cursor:pointer;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          bBtn.textContent = isKo ? b.ko : b.en;
          bBtn.addEventListener('click', () => {
            notesState.pickerBookOrder = b.order;
            notesState.pickerStudyMode = null;
            renderNotesDrawer();
          });
          grid.appendChild(bBtn);
        });
        pickerWrap.appendChild(grid);
        return;
      }

      // Step 2: Mode (Full / Chapter / Disect) + Passages for selected book
      const bookMeta = BIBLE_BOOKS.find(b => b.order === Number(notesState.pickerBookOrder));
      const stepHead = document.createElement('div');
      stepHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';
      const backBooks = document.createElement('button');
      backBooks.type = 'button';
      backBooks.className = 'bible-select';
      backBooks.style.cssText = 'padding:5px 10px;font-size:0.76rem;cursor:pointer;font-weight:700;';
      backBooks.textContent = isKo ? '← 66권 다시 선택' : '← All 66 Books';
      backBooks.addEventListener('click', () => {
        notesState.pickerBookOrder = null;
        notesState.pickerStudyMode = null;
        renderNotesDrawer();
      });
      const bkTitle = document.createElement('strong');
      bkTitle.style.cssText = 'font-size:0.92rem;color:var(--text);';
      bkTitle.textContent = bookMeta ? (isKo ? bookMeta.ko : bookMeta.en) : '';
      stepHead.appendChild(backBooks);
      stepHead.appendChild(bkTitle);
      pickerWrap.appendChild(stepHead);

      const listArea = document.createElement('div');
      listArea.innerHTML = `<p style="font-size:0.82rem;color:var(--text-muted);text-align:center;padding:12px 0;">${isKo ? '본문 목록을 불러오는 중...' : 'Loading passages...'}</p>`;
      pickerWrap.appendChild(listArea);

      (async () => {
        try {
          const catalog = await loadLanguageCatalog(state.lang);
          if (notesState.pickerMode !== 'study' || Number(notesState.pickerBookOrder) !== Number(bookMeta && bookMeta.order)) return;
          const forBook = catalog.filter(s => Number(s.bookOrder) === Number(bookMeta.order)).sort(compareStudies);
          const availModes = ['full', 'chapter', 'disect'].filter(m => forBook.some(s => (s.mode || '').toLowerCase() === m));
          if (!availModes.length) {
            listArea.innerHTML = `<p style="font-size:0.84rem;color:var(--text-muted);text-align:center;padding:14px 0;">${isKo ? '이 책의 말씀 공부 자료가 아직 없습니다.' : 'No study guides available for this book yet.'}</p>`;
            return;
          }
          if (!notesState.pickerStudyMode || !availModes.includes(notesState.pickerStudyMode)) {
            notesState.pickerStudyMode = availModes.includes('chapter') ? 'chapter' : availModes[0];
          }
          listArea.innerHTML = '';

          const modeRow = document.createElement('div');
          modeRow.style.cssText = 'display:flex;gap:6px;margin-bottom:10px;';
          const modeLabels = {
            full: isKo ? '📖 권별' : '📖 Full',
            chapter: isKo ? '📑 장별' : '📑 Chapter',
            disect: isKo ? '🔍 구절별' : '🔍 Verse-by-Verse'
          };
          availModes.forEach(mk => {
            const cnt = forBook.filter(s => (s.mode || '').toLowerCase() === mk).length;
            const mBtn = document.createElement('button');
            mBtn.type = 'button';
            mBtn.dataset.pickerMode = mk;
            mBtn.className = 'notes-filter-chip' + (notesState.pickerStudyMode === mk ? ' active' : '');
            mBtn.style.flex = '1';
            mBtn.textContent = `${modeLabels[mk] || mk} (${cnt})`;
            mBtn.addEventListener('click', () => {
              notesState.pickerStudyMode = mk;
              renderNotesDrawer();
            });
            modeRow.appendChild(mBtn);
          });
          listArea.appendChild(modeRow);

          const filtered = forBook.filter(s => (s.mode || '').toLowerCase() === notesState.pickerStudyMode);
          const pGrid = document.createElement('div');
          pGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;';
          filtered.forEach(st => {
            const pBtn = document.createElement('button');
            pBtn.type = 'button';
            pBtn.dataset.pickerStudyId = st.id;
            pBtn.className = 'notes-list-card';
            pBtn.style.cssText = 'margin:0;padding:9px 10px;text-align:left;cursor:pointer;font-size:0.8rem;font-weight:700;color:var(--text);';
            pBtn.textContent = st.label || st.id;
            pBtn.addEventListener('click', () => createStudyDraftFromStudy(st));
            pGrid.appendChild(pBtn);
          });
          listArea.appendChild(pGrid);
        } catch (_) {
          listArea.innerHTML = `<p style="font-size:0.82rem;color:var(--text-muted);text-align:center;">${isKo ? '본문을 불러오지 못했습니다.' : 'Failed to load passages.'}</p>`;
        }
      })();
    }

    function renderNoteCard(entry, isKo) {
      const card = document.createElement('div');
      card.className = 'notes-list-card';
      let badgeLabel;
      if (entry.type === 'qt') {
        const planTag = entry.plan === 'maeil' ? (isKo ? '매일성경' : 'Maeil') : (isKo ? '생명의 삶' : 'Living Life');
        badgeLabel = (entry.completedAt ? '✓ ' : '') + `Q.T. · ${planTag}`;
      } else if (entry.type === 'general') {
        badgeLabel = isKo ? '📌 개인 노트' : '📌 Personal';
      } else {
        badgeLabel = isKo ? '📖 말씀 노트' : '📖 Study';
      }
      const dateStr = entry.type === 'qt' ? (entry.date || '') : formatNoteDate(entry.updatedAt || entry.date);
      const preview = (entry.text && entry.text.trim())
        ? entry.text.trim()
        : (entry.type === 'qt' ? (isKo ? 'Q.T. 묵상 완료' : 'Q.T. Completed') : (isKo ? '(내용 없음)' : '(Empty note)'));
      card.innerHTML = `<div class="notes-list-head"><span class="notes-list-title"><span class="notes-kind-badge ${entry.type}">${escapeHtml(badgeLabel)}</span>${escapeHtml(entry.title || entry.date || '')}</span><span class="notes-list-date">${escapeHtml(dateStr)}</span></div><div class="notes-list-preview">${escapeHtml(preview)}</div>`;
      card.addEventListener('click', () => {
        notesState.draftNote = null;
        notesState.viewingNoteId = entry.id;
        renderNotesDrawer();
      });
      return card;
    }

    function renderNoteDetailView(bodyEl, noteId) {
      const isKo = state.lang === 'km';
      const savedBadge = document.getElementById('lbl-notes-saved');
      const v2 = loadNotesV2();
      const isDraft = !!(notesState.draftNote && notesState.draftNote.id === noteId);
      const existingNote = v2.notes.find(n => n.id === noteId);
      const note = existingNote || (isDraft ? notesState.draftNote : null);
      if (!note) {
        notesState.draftNote = null;
        notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
        renderNotesDrawer();
        return;
      }

      const bar = document.createElement('div');
      bar.className = 'note-detail-bar';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'note-detail-back';
      backBtn.textContent = isKo ? '← 목록으로' : '← Back to List';
      backBtn.addEventListener('click', () => {
        // Only keep draft if user actually wrote content; discard empty unsaved drafts cleanly
        if (notesState.draftNote && notesState.draftNote.id === note.id && !ta.value.trim()) {
          notesState.draftNote = null;
        }
        notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
        renderNotesDrawer();
      });

      const badgeLabel = note.type === 'qt'
        ? `✦ Q.T. · ${note.date || ''}`
        : (note.type === 'general' ? (isKo ? '📌 개인 노트' : '📌 Personal Note') : (isKo ? '📖 말씀 노트' : '📖 Study Note'));
      const badge = document.createElement('span');
      badge.className = `notes-kind-badge ${note.type}`;
      badge.textContent = badgeLabel;
      bar.appendChild(backBtn);
      bar.appendChild(badge);
      bodyEl.appendChild(bar);

      // Editable title for ALL 3 note types (helps distinguish multiple notes on the same passage/Q.T.)
      const titleInputEl = document.createElement('input');
      titleInputEl.type = 'text';
      titleInputEl.maxLength = 60;
      titleInputEl.value = note.title || (note.type === 'general' ? (isKo ? '개인 노트' : 'Personal Note') : (note.date || (isKo ? '노트' : 'Note')));
      titleInputEl.className = 'notes-detail-title';
      titleInputEl.placeholder = isKo ? '노트 제목을 입력하세요...' : 'Enter note title...';
      titleInputEl.style.cssText = 'width:100%;padding:9px 11px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:0.94rem;font-weight:700;margin-bottom:8px;box-sizing:border-box;flex-shrink:0;';
      bodyEl.appendChild(titleInputEl);

      const ta = document.createElement('textarea');
      ta.id = 'notes-detail-textarea';
      ta.className = 'notes-textarea';
      ta.dataset.bsfaNoteId = note.id || '';
      ta.dataset.bsfaNoteType = note.type || '';
      ta.dataset.bsfaNotePlan = note.plan || '';
      ta.dataset.bsfaNoteDate = note.date || '';
      ta.style.minHeight = '195px';
      ta.maxLength = NOTE_MAX_CHARS;
      ta.value = note.text || '';
      ta.placeholder = isKo ? '여기에 묵상이나 메모를 자유롭게 적어보세요 (자동 저장됨)...' : 'Write your reflection or study note here (auto-saved)...';

      ta.addEventListener('focus', () => {
        document.body.classList.add('bsfa-note-ta-focused');
        if (typeof window.__bsfaSyncVisualViewport === 'function') {
          window.__bsfaSyncVisualViewport();
          setTimeout(window.__bsfaSyncVisualViewport, 150);
          setTimeout(window.__bsfaSyncVisualViewport, 360);
        }
      });
      ta.addEventListener('blur', () => {
        setTimeout(() => {
          if (document.activeElement !== ta) {
            document.body.classList.remove('bsfa-note-ta-focused');
          }
          if (typeof window.__bsfaSyncVisualViewport === 'function') {
            window.__bsfaSyncVisualViewport();
          }
        }, 120);
      });

      const charCountEl = document.createElement('div');
      charCountEl.className = 'notes-detail-charcount';
      charCountEl.style.cssText = 'text-align:right;font-size:0.74rem;font-weight:700;margin:4px 2px 10px;color:var(--text-muted);flex-shrink:0;';
      const updateCharCount = () => {
        const len = ta.value.length;
        charCountEl.textContent = isKo
          ? `${len.toLocaleString()} / ${NOTE_MAX_CHARS.toLocaleString()}자 (약 500단어)`
          : `${len.toLocaleString()} / ${NOTE_MAX_CHARS.toLocaleString()} chars (~500 words)`;
        charCountEl.style.color = len >= NOTE_MAX_CHARS ? '#B55239' : 'var(--text-muted)';
      };

      const persistNote = (explicitSave) => {
        if (ta.value.length > NOTE_MAX_CHARS) ta.value = ta.value.slice(0, NOTE_MAX_CHARS);
        updateCharCount();
        const trimmedTitle = titleInputEl.value.trim()
          || (note.type === 'general' ? (isKo ? '개인 노트' : 'Personal Note') : (note.title || note.date || (isKo ? '노트' : 'Note')));
        // Never persist empty or untouched template drafts into bsfa_notes_v2
        if (isUntouchedBlankTemplate(ta.value)) {
          return false;
        }
        const payload = {
          ...note,
          title: trimmedTitle,
          text: ta.value,
          updatedAt: new Date().toISOString()
        };
        upsertNoteV2(payload);
        ta.dataset.bsfaDirty = '';
        if (payload.type === 'qt') {
          if (typeof syncAllQtTextareas === 'function') syncAllQtTextareas(payload.text, ta);
          if (typeof window.__bsfaSyncQtDraftCache === 'function') {
            window.__bsfaSyncQtDraftCache(payload.plan || getActiveQtPlan(), payload.date || getDailyQtDateKey(), payload.text);
          }
        }
        notesState.draftNote = null;
        if (savedBadge) savedBadge.textContent = isKo ? '저장됨' : 'Saved';
        return true;
      };

      ta._bsfaFlush = () => {
        if (ta.dataset.bsfaDirty === '1' || (ta.value || '').trim() !== (note.text || '').trim()) {
          persistNote(false);
        }
      };
      ['input', 'compositionend', 'change'].forEach(ev => {
        ta.addEventListener(ev, () => {
          ta.dataset.bsfaDirty = '1';
          persistNote(false);
        });
        titleInputEl.addEventListener(ev, () => {
          ta.dataset.bsfaDirty = '1';
          persistNote(false);
        });
      });
      // v0.5.0: Inline Bible Verse Lookup & Insert inside Notes Editor (keeps draft open)
      let savedSelStart = null;
      let savedSelEnd = null;
      const rememberCursor = () => {
        try {
          if (typeof ta.selectionStart === 'number') {
            savedSelStart = ta.selectionStart;
            savedSelEnd = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.selectionStart;
          }
        } catch (_) {}
      };
      ['keyup', 'click', 'select', 'blur'].forEach(ev => ta.addEventListener(ev, rememberCursor));

      const verseToolRow = document.createElement('div');
      verseToolRow.className = 'bsfa-note-verse-toolbar';

      const verseToggleBtn = document.createElement('button');
      verseToggleBtn.type = 'button';
      verseToggleBtn.id = 'btn-note-verse-toggle';
      verseToggleBtn.className = 'bsfa-note-verse-toggle';
      verseToggleBtn.setAttribute('aria-expanded', 'false');
      verseToggleBtn.textContent = isKo ? '📖 구절 찾아 넣기' : '📖 Insert Bible Verse';
      verseToolRow.appendChild(verseToggleBtn);

      const versePanel = document.createElement('div');
      versePanel.id = 'bsfa-note-verse-panel';
      versePanel.className = 'bsfa-note-verse-panel hidden';

      let nvLang = isKo ? 'km' : 'em';
      let nvBookOrder = (typeof bibleState !== 'undefined' && bibleState && Number(bibleState.bookOrder)) || 43;
      let nvChapter = (typeof bibleState !== 'undefined' && bibleState && Number(bibleState.chapter)) || (nvBookOrder === 43 ? 3 : 1);
      let nvStartV = (nvBookOrder === 43 && nvChapter === 3) ? 16 : 1;
      let nvEndV = nvStartV;
      let nvLastResult = null;
      let nvLookupSeq = 0;

      const allBooks = (typeof BIBLE_BOOKS !== 'undefined' && Array.isArray(BIBLE_BOOKS)) ? BIBLE_BOOKS : [];
      const chCounts = (typeof window.BSFA_BIBLE_CHAPTER_COUNTS !== 'undefined' && Array.isArray(window.BSFA_BIBLE_CHAPTER_COUNTS))
        ? window.BSFA_BIBLE_CHAPTER_COUNTS : [];

      versePanel.innerHTML = `
        <div class="bsfa-nv-row bsfa-nv-search-row">
          <input type="text" id="bsfa-nv-search" class="bsfa-nv-search" placeholder="${escapeHtml(isKo ? '예: 요 3:16, 시 23:1-3, 롬 8:28' : 'e.g. John 3:16, Ps 23:1-3, Rom 8:28')}" autocomplete="off" />
          <button type="button" id="btn-nv-find" class="bsfa-nv-find-btn">${isKo ? '찾기' : 'Find'}</button>
          <div class="bsfa-nv-trans-group" role="group" aria-label="Translation">
            <button type="button" class="bsfa-nv-trans-btn${nvLang === 'km' ? ' active' : ''}" data-nv-lang="km">개역개정</button>
            <button type="button" class="bsfa-nv-trans-btn${nvLang === 'em' ? ' active' : ''}" data-nv-lang="em">ESV</button>
          </div>
        </div>
        <div class="bsfa-nv-row bsfa-nv-select-row">
          <select id="bsfa-nv-book" class="bsfa-nv-select" aria-label="${isKo ? '성경 권' : 'Book'}"></select>
          <select id="bsfa-nv-ch" class="bsfa-nv-select bsfa-nv-ch-sel" aria-label="${isKo ? '장' : 'Chapter'}"></select>
          <div class="bsfa-nv-vrange">
            <input type="number" id="bsfa-nv-vstart" class="bsfa-nv-vnum" min="1" max="176" value="${nvStartV}" aria-label="${isKo ? '시작 절' : 'Start verse'}" />
            <span class="bsfa-nv-dash">–</span>
            <input type="number" id="bsfa-nv-vend" class="bsfa-nv-vnum" min="1" max="176" value="${nvEndV}" aria-label="${isKo ? '끝 절' : 'End verse'}" />
            <span class="bsfa-nv-vunit">${isKo ? '절' : 'v.'}</span>
          </div>
        </div>
        <div id="bsfa-nv-preview" class="bsfa-nv-preview">${escapeHtml(isKo ? '말씀을 불러오는 중...' : 'Loading verse...')}</div>
        <div class="bsfa-nv-foot">
          <span id="bsfa-nv-ref-badge" class="bsfa-nv-ref-badge"></span>
          <button type="button" id="btn-nv-insert" class="bsfa-nv-insert-btn" disabled>${isKo ? '+ 메모에 넣기' : '+ Insert'}</button>
        </div>
      `;

      const nvSearchEl = versePanel.querySelector('#bsfa-nv-search');
      const nvFindBtn = versePanel.querySelector('#btn-nv-find');
      const nvBookSel = versePanel.querySelector('#bsfa-nv-book');
      const nvChSel = versePanel.querySelector('#bsfa-nv-ch');
      const nvVStartEl = versePanel.querySelector('#bsfa-nv-vstart');
      const nvVEndEl = versePanel.querySelector('#bsfa-nv-vend');
      const nvPreviewEl = versePanel.querySelector('#bsfa-nv-preview');
      const nvRefBadge = versePanel.querySelector('#bsfa-nv-ref-badge');
      const nvInsertBtn = versePanel.querySelector('#btn-nv-insert');

      const populateNvBooks = () => {
        if (!nvBookSel || !allBooks.length) return;
        nvBookSel.innerHTML = allBooks.map(b =>
          `<option value="${b.order}" ${b.order === nvBookOrder ? 'selected' : ''}>${escapeHtml(nvLang === 'km' ? b.ko : b.en)}</option>`
        ).join('');
      };
      const populateNvChapters = () => {
        if (!nvChSel) return;
        const maxCh = chCounts[nvBookOrder - 1] || 1;
        if (nvChapter > maxCh) nvChapter = 1;
        nvChSel.innerHTML = Array.from({ length: maxCh }, (_, i) => i + 1).map(c =>
          `<option value="${c}" ${c === nvChapter ? 'selected' : ''}>${nvLang === 'km' ? `${c}장` : `Ch ${c}`}</option>`
        ).join('');
      };

      const runNvLookup = async () => {
        if (typeof window.bsfaLookupBibleVerses !== 'function') return;
        const seq = ++nvLookupSeq;
        nvLastResult = null;
        if (nvInsertBtn) nvInsertBtn.disabled = true;
        if (nvPreviewEl) nvPreviewEl.textContent = isKo ? '말씀을 불러오는 중...' : 'Loading verse...';
        if (nvRefBadge) nvRefBadge.textContent = '';

        const res = await window.bsfaLookupBibleVerses({
          bookOrder: nvBookOrder,
          chapter: nvChapter,
          startVerse: nvStartV,
          endVerse: nvEndV,
          lang: nvLang
        });
        if (seq !== nvLookupSeq) return;

        if (!res || !res.ok) {
          if (nvPreviewEl) {
            nvPreviewEl.textContent = isKo
              ? '해당 구절을 불러오지 못했습니다. 장·절 번호나 인터넷 연결을 확인해 주세요.'
              : 'Could not load that verse. Check the reference or connection.';
          }
          return;
        }

        nvStartV = res.startVerse;
        nvEndV = res.endVerse;
        if (nvVStartEl) nvVStartEl.value = String(nvStartV);
        if (nvVEndEl) nvVEndEl.value = String(nvEndV);
        nvLastResult = res;
        if (nvPreviewEl) {
          nvPreviewEl.textContent = res.verses.length === 1
            ? res.verses[0].text
            : res.verses.map(p => `${p.vLabel}. ${p.text}`).join(' ');
        }
        if (nvRefBadge) nvRefBadge.textContent = res.formattedRef;
        if (nvInsertBtn) nvInsertBtn.disabled = false;
      };

      const runNvSearch = () => {
        const q = (nvSearchEl && nvSearchEl.value || '').trim();
        if (!q || typeof window.bsfaParseBibleRef !== 'function') return;
        const parsed = window.bsfaParseBibleRef(q);
        if (!parsed) {
          showToast(isKo ? '예: "요 3:16" 또는 "시 23:1-3" 형식으로 입력해 주세요.' : 'Try format like "John 3:16" or "Rom 8:28".');
          return;
        }
        nvBookOrder = parsed.bookOrder;
        nvChapter = parsed.chapter;
        nvStartV = parsed.startVerse;
        nvEndV = parsed.endVerse;
        populateNvBooks();
        populateNvChapters();
        if (nvVStartEl) nvVStartEl.value = String(nvStartV);
        if (nvVEndEl) nvVEndEl.value = String(nvEndV);
        runNvLookup();
      };

      verseToggleBtn.addEventListener('click', () => {
        rememberCursor();
        const willOpen = versePanel.classList.contains('hidden');
        versePanel.classList.toggle('hidden', !willOpen);
        verseToggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        verseToggleBtn.classList.toggle('is-open', willOpen);
        if (willOpen) {
          populateNvBooks();
          populateNvChapters();
          runNvLookup();
          setTimeout(() => nvSearchEl?.focus(), 40);
        }
      });

      nvFindBtn?.addEventListener('click', runNvSearch);
      nvSearchEl?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runNvSearch();
        }
      });

      versePanel.querySelectorAll('[data-nv-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-nv-lang');
          if (next !== 'km' && next !== 'em') return;
          nvLang = next;
          versePanel.querySelectorAll('[data-nv-lang]').forEach(b => b.classList.toggle('active', b === btn));
          populateNvBooks();
          populateNvChapters();
          runNvLookup();
        });
      });

      nvBookSel?.addEventListener('change', () => {
        nvBookOrder = Number(nvBookSel.value) || 1;
        nvChapter = 1;
        nvStartV = 1;
        nvEndV = 1;
        populateNvChapters();
        if (nvVStartEl) nvVStartEl.value = '1';
        if (nvVEndEl) nvVEndEl.value = '1';
        runNvLookup();
      });

      nvChSel?.addEventListener('change', () => {
        nvChapter = Number(nvChSel.value) || 1;
        nvStartV = 1;
        nvEndV = 1;
        if (nvVStartEl) nvVStartEl.value = '1';
        if (nvVEndEl) nvVEndEl.value = '1';
        runNvLookup();
      });

      let nvVerseTimer = null;
      const onVerseInput = () => {
        const s = Math.max(1, parseInt(nvVStartEl?.value || '1', 10) || 1);
        const eVal = Math.max(s, parseInt(nvVEndEl?.value || String(s), 10) || s);
        nvStartV = s;
        nvEndV = Math.min(s + 9, eVal);
        clearTimeout(nvVerseTimer);
        nvVerseTimer = setTimeout(runNvLookup, 220);
      };
      nvVStartEl?.addEventListener('change', () => {
        const s = Math.max(1, parseInt(nvVStartEl.value || '1', 10) || 1);
        if (nvVEndEl && (parseInt(nvVEndEl.value || '1', 10) || 1) < s) nvVEndEl.value = String(s);
        onVerseInput();
      });
      nvVEndEl?.addEventListener('change', onVerseInput);

      nvInsertBtn?.addEventListener('click', () => {
        if (!nvLastResult || !nvLastResult.formattedBlock) return;
        const curVal = ta.value || '';
        const startPos = (typeof savedSelStart === 'number' && savedSelStart >= 0 && savedSelStart <= curVal.length)
          ? savedSelStart : curVal.length;
        const endPos = (typeof savedSelEnd === 'number' && savedSelEnd >= startPos && savedSelEnd <= curVal.length)
          ? savedSelEnd : startPos;

        const before = curVal.slice(0, startPos);
        const after = curVal.slice(endPos);
        const leadNl = before.length && !before.endsWith('\n') ? '\n' : '';
        const trailNl = after.length && !after.startsWith('\n') ? '\n' : '\n';
        const snippet = `${leadNl}${nvLastResult.formattedBlock}${trailNl}`;
        let nextVal = before + snippet + after;
        if (nextVal.length > NOTE_MAX_CHARS) {
          nextVal = nextVal.slice(0, NOTE_MAX_CHARS);
        }
        ta.value = nextVal;
        const nextCursor = Math.min(nextVal.length, before.length + snippet.length);
        savedSelStart = nextCursor;
        savedSelEnd = nextCursor;
        ta.dataset.bsfaDirty = '1';
        persistNote(false);
        versePanel.classList.add('hidden');
        verseToggleBtn.setAttribute('aria-expanded', 'false');
        verseToggleBtn.classList.remove('is-open');
        ta.focus();
        try { ta.setSelectionRange(nextCursor, nextCursor); } catch (_) {}
        showToast(isKo ? `📖 ${nvLastResult.formattedRef} 구절을 넣었습니다.` : `📖 Inserted ${nvLastResult.formattedRef}`);
      });

      bodyEl.appendChild(verseToolRow);
      bodyEl.appendChild(versePanel);
      bodyEl.appendChild(ta);
      updateCharCount();
      bodyEl.appendChild(charCountEl);

      const actions = document.createElement('div');
      actions.className = 'note-detail-actions';
      actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;';

      // Primary explicit Save button!
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.id = 'btn-note-detail-save';
      saveBtn.className = 'qt-share-btn';
      saveBtn.style.cssText = 'padding:8px 16px;font-size:0.84rem;font-weight:800;background:#2E7D5B;color:#fff;border:none;border-radius:10px;cursor:pointer;';
      saveBtn.textContent = isKo ? '✓ 저장' : '✓ Save';
      const handleSaveClick = () => {
        if (isUntouchedBlankTemplate(ta.value)) {
          showToast(isKo ? '내용을 먼저 입력해 주세요.' : 'Please write something first.');
          ta.focus();
          return;
        }
        persistNote(true);
        showToast(isKo ? '✓ 노트가 저장되었습니다!' : '✓ Note saved!');
        notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
        renderNotesDrawer();
      };
      saveBtn.addEventListener('click', handleSaveClick);
      actions.appendChild(saveBtn);

      // Compact top-bar Save pill so Save stays reachable without scrolling past the mobile keyboard
      const topSaveBtn = document.createElement('button');
      topSaveBtn.type = 'button';
      topSaveBtn.className = 'note-detail-top-save';
      topSaveBtn.textContent = isKo ? '✓ 저장' : '✓ Save';
      topSaveBtn.addEventListener('click', handleSaveClick);
      bar.appendChild(topSaveBtn);

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'bible-select';
      shareBtn.style.cssText = 'padding:8px 12px;font-size:0.8rem;cursor:pointer;';
      shareBtn.textContent = isKo ? '↗ 나누기' : '↗ Share';
      shareBtn.addEventListener('click', async () => {
        persistNote(false);
        const qtShareApi = window.__bsfaQtShare;
        const bodyTxt = ta.value.trim();
        const noteTitleTxt = titleInputEl.value.trim() || note.title || '';

        // If this note belongs to the active Q.T. session and 2+ notes exist, ask to combine into ONE
        if (qtShareApi && state.qtSession) {
          const collected = qtShareApi.collectAllNotesForQtSession();
          const belongsToQt = note.type === 'qt' || (note.studyId && collected.partIds && collected.partIds.has(note.studyId));
          if (belongsToQt && collected.totalCount >= 2) {
            const choice = await qtShareApi.askCombineQtShareChoice(collected.totalCount, isKo);
            if (choice === 'cancel') return;
            if (choice === 'combine') {
              const combined = qtShareApi.buildCombinedQtShareText();
              await qtShareApi.shareTextWithFallback(
                combined.text,
                '✓ 오늘의 Q.T. 노트를 하나로 합쳐 복사했습니다.',
                '✓ Combined Q.T. reflection copied.'
              );
              return;
            }
          }
        }

        if (!bodyTxt && !noteTitleTxt) return;
        const payload = (note.type !== 'qt' && note.studyId)
          ? await buildIndividualStudySharePayload(noteTitleTxt, bodyTxt, note.studyId, isKo)
          : `${noteTitleTxt}\n\n${bodyTxt}`.trim();
        if (qtShareApi) {
          await qtShareApi.shareTextWithFallback(payload, '✓ 노트가 복사되었습니다.', '✓ Note copied.');
          return;
        }
        if (navigator.share) {
          try {
            await navigator.share({ text: payload });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
            console.warn('[BSFA:Share]', err);
          }
        }
        const copied = typeof window.bsfaCopyTextSafely === 'function'
          ? await window.bsfaCopyTextSafely(payload)
          : false;
        showToast(copied
          ? (isKo ? '노트가 복사되었습니다.' : 'Note copied.')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      });
      actions.appendChild(shareBtn);

      if (note.type !== 'general' && (note.studyId || note.title)) {
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'bible-select';
        openBtn.style.cssText = 'padding:8px 12px;font-size:0.8rem;cursor:pointer;';
        openBtn.textContent = isKo ? '📖 본문 열기' : '📖 Passage';
        openBtn.addEventListener('click', () => {
          persistNote(false);
          navigateToStudyFromNotes(note.studyId, note);
        });
        actions.appendChild(openBtn);
      }

      // Delete button (for existing saved notes)
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.id = 'btn-note-detail-delete';
      delBtn.className = 'bible-select';
      delBtn.style.cssText = 'padding:8px 12px;font-size:0.8rem;cursor:pointer;color:#B55239;border-color:rgba(181,82,57,0.35);margin-left:auto;';
      delBtn.textContent = isKo ? '🗑 삭제' : '🗑 Delete';
      delBtn.addEventListener('click', () => {
        const isSavedNow = loadNotesV2().notes.some(n => n.id === note.id);
        if (isSavedNow) {
          const deletedId = note.id;
          deleteNoteV2(deletedId);
          showNoteUndoBanner(deletedId, isKo);
        }
        notesState.draftNote = null;
        notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
        renderNotesDrawer();
      });
      actions.appendChild(delBtn);

      bodyEl.appendChild(actions);
    }

    async function buildIndividualStudySharePayload(noteTitle, rawBodyText, studyId, isKo) {
      const txt = String(rawBodyText || '').trim();
      const title = String(noteTitle || '').trim();
      let passageSummary = '';

      if (studyId && window.__bsfaQtShare && typeof window.__bsfaQtShare.extractPassagePositionSummary === 'function') {
        try {
          let rawHtml = state.studyCache && state.studyCache.get(studyId);
          if (!rawHtml && typeof fetchStudyHtml === 'function') {
            rawHtml = await fetchStudyHtml({ id: studyId, label: title });
          }
          if (rawHtml) {
            passageSummary = window.__bsfaQtShare.extractPassagePositionSummary(rawHtml, 260);
          }
        } catch (_) {}
      }

      const lines = [];
      if (title) lines.push(`📖 ${title}`);
      if (passageSummary) lines.push('', `💡 ${passageSummary}`);
      if (txt) lines.push('', isKo ? '📝 나의 노트' : '📝 My Note', txt);
      lines.push('', '— Bible Study For Me');
      return lines.join('\n').trim();
    }

    function buildSingleNoteActionRow(getTextFn, noteTitle, isQtContext) {
      const isKo = state.lang === 'km';
      const row = document.createElement('div');
      row.className = 'single-note-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'single-note-btn';
      copyBtn.textContent = isKo ? '📋 이 노트 복사' : '📋 Copy Note';
      copyBtn.addEventListener('click', async () => {
        const txt = String(getTextFn() || '').trim();
        if (!txt) {
          showToast(isKo ? '복사할 메모 내용이 없습니다.' : 'Nothing to copy yet.');
          return;
        }
        const copied = typeof window.bsfaCopyTextSafely === 'function'
          ? await window.bsfaCopyTextSafely(`${noteTitle}\n\n${txt}`)
          : false;
        showToast(copied
          ? (isKo ? '✓ 현재 노트를 복사했습니다.' : '✓ Note copied.')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      });

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'single-note-btn primary' + (isQtContext ? ' qt' : '');
      shareBtn.textContent = isQtContext
        ? (isKo ? '↗ 오늘의 Q.T. 공유' : '↗ Share Q.T.')
        : (isKo ? '↗ 이 노트 공유' : '↗ Share Note');
      shareBtn.addEventListener('click', async () => {
        if (typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
        if (isQtContext) {
          if (typeof closeNotesDrawer === 'function') closeNotesDrawer();
          const finishBtn = document.getElementById('btn-finish-qt');
          if (finishBtn && !document.getElementById('qt-complete-box')?.classList.contains('hidden')) {
            setTimeout(() => finishBtn.click(), 60);
          } else if (typeof openQtBlessingModal === 'function') {
            setTimeout(() => openQtBlessingModal(), 60);
          }
          return;
        }
        const txt = String(getTextFn() || '').trim();
        const curStudyId = state.currentStudy && state.currentStudy.id;
        const qtShareApi = window.__bsfaQtShare;

        // If user is inside an active multi-part Q.T. session and has 2+ notes across parts, ask to combine
        if (qtShareApi && state.qtSession && curStudyId) {
          const collected = qtShareApi.collectAllNotesForQtSession();
          if (collected.partIds && collected.partIds.has(curStudyId) && collected.totalCount >= 2) {
            const choice = await qtShareApi.askCombineQtShareChoice(collected.totalCount, isKo);
            if (choice === 'cancel') return;
            if (choice === 'combine') {
              const combined = qtShareApi.buildCombinedQtShareText();
              await qtShareApi.shareTextWithFallback(
                combined.text,
                '✓ 오늘의 Q.T. 노트를 하나로 합쳐 복사했습니다.',
                '✓ Combined Q.T. reflection copied.'
              );
              return;
            }
          }
        }

        if (!txt) {
          showToast(isKo ? '공유할 메모 내용을 먼저 적어주세요.' : 'Write a note before sharing.');
          return;
        }
        const payload = await buildIndividualStudySharePayload(noteTitle, txt, curStudyId, isKo);
        if (qtShareApi) {
          await qtShareApi.shareTextWithFallback(payload, '✓ 공유할 노트를 복사했습니다.', '✓ Note copied to share.');
          return;
        }
        if (navigator.share) {
          try {
            await navigator.share({ text: payload });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
            console.warn('[BSFA:Share]', err);
          }
        }
        const copied = typeof window.bsfaCopyTextSafely === 'function'
          ? await window.bsfaCopyTextSafely(payload)
          : false;
        showToast(copied
          ? (isKo ? '✓ 공유할 노트를 복사했습니다.' : '✓ Note copied to share.')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      });

      row.appendChild(copyBtn);
      row.appendChild(shareBtn);
      return row;
    }

    function renderNotesDrawer() {
      syncNotesLabels();
      cleanupEmptyGhostPersonalNotes();
      const isKo = state.lang === 'km';
      const bodyEl = document.getElementById('notes-drawer-body');
      if (!bodyEl) return;

      const backdropEl = document.getElementById('notes-drawer-backdrop');
      if (backdropEl) {
        const isEditing = Boolean(notesState.viewingNoteId);
        backdropEl.classList.toggle('notes-editing-mode', isEditing);
        if (!isEditing) document.body.classList.remove('bsfa-note-ta-focused');
      }

      document.querySelectorAll('[data-notes-tab]').forEach(b => {
        b.classList.toggle('active', b.dataset.notesTab === notesState.activeTab);
      });

      bodyEl.innerHTML = '';

      if (notesState.viewingNoteId) {
        renderNoteDetailView(bodyEl, notesState.viewingNoteId);
        return;
      }

      if (notesState.pickerMode) {
        renderNotePickerView(bodyEl);
        return;
      }

      const v2 = loadNotesV2();

      if (notesState.activeTab === 'passage') {
        if (!state.currentStudy) {
          // Home Screen -> Show Personal Notes list (0/30) directly!
          const pList = v2.notes
            .filter(n => n.type === 'general' && ((n.text || '').trim() || (n.title || '').trim()))
            .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));
          const headRow = document.createElement('div');
          headRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;';
          const hdr = document.createElement('div');
          hdr.className = 'notes-context-pill general';
          hdr.style.margin = '0';
          hdr.textContent = isKo ? `📌 개인 노트 (${pList.length}/${MAX_PERSONAL_NOTES})` : `📌 Personal Notes (${pList.length}/${MAX_PERSONAL_NOTES})`;
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.id = 'btn-new-personal-note';
          addBtn.className = 'qt-share-btn';
          addBtn.style.cssText = 'padding:7px 12px;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;';
          addBtn.textContent = isKo ? '+ 새 개인 노트' : '+ New Note';
          addBtn.addEventListener('click', () => startNewDraftNote('general'));
          headRow.appendChild(hdr);
          headRow.appendChild(addBtn);
          bodyEl.appendChild(headRow);

          if (!pList.length) {
            const empty = document.createElement('p');
            empty.style.cssText = 'font-size:0.86rem;color:var(--text-muted);text-align:center;margin:20px 0;';
            empty.textContent = isKo
              ? '기도 제목, 설교 요약 등 개인 노트를 최대 30개까지 기록할 수 있어요.'
              : 'Keep up to 30 personal notes for prayer requests, sermons, and study themes.';
            bodyEl.appendChild(empty);
          } else {
            pList.forEach(entry => bodyEl.appendChild(renderNoteCard(entry, isKo)));
          }
          return;
        }

        const isViewingTodayQt = !!(state.qtSession);
        if (isViewingTodayQt) {
          // Multi-note Q.T. list for this passage / today's Q.T. (supports multiple Q.T.s on same passage!)
          const qtPlan = state.qtSession.plan || 'living_life';
          const todayKey = state.qtSession.date || getDailyQtDateKey();
          const ctxNotes = getQtNotesForContext(v2, state.currentStudy, state.qtSession);
          const headRow = document.createElement('div');
          headRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;';
          const qtHdr = document.createElement('div');
          qtHdr.className = 'notes-context-pill qt';
          qtHdr.style.margin = '0';
          qtHdr.textContent = isKo
            ? `✦ ${getQtPlanDisplayName(qtPlan, true)} Q.T. (${ctxNotes.length})`
            : `✦ ${getQtPlanDisplayName(qtPlan, false)} Q.T. (${ctxNotes.length})`;
          const addQtBtn = document.createElement('button');
          addQtBtn.type = 'button';
          addQtBtn.id = 'btn-new-qt-note';
          addQtBtn.className = 'qt-share-btn';
          addQtBtn.style.cssText = 'padding:7px 12px;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;';
          addQtBtn.textContent = isKo ? '+ 새 Q.T. 노트' : '+ New Q.T. Note';
          addQtBtn.addEventListener('click', () => startNewDraftNote('qt'));
          headRow.appendChild(qtHdr);
          headRow.appendChild(addQtBtn);
          bodyEl.appendChild(headRow);

          const qtSub = document.createElement('div');
          qtSub.style.cssText = 'font-size:0.76rem;color:var(--text-muted);margin-bottom:10px;';
          qtSub.textContent = isKo
            ? `${state.qtSession.refLabel || ''} (${todayKey}) · 같은 본문의 Q.T. 노트를 여러 개 남기고 모두 볼 수 있어요.`
            : `${state.qtSession.refLabel || ''} (${todayKey}) · Keep multiple Q.T. notes on the same passage and view all of them.`;
          bodyEl.appendChild(qtSub);

          if (!ctxNotes.length) {
            const empty = document.createElement('p');
            empty.style.cssText = 'font-size:0.86rem;color:var(--text-muted);text-align:center;margin:18px 0;';
            empty.textContent = isKo ? '아직 이 Q.T. 본문에 작성된 노트가 없어요. 위의 [+ 새 Q.T. 노트]를 눌러 기록해 보세요.' : 'No Q.T. notes for this passage yet. Tap "+ New Q.T. Note" above.';
            bodyEl.appendChild(empty);
          } else {
            ctxNotes.forEach(entry => bodyEl.appendChild(renderNoteCard(entry, isKo)));
          }
        } else {
          // Multi-note Study Notes list for this passage!
          const studyNotes = getNotesForCurrentStudy(v2, state.currentStudy);
          const headRow = document.createElement('div');
          headRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;';
          const regHdr = document.createElement('div');
          regHdr.className = 'notes-context-pill study';
          regHdr.style.margin = '0';
          regHdr.textContent = (isKo ? '📖 말씀 노트: ' : '📖 Study: ') + (state.currentStudy.label || state.currentStudy.id) + ` (${studyNotes.length})`;
          const addStudyBtn = document.createElement('button');
          addStudyBtn.type = 'button';
          addStudyBtn.id = 'btn-new-study-note';
          addStudyBtn.className = 'qt-share-btn';
          addStudyBtn.style.cssText = 'padding:7px 12px;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;';
          addStudyBtn.textContent = isKo ? '+ 새 말씀 노트' : '+ New Note';
          addStudyBtn.addEventListener('click', () => startNewDraftNote('study'));
          headRow.appendChild(regHdr);
          headRow.appendChild(addStudyBtn);
          bodyEl.appendChild(headRow);

          if (!studyNotes.length) {
            const empty = document.createElement('p');
            empty.style.cssText = 'font-size:0.86rem;color:var(--text-muted);text-align:center;margin:18px 0;';
            empty.textContent = isKo ? '이 본문에 저장된 말씀 노트가 없어요. [+ 새 말씀 노트]를 눌러 첫 노트를 남겨보세요.' : 'No study notes for this passage yet. Tap "+ New Note" above.';
            bodyEl.appendChild(empty);
          } else {
            studyNotes.forEach(entry => bodyEl.appendChild(renderNoteCard(entry, isKo)));
          }
        }
      } else if (notesState.activeTab === 'qt') {
        const qtList = v2.notes
          .filter(n => n.type === 'qt' && ((n.text || '').trim() || n.completedAt))
          .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));

        const headRow = document.createElement('div');
        headRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;';
        const heading = document.createElement('div');
        heading.style.cssText = 'font-size:0.84rem;font-weight:800;color:#9A7320;';
        heading.textContent = isKo ? `✦ 모든 Q.T. 노트 (${qtList.length})` : `✦ All Q.T. Notes (${qtList.length})`;
        const addQtBtn = document.createElement('button');
        addQtBtn.type = 'button';
        addQtBtn.className = 'qt-share-btn';
        addQtBtn.style.cssText = 'padding:7px 12px;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap;';
        addQtBtn.textContent = isKo ? '+ 새 Q.T. 노트' : '+ New Q.T. Note';
        addQtBtn.addEventListener('click', () => startNewDraftNote('qt'));
        headRow.appendChild(heading);
        headRow.appendChild(addQtBtn);
        bodyEl.appendChild(headRow);

        if (!qtList.length) {
          const empty = document.createElement('p');
          empty.style.cssText = 'font-size:0.85rem;color:var(--text-muted);text-align:center;margin:18px 0;';
          empty.textContent = isKo ? '아직 저장된 Q.T. 노트가 없습니다. [+ 새 Q.T. 노트]를 눌러 작성해 보세요.' : 'No Q.T. notes saved yet. Tap "+ New Q.T. Note" to write one.';
          bodyEl.appendChild(empty);
        } else {
          qtList.forEach(entry => bodyEl.appendChild(renderNoteCard(entry, isKo)));
        }
      } else {
        // Unified 'All Notes' tab with live counts on all 4 filter chips + '+ 새 개인 노트 (N/30)'
        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;gap:8px;align-items:center;';
        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'v31-input';
        searchInput.style.flex = '1';
        searchInput.placeholder = isKo ? '노트 검색...' : 'Search saved notes...';
        searchInput.value = notesState.searchQuery;
        searchInput.addEventListener('input', () => {
          notesState.searchQuery = searchInput.value;
          renderAllNotesList();
        });

        const allValid = v2.notes.filter(n => {
          if (n.type === 'qt') return !!((n.text || '').trim() || n.completedAt);
          return !!((n.text || '').trim() || (n.title || '').trim());
        });
        const cntQt = allValid.filter(n => n.type === 'qt').length;
        const cntStudy = allValid.filter(n => n.type === 'study').length;
        const cntPersonal = allValid.filter(n => n.type === 'general').length;
        const trashItemsInit = loadNotesTrash();
        const cntTrash = trashItemsInit.length;

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'qt-share-btn';
        addBtn.style.cssText = 'cursor:pointer;white-space:nowrap;font-weight:700;padding:7px 11px;font-size:0.78rem;';
        const updateAddBtnLabel = () => {
          if (notesState.allFilter === 'trash') {
            addBtn.textContent = isKo ? '🗑 비우기' : '🗑 Empty';
            addBtn.disabled = loadNotesTrash().length === 0;
          } else {
            addBtn.disabled = false;
            if (notesState.allFilter === 'qt') {
              addBtn.textContent = isKo ? '+ 새 Q.T. 노트' : '+ New Q.T.';
            } else if (notesState.allFilter === 'study') {
              addBtn.textContent = isKo ? '+ 새 말씀 노트' : '+ New Study';
            } else {
              addBtn.textContent = isKo
                ? `+ 개인 노트 (${cntPersonal}/${MAX_PERSONAL_NOTES})`
                : `+ Personal (${cntPersonal}/${MAX_PERSONAL_NOTES})`;
            }
          }
        };
        updateAddBtnLabel();
        addBtn.addEventListener('click', () => {
          if (notesState.allFilter === 'trash') {
            if (!loadNotesTrash().length) return;
            emptyNotesTrash();
            showToast(isKo ? '휴지통을 비웠습니다.' : 'Trash emptied.');
            renderNotesDrawer();
            return;
          }
          if (notesState.allFilter === 'qt') startNewDraftNote('qt');
          else if (notesState.allFilter === 'study') startNewDraftNote('study');
          else startNewDraftNote('general');
        });
        topRow.appendChild(searchInput);
        topRow.appendChild(addBtn);

        const filterRow = document.createElement('div');
        filterRow.className = 'notes-filter-row';
        const filterDefs = [
          { key: 'all', label: isKo ? `전체 (${allValid.length})` : `All (${allValid.length})` },
          { key: 'qt', label: `Q.T. (${cntQt})` },
          { key: 'study', label: isKo ? `말씀 (${cntStudy})` : `Study (${cntStudy})` },
          { key: 'general', label: isKo ? `개인 노트 (${cntPersonal}/${MAX_PERSONAL_NOTES})` : `Personal (${cntPersonal}/${MAX_PERSONAL_NOTES})` },
          { key: 'trash', label: isKo ? `🗑 휴지통 (${cntTrash})` : `🗑 Trash (${cntTrash})` }
        ];
        filterDefs.forEach(f => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.dataset.notesFilter = f.key;
          chip.className = 'notes-filter-chip' + (notesState.allFilter === f.key ? ' active' : '');
          chip.textContent = f.label;
          chip.addEventListener('click', () => {
            notesState.allFilter = f.key;
            filterRow.querySelectorAll('.notes-filter-chip').forEach((c, idx) => {
              c.classList.toggle('active', filterDefs[idx].key === notesState.allFilter);
            });
            updateAddBtnLabel();
            renderAllNotesList();
          });
          filterRow.appendChild(chip);
        });

        const listWrap = document.createElement('div');
        bodyEl.appendChild(topRow);
        bodyEl.appendChild(filterRow);
        bodyEl.appendChild(listWrap);

        function renderAllNotesList() {
          listWrap.innerHTML = '';
          const q = (notesState.searchQuery || '').trim().toLowerCase();

          if (notesState.allFilter === 'trash') {
            const notice = document.createElement('div');
            notice.style.cssText = 'font-size:0.78rem;color:var(--text-muted);background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:8px 11px;margin:8px 0 10px;';
            notice.textContent = isKo
              ? '🗑 삭제된 노트는 72시간 동안 보관된 뒤 자동으로 영구 삭제됩니다. 복구하면 원래 위치로 돌아갑니다.'
              : '🗑 Deleted notes are kept for 72 hours before auto-emptying permanently. Restoring returns them to their original spot.';
            listWrap.appendChild(notice);

            const trashList = loadNotesTrash();
            const filteredTrash = q
              ? trashList.filter(e => ((e.title || '') + ' ' + (e.text || '') + ' ' + (e.date || '')).toLowerCase().includes(q))
              : trashList;

            if (!filteredTrash.length) {
              const emptyP = document.createElement('p');
              emptyP.style.cssText = 'font-size:0.88rem;color:var(--text-muted);text-align:center;margin:20px 0;';
              emptyP.textContent = isKo ? '휴지통이 비어 있습니다.' : 'Trash is empty.';
              listWrap.appendChild(emptyP);
              return;
            }

            filteredTrash.forEach(entry => {
              const card = document.createElement('div');
              card.className = 'note-list-card';
              card.style.cursor = 'default';

              const top = document.createElement('div');
              top.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;flex-wrap:wrap;';
              const kindBadge = document.createElement('span');
              kindBadge.className = `notes-kind-badge ${entry.type || 'general'}`;
              kindBadge.textContent = entry.type === 'qt'
                ? (isKo ? '✦ Q.T. 노트' : '✦ Q.T. Note')
                : entry.type === 'study'
                  ? (isKo ? '📖 말씀 노트' : '📖 Study Note')
                  : (isKo ? '📝 개인 노트' : '📝 Personal');
              const ttlBadge = document.createElement('span');
              ttlBadge.style.cssText = 'font-size:0.72rem;font-weight:700;color:#B55239;';
              ttlBadge.textContent = formatTrashRemaining(entry.deletedAt, isKo);
              top.appendChild(kindBadge);
              top.appendChild(ttlBadge);

              const titleEl = document.createElement('div');
              titleEl.style.cssText = 'font-size:0.9rem;font-weight:800;color:var(--text);margin-bottom:3px;';
              titleEl.textContent = entry.title || (isKo ? '(제목 없음)' : '(Untitled)');

              const previewEl = document.createElement('div');
              previewEl.style.cssText = 'font-size:0.8rem;color:var(--text-muted);line-height:1.45;margin-bottom:9px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;';
              previewEl.textContent = (entry.text || '').trim() || (isKo ? '(내용 없음)' : '(Empty)');

              const btnRow = document.createElement('div');
              btnRow.style.cssText = 'display:flex;align-items:center;gap:8px;justify-content:flex-end;';

              const restoreBtn = document.createElement('button');
              restoreBtn.type = 'button';
              restoreBtn.className = 'qt-share-btn';
              restoreBtn.dataset.trashRestore = entry.id;
              restoreBtn.style.cssText = 'padding:6px 12px;font-size:0.78rem;font-weight:800;cursor:pointer;background:#2E7D5B;color:#ffffff;border-color:#2E7D5B;';
              restoreBtn.textContent = isKo ? '↩ 원래 위치로 복구' : '↩ Restore';
              restoreBtn.addEventListener('click', () => {
                restoreNoteFromTrash(entry.id);
                showToast(isKo ? '원래 위치로 복구되었습니다.' : 'Restored to its original location.');
                renderNotesDrawer();
              });

              const permDelBtn = document.createElement('button');
              permDelBtn.type = 'button';
              permDelBtn.className = 'bible-select';
              permDelBtn.dataset.trashPermDel = entry.id;
              permDelBtn.style.cssText = 'padding:6px 10px;font-size:0.76rem;cursor:pointer;color:#B55239;border-color:rgba(181,82,57,0.35);';
              permDelBtn.textContent = isKo ? '영구 삭제' : 'Delete Forever';
              permDelBtn.addEventListener('click', () => {
                permanentlyDeleteTrashNote(entry.id);
                showToast(isKo ? '영구 삭제되었습니다.' : 'Permanently deleted.');
                renderNotesDrawer();
              });

              btnRow.appendChild(restoreBtn);
              btnRow.appendChild(permDelBtn);
              card.appendChild(top);
              card.appendChild(titleEl);
              card.appendChild(previewEl);
              card.appendChild(btnRow);
              listWrap.appendChild(card);
            });
            return;
          }

          cleanupEmptyGhostPersonalNotes();
          const curV2 = loadNotesV2();
          const entries = curV2.notes
            .filter(n => {
              if (notesState.allFilter !== 'all' && n.type !== notesState.allFilter) return false;
              return !isUntouchedBlankTemplate(n.text);
            })
            .sort((a, b) => String(b.updatedAt || b.date || '').localeCompare(String(a.updatedAt || a.date || '')));

          const filtered = q
            ? entries.filter(e => ((e.title || '') + ' ' + (e.text || '') + ' ' + (e.date || '')).toLowerCase().includes(q))
            : entries;

          if (!filtered.length) {
            listWrap.innerHTML = `<p style="font-size:0.88rem;color:var(--text-muted);text-align:center;margin:20px 0;">${isKo ? '저장된 노트가 없습니다.' : 'No saved notes yet.'}</p>`;
            return;
          }
          filtered.forEach(entry => listWrap.appendChild(renderNoteCard(entry, isKo)));
        }
        renderAllNotesList();
      }
    }

    function buildExportNotesText() {
      const v2 = loadNotesV2();
      const lines = ['=== Bible Study For Me — Study Notes ===', ''];
      const generals = v2.notes.filter(n => n.type === 'general' && (n.text || '').trim());
      if (generals.length) {
        lines.push('=== General Notes ===', '');
        generals.forEach(g => lines.push(`[${g.title || 'General'}]`, g.text.trim(), ''));
      }
      const qts = v2.notes
        .filter(n => n.type === 'qt' && (n.completedAt || (n.text || '').trim()))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      if (qts.length) {
        lines.push('=== Q.T. Journal ===', '');
        qts.forEach(qt => {
          lines.push(`[Q.T. ${qt.date || ''} — ${qt.title || qt.studyId || ''}]`);
          lines.push((qt.text || '').trim() || '(Completed)');
          lines.push('');
        });
      }
      const studies = v2.notes
        .filter(n => n.type === 'study' && (n.text || '').trim())
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
      if (studies.length) {
        lines.push('=== Passage Study Notes ===', '');
        studies.forEach(p => lines.push(`[${p.title || p.studyId}]`, p.text.trim(), ''));
      }
      return lines.join('\n');
    }

    (function wireV6NotesAndBack() {
      document.getElementById('dock-notes')?.addEventListener('click', () => openNotesDrawer());
      document.getElementById('btn-fab-notes')?.addEventListener('click', () => openNotesDrawer());
      document.getElementById('btn-close-notes-drawer')?.addEventListener('click', () => closeNotesDrawer(false));
      document.getElementById('notes-drawer-backdrop')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('notes-drawer-backdrop')) closeNotesDrawer(false);
      });
      document.querySelectorAll('[data-notes-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          notesState.viewingNoteId = null; notesState.pickerMode = null; notesState.pickerBookOrder = null; notesState.pickerStudyMode = null;
          notesState.activeTab = btn.dataset.notesTab;
          renderNotesDrawer();
        });
      });
      document.getElementById('btn-notes-copy-all')?.addEventListener('click', async () => {
        const isKo = state.lang === 'km';
        const copied = typeof window.bsfaCopyTextSafely === 'function'
          ? await window.bsfaCopyTextSafely(buildExportNotesText())
          : false;
        showToast(copied
          ? (isKo ? '전체 노트가 복사되었습니다.' : 'All notes copied.')
          : (isKo ? '복사에 실패했습니다. 직접 선택해 복사해 주세요.' : 'Could not copy automatically. Please select and copy manually.'));
      });
      document.getElementById('btn-notes-export-md')?.addEventListener('click', exportNotesAsMarkdown);
      document.getElementById('btn-notes-export')?.addEventListener('click', () => {
        const txt = buildExportNotesText();
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'bsfa-study-notes.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncNotesLabels, 0)));
      syncNotesLabels();

      // v6.1 About & Sources (ⓘ) Modal
      function syncAboutInfoCopy() {
        const isKo = state.lang === 'km';
        const setT = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setT('lbl-about-title', isKo ? 'ⓘ 자료 출처 및 작성 원칙' : 'ⓘ About & Sources');
        setT('lbl-about-intro', isKo
          ? '본 성경공부 자료는 오직 아래의 6가지 보수적 원천 자료만을 바탕으로 생성되었습니다:'
          : 'These Bible study guides were generated using only these 6 conservative sources:');
        const ul = document.getElementById('about-sources-list');
        if (ul) {
          const items = isKo
            ? [
                '성경 말씀 (The Holy Bible)',
                '박윤선 주석',
                '호크마 주석',
                '칼빈 주석 (Calvin Commentaries)',
                '제이미슨 주석 (Jamieson Commentaries)',
                '김효성 강해'
              ]
            : [
                'The Holy Bible',
                'Park Yun-sun Commentary (박윤선 주석)',
                'Hokma Commentary (호크마 주석)',
                "John Calvin's Commentaries",
                "Jamieson's Commentaries",
                'Kim Hyo-sung Expositions (김효성 강해)'
              ];
          ul.innerHTML = items.map(x => `<li><strong>${escapeHtml(x)}</strong></li>`).join('');
        }
        setT('lbl-about-strict', isKo
          ? '개별 AI는 3개월에 걸쳐 오직 위 6가지 자료만 학습한 뒤 본문을 작성하였으며, 외부 일반 지식이나 시사 정보, AI의 임의적인 해석이나 창작 내용은 전혀 포함되지 않았습니다.'
          : 'The individual AI was studied exclusively on these 6 sources over 3 months to produce the output—with no global knowledge, no current information, and no generic AI additions.');
        setT('lbl-about-credit', isKo
          ? '모든 감사와 영광은 위의 주석들과 강해, 그리고 성삼위 하나님께 올려드립니다'
          : 'All credit belongs to those commentaries and exposition, and above all to the Triune God.');
      }
      function openAboutModal() {
        syncAboutInfoCopy();
        const m = document.getElementById('about-info-modal');
        if (!m) return;
        const wasHidden = m.classList.contains('hidden');
        m.classList.remove('hidden');
        if (wasHidden && typeof window.bsfaPushOverlay === 'function') {
          window.bsfaPushOverlay('about');
        }
      }
      function closeAboutModal(fromPopstate) {
        const m = document.getElementById('about-info-modal');
        if (!m || m.classList.contains('hidden')) return;
        m.classList.add('hidden');
        if (typeof window.bsfaPopOverlayIfTop === 'function') {
          window.bsfaPopOverlayIfTop('about', fromPopstate);
        }
      }
      window.closeAboutModal = closeAboutModal;
      window.closeNotesDrawer = closeNotesDrawer;
      document.getElementById('btn-about-info')?.addEventListener('click', openAboutModal);
      document.getElementById('btn-close-about-modal')?.addEventListener('click', () => closeAboutModal(false));
      document.getElementById('about-info-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('about-info-modal')) closeAboutModal(false);
      });
      document.querySelectorAll('[data-lang-btn]').forEach(b => b.addEventListener('click', () => setTimeout(syncAboutInfoCopy, 0)));
      syncAboutInfoCopy();

      // Flush any open notes on tab hide / page exit so mobile Safari never drops a draft
      window.addEventListener('pagehide', flushAnyOpenNoteInputs);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushAnyOpenNoteInputs();
      });

      // v0.0.5 App-wide Mobile Hardware Back / Android & iOS Edge-Swipe Navigation:
      // Active Overlay (Blessing / Search / Bible / Notes / Worship / About / Q.T. Sheet / Left Nav) -> Reader / Q.T. -> Book Chapters -> Library Home
      window.addEventListener('popstate', async (e) => {
        if (window._bsfaIgnorePopstateCount > 0) {
          window._bsfaIgnorePopstateCount -= 1;
          window.bsfaMarkPopstateHandled?.();
          return;
        }
        if (bsfaIgnoreNextPopstate) {
          bsfaIgnoreNextPopstate = false;
          window.bsfaMarkPopstateHandled?.();
          return;
        }
        if (typeof window.bsfaCloseTopActiveOverlay === 'function' && window.bsfaCloseTopActiveOverlay(true)) {
          window.bsfaMarkPopstateHandled?.();
          return;
        }

        const st = e.state || {};
        const inReader = !document.getElementById('view-reader').classList.contains('hidden');

        if (st.bsfaView === 'reader' && st.studyId) {
          window.bsfaMarkPopstateHandled?.();
          if (!state.currentStudy || state.currentStudy.id !== st.studyId) {
            const match = await findStudyAcrossLanguages(st.studyId);
            if (match) {
              if (match.lang !== state.lang) {
                state.lang = match.lang;
                localStorage.setItem('bsfa_lang', state.lang);
                document.querySelectorAll('[data-lang-btn]').forEach(b => b.classList.toggle('active', b.dataset.langBtn === state.lang));
                applyThemeAndFont();
              }
              await openStudy(match.study, match.list, { fromPopstate: true, qtSession: st.qtSession || null });
            }
          }
          return;
        }

        if (st.bsfaView === 'book' && st.bookOrder != null) {
          window.bsfaMarkPopstateHandled?.();
          if (st.mode) state.mode = st.mode;
          state.selectedBookOrder = Number(st.bookOrder);
          await renderLibrary();
          return;
        }

        // Default: Library Home (close Reader/Q.T. if open, clear selectedBookOrder)
        if (inReader || state.selectedBookOrder !== null || state.qtSession) {
          window.bsfaMarkPopstateHandled?.();
          if (state.qtSession && typeof flushAnyOpenNoteInputs === 'function') flushAnyOpenNoteInputs();
          state.qtSession = null;
          state.selectedBookOrder = null;
          await renderLibrary();
        }
      });
    })();


