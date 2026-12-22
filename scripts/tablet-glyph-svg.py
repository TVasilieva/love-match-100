"""Draw store-screenshot type as glyph outlines.

sharp/librsvg drops SVG @font-face, and the checked-in files are variable fonts
whose name table still says Light/ExtraLight. Instantiating the weight axis and
emitting paths keeps Cormorant and Manrope on the canvas.
"""
import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = "/home/tonya-linux/workspace/love-match-100/docs/store-assets/fonts"
FACES = {
    "display": (f"{ROOT}/CormorantGaramond-Bold.ttf", 700),
    "body": (f"{ROOT}/Manrope-SemiBold.ttf", 600),
}


def load_face(kind):
    path, weight = FACES[kind]
    font = TTFont(path)
    if "fvar" not in font:
        raise SystemExit(f"{path} is not a variable font")
    axes = {axis.axisTag for axis in font["fvar"].axes}
    if "wght" not in axes:
        raise SystemExit(f"{path} has no wght axis ({sorted(axes)})")
    return instantiateVariableFont(font, {"wght": weight}, inplace=False)


FONTS = {kind: load_face(kind) for kind in FACES}


def glyph_name(font, char):
    cmap = font.getBestCmap()
    glyph_id = cmap.get(ord(char))
    if glyph_id is None:
        raise SystemExit(f"missing U+{ord(char):04X} {char!r}")
    if isinstance(glyph_id, str):
        return glyph_id
    return font.getGlyphName(glyph_id)


def line_paths(spec):
    font = FONTS[spec["font"]]
    glyph_set = font.getGlyphSet()
    hmtx = font["hmtx"]
    units = font["head"].unitsPerEm
    size = float(spec["size"])
    scale = size / units
    tracking = float(spec.get("tracking") or 0)
    text = spec["text"]
    names = [glyph_name(font, char) for char in text]
    advances = [hmtx[name][0] for name in names]
    extra = tracking / scale if scale else 0
    total_units = sum(advances) + extra * max(0, len(text) - 1)
    width = total_units * scale
    anchor = spec.get("anchor", "middle")
    x = float(spec["x"])
    if anchor == "middle":
        cursor = x - width / 2
    elif anchor == "end":
        cursor = x - width
    else:
        cursor = x
    y = float(spec["y"])
    fill = spec.get("fill", "#2C1424")
    parts = []
    for name, advance in zip(names, advances):
        pen = SVGPathPen(glyph_set)
        glyph_set[name].draw(pen)
        commands = pen.getCommands()
        if commands:
            parts.append(
                f'<path d="{commands}" fill="{fill}" '
                f'transform="translate({cursor:.3f},{y:.3f}) scale({scale:.8f},{-scale:.8f})"/>'
            )
        cursor += (advance + extra) * scale
    return width, "\n".join(parts)


def main():
    spec = json.load(sys.stdin)
    width = int(spec["width"])
    height = int(spec["height"])
    chunks = []
    for line in spec["lines"]:
        measured, paths = line_paths(line)
        limit = float(line.get("maxWidth") or width)
        if measured > limit:
            raise SystemExit(
                f"line too wide ({measured:.1f} > {limit:.1f}): {line['text']}"
            )
        chunks.append(paths)
    svg = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
        f'xmlns="http://www.w3.org/2000/svg">\n'
        + "\n".join(chunks)
        + "\n</svg>\n"
    )
    sys.stdout.write(svg)


if __name__ == "__main__":
    main()
