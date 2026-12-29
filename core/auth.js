(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var SESSION_KEY = 'session_user';
  var currentUser = null;

  JG.Auth = {
    isPhpMode: function () {
      return Boolean(JG.Config && JG.Config.API && JG.Config.API.MODE === 'php');
    },

    init: function () {
      if (JG.Auth.isPhpMode()) {
        currentUser = null;
        return null;
      }
      if (JG.Storage) {
        currentUser = JG.Storage.get(SESSION_KEY, null);
      }
      return currentUser;
    },

    isAuthenticated: function () {
      return Boolean(currentUser && currentUser.id);
    },

    getUser: function () {
      return currentUser;
    },

    // Backend-agnostic session setter (used by mock mode or PHP login response)
    setSession: function (user) {
      if (!user || !user.id) {
        return false;
      }
      currentUser = {
        id: user.id,
        username: user.username || '',
        displayName: user.displayName || user.username || '',
        role: user.role || 'owner',
        sectionId: user.sectionId || (JG.Section ? JG.Section.getCurrentId() : 'men'),
        permissionOverrides: user.permissionOverrides || { allow: [], deny: [] }
      };
      if (!JG.Auth.isPhpMode() && JG.Storage) {
        JG.Storage.set(SESSION_KEY, currentUser);
      }
      if (JG.Section && currentUser.sectionId) {
        if (JG.Auth.isPhpMode() && JG.Config && JG.Config.SECTIONS && JG.Config.SECTIONS[currentUser.sectionId]) {
          JG.Config.SECTIONS[currentUser.sectionId].active = true;
        }
        JG.Section.setSection(currentUser.sectionId);
      }
      if (JG.EventBus) {
        JG.EventBus.emit('auth:login', currentUser);
      }
      return true;
    },

    logout: function () {
      currentUser = null;
      if (JG.Http && typeof JG.Http.clearCsrfToken === 'function') {
        JG.Http.clearCsrfToken();
      }
      if (JG.Storage) {
        JG.Storage.remove(SESSION_KEY);
      }
      if (JG.EventBus) {
        JG.EventBus.emit('auth:logout', null);
      }
    }
  };
})(window);
