(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var regionEl = null;

  function ensureRegion() {
    if (regionEl && regionEl.parentNode) {
      return regionEl;
    }
    regionEl = document.createElement('div');
    regionEl.className = 'toast-region';
    regionEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(regionEl);
    return regionEl;
  }

  function removeEl(el) {
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  JG.Toast = {
    show: function (message, type, durationMs) {
      var container = ensureRegion();
      var el = document.createElement('div');
      var kind = type || 'info';
      var delay = (durationMs === undefined) ? 3500 : durationMs;

      el.className = 'alert alert-' + kind;
      el.innerHTML =
        '<span>' + (JG.Dom ? JG.Dom.escapeHtml(message) : message) + '</span>' +
        '<button type="button" class="btn-ghost" aria-label="إغلاق">' +
          (JG.Icons ? JG.Icons.svg('close') : '×') +
        '</button>';

      var closeBtn = el.querySelector('button');
      if (closeBtn && JG.Dom) {
        JG.Dom.on(closeBtn, 'click', function () {
          removeEl(el);
        });
      }

      container.appendChild(el);

      if (delay > 0) {
        window.setTimeout(function () {
          removeEl(el);
        }, delay);
      }

      return el;
    },

    success: function (message) {
      return JG.Toast.show(message, 'success');
    },
    error: function (message) {
      return JG.Toast.show(message, 'error', 5000);
    },
    warning: function (message) {
      return JG.Toast.show(message, 'warning');
    },
    info: function (message) {
      return JG.Toast.show(message, 'info');
    }
  };
})(window);
