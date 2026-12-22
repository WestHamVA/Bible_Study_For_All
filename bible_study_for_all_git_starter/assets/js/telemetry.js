// =========================================================================
// Post-v1.7.1: Zero-PII Anonymous Client Telemetry Ping
// Endpoint: POST https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/telemetry/ping
// Payload:  { device_id, device_type, lang, route } — ZERO PII, throttled
// =========================================================================
(function initBsfaTelemetryModule() {
  'use strict';

  const DEVICE_ID_KEY = 'bsfa_device_id';
  const DEFAULT_PING_ENDPOINT = 'https://bsfa-vault-api.dntrlwlak2929.workers.dev/v1/telemetry/ping';
  const GLOBAL_THROTTLE_MS = 30 * 1000;
  const SAME_ROUTE_THROTTLE_MS = 5 * 60 * 1000;

  function generateUuidV4() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (_) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : ((r & 0x3) | 0x8);
      return v.toString(16);
    });
  }

  function isLocalHost(hostname) {
    return /^(127\.0\.0\.1|localhost|\[::1\]|)$/i.test(String(hostname || '').trim());
  }

  function detectDeviceType(uaStr, widthPx, maxTouchPoints) {
    const ua = String(uaStr || '');
    const w = Number(widthPx) || 0;
    const touch = Number(maxTouchPoints) || 0;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
    if (/Macintosh/i.test(ua) && touch > 1) return 'tablet';
    if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'tablet';
    if (/Mobi|iPhone|iPod|Android.*Mobile/i.test(ua)) return 'mobile';
    if (w > 0 && w < 640) return 'mobile';
    if (w >= 640 && w <= 1024 && touch > 0) return 'tablet';
    return 'desktop';
  }

  function normalizeRoute(pathname, search) {
    try {
      const params = new URLSearchParams(String(search || ''));
      const id = params.get('id');
      if (id && /^[a-z0-9_-]{2,80}$/i.test(id)) {
        return `/reader/${id}`;
      }
      const qt = params.get('qt');
      if (qt && /^[a-z0-9_-]{2,40}$/i.test(qt)) {
        return `/qt/${qt}`;
      }
    } catch (_) {}
    const cleanPath = String(pathname || '/').replace(/^\/Bible_Study_For_All/i, '') || '/';
    return cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  }

  function shouldThrottle(tracker, route, nowMs) {
    const t = tracker || { lastSentAt: 0, lastRoute: '', lastRouteAt: 0 };
    const now = Number(nowMs) || Date.now();
    if (t.lastSentAt > 0 && (now - t.lastSentAt) < GLOBAL_THROTTLE_MS) return true;
    if (t.lastRoute === route && t.lastRouteAt > 0 && (now - t.lastRouteAt) < SAME_ROUTE_THROTTLE_MS) return true;
    return false;
  }

  const api = {
    generateUuidV4,
    isLocalHost,
    detectDeviceType,
    normalizeRoute,
    shouldThrottle,
    GLOBAL_THROTTLE_MS,
    SAME_ROUTE_THROTTLE_MS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const tracker = { lastSentAt: 0, lastRoute: '', lastRouteAt: 0 };

  function getOrCreateDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (id && /^[0-9a-f-]{36}$/i.test(id)) return id;
      id = generateUuidV4();
      localStorage.setItem(DEVICE_ID_KEY, id);
      return id;
    } catch (_) {
      return generateUuidV4();
    }
  }

  function sendTelemetryPing(explicitRoute) {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
      if (typeof location !== 'undefined' && isLocalHost(location.hostname)) return false;
      if (typeof fetch !== 'function') return false;

      const route = explicitRoute
        ? String(explicitRoute).slice(0, 100)
        : normalizeRoute(location.pathname, location.search);
      const now = Date.now();
      if (shouldThrottle(tracker, route, now)) return false;

      const lang = (typeof state !== 'undefined' && state && state.lang === 'em') ? 'em' : 'km';
      const deviceType = detectDeviceType(
        navigator.userAgent,
        window.innerWidth,
        navigator.maxTouchPoints
      );

      tracker.lastSentAt = now;
      tracker.lastRoute = route;
      tracker.lastRouteAt = now;

      const endpoint = (typeof window.BSFA_TELEMETRY_ENDPOINT === 'string' && window.BSFA_TELEMETRY_ENDPOINT)
        ? window.BSFA_TELEMETRY_ENDPOINT
        : DEFAULT_PING_ENDPOINT;

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: getOrCreateDeviceId(),
          device_type: deviceType,
          lang,
          route
        }),
        keepalive: true
      }).catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  window.BSFATelemetry = Object.assign({}, api, { ping: sendTelemetryPing });

  // Send initial pageview ping gently after boot settles
  if (document.readyState === 'complete') {
    setTimeout(() => sendTelemetryPing(), 1200);
  } else {
    window.addEventListener('load', () => setTimeout(() => sendTelemetryPing(), 1200), { once: true });
  }
  window.addEventListener('popstate', () => setTimeout(() => sendTelemetryPing(), 300));

  // v0.1.3+ Zero-PII Foreground On-Screen Time Tracker (flushes on tab hide / pagehide)
  let visibleSince = (typeof document !== 'undefined' && document.visibilityState === 'visible') ? Date.now() : 0;
  let accumulatedMs = 0;

  function flushOnscreenTime() {
    try {
      if (visibleSince > 0) {
        accumulatedMs += Math.max(0, Date.now() - visibleSince);
        visibleSince = 0;
      }
      const activeSec = Math.min(3600, Math.round(accumulatedMs / 1000));
      if (activeSec < 5) return;
      accumulatedMs = 0;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (typeof location !== 'undefined' && isLocalHost(location.hostname)) return;

      const payload = JSON.stringify({
        device_id: getOrCreateDeviceId(),
        device_type: detectDeviceType(navigator.userAgent, window.innerWidth, navigator.maxTouchPoints),
        lang: (typeof state !== 'undefined' && state && state.lang === 'em') ? 'em' : 'km',
        route: normalizeRoute(location.pathname, location.search),
        event: 'engagement',
        active_sec: activeSec
      });

      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(DEFAULT_PING_ENDPOINT, blob);
      } else if (typeof fetch === 'function') {
        fetch(DEFAULT_PING_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
          mode: 'cors'
        }).catch(() => {});
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      visibleSince = Date.now();
    } else {
      flushOnscreenTime();
    }
  });
  window.addEventListener('pagehide', flushOnscreenTime);
})();
