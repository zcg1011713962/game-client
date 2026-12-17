"""Approximate static sprite/label preview for DepositPopup.

This is a layout precheck only. Cocos Creator remains the visual authority.
"""

from pathlib import Path
import json

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
OUT = ROOT / ".ai/prototypes/deposit-assets/prefab-static-preview.png"
items = json.loads(PREFAB.read_text(encoding="utf-8"))
frames = {}
for meta_path in (ROOT / "assets").rglob("*.png.meta"):
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    for sub in meta.get("subMetas", {}).values():
        frames[sub["uuid"]] = (meta_path.with_suffix(""), sub)


def sliced(source, width, height, border):
    left, right = border["borderLeft"], border["borderRight"]
    top, bottom = border["borderTop"], border["borderBottom"]
    if not all((left, right, top, bottom)) or width <= left + right or height <= top + bottom:
        return source.resize((width, height), Image.Resampling.LANCZOS)
    xs, ys = [0, left, source.width - right, source.width], [0, top, source.height - bottom, source.height]
    tx, ty = [0, left, width - right, width], [0, top, height - bottom, height]
    output = Image.new("RGBA", (width, height))
    for row in range(3):
        for col in range(3):
            piece = source.crop((xs[col], ys[row], xs[col + 1], ys[row + 1]))
            target = (tx[col + 1] - tx[col], ty[row + 1] - ty[row])
            if piece.size != target:
                piece = piece.resize(target, Image.Resampling.LANCZOS)
            output.alpha_composite(piece, (tx[col], ty[row]))
    return output


canvas = Image.new("RGBA", (1080, 1920), (33, 5, 19, 255))
font_path = "C:/Windows/Fonts/msyh.ttc"


def walk(index, x=0, y=0):
    node = items[index]
    if not node.get("_active", True):
        return
    x += node["_trs"]["array"][0]
    y += node["_trs"]["array"][1]
    width = round(node["_contentSize"]["width"])
    height = round(node["_contentSize"]["height"])
    left = round(540 + x - width * node["_anchorPoint"]["x"])
    top = round(960 - y - height * (1 - node["_anchorPoint"]["y"]))
    for ref in node.get("_components", []):
        component = items[ref["__id__"]]
        if component["__type__"] == "cc.Sprite":
            uuid = component["_spriteFrame"]["__uuid__"]
            path, border = frames[uuid]
            image = Image.open(path).convert("RGBA")
            image = sliced(image, width, height, border) if component["_type"] == 1 else image.resize((width, height), Image.Resampling.LANCZOS)
            canvas.alpha_composite(image, (left, top))
        elif component["__type__"] == "cc.Label" and component.get("_string"):
            family = component.get("_N$fontFamily", "Arial")
            bold = bool(component.get("_styleFlags", 0) & 1)
            if family == "Georgia":
                selected_font = "C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf"
            else:
                selected_font = "C:/Windows/Fonts/arialbd.ttf" if bold else font_path
            font = ImageFont.truetype(selected_font, component["_fontSize"])
            draw = ImageDraw.Draw(canvas)
            color = node["_color"]
            lines = component["_string"].split("\n")
            line_height = component["_lineHeight"]
            start_y = top + (height - line_height * len(lines)) / 2
            for n, line in enumerate(lines):
                draw.text((left + width / 2, start_y + n * line_height), line,
                          font=font, fill=(color["r"], color["g"], color["b"], 255), anchor="mt")
    for child in node.get("_children", []):
        walk(child["__id__"], x, y)


walk(1)
OUT.parent.mkdir(parents=True, exist_ok=True)
canvas.convert("RGB").save(OUT, optimize=True)
print(OUT)
