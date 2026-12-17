"""Refine the existing Cocos 2.4 DepositPopup without rebuilding node IDs."""

from copy import deepcopy
from pathlib import Path
import json
import uuid

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
ART = ROOT / "assets/recharge/bundle/recharge/deposit"
items = json.loads(PREFAB.read_text(encoding="utf-8"))


def child(parent, name):
    for ref in items[parent]["_children"]:
        index = ref["__id__"]
        if items[index]["_name"] == name:
            return index
    raise KeyError((parent, name))


def node(path):
    index = 1
    for part in path.split("/"):
        index = child(index, part)
    return index


def place(path, x=None, y=None, w=None, h=None, font=None):
    index = node(path)
    obj = items[index]
    pos = obj["_trs"]["array"]
    if x is not None:
        pos[0] = x
    if y is not None:
        pos[1] = y
    if w is not None:
        obj["_contentSize"]["width"] = w
    if h is not None:
        obj["_contentSize"]["height"] = h
    if font is not None:
        label = next(items[c["__id__"]] for c in obj["_components"]
                     if items[c["__id__"]]["__type__"] == "cc.Label")
        label["_fontSize"] = font
        label["_lineHeight"] = font + 8
    return index


def set_text(path, value):
    obj = items[node(path)]
    label = next(items[c["__id__"]] for c in obj["_components"]
                 if items[c["__id__"]]["__type__"] == "cc.Label")
    label["_string"] = value
    label["_N$string"] = value


def add_label(parent_path, name, x, y, w, h, value, font, color):
    parent = node(parent_path)
    if any(items[ref["__id__"]]["_name"] == name for ref in items[parent]["_children"]):
        path = parent_path + "/" + name
        place(path, x=x, y=y, w=w, h=h, font=font)
        set_text(path, value)
        return
    source = items[node("Panel/OrderSummary/PayAmountLabel")]
    label_source = next(items[c["__id__"]] for c in source["_components"]
                        if items[c["__id__"]]["__type__"] == "cc.Label")
    prefab_source = items[source["_prefab"]["__id__"]]
    obj = deepcopy(source)
    index = len(items)
    obj["_name"] = name
    obj["_parent"] = {"__id__": parent}
    obj["_children"] = []
    obj["_components"] = [{"__id__": index + 1}]
    obj["_prefab"] = {"__id__": index + 2}
    obj["_contentSize"].update(width=w, height=h)
    obj["_trs"]["array"][0:2] = [x, y]
    obj["_color"].update(r=color[0], g=color[1], b=color[2], a=255)
    label = deepcopy(label_source)
    label["node"] = {"__id__": index}
    label["_string"] = value
    label["_N$string"] = value
    label["_fontSize"] = font
    label["_lineHeight"] = font + 8
    info = deepcopy(prefab_source)
    info["fileId"] = uuid.uuid4().hex[:22]
    items[parent]["_children"].append({"__id__": index})
    items.extend([obj, label, info])


def make_qr_placeholder():
    """A deliberately non-scannable visual placeholder, never a payment code."""
    path = ART / "icon_deposit_qr_placeholder.png"
    size, modules, cell, inset = 288, 25, 9, 31
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    white = (255, 255, 255, 255)
    for x in range(modules):
        for y in range(modules):
            if (x * 17 + y * 13 + x * y * 7) % 11 < 5:
                draw.rectangle((inset + x * cell, inset + y * cell,
                                inset + (x + 1) * cell - 1, inset + (y + 1) * cell - 1), fill=white)
    for x, y in ((0, 0), (modules - 7, 0), (0, modules - 7)):
        px, py = inset + x * cell, inset + y * cell
        draw.rectangle((px, py, px + 7 * cell - 1, py + 7 * cell - 1), fill=white)
        draw.rectangle((px + cell, py + cell, px + 6 * cell - 1, py + 6 * cell - 1), fill=(0, 0, 0, 0))
        draw.rectangle((px + 2 * cell, py + 2 * cell, px + 5 * cell - 1, py + 5 * cell - 1), fill=white)
    # Blank center makes it visually clear this is a placeholder, not a valid address.
    draw.rectangle((112, 112, 175, 175), fill=(0, 0, 0, 0))
    image.save(path)
    meta_path = path.with_name(path.name + ".meta")
    if not meta_path.exists():
        reference = json.loads((ART / "icon_deposit_copy.png.meta").read_text(encoding="utf-8"))
        meta = deepcopy(reference)
        meta["uuid"] = str(uuid.uuid4())
        meta["width"] = size
        meta["height"] = size
        key = next(iter(meta["subMetas"]))
        sub = meta["subMetas"].pop(key)
        sub["uuid"] = str(uuid.uuid4())
        sub["rawTextureUuid"] = meta["uuid"]
        sub.update(width=size, height=size, rawWidth=size, rawHeight=size)
        meta["subMetas"][path.stem] = sub
        meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    return next(iter(meta["subMetas"].values()))["uuid"]


def add_qr_sprite(frame_uuid):
    parent = node("Panel/PaymentSection/QRFrame")
    source = items[node("Panel/PaymentSection/QRFrame/WaitingImage")]
    sprite_source = next(items[c["__id__"]] for c in source["_components"]
                         if items[c["__id__"]]["__type__"] == "cc.Sprite")
    prefab_source = items[source["_prefab"]["__id__"]]
    index = len(items)
    obj = deepcopy(source)
    obj["_name"] = "QRPlaceholder"
    obj["_active"] = True
    obj["_parent"] = {"__id__": parent}
    obj["_components"] = [{"__id__": index + 1}]
    obj["_prefab"] = {"__id__": index + 2}
    obj["_contentSize"].update(width=272, height=272)
    obj["_trs"]["array"][0:2] = [0, 0]
    sprite = deepcopy(sprite_source)
    sprite["node"] = {"__id__": index}
    sprite["_spriteFrame"] = {"__uuid__": frame_uuid}
    info = deepcopy(prefab_source)
    info["fileId"] = uuid.uuid4().hex[:22]
    items[parent]["_children"].append({"__id__": index})
    items.extend([obj, sprite, info])


def main():
    place("Panel/Header/WalletIcon", x=-288, y=-13, w=108, h=108)
    place("Panel/Header/TitleLabel", x=36, y=-11, w=560, h=106, font=76)
    place("Panel/RateSummary", y=645)
    place("Panel/RateSummary/CoinIcon", x=-370, w=112, h=95)
    place("Panel/RateSummary/RateLabel", x=-105, w=460, h=75, font=39)
    place("Panel/RateSummary/NetworkBadge", x=326, w=252, h=87)
    place("Panel/RateSummary/NetworkLabel", x=326, w=240, h=74, font=29)
    place("Panel/AmountSection", y=354)
    place("Panel/AmountSection/HeadingLabel", y=198, font=48)
    place("Panel/AmountSection/AmountGrid", y=-15, h=360)
    for value in (10, 20, 50, 100, 500, "Custom"):
        base = f"Panel/AmountSection/AmountGrid/Amount{value}"
        place(base, y=95 if value in (10, 20, 50) else -95, h=150)
        place(base + "/Background", h=150)
        place(base + "/SelectedBackground", h=150)
        place(base + "/ValueLabel", y=19, w=260, h=68,
              font=42 if value == "Custom" else 58)
        place(base + "/CoinsLabel", y=-42, w=265, h=46, font=26)
        place(base + "/SelectedIcon", x=124, y=69, w=55, h=56)
    place("Panel/CreateOrderButton", y=45, h=120)
    place("Panel/CreateOrderButton/Background", h=120)
    place("Panel/CreateOrderButton/Label", h=88, font=52)
    place("Panel/OrderSummary", y=-125, h=140)
    place("Panel/OrderSummary/Background", h=140)
    for path, x, w, font in (("PayAmountLabel", -304, 290, 40),
                             ("CountdownLabel", 0, 225, 40),
                             ("StatusLabel", 305, 270, 32)):
        place("Panel/OrderSummary/" + path, x=x, y=-27, w=w, h=62, font=font)
    add_label("Panel/OrderSummary", "OrderAmountTitle", -304, 28, 290, 42,
              "订单金额", 28, (255, 245, 225))
    add_label("Panel/OrderSummary", "CountdownTitle", 0, 28, 225, 42,
              "倒计时", 28, (255, 245, 225))
    add_label("Panel/OrderSummary", "StatusTitle", 305, 28, 270, 42,
              "状态", 28, (255, 245, 225))
    place("Panel/PaymentSection", y=-380, h=350)
    place("Panel/PaymentSection/QRFrame", w=350, h=350)
    place("Panel/PaymentSection/QRFrame/Background", w=350, h=350)
    place("Panel/PaymentSection/QRFrame/QRRenderer", w=280, h=280)
    place("Panel/PaymentSection/QRFrame/WaitingImage")
    items[node("Panel/PaymentSection/QRFrame/WaitingImage")]["_active"] = False
    items[node("Panel/PaymentSection/QRFrame/WaitingLabel")]["_active"] = False
    if not any(items[r["__id__"]]["_name"] == "QRPlaceholder" for r in items[node("Panel/PaymentSection/QRFrame")]["_children"]):
        add_qr_sprite(make_qr_placeholder())
    place("Panel/PaymentSection/QRFrame/QRPlaceholder", w=290, h=290)
    place("Panel/PaymentSection/AddressCard", h=350)
    place("Panel/PaymentSection/AddressCard/Background", h=350)
    place("Panel/PaymentSection/AddressCard/TitleLabel", y=123, font=39)
    place("Panel/PaymentSection/AddressCard/AddressLabel", y=8, h=110)
    place("Panel/PaymentSection/AddressCard/CopyAddressButton", y=-117, h=94)
    place("Panel/PaymentSection/AddressCard/CopyAddressButton/Background", h=94)
    place("Panel/PaymentSection/AddressCard/CopyAddressButton/Icon", x=-137, w=58, h=56)
    place("Panel/PaymentSection/AddressCard/CopyAddressButton/Label", x=27, w=285, h=65, font=37)
    place("Panel/Notice", y=-640)
    place("Panel/Notice/Icon", x=-390, w=82, h=75)
    place("Panel/HistoryButton", y=-770, h=116)
    place("Panel/HistoryButton/Background", h=116)
    place("Panel/HistoryButton/Icon", x=-200, w=75, h=80)
    place("Panel/HistoryButton/Label", x=48, w=540, h=85, font=47)
    PREFAB.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
