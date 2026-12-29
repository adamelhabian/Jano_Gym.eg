(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var activeBackdrop = null;

  function closeModal() {
    if (activeBackdrop && activeBackdrop.parentNode) {
      activeBackdrop.parentNode.removeChild(activeBackdrop);
    }
    activeBackdrop = null;
  }

  JG.Modal = {
    open: function (options) {
      var opts = options || {};
      var backdrop = document.createElement('div');
      var dialog = document.createElement('div');
      var confirmText = opts.confirmText || 'تأكيد';
      var cancelText = opts.cancelText || 'إلغاء';
      var confirmClass = opts.danger ? 'btn btn-danger' : 'btn btn-primary';
      var escape = JG.Dom ? JG.Dom.escapeHtml : function (v) { return v; };

      closeModal();

      backdrop.className = 'modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      dialog.className = 'modal-dialog';
      dialog.innerHTML =
        '<div class="modal-header">' +
          '<h3 class="modal-title">' + escape(opts.title || '') + '</h3>' +
          '<button type="button" class="btn-ghost" data-modal-close aria-label="إغلاق">' +
            (JG.Icons ? JG.Icons.svg('close') : '×') +
          '</button>' +
        '</div>' +
        '<div class="modal-body">' + (opts.bodyHtml || escape(opts.message || '')) + '</div>' +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-secondary" data-modal-cancel>' + escape(cancelText) + '</button>' +
          '<button type="button" class="' + confirmClass + '" data-modal-confirm>' + escape(confirmText) + '</button>' +
        '</div>';

      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      activeBackdrop = backdrop;

      var closeBtn = dialog.querySelector('[data-modal-close]');
      var cancelBtn = dialog.querySelector('[data-modal-cancel]');
      var confirmBtn = dialog.querySelector('[data-modal-confirm]');

      function handleCancel() {
        closeModal();
        if (typeof opts.onCancel === 'function') {
          opts.onCancel();
        }
      }

      var submitting = false;
      if (JG.Dom) {
        JG.Dom.on(closeBtn, 'click', handleCancel);
        JG.Dom.on(cancelBtn, 'click', handleCancel);
        JG.Dom.on(confirmBtn, 'click', function () {
          if (submitting) {
            return;
          }
          submitting = true;
          confirmBtn.disabled = true;
          if (typeof opts.onConfirm === 'function') {
            var res = opts.onConfirm();
            if (res === false) {
              submitting = false;
              confirmBtn.disabled = false;
              return;
            }
          }
          closeModal();
        });
      }

      return { close: closeModal };
    },

    confirm: function (title, message, onConfirm, danger) {
      return JG.Modal.open({
        title: title,
        message: message,
        confirmText: danger ? 'تأكيد الحذف' : 'تأكيد',
        danger: Boolean(danger),
        onConfirm: onConfirm
      });
    },

    close: closeModal
  };
})(window);
