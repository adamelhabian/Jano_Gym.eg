(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var SESSION_KEY = 'session_user';
  var currentUser = null;

  JG.Auth = {
    init: function () {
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
      if (JG.Storage) {
        JG.Storage.set(SESSION_KEY, currentUser);
      }
      if (JG.Section && currentUser.sectionId) {
        JG.Section.setSection(currentUser.sectionId);
      }
      if (JG.EventBus) {
        JG.EventBus.emit('auth:login', currentUser);
      }
      return true;
    },

    logout: function () {
      currentUser = null;
      if (JG.Storage) {
        JG.Storage.remove(SESSION_KEY);
      }
      if (JG.EventBus) {
        JG.EventBus.emit('auth:logout', null);
      }
    }
  };
})(window);
