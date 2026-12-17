"""Find candidate UI elements by alpha or a supplied flat background color."""

import argparse
from collections import deque

from ui_common import load_png, save_json


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--alpha-threshold", type=int, default=16)
    parser.add_argument("--background", help="Optional RRGGBB flat background color")
    parser.add_argument("--color-tolerance", type=int, default=24)
    parser.add_argument("--min-area", type=int, default=64)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    image = load_png(args.input)
    color = bytes.fromhex(args.background.lstrip("#")) if args.background else None
    if color is not None and len(color) != 3:
        parser.error("--background must be RRGGBB")
    size = image.width * image.height
    visible = bytearray(size)
    for index in range(size):
        p = index * 4
        if color is None:
            visible[index] = image.rgba[p + 3] > args.alpha_threshold
        else:
            visible[index] = image.rgba[p + 3] > args.alpha_threshold and max(abs(image.rgba[p + c] - color[c]) for c in range(3)) > args.color_tolerance
    if color is None and sum(visible) > size * 0.98:
        raise ValueError("Image is nearly opaque. Supply --background for candidate detection; a flattened design cannot be losslessly separated.")
    candidates = []
    for start in range(size):
        if not visible[start]:
            continue
        visible[start] = 0
        queue = deque([start])
        left = right = start % image.width
        top = bottom = start // image.width
        area = 0
        while queue:
            point = queue.popleft()
            area += 1
            x, y = point % image.width, point // image.width
            left, right, top, bottom = min(left, x), max(right, x), min(top, y), max(bottom, y)
            for neighbor in (point - 1 if x else -1, point + 1 if x + 1 < image.width else -1,
                             point - image.width if y else -1, point + image.width if y + 1 < image.height else -1):
                if neighbor >= 0 and visible[neighbor]:
                    visible[neighbor] = 0
                    queue.append(neighbor)
        if area >= args.min_area:
            candidates.append({"bbox": [left, top, right + 1, bottom + 1], "area": area})
    candidates.sort(key=lambda item: item["area"], reverse=True)
    save_json({"image": args.input, "size": [image.width, image.height],
               "method": "alpha" if color is None else "background-color", "candidates": candidates,
               "warning": "Candidate boxes require visual review; connected pixels do not imply independently extractable layers."},
              args.output, args.force)
    print(f"Detected {len(candidates)} candidates -> {args.output}")


if __name__ == "__main__":
    main()
