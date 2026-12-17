"""Small, dependency-free PNG and manifest helpers for the UI pipeline.

PNG support: non-interlaced, 8-bit grayscale, grayscale+alpha, RGB, RGBA,
and indexed color. Other formats fail explicitly instead of changing pixels.
"""

from __future__ import annotations

import json
import struct
import zlib
from dataclasses import dataclass
from pathlib import Path

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


@dataclass
class Image:
    width: int
    height: int
    rgba: bytearray

    def __post_init__(self) -> None:
        if self.width <= 0 or self.height <= 0 or len(self.rgba) != self.width * self.height * 4:
            raise ValueError("Invalid RGBA image dimensions or buffer length")


def _paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    return a if pa <= pb and pa <= pc else b if pb <= pc else c


def load_png(path: str | Path) -> Image:
    data = Path(path).read_bytes()
    if not data.startswith(PNG_SIGNATURE):
        raise ValueError(f"Not a PNG: {path}")
    pos = len(PNG_SIGNATURE)
    width = height = bit_depth = color_type = interlace = None
    palette = transparency = None
    compressed = bytearray()
    ended = False
    while pos + 12 <= len(data):
        length = struct.unpack_from(">I", data, pos)[0]
        tag = data[pos + 4:pos + 8]
        end = pos + 12 + length
        if end > len(data):
            raise ValueError(f"Truncated PNG chunk: {path}")
        payload = data[pos + 8:pos + 8 + length]
        expected = struct.unpack_from(">I", data, pos + 8 + length)[0]
        if zlib.crc32(tag + payload) & 0xFFFFFFFF != expected:
            raise ValueError(f"PNG CRC mismatch in {tag!r}: {path}")
        if tag == b"IHDR":
            width, height, bit_depth, color_type, compression, filtering, interlace = struct.unpack(">IIBBBBB", payload)
            if compression or filtering or interlace or bit_depth != 8 or color_type not in (0, 2, 3, 4, 6):
                raise ValueError("Only non-interlaced 8-bit PNG color types 0/2/3/4/6 are supported")
        elif tag == b"PLTE":
            palette = payload
        elif tag == b"tRNS":
            transparency = payload
        elif tag == b"IDAT":
            compressed.extend(payload)
        elif tag == b"IEND":
            ended = True
            break
        pos = end
    if not ended or width is None or not compressed:
        raise ValueError(f"Incomplete PNG: {path}")
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[color_type]
    stride = width * channels
    raw = zlib.decompress(compressed)
    if len(raw) != height * (stride + 1):
        raise ValueError(f"Unexpected PNG decompressed length: {path}")
    output = bytearray(width * height * 4)
    previous = bytearray(stride)
    offset = 0
    transparent_gray = struct.unpack(">H", transparency)[0] if color_type == 0 and transparency and len(transparency) >= 2 else None
    transparent_rgb = struct.unpack(">HHH", transparency[:6]) if color_type == 2 and transparency and len(transparency) >= 6 else None
    for y in range(height):
        filter_type = raw[offset]
        row = bytearray(raw[offset + 1:offset + 1 + stride])
        offset += stride + 1
        if filter_type not in (0, 1, 2, 3, 4):
            raise ValueError(f"Unsupported PNG filter {filter_type}: {path}")
        for i in range(stride):
            left = row[i - channels] if i >= channels else 0
            up = previous[i]
            upper_left = previous[i - channels] if i >= channels else 0
            prediction = (0, left, up, (left + up) // 2, _paeth(left, up, upper_left))[filter_type]
            row[i] = (row[i] + prediction) & 255
        for x in range(width):
            source = x * channels
            target = (y * width + x) * 4
            if color_type == 6:
                output[target:target + 4] = row[source:source + 4]
            elif color_type == 4:
                gray, alpha = row[source:source + 2]
                output[target:target + 4] = bytes((gray, gray, gray, alpha))
            elif color_type == 2:
                red, green, blue = row[source:source + 3]
                alpha = 0 if transparent_rgb == (red, green, blue) else 255
                output[target:target + 4] = bytes((red, green, blue, alpha))
            elif color_type == 0:
                gray = row[source]
                output[target:target + 4] = bytes((gray, gray, gray, 0 if transparent_gray == gray else 255))
            else:
                index = row[source]
                if palette is None or index * 3 + 3 > len(palette):
                    raise ValueError(f"Invalid PNG palette index: {path}")
                output[target:target + 4] = palette[index * 3:index * 3 + 3] + bytes((transparency[index] if transparency and index < len(transparency) else 255,))
        previous = row
    return Image(width, height, output)


def save_png(image: Image, path: str | Path, force: bool = False) -> None:
    target = Path(path)
    ensure_output(target, force)
    rows = bytearray()
    stride = image.width * 4
    for y in range(image.height):
        rows.append(0)
        rows.extend(image.rgba[y * stride:(y + 1) * stride])
    ihdr = struct.pack(">IIBBBBB", image.width, image.height, 8, 6, 0, 0, 0)

    def chunk(tag: bytes, payload: bytes) -> bytes:
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(PNG_SIGNATURE + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(rows, 6)) + chunk(b"IEND", b""))


def ensure_output(path: Path, force: bool) -> None:
    if path.exists() and not force:
        raise FileExistsError(f"Output exists; pass --force to replace: {path}")


def save_json(value: object, path: str | Path, force: bool = False) -> None:
    target = Path(path)
    ensure_output(target, force)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def load_manifest(path: str | Path) -> dict:
    value = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if not isinstance(value, dict) or value.get("version") != 1 or not isinstance(value.get("elements"), list):
        raise ValueError("Manifest needs version=1 and an elements array")
    return value


def alpha_bbox(image: Image, threshold: int = 0) -> list[int] | None:
    left, top, right, bottom = image.width, image.height, -1, -1
    for y in range(image.height):
        for x in range(image.width):
            if image.rgba[(y * image.width + x) * 4 + 3] > threshold:
                left, top = min(left, x), min(top, y)
                right, bottom = max(right, x), max(bottom, y)
    return [left, top, right + 1, bottom + 1] if right >= 0 else None


def parse_box(text: str, width: int, height: int) -> list[int]:
    try:
        left, top, right, bottom = (int(part) for part in text.split(","))
    except (ValueError, TypeError) as error:
        raise ValueError("Box must be left,top,right,bottom") from error
    if not (0 <= left < right <= width and 0 <= top < bottom <= height):
        raise ValueError(f"Box outside image {width}x{height}: {text}")
    return [left, top, right, bottom]


def crop(image: Image, box: list[int]) -> Image:
    left, top, right, bottom = box
    if not (0 <= left < right <= image.width and 0 <= top < bottom <= image.height):
        raise ValueError("Crop box is outside image")
    width = right - left
    output = bytearray(width * (bottom - top) * 4)
    for y in range(top, bottom):
        source = (y * image.width + left) * 4
        destination = (y - top) * width * 4
        output[destination:destination + width * 4] = image.rgba[source:source + width * 4]
    return Image(width, bottom - top, output)


def resize_nearest(image: Image, width: int, height: int) -> Image:
    if width <= 0 or height <= 0:
        raise ValueError("Resize dimensions must be positive")
    output = bytearray(width * height * 4)
    for y in range(height):
        source_y = min(image.height - 1, y * image.height // height)
        for x in range(width):
            source = (source_y * image.width + min(image.width - 1, x * image.width // width)) * 4
            destination = (y * width + x) * 4
            output[destination:destination + 4] = image.rgba[source:source + 4]
    return Image(width, height, output)


def paste(destination: Image, source: Image, x: int, y: int, opacity: int = 255) -> None:
    for sy in range(max(0, -y), min(source.height, destination.height - y)):
        for sx in range(max(0, -x), min(source.width, destination.width - x)):
            src = (sy * source.width + sx) * 4
            dst = ((y + sy) * destination.width + x + sx) * 4
            alpha = source.rgba[src + 3] * opacity / (255 * 255)
            if alpha <= 0:
                continue
            old_alpha = destination.rgba[dst + 3] / 255
            new_alpha = alpha + old_alpha * (1 - alpha)
            for channel in range(3):
                destination.rgba[dst + channel] = round((source.rgba[src + channel] * alpha + destination.rgba[dst + channel] * old_alpha * (1 - alpha)) / new_alpha)
            destination.rgba[dst + 3] = round(new_alpha * 255)


def opaque_fraction(image: Image, threshold: int = 250) -> float:
    return sum(image.rgba[i] >= threshold for i in range(3, len(image.rgba), 4)) / (image.width * image.height)
