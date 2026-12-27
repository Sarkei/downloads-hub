import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const CODE = readFileSync(new URL('../public/theme-init.js', import.meta.url), 'utf8');

function initialisiertesTheme(gespeichert: string | null, zugriffBlockiert = false): string {
  let theme = '';
  runInNewContext(CODE, {
    localStorage: {
      getItem: (_schluessel: string) => {
        if (zugriffBlockiert) throw new Error('Zugriff blockiert');
        return gespeichert;
      },
    },
    document: {
      documentElement: {
        setAttribute: (name: string, wert: string) => {
          assert.equal(name, 'data-theme');
          theme = wert;
        },
      },
    },
  });
  return theme;
}

test('Theme-Init übernimmt die gespeicherte dunkle Wahl', () => {
  assert.equal(initialisiertesTheme('dunkel'), 'dark');
});

test('Theme-Init verwendet helle Standardwahl', () => {
  assert.equal(initialisiertesTheme('hell'), 'light');
  assert.equal(initialisiertesTheme(null), 'light');
  assert.equal(initialisiertesTheme('unbekannt'), 'light');
});

test('Theme-Init fällt bei blockiertem localStorage auf hell zurück', () => {
  assert.equal(initialisiertesTheme(null, true), 'light');
});
