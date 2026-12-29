(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Subscriptions = JG.Modules.Subscriptions || {};

  JG.Modules.Subscriptions.Service = {
    getTraineeContextAsync: function (traineeId, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/trainees/profile?id=' + encodeURIComponent(traineeId), function (err, res) {
          if (err || !res || !res.ok || !res.trainee) {
            cb(err || { message: 'المتدرب غير موجود.' }, null);
            return;
          }
          cb(null, {
            trainee: res.trainee,
            previousSub: res.currentSub || null
          });
        });
        return;
      }
      cb(null, JG.Modules.Subscriptions.Service.getTraineeContext(traineeId));
    },

    renewAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/subscriptions/renew', payload, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر تجديد الاشتراك.' });
            return;
          }
          cb(null, { ok: true, subscription: res.subscription });
        });
        return;
      }
      cb(null, JG.Modules.Subscriptions.Service.renew(payload));
    },

    getTraineeContext: function (traineeId) {
      var trainees = JG.DB.listBySection('trainees');
      var i;
      for (i = 0; i < trainees.length; i++) {
        if (Number(trainees[i].id) === Number(traineeId)) {
          return {
            trainee: trainees[i],
            previousSub: JG.DB.getLatestSubscription(trainees[i].id)
          };
        }
      }
      return null;
    },

    // Renewal ALWAYS creates a new independent subscription record, preserving history
    renew: function (payload) {
      var ctx = JG.Modules.Subscriptions.Service.getTraineeContext(payload.traineeId);
      if (!ctx) {
        return { ok: false, error: 'المتدرب غير موجود.' };
      }
      var calc = JG.DB.computePackage(payload.planKey, payload.packageKey);
      var startDate = payload.startDate || JG.DB.today();
      var endDate = JG.DB.addDays(startDate, calc.days);
      var paidAmount = Number(payload.paidAmount || 0);
      if (isNaN(paidAmount) || paidAmount < 0 || paidAmount > calc.totalPrice) {
        return { ok: false, error: 'المبلغ المدفوع يجب أن يكون بين 0 وسعر الاشتراك.' };
      }

      var db = JG.DB.getState();
      var sec = JG.DB.sectionId();
      var sub = {
        id: JG.DB.nextId('subscription'),
        sectionId: sec,
        traineeId: ctx.trainee.id,
        planKey: calc.planKey,
        planName: calc.planName,
        packageKey: calc.packageKey,
        packageName: calc.packageName,
        totalSessions: calc.totalSessions,
        usedSessions: 0,
        totalPrice: calc.totalPrice,
        paidAmount: paidAmount,
        remainingDebt: Math.round((calc.totalPrice - paidAmount) * 100) / 100,
        cancelledDebt: 0,
        startDate: startDate,
        endDate: endDate,
        isMigrated: false,
        createdAt: JG.DB.today()
      };
      db.subscriptions.push(sub);

      if (paidAmount > 0) {
        db.payments.push({
          id: JG.DB.nextId('payment'),
          sectionId: sec,
          traineeId: ctx.trainee.id,
          subscriptionId: sub.id,
          description: 'تجديد اشتراك ' + calc.planName + ' — ' + ctx.trainee.fullName,
          amount: paidAmount,
          paidAt: JG.DB.today(),
          source: 'subscription',
          notes: ''
        });
      }

      JG.DB.save();
      return { ok: true, subscription: sub };
    }
  };
})(window);
