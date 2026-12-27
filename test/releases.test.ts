import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angebote, baueStand, bedingtErlaubt, klassifiziere } from '../server/releases.js';

test('Dateinamen werden dem richtigen Weg zugeordnet', () => {
  assert.equal(klassifiziere('Fitness-4.4.8.apk'), 'apk');
  assert.equal(klassifiziere('apk-score.apk'), 'apk');
  assert.equal(klassifiziere('Fitness-Setup-4.4.8.exe'), 'setup');
  assert.equal(klassifiziere('Fitness-Portable-4.4.8.exe'), 'portable');
  assert.equal(klassifiziere('VRTX-Tracker-1.2.0-portable.zip'), 'portable');
  assert.equal(klassifiziere('VRTX-Tracker-1.2.0_PORTABLE.ZIP'), 'portable');
  assert.equal(klassifiziere('ScoreTab-Setup-1.0.2.EXE'), 'setup');
  assert.equal(klassifiziere('Tool.exe'), 'exe');
  assert.equal(klassifiziere('latest.yml'), null);
  assert.equal(klassifiziere('latest.json'), null);
  assert.equal(klassifiziere('app.zip'), null);
});

test('Release-Antwort wird zu Version, Datum und Dateien', () => {
  const stand = baueStand(
    {
      tag_name: 'v4.4.8',
      published_at: '2026-12-11T06:12:00Z',
      assets: [
        { name: 'Fitness-4.4.8.apk', browser_download_url: 'https://x/apk', size: 2_118_041 },
        { name: 'Fitness-Setup-4.4.8.exe', browser_download_url: 'https://x/setup', size: 81_797_803 },
        { name: 'Fitness-Portable-4.4.8.exe', browser_download_url: 'https://x/port', size: 81_566_202 },
        { name: 'latest.yml', browser_download_url: 'https://x/yml', size: 300 },
        { name: 'ohne-url.exe' },
      ],
    },
    123,
  );

  assert.equal(stand.version, '4.4.8');
  assert.equal(stand.veroeffentlicht, '2026-12-11T06:12:00Z');
  assert.equal(stand.quelle, 'github');
  assert.equal(stand.geholt, 123);
  assert.equal(stand.dateien.length, 3);
});

test('Android bekommt genau eine APK, Windows Installer und Portable', () => {
  const stand = baueStand({
    tag_name: 'v1.0.0',
    assets: [
      { name: 'App-1.0.0.apk', browser_download_url: 'https://x/apk', size: 1_200_000 },
      { name: 'App-Setup-1.0.0.exe', browser_download_url: 'https://x/setup', size: 80_000_000 },
      { name: 'App-Portable-1.0.0.exe', browser_download_url: 'https://x/port', size: 79_000_000 },
    ],
  });

  const android = angebote(stand.dateien, 'android');
  assert.equal(android.length, 1);
  assert.equal(android[0]!.art, 'apk');
  assert.equal(android[0]!.datei.url, 'https://x/apk');

  const windows = angebote(stand.dateien, 'windows');
  assert.deepEqual(
    windows.map((a) => a.titel),
    ['Installer', 'Portable'],
  );

  assert.deepEqual(angebote(stand.dateien, 'andere'), []);
});

test('portable ZIP wird neben Setup für Windows angeboten', () => {
  const stand = baueStand({
    tag_name: 'v1.2.0',
    assets: [
      { name: 'VRTX-Tracker-1.2.0.apk', browser_download_url: 'https://x/vrtx.apk', size: 85_000_000 },
      { name: 'VRTX-Tracker-Setup-1.2.0.exe', browser_download_url: 'https://x/vrtx-setup.exe', size: 12_000_000 },
      { name: 'VRTX-Tracker-1.2.0-portable.zip', browser_download_url: 'https://x/vrtx-portable.zip', size: 40_000_000 },
      { name: 'source.zip', browser_download_url: 'https://x/source.zip', size: 100 },
    ],
  });

  assert.equal(stand.dateien.length, 3);
  const windows = angebote(stand.dateien, 'windows');
  assert.deepEqual(windows.map((a) => a.titel), ['Installer', 'Portable']);
  assert.equal(windows[1]!.datei.url, 'https://x/vrtx-portable.zip');
  assert.deepEqual(angebote(stand.dateien, 'andere'), []);
});

test('Windows ohne Setup faellt auf die einfache EXE zurueck', () => {
  const dateien = [
    { art: 'exe' as const, name: 'Tool.exe', url: 'https://x/tool', groesse: 1000 },
  ];
  const windows = angebote(dateien, 'windows');
  assert.equal(windows.length, 1);
  assert.equal(windows[0]!.titel, 'Programm');
});

test('nur-APK-Release bietet Windows nichts an', () => {
  const dateien = [{ art: 'apk' as const, name: 'A.apk', url: 'https://x/a', groesse: 10 }];
  assert.deepEqual(angebote(dateien, 'windows'), []);
});

test('Release ohne passende Dateien gilt als kein Release', () => {
  const stand = baueStand({ tag_name: 'v0.1.0', assets: [{ name: 'notes.txt' }] });
  assert.equal(stand.quelle, 'kein-release');
  assert.equal(stand.version, '0.1.0');
});

test('bedingte Anfrage endet, damit eine nachgereichte APK sichtbar wird', () => {
  const jetzt = 1_000_000_000;
  const stand = baueStand({ tag_name: 'v1.0.0', assets: [{ name: 'A-Setup-1.0.0.exe' }] });
  const mitEtag = { etag: 'W/"abc"', stand, geholt: jetzt, voll: jetzt };

  assert.equal(bedingtErlaubt(mitEtag, jetzt + 60_000), true);
  assert.equal(bedingtErlaubt(mitEtag, jetzt + 31 * 60_000), false);
  assert.equal(bedingtErlaubt({ ...mitEtag, etag: null }, jetzt), false);
  assert.equal(bedingtErlaubt(undefined, jetzt), false);
});

test('alter Zwischenspeicher ohne Vollabruf holt beim naechsten Mal vollstaendig', () => {
  const jetzt = 1_000_000_000;
  const stand = baueStand({ tag_name: 'v1.0.0', assets: [] });
  assert.equal(bedingtErlaubt({ etag: 'W/"abc"', stand, geholt: jetzt, voll: 0 }, jetzt), false);
});
