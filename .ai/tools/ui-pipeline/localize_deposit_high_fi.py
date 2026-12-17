"""Match DepositPopup's static copy and network badge to the approved mockup."""

from copy import deepcopy
from pathlib import Path
import json
import uuid

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
ART = ROOT / "assets/recharge/bundle/recharge/deposit"
items = json.loads(PREFAB.read_text(encoding="utf-8"))


def at(path):
    index = 1
    for name in path.split("/"):
        index = next(ref["__id__"] for ref in items[index]["_children"]
                     if items[ref["__id__"]]["_name"] == name)
    return index


def label(path, value, font=None, color=None, family="Arial", bold=False, width=None, x=None):
    obj = items[at(path)]
    comp = next(items[ref["__id__"]] for ref in obj["_components"]
                if items[ref["__id__"]]["__type__"] == "cc.Label")
    comp["_string"] = value
    comp["_N$string"] = value
    comp["_N$fontFamily"] = family
    comp["_styleFlags"] = 1 if bold else 0
    if font is not None:
        comp["_fontSize"] = font
        comp["_lineHeight"] = font + 8
    if color is not None:
        obj["_color"].update(r=color[0], g=color[1], b=color[2], a=255)
    if width is not None:
        obj["_contentSize"]["width"] = width
    if x is not None:
        obj["_trs"]["array"][0] = x


GOLD = (255, 220, 112)
WHITE = (255, 245, 232)
DARK = (113, 32, 12)

label("Panel/Header/TitleLabel", "Deposit", 80, GOLD, "Georgia", True)
label("Panel/RateSummary/RateLabel", "1 USDT ≈ 100 Coins", 38, GOLD, "Georgia", True, 475)
label("Panel/RateSummary/NetworkLabel", "USDT · TRC20", 24, WHITE, width=160, x=322)
badge = items[at("Panel/RateSummary/NetworkBadge")]
badge["_trs"]["array"][0] = 320
badge["_contentSize"]["width"] = 276
label("Panel/AmountSection/HeadingLabel", "Choose Amount (USDT)", 48, GOLD, "Georgia", True)
for value in (10, 20, 50, 100, 500):
    path = f"Panel/AmountSection/AmountGrid/Amount{value}"
    label(path + "/ValueLabel", str(value), 59, GOLD, "Georgia", True)
    items[at(path + "/ValueLabel")]["_trs"]["array"][1] = 1
    label(path + "/CoinsLabel", f"≈ {value * 100:,} Coins", 25, WHITE)
label("Panel/AmountSection/AmountGrid/AmountCustom/ValueLabel", "Custom", 45, GOLD, "Georgia", True)
items[at("Panel/AmountSection/AmountGrid/AmountCustom/ValueLabel")]["_trs"]["array"][1] = 1
label("Panel/AmountSection/AmountGrid/AmountCustom/CoinsLabel", "≈ -- Coins", 25, WHITE)
label("Panel/CreateOrderButton/Label", "Create Deposit Order", 53, DARK, "Georgia", True)
label("Panel/OrderSummary/OrderAmountTitle", "Order Amount", 27, WHITE)
label("Panel/OrderSummary/CountdownTitle", "Countdown", 27, WHITE)
label("Panel/OrderSummary/StatusTitle", "Status", 27, WHITE)
label("Panel/OrderSummary/PayAmountLabel", "-- USDT", 43, GOLD, "Georgia", True)
label("Panel/OrderSummary/CountdownLabel", "--:--", 43, GOLD, "Georgia", True)
label("Panel/OrderSummary/StatusLabel", "Awaiting order", 28, WHITE, width=282)
label("Panel/PaymentSection/QRFrame/WaitingLabel", "Waiting for order", 25, WHITE)
label("Panel/PaymentSection/AddressCard/TitleLabel", "TRC20 Address", 41, GOLD, "Georgia", True)
label("Panel/PaymentSection/AddressCard/AddressLabel", "--------------------", 29, WHITE)
label("Panel/PaymentSection/AddressCard/CopyAddressButton/Label", "Copy Address", 34, WHITE, "Georgia", True, 300)
label("Panel/Notice/BodyLabel", "Please use the USDT (TRC20) network to deposit,\nand transfer the exact amount shown in the order.", 26, WHITE, width=765)
label("Panel/HistoryButton/Label", "Deposit History", 48, WHITE, "Georgia", True, 550)


def save_icon(name, image):
    path = ART / (name + ".png")
    image.save(path, optimize=True)
    meta_path = path.with_name(path.name + ".meta")
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
    else:
        meta = deepcopy(json.loads((ART / "icon_deposit_copy.png.meta").read_text(encoding="utf-8")))
        meta["uuid"] = str(uuid.uuid4())
        old_key = next(iter(meta["subMetas"]))
        sub = meta["subMetas"].pop(old_key)
        sub["uuid"] = str(uuid.uuid4())
        sub["rawTextureUuid"] = meta["uuid"]
        meta["subMetas"][name] = sub
    meta.update(width=image.width, height=image.height)
    frame = next(iter(meta["subMetas"].values()))
    frame.update(width=image.width, height=image.height,
                 rawWidth=image.width, rawHeight=image.height)
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return frame["uuid"]


def usdt_icon():
    image = Image.new("RGBA", (128, 128))
    draw = ImageDraw.Draw(image)
    draw.ellipse((4, 4, 123, 123), fill=(22, 185, 129, 255), outline=(94, 255, 194, 255), width=4)
    font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 86)
    draw.text((64, 58), "T", font=font, fill="white", anchor="mm", stroke_width=1)
    draw.rounded_rectangle((28, 41, 100, 47), radius=3, fill="white")
    return image


def tron_icon():
    image = Image.new("RGBA", (128, 128))
    draw = ImageDraw.Draw(image)
    red = (246, 50, 68, 255)
    draw.ellipse((4, 4, 123, 123), fill=(100, 9, 34, 255), outline=red, width=4)
    draw.line([(31, 28), (97, 35), (68, 104), (31, 28)], fill=(255, 220, 225, 255), width=7, joint="curve")
    draw.line([(31, 28), (74, 66), (97, 35)], fill=(255, 220, 225, 255), width=5, joint="curve")
    draw.line([(74, 66), (68, 104)], fill=(255, 220, 225, 255), width=5)
    return image


def add_sprite(parent_path, name, x, w, h, frame, y=0):
    parent = at(parent_path)
    for ref in items[parent]["_children"]:
        if items[ref["__id__"]]["_name"] == name:
            obj = items[ref["__id__"]]
            obj["_trs"]["array"][0] = x
            obj["_trs"]["array"][1] = y
            obj["_contentSize"].update(width=w, height=h)
            comp = next(items[r["__id__"]] for r in obj["_components"]
                        if items[r["__id__"]]["__type__"] == "cc.Sprite")
            comp["_spriteFrame"] = {"__uuid__": frame}
            return
    source = items[at("Panel/RateSummary/CoinIcon")]
    sprite_source = next(items[r["__id__"]] for r in source["_components"]
                         if items[r["__id__"]]["__type__"] == "cc.Sprite")
    info_source = items[source["_prefab"]["__id__"]]
    index = len(items)
    obj = deepcopy(source)
    obj["_name"] = name
    obj["_parent"] = {"__id__": parent}
    obj["_components"] = [{"__id__": index + 1}]
    obj["_prefab"] = {"__id__": index + 2}
    obj["_trs"]["array"][0:2] = [x, y]
    obj["_contentSize"].update(width=w, height=h)
    sprite = deepcopy(sprite_source)
    sprite["node"] = {"__id__": index}
    sprite["_spriteFrame"] = {"__uuid__": frame}
    info = deepcopy(info_source)
    info["fileId"] = uuid.uuid4().hex[:22]
    items[parent]["_children"].append({"__id__": index})
    items.extend([obj, sprite, info])


usdt_frame = save_icon("icon_deposit_usdt", usdt_icon())
tron_frame = save_icon("icon_deposit_tron", tron_icon())
add_sprite("Panel/RateSummary", "UsdtIcon", 214, 48, 48, usdt_frame)
add_sprite("Panel/RateSummary", "TronIcon", 431, 44, 44, tron_frame)

divider = Image.new("RGBA", (4, 100))
divider_draw = ImageDraw.Draw(divider)
for y in range(100):
    alpha = round(145 * (1 - abs(y - 49.5) / 50))
    divider_draw.line((1, y, 2, y), fill=(255, 216, 132, alpha), width=2)
divider_frame = save_icon("decor_deposit_order_divider", divider)
add_sprite("Panel/OrderSummary", "AmountDivider", -150, 4, 95, divider_frame)
add_sprite("Panel/OrderSummary", "StatusDivider", 150, 4, 95, divider_frame)

field = Image.new("RGBA", (500, 100))
field_draw = ImageDraw.Draw(field)
field_draw.rounded_rectangle((4, 4, 495, 95), radius=24,
                             fill=(76, 0, 38, 65), outline=(255, 83, 170, 220), width=3)
field_frame = save_icon("frame_deposit_address_field", field)
add_sprite("Panel/PaymentSection/AddressCard", "AddressField", 0, 470, 90, field_frame, y=8)

PREFAB.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
