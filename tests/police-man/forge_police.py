#!/usr/bin/env python3
"""Copy-extended character forge: adds a peaked police cap, badge, epaulettes,
collar tabs and STYLE-BIBLE outlines on top of the stock forge. The zip's
originals are never touched -- this imports the stock module and subclasses it.

    python3 forge_police.py spec.json --backend png --px 900 -o out.svg
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys

FORGE_DIR = "/workspace/skills-inbox/svs/Story-Video-System/storybook-character-forge/scripts"
sys.path.insert(0, FORGE_DIR)

from character_forge import (  # noqa: E402
    Character, CLOTH, GOLD, H, f, shade,
)

# navy uniform family, tuned to the reference dark palette (#0F0F16 / #211B1E family)
CLOTH["navy"] = ("#0C0F16", "#161D2B", "#28334A")
OUTLINE = "#241812"          # dark brown outline from the style bible, not pure black
BADGE_GOLD = GOLD[2]

NAVY = CLOTH["navy"]


def star_pts(cx, cy, r_out, r_in, n=5, rot=-90.0):
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180.0 / n)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return "M " + " L ".join(f"{f(x)},{f(y)}" for x, y in pts) + " Z"


class PoliceCharacter(Character):

    # -- peaked cap, drawn in head space --------------------------------
    def draw_cap(self):
        self._cap = []
        rx, ry, cy = self.head_rx(), self.head_ry(), self.head_cy()
        top = cy - ry                       # ~ -0.0125
        g = self.grad([(0, NAVY[2], None), (0.55, NAVY[1], None), (1, NAVY[0], None)],
                      "linear", {"x1": 0.15, "y1": 0, "x2": 0.75, "y2": 1})
        # crown dome -- full peaked-cap volume, slightly wider than the skull
        self._cap.append(
            f'<path d="M {f(-rx * 1.05)},{f(0.115)} '
            f'C {f(-rx * 1.22)},{f(-0.22)} {f(rx * 1.22)},{f(-0.22)} {f(rx * 1.05)},{f(0.115)} Z" '
            f'fill="url(#{g})" stroke="{OUTLINE}" stroke-width="0.014"/>')
        hb = self.blur(0.05)
        self._cap.append(
            f'<ellipse cx="-0.15" cy="{f(top - 0.10)}" rx="0.22" ry="0.075" fill="{NAVY[2]}" '
            f'opacity="0.45" filter="url(#{hb})"/>')
        # dark band
        self._cap.append(
            f'<path d="M {f(-rx * 1.05)},{f(0.105)} L {f(rx * 1.05)},{f(0.105)} '
            f'L {f(rx * 1.02)},{f(0.215)} L {f(-rx * 1.02)},{f(0.215)} Z" '
            f'fill="{shade(NAVY[0], -0.15)}" stroke="{OUTLINE}" stroke-width="0.010"/>')
        # visor -- glossy black crescent hugging the forehead, fitted to the skull
        hw = self.half_width_at(0.24) * 1.02
        self._cap.append(
            f'<path d="M {f(-hw)},{f(0.215)} Q 0,{f(0.375)} {f(hw)},{f(0.215)} '
            f'Q 0,{f(0.285)} {f(-hw)},{f(0.215)} Z" fill="#0A0C10" '
            f'stroke="{OUTLINE}" stroke-width="0.012"/>')
        self._cap.append(
            f'<path d="M {f(-hw * 0.66)},{f(0.248)} Q 0,{f(0.325)} {f(hw * 0.58)},{f(0.242)}" '
            f'fill="none" stroke="#3A4458" stroke-width="0.014" opacity="0.55"/>')
        # front badge: gold disc + star emblem + ring
        bx, by = 0.0, 0.158
        self._cap.append(
            f'<circle cx="{f(bx)}" cy="{f(by)}" r="0.072" fill="url(#{self._gold_grad()})" '
            f'stroke="{OUTLINE}" stroke-width="0.008"/>')
        self._cap.append(
            f'<path d="{star_pts(bx, by, 0.048, 0.020)}" fill="{shade(BADGE_GOLD, -0.55)}" '
            f'stroke="{OUTLINE}" stroke-width="0.006"/>')
        self._cap.append(
            f'<circle cx="{f(bx)}" cy="{f(by)}" r="0.062" fill="none" '
            f'stroke="{shade(BADGE_GOLD, -0.35)}" stroke-width="0.008" opacity="0.85"/>')

    def _gold_grad(self):
        return self.grad([(0, GOLD[0], None), (0.5, GOLD[2], None), (1, GOLD[1], None)],
                         "linear", {"x1": 0, "y1": 0, "x2": 0, "y2": 1})

    # -- uniform details on the torso -----------------------------------
    def draw_uniform(self):
        neck_y = H * 0.98
        half = self.s.get("shoulder", 1.02) * (1.0 if self.s.get("build", "normal") == "normal" else 1.10)
        sh_y = neck_y + 0.26
        gd = self._gold_grad()
        # epaulettes: navy slab + gold edge + fringe on each shoulder
        for sx in (-1, 1):
            x0, x1 = sx * 0.44, sx * (half * 0.97)
            y0, y1 = sh_y - 0.055, sh_y + 0.135
            self.add("body-folds",
                     f'<path d="M {f(x0)},{f(y0)} L {f(x1)},{f(y1 - 0.06)} '
                     f'L {f(x1)},{f(y1 + 0.075)} L {f(x0)},{f(y0 + 0.135)} Z" '
                     f'fill="{NAVY[1]}" stroke="{OUTLINE}" stroke-width="0.010"/>')
            self.add("body-folds",
                     f'<path d="M {f(x0)},{f(y0 + 0.02)} L {f(x1 * 0.97)},{f(y1 - 0.055)}" '
                     f'fill="none" stroke="url(#{gd})" stroke-width="0.030"/>')
            for i in range(4):
                t = 0.62 + i * 0.11
                fx, fy = x0 + (x1 - x0) * t, (y0 + y1 * 0.8) + (y1 - y0) * t * 0.35
                self.add("body-folds",
                         f'<circle cx="{f(fx)}" cy="{f(fy)}" r="0.018" fill="{GOLD[1]}" opacity="0.9"/>')
        # collar tabs: two gold rank bars on the high collar
        for sx in (-1, 1):
            self.add("body-folds",
                     f'<path d="M {f(sx * 0.145)},{f(neck_y + 0.045)} L {f(sx * 0.245)},{f(neck_y + 0.085)} '
                     f'L {f(sx * 0.235)},{f(neck_y + 0.135)} L {f(sx * 0.135)},{f(neck_y + 0.095)} Z" '
                     f'fill="url(#{gd})" stroke="{OUTLINE}" stroke-width="0.006"/>')
        # chest badge: gold star, wearer's left (screen right of centre)
        bx, by = -0.33, neck_y + 0.72
        self.add("body-folds",
                 f'<path d="{star_pts(bx, by, 0.085, 0.036)}" fill="url(#{gd})" '
                 f'stroke="{OUTLINE}" stroke-width="0.008"/>')
        self.add("body-folds",
                 f'<circle cx="{f(bx)}" cy="{f(by)}" r="0.028" fill="{shade(GOLD[2], 0.25)}" '
                 f'stroke="{OUTLINE}" stroke-width="0.005"/>')
        # name plate, wearer's right
        self.add("body-folds",
                 f'<rect x="{f(0.16)}" y="{f(by - 0.032)}" width="0.30" height="0.064" rx="0.02" '
                 f'fill="url(#{gd})" stroke="{OUTLINE}" stroke-width="0.006" opacity="0.95"/>')

    # -- assembly --------------------------------------------------------
    def build(self):
        self.draw_uniform()
        self.draw_cap()
        svg = super().build()
        # STYLE-BIBLE outlines on the head and torso silhouette
        svg = re.sub(r'(<path id="head-shape"[^>]*?)/>',
                     rf'\1 stroke="{OUTLINE}" stroke-width="0.013"/>', svg)
        svg = re.sub(r'(<path id="body"[^>]*?)/>',
                     rf'\1 stroke="{OUTLINE}" stroke-width="0.015"/>', svg)
        # splice the cap in above the front hair, below the rim light
        capg = '<g id="police-cap" data-layer="police-cap">\n' + "\n".join(self._cap) + "\n</g>"
        svg = re.sub(r'(<g id="rim" data-layer="rim">)', capg + r'\n\1', svg)
        return svg


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("-o", "--out", default="police.svg")
    ap.add_argument("--backend", choices=["svg", "png"], default="svg")
    ap.add_argument("--px", type=int, default=900)
    a = ap.parse_args(argv)
    with open(a.spec) as fh:
        spec = json.load(fh)
    spec["px_w"] = a.px
    spec["px_h"] = int(a.px * 1.3)
    svg = PoliceCharacter(spec).build()
    with open(a.out, "w") as fh:
        fh.write(svg)
    if a.backend == "png":
        import cairosvg
        cairosvg.svg2png(bytestring=svg.encode(), write_to=a.out.replace(".svg", ".png"),
                         output_width=spec["px_w"])
        print(a.out.replace(".svg", ".png"))
    else:
        print(a.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
