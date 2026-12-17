"""Recompress an RGBA PNG with Paeth scanline filtering, preserving pixel values."""

import argparse
import struct
import zlib
from pathlib import Path

from ui_common import load_png


def chunk(name: bytes, body: bytes) -> bytes:
    return struct.pack('>I', len(body)) + name + body + struct.pack('>I', zlib.crc32(name + body) & 0xFFFFFFFF)


def paeth(left: int, above: int, upper_left: int) -> int:
    prediction = left + above - upper_left
    distances = (abs(prediction - left), abs(prediction - above), abs(prediction - upper_left))
    return (left, above, upper_left)[distances.index(min(distances))]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input')
    parser.add_argument('output')
    args = parser.parse_args()
    image = load_png(args.input)
    stride = image.width * 4
    filtered = bytearray()
    previous = bytes(stride)
    for row_index in range(image.height):
        row = image.rgba[row_index * stride:(row_index + 1) * stride]
        filtered.append(4)
        for index, value in enumerate(row):
            left = row[index - 4] if index >= 4 else 0
            above = previous[index]
            upper_left = previous[index - 4] if index >= 4 else 0
            filtered.append((value - paeth(left, above, upper_left)) & 255)
        previous = row
    header = struct.pack('>IIBBBBB', image.width, image.height, 8, 6, 0, 0, 0)
    payload = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
               + chunk(b'IDAT', zlib.compress(filtered, 9)) + chunk(b'IEND', b''))
    target = Path(args.output)
    target.write_bytes(payload)
    if load_png(target).rgba != image.rgba:
        target.unlink()
        raise ValueError('Recompression changed decoded pixels')
    print(f'{len(payload)} bytes, exact RGBA pixels')


if __name__ == '__main__':
    main()
