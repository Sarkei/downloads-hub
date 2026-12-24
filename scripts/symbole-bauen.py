#!/usr/bin/env python3
"""Symbole für die Download-Seite.

Zwei Aufgaben:
1. Das eigene Symbol der Seite (Violett, Pfeil in eine Ablage) erzeugen — im
   selben Stil wie die App-Symbole: Fläche als Verlauf, Motiv in Tinte,
   Lichtkante. Als SVG für den Browser und als PNG für Apple-Geräte.
2. Die Symbole der Apps aus den Nachbarprojekten übernehmen, damit auf der
   Seite genau das Bild steht, das auf dem Handy installiert ist — als PNG und
   als WebP.

Ein Motiv, eine Quelle: das SVG wird hier erzeugt, die PNGs daraus gezeichnet.
Aufruf:  python3 scripts/symbole-bauen.py

`--check` vergleicht die übernommenen App-Symbole mit ihren Quellen und endet
mit 1, wenn eines veraltet ist oder die WebP-Fassung fehlt. Das läuft im Deploy
vor dem Bau, damit ein Symbol nicht monatelang still auf einem alten Stand bleibt.
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent.parent
PUBLIC = HIER / "public"
ICONS = PUBLIC / "icons"
NACHBARN = HIER.parent

# Projektordner -> Slug im Katalog
APPS = {
    "fitness-tracker": "fitness-tracker",
    "icehockey": "icehockey",
    "meal-planner": "meal-planner",
    "tankpreis-rechner": "tankpreis-rechner",
    "score": "score",
    "kita-planner": "kita-planner",
    "education-planner": "education-planner",
    "darts-tracker": "darts-tracker",
    "budget-tracker": "budget-tracker",
    "vrtx-tracker": "vrtx-tracker",
}

# --- Marke der Seite: Violett, damit sie keine App-Farbe doppelt -------------
OBEN = (139, 107, 255)  # #8b6bff
UNTEN = (82, 48, 200)  # #5230c8
TINTE = (21, 10, 46)  # #150a2e — Motiv, wie in den App-Symbolen
RADIUS = 15 / 64  # Eckenrundung als Anteil der Kante
SS = 4  # Supersampling: 4x zeichnen, einmal sauber runterskalieren

SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Downloads">
  <defs>
    <linearGradient id="verlauf" x1="0" y1="0" x2="0.55" y2="1">
      <stop offset="0" stop-color="#8b6bff"/>
      <stop offset="1" stop-color="#5230c8"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#verlauf)"/>
  <rect x="0.5" y="0.5" width="63" height="63" rx="14.5" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="0.6"/>
  <g fill="none" stroke="#150a2e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 14v20"/>
    <path d="M22 28l10 10 10-10"/>
    <path d="M17 47h30"/>
  </g>
</svg>
"""


def verlauf(breite: int, hoehe: int) -> Image.Image:
    """Diagonaler Verlauf, wie im SVG: oben links Licht, unten rechts tiefer."""
    bild = Image.new("RGB", (breite, hoehe))
    pixel = bild.load()
    assert pixel is not None
    for y in range(hoehe):
        for x in range(0, breite, 4):
            t = ((x / breite) * 0.35 + (y / hoehe) * 0.65) ** 0.9
            farbe = tuple(round(OBEN[i] + (UNTEN[i] - OBEN[i]) * t) for i in range(3))
            for dx in range(4):
                if x + dx < breite:
                    pixel[x + dx, y] = farbe
    return bild


def eigenes_symbol(kante: int) -> Image.Image:
    """Quadrat mit abgerundeten Ecken, Pfeil nach unten, Ablage darunter."""
    groesse = kante * SS
    grund = verlauf(groesse, groesse)

    maske = Image.new("L", (groesse, groesse), 0)
    ImageDraw.Draw(maske).rounded_rectangle(
        [0, 0, groesse - 1, groesse - 1], radius=round(groesse * RADIUS), fill=255
    )

    zeichnung = ImageDraw.Draw(grund)
    strich = round(groesse * 5 / 64)
    mitte = groesse / 2

    def linie(punkte) -> None:
        skaliert = [(x * groesse, y * groesse) for x, y in punkte]
        zeichnung.line(skaliert, fill=TINTE, width=strich)
        r = strich / 2
        for (x, y) in (skaliert[0], skaliert[-1]):
            zeichnung.ellipse([x - r, y - r, x + r, y + r], fill=TINTE)

    linie([(0.5, 0.22), (0.5, 0.58)])  # Schaft
    linie([(0.34, 0.44), (0.5, 0.6)])  # Spitze links
    linie([(0.66, 0.44), (0.5, 0.6)])  # Spitze rechts
    linie([(0.27, 0.73), (0.73, 0.73)])  # Ablage

    # Lichtkante wie bei den App-Symbolen
    ImageDraw.Draw(grund).rounded_rectangle(
        [groesse * 0.01, groesse * 0.01, groesse * 0.99, groesse * 0.99],
        radius=round(groesse * (RADIUS - 0.01)),
        outline=(255, 255, 255, 56),
        width=max(1, round(groesse * 2 / 512)),
    )

    bild = Image.new("RGBA", (groesse, groesse), (0, 0, 0, 0))
    bild.paste(grund, (0, 0), maske)
    return bild.resize((kante, kante), Image.LANCZOS)


def webp_schreiben(quelle: Path, ziel: Path) -> None:
    """WebP aus dem PNG — die Seite liefert bevorzugt diese Fassung aus."""
    with Image.open(quelle) as bild:
        bild.load()
        bild.convert("RGBA").save(ziel, "WEBP", quality=88, method=6)


def pruefen() -> int:
    """Meldet jedes App-Symbol, das nicht mehr zur Quelle im Nachbarprojekt passt."""
    abweichend = []
    for ordner, slug in APPS.items():
        quelle = NACHBARN / ordner / "public" / "icon-192.png"
        ziel = ICONS / f"{slug}.png"
        if not quelle.exists():
            abweichend.append(f"{slug}: Quelle fehlt ({quelle})")
        elif not ziel.exists():
            abweichend.append(f"{slug}: Symbol fehlt ({ziel.relative_to(HIER)})")
        elif quelle.read_bytes() != ziel.read_bytes():
            abweichend.append(f"{slug}: veraltet ({ordner} hat ein neues Symbol)")
        elif not (ICONS / f"{slug}.webp").exists():
            abweichend.append(f"{slug}: WebP fehlt ({slug}.webp)")

    for zeile in abweichend:
        print(f"[icon] {zeile}")
    if abweichend:
        print("[icon] python3 scripts/symbole-bauen.py laufen lassen und mit einchecken")
        return 1
    print(f"[icon] {len(APPS)} App-Symbole passen zu ihren Quellen (PNG und WebP)")
    return 0


def main() -> None:
    if "--check" in sys.argv[1:]:
        raise SystemExit(pruefen())

    ICONS.mkdir(parents=True, exist_ok=True)
    (PUBLIC / "icon.svg").write_text(SVG, encoding="utf-8")

    for kante, name in [(512, "symbol-512.png"), (180, "apfel-symbol.png"),
                        (192, "symbol-192.png")]:
        eigenes_symbol(kante).save(PUBLIC / name, optimize=True)
        print(f"gezeichnet: public/{name}")

    fehlend = []
    for ordner, slug in APPS.items():
        quelle = NACHBARN / ordner / "public" / "icon-192.png"
        if not quelle.exists():
            fehlend.append(f"{ordner} ({quelle})")
            continue
        ziel = ICONS / f"{slug}.png"
        shutil.copyfile(quelle, ziel)
        webp_schreiben(ziel, ICONS / f"{slug}.webp")
        print(f"übernommen: {ziel.relative_to(HIER)} (+ WebP)")

    if fehlend:
        raise SystemExit("Symbol fehlt: " + ", ".join(fehlend))
    print("fertig")


if __name__ == "__main__":
    main()
