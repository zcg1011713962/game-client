"""Apply audited spacing to the existing DepositPopup without rebuilding it."""

from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[3]
PREFAB = ROOT / "assets/recharge/bundle/prefabs/DepositPopup.prefab"
items = json.loads(PREFAB.read_text(encoding="utf-8"))


def at(path):
    index = 1
    for name in path.split("/"):
        index = next(ref["__id__"] for ref in items[index]["_children"]
                     if items[ref["__id__"]]["_name"] == name)
    return items[index]


def layout(path, y=None, h=None, w=None):
    target = at(path)
    if y is not None:
        target["_trs"]["array"][1] = y
    if h is not None:
        target["_contentSize"]["height"] = h
    if w is not None:
        target["_contentSize"]["width"] = w


layout("Panel/CreateOrderButton", y=75)
layout("Panel/OrderSummary", y=-90, h=140)
layout("Panel/OrderSummary/Background", h=140)
layout("Panel/PaymentSection", y=-350, h=350)
layout("Panel/PaymentSection/QRFrame", w=350, h=350)
layout("Panel/PaymentSection/QRFrame/Background", w=350, h=350)
layout("Panel/PaymentSection/QRFrame/QRPlaceholder", w=290, h=290)
layout("Panel/PaymentSection/QRFrame/QRRenderer", w=280, h=280)
layout("Panel/PaymentSection/AddressCard", h=350)
layout("Panel/PaymentSection/AddressCard/Background", h=350)
layout("Panel/Notice", y=-595)
layout("Panel/HistoryButton", y=-725)

for name in ("OrderAmountTitle", "CountdownTitle", "StatusTitle"):
    target = at("Panel/OrderSummary/" + name)
    target["_trs"]["array"][1] = 29
    label = next(items[ref["__id__"]] for ref in target["_components"]
                 if items[ref["__id__"]]["__type__"] == "cc.Label")
    label["_fontSize"] = 29
    label["_lineHeight"] = 37

for name in ("PayAmountLabel", "CountdownLabel", "StatusLabel"):
    at("Panel/OrderSummary/" + name)["_trs"]["array"][1] = -27

PREFAB.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
