"""Build the Cocos 2.4 WithdrawPopup from validated DepositPopup node templates."""
import copy
import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DEPOSIT = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
TARGET = ROOT / "assets/recharge/bundle/prefabs/WithdrawPopup.prefab"
ASSETS = ROOT / "assets/recharge/bundle/recharge/deposit"
source = json.loads(DEPOSIT.read_text(encoding="utf-8-sig"))
items = [copy.deepcopy(source[0])]


def add(obj):
    index = len(items)
    items.append(obj)
    return index


def ref(index):
    return {"__id__": index}


def frame(name):
    folder = ASSETS.parent / "withdraw" if "_withdraw_" in name else ASSETS
    meta = json.loads((folder / (name + ".png.meta")).read_text(encoding="utf-8"))
    return meta["subMetas"][name]["uuid"]


def node(name, parent=None, size=(100, 100), pos=(0, 0), kind="container", image=None,
         value="", font=30, color=(255, 236, 178), active=True, anchor=(.5, .5)):
    template = source[6 if kind == "sprite" else 16 if kind == "label" else 5]
    obj = copy.deepcopy(template)
    obj["_name"] = name
    obj["_parent"] = ref(parent) if parent is not None else None
    obj["_children"] = []
    obj["_components"] = []
    obj["_active"] = active
    obj["_contentSize"] = {"__type__": "cc.Size", "width": size[0], "height": size[1]}
    obj["_anchorPoint"] = {"__type__": "cc.Vec2", "x": anchor[0], "y": anchor[1]}
    obj["_trs"]["array"][0:2] = list(pos)
    obj["_trs"]["array"][7:10] = [1, 1, 1]
    obj["_color"] = {"__type__": "cc.Color", "r": color[0], "g": color[1], "b": color[2], "a": 255}
    index = add(obj)
    if parent is not None:
        items[parent]["_children"].append(ref(index))
    if kind in ("sprite", "label"):
        component = copy.deepcopy(source[7 if kind == "sprite" else 17])
        component["node"] = ref(index)
        if kind == "sprite":
            component["_spriteFrame"] = {"__uuid__": frame(image)} if image else None
        else:
            component["_string"] = value
            component["_N$string"] = value
            component["_fontSize"] = font
            component["_lineHeight"] = int(font * 1.2)
        items[index]["_components"].append(ref(add(component)))
    info = copy.deepcopy(source[8])
    info["root"] = ref(1)
    info["asset"] = ref(0)
    info["fileId"] = uuid.uuid4().hex[:22]
    items[index]["_prefab"] = ref(add(info))
    return index


def edit(name, parent, size, pos, placeholder, mode, max_length):
    index = node(name, parent, size, pos)
    label_position = (0, 0)
    text = node("Text", index, (size[0] - 4, size[1]), label_position, "label", value="", font=32)
    hint = node("Placeholder", index, (size[0] - 4, size[1]), label_position, "label",
                value=placeholder, font=32, color=(208, 173, 160))
    items[items[text]["_components"][0]["__id__"]]["_N$horizontalAlign"] = 0
    items[items[hint]["_components"][0]["__id__"]]["_N$horizontalAlign"] = 0
    items[items[text]["_components"][0]["__id__"]]["_styleFlags"] = 0
    items[items[hint]["_components"][0]["__id__"]]["_styleFlags"] = 0
    component = {
        "__type__": "cc.EditBox", "_name": "", "_objFlags": 0, "node": ref(index), "_enabled": True,
        "_string": "", "_N$textLabel": ref(items[text]["_components"][0]["__id__"]),
        "_N$placeholderLabel": ref(items[hint]["_components"][0]["__id__"]),
        "_N$background": None, "returnType": 0, "_N$inputFlag": 5, "_N$inputMode": mode,
        "maxLength": max_length, "_N$stayOnTop": False, "_tabIndex": 0,
        "editingDidBegan": [], "textChanged": [], "editingDidEnded": [], "editingReturn": [], "_id": ""
    }
    items[index]["_components"].append(ref(add(component)))
    return index


root = node("WithdrawPopup", size=(1080, 1920))
items[0]["data"] = ref(root)
items[items[root]["_prefab"]["__id__"]]["fileId"] = ""
mask = node("Mask", root, (1080, 1920), kind="sprite", image="panel_deposit_mask")
panel = node("Panel", root, (1080, 1920))
node("Background", panel, (1000, 1794), kind="sprite", image="panel_deposit_background")

header = node("Header", panel, (960, 303), (0, 775))
node("Decoration", header, (960, 303), kind="sprite", image="decor_deposit_header")
node("WalletIcon", header, (105, 105), (-285, -15), "sprite", "icon_withdraw_wallet")
node("TitleLabel", header, (530, 105), (35, -10), "label", value="Withdraw", font=78, color=(255, 219, 107))
close = node("CloseButton", header, (90, 90), (462, 61), "sprite", "icon_deposit_selected")
items[items[close]["_components"][0]["__id__"]]["_spriteFrame"] = copy.deepcopy(source[20]["_spriteFrame"])

network = node("NetworkSummary", panel, (940, 100), (0, 620))
node("Background", network, (940, 100), kind="sprite", image="bar_deposit_info")
node("CoinIcon", network, (84, 72), (-400, 0), "sprite", "icon_deposit_coin")
node("SummaryLabel", network, (550, 70), (-85, 0), "label", value="Coins to USDT", font=34)
badge = node("NetworkBadge", network, (225, 75), (350, 0))
node("Background", badge, (225, 75), kind="sprite", image="card_deposit_amount_normal")
node("UsdtIcon", badge, (48, 48), (-84, 0), "sprite", "icon_deposit_usdt")
node("NetworkLabel", badge, (170, 64), (22, 0), "label", value="USDT · TRC20", font=24)

balance = node("BalanceCard", panel, (940, 150), (0, 470))
node("Background", balance, (940, 150), kind="sprite", image="card_withdraw_balance")
node("CoinIcon", balance, (90, 80), (-385, 0), "sprite", "icon_deposit_coin")
node("CaptionLabel", balance, (360, 55), (-95, 30), "label", value="Available Balance", font=33)
node("BalanceLabel", balance, (470, 75), (-65, -28), "label", value="--", font=60, color=(255, 215, 90))

amount = node("AmountSection", panel, (940, 175), (0, 280))
node("HeadingLabel", amount, (900, 55), (0, 75), "label", value="Withdrawal Amount (Coins)", font=37)
amount_field = node("AmountField", amount, (900, 95), (0, -50))
node("Background", amount_field, (900, 95), kind="sprite", image="card_deposit_amount_normal")
edit("AmountEditBox", amount_field, (610, 75), (-108, 0), "Enter Coins", 2, 12)
max_button = node("MaxButton", amount_field, (140, 65), (345, 0))
node("Background", max_button, (140, 65), kind="sprite", image="btn_deposit_purple_normal")
node("Label", max_button, (130, 60), kind="label", value="MAX", font=33)

address = node("AddressSection", panel, (940, 175), (0, 70))
node("HeadingLabel", address, (900, 55), (0, 65), "label", value="USDT-TRC20 Address", font=37)
address_field = node("AddressField", address, (900, 124), (0, -34))
node("Background", address_field, (900, 124), kind="sprite", image="frame_withdraw_address")
edit("AddressEditBox", address_field, (690, 75), (-65, 0), "Enter your TRC20 address", 6, 64)
paste = node("PasteButton", address_field, (74, 74), (386, 0))
node("Icon", paste, (60, 58), kind="sprite", image="icon_deposit_copy")

estimate = node("EstimateCard", panel, (940, 245), (0, -205))
node("Background", estimate, (940, 245), kind="sprite", image="card_deposit_address")
for name, y, caption, value in [("RateRow", 69, "Conversion rate", "--"), ("FeeRow", 2, "Network fee", "--"), ("ArrivalRow", -66, "Estimated arrival", "--")]:
    row = node(name, estimate, (850, 60), (0, y))
    node("CaptionLabel", row, (480, 55), (-170, 0), "label", value=caption, font=38)
    node("ValueLabel", row, (330, 55), (240, 0), "label", value=value, font=38, color=(255, 214, 96))

notice = node("Notice", panel, (940, 105), (0, -440))
node("Background", notice, (940, 105), kind="sprite", image="bar_deposit_info")
node("WarningIcon", notice, (80, 75), (-400, 0), "sprite", "icon_deposit_warning")
node("BodyLabel", notice, (800, 92), (28, 0), "label", value="Only USDT-TRC20 addresses are supported.\nFunds are reserved while review is pending.", font=30)

submit = node("SubmitButton", panel, (900, 105), (0, -600))
node("Background", submit, (900, 105), kind="sprite", image="btn_deposit_create_fitted")
node("Label", submit, (860, 90), kind="label", value="Request Withdrawal", font=42, color=(111, 39, 0))
history = node("HistoryButton", panel, (900, 90), (0, -735))
node("Background", history, (900, 90), kind="sprite", image="btn_deposit_history_fitted")
node("Icon", history, (80, 80), (-250, 0), "sprite", "icon_deposit_history")
node("Label", history, (680, 80), (45, 0), "label", value="Withdrawal History", font=39)
node("StatusMessage", panel, (800, 45), (0, -520), "label", value="", font=23)

confirm = node("ConfirmationView", panel, (940, 710), (0, -100), active=False)
node("Background", confirm, (940, 710), kind="sprite", image="card_deposit_address")
node("TitleLabel", confirm, (820, 70), (0, 278), "label", value="Confirm Withdrawal", font=45)
for name, y, caption in [("AddressRow", 170, "Address"), ("NetworkRow", 85, "Network"), ("CoinsRow", 0, "Coins"), ("FeeRow", -85, "Fee"), ("ArrivalRow", -170, "Estimated arrival")]:
    row = node(name, confirm, (810, 74), (0, y))
    node("CaptionLabel", row, (280, 65), (-255, 0), "label", value=caption, font=29)
    node("ValueLabel", row, (530, 65), (135, 0), "label", value="--", font=29)
for name, x, image, label in [("CancelButton", -215, "btn_deposit_history_fitted", "Cancel"), ("ConfirmButton", 215, "btn_deposit_create_fitted", "Confirm")]:
    btn = node(name, confirm, (400, 90), (x, -285))
    node("Background", btn, (400, 90), kind="sprite", image=image)
    node("Label", btn, (360, 80), kind="label", value=label, font=34, color=(111, 39, 0) if name == "ConfirmButton" else (255, 236, 178))

history_view = node("HistoryView", panel, (940, 1320), (0, -65), active=False)
node("Background", history_view, (940, 1320), kind="sprite", image="card_deposit_address")
node("TitleLabel", history_view, (800, 75), (0, 565), "label", value="Withdrawal History", font=46)
node("Content", history_view, (840, 1000), (0, -10))
back = node("BackButton", history_view, (830, 90), (0, -580))
node("Background", back, (830, 90), kind="sprite", image="btn_deposit_history_fitted")
node("Label", back, (780, 80), kind="label", value="Back to Withdraw", font=35)

TARGET.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
meta = json.loads((DEPOSIT.with_suffix(".prefab.meta")).read_text(encoding="utf-8"))
if TARGET.with_suffix(".prefab.meta").exists():
    meta["uuid"] = json.loads(TARGET.with_suffix(".prefab.meta").read_text(encoding="utf-8"))["uuid"]
else:
    meta["uuid"] = str(uuid.uuid4())
TARGET.with_suffix(".prefab.meta").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
print("Wrote", TARGET, "objects", len(items))
