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

  // v0.4.1: Capacitor 6 Native WebView Bridge (registerPlugin + graceful PWA fallback)
  const cap = root && root.Capacitor ? root.Capacitor : null;
  const isNative = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const platformName = (cap && typeof cap.getPlatform === 'function') ? cap.getPlatform() : 'web';
  const pluginCache = Object.create(null);

  function getCapPlugin(name) {
    if (!isNative || !cap) return null;
    if (pluginCache[name]) return pluginCache[name];
    try {
      if (cap.Plugins && cap.Plugins[name]) {
        pluginCache[name] = cap.Plugins[name];
        return pluginCache[name];
      }
      if (typeof cap.isPluginAvailable === 'function' && !cap.isPluginAvailable(name)) {
        return null;
      }
      if (typeof cap.registerPlugin === 'function') {
        pluginCache[name] = cap.registerPlugin(name);
        return pluginCache[name];
      }
    } catch (_) {}
    return null;
  }

  const platformBridge = {
    isNative,
    platform: platformName,
    getPlugin: getCapPlugin,
    async openExternalUrl(url) {
      if (!url) return false;
      try {
        const Browser = getCapPlugin('Browser');
        if (Browser && typeof Browser.open === 'function') {
          await Browser.open({ url: String(url) });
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
        const Share = getCapPlugin('Share');
        if (Share && typeof Share.share === 'function') {
          await Share.share(payload);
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
        const Haptics = getCapPlugin('Haptics');
        if (Haptics && typeof Haptics.impact === 'function') {
          Haptics.impact({ style: 'LIGHT' });
          return;
        }
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(10);
        }
      } catch (_) {}
    },
    async syncStatusBar(theme) {
      const sb = getCapPlugin('StatusBar');
      if (!sb) return false;
      try {
        const isDark = theme === 'dark';
        const bgMap = { dark: '#0A0D14', sepia: '#F3ECD9', light: '#EEF1F7' };
        if (typeof sb.setStyle === 'function') {
          await sb.setStyle({ style: isDark ? 'DARK' : 'LIGHT' });
        }
        if (platformName === 'android') {
          if (typeof sb.setOverlaysWebView === 'function') {
            await sb.setOverlaysWebView({ overlay: false }).catch(() => {});
          }
          if (typeof sb.setBackgroundColor === 'function') {
            await sb.setBackgroundColor({ color: bgMap[theme] || '#EEF1F7' });
          }
        }
        return true;
      } catch (_) {
        return false;
      }
    },
    async hideSplash() {
      const SplashScreen = getCapPlugin('SplashScreen');
      if (!SplashScreen) return false;
      try {
        if (typeof SplashScreen.hide === 'function') {
          await SplashScreen.hide();
          return true;
        }
      } catch (_) {}
      return false;
    },
    bindNativeBackButton() {
      if (!isNative || platformName !== 'android') return false;
      const App = getCapPlugin('App');
      if (!App || typeof App.addListener !== 'function') return false;
      try {
        App.addListener('backButton', ({ canGoBack }) => {
          const openModal = document.querySelector(
            '.modal-backdrop.open, .bsfa-modal.open, #ios-install-modal.open, #bsfa-bible-drawer.open'
          );
          if (openModal) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            return;
          }
          const activeTab = document.body?.dataset?.v1Tab;
          if (activeTab && activeTab !== 'today' && typeof root.bsfaNavigateTab === 'function') {
            root.bsfaNavigateTab('today');
            return;
          }
          if (window.history && window.history.length > 1 && canGoBack) {
            window.history.back();
          } else if (typeof App.minimizeApp === 'function') {
            App.minimizeApp();
          }
        });
        return true;
      } catch (_) {}
      return false;
    }
  };

  if (isNative && typeof document !== 'undefined') {
    try {
      document.documentElement.classList.add('bsfa-native', `bsfa-native-${platformName}`);
    } catch (_) {}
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
