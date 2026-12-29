(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Users = JG.Modules.Users || {};

  JG.Modules.Users.Service = {
    authenticate: function (username, password) {
      var users = JG.DB.listBySection('users');
      var u = String(username || '').replace(/^\s+|\s+$/g, '');
      var p = String(password || '');
      var i;
      for (i = 0; i < users.length; i++) {
        if (users[i].active !== false && users[i].username === u && users[i].password === p) {
          return {
            id: users[i].id,
            username: users[i].username,
            displayName: users[i].displayName,
            role: users[i].role,
            sectionId: users[i].sectionId,
            permissionOverrides: users[i].permissionOverrides || { allow: [], deny: [] }
          };
        }
      }
      return null;
    },

    listUsers: function () {
      return JG.DB.listBySection('users');
    },

    createUser: function (payload) {
      var db = JG.DB.getState();
      var user = {
        id: JG.DB.nextId('user'),
        sectionId: JG.DB.sectionId(),
        username: String(payload.username || '').replace(/^\s+|\s+$/g, ''),
        password: String(payload.password || '123'),
        displayName: String(payload.displayName || payload.username || '').replace(/^\s+|\s+$/g, ''),
        role: payload.role || 'reception',
        active: true,
        permissionOverrides: {
          allow: payload.allow || [],
          deny: payload.deny || []
        }
      };
      db.users.push(user);
      JG.DB.save();
      return user;
    },

    updateOverrides: function (userId, allowList, denyList) {
      var db = JG.DB.getState();
      var i;
      for (i = 0; i < db.users.length; i++) {
        if (Number(db.users[i].id) === Number(userId) && db.users[i].sectionId === JG.DB.sectionId()) {
          db.users[i].permissionOverrides = {
            allow: allowList || [],
            deny: denyList || []
          };
          JG.DB.save();
          return db.users[i];
        }
      }
      return null;
    }
  };
})(window);
