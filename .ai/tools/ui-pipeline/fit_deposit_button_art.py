"""Prepare generated blank button sprites at their exact Cocos node sizes."""

from copy import deepcopy
from pathlib import Path
import json
import uuid

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / ".ai/prototypes/deposit-assets/source"
ART = ROOT / "assets/recharge/bundle/recharge/deposit"
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
items = json.loads(PREFAB.read_text(encoding="utf-8"))


def at(path):
    index = 1
    for name in path.split("/"):
        index = next(ref["__id__"] for ref in items[index]["_children"]
                     if items[ref["__id__"]]["_name"] == name)
    return index


def fit_image(source, width, height):
    source = Image.open(source).convert("RGBA")
    bbox = source.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if bbox is None:
        raise ValueError("Button source is transparent")
    source = source.crop(bbox)
    visible_height = height - 4
    scaled_width = round(source.width * visible_height / source.height)
    source = source.resize((scaled_width, visible_height), Image.Resampling.LANCZOS)
    # Preserve both ends at equal scale; only the straight middle changes width.
    cap = min(round(visible_height * 0.9), (width - 4) // 3, source.width // 3)
    middle_width = width - 4 - 2 * cap
    result = Image.new("RGBA", (width, height))
    result.alpha_composite(source.crop((0, 0, cap, visible_height)), (2, 2))
    middle = source.crop((cap, 0, source.width - cap, visible_height))
    result.alpha_composite(middle.resize((middle_width, visible_height), Image.Resampling.LANCZOS), (2 + cap, 2))
    result.alpha_composite(source.crop((source.width - cap, 0, source.width, visible_height)),
                           (2 + cap + middle_width, 2))
    return result


def save_asset(name, image):
    path = ART / (name + ".png")
    image.save(path, optimize=True)
    meta_path = path.with_name(path.name + ".meta")
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
    else:
        meta = deepcopy(json.loads((ART / "btn_deposit_gold_normal.png.meta").read_text(encoding="utf-8")))
        meta["uuid"] = str(uuid.uuid4())
        old_key = next(iter(meta["subMetas"]))
        frame = meta["subMetas"].pop(old_key)
        frame["uuid"] = str(uuid.uuid4())
        frame["rawTextureUuid"] = meta["uuid"]
        frame.update(borderLeft=0, borderRight=0, borderTop=0, borderBottom=0)
        meta["subMetas"][name] = frame
    meta.update(width=image.width, height=image.height)
    frame = next(iter(meta["subMetas"].values()))
    frame.update(width=image.width, height=image.height,
                 rawWidth=image.width, rawHeight=image.height)
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return frame["uuid"]


cases = [
    ("btn_deposit_gold_round_source.png", "btn_deposit_create_fitted", 920, 120,
     "Panel/CreateOrderButton/Background"),
    ("btn_deposit_purple_round_source.png", "btn_deposit_history_fitted", 920, 116,
     "Panel/HistoryButton/Background"),
    ("btn_deposit_purple_round_source.png", "btn_deposit_copy_fitted", 460, 88,
     "Panel/PaymentSection/AddressCard/CopyAddressButton/Background"),
]
for source_name, output_name, width, height, node_path in cases:
    image = fit_image(SOURCE / source_name, width, height)
    frame_id = save_asset(output_name, image)
    node = items[at(node_path)]
    sprite = next(items[ref["__id__"]] for ref in node["_components"]
                  if items[ref["__id__"]]["__type__"] == "cc.Sprite")
    sprite["_spriteFrame"] = {"__uuid__": frame_id}
    sprite["_type"] = 0  # SIMPLE: art already matches the node size.

# Keep the history icon at the source aspect ratio and inside the button.
history_icon = items[at("Panel/HistoryButton/Icon")]
history_icon["_contentSize"].update(width=70, height=75)
history_icon["_trs"]["array"][0] = -205

PREFAB.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
