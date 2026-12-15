"""Draws the app icons as pixel art into public/: python tools/make-icons.py"""
import struct
from pathlib import Path
import zlib

# The icons go to public/ beside this tools folder, wherever the script is run from.
PUBLIC = Path(__file__).resolve().parent.parent / "public"

CELL = 32  # the icon is drawn on a 32 x 32 grid
COLORS = {"b": (0, 0, 170), "w": (255, 255, 255), "c": (85, 255, 255), "r": (255, 85, 85), "y": (255, 255, 85)}

grid = [["b"] * CELL for _ in range(CELL)]


def rect(color, x, y, width, height):
    for row in range(y, y + height):
        for column in range(x, x + width):
            grid[row][column] = color


# Everything stays inside the middle 80 %, so a round icon cuts nothing off.
for row, color in enumerate("cry"):
    for column in range(3):
        rect(color, 6 + column * 7, 7 + row * 4, 6, 3)
rect("w", 15, 21, 2, 2)
rect("w", 11, 24, 10, 2)


def png(size):
    lines = b""
    for y in range(size):
        lines += b"\0" + b"".join(bytes(COLORS[grid[y * CELL // size][x * CELL // size]]) for x in range(size))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(lines, 9)) + chunk(b"IEND", b"")


for size in (180, 192, 512):
    with open(PUBLIC / f"icon-{size}.png", "wb") as file:
        file.write(png(size))
