# Änderungen Downloads Hub

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [Unreleased]

## [1.2.1] — 23.12.2026

### Behoben
- **Fitness-Tracker-Symbol stand noch auf dem alten orangenen Solar-Icon.** Das Listungssymbol wird aus dem App-Projekt uebernommen; der automatische Symbol-Abgleich lief aber ins Leere, weil die Projektordner zwischenzeitlich auf Bindestrich-Namen umgestellt wurden und das Skript noch die alten Unterstrich-Ordner suchte. Ordnernamen im Skript korrigiert, Symbol und WebP-Fassung vom neuen VRTX-Icon (flaechiges Akzentgruen mit weisser Hantel) uebernommen; alle uebrigen acht Symbole blieben byteidentisch.

## [1.2.0] — 21.12.2026

### Geändert
- **Helles Design ist der verbindliche Startzustand.** Ohne gespeicherte Wahl startet die Seite jetzt hell, auch wenn das Betriebssystem dunkel eingestellt ist; die Systemerkennung gilt nicht mehr als Voreinstellung. Ein Inline-Script im Kopf der Seite setzt das Design vor dem ersten Bild, damit beim Laden nichts aufblitzt.

### Bereinigt
- **Ein Release hinterherhinkend deployt.** Der Fehler "Nachgereichte Release-Dateien erscheinen" (1.1.3) ging mit diesem Deploy live.
