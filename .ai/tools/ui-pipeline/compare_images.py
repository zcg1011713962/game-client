"""Compare two PNGs at equal size and write a visible RGB difference image."""

import argparse
import json
import math

from ui_common import Image, load_png, resize_nearest, save_json, save_png


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference")
    parser.add_argument("actual")
    parser.add_argument("--output", required=True, help="Difference PNG")
    parser.add_argument("--report", required=True, help="JSON metrics")
    parser.add_argument("--resize-nearest", action="store_true", help="Explicitly resize actual to reference size")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    reference, actual = load_png(args.reference), load_png(args.actual)
    if (reference.width, reference.height) != (actual.width, actual.height):
        if not args.resize_nearest:
            parser.error("Image sizes differ; use --resize-nearest explicitly or compare at the same resolution")
        actual = resize_nearest(actual, reference.width, reference.height)
    diff = bytearray(len(reference.rgba))
    squared = total = changed = 0
    for index in range(0, len(diff), 4):
        differences = [abs(reference.rgba[index + channel] - actual.rgba[index + channel]) for channel in range(4)]
        total += sum(differences)
        squared += sum(value * value for value in differences)
        changed += any(differences)
        diff[index:index + 4] = bytes((min(255, differences[0] * 3), min(255, differences[1] * 3),
                                       min(255, differences[2] * 3), 255))
    count = reference.width * reference.height * 4
    mse = squared / count
    report = {"reference": args.reference, "actual": args.actual,
              "size": [reference.width, reference.height], "mae": total / count,
              "psnr_db": None if mse == 0 else 10 * math.log10(255 * 255 / mse),
              "changed_pixel_ratio": changed / (count / 4),
              "note": "Pixel metrics are diagnostic; different business text or state may be intentional."}
    save_png(Image(reference.width, reference.height, diff), args.output, args.force)
    save_json(report, args.report, args.force)
    print(json.dumps({key: report[key] for key in ("mae", "psnr_db", "changed_pixel_ratio")}))


if __name__ == "__main__":
    main()
