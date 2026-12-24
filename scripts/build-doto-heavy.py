"""Builds assets/fonts/DotoHeavy.ttf, a bolder cut of Doto Black (its heaviest official weight).

Doto draws each glyph from small squares on a 100-unit grid. This enlarges every square around
its own centre, so neighbours join into solid, thicker strokes.

Usage: pip install fonttools, then: python scripts/build-doto-heavy.py [square size] [output]
Doto is under the SIL Open Font License, which allows modified versions (assets/fonts/OFL.txt).
"""
import sys
from fontTools.ttLib import TTFont

SOURCE = "node_modules/@expo-google-fonts/doto/900Black/Doto_900Black.ttf"
size = int(sys.argv[1]) if len(sys.argv) > 1 else 130
output = sys.argv[2] if len(sys.argv) > 2 else "assets/fonts/DotoHeavy.ttf"

font = TTFont(SOURCE)
glyf = font["glyf"]
for name in font.getGlyphOrder():
    glyph = glyf[name]
    if glyph.isComposite() or glyph.numberOfContours < 1:
        continue
    start = 0
    for end in glyph.endPtsOfContours:
        points = range(start, end + 1)
        xs = [glyph.coordinates[i][0] for i in points]
        ys = [glyph.coordinates[i][1] for i in points]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        scale = size / 90
        for i in points:
            x, y = glyph.coordinates[i]
            glyph.coordinates[i] = (round(cx + (x - cx) * scale), round(cy + (y - cy) * scale))
        start = end + 1
    glyph.flags[0] |= 0x40  # contours overlap: fill them as one shape
    glyph.recalcBounds(glyf)
    font["hmtx"][name] = (font["hmtx"][name][0], glyph.xMin)

for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = "DotoHeavy" if record.nameID == 6 else "Doto Heavy"
font.save(output)
