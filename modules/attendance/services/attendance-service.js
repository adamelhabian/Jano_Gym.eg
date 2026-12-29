(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Attendance = JG.Modules.Attendance || {};

  JG.Modules.Attendance.Service = {
    searchByName: function (query) {
      var q = String(query || '').replace(/^\s+|\s+$/g, '').toLowerCase();
      if (!q) {
        return [];
      }
      var trainees = JG.DB.listBySection('trainees');
      var matches = [];
      var i;
      var tr;
      var sub;
      for (i = 0; i < trainees.length; i++) {
        tr = trainees[i];
        if (tr.fullName.toLowerCase().indexOf(q) !== -1) {
          sub = JG.DB.getLatestSubscription(tr.id);
          matches.push({
            trainee: tr,
            subscription: sub,
            status: sub ? JG.DB.getSubscriptionStatus(sub) : 'expired_empty',
            remainingSessions: sub ? Math.max(0, sub.totalSessions - sub.usedSessions) : 0,
            totalDebt: JG.DB.getTraineeTotalDebt(tr.id),
            lastAttendance: JG.DB.getLastAttendance(tr.id)
          });
        }
      }
      return matches;
    },

    getTraineeDetail: function (traineeId) {
      var trainees = JG.DB.listBySection('trainees');
      var i;
      for (i = 0; i < trainees.length; i++) {
        if (Number(trainees[i].id) === Number(traineeId)) {
          var sub = JG.DB.getLatestSubscription(trainees[i].id);
          return {
            trainee: trainees[i],
            subscription: sub,
            status: sub ? JG.DB.getSubscriptionStatus(sub) : 'expired_empty',
            remainingSessions: sub ? Math.max(0, sub.totalSessions - sub.usedSessions) : 0,
            totalDebt: JG.DB.getTraineeTotalDebt(trainees[i].id),
            lastAttendance: JG.DB.getLastAttendance(trainees[i].id)
          };
        }
      }
      return null;
    },

    checkIn: function (traineeId, isCaptainOverride) {
      var db = JG.DB.getState();
      var detail = JG.Modules.Attendance.Service.getTraineeDetail(traineeId);
      if (!detail || !detail.subscription) {
        return { ok: false, error: 'لا يوجد اشتراك لهذا المتدرب.' };
      }
      if (detail.remainingSessions <= 0) {
        return { ok: false, error: 'تم استهلاك جميع حصص الاشتراك — يلزم تجديد الاشتراك.' };
      }
      if (detail.status === 'expired_sessions' && !isCaptainOverride) {
        return { ok: false, error: 'الاشتراك منتهي — يلزم موافقة الكابتن أو تجديد الاشتراك.' };
      }

      var now = new Date();
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var stamp = JG.DB.today() + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());

      var i;
      for (i = 0; i < db.subscriptions.length; i++) {
        if (db.subscriptions[i].id === detail.subscription.id) {
          db.subscriptions[i].usedSessions = Number(db.subscriptions[i].usedSessions) + 1;
          break;
        }
      }

      db.attendance.push({
        id: JG.DB.nextId('attendance'),
        sectionId: JG.DB.sectionId(),
        traineeId: detail.trainee.id,
        subscriptionId: detail.subscription.id,
        attendedAt: stamp,
        type: isCaptainOverride ? 'captain_override' : 'normal'
      });

      JG.DB.save();
      return { ok: true, attendedAt: stamp, remainingAfter: detail.remainingSessions - 1 };
    }
  };
})(window);
