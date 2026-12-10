"""Reproduces the map's camera maths exactly and renders what the browser
would show, so framing, marker visibility and labels can be checked without
guessing.  python3 test/preview.py"""
import numpy as np, math, json, sys
from PIL import Image, ImageDraw, ImageFont

R      = 2.3
FOV    = 40.0
TAN    = math.tan(math.radians(FOV / 2))
W, H   = 1100, 560          # the canvas area beside the panel, roughly
ASP    = W / H
FRONT  = np.array([0.0, 0.0, 1.0]); FRONT /= np.linalg.norm(FRONT)
SUN    = np.array([-0.42, 0.40, 0.81]); SUN /= np.linalg.norm(SUN)
EA_BOX = (24.0, 46.0, 8.0, -12.0)
KM_PER_UNIT = 6371 / 2.3
STEPS = [10,20,50,100,200,500,1000,2000,5000,10000]
COUNTRIES = [("KENYA",0.4,37.9),("TANZANIA",-6.2,34.9),("UGANDA",1.5,32.4),
             ("SOMALIA",4.4,45.0),("ETHIOPIA",7.4,39.4),("SOUTH SUDAN",7.0,30.2),
             ("RWANDA",-2.0,29.9),("BURUNDI",-3.5,29.9),("DR CONGO",-3.0,26.6),
             ("INDIAN OCEAN",-5.0,43.6)]        # lon0, lon1, lat0, lat1

places = json.load(open("src/data/places.json"))
safaris = json.load(open("src/data/safaris.json"))
holidays = json.load(open("src/data/holidays.json"))

earth = np.asarray(Image.open("public/images/earth.jpg").convert("RGB"), np.float32)
ea    = np.asarray(Image.open("public/images/east-africa.jpg").convert("RGB"), np.float32)


def sph(lat, lon, r=1.0):
    pol = math.radians(90 - lat); t = math.radians(lon + 180)
    return np.array([-r * math.sin(pol) * math.cos(t),
                      r * math.cos(pol),
                      r * math.sin(pol) * math.sin(t)])


def rot_between(a, b):
    """rotation matrix taking unit vector a onto unit vector b"""
    v = np.cross(a, b); c = float(np.dot(a, b))
    if c < -0.999999:
        return -np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)


FLOOR = 0.07
def dist_for(alpha):
    alpha = max(FLOOR, min(1.35, alpha))
    return R * math.cos(alpha) + R * math.sin(alpha) / TAN


def frame(dirs):
    mid = np.sum(dirs, axis=0); mid /= np.linalg.norm(mid)
    ang = max(math.acos(max(-1, min(1, float(np.dot(mid, d))))) for d in dirs)
    d = dist_for(ang * 2.6 + 0.03)
    depth = max(0.25, d - R)
    ox = -depth * TAN * ASP * 0.30
    return mid, ang, d, ox, 0.0


def render(name, dirs, labels, arc=None):
    mid, ang, d, ox, oy = frame(dirs)
    M = rot_between(mid, FRONT)          # local -> world
    Mt = M.T

    cam = np.array([ox, oy, d])
    yy, xx = np.mgrid[0:H, 0:W]
    ndx = (2 * (xx + .5) / W - 1) * TAN * ASP
    ndy = (1 - 2 * (yy + .5) / H) * TAN
    rd = np.stack([ndx, ndy, -np.ones_like(ndx)], -1)
    rd /= np.linalg.norm(rd, axis=-1, keepdims=True)

    oc = cam                                   # sphere at origin
    b = 2 * (rd @ oc)
    c = float(oc @ oc) - R * R
    disc = b * b - 4 * c
    hit = disc > 0
    t = np.where(hit, (-b - np.sqrt(np.maximum(disc, 0))) / 2, 0)
    P = cam + rd * t[..., None]                # world-space surface point

    img = np.zeros((H, W, 3), np.float32)
    img[:] = np.array([7, 26, 43], np.float32)

    L = P @ M                                  # world -> local (P @ M == Mt @ P)
    n = L / R
    lat = 90 - np.degrees(np.arccos(np.clip(n[..., 1], -1, 1)))
    lon = np.degrees(np.arctan2(n[..., 2], -n[..., 0])) - 180
    lon = (lon + 180) % 360 - 180

    u = (lon + 180) / 360 * (earth.shape[1] - 1)
    v = (90 - lat) / 180 * (earth.shape[0] - 1)
    base = earth[np.clip(v.astype(int), 0, earth.shape[0] - 1),
                 np.clip(u.astype(int), 0, earth.shape[1] - 1)]

    lo0, lo1, la0, la1 = EA_BOX
    inp = (lon >= lo0) & (lon <= lo1) & (lat <= la0) & (lat >= la1)
    pu = (lon - lo0) / (lo1 - lo0) * (ea.shape[1] - 1)
    pv = (la0 - lat) / (la0 - la1) * (ea.shape[0] - 1)
    patch = ea[np.clip(pv.astype(int), 0, ea.shape[0] - 1),
               np.clip(pu.astype(int), 0, ea.shape[1] - 1)]
    tex = np.where(inp[..., None], patch, base)

    lam = np.ones(n.shape[:2], np.float32)
    img[hit] = (tex * lam[..., None])[hit]

    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except Exception:
        font = ImageFont.load_default()

    def project(p):
        v = p - cam
        if v[2] >= -1e-6:
            return None
        sx = (v[0] / -v[2]) / (TAN * ASP); sy = (v[1] / -v[2]) / TAN
        return ((sx + 1) / 2 * W, (1 - sy) / 2 * H)

    if arc is not None:
        pts = []
        for a, b2 in zip(arc[:-1], arc[1:]):
            angle = math.acos(max(-1, min(1, float(np.dot(a, b2)))))
            lift = 0.015 + 0.34 * (angle / math.pi)
            for i in range(31):
                tt = i / 30
                q = a * (1 - tt) + b2 * tt
                q /= np.linalg.norm(q)
                pts.append(M @ (q * R * (1.005 + lift * math.sin(math.pi * tt))))
        sc = [project(p) for p in pts]
        sc = [s for s in sc if s]
        if len(sc) > 1:
            dr.line(sc, fill=(240, 217, 120), width=4)

    for dvec, text in zip(dirs, labels):
        wp = M @ (dvec * R * 1.006)
        if float(wp @ cam) < R * R * 0.18:
            continue
        s = project(wp)
        if not s:
            continue
        dr.ellipse([s[0] - 5, s[1] - 5, s[0] + 5, s[1] + 5], fill=(232, 195, 74),
                   outline=(255, 255, 255), width=2)
        dr.text((s[0] + 10, s[1] - 8), text, font=font, fill=(255, 255, 255),
                stroke_width=2, stroke_fill=(0, 0, 0))

    try:
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 11)
    except Exception:
        small = font
    for cname, clat, clon in COUNTRIES:
        cv = M @ (sph(clat, clon) * R * 1.006)
        if float(cv @ cam) < R * R * 0.25:
            continue
        sp = project(cv)
        if sp:
            dr.text((sp[0], sp[1]), " ".join(cname), font=small, anchor="mm",
                    fill=(190, 215, 228), stroke_width=2, stroke_fill=(0, 0, 0))

    depth = max(0.05, d - R)
    half_km = depth * TAN * ASP * KM_PER_UNIT
    km_px = half_km / (W / 2)
    pick = STEPS[0]
    for st in STEPS:
        if st / km_px <= 170:
            pick = st
    bw = int(pick / km_px)
    dr.line([(W - 24 - bw, H - 40), (W - 24, H - 40)], fill=(240, 246, 249), width=2)
    dr.line([(W - 24 - bw, H - 47), (W - 24 - bw, H - 40)], fill=(240, 246, 249), width=2)
    dr.line([(W - 24, H - 47), (W - 24, H - 40)], fill=(240, 246, 249), width=2)
    dr.text((W - 24, H - 58), "%s km" % format(pick, ","), font=font, anchor="rs",
            fill=(240, 246, 249), stroke_width=2, stroke_fill=(0, 0, 0))

    dr.rectangle([0, 0, int(W * 0.30), H], fill=(7, 21, 33))   # where the panel sits
    dr.text((14, 12), "%s   spread %.1f deg   camera %.2f" % (name, math.degrees(ang), d),
            font=font, fill=(150, 200, 230))
    out.save("/tmp/prev_%s.png" % name)
    print("%-22s spread %5.1f deg  camera %.2f  offset %.2f" % (name, math.degrees(ang), d, ox))


DEF = ["mara", "amboseli", "samburu", "tsavoe", "nakuru", "diani", "nairobi"]
ea_p = places["ea"]; w_p = places["world"]

dirs = [sph(ea_p[k]["lat"], ea_p[k]["lng"]) for k in DEF]
render("eastafrica_default", dirs, [ea_p[k]["name"] for k in DEF])

mara = [ea_p[k] for k in ["nairobi", "mara"]]
d2 = [sph(p["lat"], p["lng"]) for p in mara]
render("mara_route", d2, [p["name"] for p in mara], arc=d2 + [d2[0]])

import builtins
for f in (0.07, 0.09, 0.12):
    globals()["FLOOR"] = f
    render("mara_floor_%03d" % int(f*100), d2, [p["name"] for p in mara], arc=d2 + [d2[0]])
globals()["FLOOR"] = 0.15

dxb = [w_p[k] for k in ["nbo", "dxb"]]
d3 = [sph(p["lat"], p["lng"]) for p in dxb]
render("dubai_route", d3, [p["name"] for p in dxb], arc=d3)
