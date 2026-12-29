(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Users = JG.Modules.Users || {};

  JG.Modules.Users.LoginView = {
    render: function (outlet) {
      outlet.innerHTML =
        '<div class="login-shell">' +
          '<section class="login-card" aria-labelledby="login-title">' +
            '<header class="login-brand">' +
              '<img src="assets/images/janogym-d6aa08.jpg" alt="شعار Jano Gym">' +
              '<h1 id="login-title" class="page-title" style="color:var(--color-deep-blue)" dir="ltr">Jano Gym</h1>' +
              '<p class="page-subtitle">نظام إدارة الجيم</p>' +
            '</header>' +
            '<form id="login-form" novalidate>' +
              '<div id="login-error" role="alert" class="alert alert-error" style="display:none">' +
                '<span>من فضلك أدخل اسم المستخدم وكلمة المرور بشكل صحيح.</span>' +
              '</div>' +
              '<div class="form-group">' +
                '<label class="form-label" for="login-username">اسم المستخدم</label>' +
                '<input id="login-username" name="username" type="text" class="form-input" placeholder="أدخل اسم المستخدم" autocomplete="username" value="janogym">' +
              '</div>' +
              '<div class="form-group">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
                  '<label class="form-label" for="login-password" style="margin:0">كلمة المرور</label>' +
                  '<button type="button" id="toggle-password" class="btn-ghost" style="font-size:13px;padding:2px 6px">إظهار</button>' +
                '</div>' +
                '<input id="login-password" name="password" type="password" class="form-input" placeholder="أدخل كلمة المرور" autocomplete="current-password" value="123">' +
              '</div>' +
              '<button type="submit" class="btn btn-primary btn-block">تسجيل الدخول</button>' +
            '</form>' +
            '<p class="stat-meta" style="text-align:center;margin-top:20px">نسخة سطح المكتب — نظام محلي</p>' +
          '</section>' +
        '</div>';
    }
  };
})(window);
