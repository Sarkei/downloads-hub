# Änderungen Downloads Hub

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [Unreleased]

## [1.2.6], 27.12.2026

### Behoben
- Portable Windows-ZIP-Dateien werden neben Setup-EXE und APK klassifiziert und
  auf der Downloads-Seite angeboten. Andere ZIP-Dateien bleiben ausgeschlossen.

### Verifikation
- TypeScript-Check, Build und 28 von 28 Tests erfolgreich.
- Actionlint, Shell-Syntax und `git diff --check` ohne Befund.
- Live-Prüfung von VRTX 1.2.0 mit APK, Setup und portablem ZIP sowie unverändertem
  Listungssymbol und strikter CSP.

## [1.2.5], 27.12.2026

### Behoben
- Die strikte Content-Security-Policy blockierte die bisherige Inline-Designinitialisierung.
  Diese liegt jetzt in `public/theme-init.js` und wird synchron sowie versionsbezogen vor
  den Stylesheets geladen. Gespeicherte helle und dunkle Wahl sowie blockierter
  `localStorage`-Zugriff bleiben behandelt; `script-src 'self'` bleibt unverändert.

### Verifikation
- TypeScript-Check, Build und 27 von 27 Tests erfolgreich.
- Actionlint, `bash -n` und `git diff --check` ohne Befund.
- Gitleaks ohne Befund für 55 Working-Tree-Dateien und 18 Commits der Git-Historie.
- Alle zehn App-Symbole bestehen den Abgleich: PNG byteidentisch zur App-Quelle und WebP
  pixelgleich zur frischen Kodierung nach Projektvorgabe.
- Die Negativtests für fehlendes Python und fehlendes Pillow brechen wie vorgesehen mit
  Exit-Code ungleich null und der vorgesehenen Meldung ab.

## [1.2.4], 27.12.2026

### Geändert
- Das VRTX-Tracker-Listungssymbol wurde aus der finalen App-Quelle für 1.1.2
  übernommen. Die kräftige, fünfteilige Hantel besitzt niedrigere äußere und
  höhere innere Scheiben und vermeidet die bisherige H-Wirkung. PNG und WebP
  wurden gemeinsam aktualisiert.
- Das Deploy-Skript bricht bei fehlendem Python oder Pillow jetzt ausdrücklich ab,
  statt die Symbolprüfung zu überspringen. Die Erfolgsprüfung verlangt die neue
  Version und den neuen Git-Stand. Versionsabfragen verwenden eine Browser-Kennung.

### Verifikation
- TypeScript-Check, Build und 23 von 23 Tests erfolgreich.
- Symbolabgleich, PNG-Identität und WebP-Pixelvergleich erfolgreich; die übrigen
  Katalog-Symbole blieben unverändert.
- Shell-Syntax, Actionlint, Gitleaks für 53 Working-Tree-Dateien und die Git-Historie
  sowie „git diff --check“ ohne Befund.
- Die Negativtests für fehlendes Python und fehlendes Pillow brechen wie vorgesehen
  mit einer verständlichen Fehlermeldung ab.


## [1.2.3] — 23.12.2026

### Hinzugefügt
- **VRTX Tracker gelistet.** Neue App im Katalog: Fitness, Garmin-Daten, Ernährung, Schlaf und GPS-Cardio in einer App mit Trainingsplänen und Ernährungstagebuch. Repository Sarkei/vrtx-tracker, Releases ab v1.0.0; Listungssymbol aus dem App-Projekt übernommen (PNG und WebP), Akzentgrün im Katalog-Ton 157.

## [1.2.2] — 23.12.2026

### Sicherheit
- **Alle Befunde der Abhängigkeitsprüfung behoben.** Express von 4.21.2 auf 4.22.3 angehoben; damit rücken die gepatchten Transitiv-Pakete in die Anwendung: body-parser 1.20.3 auf 1.20.9 (behebt CVE-2026-111181, hoch, und CVE-2026-12590, niedrig), path-to-regexp 0.1.12 auf 0.1.13 (behebt CVE-2026-4867, hoch), qs 6.13.0 auf 6.16.3 (behebt fünf Abfrage-Schwachstellen, vier davon mittel). Entwicklungswerkzeuge esbuild 0.24.0 auf 0.28.2 und tsx 4.19.2 auf 4.23.16; damit verschwindet die verschachtelte esbuild-0.23.1-Entwicklerabhängigkeit (GHSA-67mh-4wv8-2f99).

### Bereinigt
- **Versehentlich committete Wegwerf-Dateien aus dem Repository entfernt:** das Push-Hilfsskript `.git-commit.sh` und das Prüfprotokoll `hub-check.log`; `.gitignore` schließt Protokolle und Wegwerf-Skripte künftig aus.

## [1.2.1] — 23.12.2026

### Behoben
- **Fitness-Tracker-Symbol stand noch auf dem alten orangenen Solar-Icon.** Das Listungssymbol wird aus dem App-Projekt uebernommen; der automatische Symbol-Abgleich lief aber ins Leere, weil die Projektordner zwischenzeitlich auf Bindestrich-Namen umgestellt wurden und das Skript noch die alten Unterstrich-Ordner suchte. Ordnernamen im Skript korrigiert, Symbol und WebP-Fassung vom neuen VRTX-Icon (flaechiges Akzentgruen mit weisser Hantel) uebernommen; alle uebrigen acht Symbole blieben byteidentisch.

## [1.2.0] — 21.12.2026

### Geändert
- **Helles Design ist der verbindliche Startzustand.** Ohne gespeicherte Wahl startet die Seite jetzt hell, auch wenn das Betriebssystem dunkel eingestellt ist; die Systemerkennung gilt nicht mehr als Voreinstellung. Ein Inline-Script im Kopf der Seite setzt das Design vor dem ersten Bild, damit beim Laden nichts aufblitzt.

### Bereinigt
- **Ein Release hinterherhinkend deployt.** Der Fehler "Nachgereichte Release-Dateien erscheinen" (1.1.3) ging mit diesem Deploy live.
