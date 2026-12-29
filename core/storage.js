(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var prefix = (JG.Config && JG.Config.STORAGE_PREFIX) ? JG.Config.STORAGE_PREFIX : 'janogym_';
  var memoryStore = {};
  var canUseLocalStorage = false;

  try {
    if (window.localStorage) {
      window.localStorage.setItem(prefix + '__test', '1');
      window.localStorage.removeItem(prefix + '__test');
      canUseLocalStorage = true;
    }
  } catch (e) {
    canUseLocalStorage = false;
  }

  JG.Storage = {
    get: function (key, fallback) {
      var raw = null;
      var fullKey = prefix + key;
      try {
        raw = canUseLocalStorage ? window.localStorage.getItem(fullKey) : (memoryStore[fullKey] || null);
        if (raw === null || raw === undefined) {
          return fallback === undefined ? null : fallback;
        }
        return JSON.parse(raw);
      } catch (e) {
        return fallback === undefined ? null : fallback;
      }
    },

    set: function (key, value) {
      var fullKey = prefix + key;
      var serialized = JSON.stringify(value);
      try {
        if (canUseLocalStorage) {
          window.localStorage.setItem(fullKey, serialized);
        } else {
          memoryStore[fullKey] = serialized;
        }
        return true;
      } catch (e) {
        memoryStore[fullKey] = serialized;
        return false;
      }
    },

    remove: function (key) {
      var fullKey = prefix + key;
      try {
        if (canUseLocalStorage) {
          window.localStorage.removeItem(fullKey);
        }
      } catch (e) {
        // ignore storage errors
      }
      delete memoryStore[fullKey];
    }
  };
})(window);
