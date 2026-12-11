# Stand

## 2026-12-11 — 1.0.0

### Läuft
Noch nicht deployt (Stand beim Schreiben).

### Gebaut
- Server-gerenderte Seite, Systemerkennung Windows/Android/andere
- Release-Abruf über die GitHub-API mit ETag-Zwischenspeicher und Rückfall
- Auswahl per Kästchen, „Alle auswählen", Sammel-Download mit Abstand
- Symbole der acht Apps übernommen, eigenes Symbol erzeugt
- Typprüfung, Tests (Gerät, Dateizuordnung, Seitendarstellung) und Bundle

### Bekannte Grenzen
- Der Sammel-Download hängt am Browser: nach dem ersten automatischen Download
  fragt Chrome einmal nach Erlaubnis für weitere Downloads.
- Ist eine App ohne APK im Release, zeigt die Android-Ansicht für sie keinen
  Knopf, sondern den Hinweis, was verfügbar wäre.

### Nächste Schritte
- Deploy, Tunnel, DNS
- Sichtprüfung bei 390 px und 1440 px in beiden Designs
