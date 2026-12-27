/* Gespeicherte Designwahl vor dem ersten Rendern setzen. */
(function () {
  'use strict';

  try {
    var design = localStorage.getItem('design');
    document.documentElement.setAttribute(
      'data-theme',
      design === 'dunkel' ? 'dark' : 'light',
    );
  } catch (fehler) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
