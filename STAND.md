# Stand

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
