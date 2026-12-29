(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var DB_KEY = 'mock_db_v1';

  var PACKAGE_FACTORS = {
    full: { key: 'full', label: 'شهر كامل', sub: 'شهر ميلادي — 100%', factor: 1, days: 30 },
    three_quarter: { key: 'three_quarter', label: 'ثلاثة أرباع شهر', sub: '21 يوم — 75%', factor: 0.75, days: 21 },
    half: { key: 'half', label: 'نصف شهر', sub: '15 يوم — 50%', factor: 0.5, days: 15 },
    quarter: { key: 'quarter', label: 'ربع شهر', sub: '7 أيام — 25%', factor: 0.25, days: 7 }
  };

  var PLAN_TYPES = {
    day_by_day: { key: 'day_by_day', label: 'يوم ويوم', baseSessions: 12, settingKey: 'plan_day_by_day_price' },
    daily: { key: 'daily', label: 'كل يوم', baseSessions: 20, settingKey: 'plan_daily_price' }
  };

  function todayStr() {
    return JG.Format ? JG.Format.dateShort(new Date()) : '2026-12-29';
  }

  function addDays(dateStr, days) {
    var parts = String(dateStr).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + Number(days));
    return JG.Format ? JG.Format.dateShort(d) : dateStr;
  }

  function createSeed() {
    var sec = 'men';
    var today = todayStr();
    var monthStart = today.slice(0, 7) + '-01';
    return {
      counters: { trainee: 6, subscription: 7, attendance: 6, payment: 6, expense: 2, serviceSale: 1, debtCancel: 1, user: 3 },
      settings: {
        men: {
          plan_day_by_day_price: 300,
          plan_daily_price: 450,
          single_session_price: 50,
          sauna_steam_price: 150,
          jacuzzi_price: 150
        },
        women: {
          plan_day_by_day_price: 300,
          plan_daily_price: 450,
          single_session_price: 50,
          sauna_steam_price: 150,
          jacuzzi_price: 150
        }
      },
      users: [
        { id: 1, sectionId: sec, username: 'janogym', password: '123', displayName: 'إدارة Jano Gym', role: 'owner', active: true, permissionOverrides: { allow: [], deny: [] } },
        { id: 2, sectionId: sec, username: 'reception', password: '123', displayName: 'موظف الاستقبال', role: 'reception', active: true, permissionOverrides: { allow: [], deny: [] } }
      ],
      trainees: [
        { id: 1, sectionId: sec, fullName: 'أحمد محمد', phone: '01011112222', notes: '', createdAt: '2026-12-01' },
        { id: 2, sectionId: sec, fullName: 'كريم طارق', phone: '01022223333', notes: '', createdAt: '2026-11-01' },
        { id: 3, sectionId: sec, fullName: 'محمد سعيد فتحي', phone: '01033334444', notes: '', createdAt: '2026-11-27' },
        { id: 4, sectionId: sec, fullName: 'أحمد محمود علي', phone: '01044445555', notes: '', createdAt: '2025-11-15' },
        { id: 5, sectionId: sec, fullName: 'محمد علي', phone: '01055556666', notes: '', createdAt: '2026-12-26' }
      ],
      subscriptions: [
        { id: 1, sectionId: sec, traineeId: 1, planKey: 'day_by_day', planName: 'يوم ويوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 12, usedSessions: 7, totalPrice: 300, paidAmount: 0, remainingDebt: 300, cancelledDebt: 0, startDate: '2026-12-01', endDate: '2026-12-31', isMigrated: false, createdAt: '2026-12-01' },
        { id: 2, sectionId: sec, traineeId: 2, planKey: 'day_by_day', planName: 'يوم ويوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 12, usedSessions: 8, totalPrice: 300, paidAmount: 300, remainingDebt: 0, cancelledDebt: 0, startDate: '2026-11-01', endDate: '2026-12-01', isMigrated: false, createdAt: '2026-11-01' },
        { id: 3, sectionId: sec, traineeId: 3, planKey: 'day_by_day', planName: 'يوم ويوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 12, usedSessions: 12, totalPrice: 300, paidAmount: 300, remainingDebt: 0, cancelledDebt: 0, startDate: '2026-11-27', endDate: '2026-12-27', isMigrated: false, createdAt: '2026-11-27' },
        { id: 4, sectionId: sec, traineeId: 4, planKey: 'day_by_day', planName: 'يوم ويوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 12, usedSessions: 12, totalPrice: 300, paidAmount: 250, remainingDebt: 50, cancelledDebt: 0, startDate: '2026-10-01', endDate: '2026-10-31', isMigrated: false, createdAt: '2026-10-01' },
        { id: 5, sectionId: sec, traineeId: 4, planKey: 'daily', planName: 'كل يوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 20, usedSessions: 12, totalPrice: 400, paidAmount: 250, remainingDebt: 150, cancelledDebt: 0, startDate: monthStart, endDate: '2026-12-31', isMigrated: false, createdAt: monthStart },
        { id: 6, sectionId: sec, traineeId: 5, planKey: 'daily', planName: 'كل يوم', packageKey: 'full', packageName: 'شهر كامل', totalSessions: 20, usedSessions: 3, totalPrice: 450, paidAmount: 300, remainingDebt: 150, cancelledDebt: 0, startDate: '2026-12-26', endDate: '2027-01-25', isMigrated: false, createdAt: '2026-12-26' }
      ],
      attendance: [
        { id: 1, sectionId: sec, traineeId: 1, subscriptionId: 1, attendedAt: today + ' 10:42', type: 'normal' },
        { id: 2, sectionId: sec, traineeId: 2, subscriptionId: 2, attendedAt: '2026-11-20 10:28', type: 'normal' },
        { id: 3, sectionId: sec, traineeId: 3, subscriptionId: 3, attendedAt: '2026-12-26 10:15', type: 'normal' },
        { id: 4, sectionId: sec, traineeId: 4, subscriptionId: 5, attendedAt: today + ' 09:50', type: 'normal' },
        { id: 5, sectionId: sec, traineeId: 5, subscriptionId: 6, attendedAt: today + ' 09:32', type: 'normal' }
      ],
      payments: [
        { id: 1, sectionId: sec, traineeId: 4, subscriptionId: 5, description: 'اشتراك كل يوم — أحمد محمود علي', amount: 250, paidAt: today, source: 'subscription', notes: '' },
        { id: 2, sectionId: sec, traineeId: 5, subscriptionId: 6, description: 'تجديد اشتراك كل يوم — محمد علي', amount: 300, paidAt: today, source: 'subscription', notes: '' },
        { id: 3, sectionId: sec, traineeId: null, subscriptionId: null, description: 'خدمة سريعة: ساونا وبخار', amount: 150, paidAt: today, source: 'quick_service', notes: '' },
        { id: 4, sectionId: sec, traineeId: 2, subscriptionId: 2, description: 'اشتراك يوم ويوم — كريم طارق', amount: 300, paidAt: '2026-11-01', source: 'subscription', notes: '' },
        { id: 5, sectionId: sec, traineeId: 3, subscriptionId: 3, description: 'اشتراك يوم ويوم — محمد سعيد فتحي', amount: 300, paidAt: '2026-11-27', source: 'subscription', notes: '' }
      ],
      expenses: [
        { id: 1, sectionId: sec, title: 'مستلزمات نظافة للجيم', details: '', amount: 100, spentAt: today }
      ],
      serviceSales: [],
      debtCancellations: []
    };
  }

  var cache = null;

  function load() {
    if (cache) {
      return cache;
    }
    var stored = JG.Storage ? JG.Storage.get(DB_KEY, null) : null;
    if (!stored || !stored.trainees) {
      cache = createSeed();
      save();
    } else {
      cache = stored;
    }
    return cache;
  }

  function save() {
    if (JG.Storage && cache) {
      JG.Storage.set(DB_KEY, cache);
    }
  }

  function secId() {
    return (JG.Section && typeof JG.Section.getCurrentId === 'function') ? JG.Section.getCurrentId() : 'men';
  }

  JG.DB = {
    PLAN_TYPES: PLAN_TYPES,
    PACKAGE_FACTORS: PACKAGE_FACTORS,
    today: todayStr,
    addDays: addDays,

    getState: load,
    save: save,
    sectionId: secId,

    reset: function () {
      cache = createSeed();
      save();
      return cache;
    },

    nextId: function (name) {
      var db = load();
      var val = db.counters[name] || 1;
      db.counters[name] = val + 1;
      save();
      return val;
    },

    listBySection: function (collection) {
      var db = load();
      var s = secId();
      var arr = db[collection] || [];
      var out = [];
      var i;
      for (i = 0; i < arr.length; i++) {
        if (arr[i].sectionId === s) {
          out.push(arr[i]);
        }
      }
      return out;
    },

    getSettings: function () {
      var db = load();
      var s = secId();
      if (!db.settings[s]) {
        db.settings[s] = {
          plan_day_by_day_price: 300,
          plan_daily_price: 450,
          single_session_price: 50,
          sauna_steam_price: 150,
          jacuzzi_price: 150
        };
      }
      return db.settings[s];
    },

    computePackage: function (planKey, packageKey) {
      var settings = JG.DB.getSettings();
      var plan = PLAN_TYPES[planKey] || PLAN_TYPES.day_by_day;
      var pkg = PACKAGE_FACTORS[packageKey] || PACKAGE_FACTORS.full;
      var basePrice = Number(settings[plan.settingKey] || 0);
      return {
        planKey: plan.key,
        planName: plan.label,
        packageKey: pkg.key,
        packageName: pkg.label,
        totalSessions: Math.round(plan.baseSessions * pkg.factor),
        totalPrice: Math.round(basePrice * pkg.factor),
        days: pkg.days
      };
    },

    getSubscriptionStatus: function (sub, refDate) {
      var today = refDate || todayStr();
      var remaining = Number(sub.totalSessions) - Number(sub.usedSessions);
      var isExpired = sub.endDate < today;
      if (isExpired && remaining <= 0) {
        return 'expired_empty';
      }
      if (isExpired && remaining > 0) {
        return 'expired_sessions';
      }
      if (!isExpired && remaining <= 0) {
        return 'active_empty';
      }
      return 'active';
    },

    getLatestSubscription: function (traineeId) {
      var subs = JG.DB.listBySection('subscriptions');
      var latest = null;
      var i;
      for (i = 0; i < subs.length; i++) {
        if (Number(subs[i].traineeId) === Number(traineeId)) {
          if (!latest || subs[i].id > latest.id) {
            latest = subs[i];
          }
        }
      }
      return latest;
    },

    getTraineeTotalDebt: function (traineeId) {
      var subs = JG.DB.listBySection('subscriptions');
      var sum = 0;
      var i;
      for (i = 0; i < subs.length; i++) {
        if (Number(subs[i].traineeId) === Number(traineeId)) {
          sum += Number(subs[i].remainingDebt || 0);
        }
      }
      return Math.round(sum * 100) / 100;
    },

    getLastAttendance: function (traineeId) {
      var list = JG.DB.listBySection('attendance');
      var last = null;
      var i;
      for (i = 0; i < list.length; i++) {
        if (Number(list[i].traineeId) === Number(traineeId)) {
          if (!last || list[i].attendedAt > last.attendedAt) {
            last = list[i];
          }
        }
      }
      return last ? last.attendedAt : '—';
    },

    getTraineeDebtSubscriptions: function (traineeId) {
      var subs = JG.DB.listBySection('subscriptions');
      var out = [];
      var i;
      for (i = 0; i < subs.length; i++) {
        if (Number(subs[i].traineeId) === Number(traineeId) && Number(subs[i].remainingDebt) > 0) {
          out.push(subs[i]);
        }
      }
      return out;
    },

    // Single source of truth for section-isolated debt collection (reused by Trainees & Attendance)
    collectDebt: function (traineeId, subscriptionId, amount, notes) {
      var val = Math.round(Number(amount) * 100) / 100;
      if (isNaN(val) || val <= 0) {
        return { ok: false, error: 'أدخل مبلغاً صحيحاً أكبر من صفر.' };
      }
      var db = JG.DB.getState();
      var sec = secId();
      var trainee = null;
      var sub = null;
      var i;

      for (i = 0; i < db.trainees.length; i++) {
        if (Number(db.trainees[i].id) === Number(traineeId) && db.trainees[i].sectionId === sec) {
          trainee = db.trainees[i];
          break;
        }
      }
      if (!trainee) {
        return { ok: false, error: 'المتدرب غير موجود في هذا القسم.' };
      }

      for (i = 0; i < db.subscriptions.length; i++) {
        if (Number(db.subscriptions[i].id) === Number(subscriptionId) && Number(db.subscriptions[i].traineeId) === Number(traineeId) && db.subscriptions[i].sectionId === sec) {
          sub = db.subscriptions[i];
          break;
        }
      }
      if (!sub) {
        return { ok: false, error: 'الاشتراك غير موجود في هذا القسم.' };
      }
      if (Number(sub.remainingDebt) <= 0) {
        return { ok: false, error: 'لا توجد مديونية قائمة على هذا الاشتراك.' };
      }
      if (val > Number(sub.remainingDebt)) {
        return { ok: false, error: 'المبلغ المدفوع أكبر من المتبقي على هذا الاشتراك (' + JG.Format.currency(sub.remainingDebt) + ').' };
      }

      sub.paidAmount = Math.round((Number(sub.paidAmount) + val) * 100) / 100;
      sub.remainingDebt = Math.round((Number(sub.remainingDebt) - val) * 100) / 100;

      var payment = {
        id: JG.DB.nextId('payment'),
        sectionId: sec,
        traineeId: Number(traineeId),
        subscriptionId: sub.id,
        description: 'تحصيل مديونية — ' + trainee.fullName + ' (اشتراك ' + sub.planName + ')',
        amount: val,
        paidAt: todayStr(),
        source: 'debt_collection',
        notes: String(notes || '')
      };
      db.payments.push(payment);
      save();
      return { ok: true, payment: payment, remainingDebt: sub.remainingDebt, subscription: sub };
    }
  };
})(window);
