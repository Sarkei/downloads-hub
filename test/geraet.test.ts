import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ausParameter, erkenneSystem } from '../server/geraet.js';

const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 16; Pixel 10 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
const WINDOWS_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const LINUX_UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';

test('Android wird als android erkannt', () => {
  assert.equal(erkenneSystem(ANDROID_UA), 'android');
});

test('Windows wird als windows erkannt', () => {
  assert.equal(erkenneSystem(WINDOWS_UA), 'windows');
});

test('alles andere bekommt keine Downloads', () => {
  assert.equal(erkenneSystem(IPHONE_UA), 'andere');
  assert.equal(erkenneSystem(LINUX_UA), 'andere');
  assert.equal(erkenneSystem('curl/8.5.0'), 'andere');
  assert.equal(erkenneSystem(''), 'andere');
  assert.equal(erkenneSystem(undefined), 'andere');
});

test('Android schlaegt Windows, falls beides im User-Agent steht', () => {
  assert.equal(erkenneSystem('Mozilla/5.0 (Linux; Android 16) Windows NT 10.0'), 'android');
});

test('?system= ueberschreibt die Erkennung, Unfug wird ignoriert', () => {
  assert.equal(ausParameter('windows'), 'windows');
  assert.equal(ausParameter('android'), 'android');
  assert.equal(ausParameter('andere'), 'andere');
  assert.equal(ausParameter('macos'), null);
  assert.equal(ausParameter(undefined), null);
  assert.equal(ausParameter(['android', 'windows']), null);
});
