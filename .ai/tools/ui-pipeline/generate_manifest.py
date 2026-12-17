"""Inventory PNG assets into a versioned resource-to-Cocos-node manifest."""

import argparse
import json
import os
from pathlib import Path

from ui_common import alpha_bbox, load_png, save_json


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_dir")
    parser.add_argument("output")
    parser.add_argument("--canvas-width", type=int, default=1080)
    parser.add_argument("--canvas-height", type=int, default=1920)
    parser.add_argument("--layout", help="Optional JSON mapping filename stem to node settings")
    parser.add_argument("--recursive", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    directory = Path(args.input_dir)
    if not directory.is_dir() or args.canvas_width <= 0 or args.canvas_height <= 0:
        parser.error("Input directory and positive canvas size are required")
    layout = json.loads(Path(args.layout).read_text(encoding="utf-8-sig")) if args.layout else {}
    if not isinstance(layout, dict):
        parser.error("Layout must be a JSON object keyed by PNG filename stem")
    paths = sorted(directory.rglob("*.png") if args.recursive else directory.glob("*.png"))
    if not paths:
        parser.error("No PNG files found")
    output_dir = Path(args.output).resolve().parent
    elements = []
    for path in paths:
        image = load_png(path)
        settings = layout.get(path.stem, {})
        if not isinstance(settings, dict):
            parser.error(f"Layout entry for {path.stem} must be an object")
        box = alpha_bbox(image)
        node = {"path": settings.get("path", path.stem), "x": settings.get("x", 0),
                "y": settings.get("y", 0), "width": settings.get("width", image.width),
                "height": settings.get("height", image.height), "anchor": settings.get("anchor", [0.5, 0.5]),
                "z": settings.get("z", 0), "visible": settings.get("visible", True)}
        elements.append({"name": path.stem, "file": os.path.relpath(path.resolve(), output_dir).replace("\\", "/"),
                         "image_size": [image.width, image.height], "content_bbox": box,
                         "source_bbox": settings.get("source_bbox"), "node": node,
                         "state": settings.get("state", "default"), "kind": settings.get("kind", "sprite")})
    save_json({"version": 1, "canvas": [args.canvas_width, args.canvas_height], "elements": elements},
              args.output, args.force)
    print(f"Manifested {len(elements)} PNG assets -> {args.output}")


if __name__ == "__main__":
    main()
