(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Settings = JG.Modules.Settings || {};

  JG.Modules.Settings.Controller = {
    mount: function (outlet) {
      outlet.innerHTML = '<div class="card empty-state">جاري تحميل الإعدادات...</div>';
      JG.Modules.Settings.Service.getPricesAsync(function (err, prices) {
        if (err || !prices) {
          outlet.innerHTML = '<div class="alert alert-error"><span>' + JG.Dom.escapeHtml((err && err.message) || 'تعذر تحميل الإعدادات.') + '</span></div>';
          return;
        }
        JG.Modules.Settings.View.render(outlet, prices);

        var form = JG.Dom.qs('#settings-form', outlet);
        var okBox = JG.Dom.qs('#st-success', outlet);
        var errBox = JG.Dom.qs('#st-error', outlet);

        JG.Dom.on(form, 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var submitBtn = form.querySelector('button[type="submit"]');
          if (submitBtn) { submitBtn.disabled = true; }
          JG.Modules.Settings.Service.savePricesAsync({
            plan_day_by_day_price: JG.Dom.qs('#st-day', outlet).value,
            plan_daily_price: JG.Dom.qs('#st-daily', outlet).value,
            single_session_price: JG.Dom.qs('#st-single', outlet).value,
            sauna_steam_price: JG.Dom.qs('#st-sauna', outlet).value,
            jacuzzi_price: JG.Dom.qs('#st-jacuzzi', outlet).value
          }, function (saveErr, res) {
            if (submitBtn) { submitBtn.disabled = false; }
            if (saveErr || !res || !res.ok) {
              errBox.style.display = 'flex';
              JG.Dom.setText(errBox.querySelector('span'), (res && res.error) || (saveErr && saveErr.message) || 'تعذر الحفظ.');
              okBox.style.display = 'none';
              return;
            }
            errBox.style.display = 'none';
            okBox.style.display = 'flex';
            JG.Toast.success('تم حفظ الأسعار الجديدة بنجاح.');
          });
        });
      });
    }
  };
})(window);
