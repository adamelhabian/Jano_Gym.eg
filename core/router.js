(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var routes = {};
  var defaultRoute = (JG.Config && JG.Config.ROUTES && JG.Config.ROUTES.DASHBOARD) ? JG.Config.ROUTES.DASHBOARD : '/dashboard';
  var loginRoute = (JG.Config && JG.Config.ROUTES && JG.Config.ROUTES.LOGIN) ? JG.Config.ROUTES.LOGIN : '/login';
  var outletEl = null;

  function parseHash() {
    var raw = window.location.hash || '';
    var path = raw.replace(/^#/, '');
    if (!path || path.charAt(0) !== '/') {
      return defaultRoute;
    }
    return path.split('?')[0];
  }

  function renderNotFound(path) {
    if (!outletEl) {
      return;
    }
    outletEl.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">الصفحة غير موجودة</h2>' +
        '<p>المسار المطلوب غير متاح حالياً: ' + (JG.Dom ? JG.Dom.escapeHtml(path) : path) + '</p>' +
      '</div>';
  }

  function renderForbidden() {
    if (!outletEl) {
      return;
    }
    outletEl.innerHTML =
      '<div class="alert alert-error">' +
        '<span>ليس لديك صلاحية للوصول إلى هذه الصفحة.</span>' +
      '</div>';
  }

  function resolve() {
    var path = parseHash();
    var route = routes[path];
    var isAuthed = JG.Auth && typeof JG.Auth.isAuthenticated === 'function' ? JG.Auth.isAuthenticated() : false;

    if (!route) {
      renderNotFound(path);
      return;
    }

    if (route.requiresAuth !== false && !isAuthed && routes[loginRoute]) {
      window.location.hash = '#' + loginRoute;
      return;
    }

    if (route.permission && JG.Permissions && !JG.Permissions.canCurrent(route.permission)) {
      renderForbidden();
      return;
    }

    if (JG.EventBus) {
      JG.EventBus.emit('route:changed', { path: path, route: route });
    }

    if (typeof route.handler === 'function') {
      route.handler({ path: path, outlet: outletEl });
    }
  }

  JG.Router = {
    init: function (containerEl) {
      outletEl = containerEl;
      if (window.addEventListener) {
        window.addEventListener('hashchange', resolve, false);
      } else if (window.attachEvent) {
        window.attachEvent('onhashchange', resolve);
      }
      resolve();
    },

    register: function (path, config) {
      routes[path] = config || {};
    },

    navigate: function (path) {
      window.location.hash = '#' + path;
    },

    getCurrentPath: parseHash,

    refresh: resolve
  };
})(window);
