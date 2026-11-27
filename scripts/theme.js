/* Taltec — theme bootstrap.
   Loaded in <head> before the stylesheet paints, so the saved theme is applied
   without a flash. Dark is the default. */
(function () {
  'use strict';

  var KEY = 'taltec-theme';
  var root = document.documentElement;

  function read() {
    try {
      var saved = window.localStorage.getItem(KEY);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch (e) {
      return null;
    }
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#f3f4f8');
  }

  apply(read() || 'dark');

  window.TaltecTheme = {
    get: function () {
      return root.getAttribute('data-theme') || 'dark';
    },
    set: function (theme) {
      apply(theme);
      try {
        window.localStorage.setItem(KEY, theme);
      } catch (e) { /* storage unavailable: the choice lasts for this page only */ }
      document.dispatchEvent(new CustomEvent('taltec:themechange', { detail: { theme: theme } }));
    },
    toggle: function () {
      this.set(this.get() === 'dark' ? 'light' : 'dark');
    }
  };
})();
