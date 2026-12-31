/**
 * Bible Study For Me — v0.0.3 Graphical Motion & UI Design System
 * 60fps GPU-composited reading progress hairline, scroll-reactive floating-dock
 * frosted-glass topbar, sliding segmented pill indicators, and spring modal/drawer
 * exit orchestration.
 *
 * Exposes only: window.BSFAMotion
 */
(function initBSFAMotion(global) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (global.BSFAMotion && global.BSFAMotion._initialized) return;

  var SCROLLED_GLASS_PX = 24;
  var FLOATING_DOCK_PX = 110;
  var SCROLL_DEPTH_RANGE_PX = 220;
  var EXIT_ANIM_MS = 195;

  var SEG_CONTAINERS = [
    '.seg-control',
    '.topbar-qt-pill-group',
    '.qt-plan-tabs',
    '.prog-tabs',
    '.notes-tabs',
    '.modal-head-lang',
    '.bsfa-v1-seg'
  ].join(', ');

  var SEG_PILL_CONTAINERS = [
    '.topbar-qt-pill-group',
    '.qt-plan-tabs',
    '.modal-head-lang',
    '.modal-lang-bar .seg-control',
    '.bsfa-v1-seg'
  ];

  var MODAL_BACKDROPS = [
    '.v31-modal-backdrop',
    '.qt-float-backdrop',
    '.bible-drawer-backdrop',
    '.left-drawer-backdrop',
    '.bsfa-sheet-backdrop',
    '.bsfa-worship-backdrop',
    '.bsfa-guide-backdrop'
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
    progressEl: null,
    topbarEl: null,
    lastScrollY: 0,
    lastProgressStr: '',
    lastDepthStr: '',
    lastScrolled: false,
    lastFloatingDock: false,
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
  // 1. Dynamic Injection: #bsfa-scroll-progress (3px animated reading hairline)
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

  function expandTopbar(scrollToTop) {
    if (scrollToTop) {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }
  }

  // -------------------------------------------------------------------------
  // 2. rAF-Throttled Passive Scroll Loop (Zero Layout Thrash)
  //    Drives .is-scrolled (>24px), .is-floating-dock (>110px),
  //    --bsfa-scroll-progress (0..1), and --bsfa-scroll-depth (0..1)
  // -------------------------------------------------------------------------
  function processScrollFrame() {
    state.rafScrollId = 0;

    // Batch DOM reads first
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var docEl = document.documentElement;
    var maxScroll = Math.max(0, (docEl.scrollHeight || 0) - (window.innerHeight || 0));
    var progress = maxScroll > 4 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
    var depth = Math.max(0, Math.min(1, scrollY / SCROLL_DEPTH_RANGE_PX));
    var isScrolled = scrollY > SCROLLED_GLASS_PX;
    var isFloatingDock = scrollY > FLOATING_DOCK_PX;
    var deltaY = scrollY - state.lastScrollY;
    var scrollDir = deltaY > 1 ? 1 : (deltaY < -1 ? -1 : 0);
    state.lastScrollY = scrollY;

    var progressStr = progress.toFixed(4);
    var depthStr = depth.toFixed(4);

    // Batch DOM writes
    if (progressStr !== state.lastProgressStr) {
      state.lastProgressStr = progressStr;
      docEl.style.setProperty('--bsfa-scroll-progress', progressStr);
      if (state.progressEl) {
        state.progressEl.style.transform = 'scaleX(' + progressStr + ')';
        state.progressEl.classList.toggle('is-active', progress > 0.002);
      }
    }

    if (depthStr !== state.lastDepthStr) {
      state.lastDepthStr = depthStr;
      docEl.style.setProperty('--bsfa-scroll-depth', depthStr);
    }

    if (scrollDir !== 0) {
      docEl.style.setProperty('--bsfa-scroll-dir', String(scrollDir));
    }

    if (state.topbarEl) {
      if (isScrolled !== state.lastScrolled) {
        state.lastScrolled = isScrolled;
        state.topbarEl.classList.toggle('is-scrolled', isScrolled);
      }
      if (isFloatingDock !== state.lastFloatingDock) {
        state.lastFloatingDock = isFloatingDock;
        state.topbarEl.classList.toggle('is-floating-dock', isFloatingDock);
      }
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
    if (container && container.classList.contains('ig-tabs')) return 'slate';
    if (container && (container.classList.contains('prog-tabs') || (container.closest && container.closest('.modal-lang-bar')))) return 'prog';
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
            if (el.dataset && el.dataset.skipExitAnim === '1') {
              delete el.dataset.skipExitAnim;
              el.classList.remove('bsfa-exiting');
              return;
            }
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
      'bible-drawer-backdrop',
      'aa-popover',
      'ios-install-modal',
      'progress-modal'
    ];

    watchIds.forEach(function (id) {
      var node = document.getElementById(id);
      if (!node) return;
      var obs = new MutationObserver(function () {
        scheduleSegmentedSync();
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

    var docEl = document.documentElement;
    docEl.classList.add('bsfa-motion-ready');
    docEl.style.setProperty('--bsfa-scroll-progress', '0');
    docEl.style.setProperty('--bsfa-scroll-depth', '0');
    docEl.style.setProperty('--bsfa-scroll-dir', '0');
    docEl.style.setProperty('--bsfa-kb-offset', '0px');

    state.topbarEl = document.getElementById('topbar') || document.querySelector('header.topbar');
    state.lastScrollY = window.scrollY || window.pageYOffset || 0;
    ensureProgressBar();

    on(window, 'scroll', scheduleScrollUpdate, { passive: true });
    on(window, 'resize', function () {
      scheduleScrollUpdate();
      scheduleSegmentedSync();
    }, { passive: true });

    // iOS Safari & Android visualViewport keyboard offset tracker
    if (window.visualViewport) {
      var updateKbOffset = function () {
        var vv = window.visualViewport;
        if (!vv) return;
        var topPx = Math.max(0, Math.round(vv.offsetTop || 0));
        var rawKb = Math.max(0, Math.round(window.innerHeight - (vv.height + topPx)));
        // Threshold ignores minor mobile browser toolbar chrome jitter
        var kbPx = rawKb > 80 ? rawKb : 0;
        docEl.style.setProperty('--bsfa-kb-offset', kbPx + 'px');
        docEl.style.setProperty('--bsfa-vv-top', topPx + 'px');
        docEl.classList.toggle('bsfa-kb-open', kbPx > 0);
        if (vv.height && vv.height > 120) {
          docEl.style.setProperty('--bsfa-vv-height', Math.round(vv.height) + 'px');
        }
      };
      window.__bsfaSyncVisualViewport = updateKbOffset;
      updateKbOffset();
      on(window.visualViewport, 'resize', updateKbOffset, { passive: true });
      on(window.visualViewport, 'scroll', updateKbOffset, { passive: true });
      on(document, 'focusin', function (e) {
        var tag = e && e.target && e.target.tagName;
        if (tag === 'TEXTAREA' || tag === 'INPUT') {
          updateKbOffset();
          setTimeout(updateKbOffset, 120);
          setTimeout(updateKbOffset, 320);
        }
      }, { passive: true });
      on(document, 'focusout', function () {
        setTimeout(updateKbOffset, 120);
        setTimeout(updateKbOffset, 320);
      }, { passive: true });
    }

    // Delegate clicks on segmented buttons for zero-latency indicator glide
    on(document, 'click', function (e) {
      if (e.target && e.target.closest && e.target.closest(SEG_CONTAINERS)) {
        // Wait 1 microtask/frame so existing handlers toggle .active first
        window.requestAnimationFrame(scheduleSegmentedSync);
      }
    }, { passive: true });

    wireModalAndDrawerExitMotion();
    wireDynamicObservers();

    // v0.2.6 Lightweight PWA Pull-to-Refresh at scrollY === 0 (disabled when any overlay/input is active)
    (function wirePullToRefresh() {
      var ind = document.getElementById('bsfa-ptr-indicator');
      var lbl = document.getElementById('bsfa-ptr-label');
      if (!ind) return;
      var THRESHOLD = 72;
      var startY = 0;
      var startX = 0;
      var active = false;
      var ready = false;
      var refreshing = false;

      function isBlockedByOverlay(target) {
        if (document.body.classList.contains('worship-mode-open')) return true;
        if (document.documentElement.classList.contains('bsfa-kb-open')) return true;
        var ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return true;
        if (target && target.closest && target.closest('.bible-drawer, .left-drawer, .v31-modal, .bsfa-wp-modal, .popover, .bsfa-toc-sheet')) return true;
        var openSelectors = [
          '#bible-drawer-backdrop:not(.hidden)',
          '#notes-drawer-backdrop:not(.hidden)',
          '#left-nav-drawer-backdrop:not(.hidden)',
          '#report-modal:not(.hidden)',
          '#progress-modal:not(.hidden)',
          '#bsfa-worship-modal:not(.hidden)',
          '#bsfa-global-search-modal:not(.hidden)',
          '#bsfa-qt-history-modal:not(.hidden)',
          '#bsfa-toc-sheet:not(.hidden)',
          '#bsfa-app-guide-modal:not(.hidden)',
          '.v31-modal-backdrop:not(.hidden)',
          '#aa-popover.open',
          '#more-popover.open'
        ];
        for (var i = 0; i < openSelectors.length; i++) {
          if (document.querySelector(openSelectors[i])) return true;
        }
        return false;
      }

      function resetPtr() {
        active = false;
        ready = false;
        ind.classList.remove('is-pulling', 'is-ready');
        if (!refreshing) {
          ind.style.transform = '';
          ind.style.opacity = '';
        }
      }

      on(document, 'touchstart', function (e) {
        if (refreshing || !e.touches || e.touches.length !== 1) return;
        var scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        if (scrollTop > 2) return;
        if (isBlockedByOverlay(e.target)) return;
        startY = e.touches[0].clientY;
        startX = e.touches[0].clientX;
        active = true;
        ready = false;
      }, { passive: true });

      on(document, 'touchmove', function (e) {
        if (!active || refreshing || !e.touches || e.touches.length !== 1) return;
        var scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
        if (scrollTop > 2) { resetPtr(); return; }
        var dy = e.touches[0].clientY - startY;
        var dx = e.touches[0].clientX - startX;
        if (dy <= 6 || Math.abs(dx) > Math.abs(dy) * 0.7) {
          if (dy < 0) resetPtr();
          return;
        }
        var damped = Math.min(92, Math.round(dy * 0.48));
        var isKo = (document.documentElement.getAttribute('data-lang') || 'km') === 'km';
        ready = damped >= THRESHOLD;
        ind.classList.add('is-pulling');
        ind.classList.toggle('is-ready', ready);
        ind.style.opacity = String(Math.min(1, damped / 44));
        ind.style.transform = 'translate(-50%, ' + (damped - 44) + 'px)';
        if (lbl) {
          lbl.textContent = ready
            ? (isKo ? '놓아서 새로고침' : 'Release to refresh')
            : (isKo ? '당겨서 새로고침' : 'Pull to refresh');
        }
      }, { passive: true });

      on(document, 'touchend', function () {
        if (!active || refreshing) return;
        if (ready) {
          refreshing = true;
          var isKo = (document.documentElement.getAttribute('data-lang') || 'km') === 'km';
          ind.classList.add('is-refreshing');
          ind.style.opacity = '1';
          ind.style.transform = 'translate(-50%, 16px)';
          if (lbl) lbl.textContent = isKo ? '새로고침 중…' : 'Refreshing…';
          if (typeof window.bsfaAppRefresh === 'function') {
            window.bsfaAppRefresh();
          } else {
            window.location.reload();
          }
        } else {
          resetPtr();
        }
      }, { passive: true });

      on(document, 'touchcancel', resetPtr, { passive: true });
    })();

    // v0.2.9: Native iOS-style Left-Edge Swipe-Right-to-Go-Back (critical for iPhone standalone PWAs without a Back button)
    (function initEdgeSwipeBack() {
      var pill = document.getElementById('bsfa-edge-back-pill');
      if (!pill) {
        pill = document.createElement('div');
        pill.id = 'bsfa-edge-back-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        document.body.appendChild(pill);
      }

      var tracking = false;
      var active = false;
      var readyFired = false;
      var startX = 0;
      var startY = 0;
      var startTime = 0;
      var lastDx = 0;
      var rafId = 0;

      function canGoBack() {
        if (document.documentElement.classList.contains('bsfa-kb-open')) return false;
        var notesBd = document.getElementById('notes-drawer-backdrop');
        if (notesBd && notesBd.classList.contains('notes-editing-mode')) return false;
        var overlayOpen = document.querySelector(
          '#bible-drawer-backdrop:not(.hidden), #notes-drawer-backdrop:not(.hidden), ' +
          '#bsfa-qt-history-modal:not(.hidden), #bsfa-toc-sheet:not(.hidden), #bsfa-app-guide-modal:not(.hidden), ' +
          '#bsfa-worship-modal:not(.hidden), #bsfa-global-search-modal:not(.hidden), #left-nav-drawer-backdrop:not(.hidden), ' +
          '.v31-modal-backdrop:not(.hidden)'
        );
        if (overlayOpen) return true;
        var reader = document.getElementById('view-reader');
        if (reader && !reader.classList.contains('hidden')) return true;
        var curTab = document.body.getAttribute('data-v1-tab') || 'today';
        return curTab !== 'today';
      }

      function executeBack() {
        if (typeof window.bsfaHaptic === 'function') window.bsfaHaptic('light');
        if (typeof window.bsfaCloseTopActiveOverlay === 'function' && window.bsfaCloseTopActiveOverlay(false)) {
          return true;
        }
        var reader = document.getElementById('view-reader');
        if (reader && !reader.classList.contains('hidden')) {
          var backBtn = document.getElementById('bsfa-rt-back-btn') || document.getElementById('btn-back-library');
          if (backBtn) { backBtn.click(); return true; }
          if (typeof window.bsfaExitReaderToHome === 'function') { window.bsfaExitReaderToHome(); return true; }
        }
        var curTab = document.body.getAttribute('data-v1-tab') || 'today';
        if (curTab !== 'today') {
          var todayBtn = document.querySelector('#bsfa-v1-nav [data-v1-nav="today"]');
          if (todayBtn) { todayBtn.click(); return true; }
        }
        return false;
      }

      function paintPill() {
        rafId = 0;
        var progress = Math.min(1, Math.max(0, lastDx / 72));
        var tx = Math.min(72, Math.round(lastDx * 0.78));
        var scale = (0.82 + 0.18 * progress).toFixed(3);
        pill.style.opacity = String(Math.min(1, progress * 1.15).toFixed(3));
        pill.style.transform = 'translate3d(' + tx + 'px, 0, 0) scale(' + scale + ')';
        var isReady = lastDx >= 72;
        pill.classList.toggle('is-ready', isReady);
        if (isReady && !readyFired) {
          readyFired = true;
          if (typeof window.bsfaHaptic === 'function') window.bsfaHaptic('light');
        }
      }

      function resetPill() {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        pill.classList.remove('is-tracking', 'is-ready');
        pill.style.opacity = '0';
        pill.style.transform = 'translate3d(0, 0, 0) scale(0.8)';
      }

      on(document, 'touchstart', function (e) {
        if (window.innerWidth > 640) return;
        if (!e.touches || e.touches.length !== 1) return;
        var x = e.touches[0].clientX;
        if (x > 28) return; // Strictly left-edge 28px zone
        var t = e.target;
        if (t && t.closest && t.closest('input, textarea, select')) return;
        if (!canGoBack()) return;
        tracking = true;
        active = false;
        readyFired = false;
        startX = x;
        startY = e.touches[0].clientY;
        startTime = Date.now();
        lastDx = 0;
      }, { passive: true });

      on(document, 'touchmove', function (e) {
        if (!tracking || !e.touches || e.touches.length !== 1) return;
        var dx = e.touches[0].clientX - startX;
        var dy = e.touches[0].clientY - startY;
        if (!active) {
          if (dx < 0) { tracking = false; return; }
          if (Math.abs(dy) > Math.abs(dx) * 0.75 && Math.abs(dy) > 8) { tracking = false; return; }
          if (dx < 10) return;
          active = true;
          pill.classList.add('is-tracking');
        }
        if (active) {
          if (e.cancelable) e.preventDefault();
          lastDx = Math.max(0, dx);
          if (!rafId) rafId = requestAnimationFrame(paintPill);
        }
      }, { passive: false });

      function endEdgeSwipe() {
        if (!tracking) return;
        var wasActive = active;
        var dx = lastDx;
        var dt = Math.max(1, Date.now() - startTime);
        tracking = false;
        active = false;
        lastDx = 0;
        if (!wasActive) return;
        var shouldBack = dx >= 72 || ((dx / dt) >= 0.45 && dx >= 40);
        resetPill();
        if (shouldBack) executeBack();
      }

      on(document, 'touchend', endEdgeSwipe, { passive: true });
      on(document, 'touchcancel', endEdgeSwipe, { passive: true });
    })();

    // Initial paint sync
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
    if (state.topbarEl) {
      state.topbarEl.classList.remove('is-scrolled', 'is-floating-dock');
    }
    document.documentElement.classList.remove('bsfa-motion-ready');
    state.initialized = false;
  }

  // v0.3.17: Keyboard Focus-Trap & Escape accessibility helper for open drawers/modals
  function bindGlobalA11yKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        var openModal = document.querySelector('#bsfa-global-search-modal:not(.hidden), #bible-drawer-backdrop:not(.hidden), #notes-drawer-backdrop:not(.hidden)');
        if (!openModal) return;
        var focusables = Array.prototype.slice.call(
          openModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) { return el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }
  bindGlobalA11yKeys();

  global.BSFAMotion = {
    version: '0.3.20',
    _initialized: true,
    init: init,
    refresh: function () {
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
