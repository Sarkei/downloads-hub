import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seiteHtml, datumInText, groesseInText } from '../server/seite.js';
import { baueStand, type Stand } from '../server/releases.js';
import type { KatalogEintrag } from '../server/katalog.js';
import type { System } from '../server/geraet.js';

const EINTRAG: KatalogEintrag = {
  slug: 'fitness-tracker',
  repo: 'fitness-tracker',
  name: 'Fitness Tracker',
  zweck: 'Training und Ernährung',
  ton: 45,
};

const ZWEITER: KatalogEintrag = {
  slug: 'score',
  repo: 'score',
  name: 'ScoreTab',
  zweck: 'Punktezähler',
  ton: 320,
};

function standFuer(eintrag: KatalogEintrag): Stand {
  const suffix = eintrag.repo;
  return baueStand(
    {
      tag_name: 'v1.2.3',
      published_at: '2026-12-11T06:12:00Z',
      assets: [
        { name: `App-${suffix}.apk`, browser_download_url: `https://x/${suffix}.apk`, size: 2_000_000 },
        { name: `App-Setup-${suffix}.exe`, browser_download_url: `https://x/${suffix}-setup.exe`, size: 80_000_000 },
        {
          name: `App-Portable-${suffix}.exe`,
          browser_download_url: `https://x/${suffix}-portable.exe`,
          size: 79_000_000,
        },
      ],
    },
    1_700_000_000_000,
  );
}

function html(system: System, zeilen = [EINTRAG, ZWEITER]): string {
  return seiteHtml({
    system,
    zeilen: zeilen.map((eintrag) => ({ eintrag, stand: standFuer(eintrag) })),
    standZeit: 1_700_000_000_000,
    version: '1.0.0',
  });
}

test('Android: nur APK-Knöpfe, keine Windows-Dateien', () => {
  const seite = html('android');
  assert.match(seite, /APK herunterladen/);
  assert.match(seite, /https:\/\/x\/fitness-tracker\.apk/);
  assert.doesNotMatch(seite, /\.exe/);
  assert.match(seite, /Erkannt: Android/);
});

test('Windows: Installer und Portable, keine APK', () => {
  const seite = html('windows');
  assert.match(seite, /Installer/);
  assert.match(seite, /Portable/);
  assert.match(seite, /https:\/\/x\/score-setup\.exe/);
  assert.doesNotMatch(seite, /\.apk/);
  assert.match(seite, /Erkannt: Windows/);
});

test('anderes System: kein einziger Download-Knopf, aber Hinweis', () => {
  const seite = html('andere');
  // Kein Verweis auf eine Release-Datei, kein Auswahlkästchen — nur der Themenschalter oben hat eine btn-Klasse.
  assert.doesNotMatch(seite, /href="https:\/\/x\//);
  assert.doesNotMatch(seite, /class="wahl"/);
  assert.doesNotMatch(seite, /Herunterladen/);
  assert.match(seite, /Kein Download für dieses System/);
  assert.match(seite, /Windows-Downloads anzeigen/);
});

test('ohne Abfrage (anderes System) wird kein Fehler behauptet', () => {
  const seite = seiteHtml({
    system: 'andere',
    zeilen: [
      {
        eintrag: EINTRAG,
        stand: {
          version: null,
          veroeffentlicht: null,
          dateien: [],
          quelle: 'nicht-abgefragt',
          geholt: null,
        },
      },
    ],
    standZeit: null,
    version: '1.0.0',
  });
  assert.doesNotMatch(seite, /nicht erreichbar/);
  assert.doesNotMatch(seite, /kein Release/);
  assert.doesNotMatch(seite, /Für dieses System gibt es keine Datei/);
});

test('Version, Datum und Symbol stehen an der Karte', () => {
  const seite = html('android');
  assert.match(seite, /Version 1\.2\.3/);
  assert.match(seite, /11\.12\.2026/);
  assert.match(seite, /\/icons\/fitness-tracker\.webp\?v=[0-9a-z]+/);
});

test('keine Mehrfachauswahl: kein Kästchen, keine Leiste, kein Sammel-Knopf', () => {
  const seite = html('windows');
  assert.doesNotMatch(seite, /type="checkbox"/);
  assert.doesNotMatch(seite, /id="alle"/);
  assert.doesNotMatch(seite, /id="start"/);
  assert.doesNotMatch(seite, /class="leiste"/);
  assert.doesNotMatch(seite, /gewählt/);
});

test('jede App hat ihren eigenen Download-Knopf', () => {
  const seite = html('android');
  const knoepfe = seite.match(/class="btn btn--primar app-karte__knopf"/g) ?? [];
  assert.equal(knoepfe.length, 2);
  assert.match(seite, /https:\/\/x\/fitness-tracker\.apk/);
  assert.match(seite, /https:\/\/x\/score\.apk/);
});

test('nicht erreichbare Release-Daten werden nicht als Download verkauft', () => {
  const kaputt: Stand = {
    version: null,
    veroeffentlicht: null,
    dateien: [],
    quelle: 'nicht-erreichbar',
    geholt: null,
  };
  const seite = seiteHtml({
    system: 'android',
    zeilen: [{ eintrag: EINTRAG, stand: kaputt }],
    standZeit: null,
    version: '1.0.0',
  });
  assert.match(seite, /Release-Daten gerade nicht erreichbar/);
  assert.doesNotMatch(seite, /APK herunterladen/);
});

test('Namen werden maskiert', () => {
  const boese: KatalogEintrag = {
    slug: 'score',
    repo: 'score',
    name: '<b>Score</b>',
    zweck: 'x',
    ton: 1,
  };
  const seite = seiteHtml({
    system: 'andere',
    zeilen: [{ eintrag: boese, stand: standFuer(boese) }],
    standZeit: null,
    version: '1.0.0',
  });
  assert.doesNotMatch(seite, /<b>Score<\/b>/);
  assert.match(seite, /&lt;b&gt;Score&lt;\/b&gt;/);
});

test('Größen und Datum in deutschem Format', () => {
  assert.equal(groesseInText(2_118_041), '2,0 MB');
  assert.equal(groesseInText(1536), '2 KB');
  assert.equal(groesseInText(0), 'unbekannte Größe');
  assert.equal(datumInText('2026-12-11T06:12:00Z'), '11.12.2026');
  assert.equal(datumInText(null), '');
  assert.equal(datumInText('kein-datum'), '');
});

test('Designinitialisierung ist CSP-konform und lädt vor den Styles', () => {
  const seite = html('windows');
  assert.doesNotMatch(seite, /<script(?![^>]*\bsrc=)[^>]*>/);
  assert.match(seite, /<script src="\/theme-init\.js\?v=1\.0\.0"><\/script>/);
  assert.ok(seite.indexOf('/theme-init.js') < seite.indexOf('/tokens.css'));
  assert.match(seite, /<script src="\/app\.js\?v=1\.0\.0" defer><\/script>/);
});
