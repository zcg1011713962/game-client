"""Prepare isolated Deposit UI sprites from approved generated source images.

The source files remain untouched. Cropping uses the alpha channel only; it
does not remove painted pixels or reconstruct obscured parts of the mockup.
"""

from pathlib import Path
import json

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[3]
GENERATED = Path("C:/Users/zcg10/.codex/generated_images/01a08a82-50f9-7723-b5aa-a97b35aa997d")
SOURCE = ROOT / ".ai/prototypes/deposit-assets/source"
OUTPUT = ROOT / "assets/recharge/bundle/recharge/deposit"
REPORT = ROOT / ".ai/prototypes/deposit-assets"

ASSETS = [
    ("panel_deposit_background", "4dd81ad4", None, (1000, 1794), "SIMPLE", "Panel/Background"),
    ("decor_deposit_header", "7e4273b1", 960, (960, 303), "SIMPLE", "Panel/Header/Decoration"),
    ("card_deposit_amount_normal", "badbc4e9", 580, (290, 120), "SLICED", "Panel/AmountSection/AmountGrid/*/Background"),
    ("card_deposit_amount_selected", "e28db650", 580, (290, 120), "SLICED", "Panel/AmountSection/AmountGrid/*/SelectedBackground"),
    ("btn_deposit_gold_normal", "775f586c", 1200, (920, 110), "SLICED", "Panel/CreateOrderButton/Background"),
    ("btn_deposit_purple_normal", "9190a827", 1200, (920, 105), "SLICED", "Panel/HistoryButton/Background"),
    ("bar_deposit_info", "20865ef8", 1200, (940, 125), "SLICED", "Panel/OrderSummary/Background"),
    ("frame_deposit_qr", "a1f37e59", 500, (340, 340), "SIMPLE", "Panel/PaymentSection/QRFrame/Background"),
    ("card_deposit_address", "3ee59122", 800, (565, 330), "SLICED", "Panel/PaymentSection/AddressCard/Background"),
    ("icon_deposit_warning", "b02f3a24", 144, (72, 72), "SIMPLE", "Panel/Notice/Icon"),
    ("icon_deposit_copy", "0116580b", 104, (52, 52), "SIMPLE", "Panel/PaymentSection/AddressCard/CopyAddressButton/Icon"),
    ("icon_deposit_history", "de5e54ec", 116, (58, 58), "SIMPLE", "Panel/HistoryButton/Icon"),
    ("icon_deposit_selected", "cd455b21", 104, (52, 52), "SIMPLE", "Panel/AmountSection/AmountGrid/*/SelectedIcon"),
    ("icon_deposit_wait", "58dcf7ee", 220, (110, 110), "SIMPLE", "Panel/PaymentSection/QRFrame/WaitingImage"),
]


def crop_alpha(image, threshold=8, pad=8):
    alpha = image.getchannel("A")
    mask = alpha.point(lambda value: 255 if value >= threshold else 0)
    bounds = mask.getbbox()
    if bounds is None:
        raise ValueError("Empty alpha image")
    bounds = (
        max(0, bounds[0] - pad),
        max(0, bounds[1] - pad),
        min(image.width, bounds[2] + pad),
        min(image.height, bounds[3] + pad),
    )
    return image.crop(bounds), bounds


def main():
    SOURCE.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    REPORT.mkdir(parents=True, exist_ok=True)
    manifest = []
    comparison = Image.new("RGB", (1080, 1920), (28, 8, 24))
    placements = {
        "panel_deposit_background": (40, 50),
        "decor_deposit_header": (60, 40),
        "card_deposit_amount_normal": (75, 565),
        "card_deposit_amount_selected": (395, 565),
        "btn_deposit_gold_normal": (80, 845),
        "btn_deposit_purple_normal": (80, 1040),
        "bar_deposit_info": (80, 1190),
        "frame_deposit_qr": (80, 1390),
        "card_deposit_address": (450, 1390),
        "icon_deposit_warning": (840, 620),
        "icon_deposit_copy": (850, 705),
        "icon_deposit_history": (850, 785),
        "icon_deposit_selected": (840, 870),
        "icon_deposit_wait": (840, 955),
    }
    for name, prefix, max_width, node_size, sprite_type, node_path in ASSETS:
        matches = list(GENERATED.glob("exec-" + prefix + "*.png"))
        if len(matches) != 1:
            raise FileNotFoundError(prefix)
        original = Image.open(matches[0]).convert("RGBA")
        original.save(SOURCE / (name + "_source.png"), optimize=True)
        if name == "card_deposit_amount_normal":
            cropped, bounds = crop_alpha(original, threshold=250, pad=18)
        elif name == "card_deposit_amount_selected":
            cropped, bounds = crop_alpha(original, threshold=200, pad=18)
        else:
            cropped, bounds = crop_alpha(original)
        if max_width and cropped.width > max_width:
            height = round(cropped.height * max_width / cropped.width)
            cropped = cropped.resize((max_width, height), Image.Resampling.LANCZOS)
        target = OUTPUT / (name + ".png")
        cropped.save(target, optimize=True)
        manifest.append({
            "name": name,
            "sourcePath": str((SOURCE / (name + "_source.png")).relative_to(ROOT)).replace("\\", "/"),
            "outputPath": str(target.relative_to(ROOT)).replace("\\", "/"),
            "sourceSize": list(original.size),
            "cropRect": list(bounds),
            "textureSize": list(cropped.size),
            "nodeSize": list(node_size),
            "spriteType": sprite_type,
            "sizeMode": "CUSTOM",
            "nodeScale": 1,
            "anchor": [0.5, 0.5],
            "prefabNode": node_path,
            "estimatedTextureBytes": cropped.width * cropped.height * 4,
            "pngFileBytes": target.stat().st_size,
            "sourceMethod": "generated_no_text_from_style_reference",
            "qualityResult": "pending_cocos_preview",
        })
        preview = cropped.copy()
        if name == "panel_deposit_background":
            preview.thumbnail((1000, 1794), Image.Resampling.LANCZOS)
        elif name == "decor_deposit_header":
            preview.thumbnail((960, 303), Image.Resampling.LANCZOS)
        else:
            preview.thumbnail(node_size, Image.Resampling.LANCZOS)
        x, y = placements[name]
        comparison.paste(preview, (x, y), preview)
    (REPORT / "asset_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    comparison.save(REPORT / "comparison.png", optimize=True)
    report = {
        "result": "candidate_assets_ready",
        "sourceReference": ".ai/prototypes/slots-deposit-high-fi.png",
        "masterIsFlat": True,
        "pixelEqualToMaster": False,
        "visualValidation": "pending_cocos_preview",
        "notes": [
            "Generated independently from the approved style reference; not a lossless slice of the flat mockup.",
            "No text is baked into the exported assets.",
            "Panel and header are SIMPLE; card display ratios and button SLICED insets need Cocos preview confirmation.",
            "The comparison image is a composition and scale precheck, not a final UI render or pixel diff.",
        ],
    }
    (REPORT / "quality_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (REPORT / "optimization_report.json").write_text(json.dumps({
        "method": "alpha_crop_then_aspect_preserving_downsample",
        "candidateCount": len(manifest),
        "assets": [{"name": a["name"], "sourceSize": a["sourceSize"], "textureSize": a["textureSize"], "estimatedTextureBytes": a["estimatedTextureBytes"]} for a in manifest],
        "nineSlice": "pending_editor_stretch_check",
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {len(manifest)} assets in {OUTPUT}")


if __name__ == "__main__":
    main()
