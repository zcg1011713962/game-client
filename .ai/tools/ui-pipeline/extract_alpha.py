"""Create alpha from a known flat background color; preserve source RGB pixels."""

import argparse

from ui_common import alpha_bbox, crop, load_png, save_png


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--background", required=True, help="RRGGBB color to remove")
    parser.add_argument("--tolerance", type=int, default=18, help="Color distance at or below this becomes transparent")
    parser.add_argument("--feather", type=int, default=12, help="Additional distance for partial alpha")
    parser.add_argument("--trim", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    color = bytes.fromhex(args.background.lstrip("#"))
    if len(color) != 3 or not 0 <= args.tolerance <= 255 or not 0 <= args.feather <= 255:
        parser.error("Invalid background, tolerance, or feather")
    image = load_png(args.input)
    for index in range(0, len(image.rgba), 4):
        distance = max(abs(image.rgba[index + channel] - color[channel]) for channel in range(3))
        if distance <= args.tolerance:
            alpha = 0
        elif args.feather:
            alpha = min(255, round(255 * (distance - args.tolerance) / args.feather))
        else:
            alpha = 255
        image.rgba[index + 3] = round(image.rgba[index + 3] * alpha / 255)
    if args.trim:
        box = alpha_bbox(image)
        if box is None:
            parser.error("Extraction removed every pixel")
        image = crop(image, box)
    save_png(image, args.output, args.force)
    print(f"Saved {image.width}x{image.height} transparent PNG -> {args.output}")


if __name__ == "__main__":
    main()
