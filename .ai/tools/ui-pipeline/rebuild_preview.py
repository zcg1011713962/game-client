"""Composite manifest sprites into a flat preview at the Cocos design resolution."""

import argparse
from pathlib import Path

from ui_common import Image, load_manifest, load_png, paste, resize_nearest, save_png


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest")
    parser.add_argument("output")
    parser.add_argument("--state", default="default", help="Include default elements plus this state")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    manifest = load_manifest(args.manifest)
    width, height = manifest["canvas"]
    if not all(isinstance(value, int) and 0 < value <= 8192 for value in (width, height)):
        parser.error("Invalid canvas dimensions")
    canvas = Image(width, height, bytearray(width * height * 4))
    by_path = {element.get("node", {}).get("path"): element for element in manifest["elements"]}
    position_cache = {}

    def center_of(path: str, chain: set[str] | None = None) -> tuple[float, float]:
        if path in position_cache:
            return position_cache[path]
        element = by_path.get(path)
        if not element:
            return 0.0, 0.0
        chain = set() if chain is None else chain
        if path in chain:
            raise ValueError(f"Cycle in node paths: {path}")
        chain.add(path)
        parent = path.rsplit("/", 1)[0] if "/" in path else ""
        px, py = center_of(parent, chain)
        node = element["node"]
        result = px + node.get("x", 0), py + node.get("y", 0)
        position_cache[path] = result
        chain.remove(path)
        return result

    for element in sorted(manifest["elements"], key=lambda item: item.get("node", {}).get("z", 0)):
        node = element.get("node", {})
        if not node.get("visible", True) or element.get("state", "default") not in ("default", args.state):
            continue
        source = load_png(Path(args.manifest).resolve().parent / element["file"])
        node_width = round(node.get("width", source.width))
        node_height = round(node.get("height", source.height))
        if (node_width, node_height) != (source.width, source.height):
            source = resize_nearest(source, node_width, node_height)
        cx, cy = center_of(node.get("path", element["name"]))
        anchor = node.get("anchor", [0.5, 0.5])
        left = round(width / 2 + cx - source.width * anchor[0])
        top = round(height / 2 - cy - source.height * (1 - anchor[1]))
        paste(canvas, source, left, top, round(node.get("opacity", 255)))
    save_png(canvas, args.output, args.force)
    print(f"Preview {width}x{height} -> {args.output}")


if __name__ == "__main__":
    main()
