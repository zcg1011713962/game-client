"""Crop an exact PNG rectangle without resampling or reconstructing occluded pixels."""

import argparse

from ui_common import alpha_bbox, crop, load_manifest, load_png, opaque_fraction, parse_box, save_png


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("output")
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--box", help="left,top,right,bottom; right/bottom exclusive")
    selection.add_argument("--element", help="Element name in --manifest, using source_bbox")
    parser.add_argument("--manifest")
    parser.add_argument("--trim-transparent", action="store_true")
    parser.add_argument("--allow-opaque", action="store_true", help="Acknowledge that a flat crop may contain its background")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    image = load_png(args.input)
    if args.element:
        if not args.manifest:
            parser.error("--element requires --manifest")
        matches = [item for item in load_manifest(args.manifest)["elements"] if item.get("name") == args.element]
        if len(matches) != 1 or not matches[0].get("source_bbox"):
            parser.error("Element must exist once and include source_bbox")
        box = parse_box(",".join(map(str, matches[0]["source_bbox"])), image.width, image.height)
    else:
        box = parse_box(args.box, image.width, image.height)
    result = crop(image, box)
    if opaque_fraction(result) > 0.98 and not args.allow_opaque:
        parser.error("Crop is nearly opaque; pass --allow-opaque only after checking background contamination")
    if args.trim_transparent:
        bounds = alpha_bbox(result)
        if bounds is None:
            parser.error("Selected crop is fully transparent")
        result = crop(result, bounds)
    save_png(result, args.output, args.force)
    print(f"Saved {result.width}x{result.height} exact crop -> {args.output}")


if __name__ == "__main__":
    main()
