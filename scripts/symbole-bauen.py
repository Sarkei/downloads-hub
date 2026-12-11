#!/usr/bin/env python3
"""Symbole für die Download-Seite.

Zwei Aufgaben:
1. Das eigene Symbol der Seite (Lila, Pfeil in eine Ablage) erzeugen —
   als SVG für den Browser und als PNG für Apple-Geräte.
2. Die Symbole der Apps aus den Nachbarprojekten übernehmen, damit auf der
   Seite genau das Bild steht, das auf dem Handy installiert ist.

Ein Motiv, eine Quelle: das SVG wird hier erzeugt, die PNGs daraus gezeichnet.
Aufruf:  python3 scripts/symbole-bauen.py

`--check` vergleicht die übernommenen App-Symbole mit ihren Quellen und endet
mit 1, wenn eines veraltet ist. Das läuft im Deploy vor dem Bau, damit ein
Symbol nicht monatelang still auf einem alten Stand bleibt.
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
    "fitness_tracker": "fitness-tracker",
    "icehockey": "icehockey",
    "meal_planner": "meal-planner",
    "tankpreis_rechner": "tankpreis-rechner",
    "score": "score",
    "kita_planner": "kita-planner",
    "education_planner": "education-planner",
    "darts-tracker": "darts-tracker",
}

OBEN = (139, 107, 255)
UNTEN = (82, 48, 200)

SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Downloads">
  <defs>
    <linearGradient id="verlauf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8b6bff"/>
      <stop offset="1" stop-color="#5230c8"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#verlauf)"/>
  <path d="M32 15v19" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
  <path d="M22 30l10 10 10-10" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 47h28" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
</svg>
"""


def verlauf(breite: int, hoehe: int) -> Image.Image:
    """Diagonaler Verlauf, wie im SVG."""
    bild = Image.new("RGB", (breite, hoehe))
    pixel = bild.load()
    assert pixel is not None
    for y in range(hoehe):
        for x in range(breite):
            t = (x / breite + y / hoehe) / 2
            pixel[x, y] = (
                round(OBEN[0] + (UNTEN[0] - OBEN[0]) * t),
                round(OBEN[1] + (UNTEN[1] - OBEN[1]) * t),
                round(OBEN[2] + (UNTEN[2] - OBEN[2]) * t),
            )
    return bild


def eigenes_symbol(kante: int) -> Image.Image:
    """Quadrat mit abgerundeten Ecken, Pfeil nach unten, Ablage darunter."""
    faktor = 4
    groesse = kante * faktor
    grund = verlauf(groesse, groesse)

    maske = Image.new("L", (groesse, groesse), 0)
    ImageDraw.Draw(maske).rounded_rectangle(
        [0, 0, groesse - 1, groesse - 1], radius=round(groesse * 15 / 64), fill=255
    )

    zeichnung = ImageDraw.Draw(grund)
    strich = round(groesse * 5 / 64)
    mitte = groesse / 2
    # Schaft
    zeichnung.line(
        [(mitte, groesse * 15 / 64), (mitte, groesse * 34 / 64)],
        fill=(255, 255, 255),
        width=strich,
    )
    # Spitze
    zeichnung.line(
        [(groesse * 22 / 64, groesse * 30 / 64), (mitte, groesse * 40 / 64)],
        fill=(255, 255, 255),
        width=strich,
    )
    zeichnung.line(
        [(groesse * 42 / 64, groesse * 30 / 64), (mitte, groesse * 40 / 64)],
        fill=(255, 255, 255),
        width=strich,
    )
    # Ablage
    zeichnung.line(
        [(groesse * 18 / 64, groesse * 47 / 64), (groesse * 46 / 64, groesse * 47 / 64)],
        fill=(255, 255, 255),
        width=strich,
    )

    bild = Image.new("RGBA", (groesse, groesse), (0, 0, 0, 0))
    bild.paste(grund, (0, 0), maske)
    return bild.resize((kante, kante), Image.LANCZOS)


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

    for zeile in abweichend:
        print(f"[icon] {zeile}")
    if abweichend:
        print("[icon] python3 scripts/symbole-bauen.py laufen lassen und mit einchecken")
        return 1
    print(f"[icon] {len(APPS)} App-Symbole passen zu ihren Quellen")
    return 0


def main() -> None:
    if "--check" in sys.argv[1:]:
        raise SystemExit(pruefen())

    ICONS.mkdir(parents=True, exist_ok=True)
    (PUBLIC / "icon.svg").write_text(SVG, encoding="utf-8")

    for kante, name in [(512, "symbol-512.png"), (180, "apfel-symbol.png"), (192, "symbol-192.png")]:
        eigenes_symbol(kante).save(PUBLIC / name, optimize=True)

    fehlend = []
    for ordner, slug in APPS.items():
        quelle = NACHBARN / ordner / "public" / "icon-192.png"
        if not quelle.exists():
            fehlend.append(f"{ordner} ({quelle})")
            continue
        ziel = ICONS / f"{slug}.png"
        shutil.copyfile(quelle, ziel)
        print(f"übernommen: {ziel.relative_to(HIER)}")

    if fehlend:
        raise SystemExit("Symbol fehlt: " + ", ".join(fehlend))
    print("fertig")


if __name__ == "__main__":
    main()
