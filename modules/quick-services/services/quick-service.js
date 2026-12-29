(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.QuickServices = JG.Modules.QuickServices || {};

  var SERVICE_META = {
    single_session: { key: 'single_session', label: 'حصة منفردة', sub: 'تتطلب إدخال اسم المتدرب', requiresName: true, settingKey: 'single_session_price' },
    sauna_steam: { key: 'sauna_steam', label: 'ساونا وبخار', sub: 'بدون اشتراط اسم متدرب', requiresName: false, settingKey: 'sauna_steam_price' },
    jacuzzi: { key: 'jacuzzi', label: 'جاكوزي', sub: 'بدون اشتراط اسم متدرب', requiresName: false, settingKey: 'jacuzzi_price' }
  };

  JG.Modules.QuickServices.Service = {
    META: SERVICE_META,

    getDefaultPrice: function (serviceKey) {
      var settings = JG.DB.getSettings();
      var meta = SERVICE_META[serviceKey] || SERVICE_META.single_session;
      return Number(settings[meta.settingKey] || 0);
    },

    record: function (payload) {
      var meta = SERVICE_META[payload.serviceKey];
      if (!meta) {
        return { ok: false, error: 'نوع الخدمة غير صحيح.' };
      }
      var name = String(payload.traineeName || '').replace(/^\s+|\s+$/g, '');
      var amount = Number(payload.amount);
      var date = payload.date || JG.DB.today();

      if (meta.requiresName && !name) {
        return { ok: false, error: 'اسم المتدرب مطلوب للحصة المنفردة.' };
      }
      if (isNaN(amount) || amount <= 0) {
        return { ok: false, error: 'أدخل مبلغاً صحيحاً أكبر من صفر.' };
      }

      var db = JG.DB.getState();
      var sale = {
        id: JG.DB.nextId('serviceSale'),
        sectionId: JG.DB.sectionId(),
        serviceKey: meta.key,
        serviceLabel: meta.label,
        traineeName: name,
        amount: amount,
        soldAt: date
      };
      db.serviceSales.push(sale);

      // Automatically record immediate income without touching subscriptions
      db.payments.push({
        id: JG.DB.nextId('payment'),
        sectionId: JG.DB.sectionId(),
        traineeId: null,
        subscriptionId: null,
        description: 'خدمة سريعة: ' + meta.label + (name ? ' — ' + name : ''),
        amount: amount,
        paidAt: date,
        source: 'quick_service',
        notes: ''
      });

      JG.DB.save();
      return { ok: true, sale: sale };
    }
  };
})(window);
