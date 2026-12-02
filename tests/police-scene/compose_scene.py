#!/usr/bin/env python3
"""Three-slice scene composite: backdrop -> character -> overlay + caption."""
import cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 1920
FD = "/tmp/sysroot/usr/lib/x86_64-linux-gnu"
LD = {"LD_LIBRARY_PATH": FD}

def raster(svg, png, w, h):
    cairosvg.svg2png(url=svg, write_to=png, output_width=w, output_height=h)

raster("scene_back.svg", "back.png", W, H)
raster("scene_over.svg", "over.png", W, H)

back = Image.open("back.png").convert("RGBA")
over = Image.open("over.png").convert("RGBA")
ch = Image.open("police_scene.png").convert("RGBA")

# character: scale up for a medium shot, slight left offset (reference staging)
scale = 1.18
cw, chh = int(ch.width * scale), int(ch.height * scale)
ch = ch.resize((cw, chh), Image.LANCZOS)
cx = int(W * 0.46) - cw // 2
cy = H - chh + int(40 * scale)

# sink the character into the room: warm ambient tint + key-side glow + slight darken
warm = Image.new("RGBA", ch.size, (255, 168, 92, 255))
ch = Image.composite(Image.blend(ch, warm, 0.16), ch, ch.split()[3])
glow = Image.new("L", ch.size, 0)
gd = ImageDraw.Draw(glow)
for i in range(9):                       # key-light falloff from the left edge
    a = int(90 * (1 - i / 9) ** 2)
    gd.rectangle([0, i * chh // 9, ch.width, (i + 1) * chh // 9], fill=a)
glow = glow.filter(ImageFilter.GaussianBlur(60))
goldglow = Image.new("RGBA", ch.size, (255, 196, 120, 255))
ch = Image.composite(Image.blend(ch, goldglow, 0.22), ch, glow)
dark = Image.new("RGBA", ch.size, (14, 12, 18, 255))
ch = Image.composite(Image.blend(ch, dark, 0.10), ch, ch.split()[3])

img = back.copy()
# contact shadow under the character
sh = Image.new("RGBA", (cw // 2, 70), (0, 0, 0, 0))
sd = ImageDraw.Draw(sh)
sd.ellipse([10, 10, sh.width - 10, sh.height - 10], fill=(8, 6, 4, 170))
sh = sh.filter(ImageFilter.GaussianBlur(14))
img.alpha_composite(sh, (cx + cw // 4 - 40, H - 120))
img.alpha_composite(ch, (cx, cy))
img.alpha_composite(over)

# caption: 2-4 words, bold yellow, black outline, bottom-centre ~88% height
font = ImageFont.truetype("/tmp/caption_font.ttf", 96)
text = "SABOOT  GAYAB"
d = ImageDraw.Draw(img)
bb = d.textbbox((0, 0), text, font=font)
tx, ty = (W - (bb[2] - bb[0])) // 2 - bb[0], int(H * 0.895) - bb[3]
d.text((tx, ty), text, font=font, fill=(255, 212, 0, 255),
       stroke_width=10, stroke_fill=(10, 8, 6, 255))

img.convert("RGB").save("scene_test.jpg", quality=92)
img.save("scene_test.png")
print("scene_test.jpg", img.size)
