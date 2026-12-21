/**
 * Seitendarstellung. Server-gerendert, kein Frontend-Bundle: die Seite besteht
 * aus HTML und zwei CSS-Dateien. Erkennung, Auswahl der Knöpfe und Versionen
 * sind beim ersten Byte schon entschieden, es gibt keinen Aufblitzer und
 * nichts nachzuladen.
 */

import { statSync } from 'node:fs';
import path from 'node:path';
import { releasesUrl, type KatalogEintrag } from './katalog.js';
import { angebote, type Angebot, type Stand } from './releases.js';
import { systemText, type System } from './geraet.js';

export type Zeile = { eintrag: KatalogEintrag; stand: Stand };

const ZEIT = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

const UHRZEIT = new Intl.DateTimeFormat('de-DE', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

const ICON_ORDNER = path.join(process.cwd(), 'public', 'icons');

/**
 * Symbol-URL mit Inhaltsstempel (`?v=<mtime><größe>`). Ohne den Stempel liefert
 * Cloudflare das Bild eine Woche aus dem Rand-Cache — so blieb nach dem Umbau
 * des Meal Planners dessen altes Symbol stehen, obwohl die Datei schon neu war.
 */
function symbolUrl(slug: string): string {
  /*
   * WebP statt PNG: 104 px genügen für die 52-px-Kachel (2× für scharfe
   * Bildschirme). Die acht Symbole wiegen so zusammen 18 KB statt 128 KB.
   * Fehlt das WebP, greift das alte PNG.
   */
  for (const endung of ['webp', 'png']) {
    try {
      const stand = statSync(path.join(ICON_ORDNER, `${slug}.${endung}`));
      return `/icons/${slug}.${endung}?v=${Math.floor(stand.mtimeMs).toString(36)}${stand.size.toString(36)}`;
    } catch {
      continue;
    }
  }
  return `/icons/${slug}.png`;
}

/**
 * Eigene Datei der Seite mit Inhaltsstempel — gleicher Grund wie bei den
 * App-Symbolen: sonst liefert der Rand-Cache das alte Logo wochenlang weiter.
 */
function dateiUrl(name: string): string {
  try {
    const stand = statSync(path.join(process.cwd(), 'public', name));
    return `/${name}?v=${Math.floor(stand.mtimeMs).toString(36)}${stand.size.toString(36)}`;
  } catch {
    return `/${name}`;
  }
}

function esc(wert: string): string {
  return wert
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 2,1 MB — deutsches Komma, eine Nachkommastelle. */
export function groesseInText(bytes: number): string {
  if (!bytes) return 'unbekannte Größe';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function datumInText(iso: string | null): string {
  if (!iso) return '';
  const datum = new Date(iso);
  return Number.isNaN(datum.getTime()) ? '' : ZEIT.format(datum);
}

/** Welche Datei bekommt welchen Knopf? Leer, wenn das System nicht versorgt wird. */
export function angeboteFuer(stand: Stand, system: System): Angebot[] {
  if (stand.quelle !== 'github' && stand.quelle !== 'zwischenspeicher') return [];
  return angebote(stand.dateien, system);
}

function knopf(angebot: Angebot, appName: string): string {
  const stil = angebot.art === 'apk' ? 'btn--primar' : 'btn--zweit';
  return `<a class="btn ${stil} app-karte__knopf" href="${esc(angebot.datei.url)}" download
        aria-label="${esc(`${angebot.titel} für ${appName}, ${groesseInText(angebot.datei.groesse)}`)}">${esc(
          angebot.titel,
        )}<span class="app-karte__knopf-meta">${esc(
          groesseInText(angebot.datei.groesse),
        )}</span></a>`;
}

function verfuegbareSysteme(stand: Stand): string {
  const teile: string[] = [];
  if (stand.dateien.some((d) => d.art === 'apk')) teile.push('Android');
  if (stand.dateien.some((d) => d.art !== 'apk')) teile.push('Windows');
  return teile.join(' und ');
}

function karte(zeile: Zeile, angebotListe: Angebot[]): string {
  const { eintrag, stand } = zeile;

  const meta: string[] = [];
  if (stand.version) meta.push(`Version ${stand.version}`);
  const datum = datumInText(stand.veroeffentlicht);
  if (datum) meta.push(datum);

  let hinweis = '';
  if (stand.quelle === 'kein-release') {
    hinweis = `<p class="app-karte__hinweis">Noch kein Release. <a href="${esc(
      releasesUrl(eintrag.repo),
    )}" rel="noopener">Auf GitHub ansehen</a></p>`;
  } else if (stand.quelle === 'nicht-erreichbar') {
    hinweis = `<p class="app-karte__hinweis">Release-Daten gerade nicht erreichbar. <a href="${esc(
      releasesUrl(eintrag.repo),
    )}" rel="noopener">Direkt zu GitHub</a></p>`;
  } else if (angebotListe.length === 0 && stand.quelle === 'github') {
    hinweis = `<p class="app-karte__hinweis">Für dieses System gibt es keine Datei. Verfügbar: ${esc(
      verfuegbareSysteme(stand),
    )}</p>`;
  }

  return `<li class="karte app-karte" style="--ton:${eintrag.ton}">
      <div class="app-karte__kopf">
        <img class="app-karte__symbol" src="${esc(symbolUrl(eintrag.slug))}" alt="" width="52" height="52" loading="lazy" decoding="async">
        <div class="app-karte__text">
          <h2 class="app-karte__titel">${esc(eintrag.name)}</h2>
          <p class="app-karte__zweck">${esc(eintrag.zweck)}</p>
          ${meta.length ? `<p class="app-karte__meta">${esc(meta.join(' · '))}</p>` : ''}
        </div>
      </div>
      ${hinweis}
      ${
        angebotListe.length
          ? `<div class="app-karte__knoepfe">${angebotListe
              .map((a) => knopf(a, eintrag.name))
              .join('')}</div>`
          : ''
      }
    </li>`;
}

export type SeitenDaten = {
  system: System;
  zeilen: Zeile[];
  /** Zeitpunkt der jüngsten GitHub-Antwort, null wenn nie eine kam. */
  standZeit: number | null;
  version: string;
};

export function seiteHtml(daten: SeitenDaten): string {
  const { system, zeilen, standZeit, version } = daten;
  const text = systemText(system);
  const unterstuetzt = system !== 'andere';

  const mitAngebot = zeilen.map((zeile) => ({ zeile, angebote: angeboteFuer(zeile.stand, system) }));
  const karten = mitAngebot.map(({ zeile, angebote: liste }) => karte(zeile, liste)).join('\n      ');

  const stale = zeilen.some((z) => z.stand.quelle === 'zwischenspeicher');
  const standText = standZeit
    ? `Versionen aus den GitHub-Releases, Stand ${UHRZEIT.format(new Date(standZeit))} Uhr`
    : 'Versionen konnten noch nicht von GitHub geladen werden';

  const keinSystem = unterstuetzt
    ? ''
    : `<div class="hinweis" role="status">
      <strong>Kein Download für dieses System.</strong> Die Apps gibt es für Windows und Android.
      <a href="?system=windows">Windows-Downloads anzeigen</a>
    </div>`;

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>(function(){try{var d=localStorage.getItem("design");document.documentElement.setAttribute("data-theme",d==="dunkel"?"dark":"light");}catch(e){document.documentElement.setAttribute("data-theme","light");}})();</script>
<title>${esc(text.titel)} · Downloads</title>
<meta name="description" content="Alle Apps als APK oder Windows-Download, immer die aktuelle Version aus den GitHub-Releases.">
<meta name="theme-color" content="#fbfaff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14121a" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<link rel="icon" href="${dateiUrl('icon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${dateiUrl('apfel-symbol.png')}">
<link rel="stylesheet" href="/tokens.css?v=${esc(version)}">
<link rel="stylesheet" href="/ui.css?v=${esc(version)}">
<link rel="stylesheet" href="/style.css?v=${esc(version)}">
<script src="/app.js?v=${esc(version)}" defer></script>
</head>
<body class="app">
<header class="kopf">
  <span class="kopf__marke"><img src="${dateiUrl('icon.svg')}" alt="" width="24" height="24">Downloads</span>
  <div class="kopf__aktionen">
    <button class="btn btn--leise btn--icon" id="thema" type="button" aria-label="Helles oder dunkles Design umschalten" title="Design wechseln">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2"></circle>
        <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"></path>
      </svg>
    </button>
  </div>
</header>
<main class="inhalt">
  <div class="seite__kopf">
    <h1>${esc(text.titel)}</h1>
    <p class="seite__unterzeile">${esc(text.unterzeile)}</p>
  </div>
  ${keinSystem}
  ${
    stale
      ? '<p class="hinweis hinweis--leise">GitHub antwortet gerade nicht. Die Knöpfe zeigen den zuletzt bekannten Stand.</p>'
      : ''
  }
  <ul class="apps">
      ${karten}
  </ul>
  <p class="fussnote">
    ${esc(standText)}. Jede Datei liegt im jeweiligen Release auf
    <a href="https://github.com/Sarkei" rel="noopener">github.com/Sarkei</a> ·
    <a href="${system === 'windows' ? '?system=android' : '?system=windows'}">${
      system === 'windows' ? 'Ich sitze am Handy' : 'Ich sitze am PC'
    }</a>
  </p>
</main>
</body>
</html>`;
}
