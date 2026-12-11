/* Downloads — Auswahl und Sammel-Download.
   Ohne JavaScript funktioniert jeder einzelne Knopf weiterhin; gesammelt wird
   nur, was diese Datei zusätzlich kann. */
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

  var thema = document.getElementById('thema');
  if (thema) {
    thema.addEventListener('click', function () {
      var jetztDunkel = wurzel.getAttribute('data-theme')
        ? wurzel.getAttribute('data-theme') === 'dark'
        : window.matchMedia('(prefers-color-scheme: dark)').matches;
      var neu = jetztDunkel ? 'light' : 'dark';
      wurzel.setAttribute('data-theme', neu);
      merkeDesign(neu === 'dark' ? 'dunkel' : 'hell');
    });
  }

  var alle = document.getElementById('alle');
  var start = document.getElementById('start');
  var zaehler = document.getElementById('zaehler');
  var wahlen = Array.prototype.slice.call(document.querySelectorAll('.wahl'));

  if (!start || !zaehler) return;

  function gewaehlt() {
    return wahlen.filter(function (kasten) {
      return kasten.checked;
    });
  }

  function aktualisiere() {
    var anzahl = gewaehlt().length;
    zaehler.textContent = anzahl + ' von ' + wahlen.length + ' gewählt';
    start.disabled = anzahl === 0;
    start.textContent = anzahl > 1 ? anzahl + ' herunterladen' : 'Herunterladen';
    if (alle) {
      alle.checked = anzahl === wahlen.length && anzahl > 0;
      alle.indeterminate = anzahl > 0 && anzahl < wahlen.length;
    }
  }

  wahlen.forEach(function (kasten) {
    kasten.addEventListener('change', aktualisiere);
  });

  if (alle) {
    alle.addEventListener('change', function () {
      wahlen.forEach(function (kasten) {
        kasten.checked = alle.checked;
      });
      aktualisiere();
    });
  }

  function starteDownload(url) {
    var anker = document.createElement('a');
    anker.href = url;
    anker.download = '';
    anker.rel = 'noopener';
    document.body.appendChild(anker);
    anker.click();
    anker.remove();
  }

  start.addEventListener('click', function () {
    var ziele = gewaehlt();
    if (ziele.length === 0) return;

    start.disabled = true;
    var index = 0;

    function weiter() {
      if (index >= ziele.length) {
        zaehler.textContent = ziele.length + ' gestartet';
        start.disabled = false;
        window.setTimeout(aktualisiere, 5000);
        return;
      }
      var ziel = ziele[index++];
      starteDownload(ziel.getAttribute('data-url'));
      zaehler.textContent = index + ' von ' + ziele.length + ' gestartet';
      /* Abstand, sonst blockt der Browser alles nach dem ersten Download. */
      window.setTimeout(weiter, 1200);
    }

    weiter();
  });

  aktualisiere();
})();
