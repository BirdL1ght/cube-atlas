"""Render clean SVG case diagrams from the cube engine.

The diagrams are intentionally dependency-free: every image is a standalone
SVG file that can be opened directly or embedded with <img>.
"""
from __future__ import annotations

import math
from pathlib import Path

from cube import NORMAL_COLOR, State, setup_for

PALETTE = {
    "Y": "#f4c542",
    "W": "#f4f1e8",
    "G": "#3f7fd6",
    "R": "#e45b5b",
    "B": "#38b98b",
    "O": "#e78a43",
    "X": "#263044",
}
INK = "#0b1020"
LINE = "rgba(255,255,255,.14)"
FONT = "'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif"


def _sticker(state: State, pos, normal) -> str | None:
    return state.get((*pos, *normal))


def _hex(color: str) -> str:
    return PALETTE.get(color, PALETTE["X"])


def _poly(points, fill, stroke="rgba(7,11,22,.55)", width=1.2) -> str:
    pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in points)
    return (
        f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" '
        f'stroke-width="{width}" stroke-linejoin="round"/>'
    )


def _iso(x: float, y: float, z: float, scale: float, cx: float, cy: float):
    sx = (x - z) * 0.8660254
    sy = (x + z) * 0.5 - y
    return cx + sx * scale, cy + sy * scale


def _quad(points, shrink=0.92):
    """Shrink a quad towards its centroid so stickers have a visible gap."""
    mx = sum(p[0] for p in points) / 4
    my = sum(p[1] for p in points) / 4
    return [(mx + (x - mx) * shrink, my + (y - my) * shrink) for x, y in points]


def isometric_svg(state: State, size: int = 300) -> str:
    scale = size * 0.155
    cx, cy = size * 0.5, size * 0.54
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="42 60 216 228" '
        f'width="216" height="228" role="img">'
    ]
    # soft floor shadow
    parts.append(
        f'<ellipse cx="{cx}" cy="{cy + scale * 2.25}" rx="{scale * 2.15}" '
        f'ry="{scale * 0.36}" fill="rgba(0,0,0,.28)"/>'
    )
    cell = 2 / 3
    coords = (-1 + cell / 2, 0, 1 - cell / 2)
    half = cell / 2

    # U face (y = 1)
    for xi, x in enumerate(coords):
        for zi, z in enumerate(coords):
            color = _sticker(state, (round(x), 1, round(z)), (0, 1, 0))
            pts = [
                _iso(x - half, 1, z - half, scale, cx, cy),
                _iso(x + half, 1, z - half, scale, cx, cy),
                _iso(x + half, 1, z + half, scale, cx, cy),
                _iso(x - half, 1, z + half, scale, cx, cy),
            ]
            parts.append(_poly(_quad(pts), _hex(color) if color else PALETTE["X"]))
    # F face (z = 1)
    for xi, x in enumerate(coords):
        for yi, y in enumerate(coords):
            color = _sticker(state, (round(x), round(y), 1), (0, 0, 1))
            pts = [
                _iso(x - half, y - half, 1, scale, cx, cy),
                _iso(x + half, y - half, 1, scale, cx, cy),
                _iso(x + half, y + half, 1, scale, cx, cy),
                _iso(x - half, y + half, 1, scale, cx, cy),
            ]
            parts.append(_poly(_quad(pts), _hex(color) if color else PALETTE["X"]))
    # R face (x = 1)
    for zi, z in enumerate(coords):
        for yi, y in enumerate(coords):
            color = _sticker(state, (1, round(y), round(z)), (1, 0, 0))
            pts = [
                _iso(1, y - half, z - half, scale, cx, cy),
                _iso(1, y - half, z + half, scale, cx, cy),
                _iso(1, y + half, z + half, scale, cx, cy),
                _iso(1, y + half, z - half, scale, cx, cy),
            ]
            parts.append(_poly(_quad(pts), _hex(color) if color else PALETTE["X"]))
    parts.append("</svg>")
    return "".join(parts)


# ---------------------------------------------------------------------------
# Top views (OLL / PLL / 2x2)
# ---------------------------------------------------------------------------

def _top_cells(n: int):
    if n == 3:
        return [(-1, -1), (0, -1), (1, -1), (-1, 0), (0, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]
    return [(-1, -1), (1, -1), (-1, 1), (1, 1)]


def _cell_index(v: int, n: int) -> float:
    """Map a cube coordinate to a 0-based grid column, with no hole for even n."""
    if n % 2:
        return v + (n - 1) / 2
    return (v + n - 1) / 2



def _side_stickers(state: State, x: int, z: int, n: int):
    """Return [(normal, color)] for the side faces of a U-layer corner/edge."""
    out = []
    for normal in ((0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)):
        color = _sticker(state, (x, 1, z), normal)
        if color:
            out.append((normal, color))
    return out


def _side_positions(n: int):
    """Map a side normal + current cubie to its strip rectangle."""
    return None


def top_svg(state: State, n: int = 3, arrows: bool = False, size: int = 240,
            orient_only: bool = False, cross_only: bool = False) -> str:
    # Face area geometry
    face = 132 if n == 3 else 104
    gap = 4
    strip = 12
    cx = cy = size / 2
    left = cx - face / 2
    top = cy - face / 2
    cell = face / n
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 22 196 196" '
        f'width="196" height="196" role="img">'
    ]
    # outer glow panel
    parts.append(
        f'<rect x="{left - strip - 14}" y="{top - strip - 14}" '
        f'width="{face + 2 * strip + 28}" height="{face + 2 * strip + 28}" '
        f'rx="26" fill="rgba(255,255,255,.035)" stroke="{LINE}"/>'
    )

    # face cells
    for x, z in _top_cells(n):
        col = _cell_index(x, n)
        row = _cell_index(z, n)
        px = left + col * cell
        py = top + row * cell
        color = _sticker(state, (x, 1, z), (0, 1, 0))
        if cross_only and abs(x) == 1 and abs(z) == 1:
            color = None
        elif orient_only:
            color = "Y" if color == "Y" else "X"
        parts.append(
            f'<rect x="{px + 2:.2f}" y="{py + 2:.2f}" width="{cell - 4:.2f}" '
            f'height="{cell - 4:.2f}" rx="5" fill="{_hex(color) if color else PALETTE["X"]}" '
            f'stroke="rgba(7,11,22,.6)" stroke-width="1.1"/>'
        )

    # side strips
    for x, z in _top_cells(n):
        if cross_only:
            continue
        sides = _side_stickers(state, x, z, n)
        col = _cell_index(x, n)
        row = _cell_index(z, n)
        for normal, color in sides:
            fill = _hex(color)
            if normal == (0, 0, 1):  # front edge -> below face
                px = left + col * cell + 3
                py = top + face + gap
                w, h = cell - 6, strip
            elif normal == (0, 0, -1):  # back edge -> above
                px = left + col * cell + 3
                py = top - gap - strip
                w, h = cell - 6, strip
            elif normal == (1, 0, 0):  # right edge -> right
                px = left + face + gap
                py = top + row * cell + 3
                w, h = strip, cell - 6
            else:  # left edge
                px = left - gap - strip
                py = top + row * cell + 3
                w, h = strip, cell - 6
            parts.append(
                f'<rect x="{px:.2f}" y="{py:.2f}" width="{w:.2f}" height="{h:.2f}" '
                f'rx="3" fill="{fill}" stroke="rgba(7,11,22,.6)" stroke-width="1"/>'
            )

    if arrows:
        parts.extend(_pll_arrows(state, n, left, top, cell, size))

    parts.append("</svg>")
    return "".join(parts)


def _dest_edge(color: str):
    return {"G": (0, 1), "R": (1, 0), "B": (0, -1), "O": (-1, 0)}.get(color)


def _dest_corner(colors):
    s = set(colors)
    table = {
        frozenset(("G", "R")): (1, 1),
        frozenset(("G", "O")): (-1, 1),
        frozenset(("B", "R")): (1, -1),
        frozenset(("B", "O")): (-1, -1),
    }
    return table.get(frozenset(s))


def _pll_arrows(state: State, n: int, left, top, cell, size):
    """Draw a short, cell-local arrow showing where each moved piece goes.

    Long source -> destination arcs turn into an unreadable knot in the middle
    of the face.  A compact vector inside each source cell reads as a flow:
    follow the arrow, then the arrow in the next cell, and the cycle is clear.
    """
    def center(x, z):
        col = _cell_index(x, n)
        row = _cell_index(z, n)
        return left + (col + 0.5) * cell, top + (row + 0.5) * cell

    pieces = []
    if n == 3:
        for x, z in _top_cells(n):
            if x == 0 and z == 0:
                continue
            sides = [c for _, c in _side_stickers(state, x, z, n)]
            if len(sides) == 1 and (x == 0 or z == 0):
                pieces.append(((x, z), _dest_edge(sides[0]), "edge"))
            elif len(sides) == 2:
                pieces.append(((x, z), _dest_corner(sides), "corner"))
    else:
        for x, z in _top_cells(n):
            sides = [c for _, c in _side_stickers(state, x, z, n)]
            pieces.append(((x, z), _dest_corner(sides), "corner"))

    defs = [
        '<defs><marker id="ah2" viewBox="0 0 10 10" refX="8.4" refY="5" '
        'markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse">'
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#5ee7ff"/></marker></defs>'
    ]
    arrows = []
    for (x, z), dest, kind in pieces:
        if dest is None or dest == (x, z):
            continue
        cx, cy = center(x, z)
        dx, dy = center(*dest)[0] - cx, center(*dest)[1] - cy
        length = math.hypot(dx, dy) or 1
        ux, uy = dx / length, dy / length
        # Short arrow: stay inside the source cell so every arrow is readable.
        reach = cell * 0.35
        x1, y1 = cx - ux * reach, cy - uy * reach
        x2, y2 = cx + ux * reach, cy + uy * reach
        # Small outward bow, mirrored for corners, so overlapping cycles read.
        bend = cell * (0.13 if kind == "edge" else -0.11)
        qx, qy = (x1 + x2) / 2 - uy * bend, (y1 + y2) / 2 + ux * bend
        path = (
            f"M {x1:.2f} {y1:.2f} Q {qx:.2f} {qy:.2f} {x2:.2f} {y2:.2f}"
        )
        arrows.append(
            f'<path d="{path}" fill="none" stroke="#071224" stroke-width="6.2" '
            f'stroke-linecap="round"/>'
        )
        arrows.append(
            f'<path d="{path}" fill="none" stroke="#5ee7ff" stroke-width="3.2" '
            f'stroke-linecap="round" marker-end="url(#ah2)"/>'
        )
    return defs + arrows if arrows else []



def two_layer_svg(state: State, size: int = 300) -> str:
    """Two stacked 2x2 top views (last layer on top, first layer below)."""
    top = _mini_face(state, layer=1, size=126)
    bottom = _mini_face(state, layer=-1, size=126)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 168" '
        f'width="300" height="168" role="img">',
        '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" '
        'markerWidth="5" markerHeight="5" orient="auto-start-reverse">'
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#f4c542"/></marker></defs>',
        f'<g transform="translate(10,8)">{top}</g>',
        f'<g transform="translate(164,8)">{bottom}</g>',
        f'<text x="73" y="150" text-anchor="middle" font-family="{FONT}" '
        f'font-size="11" fill="#7f8ba3">上层</text>',
        f'<text x="227" y="150" text-anchor="middle" font-family="{FONT}" '
        f'font-size="11" fill="#7f8ba3">下层</text>',
        "</svg>",
    ]
    return "".join(parts)


def _mini_face(state: State, layer: int, size: int = 126) -> str:
    face = size - 36
    left = 18
    top = 18
    cell = face / 2
    parts = [f'<g>']
    # label area handled by parent
    for x, z in _top_cells(2):
        col = _cell_index(x, 2)
        row = _cell_index(z, 2)
        px = left + col * cell
        py = top + row * cell
        color = _sticker(state, (x, layer, z), (0, layer, 0))
        parts.append(
            f'<rect x="{px + 2:.2f}" y="{py + 2:.2f}" width="{cell - 4:.2f}" '
            f'height="{cell - 4:.2f}" rx="6" fill="{_hex(color) if color else PALETTE["X"]}" '
            f'stroke="rgba(7,11,22,.6)" stroke-width="1.2"/>'
        )
    # side strips
    for x, z in _top_cells(2):
        col, row = _cell_index(x, 2), _cell_index(z, 2)
        for normal in ((0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)):
            color = _sticker(state, (x, layer, z), normal)
            if not color:
                continue
            fill = _hex(color)
            if normal == (0, 0, 1):
                px, py, w, h = left + col * cell + 3, top + face + 3, cell - 6, 8
            elif normal == (0, 0, -1):
                px, py, w, h = left + col * cell + 3, top - 11, cell - 6, 8
            elif normal == (1, 0, 0):
                px, py, w, h = left + face + 3, top + row * cell + 3, 8, cell - 6
            else:
                px, py, w, h = left - 11, top + row * cell + 3, 8, cell - 6
            parts.append(
                f'<rect x="{px:.2f}" y="{py:.2f}" width="{w:.2f}" height="{h:.2f}" '
                f'rx="2.5" fill="{fill}" stroke="rgba(7,11,22,.6)" stroke-width="1"/>'
            )
    # arrows for corners
    arrows = []
    for x, z in _top_cells(2):
        sides = []
        for normal in ((0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)):
            c = _sticker(state, (x, layer, z), normal if layer == 1 else (normal[0], 0, normal[2]))
            if c:
                sides.append(c)
        dest = _dest_corner(sides)
        if not dest or dest == (x, z):
            continue
        x1 = left + (_cell_index(x, 2) + 0.5) * cell
        y1 = top + (_cell_index(z, 2) + 0.5) * cell
        x2 = left + (_cell_index(dest[0], 2) + 0.5) * cell
        y2 = top + (_cell_index(dest[1], 2) + 0.5) * cell
        dx, dy = x2 - x1, y2 - y1
        ln = math.hypot(dx, dy) or 1
        ux, uy = dx / ln, dy / ln
        x1, y1 = x1 + ux * cell * 0.3, y1 + uy * cell * 0.3
        x2, y2 = x2 - ux * cell * 0.3, y2 - uy * cell * 0.3
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        qx, qy = mx - uy * 14, my + ux * 14
        arrows.append(
            f'<path d="M {x1:.2f} {y1:.2f} Q {qx:.2f} {qy:.2f} {x2:.2f} {y2:.2f}" '
            f'fill="none" stroke="#0b1020" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M {x1:.2f} {y1:.2f} Q {qx:.2f} {qy:.2f} {x2:.2f} {y2:.2f}" '
            f'fill="none" stroke="#f4c542" stroke-width="2.6" stroke-linecap="round" '
            f'marker-end="url(#ah)"/>'
        )
    parts.extend(arrows)
    parts.append("</g>")
    return "".join(parts)


def write_svg(path: Path, content: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
