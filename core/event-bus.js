(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var listeners = {};

  JG.EventBus = {
    on: function (eventName, handler) {
      if (!eventName || typeof handler !== 'function') {
        return;
      }
      if (!listeners[eventName]) {
        listeners[eventName] = [];
      }
      listeners[eventName].push(handler);
    },

    off: function (eventName, handler) {
      var list = listeners[eventName];
      var i;
      if (!list) {
        return;
      }
      if (!handler) {
        delete listeners[eventName];
        return;
      }
      for (i = list.length - 1; i >= 0; i--) {
        if (list[i] === handler) {
          list.splice(i, 1);
        }
      }
    },

    emit: function (eventName, payload) {
      var list = listeners[eventName];
      var i;
      if (!list) {
        return;
      }
      for (i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }
  };
})(window);
