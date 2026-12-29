(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};

  // Dynamic RBAC store: custom roles -> granular permissions + user-specific overrides
  var roles = {
    owner: {
      name: 'مالك الجيم',
      permissions: ['*']
    },
    manager: {
      name: 'مدير',
      permissions: [
        'dashboard.view',
        'attendance.view', 'attendance.create',
        'trainees.view', 'trainees.create', 'trainees.edit',
        'subscriptions.view', 'subscriptions.renew',
        'accounts.view', 'accounts.income', 'accounts.expense',
        'quick_services.create',
        'settings.view'
      ]
    },
    reception: {
      name: 'استقبال',
      permissions: [
        'dashboard.view',
        'attendance.view', 'attendance.create',
        'trainees.view', 'trainees.create',
        'subscriptions.view', 'subscriptions.renew',
        'quick_services.create'
      ]
    }
  };

  function hasPermissionInList(list, permission) {
    var i;
    var perm;
    if (!list || !list.length) {
      return false;
    }
    for (i = 0; i < list.length; i++) {
      perm = list[i];
      if (perm === '*' || perm === permission) {
        return true;
      }
      if (perm.indexOf('.*') === perm.length - 2) {
        if (permission.indexOf(perm.slice(0, -1)) === 0) {
          return true;
        }
      }
    }
    return false;
  }

  JG.Permissions = {
    registerRole: function (roleKey, roleName, permissionList) {
      if (!roleKey) {
        return false;
      }
      roles[roleKey] = {
        name: roleName || roleKey,
        permissions: permissionList ? permissionList.slice(0) : []
      };
      return true;
    },

    getRole: function (roleKey) {
      return roles[roleKey] || null;
    },

    listRoles: function () {
      var key;
      var out = [];
      for (key in roles) {
        if (roles.hasOwnProperty(key)) {
          out.push({
            key: key,
            name: roles[key].name,
            permissions: roles[key].permissions.slice(0)
          });
        }
      }
      return out;
    },

    // Evaluates: user deny overrides > user allow overrides > role permissions
    can: function (user, permission) {
      var overrides;
      var role;
      if (!user || !permission) {
        return false;
      }
      overrides = user.permissionOverrides || {};
      if (overrides.deny && hasPermissionInList(overrides.deny, permission)) {
        return false;
      }
      if (overrides.allow && hasPermissionInList(overrides.allow, permission)) {
        return true;
      }
      role = roles[user.role];
      if (!role) {
        return false;
      }
      return hasPermissionInList(role.permissions, permission);
    },

    canCurrent: function (permission) {
      var user = (JG.Auth && typeof JG.Auth.getUser === 'function') ? JG.Auth.getUser() : null;
      return JG.Permissions.can(user, permission);
    }
  };
})(window);
