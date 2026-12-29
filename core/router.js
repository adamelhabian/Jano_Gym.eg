(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var routes = {};
  var defaultRoute = (JG.Config && JG.Config.ROUTES && JG.Config.ROUTES.DASHBOARD) ? JG.Config.ROUTES.DASHBOARD : '/dashboard';
  var loginRoute = (JG.Config && JG.Config.ROUTES && JG.Config.ROUTES.LOGIN) ? JG.Config.ROUTES.LOGIN : '/login';
  var outletEl = null;

  function parseHash() {
    var raw = window.location.hash || '';
    var clean = raw.replace(/^#/, '');
    if (!clean || clean.charAt(0) !== '/') {
      return { path: defaultRoute, query: {} };
    }
    var parts = clean.split('?');
    var path = parts[0];
    var query = {};
    if (parts[1]) {
      var pairs = parts[1].split('&');
      var i;
      var kv;
      for (i = 0; i < pairs.length; i++) {
        kv = pairs[i].split('=');
        if (kv[0]) {
          query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
        }
      }
    }
    return { path: path, query: query };
  }

  function renderNotFound(path) {
    if (!outletEl) {
      return;
    }
    outletEl.innerHTML =
      '<div class="card">' +
        '<h2 class="card-title">الصفحة غير موجودة</h2>' +
        '<p>المسار المطلوب غير متاح حالياً: ' + (JG.Dom ? JG.Dom.escapeHtml(path) : path) + '</p>' +
        '<div style="margin-top:16px"><a href="#/dashboard" class="btn btn-primary">العودة للرئيسية</a></div>' +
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
    var parsed = parseHash();
    var path = parsed.path;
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
      JG.EventBus.emit('route:changed', { path: path, query: parsed.query, route: route });
    }

    if (typeof route.handler === 'function') {
      route.handler({ path: path, query: parsed.query, outlet: outletEl });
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

    setOutlet: function (containerEl) {
      outletEl = containerEl;
    },

    register: function (path, config) {
      routes[path] = config || {};
    },

    navigate: function (path) {
      window.location.hash = '#' + path;
    },

    getCurrentPath: function () {
      return parseHash().path;
    },

    getQuery: function () {
      return parseHash().query;
    },

    refresh: resolve
  };
})(window);
