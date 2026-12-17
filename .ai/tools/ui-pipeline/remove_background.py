"""Remove only border-connected pixels close to a background color."""

import argparse
from collections import deque

from ui_common import alpha_bbox, crop, load_png, save_png


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--background", help="RRGGBB; defaults to top-left pixel")
    parser.add_argument("--tolerance", type=int, default=24)
    parser.add_argument("--trim", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    image = load_png(args.input)
    color = bytes.fromhex(args.background.lstrip("#")) if args.background else image.rgba[:3]
    if len(color) != 3 or not 0 <= args.tolerance <= 255:
        parser.error("Invalid background or tolerance")
    width, height = image.width, image.height
    visited = bytearray(width * height)
    queue = deque()
    for x in range(width):
        queue.extend((x, (height - 1) * width + x))
    for y in range(height):
        queue.extend((y * width, y * width + width - 1))
    removed = 0
    while queue:
        point = queue.popleft()
        if visited[point]:
            continue
        visited[point] = 1
        pixel = point * 4
        if image.rgba[pixel + 3] == 0 or max(abs(image.rgba[pixel + channel] - color[channel]) for channel in range(3)) > args.tolerance:
            continue
        image.rgba[pixel + 3] = 0
        removed += 1
        x, y = point % width, point // width
        if x:
            queue.append(point - 1)
        if x + 1 < width:
            queue.append(point + 1)
        if y:
            queue.append(point - width)
        if y + 1 < height:
            queue.append(point + width)
    if args.trim:
        box = alpha_bbox(image)
        if box is None:
            parser.error("Background removal left no visible pixels")
        image = crop(image, box)
    save_png(image, args.output, args.force)
    print(f"Removed {removed} border-connected pixels -> {args.output}")


if __name__ == "__main__":
    main()
