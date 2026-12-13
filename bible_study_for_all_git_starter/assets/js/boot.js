// =========================================================================
// 9. Boot, iOS/iPadOS PWA Update Sync & Service Worker Registration
// =========================================================================
(async function boot() {
  applyThemeAndFont();
  const params = new URLSearchParams(window.location.search);
  const deepId = params.get('id');
  const deepQtPlan = params.get('qt');
  const deepQtDate = params.get('qdate');
  if (deepId) {
    const inferredLang = deepId.startsWith('em-') ? 'em' : (deepId.startsWith('km-') ? 'km' : state.lang);
    state.lang = inferredLang;
    const studies = await loadLanguageCatalog(state.lang);
    const match = studies.find(s => s.id === deepId);
    if (match) {
      state.selectedBookOrder = Number(match.bookOrder) || null;
      let restoredQtSession = null;
      if ((deepQtPlan === 'living_life' || deepQtPlan === 'maeil') && typeof resolveQtSession === 'function') {
        restoredQtSession = await resolveQtSession(deepQtPlan, studies, deepQtDate || getDailyQtDateKey());
      }
      await openStudy(match, (restoredQtSession && restoredQtSession.parts.length) ? restoredQtSession.parts : studies.filter(s => s.mode === match.mode), {
        replaceState: true,
        isBoot: true,
        qtSession: restoredQtSession
      });
    } else {
      try { history.replaceState({ bsfaView: 'home' }, '', window.location.pathname); } catch (_) {}
      await renderLibrary();
    }
  } else {
    try { history.replaceState({ bsfaView: 'home' }, '', window.location.pathname + window.location.search); } catch (_) {}
    await renderLibrary();
  }

  if ('serviceWorker' in navigator) {
    let swRegistration = null;
    let reloadedOnControllerChange = false;

    const triggerUpdateCheck = () => {
      if (swRegistration && typeof swRegistration.update === 'function') {
        swRegistration.update().catch(() => {});
      }
      if (swRegistration && swRegistration.waiting) {
        try { swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (_) {}
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadedOnControllerChange) return;
      reloadedOnControllerChange = true;
      window.location.reload();
    });

    try {
      swRegistration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      triggerUpdateCheck();

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          triggerUpdateCheck();
        }
      });
      window.addEventListener('pageshow', (ev) => {
        if (ev && ev.persisted) {
          triggerUpdateCheck();
        }
      });
    } catch (_) {}
  }
})();
