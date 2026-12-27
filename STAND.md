# Stand

## 2026-12-27, Version 1.2.6

Portable Windows-ZIP-Dateien werden erkannt. Die Klassifizierung verlangt die
Endung `.zip` und den Bestandteil `portable` im Dateinamen; beliebige andere ZIP-
Dateien werden weiterhin nicht als Download angeboten. VRTX 1.2.0 erscheint damit
für Windows mit Setup-EXE und portablem ZIP.

### Lokal geprüft
- „npm run check“ nach frischem „npm ci“: TypeScript, Build und 28 von 28 Tests.
- Neuer Regressionstest für VRTX-ZIP, Groß-/Kleinschreibung, unbekannte ZIP-Dateien,
  Release-Aufnahme und Windows-Angebot.
- Actionlint, „bash -n“ und „git diff --check“ ohne Befund.

### Live geprüft
- Produktion meldet Version 1.2.6 und den finalen Short-SHA.
- VRTX 1.2.0 mit APK, Setup und portablem ZIP; Listungssymbol und strikte CSP
  bleiben unverändert.


## 2026-12-27, Version 1.2.5

CSP-konforme Designinitialisierung. Die gespeicherte Designwahl wird weiterhin vor dem
ersten Rendern gesetzt, jetzt aus der eigenen synchron geladenen Datei
`public/theme-init.js` statt aus einem Inline-Skript. Die Datei steht versionsbezogen vor
den Stylesheets. Die strikte CSP mit `script-src 'self'` bleibt unverändert; es wurden
weder `unsafe-inline` noch Nonce oder Hash ergänzt.

### Lokal geprüft
- „npm run check“ nach frischem „npm ci“: TypeScript, Build und 27 von 27 Tests erfolgreich.
- Actionlint, „bash -n“ und „git diff --check“ ohne Befund.
- Gitleaks ohne Befund für 55 Working-Tree-Dateien und 18 Commits der Git-Historie.
- „symbole-bauen.py --check“ für alle zehn Apps erfolgreich; zusätzlich PNG-Identität und
  WebP-Pixelgleichheit zur frischen Projektkodierung für jedes Symbol bestätigt.
- Fehlendes Python und fehlendes Pillow wurden in isolierten Negativtests jeweils mit
  Exit-Code ungleich null und der vorgesehenen Meldung abgefangen.

### Weiterer separater Punkt
- Die Klassifizierung des portablen VRTX-ZIP ist nicht Bestandteil dieser Version.


## 2026-12-27, Version 1.2.4

VRTX-Listungssymbol und verbindliche Deploy-Prüfung. Das Katalog-Symbol verwendet
die finale kompakte VRTX-Hantel aus „vrtx-tracker/public/icon-192.png“ mit
sichtbarer Höhenstaffelung der Scheiben. PNG und WebP wurden synchronisiert. Das Deploy-Skript behandelt fehlende Werkzeuge jetzt als
harten Abbruch, verwendet für HTTP-Abfragen standardmäßig „Mozilla/5.0“ und prüft
nach dem Deploy Version und Git-SHA gegen den ausgerollten Stand.

### Lokal geprüft
- „npm run check“: TypeScript, Build und 23 von 23 Tests erfolgreich.
- „symbole-bauen.py --check“ sowie gesonderter PNG- und WebP-Vergleich erfolgreich.
- „bash -n“, Actionlint und „git diff --check“ ohne Befund.
- Gitleaks ohne Befund für 53 Working-Tree-Dateien und die gesamte Git-Historie.
- Fehlendes Python und fehlendes Pillow wurden in isolierten Negativtests jeweils
  mit Exit-Code ungleich null und der vorgesehenen Meldung abgefangen.

### Weiterer separater Punkt
- Die Klassifizierung des portablen VRTX-ZIP ist nicht Bestandteil dieser Version.


## 2026-12-23 — 1.2.3

**VRTX Tracker gelistet.** Zehnte App im Katalog. Eintrag in `server/katalog.ts` (Ton 157, Akzentgrün der VRTX-Marke), Aufnahme in den Symbol-Sync von `scripts/symbole-bauen.py` und Listungssymbol aus dem App-Projekt übernommen (public/icon-192.png, PNG und WebP).

### Geprüft
- npm run check (tsc, Tests, Build) grün.
- Symbol-Abgleich `symbole-bauen.py --check`: alle zehn Symbole passen zu ihren Quellen.

## 2026-12-23 — 1.2.2

**Sicherheits-Update der Abhängigkeiten.** Der Scannerlauf vom 23.12. (Trivy, OSV) meldete im Hub zwei hohe Befunde (body-parser CVE-2026-111181, path-to-regexp CVE-2026-4867), vier mittlere und zwei niedrige in Transitiv-Paketen von Express sowie eine veraltete esbuild-Entwicklerabhängigkeit. Behoben durch Express 4.21.2 auf 4.22.3 (bringt body-parser 1.20.9, path-to-regexp 0.1.13 und qs 6.16.3 deklarativ mit), esbuild 0.24.0 auf 0.28.2 und tsx 4.19.2 auf 4.23.16; Anwendungscode unverändert. Außerdem `.git-commit.sh` und `hub-check.log` aus dem Repository entfernt und die `.gitignore` ergänzt.

### Geprüft
- `npm run check` (tsc, 23 Tests, Build) grün.
- Scanner-Nachlauf: Trivy, Gitleaks, Semgrep und OSV sämtlich ohne Befund.

## 2026-12-23 — 1.2.1

**Fitness-Symbol im VRTX-Look.** Die Seite zeigte fuer den Fitness-Tracker noch das alte orange Solar-Symbol, obwohl App und Release bereits das neue gruene Icon tragen. Ursache: Der Symbol-Abgleich suchte Unterstrich-Ordner, die Projektordner heissen inzwischen mit Bindestrichen; der Sync lief dadurch seit der Umbenennung ins Leere. Ordnernamen im Skript korrigiert, alle neun App-Symbole frisch uebernommen (nur Fitness hat sich inhaltlich geaendert, alle anderen byteidentisch).

### Geprueft
- Pixelprobe: Flaeche exakt #1E7A4D, weisse Hantel, runde transparente Ecken.
- `npm run check` (tsc, Tests, Build) gruen.

## 2026-12-17 — 1.1.3

**Nachgereichte Release-Dateien erscheinen jetzt.** Der Abruf bei GitHub war
bedingt (ETag); ein `304` gab den alten Stand unbegrenzt weiter. Haengt die CI
eine Datei erst Minuten nach dem Anlegen des Releases an — bei Education 3.4.4
die APK — blieb sie deshalb unsichtbar, obwohl sie am Release lag. Jetzt wird
spaetestens alle 30 Minuten ohne ETag vollstaendig geholt (`VOLL_ABRUF_MS`), und
ein Zwischenspeicher ohne Vollabruf-Zeitstempel (alles vor 1.1.3) holt beim
ersten Lauf sofort neu.

### Geprueft
- `npm run check` (tsc, 23 Tests, Build) gruen; zwei neue Tests fuer die Grenze.
- Live: `/api/apps` meldet Education 3.4.4 mit APK, Setup und Portable.

## 2026-12-12 — 1.1.2

**Symbole auf den neuen Stand, eigenes Logo erneuert.** MitFahr, Kita, Education
und Darts haben ein neu gezeichnetes App-Symbol bekommen (vorher flache
Platzhalter). Die Seite zieht alle acht Symbole jetzt bei jedem Lauf selbst nach
und schreibt die WebP-Fassung gleich mit; `--check` meldet ein veraltetes Symbol
und der Deploy bricht dann ab.

**Eigenes Symbol im Stil der Apps:** violetter Verlauf, Pfeil in Tinte,
Lichtkante. Vorher war es ein flaches Quadrat mit weißem Pfeil.

## 2026-12-12 — 1.1.1

**ScoreTab 2.1.0 nachgezogen:** neues Symbol (Strichliste in Petrol, dieselbe
Quelle wie Favicon und Launcher) und Tonwert der Karte an die neue Palette
(`version: 172` statt 320). Version und APK je App kommen weiter aus den
GitHub-Releases — nach dem Tag `v2.1.0` zeigt die Karte von selbst 2.1.0.

**Deploy-Skript repariert:** die Erfolgsprüfung fragte `/api/health` ab, der
Dienst antwortet auf `/healthz`. Jeder Deploy meldete deshalb „FEHLGESCHLAGEN",
obwohl der Container lief.

### Geprüft
- `https://downloads.nas-timgreen.com` antwortet 200, `/healthz` 200,
  `/api/version` meldet 1.1.1, Container healthy
- Karte zeigt `icons/score.webp` in der neuen Zeichnung

## 2026-12-11 — 1.1.0

Nur noch Einzel-Downloads: die Mehrfachauswahl (Kästchen an jeder Karte,
„Alle auswählen", Sammel-Knopf) ist raus. Jede App steht einmal in der Liste
und hat ihre eigenen Knöpfe. `app.js` schaltet nur noch das Design.

### Geprüft
- 21 Tests, Typecheck, Bundle grün (neu: „keine Mehrfachauswahl", „jede App
  hat ihren eigenen Download-Knopf")
- Live gegen die Produktion im echten Chromium: Android 8 Karten / 8 APK-Knöpfe
  / 0 Kästchen, Windows 16 EXE-Knöpfe, iPhone 0 Knöpfe — je 200, keine
  Konsolenfehler, kein waagerechter Überlauf, Knöpfe 44 px hoch
- Sichtprüfung 390×844 (hell, dunkel), 360×800, 1440×900,
  Bilder in `/host/opencode/tmp/pw/downloads-1.1.0/`
- `/api/version` meldet 1.1.0; Container healthy

### Bekannte Grenzen
- iOS und Linux bekommen weiter bewusst nichts — es gibt keine Builds dafür.

### Nächste Schritte
Keine offen. Eine neue App braucht einen Eintrag in `server/katalog.ts`; ein
neues Release einer bestehenden App erscheint von selbst binnen zehn Minuten.

## 2026-12-11 — 1.0.0

### Läuft
`https://downloads.nas-timgreen.com` — Container `downloads-hub`, healthy, am
Cloudflare-Tunnel, kein Host-Port.

### Geprüft
- Android-UA: 8 APK-Knöpfe, 0 EXE · Windows-UA: 0 APK, 16 EXE (Installer +
  Portable) · iPhone/Linux: kein Knopf, Hinweis statt Fehler
- Versionen im Seiteninhalt deckungsgleich mit den neuesten Releases
- Auswahl: „Alle auswählen" setzte 8 Häkchen, Zähler und Knopf zogen mit,
  keine Konsolenfehler (in 1.1.0 entfernt)
- Sichtprüfung 390×844 und 1440×900 in beiden Designs
- Tempo: 2,6 KB HTML gzip, erster Bildinhalt 170–350 ms über den Tunnel
- 20 Tests, Typecheck, Bundle grün; GitHub-CI grün
