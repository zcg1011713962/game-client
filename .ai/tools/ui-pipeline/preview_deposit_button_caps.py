"""Preview candidate Cocos nine-slice caps without changing source PNGs."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "assets/recharge/bundle/recharge/deposit"
OUT = ROOT / ".ai/prototypes/deposit-assets/button-cap-test.png"


def sliced(source, width, height, left, top):
    right = left
    bottom = top
    sx = [0, left, source.width - right, source.width]
    sy = [0, top, source.height - bottom, source.height]
    tx = [0, left, width - right, width]
    ty = [0, top, height - bottom, height]
    result = Image.new("RGBA", (width, height))
    for row in range(3):
        for col in range(3):
            part = source.crop((sx[col], sy[row], sx[col + 1], sy[row + 1]))
            part = part.resize((tx[col + 1] - tx[col], ty[row + 1] - ty[row]), Image.Resampling.LANCZOS)
            result.alpha_composite(part, (tx[col], ty[row]))
    return result


cases = [
    ("btn_deposit_gold_normal", 920, 120, 85, 32, "Gold current"),
    ("btn_deposit_gold_normal", 920, 120, 165, 54, "Gold adjusted"),
    ("btn_deposit_purple_normal", 920, 116, 85, 32, "History current"),
    ("btn_deposit_purple_normal", 920, 116, 165, 52, "History adjusted"),
    ("btn_deposit_purple_normal", 460, 88, 85, 32, "Copy current"),
    ("btn_deposit_purple_normal", 460, 88, 145, 40, "Copy adjusted"),
]
sheet = Image.new("RGB", (980, 1050), (29, 8, 23))
draw = ImageDraw.Draw(sheet)
y = 10
for name, width, height, left, top, title in cases:
    source = Image.open(ART / (name + ".png")).convert("RGBA")
    candidate = sliced(source, width, height, left, top)
    sheet.paste(candidate, (20, y + 20), candidate)
    draw.text((20, y), title, fill="white")
    y += height + 38
sheet.crop((0, 0, 980, y)).save(OUT)
print(OUT)
