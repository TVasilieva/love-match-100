import os
import struct
import zlib

ROOT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")
os.makedirs(ROOT, exist_ok=True)

PINK = (253, 236, 243)
ROSE = (229, 107, 154)


def chunk(tag: bytes, data: bytes) -> bytes:
    return (
        struct.pack(">I", len(data))
        + tag
        + data
        + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def heart_png(size: int, path: str) -> None:
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            nx = (x / (size - 1)) * 2 - 1
            ny = (y / (size - 1)) * 2 - 1
            px, py = nx * 1.2, ny * 1.3 + 0.2
            inside = (px * px + py * py - 0.3) ** 3 - px * px * (py**3) < 0
            row.extend(ROSE if inside else PINK)
        rows.append(bytes(row))
    raw = b"".join(b"\x00" + row for row in rows)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    data = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    with open(path, "wb") as handle:
        handle.write(data)


heart_png(1024, os.path.join(ROOT, "icon.png"))
heart_png(192, os.path.join(ROOT, "favicon.png"))
print("icons ok")
