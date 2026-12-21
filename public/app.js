/* Downloads — nur der Design-Umschalter.
   Jeder Download ist ein gewöhnlicher Verweis auf eine Release-Datei; ohne
   JavaScript gilt das Design des Systems, mit ihm die letzte Wahl. */
(function () {
  'use strict';

  var wurzel = document.documentElement;

  function gespeichertesDesign() {
    try {
      return localStorage.getItem('design');
    } catch (fehler) {
      return null;
    }
  }

  function merkeDesign(wert) {
    try {
      localStorage.setItem('design', wert);
    } catch (fehler) {
      /* privater Modus: dann eben nur für diesen Aufruf */
    }
  }

  var gemerkt = gespeichertesDesign();
  if (gemerkt === 'hell') wurzel.setAttribute('data-theme', 'light');
  if (gemerkt === 'dunkel') wurzel.setAttribute('data-theme', 'dark');
  if (!wurzel.getAttribute('data-theme')) wurzel.setAttribute('data-theme', 'light');

  var thema = document.getElementById('thema');
  if (!thema) return;

  thema.addEventListener('click', function () {
    var jetztDunkel = wurzel.getAttribute('data-theme')
      ? wurzel.getAttribute('data-theme') === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches;
    var neu = jetztDunkel ? 'light' : 'dark';
    wurzel.setAttribute('data-theme', neu);
    merkeDesign(neu === 'dark' ? 'dunkel' : 'hell');
  });
})();
