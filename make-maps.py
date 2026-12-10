"""Builds the map textures from Natural Earth boundary data.

    npm pack world-atlas            # once, gives world-atlas-2.0.2.tgz
    tar xzf world-atlas-*.tgz package/countries-10m.json
    python3 tools/make-maps.py

Writes public/images/earth.jpg (whole world) and public/images/east-africa.jpg
(lon 24-46, lat 8 to -12). Both are drawn as vectors, so they stay sharp at any
zoom the map uses, unlike satellite imagery which is fixed resolution.
"""
import json, math, os, sys
from PIL import Image, ImageDraw

TOPO = sys.argv[1] if len(sys.argv) > 1 else "package/countries-10m.json"
OUT  = "public/images"

# palette, matching the site
OCEAN   = (8, 26, 43)
LAND    = (26, 71, 65)
COAST   = (74, 152, 134)
BORDER  = (66, 134, 119)
LAKE    = (10, 33, 54)
LAKEEDG = (52, 110, 108)
GRAT    = (255, 255, 255, 14)

topo = json.load(open(TOPO))
_ld = os.path.join(os.path.dirname(TOPO) or ".", "land-10m.json")
LANDTOPO = json.load(open(_ld))
_ls, _lt = LANDTOPO["transform"]["scale"], LANDTOPO["transform"]["translate"]
sx, sy = topo["transform"]["scale"]
tx, ty = topo["transform"]["translate"]
ARCS = topo["arcs"]


def arc_points(i, arcs=None):
    if arcs is None:
        arcs, asx, asy, atx, aty = ARCS, sx, sy, tx, ty
    else:
        asx, asy = _ls; atx, aty = _lt
    rev = i < 0
    if rev:
        i = ~i
    x = y = 0
    pts = []
    for dx, dy in arcs[i]:
        x += dx; y += dy
        pts.append((x * asx + atx, y * asy + aty))
    return pts[::-1] if rev else pts


def rings(geom, arcs=None):
    out = []

    def walk(idx):
        pts = []
        for i in idx:
            seg = arc_points(i, arcs)
            pts.extend(seg[1:] if pts else seg)
        if len(pts) > 2:
            out.append(pts)

    if geom["type"] == "Polygon":
        for r in geom["arcs"]:
            walk(r)
    elif geom["type"] == "MultiPolygon":
        for poly in geom["arcs"]:
            for r in poly:
                walk(r)
    return out


# a smoother Lake Victoria; the first pass read as a polygon, not a lake
# Lakes are not in world-atlas, and East Africa is unreadable without them.
# Hand-traced from their real outlines, coarse but recognisable.
LAKES = [
    ("Victoria", [(31.75,-1.00),(31.68,-1.50),(31.75,-2.00),(32.00,-2.40),(32.40,-2.65),
                  (32.85,-2.75),(33.30,-2.65),(33.65,-2.40),(33.95,-2.05),(34.15,-1.60),
                  (34.20,-1.10),(34.10,-0.60),(33.90,-0.25),(33.60,0.05),(33.20,0.30),
                  (32.80,0.38),(32.45,0.25),(32.15,0.00),(31.90,-0.40),(31.78,-0.75)]),
    ("Winam", [(33.85,-0.02),(34.30,0.02),(34.72,-0.08),(34.88,-0.18),(34.80,-0.28),
               (34.35,-0.22),(33.90,-0.30)]),
    ("Turkana", [(35.85,4.5),(36.15,4.6),(36.35,4.0),(36.6,3.2),(36.7,2.6),(36.5,2.45),
                 (36.3,3.0),(36.05,3.6),(35.9,4.1)]),
    ("Tanganyika", [(29.15,-3.35),(29.45,-3.4),(29.9,-4.3),(30.4,-5.3),(30.75,-6.4),(30.9,-7.3),
                    (30.6,-8.3),(30.35,-8.8),(30.1,-8.6),(30.35,-7.5),(30.2,-6.5),(29.75,-5.4),
                    (29.3,-4.5),(29.1,-3.8)]),
    ("Malawi", [(34.0,-9.5),(34.35,-9.7),(34.9,-10.6),(35.2,-11.6),(35.3,-12.5),(35.0,-12.3),
                (34.75,-11.5),(34.3,-10.5),(33.95,-9.8)]),
    ("Albert", [(30.5,1.05),(30.95,1.5),(31.35,2.1),(31.25,2.3),(30.85,1.9),(30.45,1.3)]),
    ("Kyoga", [(32.2,1.35),(32.9,1.55),(33.3,1.45),(33.1,1.25),(32.6,1.2),(32.3,1.2)]),
    ("Edward", [(29.35,-0.65),(29.75,-0.4),(29.85,0.0),(29.6,0.05),(29.35,-0.25)]),
    ("Kivu", [(28.9,-1.6),(29.3,-1.7),(29.4,-2.2),(29.2,-2.4),(28.95,-2.1)]),
]
SMALL_LAKES = [   # the Rift lakes, small but they are what the route visits
    (36.35,-0.77,0.055,0.055), (36.08,-0.37,0.035,0.05), (36.09,0.25,0.03,0.085),
    (36.08,0.60,0.045,0.055),  (36.27,-1.90,0.03,0.11),  (36.00,-2.40,0.07,0.14),
    (35.05,-3.60,0.11,0.08),   (35.82,-3.60,0.035,0.12),
]


def build(path, lon0, lon1, lat0, lat1, w, h, ss=2, border_px=1.6, coast_px=1.9, grat=True):
    W, H = w * ss, h * ss
    img = Image.new("RGB", (W, H), OCEAN)
    dr = ImageDraw.Draw(img)

    def P(lon, lat):
        return ((lon - lon0) / (lon1 - lon0) * W, (lat0 - lat) / (lat0 - lat1) * H)

    geoms = topo["objects"]["countries"]["geometries"]

    def ok(r):
        return max(p[0] for p in r) - min(p[0] for p in r) <= 180

    for g in geoms:                                   # land
        for r in rings(g):
            if ok(r):
                dr.polygon([P(*p) for p in r], fill=LAND)
    for g in geoms:                                   # national borders
        for r in rings(g):
            if ok(r):
                pts = [P(*p) for p in r]
                dr.line(pts + [pts[0]], fill=BORDER, width=max(1, int(border_px * ss)))
    for g in LANDTOPO["objects"]["land"]["geometries"]:   # coastline, brighter
        for r in rings(g, LANDTOPO["arcs"]):
            if ok(r):
                pts = [P(*p) for p in r]
                dr.line(pts + [pts[0]], fill=COAST, width=max(1, int(coast_px * ss)))

    for _, poly in LAKES:
        pts = [P(*p) for p in poly]
        dr.polygon(pts, fill=LAKE)
        dr.line(pts + [pts[0]], fill=LAKEEDG, width=max(1, int(coast_px * ss * 0.6)))
    for lon, lat, rl, ra in SMALL_LAKES:
        a, b = P(lon - rl, lat + ra), P(lon + rl, lat - ra)
        dr.ellipse([a[0], a[1], b[0], b[1]], fill=LAKE, outline=LAKEEDG)

    if grat:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        step = 10 if (lon1 - lon0) < 60 else 30
        for lon in range(int(lon0) - int(lon0) % step, int(lon1) + step, step):
            x = P(lon, 0)[0]; od.line([(x, 0), (x, H)], fill=GRAT, width=ss)
        for lat in range(int(lat1) - int(lat1) % step, int(lat0) + step, step):
            y = P(0, lat)[1]; od.line([(0, y), (W, y)], fill=GRAT, width=ss)
        img = Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")

    img = img.resize((w, h), Image.LANCZOS)
    img.save(path, quality=90, optimize=True, progressive=True)
    print("%-34s %s  %d kB" % (path, img.size, os.path.getsize(path) // 1024))


os.makedirs(OUT, exist_ok=True)
build(OUT + "/earth.jpg", -180, 180, 90, -90, 4096, 2048, ss=2, border_px=0.9, coast_px=1.0)
build(OUT + "/east-africa.jpg", 24, 46, 8, -12, 4096, 2048, ss=2, border_px=1.5, coast_px=1.8)
