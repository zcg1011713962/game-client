"""Build the editable Royal Slots Cocos 2.4.11 scene from same-version templates."""
import copy
import json
import uuid
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
bundle = ROOT / "assets/royal_slots/bundle"
scene_path = bundle / "RoyalSlots.fire"
ui = bundle / "ui"
ui.mkdir(parents=True, exist_ok=True)


def uid():
    return str(uuid.uuid4())


def compressed(value):
    alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    raw = value.replace("-", "")
    result = raw[:5]
    for index in range(5, len(raw), 3):
        number = int(raw[index:index + 3], 16)
        result += alphabet[number >> 6] + alphabet[number & 63]
    return result


def write_meta(path, importer="folder", **extra):
    meta = {"ver": "1.1.3" if importer == "folder" else "1.1.0", "uuid": uid(), "importer": importer}
    meta.update(extra)
    meta["subMetas"] = {}
    path.with_name(path.name + ".meta").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    return meta["uuid"]


for folder in [ROOT / "assets/royal_slots", bundle, ui, bundle / "scripts"]:
    if not folder.with_name(folder.name + ".meta").exists():
        if folder == bundle:
            write_meta(folder, isBundle=True, bundleName="royal_slots", priority=7,
                       compressionType={}, optimizeHotUpdate={}, inlineSpriteFrames={}, isRemoteBundle={})
        else:
            write_meta(folder)

for script in ["RoyalSlotsApi.ts", "RoyalSlotsScene.ts"]:
    path = bundle / "scripts" / script
    if not path.with_name(path.name + ".meta").exists():
        write_meta(path, importer="typescript", isPlugin=False, loadPluginInWeb=True,
                   loadPluginInNative=True, loadPluginInEditor=False)

scene_script_meta = json.loads((bundle / "scripts/RoyalSlotsScene.ts.meta").read_text(encoding="utf-8"))

pixel = ui / "panel_flat.png"
if not pixel.exists():
    Image.new("RGBA", (8, 8), (255, 255, 255, 255)).save(pixel)
pixel_meta = pixel.with_name(pixel.name + ".meta")
if not pixel_meta.exists():
    texture_id, frame_id = uid(), uid()
    pixel_meta.write_text(json.dumps({
        "ver": "2.3.7", "uuid": texture_id, "importer": "texture", "type": "sprite",
        "wrapMode": "clamp", "filterMode": "bilinear", "premultiplyAlpha": False,
        "genMipmaps": False, "packable": True, "width": 8, "height": 8, "platformSettings": {},
        "subMetas": {"panel_flat": {
            "ver": "1.0.6", "uuid": frame_id, "importer": "sprite-frame",
            "rawTextureUuid": texture_id, "trimType": "auto", "trimThreshold": 1,
            "rotated": False, "offsetX": 0, "offsetY": 0, "trimX": 0, "trimY": 0,
            "width": 8, "height": 8, "rawWidth": 8, "rawHeight": 8,
            "borderTop": 0, "borderBottom": 0, "borderLeft": 0, "borderRight": 0,
            "subMetas": {}
        }}
    }, indent=2), encoding="utf-8")
frame_id = json.loads(pixel_meta.read_text(encoding="utf-8"))["subMetas"]["panel_flat"]["uuid"]

template = json.loads((ROOT / "assets/scene/hall.fire").read_text(encoding="utf-8"))
card = json.loads((ROOT / "assets/hall/bundle/prefabs/HallGameCard.prefab").read_text(encoding="utf-8"))
label_template = next(item for item in card if item.get("__type__") == "cc.Label")
sprite_template = next(item for item in card if item.get("__type__") == "cc.Sprite")
objects = [copy.deepcopy(template[i]) for i in [0, 1, 2, 3, 4, 12, 13]]
objects[1]["_children"] = [{"__id__": 2}]
objects[1]["_active"] = False
objects[1]["_id"] = uid()
objects[2]["_children"] = [{"__id__": 3}]
objects[2]["_components"] = [{"__id__": 5}, {"__id__": 6}]
objects[2]["_id"] = compressed(uid())
objects[3]["_id"] = compressed(uid())
objects[4]["_id"] = compressed(uid())
objects[5]["_id"] = compressed(uid())
objects[6]["_id"] = compressed(uid())


def node(name, parent, x, y, width, height, *, active=True, color=None, text=None, size=34, background=None):
    if background is not None and text is not None:
        node(name + "Background", parent, x, y, width, height, active=active, background=background)
        background = None
    item = copy.deepcopy(template[8])
    idx = len(objects)
    item["_name"] = name
    item["_parent"] = {"__id__": parent}
    item["_children"] = []
    item["_components"] = []
    item["_prefab"] = None
    item["_active"] = active
    item["_contentSize"]["width"] = width
    item["_contentSize"]["height"] = height
    item["_trs"]["array"][0:2] = [x, y]
    item["_id"] = compressed(uid())
    objects.append(item)
    objects[parent]["_children"].append({"__id__": idx})
    if background:
        item["_color"].update(dict(zip(["r", "g", "b", "a"], background)))
        sprite = copy.deepcopy(sprite_template)
        sprite["node"] = {"__id__": idx}
        sprite["_spriteFrame"] = {"__uuid__": frame_id}
        sprite["_sizeMode"] = 0
        sprite["_id"] = ""
        item["_components"].append({"__id__": len(objects)})
        objects.append(sprite)
    if text is not None:
        item["_color"].update(dict(zip(["r", "g", "b", "a"], color or (255, 240, 205, 255))))
        label = copy.deepcopy(label_template)
        label["node"] = {"__id__": idx}
        label["_string"] = label["_N$string"] = text
        label["_fontSize"] = size
        label["_lineHeight"] = int(size * 1.18)
        label["_N$horizontalAlign"] = 1
        label["_N$verticalAlign"] = 1
        label["_N$overflow"] = 2
        label["_id"] = ""
        item["_components"].append({"__id__": len(objects)})
        objects.append(label)
    return idx


canvas = 2
node("Background", canvas, 0, 0, 1080, 1920, background=(38, 5, 32, 255))
top = node("TopBar", canvas, 0, 820, 1080, 180)
node("BackButton", top, -430, 0, 170, 80, text="Back", size=40, background=(98, 9, 60, 255))
balance = node("BalanceArea", top, 310, 0, 390, 84, background=(95, 16, 53, 255))
node("CoinIcon", balance, -145, 0, 80, 70, text="●", size=65, color=(255, 205, 52, 255))
node("BalanceLabel", balance, 30, 0, 260, 70, text="--", size=42)
brand = node("BrandArea", canvas, 0, 595, 760, 190)
node("Crown", brand, 0, 65, 180, 100, text="♛", size=90, color=(255, 198, 45, 255))
node("TitleLabel", brand, 0, -35, 760, 100, text="ROYAL SLOTS", size=68, color=(255, 212, 75, 255))
reels = node("ReelsArea", canvas, 0, 135, 930, 715, background=(190, 126, 26, 255))
node("ReelFrame", reels, 0, 0, 900, 680, background=(76, 13, 55, 255))
viewport = node("ReelViewport", reels, 0, 0, 860, 630)
for column in range(5):
    reel = node(f"Reel0{column + 1}", viewport, -344 + column * 172, 0, 158, 625, background=(118, 13, 69, 255))
    for row in range(3):
        node(f"Symbol0{row + 1}", reel, 0, 210 - row * 210, 148, 182,
             text="7", size=130, color=(255, 211, 59, 255), background=(81, 8, 46, 255))
node("WinLineLayer", reels, 0, 0, 860, 630)
result = node("ResultArea", canvas, 0, -320, 900, 130, background=(99, 12, 55, 255))
node("ResultLabel", result, 0, 28, 860, 58, text="Choose a bet and spin", size=34)
node("WinAmountLabel", result, 0, -37, 600, 70, text="0", size=55, color=(255, 211, 70, 255))
bet = node("BetArea", canvas, 0, -530, 900, 180)
node("BetTitle", bet, 0, 65, 460, 50, text="BET COINS", size=32)
node("MinusButton", bet, -310, -30, 120, 105, text="−", size=75, background=(122, 17, 71, 255))
node("BetAmountLabel", bet, 0, -30, 390, 100, text="--", size=58, background=(85, 12, 48, 255))
node("PlusButton", bet, 310, -30, 120, 105, text="+", size=75, background=(122, 17, 71, 255))
node("SpinButton", canvas, 0, -700, 540, 115, text="SPIN", size=70,
     color=(111, 42, 0, 255), background=(255, 185, 37, 255))
secondary = node("SecondaryActions", canvas, 0, -845, 900, 95)
node("PaytableButton", secondary, -235, 0, 420, 75, text="PAYTABLE", size=34, background=(117, 20, 82, 255))
node("HistoryButton", secondary, 235, 0, 420, 75, text="HISTORY", size=34, background=(117, 20, 82, 255))
overlay = node("OverlayLayer", canvas, 0, 0, 1080, 1920)
history = node("HistoryPopup", overlay, 0, 0, 930, 1320, active=False, background=(69, 8, 46, 255))
node("Title", history, 0, 540, 740, 90, text="SPIN HISTORY", size=54, color=(255, 213, 75, 255))
node("CloseButton", history, 390, 545, 90, 90, text="×", size=70)
for index in range(8):
    node(f"Row0{index + 1}", history, 0, 400 - index * 110, 820, 95,
         text="", size=31, background=(105, 15, 65, 255))
node("PreviousButton", history, -300, -550, 230, 75, text="PREV", size=35)
node("PageLabel", history, 0, -550, 150, 75, text="1 / 1", size=34)
node("NextButton", history, 300, -550, 230, 75, text="NEXT", size=35)
paytable = node("PaytablePopup", overlay, 0, 0, 930, 1320, active=False, background=(69, 8, 46, 255))
node("Title", paytable, 0, 540, 740, 90, text="PAYTABLE", size=54, color=(255, 213, 75, 255))
node("CloseButton", paytable, 390, 545, 90, 90, text="×", size=70)
for index in range(7):
    node(f"Row0{index + 1}", paytable, 0, 380 - index * 135, 840, 95,
         text="", size=31, background=(105, 15, 65, 255))

script = {"__type__": compressed(scene_script_meta["uuid"]), "_name": "", "_objFlags": 0,
          "node": {"__id__": canvas}, "_enabled": True, "_id": compressed(uid())}
objects[canvas]["_components"].append({"__id__": len(objects)})
objects.append(script)
scene_id = uid()
scene_path.write_text(json.dumps(objects, ensure_ascii=False, indent=2), encoding="utf-8")
if not scene_path.with_name(scene_path.name + ".meta").exists():
    write_meta(scene_path, importer="scene", asyncLoadAssets=False, autoReleaseAssets=False)
print(f"Wrote {scene_path} with {len(objects)} serialized objects")
