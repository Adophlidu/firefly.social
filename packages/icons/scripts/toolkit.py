"""Authoring toolkit for Firefly icons that are not in the Figma library.

Each glyph is declared once as a list of parts. The outline style strokes every
part at 1.75. The filled style turns `shape` parts solid, knocks `mark` parts out
of any solid they overlap (at the same 1.75 width), and keeps marks that sit
outside a solid as plain strokes. Run `python3 scripts/design.py` to regenerate
svg/outline/*.svg and svg/filled/*.svg for the designed icons.
"""

import math
import re

from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

SW = 1.75
HALF = SW / 2
# Joins sharper than ~84° are cut flat instead of drawn as a mitre spike (SVG bevels
# them past stroke-miterlimit; GEOS clips the mitre at the same ratio).
MITRE_LIMIT = 1.5


def fmt(v):
    s = f'{v:.3f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


# ---------------------------------------------------------------- path parsing

_TOKEN = re.compile(r'[MLHVACZ]|-?\d*\.?\d+(?:e-?\d+)?')


def _arc_points(x0, y0, rx, ry, large, sweep, x1, y1, steps):
    # Circular arcs only (rx == ry), endpoint parameterisation per SVG spec.
    r = rx
    dx, dy = (x0 - x1) / 2, (y0 - y1) / 2
    d2 = dx * dx + dy * dy
    r = max(r, math.sqrt(d2))
    sign = -1 if large == sweep else 1
    coef = sign * math.sqrt(max(0.0, (r * r - d2) / d2)) if d2 else 0
    cx = coef * dy + (x0 + x1) / 2
    cy = coef * -dx + (y0 + y1) / 2
    a0 = math.atan2(y0 - cy, x0 - cx)
    a1 = math.atan2(y1 - cy, x1 - cx)
    da = a1 - a0
    if sweep and da < 0:
        da += 2 * math.pi
    if not sweep and da > 0:
        da -= 2 * math.pi
    n = max(2, int(abs(da) / (2 * math.pi) * steps))
    return [(cx + r * math.cos(a0 + da * i / n), cy + r * math.sin(a0 + da * i / n)) for i in range(1, n + 1)]


def _cubic_points(p0, p1, p2, p3, n=24):
    pts = []
    for i in range(1, n + 1):
        t = i / n
        mt = 1 - t
        pts.append(
            (
                mt**3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t**3 * p3[0],
                mt**3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t**3 * p3[1],
            )
        )
    return pts


def subpaths(d, steps=96):
    """Sample an absolute-command path into [(points, closed)]."""
    toks = _TOKEN.findall(d)
    i = 0
    out, cur, closed = [], [], False
    x = y = 0.0

    def num():
        nonlocal i
        v = float(toks[i])
        i += 1
        return v

    cmd = None
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
        if cmd == 'M':
            if cur:
                out.append((cur, closed))
            x, y = num(), num()
            cur, closed = [(x, y)], False
            cmd = 'L'
        elif cmd == 'L':
            x, y = num(), num()
            cur.append((x, y))
        elif cmd == 'H':
            x = num()
            cur.append((x, y))
        elif cmd == 'V':
            y = num()
            cur.append((x, y))
        elif cmd == 'C':
            p1 = (num(), num())
            p2 = (num(), num())
            p3 = (num(), num())
            cur.extend(_cubic_points((x, y), p1, p2, p3))
            x, y = p3
        elif cmd == 'A':
            rx, ry, _rot, large, sweep, nx, ny = num(), num(), num(), num(), num(), num(), num()
            cur.extend(_arc_points(x, y, rx, ry, int(large), int(sweep), nx, ny, steps))
            x, y = nx, ny
        elif cmd == 'Z':
            closed = True
            if cur:
                x, y = cur[0]
        else:
            raise ValueError(f'unsupported path command {cmd!r} in {d!r}')
    if cur:
        out.append((cur, closed))
    return out


# ---------------------------------------------------------------- transforms


def map_path(d, fx, scale=1.0, mirror=False):
    """Map every point of an absolute path through `fx`; H/V become L.

    `scale` multiplies arc radii; `mirror` flips arc sweep (any reflection)."""
    toks = _TOKEN.findall(d)
    out, i, cmd = [], 0, None
    x = y = 0.0
    counts = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'A': 7, 'Z': 0}
    start = (0.0, 0.0)
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
            if cmd == 'Z':
                out.append('Z')
                x, y = start
                continue
        v = [float(t) for t in toks[i : i + counts[cmd]]]
        i += counts[cmd]
        if cmd in ('M', 'L'):
            x, y = v
            if cmd == 'M':
                start = (x, y)
            px, py = fx(x, y)
            out.append(f'{cmd}{fmt(px)} {fmt(py)}')
            if cmd == 'M':
                cmd = 'L'
        elif cmd in ('H', 'V'):
            if cmd == 'H':
                x = v[0]
            else:
                y = v[0]
            px, py = fx(x, y)
            out.append(f'L{fmt(px)} {fmt(py)}')
        elif cmd == 'C':
            pts = [fx(v[k], v[k + 1]) for k in (0, 2, 4)]
            x, y = v[4], v[5]
            out.append('C' + ' '.join(f'{fmt(a)} {fmt(b)}' for a, b in pts))
        elif cmd == 'A':
            rx, ry, rot, large, sweep, nx, ny = v
            sweep = 1 - int(sweep) if mirror else int(sweep)
            x, y = nx, ny
            px, py = fx(nx, ny)
            out.append(f'A{fmt(rx * scale)} {fmt(ry * scale)} {fmt(rot)} {int(large)} {sweep} {fmt(px)} {fmt(py)}')
    return ''.join(out)


def rotate_path(d, deg, cx=12, cy=12):
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    return map_path(d, lambda x, y: ((x - cx) * ca - (y - cy) * sa + cx, (x - cx) * sa + (y - cy) * ca + cy))


def shift_path(d, dx=0.0, dy=0.0):
    return map_path(d, lambda x, y: (x + dx, y + dy))


def scale_path(d, s, cx=12, cy=12):
    return map_path(d, lambda x, y: ((x - cx) * s + cx, (y - cy) * s + cy), scale=s)


def flip_x(d):
    return map_path(d, lambda x, y: (24 - x, y), mirror=True)


def flip_y(d):
    return map_path(d, lambda x, y: (x, 24 - y), mirror=True)


# ---------------------------------------------------------------- parts


class Part:
    def __init__(self, role, svg, geom):
        self.role = role  # 'shape' | 'mark' | 'solid' | 'cut'
        self.svg = svg  # outline-style SVG element
        self.geom = geom  # callable -> shapely geometry of the stroke / fill area


def _stroke_geom(d):
    geoms = []
    for pts, closed in subpaths(d):
        if closed:
            geoms.append(Polygon(pts).exterior.buffer(HALF, cap_style='flat', join_style='mitre', mitre_limit=MITRE_LIMIT))
        else:
            geoms.append(LineString(pts).buffer(HALF, cap_style='flat', join_style='mitre', mitre_limit=MITRE_LIMIT))
    return unary_union(geoms)


def _has_sharp_join(d):
    limit = 2 * math.degrees(math.asin(1 / MITRE_LIMIT))
    for pts, closed in subpaths(d):
        n = len(pts)
        for i in range(0 if closed else 1, n if closed else n - 1):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % n]
            v1, v2 = (a[0] - b[0], a[1] - b[1]), (c[0] - b[0], c[1] - b[1])
            l1, l2 = math.hypot(*v1), math.hypot(*v2)
            if l1 > 1e-6 and l2 > 1e-6:
                cos = max(-1.0, min(1.0, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)))
                if math.degrees(math.acos(cos)) < limit:
                    return True
    return False


def _stroke_svg(d):
    extra = f' stroke-miterlimit="{fmt(MITRE_LIMIT)}"' if _has_sharp_join(d) else ''
    return f'<path d="{d}" stroke="currentColor" stroke-width="1.75"{extra}/>'


def mark(d):
    """A stroked detail. Knocked out of solids in the filled style."""
    return Part('mark', _stroke_svg(d), lambda: _stroke_geom(d))


def cut(d):
    """A filled-style-only gap (1.75 wide) that separates two solids meeting along `d`. Not drawn in outline."""
    return Part('cut', None, lambda: _stroke_geom(d))


def link(d):
    """A stroked connector between parts. Merged into solids in the filled style, never knocked out."""
    return Part('link', _stroke_svg(d), lambda: _stroke_geom(d))


def shape(d):
    """A closed outline that becomes solid in the filled style. `d` may end open (notched corner)."""

    def g():
        pts = [p for sp, _ in subpaths(d) for p in sp]
        (x0, y0), (x1, y1) = pts[0], pts[-1]
        if abs(abs(x1 - x0) - HALF) < 1e-3 and abs(abs(y1 - y0) - HALF) < 1e-3:
            # Close a notched corner along the notch, not across it, so filled loses the whole square.
            pts.append(next(c for c in ((x1, y0), (x0, y1)) if Polygon(pts).contains(Point(c))))
        poly = Polygon(pts)
        return unary_union([poly, _stroke_geom(d)]).buffer(0)

    return Part('shape', _stroke_svg(d), g)


def solid(d):
    """An always-filled area (pixel dots, carets)."""

    def g():
        return unary_union([Polygon(pts) for pts, _ in subpaths(d)])

    return Part('solid', f'<path fill-rule="evenodd" clip-rule="evenodd" d="{d}" fill="currentColor"/>', g)


def circle(cx, cy, r, role='shape'):
    svg = f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}" stroke="currentColor" stroke-width="1.75"/>'
    if role == 'shape':
        return Part('shape', svg, lambda: Point(cx, cy).buffer(r + HALF, 128))
    return Part('mark', svg, lambda: Point(cx, cy).buffer(r + HALF, 128).difference(Point(cx, cy).buffer(r - HALF, 128)))


def dot(x, y, s=SW):
    """A square pixel of side `s` centred on (x, y)."""
    h = s / 2
    return solid(f'M{fmt(x - h)} {fmt(y - h)}H{fmt(x + h)}V{fmt(y + h)}H{fmt(x - h)}Z')


def box(x0, y0, x1, y1, notch='tl', role='shape'):
    """Rectangle on stroke centre-lines with the Firefly notched corner (one stroke-square missing)."""
    n = HALF
    if notch == 'tl':
        d = f'M{fmt(x0 + n)} {fmt(y0)}H{fmt(x1)}V{fmt(y1)}H{fmt(x0)}V{fmt(y0 + n)}'
    elif notch == 'tr':
        d = f'M{fmt(x1)} {fmt(y0 + n)}V{fmt(y1)}H{fmt(x0)}V{fmt(y0)}H{fmt(x1 - n)}'
    elif notch == 'bl':
        d = f'M{fmt(x0)} {fmt(y1 - n)}V{fmt(y0)}H{fmt(x1)}V{fmt(y1)}H{fmt(x0 + n)}'
    elif notch == 'br':
        d = f'M{fmt(x1 - n)} {fmt(y1)}H{fmt(x0)}V{fmt(y0)}H{fmt(x1)}V{fmt(y1 - n)}'
    else:
        d = f'M{fmt(x0)} {fmt(y0)}H{fmt(x1)}V{fmt(y1)}H{fmt(x0)}Z'
    if role == 'mark':
        return mark(d)

    def g():
        outer = Polygon([(x0 - n, y0 - n), (x1 + n, y0 - n), (x1 + n, y1 + n), (x0 - n, y1 + n)])
        if notch:
            cx = x0 if 'l' in notch else x1
            cy = y0 if 't' in notch else y1
            outer = outer.difference(Polygon([(cx - n, cy - n), (cx + n, cy - n), (cx + n, cy + n), (cx - n, cy + n)]))
        return outer

    return Part('shape', f'<path d="{d}" stroke="currentColor" stroke-width="1.75"/>', g)


# ---------------------------------------------------------------- output


def _ring(coords):
    pts = list(coords)[:-1]
    return 'M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in pts) + 'Z'


def geom_to_d(geom):
    geom = geom.simplify(0.01)
    polys = [geom] if isinstance(geom, Polygon) else list(getattr(geom, 'geoms', []))
    parts = []
    for p in polys:
        if p.is_empty or not isinstance(p, Polygon):
            continue
        parts.append(_ring(p.exterior.coords))
        parts.extend(_ring(r.coords) for r in p.interiors)
    return ''.join(parts)


def svg_doc(elements):
    body = '\n  '.join(elements)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">\n  {body}\n</svg>\n'


def render(parts, filled_override=None):
    """Return (outline_svg, filled_svg)."""
    outline = svg_doc([p.svg for p in parts if p.svg])
    if filled_override is not None:
        return outline, svg_doc(filled_override)
    shapes = [p for p in parts if p.role == 'shape']
    if not shapes:
        return outline, outline
    body = unary_union([p.geom() for p in shapes])
    marks = unary_union([p.geom() for p in parts if p.role == 'mark']) if any(p.role == 'mark' for p in parts) else None
    solids = [p for p in parts if p.role == 'solid']
    filled = body
    if marks is not None:
        filled = filled.difference(marks)
        # A mark that leaves the solid stays visible as a stroke.
        filled = unary_union([filled, marks.difference(body.buffer(-0.01))])
    if solids:
        solid_geom = unary_union([p.geom() for p in solids])
        inside = solid_geom.intersection(body.buffer(-0.01))
        # A pixel dot inside a solid is knocked out; outside it stays solid.
        filled = unary_union([filled.difference(inside), solid_geom.difference(body.buffer(-0.01))])
    links = [p for p in parts if p.role == 'link']
    if links:
        filled = unary_union([filled] + [p.geom() for p in links])
    cuts = [p for p in parts if p.role == 'cut']
    if cuts:
        filled = filled.difference(unary_union([p.geom() for p in cuts]))
    return outline, svg_doc([f'<path fill-rule="evenodd" clip-rule="evenodd" d="{geom_to_d(filled)}" fill="currentColor"/>'])
