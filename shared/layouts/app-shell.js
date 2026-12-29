(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};

  var navItems = [
    { path: '/dashboard', label: 'الرئيسية', icon: 'home', permission: 'dashboard.view' },
    { path: '/attendance', label: 'تسجيل الحضور', icon: 'check', permission: 'attendance.view' },
    { path: '/trainees', label: 'المتدربين', icon: 'users', permission: 'trainees.view' },
    { path: '/accounts', label: 'الحسابات', icon: 'wallet', permission: 'accounts.view' },
    { path: '/quick-services', label: 'خدمة سريعة', icon: 'bolt', permission: 'quick_services.create' },
    { path: '/settings', label: 'الإعدادات', icon: 'settings', permission: 'settings.view' }
  ];

  function buildNavHtml(activePath) {
    var i;
    var item;
    var isActive;
    var html = '';
    var escape = JG.Dom ? JG.Dom.escapeHtml : function (v) { return v; };

    for (i = 0; i < navItems.length; i++) {
      item = navItems[i];
      if (item.permission && JG.Permissions && JG.Auth && JG.Auth.isAuthenticated() && !JG.Permissions.canCurrent(item.permission)) {
        continue;
      }
      isActive = (activePath === item.path);
      html +=
        '<a href="#' + item.path + '" class="sidebar-nav-item' + (isActive ? ' is-active' : '') + '">' +
          (JG.Icons ? JG.Icons.svg(item.icon) : '') +
          '<span>' + escape(item.label) + '</span>' +
        '</a>';
    }
    return html;
  }

  JG.AppShell = {
    render: function (rootEl, activePath, showSidebar) {
      var section = JG.Section ? JG.Section.getCurrent() : { nameAr: 'القسم الرجالي' };
      var escape = JG.Dom ? JG.Dom.escapeHtml : function (v) { return v; };
      var sidebarHtml = '';

      if (showSidebar !== false) {
        sidebarHtml =
          '<aside class="app-sidebar" aria-label="القائمة الرئيسية">' +
            '<div class="sidebar-brand">' +
              '<img src="assets/images/janogym-d6aa08.jpg" alt="Jano Gym" class="sidebar-brand-logo" onerror="this.style.display=\'none\'">' +
              '<div>' +
                '<div class="sidebar-brand-title">Jano Gym</div>' +
                '<div class="sidebar-brand-sub">' + escape(section.nameAr) + '</div>' +
              '</div>' +
            '</div>' +
            '<nav class="sidebar-nav">' + buildNavHtml(activePath) + '</nav>' +
            '<div class="sidebar-footer">' +
              '<button type="button" class="sidebar-nav-item btn-ghost btn-block" data-action="logout">' +
                (JG.Icons ? JG.Icons.svg('logout') : '') +
                '<span>تسجيل الخروج</span>' +
              '</button>' +
            '</div>' +
          '</aside>';
      }

      rootEl.innerHTML =
        '<div class="app-shell">' +
          sidebarHtml +
          '<main id="app-outlet" class="app-main' + (showSidebar === false ? ' is-fullscreen' : '') + '"></main>' +
        '</div>';

      var logoutBtn = rootEl.querySelector('[data-action="logout"]');
      if (logoutBtn && JG.Dom) {
        JG.Dom.on(logoutBtn, 'click', function () {
          if (JG.Auth) {
            JG.Auth.logout();
          }
          if (JG.Router) {
            JG.Router.navigate('/login');
          }
        });
      }

      return rootEl.querySelector('#app-outlet');
    },

    updateActiveNav: function (activePath) {
      var links = JG.Dom ? JG.Dom.qsa('.sidebar-nav-item[href]') : [];
      var i;
      var href;
      for (i = 0; i < links.length; i++) {
        href = links[i].getAttribute('href') || '';
        JG.Dom.toggleClass(links[i], 'is-active', href === '#' + activePath);
      }
    }
  };
})(window);
