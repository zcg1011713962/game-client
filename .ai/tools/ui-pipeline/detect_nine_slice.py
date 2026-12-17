"""Suggest nine-slice margins from low-change center bands; review in Cocos."""

import argparse

from ui_common import load_png, save_json


def center_band(image, axis: str, tolerance: int) -> tuple[int, int] | None:
    length = image.width if axis == "x" else image.height
    other = image.height if axis == "x" else image.width
    if length < 12:
        return None
    # Sample edge-to-edge. A stretchable band has neighboring columns/rows
    # with similar RGBA values across the full perpendicular axis.
    scores = []
    step = max(1, other // 128)
    for position in range(1, length):
        change = total = 0
        for cross in range(0, other, step):
            a = (cross * image.width + position) * 4 if axis == "x" else (position * image.width + cross) * 4
            b = a - 4 if axis == "x" else a - image.width * 4
            change += sum(abs(image.rgba[a + channel] - image.rgba[b + channel]) for channel in range(4))
            total += 4
        scores.append(change / total)
    candidates = [index + 1 for index, score in enumerate(scores) if score <= tolerance]
    if not candidates:
        return None
    runs = []
    start = end = candidates[0]
    for value in candidates[1:]:
        if value == end + 1:
            end = value
        else:
            runs.append((start, end + 1))
            start = end = value
    runs.append((start, end + 1))
    center = length / 2
    runs = [run for run in runs if run[0] <= center <= run[1] and run[1] - run[0] >= 2]
    return max(runs, key=lambda run: run[1] - run[0]) if runs else None


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--tolerance", type=float, default=8.0)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    image = load_png(args.input)
    horizontal = center_band(image, "x", args.tolerance)
    vertical = center_band(image, "y", args.tolerance)
    suitable = horizontal is not None and vertical is not None
    margins = None
    if suitable:
        margins = {"left": horizontal[0], "right": image.width - horizontal[1],
                   "top": vertical[0], "bottom": image.height - vertical[1]}
    save_json({"image": args.input, "size": [image.width, image.height], "candidate": suitable,
               "stretch_band_x": horizontal, "stretch_band_y": vertical, "margins": margins,
               "note": "Heuristic only. Inspect the stretched sprite in Cocos before using these borders."},
              args.output, args.force)
    print((f"Candidate margins: {margins}" if suitable else "No reliable center stretch band") + f" -> {args.output}")


if __name__ == "__main__":
    main()
