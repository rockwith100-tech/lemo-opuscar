#!/usr/bin/env python3
"""Convert label strings to SVG path data (no font machinery needed at render time)."""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform

def text_to_path(font, text, kern=True):
    glyphset = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    x = 0.0
    parts = []
    kern_tbl = None
    if kern and "kern" in font:
        try:
            kern_tbl = font["kern"].kernTables[0].kernTable
        except Exception:
            kern_tbl = None
    prev = None
    for ch in text:
        gname = cmap.get(ord(ch))
        if gname is None:
            gname = cmap.get(32)
        if gname is None:
            continue
        if prev is not None and kern_tbl:
            x += kern_tbl.get((prev, gname), 0)
        pen = SVGPathPen(glyphset)
        tpen = TransformPen(pen, Transform(1, 0, 0, 1, x, 0))
        glyphset[gname].draw(tpen)
        d = pen.getCommands()
        if d:
            parts.append(d)
        x += glyphset[gname].width
        prev = gname
    return " ".join(parts), x, upm

def build(family, text, size, weight=None):
    f = TTFont(f"fonts/{family}.ttf")
    if "fvar" in f and weight:
        f = instantiateVariableFont(f, {"wght": weight})
    d, width, upm = text_to_path(f, text)
    s = size / upm
    return {"d": d, "w": width * s, "h": size, "s": s}

out = {}
out["year"]   = build("Anton", "1271", 150)
out["dist"]   = build("Caveat", "24,000 km", 96, weight=700)
out["cap1"]   = build("Anton", "In 1271, a young Venetian left home.", 56)
out["cap2"]   = build("Anton", "24,000 km \u2014 along the Silk Road.", 56)
out["cap3"]   = build("Anton", "Seventeen years later \u2014 Kublai Khan\u2019s court.", 56)

with open("text_paths.js", "w") as fh:
    fh.write("window.TEXT_PATHS = " + json.dumps(out) + ";\n")
print("text_paths.js written:", {k: (round(v["w"]), v["h"]) for k, v in out.items()})
