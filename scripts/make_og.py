"""Creates the share images (Open Graph, 1200x630) in public/og/.

One default image plus one per calculator, in the calculator's category colour (same colours as app/lib/docCatalog.ts).
Run it again after changing a title or colour:   python scripts/make_og.py
Needs Pillow (pip install pillow) and a bold system font (Arial Bold on Windows, DejaVu Sans Bold on Linux).
The PNGs are committed, so the server does not need Python or fonts.
"""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
INK = "#1b1206"
CREAM = "#FFF8EA"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "og")

CATS = {
    "kundli": ("Kundli & Birth Chart", "#4338CA", "#E0E7FF"),
    "love": ("Love & Compatibility", "#BE185D", "#FCE7F3"),
    "zodiac": ("Zodiac Signs & Nakshatra", "#7C3AED", "#EDE9FE"),
    "dosha": ("Doshas & Remedies", "#C2410C", "#FFEDD5"),
    "numerology": ("Numerology", "#0F766E", "#CCFBF1"),
    "panchang": ("Panchang & Timing", "#A16207", "#FEF9C3"),
    "default": ("Free Vedic Astrology", "#4338CA", "#E0E7FF"),
}

# file name (= entry id in docCatalog.ts), category, title shown on the image
ITEMS = [
    ("kundli-online", "kundli", "Kundli Online"),
    ("birth-chart-calculator", "kundli", "Birth Chart Calculator"),
    ("kundli-matching", "love", "Kundli Matching"),
    ("kundli-matching-by-name", "love", "Kundli Matching by Name"),
    ("kundli-matching-without-birth-time", "love", "Kundli Matching Without Birth Time"),
    ("guna-milan-score", "love", "Guna Milan Score"),
    ("kundli-matching-for-marriage", "love", "Kundli Matching for Marriage"),
    ("ashtakoota", "love", "Ashtakoota: 8 Kootas Matching"),
    ("love-calculator", "love", "Love Calculator"),
    ("zodiac-compatibility-calculator", "love", "Zodiac Compatibility Calculator"),
    ("marriage-date-calculator", "love", "Marriage Date Calculator"),
    ("moon-sign-calculator", "zodiac", "Moon Sign (Rashi) Calculator"),
    ("ascendant-calculator", "zodiac", "Ascendant (Lagna) Calculator"),
    ("nakshatra-calculator", "zodiac", "Nakshatra Calculator"),
    ("sun-sign-calculator", "zodiac", "Sun Sign Calculator"),
    ("manglik-calculator", "dosha", "Manglik (Mangal Dosh) Calculator"),
    ("sade-sati-calculator", "dosha", "Sade Sati Calculator"),
    ("kaal-sarp-dosh-calculator", "dosha", "Kaal Sarp Dosh Calculator"),
    ("gemstone-calculator", "dosha", "Gemstone (Ratna) Calculator"),
    ("numerology-calculator", "numerology", "Numerology Calculator"),
    ("name-numerology-calculator", "numerology", "Name Numerology Calculator"),
    ("mulank-calculator", "numerology", "Mulank Calculator"),
    ("life-path-number-calculator", "numerology", "Life Path Number Calculator"),
    ("destiny-number-calculator", "numerology", "Destiny Number Calculator"),
    ("lucky-number-calculator", "numerology", "Lucky Number Calculator"),
    ("panchang-calculator", "panchang", "Panchang Calculator"),
    ("tithi-calculator", "panchang", "Tithi Calculator"),
    ("dasha-calculator", "panchang", "Dasha Calculator"),
    ("default", "default", "Your chart, read with care."),
]

FONT_CANDIDATES = [
    "C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]
REG_CANDIDATES = ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def font(cands, size):
    for p in cands:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    raise SystemExit("No usable font found")


def wrap(draw, text, fnt, width):
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=fnt) <= width:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    return lines


def star(d, cx, cy, r, fill):
    d.polygon([(cx, cy - r), (cx + r * 0.28, cy - r * 0.28), (cx + r, cy), (cx + r * 0.28, cy + r * 0.28),
               (cx, cy + r), (cx - r * 0.28, cy + r * 0.28), (cx - r, cy), (cx - r * 0.28, cy - r * 0.28)], fill=fill)


def make(name, cat, title):
    label, color, tint = CATS[cat]
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    # card with an offset shadow in the category colour (the site's "pop" look)
    x0, y0, x1, y1 = 48, 48, W - 60, H - 60
    d.rounded_rectangle((x0 + 12, y0 + 12, x1 + 12, y1 + 12), radius=36, fill=color)
    d.rounded_rectangle((x0, y0, x1, y1), radius=36, fill=tint, outline=INK, width=5)

    # decorative circle and stars on the right
    cx, cy = 905, 315
    d.ellipse((cx - 190, cy - 190, cx + 190, cy + 190), fill="white", outline=INK, width=5)
    d.ellipse((cx - 130, cy - 130, cx + 130, cy + 130), fill=color)
    d.ellipse((cx - 60, cy - 150, cx + 150, cy + 60), fill=tint)  # crescent cut-out
    star(d, cx - 110, cy + 120, 30, INK)
    star(d, cx + 150, cy + 130, 20, color)
    star(d, cx + 25, cy - 175, 18, INK)

    # wordmark
    d.ellipse((92, 92, 142, 142), fill=color)
    d.ellipse((106, 86, 156, 136), fill=tint)
    d.text((158, 88), "Ambara", font=font(FONT_CANDIDATES, 46), fill=INK)

    # category pill
    pf = font(FONT_CANDIDATES, 28)
    pw = d.textlength(label, font=pf) + 48
    d.rounded_rectangle((92, 190, 92 + pw, 244), radius=27, fill=color)
    d.text((92 + 24, 197), label, font=pf, fill="white")

    # title (up to 3 lines, shrinking to fit)
    # the title area runs from y=268 down to y=478 (the footer starts at y=490)
    for size in (84, 76, 68, 60, 54, 48, 44):
        tf = font(FONT_CANDIDATES, size)
        lines = wrap(d, title, tf, 590)
        if len(lines) <= 3 and 268 + len(lines) * int(size * 1.12) <= 478:
            break
    y = 268
    for ln in lines[:3]:
        d.text((92, y), ln, font=tf, fill=INK)
        y += int(size * 1.12)

    # footer
    d.text((92, H - 140), "Free Vedic astrology calculators" if cat != "default" else "Free calculators for your birth chart", font=font(REG_CANDIDATES, 30), fill=INK)
    d.text((92, H - 102), "ambara.io", font=font(FONT_CANDIDATES, 30), fill=color)

    path = os.path.join(OUT, "default.png" if name == "default" else f"{name}.png")
    img.save(path, optimize=True)
    return path


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, cat, title in ITEMS:
        print(make(name, cat, title))
