/**
 * Bible Study For All — v0.0.2 Graphical Motion & UI Design System
 * 60fps GPU-composited scroll morphing, glass mini-pill, reading progress hairline,
 * sliding segmented pill indicators, and spring modal/drawer exit orchestration.
 *
 * Exposes only: window.BSFAMotion
 */
(function initBSFAMotion(global) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (global.BSFAMotion && global.BSFAMotion._initialized) return;

  var HIDE_THRESHOLD_PX = 140;
  var SHOW_NEAR_TOP_PX = 90;
  var SCROLL_DOWN_DELTA = 14;
  var SCROLL_UP_DELTA = 18;
  var SCROLLED_GLASS_PX = 16;
  var EXIT_ANIM_MS = 195;

  var SEG_CONTAINERS = [
    '.seg-control',
    '.topbar-qt-pill-group',
    '.qt-plan-tabs',
    '.prog-tabs',
    '.notes-tabs',
    '.ig-tabs',
    '.modal-head-lang'
  ].join(', ');

  var SEG_PILL_CONTAINERS = [
    '.topbar-qt-pill-group',
    '.qt-plan-tabs',
    '.modal-head-lang'
  ];

  var MODAL_BACKDROPS = [
    '.v31-modal-backdrop',
    '.qt-float-backdrop',
    '.bible-drawer-backdrop',
    '.left-drawer-backdrop'
  ].join(', ');

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  var state = {
    initialized: false,
    rafScrollId: 0,
    rafSegId: 0,
    lastScrollY: 0,
    anchorScrollY: 0,
    topbarHidden: false,
    pillEl: null,
    pillTitleEl: null,
    progressEl: null,
    topbarEl: null,
    observers: [],
    exitTimers: new WeakMap(),
    boundListeners: []
  };

  function on(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    state.boundListeners.push({ target: target, type: type, handler: handler, options: options });
  }

  // -------------------------------------------------------------------------
  // 1. Dynamic Injection: #bsfa-scroll-progress & #bsfa-scroll-pill
  // -------------------------------------------------------------------------
  function ensureProgressBar() {
    var el = document.getElementById('bsfa-scroll-progress');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bsfa-scroll-progress';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    state.progressEl = el;
    return el;
  }

  function ensureScrollPill() {
    var pill = document.getElementById('bsfa-scroll-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'bsfa-scroll-pill';
      pill.className = 'bsfa-scroll-pill';
      pill.setAttribute('aria-label', 'Scroll to top and expand header');
      pill.setAttribute('aria-hidden', 'true');
      pill.setAttribute('tabindex', '-1');

      var dot = document.createElement('span');
      dot.className = 'bsfa-scroll-pill-dot';
      dot.setAttribute('aria-hidden', 'true');

      var titleSpan = document.createElement('span');
      titleSpan.className = 'bsfa-scroll-pill-title';
      titleSpan.textContent = 'Bible Study For All';

      var chev = document.createElement('span');
      chev.className = 'bsfa-scroll-pill-chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.innerHTML =
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M3.5 10.25L8 5.75l4.5 4.5"/>' +
        '</svg>';

      pill.appendChild(dot);
      pill.appendChild(titleSpan);
      pill.appendChild(chev);
      document.body.appendChild(pill);
    }

    state.pillEl = pill;
    state.pillTitleEl = pill.querySelector('.bsfa-scroll-pill-title');
    return pill;
  }

  function resolveCurrentContextTitle() {
    var readerView = document.getElementById('view-reader');
    var inReader = !!(readerView && !readerView.classList.contains('hidden'));
    var isKo = document.documentElement.lang === 'ko' ||
      document.documentElement.getAttribute('data-lang') === 'km';

    if (inReader) {
      // Prefer active sticky section chip if available, else passage title
      var latestChip = document.querySelector('#reader-sticky-pile .sticky-pile-chip.is-latest');
      var readerTitle = document.getElementById('reader-title');
      var stickyTitle = document.getElementById('sticky-passage-title');

      var baseTitle = (readerTitle && readerTitle.textContent ? readerTitle.textContent.trim() : '') ||
        (stickyTitle && stickyTitle.textContent ? stickyTitle.textContent.trim() : '');
      var secTitle = latestChip && latestChip.textContent ? latestChip.textContent.trim() : '';

      if (baseTitle && secTitle && baseTitle !== secTitle) {
        return baseTitle + ' · ' + secTitle;
      }
      if (baseTitle) return baseTitle;
      if (secTitle) return secTitle;
    }

    // Library view: check if viewing a specific book hub or testament
    var bookHubTitle = document.querySelector('#library-content .book-hub-title, #library-content h2');
    if (bookHubTitle && bookHubTitle.textContent && bookHubTitle.textContent.trim()) {
      return bookHubTitle.textContent.trim();
    }

    return isKo ? '가족예배 성경공부' : 'Bible Study For All';
  }

  function syncPillTitle() {
    if (!state.pillTitleEl) return;
    var next = resolveCurrentContextTitle();
    if (state.pillTitleEl.textContent !== next) {
      state.pillTitleEl.textContent = next;
    }
    if (state.pillEl) {
      var isKo = document.documentElement.lang === 'ko' ||
        document.documentElement.getAttribute('data-lang') === 'km';
      state.pillEl.setAttribute(
        'aria-label',
        isKo ? next + ' — 맨 위로 이동 및 상단 바 열기' : next + ' — Scroll to top and expand header'
      );
    }
  }

  function isAnyModalOrDrawerOpen() {
    var backdrops = document.querySelectorAll(MODAL_BACKDROPS);
    for (var i = 0; i < backdrops.length; i++) {
      if (!backdrops[i].classList.contains('hidden')) return true;
    }
    return false;
  }

  function setTopbarHidden(hidden) {
    if (state.topbarHidden === hidden) return;
    state.topbarHidden = hidden;

    if (state.topbarEl) {
      state.topbarEl.classList.toggle('hidden-chrome', hidden);
    }
    document.body.classList.toggle('bsfa-topbar-hidden', hidden);

    if (state.pillEl) {
      if (hidden) syncPillTitle();
      state.pillEl.classList.toggle('is-visible', hidden);
      state.pillEl.setAttribute('aria-hidden', hidden ? 'false' : 'true');
      state.pillEl.setAttribute('tabindex', hidden ? '0' : '-1');
    }
  }

  function expandTopbar(scrollToTop) {
    setTopbarHidden(false);
    state.anchorScrollY = window.scrollY || 0;
    if (scrollToTop) {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }
  }

  // -------------------------------------------------------------------------
  // 2. rAF-Throttled Passive Scroll Loop (Zero Layout Thrash)
  // -------------------------------------------------------------------------
  function processScrollFrame() {
    state.rafScrollId = 0;

    // Batch all DOM reads first
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var docEl = document.documentElement;
    var maxScroll = Math.max(0, (docEl.scrollHeight || 0) - (window.innerHeight || 0));
    var audioBar = document.getElementById('reader-audio-bar');
    var audioOffset = (audioBar && !audioBar.classList.contains('hidden'))
      ? (audioBar.offsetHeight || 0)
      : 0;
    var activeTag = document.activeElement ? document.activeElement.tagName : '';
    var typingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
    var modalOpen = isAnyModalOrDrawerOpen();

    var progress = maxScroll > 4 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
    var delta = scrollY - state.lastScrollY;
    var isScrolled = scrollY > SCROLLED_GLASS_PX;

    // Direction hysteresis so micro-jitter never flickers the header
    if ((delta > 0 && state.anchorScrollY > scrollY) || (delta < 0 && state.anchorScrollY < scrollY)) {
      state.anchorScrollY = scrollY;
    }
    var travel = scrollY - state.anchorScrollY;

    var shouldHide = state.topbarHidden;
    if (modalOpen || typingInInput || scrollY <= SHOW_NEAR_TOP_PX) {
      shouldHide = false;
      state.anchorScrollY = scrollY;
    } else if (scrollY > HIDE_THRESHOLD_PX && travel >= SCROLL_DOWN_DELTA) {
      shouldHide = true;
      state.anchorScrollY = scrollY;
    } else if (travel <= -SCROLL_UP_DELTA) {
      shouldHide = false;
      state.anchorScrollY = scrollY;
    }

    state.lastScrollY = scrollY;

    // Batch all DOM writes
    if (state.progressEl) {
      state.progressEl.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
      state.progressEl.classList.toggle('is-active', progress > 0.002);
    }
    if (state.topbarEl) {
      state.topbarEl.classList.toggle('is-scrolled', isScrolled);
    }
    if (state.pillEl) {
      docEl.style.setProperty('--bsfa-pill-offset', audioOffset > 0 ? (audioOffset + 6) + 'px' : '0px');
    }
    setTopbarHidden(shouldHide);
    if (shouldHide) {
      syncPillTitle();
    }
  }

  function scheduleScrollUpdate() {
    if (state.rafScrollId) return;
    state.rafScrollId = window.requestAnimationFrame(processScrollFrame);
  }

  // -------------------------------------------------------------------------
  // 3. Sliding Segmented Pill Indicator Engine
  // -------------------------------------------------------------------------
  function resolveSegmentTone(container, activeBtn) {
    if (!activeBtn) return 'surface';

    var testament = activeBtn.getAttribute('data-testament');
    if (testament === 'OT') return 'ot';
    if (testament === 'NT') return 'nt';

    var mode = activeBtn.getAttribute('data-mode-btn');
    if (mode === 'full' || mode === 'chapter' || mode === 'disect') return mode;

    var qtPlan = activeBtn.getAttribute('data-topbar-qt-plan') ||
      activeBtn.getAttribute('data-qt-plan') ||
      activeBtn.getAttribute('data-qt-switch-plan');
    if (qtPlan === 'living_life') return 'll';
    if (qtPlan === 'maeil') return 'maeil';

    if (container && container.classList.contains('modal-head-lang')) return 'accent';
    return 'surface';
  }

  function isPillContainer(container) {
    for (var i = 0; i < SEG_PILL_CONTAINERS.length; i++) {
      if (container.matches && container.matches(SEG_PILL_CONTAINERS[i])) return true;
    }
    return false;
  }

  function enhanceSegmentedContainer(container) {
    if (!container || container.nodeType !== 1) return;
    if (!container.classList.contains('bsfa-seg-enhanced')) {
      container.classList.add('bsfa-seg-enhanced');
      if (isPillContainer(container)) {
        container.classList.add('bsfa-seg-pill');
      }
    }
    var indicator = container.querySelector(':scope > .bsfa-seg-indicator');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'bsfa-seg-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      container.insertBefore(indicator, container.firstChild);
    }
  }

  function syncAllSegmentedControls() {
    state.rafSegId = 0;
    var containers = document.querySelectorAll(SEG_CONTAINERS);
    if (!containers.length) return;

    // Phase 1: Ensure indicator nodes exist and collect active button measurements (Reads)
    var measurements = [];
    for (var i = 0; i < containers.length; i++) {
      var c = containers[i];
      enhanceSegmentedContainer(c);

      // Skip hidden containers (offsetParent === null)
      if (c.offsetParent === null) {
        measurements.push({ container: c, visible: false });
        continue;
      }

      var activeBtn = c.querySelector(
        ':scope > .active, :scope > [aria-selected="true"]'
      );
      if (!activeBtn || activeBtn.classList.contains('hidden')) {
        measurements.push({ container: c, visible: false });
        continue;
      }

      var w = activeBtn.offsetWidth;
      var h = activeBtn.offsetHeight;
      var x = activeBtn.offsetLeft;
      var y = activeBtn.offsetTop;

      if (w <= 0 || h <= 0) {
        measurements.push({ container: c, visible: false });
        continue;
      }

      measurements.push({
        container: c,
        visible: true,
        indicator: c.querySelector(':scope > .bsfa-seg-indicator'),
        x: x,
        y: y,
        w: w,
        h: h,
        tone: resolveSegmentTone(c, activeBtn)
      });
    }

    // Phase 2: Apply all transforms & dimensions (Writes)
    for (var j = 0; j < measurements.length; j++) {
      var m = measurements[j];
      if (!m.visible || !m.indicator) {
        m.container.classList.remove('bsfa-seg-ready');
        continue;
      }
      m.indicator.setAttribute('data-seg-tone', m.tone);
      m.indicator.style.width = m.w + 'px';
      m.indicator.style.height = m.h + 'px';
      m.indicator.style.transform = 'translate3d(' + m.x + 'px, ' + m.y + 'px, 0)';
      m.container.classList.add('bsfa-seg-ready');
    }
  }

  function scheduleSegmentedSync() {
    if (state.rafSegId) return;
    state.rafSegId = window.requestAnimationFrame(syncAllSegmentedControls);
  }

  // -------------------------------------------------------------------------
  // 4. Spring Modal & Drawer Exit Orchestrator
  // -------------------------------------------------------------------------
  function wireModalAndDrawerExitMotion() {
    if (typeof MutationObserver === 'undefined') return;

    var backdrops = document.querySelectorAll(MODAL_BACKDROPS);
    for (var i = 0; i < backdrops.length; i++) {
      (function observeBackdrop(el) {
        var wasHidden = el.classList.contains('hidden');
        var obs = new MutationObserver(function () {
          var isHidden = el.classList.contains('hidden');
          if (isHidden === wasHidden) return;
          wasHidden = isHidden;

          var prevTimer = state.exitTimers.get(el);
          if (prevTimer) {
            clearTimeout(prevTimer);
            state.exitTimers.delete(el);
          }

          if (isHidden) {
            if (!prefersReducedMotion()) {
              el.classList.add('bsfa-exiting');
              var timer = setTimeout(function () {
                el.classList.remove('bsfa-exiting');
                state.exitTimers.delete(el);
              }, EXIT_ANIM_MS);
              state.exitTimers.set(el, timer);
            }
          } else {
            el.classList.remove('bsfa-exiting');
            // Newly opened modal/drawer may contain segmented controls -> measure them
            scheduleSegmentedSync();
            // Ensure topbar doesn't clash while modal is open
            setTopbarHidden(false);
          }
        });
        obs.observe(el, { attributes: true, attributeFilter: ['class'] });
        state.observers.push(obs);
      })(backdrops[i]);
    }
  }

  // -------------------------------------------------------------------------
  // 5. DOM Observers for Dynamic Views (Reader, Library, Mode Switcher, QT)
  // -------------------------------------------------------------------------
  function wireDynamicObservers() {
    if (typeof MutationObserver === 'undefined') return;

    // Re-sync segmented indicators & pill title when mode-switcher, library, reader, or sticky pile updates
    var watchIds = [
      'mode-switcher',
      'testament-switcher',
      'topbar-qt-switcher',
      'reader-title',
      'sticky-passage-title',
      'reader-sticky-pile',
      'view-reader',
      'daily-qt-slot',
      'progress-modal-body',
      'notes-drawer-backdrop',
      'bible-drawer-backdrop'
    ];

    watchIds.forEach(function (id) {
      var node = document.getElementById(id);
      if (!node) return;
      var obs = new MutationObserver(function () {
        scheduleSegmentedSync();
        syncPillTitle();
      });
      obs.observe(node, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'aria-selected']
      });
      state.observers.push(obs);
    });

    // Watch html lang/theme/scale changes
    var htmlObs = new MutationObserver(function () {
      syncPillTitle();
      scheduleSegmentedSync();
    });
    htmlObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang', 'data-lang', 'data-theme', 'data-app-scale']
    });
    state.observers.push(htmlObs);
  }

  // -------------------------------------------------------------------------
  // 6. Lifecycle & Public API
  // -------------------------------------------------------------------------
  function init() {
    if (state.initialized) return;
    state.initialized = true;

    document.documentElement.classList.add('bsfa-motion-ready');
    state.topbarEl = document.getElementById('topbar') || document.querySelector('header.topbar');
    state.lastScrollY = window.scrollY || 0;
    state.anchorScrollY = state.lastScrollY;

    ensureProgressBar();
    var pill = ensureScrollPill();

    on(pill, 'click', function () {
      expandTopbar(true);
    });

    on(window, 'scroll', scheduleScrollUpdate, { passive: true });
    on(window, 'resize', function () {
      scheduleScrollUpdate();
      scheduleSegmentedSync();
    }, { passive: true });

    // Delegate clicks on segmented buttons for zero-latency indicator glide
    on(document, 'click', function (e) {
      if (e.target && e.target.closest && e.target.closest(SEG_CONTAINERS)) {
        // Wait 1 microtask/frame so existing handlers toggle .active first
        window.requestAnimationFrame(scheduleSegmentedSync);
      }
    }, { passive: true });

    wireModalAndDrawerExitMotion();
    wireDynamicObservers();

    // Initial paint sync
    syncPillTitle();
    scheduleScrollUpdate();
    scheduleSegmentedSync();

    // Re-measure after web fonts finish loading so pill widths are exact
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleSegmentedSync).catch(function () {});
    }
  }

  function destroy() {
    if (state.rafScrollId) window.cancelAnimationFrame(state.rafScrollId);
    if (state.rafSegId) window.cancelAnimationFrame(state.rafSegId);
    for (var i = 0; i < state.boundListeners.length; i++) {
      var l = state.boundListeners[i];
      l.target.removeEventListener(l.type, l.handler, l.options);
    }
    state.boundListeners = [];
    for (var j = 0; j < state.observers.length; j++) {
      state.observers[j].disconnect();
    }
    state.observers = [];
    setTopbarHidden(false);
    document.documentElement.classList.remove('bsfa-motion-ready');
    state.initialized = false;
  }

  global.BSFAMotion = {
    version: '0.0.2',
    _initialized: true,
    init: init,
    refresh: function () {
      syncPillTitle();
      scheduleScrollUpdate();
      scheduleSegmentedSync();
    },
    expandTopbar: expandTopbar,
    syncSegmentedControls: scheduleSegmentedSync,
    destroy: destroy
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
