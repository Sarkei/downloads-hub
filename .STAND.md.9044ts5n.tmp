# Stand

## 2026-12-11 — 1.0.0

### Läuft
`https://downloads.nas-timgreen.com` — Container `downloads-hub`, healthy, am
Cloudflare-Tunnel, kein Host-Port.

### Geprüft
- Android-UA: 8 APK-Knöpfe, 0 EXE · Windows-UA: 0 APK, 16 EXE (Installer +
  Portable) · iPhone/Linux: kein Knopf, Hinweis statt Fehler
- Versionen im Seiteninhalt deckungsgleich mit den neuesten Releases
- Auswahl: „Alle auswählen" setzt 8 Häkchen, Zähler und Knopf ziehen mit,
  keine Konsolenfehler
- Sichtprüfung 390×844 und 1440×900 in beiden Designs, Bilder in
  `/host/opencode/tmp/pw/downloads/`
- Tempo: 2,6 KB HTML gzip, erster Bildinhalt 170–350 ms über den Tunnel
- 20 Tests, Typecheck, Bundle grün; GitHub-CI grün

### Bekannte Grenzen
- Der Sammel-Download hängt am Browser: nach dem ersten automatischen Download
  fragt Chrome einmal nach Erlaubnis für weitere.
- iOS und Linux bekommen bewusst nichts — es gibt keine Builds dafür.

### Nächste Schritte
Keine offen. Eine neue App braucht einen Eintrag in `server/katalog.ts`; ein
neues Release einer bestehenden App erscheint von selbst binnen zehn Minuten.
