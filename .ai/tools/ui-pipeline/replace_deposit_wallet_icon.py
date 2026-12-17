"""Prepare the gold wallet sprite and bind it to the existing DepositPopup."""

from pathlib import Path
from copy import deepcopy
import json
import uuid

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / ".ai/prototypes/deposit-assets/source/icon_deposit_wallet_gold_source.png"
OUTPUT = ROOT / "assets/recharge/bundle/recharge/deposit/icon_deposit_wallet_gold.png"
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"

image = Image.open(SOURCE).convert("RGBA")
alpha = image.getchannel("A").point(lambda value: 255 if value > 5 else 0)
box = alpha.getbbox()
if box is None:
    raise ValueError("Generated wallet image has no visible pixels")
image = image.crop(box)
size = 192
scale = min((size - 8) / image.width, (size - 8) / image.height)
image = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
sprite = Image.new("RGBA", (size, size))
sprite.alpha_composite(image, ((size - image.width) // 2, (size - image.height) // 2))
sprite.save(OUTPUT, optimize=True)

meta_path = OUTPUT.with_name(OUTPUT.name + ".meta")
if meta_path.exists():
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
else:
    reference = ROOT / "assets/recharge/bundle/recharge/deposit/icon_deposit_copy.png.meta"
    meta = deepcopy(json.loads(reference.read_text(encoding="utf-8")))
    meta["uuid"] = str(uuid.uuid4())
    key = next(iter(meta["subMetas"]))
    sub = meta["subMetas"].pop(key)
    sub["uuid"] = str(uuid.uuid4())
    sub["rawTextureUuid"] = meta["uuid"]
    meta["subMetas"][OUTPUT.stem] = sub
meta.update(width=size, height=size)
frame = next(iter(meta["subMetas"].values()))
frame.update(width=size, height=size, rawWidth=size, rawHeight=size)
meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

items = json.loads(PREFAB.read_text(encoding="utf-8"))
wallet = next(item for item in items if item.get("__type__") == "cc.Node" and item.get("_name") == "WalletIcon")
wallet["_contentSize"].update(width=120, height=120)
wallet["_trs"]["array"][0:2] = [-285, -10]
sprite_component = next(items[ref["__id__"]] for ref in wallet["_components"]
                        if items[ref["__id__"]]["__type__"] == "cc.Sprite")
sprite_component["_spriteFrame"] = {"__uuid__": frame["uuid"]}
PREFAB.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(OUTPUT)
