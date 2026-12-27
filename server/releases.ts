/**
 * Release-Abruf bei GitHub.
 *
 * Warum über die API und nicht über feste Linktexte: die Dateinamen ändern sich
 * mit jeder Version (Fitness-4.4.8.apk, Fitness-4.4.7.apk …). Die Seite liest
 * deshalb `/repos/<owner>/<repo>/releases/latest` und baut die Links aus dem,
 * was dort wirklich liegt. Damit zeigt jeder Knopf immer auf das neueste Release,
 * ohne dass jemand Dateinamen pflegen muss.
 *
 * Zwischenspeicher: 10 Minuten frisch, danach eine bedingte Anfrage (ETag).
 * Ein 304 kostet kein Rate-Limit, darf den Stand aber nicht einfrieren: die CI
 * haengt die APK erst Minuten nach dem Anlegen des Releases an, und dabei
 * aendert sich der ETag des Releases nicht immer. Deshalb wird spaetestens nach
 * VOLL_ABSTAND ohne ETag neu geholt. Ist GitHub nicht erreichbar oder drosselt es,
 * wird der letzte Stand ausgeliefert (auf Platte in DATA_DIR/cache.json) statt
 * einer leeren Seite.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { GITHUB_OWNER, type KatalogEintrag } from './katalog.js';

export type Art = 'apk' | 'setup' | 'portable' | 'exe';

export type Datei = {
  art: Art;
  name: string;
  url: string;
  groesse: number;
};

export type Quelle =
  | 'github'
  | 'zwischenspeicher'
  | 'kein-release'
  | 'nicht-erreichbar'
  /** Nicht abgefragt, weil das System ohnehin keine Datei bekommt. */
  | 'nicht-abgefragt';

export type Stand = {
  version: string | null;
  veroeffentlicht: string | null;
  dateien: Datei[];
  quelle: Quelle;
  /** Zeitpunkt, zu dem die Daten wirklich von GitHub kamen. */
  geholt: number | null;
};

export type Angebot = { art: Art; titel: string; datei: Datei };

const TTL = Number(process.env.CACHE_TTL_MS ?? 10 * 60 * 1000);
/** Abstand, nach dem auch mit ETag wieder vollstaendig geholt wird. */
const VOLL_ABSTAND = Number(process.env.VOLL_ABRUF_MS ?? 30 * 60 * 1000);
const DATEN_VERZEICHNIS = process.env.DATA_DIR ?? 'data';
const CACHE_DATEI = path.join(DATEN_VERZEICHNIS, 'cache.json');
const VERSION = process.env.APP_VERSION ?? '0.0.0-dev';

type RohesAsset = { name?: string; browser_download_url?: string; size?: number };
type RohesRelease = {
  tag_name?: string;
  published_at?: string | null;
  assets?: RohesAsset[];
};

/** `geholt`: letzte Antwort ueberhaupt, `voll`: letzter Abruf mit 200 (traegt den ETag). */
type Gespeichert = { etag: string | null; stand: Stand; geholt: number; voll: number };

const speicher = new Map<string, Gespeichert>();
let geladen = false;
let schreibUhr: ReturnType<typeof setTimeout> | null = null;

/** Ordnet einen Dateinamen einem Installationsweg zu. Unbekanntes fällt raus. */
export function klassifiziere(name: string): Art | null {
  const klein = name.toLowerCase();
  if (klein.endsWith('.apk')) return 'apk';
  if (klein.endsWith('.zip') && klein.includes('portable')) return 'portable';
  if (!klein.endsWith('.exe')) return null;
  if (klein.includes('portable')) return 'portable';
  if (klein.includes('setup') || klein.includes('installer') || klein.includes('install')) {
    return 'setup';
  }
  return 'exe';
}

/** Baut aus einer GitHub-Release-Antwort den Stand für die Seite. */
export function baueStand(roh: RohesRelease, geholt: number | null = null): Stand {
  const dateien: Datei[] = [];
  for (const asset of roh.assets ?? []) {
    const name = asset.name;
    const url = asset.browser_download_url;
    if (!name || !url) continue;
    const art = klassifiziere(name);
    if (!art) continue;
    dateien.push({ art, name, url, groesse: asset.size ?? 0 });
  }
  const tag = roh.tag_name ?? null;
  return {
    version: tag ? tag.replace(/^v/, '') : null,
    veroeffentlicht: roh.published_at ?? null,
    dateien,
    quelle: dateien.length > 0 ? 'github' : 'kein-release',
    geholt,
  };
}

/**
 * Welche Datei bekommt welchen Knopf? Android nur APK, Windows Installer und
 * Portable, alles andere nichts.
 */
export function angebote(dateien: Datei[], system: 'android' | 'windows' | 'andere'): Angebot[] {
  if (system === 'android') {
    const apks = dateien.filter((d) => d.art === 'apk').sort((a, b) => b.groesse - a.groesse);
    return apks.length ? [{ art: 'apk', titel: 'APK herunterladen', datei: apks[0]! }] : [];
  }
  if (system === 'windows') {
    const liste: Angebot[] = [];
    const setup = dateien.find((d) => d.art === 'setup');
    const portable = dateien.find((d) => d.art === 'portable');
    const unklar = dateien.find((d) => d.art === 'exe');
    if (setup) liste.push({ art: 'setup', titel: 'Installer', datei: setup });
    if (portable) liste.push({ art: 'portable', titel: 'Portable', datei: portable });
    if (!setup && !portable && unklar) {
      liste.push({ art: 'exe', titel: 'Programm', datei: unklar });
    }
    return liste;
  }
  return [];
}

async function lade(): Promise<void> {
  if (geladen) return;
  geladen = true;
  try {
    const roh = JSON.parse(await fs.readFile(CACHE_DATEI, 'utf8')) as Record<string, Gespeichert>;
    for (const [slug, eintrag] of Object.entries(roh)) {
      if (!eintrag?.stand) continue;
      speicher.set(slug, {
        etag: eintrag.etag ?? null,
        stand: eintrag.stand,
        geholt: eintrag.geholt ?? 0,
        voll: eintrag.voll ?? 0,
      });
    }
  } catch {
    // Erster Start ohne Zwischenspeicher ist kein Fehler.
  }
}

function planeSchreiben(): void {
  if (schreibUhr) return;
  schreibUhr = setTimeout(() => {
    schreibUhr = null;
    const inhalt = JSON.stringify(Object.fromEntries(speicher));
    void fs
      .mkdir(DATEN_VERZEICHNIS, { recursive: true })
      .then(() => fs.writeFile(`${CACHE_DATEI}.tmp`, inhalt))
      .then(() => fs.rename(`${CACHE_DATEI}.tmp`, CACHE_DATEI))
      .catch((fehler: unknown) => {
        console.warn(`[releases] Zwischenspeicher nicht schreibbar: ${String(fehler)}`);
      });
  }, 2_000);
  schreibUhr.unref?.();
}

/**
 * Darf bedingt gefragt werden? Nur solange der letzte vollstaendige Abruf nicht
 * zu lange her ist — sonst bliebe eine nachgereichte Datei (die APK kommt erst
 * Minuten nach dem Release) unsichtbar.
 */
export function bedingtErlaubt(
  vorhanden: Gespeichert | undefined,
  jetzt: number,
  abstand = VOLL_ABSTAND,
): boolean {
  if (!vorhanden?.etag) return false;
  return jetzt - vorhanden.voll < abstand;
}

/** Holt den Stand eines Repos, mit Zwischenspeicher und Rueckfall. */
export async function holeStand(eintrag: KatalogEintrag): Promise<Stand> {
  await lade();
  const jetzt = Date.now();
  const vorhanden = speicher.get(eintrag.slug);
  if (vorhanden && jetzt - vorhanden.geholt < TTL) return vorhanden.stand;

  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${eintrag.repo}/releases/latest`;
  const kopf: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'user-agent': `downloads-hub/${VERSION}`,
    'x-github-api-version': '2022-11-28',
  };
  if (vorhanden?.etag && bedingtErlaubt(vorhanden, jetzt)) kopf['if-none-match'] = vorhanden.etag;

  try {
    const antwort = await fetch(url, { headers: kopf, signal: AbortSignal.timeout(8_000) });
    if (antwort.status === 304 && vorhanden) {
      vorhanden.geholt = jetzt;
      planeSchreiben();
      return vorhanden.stand;
    }
    if (antwort.status === 404) {
      const leer: Stand = {
        version: null,
        veroeffentlicht: null,
        dateien: [],
        quelle: 'kein-release',
        geholt: jetzt,
      };
      speicher.set(eintrag.slug, { etag: null, stand: leer, geholt: jetzt, voll: jetzt });
      planeSchreiben();
      return leer;
    }
    if (!antwort.ok) throw new Error(`GitHub antwortete ${antwort.status}`);
    const roh = (await antwort.json()) as RohesRelease;
    const stand = baueStand(roh, jetzt);
    speicher.set(eintrag.slug, {
      etag: antwort.headers.get('etag'),
      stand,
      geholt: jetzt,
      voll: jetzt,
    });
    planeSchreiben();
    return stand;
  } catch (fehler) {
    const grund = fehler instanceof Error ? fehler.message : String(fehler);
    console.warn(`[releases] ${eintrag.slug}: ${grund}`);
    if (vorhanden) return { ...vorhanden.stand, quelle: 'zwischenspeicher' };
    return {
      version: null,
      veroeffentlicht: null,
      dateien: [],
      quelle: 'nicht-erreichbar',
      geholt: null,
    };
  }
}

/** Alle Repos parallel. Acht Anfragen, alle unabhängig voneinander. */
export async function holeAlle(liste: KatalogEintrag[]): Promise<Map<string, Stand>> {
  const ergebnisse = await Promise.all(
    liste.map(async (eintrag) => [eintrag.slug, await holeStand(eintrag)] as const),
  );
  return new Map(ergebnisse);
}
