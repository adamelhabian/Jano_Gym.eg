(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var STORAGE_KEY = 'active_section';
  var defaultSection = (JG.Config && JG.Config.DEFAULT_SECTION) ? JG.Config.DEFAULT_SECTION : 'men';
  var currentSection = defaultSection;

  function isValidActiveSection(sectionId) {
    var sections = (JG.Config && JG.Config.SECTIONS) ? JG.Config.SECTIONS : {};
    return Boolean(sections[sectionId] && sections[sectionId].active);
  }

  JG.Section = {
    init: function () {
      var saved = JG.Storage ? JG.Storage.get(STORAGE_KEY, defaultSection) : defaultSection;
      currentSection = isValidActiveSection(saved) ? saved : defaultSection;
      return currentSection;
    },

    getCurrentId: function () {
      return currentSection;
    },

    getCurrent: function () {
      var sections = (JG.Config && JG.Config.SECTIONS) ? JG.Config.SECTIONS : {};
      return sections[currentSection] || { id: 'men', nameAr: 'القسم الرجالي', active: true };
    },

    setSection: function (sectionId) {
      if (!isValidActiveSection(sectionId)) {
        return false;
      }
      currentSection = sectionId;
      if (JG.Storage) {
        JG.Storage.set(STORAGE_KEY, currentSection);
      }
      if (JG.EventBus) {
        JG.EventBus.emit('section:changed', JG.Section.getCurrent());
      }
      return true;
    },

    listActive: function () {
      var sections = (JG.Config && JG.Config.SECTIONS) ? JG.Config.SECTIONS : {};
      var key;
      var result = [];
      for (key in sections) {
        if (sections.hasOwnProperty(key) && sections[key].active) {
          result.push(sections[key]);
        }
      }
      return result;
    }
  };
})(window);
