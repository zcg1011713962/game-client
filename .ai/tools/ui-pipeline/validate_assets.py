"""Validate manifest images, transparency, dimensions, node geometry, and names."""

import argparse
import json
import re
from pathlib import Path

from ui_common import alpha_bbox, load_manifest, load_png, opaque_fraction, save_json


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest")
    parser.add_argument("--report", help="Optional JSON report path")
    parser.add_argument("--max-texture", type=int, default=4096)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    manifest = load_manifest(args.manifest)
    errors, warnings = [], []
    names = set()
    for element in manifest["elements"]:
        name = element.get("name")
        if not isinstance(name, str) or not re.fullmatch(r"[a-z][a-z0-9_]*", name):
            errors.append(f"Invalid lowercase_snake_case name: {name}")
        if name in names:
            errors.append(f"Duplicate name: {name}")
        names.add(name)
        try:
            path = Path(args.manifest).resolve().parent / element["file"]
            image = load_png(path)
        except (KeyError, OSError, ValueError) as error:
            errors.append(f"{name}: {error}")
            continue
        if [image.width, image.height] != element.get("image_size"):
            errors.append(f"{name}: manifest image_size differs from PNG")
        if image.width > args.max_texture or image.height > args.max_texture:
            warnings.append(f"{name}: exceeds suggested texture limit {args.max_texture}")
        box = alpha_bbox(image)
        if box != element.get("content_bbox"):
            errors.append(f"{name}: manifest content_bbox differs from PNG")
        if box is None:
            errors.append(f"{name}: fully transparent")
        elif (box[2] - box[0]) * (box[3] - box[1]) < image.width * image.height * 0.35:
            warnings.append(f"{name}: large transparent canvas around content")
        if opaque_fraction(image) > 0.98:
            warnings.append(f"{name}: nearly opaque; verify it does not include a baked background")
        node = element.get("node", {})
        if not node.get("path") or node.get("width", 0) <= 0 or node.get("height", 0) <= 0:
            errors.append(f"{name}: missing node path or non-positive node size")
        anchor = node.get("anchor", [])
        if not isinstance(anchor, list) or len(anchor) != 2 or any(not isinstance(value, (int, float)) or not 0 <= value <= 1 for value in anchor):
            errors.append(f"{name}: invalid anchor")
        if node.get("width", 0) > 0 and node.get("height", 0) > 0:
            ratio = (node["width"] / node["height"]) / (image.width / image.height)
            if ratio < 0.75 or ratio > 1.33:
                warnings.append(f"{name}: node aspect ratio differs from PNG; check for distortion")
    report = {"valid": not errors, "errors": errors, "warnings": warnings,
              "asset_count": len(manifest["elements"])}
    if args.report:
        save_json(report, args.report, args.force)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
