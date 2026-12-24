/**
 * Katalog: welche Apps es gibt und wo ihre Releases liegen.
 *
 * Eine Zeile pro App. Neue App: Eintrag ergänzen, Symbol nach public/icons/<slug>.png
 * legen (scripts/symbole-holen.sh), fertig. Die Versionen kommen nicht von hier,
 * sondern immer live aus den GitHub-Releases des jeweiligen Repos.
 */

export type KatalogEintrag = {
  /** Kurzname, bestimmt Symbol-Datei und API-Pfad. */
  slug: string;
  /** GitHub-Repo unter Sarkei/, z. B. "fitness-tracker". */
  repo: string;
  name: string;
  /** Ein Satz, was die App tut. */
  zweck: string;
  /** OKLCH-Farbton der Kante, damit jede App ihre Farbe behält. */
  ton: number;
};

export const KATALOG: KatalogEintrag[] = [
  {
    slug: 'fitness-tracker',
    repo: 'fitness-tracker',
    name: 'Fitness Tracker',
    zweck: 'Training, Ernährung, Schlaf und Tagesform',
    ton: 45,
  },
  {
    slug: 'icehockey',
    repo: 'icehockey',
    name: 'Eishockey',
    zweck: 'Spielplan, Tabelle und Live-Ergebnisse der Starbulls',
    ton: 245,
  },
  {
    slug: 'meal-planner',
    repo: 'meal-planner',
    name: 'Meal Planner',
    zweck: 'Wochenplan, Rezepte und Einkaufsliste',
    ton: 150,
  },
  {
    slug: 'tankpreis-rechner',
    repo: 'tankpreis-rechner',
    name: 'MitFahr',
    zweck: 'Spritkosten teilen und offene Beträge begleichen',
    ton: 210,
  },
  {
    slug: 'score',
    repo: 'score',
    name: 'ScoreTab',
    zweck: 'Punktezähler für Karten- und Gesellschaftsspiele',
    ton: 172,
  },
  {
    slug: 'kita-planner',
    repo: 'kita-planner',
    name: 'Kita-Planer',
    zweck: 'Dienstplan, Kinder und Organisation in der Kita',
    ton: 20,
  },
  {
    slug: 'education-planner',
    repo: 'education-planner',
    name: 'Education Planner',
    zweck: 'Unterrichtsplanung und Materialien',
    ton: 265,
  },
  {
    slug: 'darts-tracker',
    repo: 'darts-tracker',
    name: 'Darts-Tracker',
    zweck: 'Matches, Averages und Kamera-Tracking',
    ton: 100,
  },
  {
    slug: 'budget-tracker',
    repo: 'budget-tracker',
    name: 'Budget Tracker',
    zweck: 'Konten, Buchungen und Auswertung an einem Ort',
    ton: 70,
  },
  {
    slug: 'vrtx-tracker',
    repo: 'vrtx-tracker',
    name: 'VRTX Tracker',
    zweck: 'Fitness, Garmin-Daten, Ernaehrung, Schlaf und GPS-Cardio',
    ton: 157,
  },
];

export const GITHUB_OWNER = 'Sarkei';

export function repoUrl(repo: string): string {
  return `https://github.com/${GITHUB_OWNER}/${repo}`;
}

export function releasesUrl(repo: string): string {
  return `${repoUrl(repo)}/releases`;
}
