(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};

  JG.Dom = {
    qs: function (selector, root) {
      return (root || document).querySelector(selector);
    },

    qsa: function (selector, root) {
      var list = (root || document).querySelectorAll(selector);
      var out = [];
      var i;
      for (i = 0; i < list.length; i++) {
        out.push(list[i]);
      }
      return out;
    },

    escapeHtml: function (value) {
      var str = (value === null || value === undefined) ? '' : String(value);
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    setText: function (el, text) {
      if (!el) {
        return;
      }
      if ('textContent' in el) {
        el.textContent = text;
      } else {
        el.innerText = text;
      }
    },

    on: function (el, eventName, handler) {
      if (!el || typeof handler !== 'function') {
        return;
      }
      if (el.addEventListener) {
        el.addEventListener(eventName, handler, false);
      } else if (el.attachEvent) {
        el.attachEvent('on' + eventName, handler);
      }
    },

    toggleClass: function (el, className, force) {
      if (!el || !className) {
        return;
      }
      if (el.classList) {
        if (force === undefined) {
          el.classList.toggle(className);
        } else if (force) {
          el.classList.add(className);
        } else {
          el.classList.remove(className);
        }
        return;
      }
      var has = (' ' + el.className + ' ').indexOf(' ' + className + ' ') !== -1;
      var shouldAdd = (force === undefined) ? !has : Boolean(force);
      if (shouldAdd && !has) {
        el.className = (el.className ? el.className + ' ' : '') + className;
      } else if (!shouldAdd && has) {
        el.className = (' ' + el.className + ' ').replace(' ' + className + ' ', ' ').replace(/^\s+|\s+$/g, '');
      }
    }
  };
})(window);
