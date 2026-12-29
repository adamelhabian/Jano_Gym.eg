(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Settings = JG.Modules.Settings || {};

  JG.Modules.Settings.Service = {
    getPricesAsync: function (cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/settings', function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'تعذر تحميل الإعدادات.' }, null);
            return;
          }
          cb(null, res.settings);
        });
        return;
      }
      cb(null, JG.Modules.Settings.Service.getPrices());
    },

    savePricesAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.put('/settings', payload, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر حفظ الإعدادات.' });
            return;
          }
          cb(null, { ok: true, settings: res.settings });
        });
        return;
      }
      cb(null, JG.Modules.Settings.Service.savePrices(payload));
    },

    getPrices: function () {
      return JG.DB.getSettings();
    },

    // Updates prices for NEW subscriptions/renewals/services ONLY
    savePrices: function (payload) {
      var keys = [
        'plan_day_by_day_price',
        'plan_daily_price',
        'single_session_price',
        'sauna_steam_price',
        'jacuzzi_price'
      ];
      var i;
      var val;
      var settings = JG.DB.getSettings();
      for (i = 0; i < keys.length; i++) {
        val = Number(payload[keys[i]]);
        if (isNaN(val) || val < 0) {
          return { ok: false, error: 'من فضلك تأكد إن كل الأسعار مكتوبة بأرقام صحيحة قبل الحفظ.' };
        }
      }
      for (i = 0; i < keys.length; i++) {
        settings[keys[i]] = Number(payload[keys[i]]);
      }
      JG.DB.save();
      return { ok: true, settings: settings };
    }
  };
})(window);
