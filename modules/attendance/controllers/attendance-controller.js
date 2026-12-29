(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Attendance = JG.Modules.Attendance || {};

  JG.Modules.Attendance.Controller = {
    mount: function (outlet, queryObj) {
      var searchQuery = (queryObj && queryObj.q) ? queryObj.q : '';
      var selectedId = (queryObj && queryObj.traineeId) ? Number(queryObj.traineeId) : null;
      var lastBanner = '';
      var seq = 0;

      function bindCommon(restoreFocus) {
        var input = JG.Dom.qs('#att-search', outlet);
        var clearBtn = JG.Dom.qs('#att-clear', outlet);

        if (restoreFocus && input) {
          input.focus();
          var len = input.value.length;
          if (input.setSelectionRange) {
            input.setSelectionRange(len, len);
          }
        }

        JG.Dom.on(input, 'input', function () {
          searchQuery = input.value;
          selectedId = null;
          lastBanner = '';
          draw(true);
        });

        JG.Dom.on(clearBtn, 'click', function () {
          searchQuery = '';
          selectedId = null;
          lastBanner = '';
          draw(false);
        });

        var selectRows = JG.Dom.qsa('[data-select-trainee]', outlet);
        var i;
        for (i = 0; i < selectRows.length; i++) {
          (function (row) {
            JG.Dom.on(row, 'click', function () {
              selectedId = Number(row.getAttribute('data-select-trainee'));
              lastBanner = '';
              draw(false);
            });
          })(selectRows[i]);
        }

        var checkBtn = JG.Dom.qs('[data-checkin]', outlet);
        if (checkBtn) {
          JG.Dom.on(checkBtn, 'click', function () {
            var trId = Number(checkBtn.getAttribute('data-checkin'));
            JG.Modules.Attendance.Service.getTraineeDetailAsync(trId, function (err, d) {
              if (err || !d) {
                JG.Toast.error('تعذر تحميل بيانات المتدرب.');
                return;
              }
              JG.Modal.open({
                title: 'تأكيد تسجيل الحضور',
                message: 'سيتم خصم حصة واحدة للمتدرب ' + d.trainee.fullName + ' لتصبح الحصص المتبقية ' + (d.remainingSessions - 1) + ' حصص.',
                confirmText: 'تأكيد تسجيل الحضور',
                onConfirm: function () {
                  JG.Modules.Attendance.Service.checkInAsync(trId, false, function (cErr, res) {
                    if (!cErr && res && res.ok) {
                      lastBanner = 'تم تسجيل الحضور بنجاح.';
                      selectedId = trId;
                      draw(false);
                    } else {
                      JG.Toast.error((res && res.error) || (cErr && cErr.message) || 'تعذر تسجيل الحضور.');
                    }
                  });
                }
              });
            });
          });
        }

        var ovBtn = JG.Dom.qs('[data-override]', outlet);
        if (ovBtn) {
          JG.Dom.on(ovBtn, 'click', function () {
            var trId = Number(ovBtn.getAttribute('data-override'));
            JG.Modules.Attendance.Service.getTraineeDetailAsync(trId, function (err, d) {
              if (err || !d) {
                JG.Toast.error('تعذر تحميل بيانات المتدرب.');
                return;
              }
              JG.Modal.open({
                title: 'تأكيد السماح بالحضور من الكابتن',
                message: 'سيتم تسجيل حضور استثنائي للمتدرب ' + d.trainee.fullName + ' وخصم حصة واحدة لتصبح المتبقية ' + (d.remainingSessions - 1) + ' حصص، مع بقاء تاريخ الانتهاء الأصلي (' + d.subscription.endDate + ') دون تغيير.',
                confirmText: 'تأكيد تسجيل الحضور',
                onConfirm: function () {
                  JG.Modules.Attendance.Service.checkInAsync(trId, true, function (cErr, res) {
                    if (!cErr && res && res.ok) {
                      lastBanner = 'تم تسجيل الحضور بموافقة الكابتن بنجاح.';
                      selectedId = trId;
                      draw(false);
                    } else {
                      JG.Toast.error((res && res.error) || (cErr && cErr.message) || 'تعذر تسجيل الحضور.');
                    }
                  });
                }
              });
            });
          });
        }
      }

      function draw(restoreFocus) {
        var mySeq = ++seq;
        if (selectedId) {
          JG.Modules.Attendance.Service.getTraineeDetailAsync(selectedId, function (err, detail) {
            if (mySeq !== seq) { return; }
            JG.Modules.Attendance.View.render(outlet, searchQuery, [], detail || null, lastBanner);
            bindCommon(restoreFocus);
          });
        } else if (searchQuery) {
          JG.Modules.Attendance.Service.searchByNameAsync(searchQuery, function (err, matches) {
            if (mySeq !== seq) { return; }
            var list = matches || [];
            var single = list.length === 1 ? list[0] : null;
            JG.Modules.Attendance.View.render(outlet, searchQuery, list, single, lastBanner);
            bindCommon(restoreFocus);
          });
        } else {
          JG.Modules.Attendance.View.render(outlet, '', [], null, lastBanner);
          bindCommon(restoreFocus);
        }
      }

      draw(false);
    }
  };
})(window);
