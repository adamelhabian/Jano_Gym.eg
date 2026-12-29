(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  JG.Modules.Trainees.Service = {
    listWithSummaryAsync: function (cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/trainees', function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'تعذر تحميل المتدربين.' }, []);
            return;
          }
          cb(null, res.trainees || []);
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.listWithSummary());
    },

    getProfileAsync: function (traineeId, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/trainees/profile?id=' + encodeURIComponent(traineeId), function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'المتدرب غير موجود.' }, null);
            return;
          }
          cb(null, res);
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.getProfile(traineeId));
    },

    updateBasicInfoAsync: function (traineeId, fullName, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.put('/trainees', { id: Number(traineeId), fullName: fullName }, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر التحديث.' });
            return;
          }
          cb(null, { ok: true, trainee: res.trainee });
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.updateBasicInfo(traineeId, fullName));
    },

    registerNewAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/trainees', { fullName: payload.fullName }, function (err, trRes) {
          if (err || !trRes || !trRes.ok || !trRes.trainee) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر تسجيل المتدرب.' });
            return;
          }
          JG.Http.post('/subscriptions', {
            traineeId: trRes.trainee.id,
            planKey: payload.planKey,
            packageKey: payload.packageKey,
            startDate: payload.startDate,
            paidAmount: Number(payload.paidAmount || 0)
          }, function (subErr, subRes) {
            if (subErr || !subRes || !subRes.ok) {
              cb(null, { ok: false, error: (subErr && subErr.message) || 'تم إنشاء المتدرب لكن تعذر إنشاء الاشتراك.' });
              return;
            }
            cb(null, { ok: true, trainee: trRes.trainee, subscription: subRes.subscription });
          });
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.registerNew(payload));
    },

    migrateExistingAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/trainees', { fullName: payload.fullName, notes: 'بيانات منقولة من السجلات الورقية' }, function (err, trRes) {
          if (err || !trRes || !trRes.ok || !trRes.trainee) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر نقل بيانات المتدرب.' });
            return;
          }
          JG.Http.post('/subscriptions/migrate', {
            traineeId: trRes.trainee.id,
            planKey: payload.planKey,
            packageKey: payload.packageKey,
            startDate: payload.startDate,
            endDate: payload.endDate,
            totalSessions: Number(payload.totalSessions),
            usedSessions: Number(payload.usedSessions || 0)
          }, function (subErr, subRes) {
            if (subErr || !subRes || !subRes.ok) {
              cb(null, { ok: false, error: (subErr && subErr.message) || 'تم إنشاء المتدرب لكن تعذر نقل الاشتراك.' });
              return;
            }
            cb(null, { ok: true, trainee: trRes.trainee, subscription: subRes.subscription });
          });
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.migrateExisting(payload));
    },

    recordPaymentAsync: function (traineeId, subscriptionId, amount, notes, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/accounts/collect-debt', {
          traineeId: Number(traineeId),
          subscriptionId: Number(subscriptionId),
          amount: Number(amount),
          notes: notes || ''
        }, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر تحصيل المديونية.' });
            return;
          }
          cb(null, { ok: true, remainingDebt: res.remainingDebt });
        });
        return;
      }
      cb(null, JG.Modules.Trainees.Service.recordPayment(traineeId, subscriptionId, amount, notes));
    },

    listWithSummary: function () {
      var trainees = JG.DB.listBySection('trainees');
      var out = [];
      var i;
      var tr;
      var sub;
      for (i = 0; i < trainees.length; i++) {
        tr = trainees[i];
        sub = JG.DB.getLatestSubscription(tr.id);
        out.push({
          trainee: tr,
          subscription: sub,
          status: sub ? JG.DB.getSubscriptionStatus(sub) : 'expired_empty',
          remainingSessions: sub ? Math.max(0, sub.totalSessions - sub.usedSessions) : 0,
          totalDebt: JG.DB.getTraineeTotalDebt(tr.id),
          lastAttendance: JG.DB.getLastAttendance(tr.id)
        });
      }
      return out;
    },

    getProfile: function (traineeId) {
      var trainees = JG.DB.listBySection('trainees');
      var trainee = null;
      var i;
      for (i = 0; i < trainees.length; i++) {
        if (Number(trainees[i].id) === Number(traineeId)) {
          trainee = trainees[i];
          break;
        }
      }
      if (!trainee) {
        return null;
      }

      var allSubs = JG.DB.listBySection('subscriptions');
      var subs = [];
      for (i = 0; i < allSubs.length; i++) {
        if (Number(allSubs[i].traineeId) === Number(traineeId)) {
          subs.push(allSubs[i]);
        }
      }
      subs.sort(function (a, b) { return b.id - a.id; });

      var allAtt = JG.DB.listBySection('attendance');
      var attendance = [];
      for (i = 0; i < allAtt.length; i++) {
        if (Number(allAtt[i].traineeId) === Number(traineeId)) {
          attendance.push(allAtt[i]);
        }
      }
      attendance.sort(function (a, b) { return a.attendedAt < b.attendedAt ? 1 : -1; });

      var allPay = JG.DB.listBySection('payments');
      var payments = [];
      for (i = 0; i < allPay.length; i++) {
        if (Number(allPay[i].traineeId) === Number(traineeId)) {
          payments.push(allPay[i]);
        }
      }
      payments.sort(function (a, b) { return b.id - a.id; });

      return {
        trainee: trainee,
        currentSub: subs.length ? subs[0] : null,
        subscriptions: subs,
        attendance: attendance,
        payments: payments,
        totalDebt: JG.DB.getTraineeTotalDebt(trainee.id)
      };
    },

    registerNew: function (payload) {
      var name = String(payload.fullName || '').replace(/^\s+|\s+$/g, '');
      if (!name) {
        return { ok: false, error: 'اسم المتدرب مطلوب.' };
      }
      var calc = JG.DB.computePackage(payload.planKey, payload.packageKey);
      var startDate = payload.startDate || JG.DB.today();
      var endDate = payload.endDate || JG.DB.addDays(startDate, calc.days);
      var totalPrice = (payload.totalPrice !== undefined && payload.totalPrice !== '') ? Number(payload.totalPrice) : calc.totalPrice;
      var paidAmount = Number(payload.paidAmount || 0);
      if (isNaN(paidAmount) || paidAmount < 0 || paidAmount > totalPrice) {
        return { ok: false, error: 'المبلغ المدفوع يجب أن يكون بين 0 وسعر الاشتراك.' };
      }

      var db = JG.DB.getState();
      var sec = JG.DB.sectionId();
      var trainee = {
        id: JG.DB.nextId('trainee'),
        sectionId: sec,
        fullName: name,
        phone: String(payload.phone || ''),
        notes: String(payload.notes || ''),
        createdAt: JG.DB.today()
      };
      db.trainees.push(trainee);

      var sub = {
        id: JG.DB.nextId('subscription'),
        sectionId: sec,
        traineeId: trainee.id,
        planKey: calc.planKey,
        planName: calc.planName,
        packageKey: calc.packageKey,
        packageName: calc.packageName,
        totalSessions: calc.totalSessions,
        usedSessions: 0,
        totalPrice: totalPrice,
        paidAmount: paidAmount,
        remainingDebt: Math.round((totalPrice - paidAmount) * 100) / 100,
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
          traineeId: trainee.id,
          subscriptionId: sub.id,
          description: 'اشتراك ' + calc.planName + ' — ' + name,
          amount: paidAmount,
          paidAt: JG.DB.today(),
          source: 'subscription',
          notes: ''
        });
      }

      JG.DB.save();
      return { ok: true, trainee: trainee, subscription: sub };
    },

    // Migration: records existing trainee + subscription with ZERO financial payment and ZERO attendance log
    migrateExisting: function (payload) {
      var name = String(payload.fullName || '').replace(/^\s+|\s+$/g, '');
      if (!name) {
        return { ok: false, error: 'اسم المتدرب مطلوب.' };
      }
      var totalSessions = Number(payload.totalSessions);
      var usedSessions = Number(payload.usedSessions || 0);
      if (isNaN(totalSessions) || totalSessions <= 0) {
        return { ok: false, error: 'إجمالي الحصص يجب أن يكون أكبر من صفر.' };
      }
      if (isNaN(usedSessions) || usedSessions < 0 || usedSessions > totalSessions) {
        return { ok: false, error: 'الحصص المحضورة غير صحيحة.' };
      }

      var calc = JG.DB.computePackage(payload.planKey, payload.packageKey);
      var startDate = payload.startDate || JG.DB.today();
      var endDate = payload.endDate || JG.DB.addDays(startDate, calc.days);
      var db = JG.DB.getState();
      var sec = JG.DB.sectionId();

      var trainee = {
        id: JG.DB.nextId('trainee'),
        sectionId: sec,
        fullName: name,
        phone: '',
        notes: 'بيانات منقولة من السجلات الورقية',
        createdAt: JG.DB.today()
      };
      db.trainees.push(trainee);

      var sub = {
        id: JG.DB.nextId('subscription'),
        sectionId: sec,
        traineeId: trainee.id,
        planKey: calc.planKey,
        planName: calc.planName,
        packageKey: calc.packageKey,
        packageName: calc.packageName,
        totalSessions: totalSessions,
        usedSessions: usedSessions,
        totalPrice: 0,
        paidAmount: 0,
        remainingDebt: 0,
        cancelledDebt: 0,
        startDate: startDate,
        endDate: endDate,
        isMigrated: true,
        createdAt: JG.DB.today()
      };
      db.subscriptions.push(sub);

      JG.DB.save();
      return { ok: true, trainee: trainee, subscription: sub };
    },

    updateBasicInfo: function (traineeId, fullName) {
      var name = String(fullName || '').replace(/^\s+|\s+$/g, '');
      if (!name) {
        return { ok: false, error: 'اسم المتدرب مطلوب.' };
      }
      var db = JG.DB.getState();
      var i;
      for (i = 0; i < db.trainees.length; i++) {
        if (Number(db.trainees[i].id) === Number(traineeId) && db.trainees[i].sectionId === JG.DB.sectionId()) {
          db.trainees[i].fullName = name;
          JG.DB.save();
          return { ok: true, trainee: db.trainees[i] };
        }
      }
      return { ok: false, error: 'المتدرب غير موجود.' };
    },

    recordPayment: function (traineeId, subscriptionId, amount, notes) {
      return JG.DB.collectDebt(traineeId, subscriptionId, amount, notes);
    }
  };
})(window);
