(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.QuickServices = JG.Modules.QuickServices || {};

  JG.Modules.QuickServices.Controller = {
    mount: function (outlet, query) {
      var selected = (query && query.type && JG.Modules.QuickServices.Service.META[query.type]) ? query.type : 'single_session';

      function draw() {
        var price = JG.Modules.QuickServices.Service.getDefaultPrice(selected);
        JG.Modules.QuickServices.View.render(outlet, selected, price);

        var buttons = JG.Dom.qsa('[data-service-key]', outlet);
        var i;
        for (i = 0; i < buttons.length; i++) {
          (function (btn) {
            JG.Dom.on(btn, 'click', function () {
              selected = btn.getAttribute('data-service-key');
              draw();
            });
          })(buttons[i]);
        }

        var form = JG.Dom.qs('#qs-form', outlet);
        var errBox = JG.Dom.qs('#qs-error', outlet);
        var okBox = JG.Dom.qs('#qs-success', outlet);

        JG.Dom.on(form, 'submit', function (e) {
          if (e && e.preventDefault) {
            e.preventDefault();
          }
          var res = JG.Modules.QuickServices.Service.record({
            serviceKey: selected,
            traineeName: JG.Dom.qs('#qs-name', outlet).value,
            amount: JG.Dom.qs('#qs-amount', outlet).value,
            date: JG.Dom.qs('#qs-date', outlet).value
          });
          if (!res.ok) {
            errBox.style.display = 'flex';
            JG.Dom.setText(errBox.querySelector('span'), res.error);
            okBox.style.display = 'none';
            return;
          }
          errBox.style.display = 'none';
          okBox.style.display = 'flex';
          JG.Dom.qs('#qs-name', outlet).value = '';
          JG.Toast.success('تم تسجيل الخدمة السريعة وإضافتها في الحسابات بنجاح.');
        });
      }

      draw();
    }
  };
})(window);
