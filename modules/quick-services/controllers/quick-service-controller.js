(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.QuickServices = JG.Modules.QuickServices || {};

  JG.Modules.QuickServices.Controller = {
    mount: function (outlet, query) {
      var selected = (query && query.type && JG.Modules.QuickServices.Service.META[query.type]) ? query.type : 'single_session';
      var seq = 0;

      function draw() {
        var mySeq = ++seq;
        outlet.innerHTML = '<div class="card empty-state">جاري تحميل بيانات الخدمة...</div>';
        JG.Modules.QuickServices.Service.getDefaultPriceAsync(selected, function (err, price) {
          if (mySeq !== seq) {
            return;
          }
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
            var submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) {
              submitBtn.disabled = true;
            }
            JG.Modules.QuickServices.Service.recordAsync({
              serviceKey: selected,
              traineeName: JG.Dom.qs('#qs-name', outlet).value,
              amount: JG.Dom.qs('#qs-amount', outlet).value,
              date: JG.Dom.qs('#qs-date', outlet).value
            }, function (saveErr, res) {
              if (submitBtn) {
                submitBtn.disabled = false;
              }
              if (saveErr || !res || !res.ok) {
                errBox.style.display = 'flex';
                JG.Dom.setText(errBox.querySelector('span'), (res && res.error) || (saveErr && saveErr.message) || 'تعذر تسجيل الخدمة.');
                okBox.style.display = 'none';
                return;
              }
              errBox.style.display = 'none';
              okBox.style.display = 'flex';
              JG.Dom.qs('#qs-name', outlet).value = '';
              JG.Toast.success('تم تسجيل الخدمة السريعة وإضافتها في الحسابات بنجاح.');
            });
          });
        });
      }

      draw();
    }
  };
})(window);
