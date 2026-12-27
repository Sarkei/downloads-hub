# Downloads — downloads.nas-timgreen.com

Eine Seite, die alle eigenen Apps zum Herunterladen anbietet. Sie erkennt am
User-Agent, ob jemand von Windows oder von Android kommt, und zeigt nur die
Dateien, die zu diesem System passen:

| Aufruf von | Was angeboten wird |
|---|---|
| Android | je App eine APK (die aktuelle) |
| Windows | Installer und Portable, je App |
| alles andere | kein Download-Knopf, nur ein Hinweis |

Jede App steht einmal in der Liste und hat ihren eigenen Knopf. Keine
Mehrfachauswahl, kein Sammel-Download.

## Woher die Versionen kommen

Nicht aus einer Liste im Code, sondern bei jedem Seitenaufruf aus den
GitHub-Releases: `https://api.github.com/repos/Sarkei/<repo>/releases/latest`.
Damit zeigen die Links immer auf das neueste Release, auch wenn eine Datei
`Fitness-4.4.8.apk` und die nächste `Fitness-4.5.0.apk` heißt.

Zwischenspeicher: 10 Minuten frisch, danach eine bedingte Anfrage per ETag
(kostet kein Rate-Limit). Antwortet GitHub nicht, wird der letzte Stand
ausgeliefert statt einer leeren Seite; der Hinweis „GitHub antwortet gerade
nicht" steht dann über der Liste.

## Aufbau

- `server/katalog.ts` — welche Apps es gibt (Slug, Repo, Name, Satz, Farbton)
- `server/geraet.ts` — Erkennung Windows/Android/andere, `?system=` überschreibt
- `server/releases.ts` — GitHub-Abruf, Einordnung der Dateien, Zwischenspeicher
- `server/seite.ts` — HTML der Seite
- `public/` — Tokens und Kit (`tokens.css`, `ui.css`), `style.css`, `theme-init.js`, `app.js`, Symbole

Kein Frontend-Framework, kein Bundle: die Erkennung passiert auf dem Server,
die Seite ist damit auch ohne JavaScript vollständig benutzbar. `app.js`
schaltet nur zwischen hell und dunkel um; alle Downloads sind gewöhnliche
Verweise. `theme-init.js` setzt die gespeicherte Wahl bereits vor dem ersten Rendern
und ist mit der strikten CSP vereinbar.

## Bauen und prüfen

```bash
npm install
npm run check        # Typecheck, Tests, Bundle
docker build -t downloads-hub:latest .
```

Das Image prüft beim Bau selbst: `npm run check` läuft in der Stufe `pruefen`,
ein roter Test verhindert den Deploy.

## Deploy

```bash
scripts/deploy.sh
```

Baut das Image, sichert den alten Stand als `downloads-hub:rollback-<tag>`,
startet über `/host/compose_files/downloads_hub` neu und prüft `/api/version`
durch das Container-Netz.

## Symbole

`python3 scripts/symbole-bauen.py` erzeugt das eigene Symbol (SVG, PNG, Apple)
und übernimmt die Symbole der acht Apps aus den Nachbarprojekten nach
`public/icons/`. Nach einem Symbolwechsel in einer App also einmal laufen
lassen und neu deployen.

## Endpunkte

- `GET /` — die Seite, systemabhängig
- `GET /api/apps` — Katalog mit Versionen und Links als JSON
- `GET /api/version` — Version und Commit
- `GET /healthz` — `ok`
