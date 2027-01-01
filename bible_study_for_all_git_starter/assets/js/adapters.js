/* Bible Study For Me v0.2.0 — Pluggable Adapter Registry (window.BSFAAdapters)
 * Commercial-ready translation & audio provider registry for v1.0.0 runway.
 */
(function (root) {
  'use strict';

  const translations = new Map();
  const audioProviders = new Map();

  function registerTranslation(id, provider) {
    if (!id || typeof id !== 'string') return false;
    const key = id.trim();
    if (!key || !provider || typeof provider !== 'object') return false;
    translations.set(key, Object.assign({ id: key }, provider));
    return true;
  }

  function getTranslation(id) {
    if (!id || typeof id !== 'string') return null;
    return translations.get(id.trim()) || null;
  }

  function listTranslations(lang) {
    const all = Array.from(translations.values());
    if (!lang || typeof lang !== 'string') return all;
    const target = lang.trim().toLowerCase();
    return all.filter((p) => String(p.lang || '').toLowerCase() === target);
  }

  function registerAudio(id, provider) {
    if (!id || typeof id !== 'string') return false;
    const key = id.trim();
    if (!key || !provider || typeof provider !== 'object') return false;
    audioProviders.set(key, Object.assign({ id: key }, provider));
    return true;
  }

  function getAudio(id) {
    if (!id || typeof id !== 'string') return null;
    return audioProviders.get(id.trim()) || null;
  }

  function listAudio() {
    return Array.from(audioProviders.values());
  }

  // Pre-register active v0.2.0 translation adapters
  registerTranslation('NKRV', {
    id: 'NKRV',
    label: '개역개정 (NKRV)',
    lang: 'km',
    attribution: '성경전서 개역개정 · (재)대한성서공회',
    source: 'deploy-bundle',
    copyrighted: true
  });

  registerTranslation('ESV', {
    id: 'ESV',
    label: 'ESV',
    lang: 'em',
    attribution: 'ESV · Crossway',
    source: 'api-worker',
    copyrighted: true
  });

  registerTranslation('KJV', {
    id: 'KJV',
    label: 'KJV',
    lang: 'em',
    attribution: 'KJV · Public Domain',
    source: 'deploy-bundle',
    copyrighted: false
  });

  // Pre-register active v0.2.0 audio adapters
  registerAudio('neural-tts', {
    id: 'neural-tts',
    label: 'Neural TTS',
    source: 'cloudflare-worker',
    endpoint: '/api/tts',
    isAvailable: function () {
      return typeof fetch === 'function';
    }
  });

  registerAudio('webspeech', {
    id: 'webspeech',
    label: 'Web Speech API',
    source: 'browser',
    isAvailable: function () {
      return Boolean(root && root.speechSynthesis);
    }
  });

  // v0.3.19: Capacitor Native WebView Bridge (graceful PWA fallback when running in browser)
  const cap = root && root.Capacitor ? root.Capacitor : null;
  const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const platformName = (cap && typeof cap.getPlatform === 'function') ? cap.getPlatform() : 'web';

  const platformBridge = {
    isNative,
    platform: platformName,
    async openExternalUrl(url) {
      if (!url) return false;
      try {
        if (isNative && cap.Plugins && cap.Plugins.Browser && typeof cap.Plugins.Browser.open === 'function') {
          await cap.Plugins.Browser.open({ url: String(url) });
          return true;
        }
      } catch (_) {}
      try {
        window.open(String(url), '_blank', 'noopener,noreferrer');
        return true;
      } catch (_) { return false; }
    },
    async shareNative(payload) {
      try {
        if (isNative && cap.Plugins && cap.Plugins.Share && typeof cap.Plugins.Share.share === 'function') {
          await cap.Plugins.Share.share(payload);
          return true;
        }
      } catch (_) {}
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share(payload);
          return true;
        }
      } catch (_) {}
      return false;
    },
    hapticLight() {
      try {
        if (isNative && cap.Plugins && cap.Plugins.Haptics && typeof cap.Plugins.Haptics.impact === 'function') {
          cap.Plugins.Haptics.impact({ style: 'LIGHT' });
          return;
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(10);
        }
      } catch (_) {}
    },
    async syncStatusBar(theme) {
      if (!isNative || !cap.Plugins || !cap.Plugins.StatusBar) return false;
      try {
        const sb = cap.Plugins.StatusBar;
        const isDark = theme === 'dark';
        const bgMap = { dark: '#0A0D14', sepia: '#F3ECD9', light: '#EEF1F7' };
        if (typeof sb.setStyle === 'function') {
          await sb.setStyle({ style: isDark ? 'DARK' : 'LIGHT' });
        }
        if (platformName === 'android' && typeof sb.setBackgroundColor === 'function') {
          await sb.setBackgroundColor({ color: bgMap[theme] || '#EEF1F7' });
        }
        return true;
      } catch (_) {
        return false;
      }
    },
    async hideSplash() {
      if (!isNative || !cap.Plugins || !cap.Plugins.SplashScreen) return false;
      try {
        if (typeof cap.Plugins.SplashScreen.hide === 'function') {
          await cap.Plugins.SplashScreen.hide();
          return true;
        }
      } catch (_) {}
      return false;
    },
    bindNativeBackButton() {
      if (!isNative || platformName !== 'android' || !cap.Plugins || !cap.Plugins.App) return false;
      try {
        if (typeof cap.Plugins.App.addListener === 'function') {
          cap.Plugins.App.addListener('backButton', ({ canGoBack }) => {
            if (window.history && window.history.length > 1 && canGoBack) {
              window.history.back();
            } else if (typeof cap.Plugins.App.minimizeApp === 'function') {
              cap.Plugins.App.minimizeApp();
            }
          });
          return true;
        }
      } catch (_) {}
      return false;
    }
  };

  if (isNative && typeof document !== 'undefined') {
    const bootNative = () => {
      const th = document.documentElement?.dataset?.theme || 'light';
      platformBridge.syncStatusBar(th);
      platformBridge.bindNativeBackButton();
      setTimeout(() => platformBridge.hideSplash(), 180);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootNative, { once: true });
    else bootNative();
  }

  root.bsfaPlatform = platformBridge;
  root.BSFAAdapters = {
    registerTranslation,
    getTranslation,
    listTranslations,
    registerAudio,
    getAudio,
    listAudio,
    platform: platformBridge
  };
})(typeof window !== 'undefined' ? window : globalThis);
