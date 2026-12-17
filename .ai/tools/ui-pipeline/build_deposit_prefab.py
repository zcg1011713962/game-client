"""Build the serialized Cocos Creator 2.4.11 DepositPopup prototype.

Uses component and texture-meta schemas copied from this project. The generated
prefab is editor-visible and contains no runtime-drawn UI. Business logic is
intentionally not attached in this asset/layout stage.
"""

from pathlib import Path
from copy import deepcopy
import json
import uuid

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "assets/recharge/bundle/recharge/deposit"
PREFABS = ROOT / "assets/recharge/bundle/prefabs"
PREFAB = PREFABS / "DepositPopup.prefab"
RECHARGE = json.loads((PREFABS / "RechargePopup.prefab").read_text(encoding="utf-8"))
TOAST = json.loads((ROOT / "assets/resources/prefabs/ToastPrefab.prefab").read_text(encoding="utf-8"))
NODE = next(item for item in TOAST if item.get("__type__") == "cc.Node")
SPRITE = next(item for item in TOAST if item.get("__type__") == "cc.Sprite")
LABEL = next(item for item in TOAST if item.get("__type__") == "cc.Label")
PREFAB_INFO = next(item for item in TOAST if item.get("__type__") == "cc.PrefabInfo")
BUTTON = next(item for item in RECHARGE if item.get("__type__") == "cc.Button") if any(item.get("__type__") == "cc.Button" for item in RECHARGE) else None


def save_meta(path, frame_name=None, sliced=False):
    meta_path = path.with_name(path.name + ".meta")
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        sub = next(iter(meta["subMetas"].values()))
        im = Image.open(path)
        meta.update({"width": im.width, "height": im.height})
        sub.update({"width": im.width, "height": im.height,
                    "rawWidth": im.width, "rawHeight": im.height})
        if sliced:
            sub.update({"borderLeft": 85, "borderRight": 85,
                        "borderTop": min(32, im.height // 4),
                        "borderBottom": min(32, im.height // 4)})
        meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return next(iter(meta["subMetas"].values()))["uuid"]
    if frame_name is None:
        frame_name = path.stem
    im = Image.open(path)
    texture_id, frame_id = str(uuid.uuid4()), str(uuid.uuid4())
    inset_x = 85 if sliced else 0
    inset_y = min(32, im.height // 4) if sliced else 0
    meta = {
        "ver": "2.3.7", "uuid": texture_id, "importer": "texture", "type": "sprite",
        "wrapMode": "clamp", "filterMode": "bilinear", "premultiplyAlpha": False,
        "genMipmaps": False, "packable": True, "width": im.width, "height": im.height,
        "platformSettings": {}, "subMetas": {frame_name: {
            "ver": "1.0.6", "uuid": frame_id, "importer": "sprite-frame", "rawTextureUuid": texture_id,
            "trimType": "auto", "trimThreshold": 1, "rotated": False,
            "offsetX": 0, "offsetY": 0, "trimX": 0, "trimY": 0,
            "width": im.width, "height": im.height, "rawWidth": im.width, "rawHeight": im.height,
            "borderTop": inset_y, "borderBottom": inset_y,
            "borderLeft": inset_x, "borderRight": inset_x, "subMetas": {}
        }}
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return frame_id


def frame(path):
    meta = json.loads(path.with_name(path.name + ".meta").read_text(encoding="utf-8"))
    return next(iter(meta["subMetas"].values()))["uuid"]


def setup_assets():
    ids = {}
    for path in sorted(ART.glob("*.png")):
        ids[path.stem] = save_meta(path, sliced=path.stem.startswith(("btn_", "bar_", "card_")))
    mask = ART / "panel_deposit_mask.png"
    if not mask.exists():
        Image.new("RGBA", (4, 4), (0, 0, 0, 185)).save(mask)
    ids[mask.stem] = save_meta(mask)
    for key, path in {
        "wallet": ROOT / "assets/recharge/bundle/recharge/deposit/icon_deposit_wallet_gold.png",
        "coin": ROOT / "assets/hall/bundle/hall/common/popup_coin_left.png",
        "close": ROOT / "assets/hall/bundle/hall/common/popup_close.png",
    }.items():
        ids[key] = frame(path)
    return ids


def build():
    frames = setup_assets()
    old_meta = PREFAB.with_name(PREFAB.name + ".meta")
    prefab_uuid = json.loads(old_meta.read_text(encoding="utf-8"))["uuid"] if old_meta.exists() else str(uuid.uuid4())
    if not old_meta.exists():
        old_meta.write_text(json.dumps({"ver": "1.3.2", "uuid": prefab_uuid, "importer": "prefab", "optimizationPolicy": "AUTO", "asyncLoadAssets": False, "readonly": False, "subMetas": {}}, indent=2) + "\n", encoding="utf-8")
    data = [deepcopy(TOAST[0])]
    data[0]["_name"] = "DepositPopup"
    data[0]["data"] = {"__id__": 1}
    seen_fileids = set()

    def add(name, parent=None, x=0, y=0, w=100, h=100, image=None, label=None,
            font=30, color=(255, 245, 216), active=True, wrap=False, sliced=False):
        node = deepcopy(NODE)
        index = len(data)
        node["_name"] = name
        node["_parent"] = {"__id__": parent} if parent is not None else None
        node["_children"] = []
        node["_components"] = []
        node["_active"] = active
        node["_contentSize"]["width"] = w
        node["_contentSize"]["height"] = h
        node["_trs"]["array"][0:2] = [x, y]
        data.append(node)
        if parent is not None:
            data[parent]["_children"].append({"__id__": index})
        if image:
            comp = deepcopy(SPRITE)
            comp["node"] = {"__id__": index}
            comp["_spriteFrame"] = {"__uuid__": frames[image]}
            comp["_sizeMode"] = 0
            comp["_type"] = 1 if sliced else 0
            node["_components"].append({"__id__": len(data)})
            data.append(comp)
        if label is not None:
            comp = deepcopy(LABEL)
            comp["node"] = {"__id__": index}
            comp["_string"] = label
            comp["_N$string"] = label
            comp["_fontSize"] = font
            comp["_lineHeight"] = font + 8
            comp["_N$horizontalAlign"] = 1
            comp["_N$verticalAlign"] = 1
            comp["_N$overflow"] = 2
            comp["_enableWrapText"] = wrap
            node["_color"] = {"__type__": "cc.Color", "r": color[0], "g": color[1], "b": color[2], "a": 255}
            node["_components"].append({"__id__": len(data)})
            data.append(comp)
        info = deepcopy(PREFAB_INFO)
        info["root"] = {"__id__": 1}
        info["asset"] = {"__id__": 0}
        info["fileId"] = "" if parent is None else uuid.uuid4().hex[:22]
        if info["fileId"] in seen_fileids:
            raise ValueError("Duplicate fileId")
        seen_fileids.add(info["fileId"])
        node["_prefab"] = {"__id__": len(data)}
        data.append(info)
        return index

    root = add("DepositPopup", w=1080, h=1920)
    add("Mask", root, w=1080, h=1920, image="panel_deposit_mask")
    panel = add("Panel", root, w=1080, h=1920)
    add("Background", panel, w=1000, h=1794, image="panel_deposit_background")
    header = add("Header", panel, y=775, w=960, h=303)
    add("Decoration", header, w=960, h=303, image="decor_deposit_header")
    add("WalletIcon", header, x=-290, y=-22, w=86, h=86, image="wallet")
    add("TitleLabel", header, x=55, y=-18, w=570, h=100, label="充值", font=68, color=(255, 222, 120))
    add("CloseButton", header, x=405, y=72, w=80, h=80, image="close")

    rate = add("RateSummary", panel, y=605, w=940, h=125)
    add("Background", rate, w=940, h=125, image="bar_deposit_info", sliced=True)
    add("CoinIcon", rate, x=-370, w=85, h=70, image="coin")
    add("RateLabel", rate, x=-115, w=390, h=70, label="1 USDT ≈ 100 金币", font=36, color=(255, 226, 126))
    add("NetworkBadge", rate, x=325, w=245, h=78, image="card_deposit_amount_normal")
    add("NetworkLabel", rate, x=325, w=235, h=65, label="USDT · TRC20", font=27)

    amount = add("AmountSection", panel, y=305, w=940, h=445)
    add("HeadingLabel", amount, y=198, w=840, h=70, label="选择充值金额 (USDT)", font=44, color=(255, 222, 120))
    grid = add("AmountGrid", amount, y=-25, w=940, h=330)
    for n, (value, x, y) in enumerate([(10, -310, 80), (20, 0, 80), (50, 310, 80), (100, -310, -85), (500, 0, -85), ("Custom", 310, -85)]):
        card = add("Amount" + str(value), grid, x=x, y=y, w=290, h=120)
        add("Background", card, w=290, h=120, image="card_deposit_amount_normal", sliced=True)
        add("SelectedBackground", card, w=290, h=120, image="card_deposit_amount_selected", active=n == 0, sliced=True)
        add("ValueLabel", card, y=0, w=255, h=50, label=("自定义" if value == "Custom" else str(value)), font=(32 if value == "Custom" else 36), color=(255, 221, 111))
        add("CoinsLabel", card, y=-35, w=255, h=36, label=("输入金额" if value == "Custom" else f"≈ {int(value)*100:,} 金币"), font=21)
        add("SelectedIcon", card, x=125, y=51, w=44, h=45, image="icon_deposit_selected", active=n == 0)

    create = add("CreateOrderButton", panel, y=75, w=920, h=120)
    add("Background", create, w=920, h=120, image="btn_deposit_create_fitted")
    add("Label", create, w=830, h=80, label="创建充值订单", font=48, color=(113, 34, 11))
    summary = add("OrderSummary", panel, y=-130, w=940, h=125)
    add("Background", summary, w=940, h=125, image="bar_deposit_info", sliced=True)
    add("PayAmountLabel", summary, x=-290, w=280, h=90, label="-- USDT", font=34, color=(255, 218, 102))
    add("CountdownLabel", summary, x=0, w=230, h=90, label="--:--", font=36, color=(255, 218, 102))
    add("StatusLabel", summary, x=300, w=280, h=90, label="等待订单", font=30)

    payment = add("PaymentSection", panel, y=-375, w=940, h=330)
    qr = add("QRFrame", payment, x=-300, w=330, h=330)
    add("Background", qr, w=330, h=330, image="frame_deposit_qr")
    add("WaitingImage", qr, y=33, w=110, h=110, image="icon_deposit_wait")
    add("WaitingLabel", qr, y=-82, w=260, h=55, label="等待充值订单", font=25)
    add("QRRenderer", qr, w=245, h=245, active=False)
    address = add("AddressCard", payment, x=185, w=550, h=330)
    add("Background", address, w=550, h=330, image="card_deposit_address", sliced=True)
    add("TitleLabel", address, y=112, w=480, h=58, label="TRC20 充值地址", font=35, color=(255, 220, 118))
    add("AddressLabel", address, y=15, w=470, h=100, label="--------------------", font=29, wrap=True)
    copy_button = add("CopyAddressButton", address, y=-102, w=460, h=88)
    add("Background", copy_button, w=460, h=88, image="btn_deposit_copy_fitted")
    add("Icon", copy_button, x=-112, w=42, h=40, image="icon_deposit_copy")
    add("Label", copy_button, x=30, w=245, h=58, label="复制地址", font=32)

    notice = add("Notice", panel, y=-620, w=940, h=125)
    add("Background", notice, w=940, h=125, image="bar_deposit_info", sliced=True)
    add("Icon", notice, x=-390, w=68, h=62, image="icon_deposit_warning")
    add("BodyLabel", notice, x=35, w=750, h=90, label="仅使用 USDT-TRC20 网络转账，\n并支付订单显示的准确金额。", font=29, wrap=True)
    history = add("HistoryButton", panel, y=-725, w=920, h=116)
    add("Background", history, w=920, h=116, image="btn_deposit_history_fitted")
    add("Icon", history, x=-205, w=70, h=75, image="icon_deposit_history")
    add("Label", history, x=35, w=480, h=75, label="充值记录", font=41)
    add("StatusMessage", panel, y=-712, w=830, h=52, label="", active=False)

    PREFAB.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Built {PREFAB} with {sum(i.get('__type__') == 'cc.Node' for i in data)} nodes")


if __name__ == "__main__":
    build()
