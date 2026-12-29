(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Users = JG.Modules.Users || {};

  JG.Modules.Users.LoginController = {
    mount: function (outlet) {
      JG.Modules.Users.LoginView.render(outlet);

      var form = JG.Dom.qs('#login-form', outlet);
      var errorBox = JG.Dom.qs('#login-error', outlet);
      var userInput = JG.Dom.qs('#login-username', outlet);
      var passInput = JG.Dom.qs('#login-password', outlet);
      var toggleBtn = JG.Dom.qs('#toggle-password', outlet);

      JG.Dom.on(toggleBtn, 'click', function () {
        var isPass = passInput.getAttribute('type') === 'password';
        passInput.setAttribute('type', isPass ? 'text' : 'password');
        JG.Dom.setText(toggleBtn, isPass ? 'إخفاء' : 'إظهار');
      });

      JG.Dom.on(form, 'submit', function (e) {
        if (e && e.preventDefault) {
          e.preventDefault();
        }
        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
        }
        JG.Modules.Users.Service.authenticateAsync(userInput.value, passInput.value, function (err, user) {
          if (submitBtn) {
            submitBtn.disabled = false;
          }
          if (err || !user) {
            errorBox.style.display = 'flex';
            return;
          }
          errorBox.style.display = 'none';
          JG.Auth.setSession(user);
          JG.Router.navigate('/dashboard');
        });
      });
    }
  };
})(window);
