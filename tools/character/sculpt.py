"""Sculpts the portfolio's character as signed distance fields and writes a rigged GLB.

    python tools/character/sculpt.py build/character-raw.glb

Needs numpy, scikit-image and pillow. Run optimize.mjs on the result to get the
file the site loads. Units are metres, +Y is up and the character faces +Z.
"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter
from skimage.measure import marching_cubes

rng = np.random.default_rng(7)
V = lambda *a: np.array(a, np.float32)

# ---------------------------------------------------------------- skeleton

ARM = np.radians(38)
UPPER, FORE = 0.235, 0.215
THIGH_Y, KNEE_Y, ANKLE_Y = 0.80, 0.435, 0.085


def arm_points(s):
    shoulder = V(s * 0.168, 1.235, -0.005)
    d = V(s * np.sin(ARM), -np.cos(ARM), 0)
    return shoulder, shoulder + d * UPPER, shoulder + d * (UPPER + FORE)


JOINTS = {
    "hips": (None, V(0, 0.84, 0)),
    "spine": ("hips", V(0, 0.96, 0)),
    "chest": ("spine", V(0, 1.10, 0)),
    "neck": ("chest", V(0, 1.295, -0.012)),
    "head": ("neck", V(0, 1.385, -0.005)),
}
for side, s in (("L", 1), ("R", -1)):
    a, b, c = arm_points(s)
    JOINTS[f"upperArm{side}"] = ("chest", a)
    JOINTS[f"foreArm{side}"] = (f"upperArm{side}", b)
    JOINTS[f"hand{side}"] = (f"foreArm{side}", c)
    JOINTS[f"upperLeg{side}"] = ("hips", V(s * 0.082, THIGH_Y, 0))
    JOINTS[f"lowerLeg{side}"] = (f"upperLeg{side}", V(s * 0.09, KNEE_Y, 0.006))
    JOINTS[f"foot{side}"] = (f"lowerLeg{side}", V(s * 0.094, ANKLE_Y, -0.01))
NAMES = list(JOINTS)
IDX = {n: i for i, n in enumerate(NAMES)}

# ---------------------------------------------------------------- SDF helpers


def length(p):
    return np.sqrt((p * p).sum(-1))


def ellipsoid(p, c, r):
    q = (p - c) / V(*r)
    k0 = length(q)
    k1 = length(q / V(*r))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def sphere(p, c, r):
    return length(p - c) - r


def capsule(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return length(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)


def box(p, c, h, r, rot=None):
    q = p - c
    if rot is not None:
        q = q @ rot
    q = np.abs(q) - (V(*h) - r)
    return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r


def rot(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z])
    rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return (rz @ ry @ rx).astype(np.float32)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def chain(p, pts, radii):
    d = np.full(p.shape[:-1], 9.0, np.float32)
    for i in range(len(pts) - 1):
        d = np.minimum(d, capsule(p, pts[i], pts[i + 1], radii[i], radii[i + 1]))
    return d


def curve(pts, n):
    """Catmull-Rom through pts."""
    pts = np.asarray(pts, np.float32)
    P = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for t in np.linspace(0, len(pts) - 1, n):
        i = min(int(t), len(pts) - 2)
        u = t - i
        a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u**2 + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out, np.float32)


# ---------------------------------------------------------------- head

EY = 1.543  # height of the eyes
EYE = V(0.0515, EY, 0.1035)
EYE_R = 0.0265
SMILE = 3.9  # how fast the mouth curves up towards its corners
LIP_Y = 1.4615  # where the lips meet


def face_shell(p):
    """Broad and full: wide cheeks running into a strong, round jaw."""
    d = ellipsoid(p, V(0, 1.562, -0.012), (0.126, 0.142, 0.146))
    d = smin(d, ellipsoid(p, V(0, 1.482, 0.012), (0.119, 0.100, 0.116)), 0.05)
    d = smin(d, ellipsoid(p, V(0, 1.411, 0.066), (0.066, 0.043, 0.051)), 0.055)
    d = smin(d, ellipsoid(p, V(0, 1.398, 0.022), (0.080, 0.036, 0.066)), 0.05)
    for s in (1, -1):
        d = smin(d, sphere(p, V(s * 0.064, 1.484, 0.069), 0.054), 0.04)
        d = smin(d, sphere(p, V(s * 0.071, 1.434, 0.022), 0.046), 0.045)
    return d


def head_sdf(p):
    d = face_shell(p)
    # brow ridge, eye sockets
    for s in (1, -1):
        d = smin(d, capsule(p, V(s * 0.022, EY + 0.033, 0.123), V(s * 0.084, EY + 0.034, 0.096), 0.012, 0.010), 0.03)
        d = smax(d, -ellipsoid(p, V(s * 0.0515, EY, 0.140), (0.034, 0.0235, 0.026)), 0.022)
    # nose: soft bridge, round tip, full at the sides
    d = smin(d, capsule(p, V(0, 1.560, 0.122), V(0, 1.512, 0.1475), 0.010, 0.0165), 0.024)
    d = smin(d, sphere(p, V(0, 1.5075, 0.1490), 0.0178), 0.012)
    for s in (1, -1):
        d = smin(d, sphere(p, V(s * 0.0203, 1.5035, 0.1370), 0.0122), 0.011)
        d = smax(d, -sphere(p, V(s * 0.0112, 1.4895, 0.1475), 0.0050), 0.006)
    # mouth: full lips in an easy closed smile
    x = np.abs(p[..., 0])
    lip = p.copy()
    lip[..., 1] -= x * x * SMILE
    bow = lip.copy()
    bow[..., 1] += 0.0022 * np.exp(-((x / 0.006) ** 2))
    d = smin(d, capsule(bow, V(-0.034, LIP_Y + 0.0074, 0.1240), V(0.034, LIP_Y + 0.0068, 0.1238), 0.0082), 0.013)
    d = smin(d, capsule(lip, V(-0.026, LIP_Y - 0.0092, 0.1242), V(0.026, LIP_Y - 0.0092, 0.1242), 0.0102), 0.013)
    d = smax(d, -capsule(lip, V(-0.049, LIP_Y, 0.1390), V(0.049, LIP_Y, 0.1390), 0.0034), 0.007)
    # ears
    for s in (1, -1):
        e = p.copy()
        e[..., 0] *= s
        r = rot(0, -40, -7)
        q = (e - V(0.1385, 1.522, -0.010)) @ r
        ear = ellipsoid(q, V(0, 0.004, 0), (0.0135, 0.044, 0.028))
        ear = smin(ear, sphere(q, V(0, -0.032, 0.006), 0.0135), 0.014)
        ear = smax(ear, -ellipsoid(q, V(0.014, 0.005, 0.003), (0.009, 0.028, 0.0165)), 0.008)
        d = smin(d, ear, 0.012)
    # neck and upper chest, seen through the open collar
    d = smin(d, capsule(p, V(0, 1.22, -0.02), V(0, 1.44, -0.016), 0.074, 0.073), 0.03)
    d = smin(d, ellipsoid(p, V(0, 1.185, -0.002), (0.125, 0.075, 0.074)), 0.05)
    return d


def flow(p):
    """Across the strands: they leave a parting on his left and sweep over to his right."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    over = np.arctan2(y - 1.585, z + 0.020)  # 0 at the forehead, a quarter turn at the crown
    w = over * 0.150 + 1.9 * np.clip(0.055 - x, 0, 1) ** 2 - 0.35 * np.clip(x - 0.055, 0, 1)
    return w + 0.0040 * np.sin(x * 31 + over * 5) + 0.0025 * np.sin(x * 67 - over * 9)


def locks(p):
    w = flow(p)
    a = np.abs(np.sin(np.pi * w / 0.0360)) ** 0.75
    b = np.abs(np.sin(np.pi * (w + 0.006 * np.sin(p[..., 0] * 22)) / 0.0155))
    return a, b


# a few locks that lift off the dome, lying along the sweep
TUFTS = [(V(*a), V(*b), r) for a, b, r in [
    ((0.060, 1.748, 0.030), (-0.020, 1.776, 0.040), 0.013),
    ((0.020, 1.752, -0.010), (-0.062, 1.771, -0.004), 0.013),
    ((0.062, 1.742, -0.040), (-0.006, 1.773, -0.046), 0.013),
    ((-0.020, 1.742, 0.052), (-0.096, 1.738, 0.056), 0.013),
    ((0.044, 1.722, 0.088), (-0.040, 1.744, 0.098), 0.013),
    ((-0.060, 1.655, 0.118), (-0.128, 1.618, 0.082), 0.013),
    ((-0.020, 1.668, 0.136), (-0.096, 1.622, 0.116), 0.013),
    ((0.030, 1.668, 0.134), (-0.040, 1.632, 0.142), 0.012),
]]


def hair_sdf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    big, small = locks(p)
    carve = 0.0085 * (big - 0.75) + 0.0030 * (small - 0.6)
    # one thick, smooth dome, fullest above the ears
    d = ellipsoid(p, V(0, 1.604, -0.020), (0.148, 0.158, 0.160))
    d = smin(d, ellipsoid(p, V(0.012, 1.690, 0.010), (0.112, 0.078, 0.124)), 0.05)
    # the fringe, pushed forward and over to his right
    d = smin(d, ellipsoid(p, V(-0.030, 1.668, 0.074), (0.108, 0.050, 0.076)), 0.045)
    d = d - carve * step(1.585, 1.64, y)
    # hairline: open on his left, dropping to his right, square at the temples
    front = 1.646 - 0.33 * np.clip(0.038 - x, 0, 0.17) - 1.3 * np.clip(0.052 - x, 0, 0.014) ** 1.5 - 7.5 * np.clip(x - 0.040, 0, 0.1) ** 2 - 0.030 * step(0.092, 0.124, -x)
    front = front - 0.007 * (big - 0.5)
    side, back = 1.560, 1.440
    line = front + (side - front) * step(0.072, 0.030, z)
    line = line + (back - line) * step(-0.028, -0.056, z)
    d = smax(d, (line - y) * 0.9, 0.012)
    # below the dome the back is cut close
    low = ellipsoid(p, V(0, 1.552, -0.018), (0.133, 0.150, 0.150)) - 0.004
    low = smax(low, smax(1.428 - y, z + 0.030, 0.01), 0.012)
    d = smin(d, low, 0.02)
    # sideburns, running down into the beard
    for s in (1, -1):
        d = smin(d, capsule(p, V(s * 0.127, 1.585, 0.034), V(s * 0.1245, 1.500, 0.036), 0.010, 0.004), 0.012)
    for a, b, ra in TUFTS:
        m = (a + b) / 2 + V(0.0, 0.006, 0.003)
        d = smin(d, np.minimum(capsule(p, a, m, ra, ra * 0.75), capsule(p, m, b, ra * 0.75, 0.002)), 0.010)
    return d


def brow_sdf(p):
    d = np.full(p.shape[:-1], 9.0, np.float32)
    for s in (1, -1):
        pts = curve([V(s * 0.0200, EY + 0.0345, 0.1350), V(s * 0.048, EY + 0.0405, 0.1272), V(s * 0.076, EY + 0.0385, 0.1082), V(s * 0.093, EY + 0.0290, 0.0915)], 12)
        d = np.minimum(d, chain(p, pts, 0.0078 * np.array([0.7, 0.9, 1, 1, 1, 0.95, 0.9, 0.82, 0.72, 0.6, 0.45, 0.3])))
    return d


# ---------------------------------------------------------------- clothes


def folds(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    w = np.sin(y * 58 + 9 * x + 2.2 * np.sin(x * 21)) * step(1.02, 0.88, y) * 0.0024
    w += np.sin((y + np.abs(x) * 1.5) * 44 + 1.2) * step(1.10, 1.20, y) * step(0.07, 0.15, np.abs(x)) * 0.0016
    return w


def torso_sdf(p):
    d = ellipsoid(p, V(0, 1.150, -0.004), (0.180, 0.155, 0.110))
    d = smin(d, capsule(p, V(-0.125, 1.235, -0.008), V(0.125, 1.235, -0.008), 0.056), 0.05)
    q = p * V(1, 1, 1.38)
    d = smin(d, capsule(q, V(0, 0.68, 0.004), V(0, 1.12, 0), 0.171, 0.162) * 0.8, 0.06)
    d = smax(d, (0.795 + 0.018 * np.cos(p[..., 0] * 16)) - p[..., 1], 0.012)
    return d


CUFF = 0.66  # sleeves are rolled to here, as a fraction of the forearm


def sleeve_sdf(p, s):
    a, b, c = arm_points(s)
    cuff = b + (c - b) * CUFF
    d = capsule(p, a, b, 0.064, 0.052)
    d = smin(d, capsule(p, b, cuff, 0.052, 0.046), 0.02)
    axis = (c - b) / np.linalg.norm(c - b)
    along = (p - b) @ axis
    ripple = np.sin((along + p[..., 2] * 0.8) * 95) * 0.0022 * step(0.10, 0.02, np.abs(along))
    d = d + ripple
    cut = along - FORE * CUFF
    d = smax(d, cut, 0.006)
    rolled = np.abs(capsule(p, cuff - axis * 0.028, cuff + axis * 0.006, 0.0475, 0.0465)) - 0.0055
    rolled = smax(rolled, np.maximum(cut - 0.006, -(cut + 0.032)), 0.006)
    return np.minimum(d, rolled)


def collar_cut(p):
    """The open V at the neck."""
    q = p - V(0, 1.315, 0.02)
    v = np.abs(q[..., 0]) * 1.0 - (q[..., 1] + 0.150) * 0.46
    return np.maximum(v, -(p[..., 2] - 0.03))


def shirt_sdf(p):
    d = torso_sdf(p)
    for s in (1, -1):
        d = smin(d, sleeve_sdf(p, s), 0.035)
    d = d + folds(p)
    # hollow, so the neck and hem read as cloth
    neck = capsule(p, V(0, 1.20, -0.018), V(0, 1.5, -0.02), 0.080)
    d = smax(d, -neck, 0.008)
    d = smax(d, -(collar_cut(p) * 0.9), 0.006)
    # placket
    front = np.abs(p[..., 0] - 0.0) - 0.013
    d = np.where(p[..., 2] > 0, d - 0.0022 * step(0.002, -0.002, front) * step(0.80, 0.83, p[..., 1]), d)
    # collar
    for s in (1, -1):
        q = p * V(s, 1, 1)
        leaf = box(q, V(0.074, 1.262, 0.079), (0.030, 0.046, 0.0055), 0.005, rot(-24, 34, 24))
        stand = np.abs(capsule(q, V(0, 1.20, -0.018), V(0, 1.5, -0.020), 0.0855)) - 0.0055
        tilt = q[..., 1] - 1.318 + (q[..., 2] + 0.02) * 0.40
        stand = smax(stand, np.maximum(tilt, -tilt - 0.100), 0.006)
        stand = smax(stand, -(collar_cut(q) * 0.9), 0.006)
        d = np.minimum(d, np.minimum(smax(leaf, -(q[..., 0] - 0.012), 0.004), stand))
    return d


def trousers_sdf(p):
    d = ellipsoid(p, V(0, 0.835, -0.004), (0.130, 0.085, 0.092))
    for s in (1, -1):
        hip, knee, ank = JOINTS["upperLegL"][1] * V(s, 1, 1), JOINTS["lowerLegL"][1] * V(s, 1, 1), JOINTS["footL"][1] * V(s, 1, 1)
        leg = smin(capsule(p, hip, knee, 0.083, 0.066), capsule(p, knee, ank + V(0, 0.022, 0), 0.066, 0.058), 0.02)
        y = p[..., 1]
        leg = leg + np.sin(y * 70 + p[..., 0] * 30 * s) * 0.0022 * (step(0.05, 0.0, np.abs(y - KNEE_Y)) + step(0.20, 0.12, y))
        leg = smax(leg, 0.092 - y, 0.005)
        hem = np.abs(capsule(p, ank + V(0, 0.0, 0), ank + V(0, 0.08, 0), 0.0595)) - 0.0055
        hem = smax(hem, np.maximum(y - 0.126, 0.090 - y), 0.005)
        leg = np.minimum(leg, hem)
        d = smin(d, leg, 0.028 if s == 1 else 0.018)
    return d


def shoe_sdf(p, s, sole):
    c = V(s * 0.098, 0, 0.0)
    q = p - c
    toe = q[..., 2]
    width = 0.047 - 0.006 * step(0.03, -0.07, toe)
    foot = np.sqrt((q[..., 0] / width) ** 2 + ((toe - 0.030) / 0.126) ** 2)
    outline = (foot - 1) * 0.047
    if sole:
        return smax(outline - 0.002, np.abs(q[..., 1] - 0.0165) - 0.0155, 0.008)
    top = 0.060 + 0.052 * step(0.055, -0.035, toe)
    d = smax(outline + 0.004, q[..., 1] - top, 0.040)
    return smax(d, 0.022 - q[..., 1], 0.004)


def arm_skin_sdf(p, s):
    a, b, c = arm_points(s)
    axis = (c - b) / np.linalg.norm(c - b)
    d = capsule(p, b, c, 0.040, 0.0265)
    side = V(0, 0, 1)
    out = np.cross(axis, side)
    if out[0] * s < 0:
        out = -out
    # frame: axis = along the hand, side = across the knuckles, out = back of the hand
    M = np.stack([axis, side, out], 1).astype(np.float32)
    q = (p - c) @ M
    d = smin(d, box(q, V(0.040, 0, -0.002), (0.037, 0.034, 0.0145), 0.0135), 0.018)
    for i, (z, ln) in enumerate(((0.0255, 0.92), (0.0088, 1.0), (-0.0085, 0.95), (-0.0250, 0.78))):
        k0 = V(0.070, z, 0.000)
        k1 = k0 + V(0.026 * ln, 0.002 * (1.5 - i), -0.013)
        k2 = k1 + V(0.009 * ln, 0, -0.025 * ln)
        k3 = k2 + V(-0.012, 0, -0.016 * ln)
        f = chain(q, [k0, k1, k2, k3], [0.0094, 0.0090, 0.0084, 0.0072])
        d = smin(d, f, 0.005)
    t0, t1, t2 = V(0.018, 0.026, -0.006), V(0.045, 0.045, -0.022), V(0.066, 0.040, -0.034)
    d = smin(d, chain(q, [t0, t1, t2], [0.0125, 0.0105, 0.0088]), 0.010)
    return d


# ---------------------------------------------------------------- meshing


def mesh(fn, lo, hi, h, soft=0.0015):
    lo, hi = V(*lo), V(*hi)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * h for i in range(3)], indexing="ij"), -1).astype(np.float32)
    d = np.empty(g.shape[:3], np.float32)
    for i in range(0, n[0], 16):
        d[i:i + 16] = fn(g[i:i + 16])
    v, f, _, _ = marching_cubes(d, 0.0, spacing=(h, h, h))
    v = v.astype(np.float32) + lo
    # pull the vertices on to the true surface, which removes voxel stepping
    for _ in range(2):
        v -= grad(fn, v) * np.clip(fn(v), -h, h)[:, None]
    f = f[:, ::-1].astype(np.uint32)
    nrm = grad(fn, v, soft)
    fn_dir = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (fn_dir * nrm[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    return v, f, nrm


def grad(fn, v, e=0.0015):
    g = np.stack([fn(v + V(*(e * np.eye(3)[i]))) - fn(v - V(*(e * np.eye(3)[i]))) for i in range(3)], -1)
    return (g / np.maximum(length(g), 1e-8)[:, None]).astype(np.float32)


def everything(p):
    d = np.minimum(shirt_sdf(p), trousers_sdf(p))
    d = np.minimum(d, np.minimum(head_sdf(p), hair_sdf(p)))
    for s in (1, -1):
        d = np.minimum(d, np.minimum(shoe_sdf(p, s, True), arm_skin_sdf(p, s)))
    return d


def occlusion(v, n):
    occ = np.zeros(len(v), np.float32)
    for dist, w in ((0.008, 1.0), (0.02, 0.8), (0.045, 0.55), (0.09, 0.35)):
        occ += w * np.clip(1 - everything(v + n * dist) / dist, 0, 1)
    return np.clip(1 - occ * 0.42, 0.22, 1)


# ---------------------------------------------------------------- weights


def weights(v, pairs):
    """pairs: list of (joint, array). Normalised, four strongest kept."""
    W = np.zeros((len(v), len(NAMES)), np.float32)
    for name, w in pairs:
        W[:, IDX[name]] += w
    top = np.argsort(-W, 1)[:, :4]
    val = np.take_along_axis(W, top, 1)
    val /= np.maximum(val.sum(1, keepdims=True), 1e-6)
    top[val == 0] = 0
    return top.astype(np.uint16), val.astype(np.float32)


def torso_weights(v, scale=1.0):
    y = v[:, 1]
    a, b = step(0.86, 1.00, y), step(1.02, 1.16, y)
    return [("hips", (1 - a) * scale), ("spine", a * (1 - b) * scale), ("chest", a * b * scale)]


def cloth_weights(v):
    arm = np.zeros(len(v), np.float32)
    pairs = []
    for side, s in (("L", 1), ("R", -1)):
        a, b, c = arm_points(s)
        ax = (b - a) / np.linalg.norm(b - a)
        t = (v - a) @ ax
        near = step(0.03, -0.03, capsule(v, a, c, 0.064, 0.05) - torso_sdf(v) - 0.01)
        w = np.maximum(step(-0.030, 0.075, t) * near, step(0.10, 0.14, t) * step(0.012, -0.004, capsule(v, a, c, 0.060, 0.05) - torso_sdf(v)))
        e = step(UPPER - 0.045, UPPER + 0.045, t)
        pairs += [(f"upperArm{side}", w * (1 - e)), (f"foreArm{side}", w * e)]
        arm += w
    return pairs + torso_weights(v, 1 - np.clip(arm, 0, 1))


def leg_weights(v):
    y, x = v[:, 1], v[:, 0]
    hip = step(0.74, 0.86, y)
    knee = step(KNEE_Y + 0.05, KNEE_Y - 0.05, y)
    left = step(-0.012, 0.012, x)
    out = [("hips", hip)]
    for side, w in (("L", left), ("R", 1 - left)):
        out += [(f"upperLeg{side}", (1 - hip) * w * (1 - knee)), (f"lowerLeg{side}", (1 - hip) * w * knee)]
    return out


def head_weights(v):
    y = v[:, 1]
    a, b = step(1.23, 1.31, y), step(1.335, 1.41, y)
    return [("chest", 1 - a), ("neck", a * (1 - b)), ("head", a * b)]


def one(name):
    return lambda v: [(name, np.ones(len(v), np.float32))]


# ---------------------------------------------------------------- face paint


def srgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


SKIN, SKIN_WARM, LIP, BEARD = srgb("#c69070"), srgb("#b36d4c"), srgb("#bb6a60"), srgb("#1f1512")
FACE_Y = (1.16, 1.70)
TEX = 1024


def face_uv(v):
    u = np.arctan2(v[:, 0], v[:, 2] + 0.016) / (2 * np.pi) + 0.5
    w = 1 - (v[:, 1] - FACE_Y[0]) / (FACE_Y[1] - FACE_Y[0])
    return np.stack([u, w], -1).astype(np.float32)


def face_texture():
    u, w = np.meshgrid((np.arange(TEX) + 0.5) / TEX, (np.arange(TEX) + 0.5) / TEX)
    th = (u - 0.5) * 2 * np.pi
    y = FACE_Y[0] + (1 - w) * (FACE_Y[1] - FACE_Y[0])
    # cast a ray from the head's axis to find where each texel sits on the face
    d = np.stack([np.sin(th), np.zeros_like(th), np.cos(th)], -1).astype(np.float32)
    o = np.stack([np.zeros_like(th), y, np.full_like(th, -0.016)], -1).astype(np.float32)
    t = np.full(th.shape, 0.24, np.float32)
    for _ in range(40):
        t -= np.clip(face_shell(o + d * t[..., None]), -0.05, 0.05)
    p = o + d * t[..., None]
    x, z = p[..., 0], p[..., 2]
    ax = np.abs(x)
    img = np.broadcast_to(SKIN, th.shape + (3,)).copy()

    def mix(mask, col):
        nonlocal img
        img += (col - img) * mask[..., None]

    g = lambda cx, cy, rx, ry: np.exp(-(((ax - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * (z > 0.02)
    mix(0.34 * g(0.066, 1.488, 0.036, 0.028), SKIN_WARM)
    mix(0.40 * g(0.0, 1.502, 0.030, 0.020), SKIN_WARM)
    mix(0.36 * g(0.0515, EY - 0.002, 0.042, 0.026), srgb("#8f573a"))
    mix(0.22 * g(0.0, 1.625, 0.060, 0.030), srgb("#cf9668"))
    mix(0.35 * step(0.114, 0.132, ax) * (np.abs(z) < 0.05), SKIN_WARM)

    grain = np.asarray(Image.fromarray((rng.random((TEX, TEX)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), float) / 255
    grain = np.clip((grain - 0.5) * 5 + 0.5, 0, 1)
    ly = y - x * x * SMILE
    # beard: a close strip from the sideburns round the jaw to the chin, cheeks clear
    front = step(0.02, 0.06, z)
    jaw_top = 1.4130 + 4.6 * np.clip(ax - 0.030, 0, 0.1) ** 2 + 0.110 * step(0.066, 0.034, z) * step(0.096, 0.108, ax)
    jaw = step(jaw_top + 0.016, jaw_top - 0.016, y) * step(1.345, 1.372, y) * step(-0.012, 0.014, z)
    soul = np.exp(-((ax / 0.013) ** 4)) * step(1.436, 1.428, ly) * step(1.400, 1.412, y) * front
    tash_y = LIP_Y + 0.0215 - 0.16 * ax
    tash = np.exp(-(((ly - tash_y) / 0.0056) ** 2)) * step(0.060, 0.046, ax) * (0.62 + 0.38 * step(0.004, 0.022, ax)) * front
    corner = np.exp(-(((ax - 0.0585) / 0.0060) ** 2)) * step(LIP_Y + 0.016, LIP_Y + 0.004, y) * step(1.410, 1.430, y) * front
    beard = np.clip(jaw * 1.0 + soul * 0.40 + tash * 0.86 + corner * 0.10, 0, 1)
    mix(np.clip(beard * (0.56 + 0.42 * grain), 0, 0.88), BEARD)
    # lips
    upper = step(0.0098, 0.0076, np.abs(ly - (LIP_Y + 0.0070) + 0.0022 * np.exp(-((x / 0.006) ** 2)))) * step(0.052, 0.045, ax + np.clip(ly - LIP_Y - 0.004, 0, 1) * 1.5)
    lower = step(0.0124, 0.0096, np.abs(ly - (LIP_Y - 0.0100))) * step(0.047, 0.038, ax + np.clip(LIP_Y - 0.006 - ly, 0, 1) * 1.1)
    mix(0.74 * np.maximum(upper, lower) * front, LIP)
    mix(0.30 * np.exp(-((ax / 0.022) ** 2) - ((ly - LIP_Y + 0.011) / 0.005) ** 2) * front, srgb("#cf8474"))
    mix(0.88 * np.exp(-(((ly - LIP_Y) / 0.0017) ** 2)) * step(0.051, 0.043, ax) * front, srgb("#5a2c22"))
    mix(0.55 * np.exp(-(((ax - 0.0112) / 0.0048) ** 2) - ((y - 1.4905) / 0.0040) ** 2) * front, srgb("#4e241b"))
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    out = io.BytesIO()
    im.save(out, "WEBP", quality=88)
    im.save("build/face.png")
    return out.getvalue()


def eye_texture():
    n = 256
    u, v = np.meshgrid((np.arange(n) + 0.5) / n - 0.5, (np.arange(n) + 0.5) / n - 0.5)
    r = np.hypot(u, v)
    img = np.broadcast_to(srgb("#f3efe9"), (n, n, 3)).copy()

    def mix(m, c):
        nonlocal img
        img += (c - img) * m[..., None]

    mix(step(0.312, 0.296, r), srgb("#22130c"))
    mix(step(0.284, 0.255, r) * (0.55 + 0.45 * step(-0.2, 0.2, v)), srgb("#5a3220"))
    mix(step(0.150, 0.136, r), srgb("#080506"))
    mix(step(0.056, 0.044, np.hypot(u + 0.085, v + 0.095)), srgb("#ffffff"))
    mix(0.5 * step(0.030, 0.020, np.hypot(u - 0.09, v - 0.10)), srgb("#ffffff"))
    out = io.BytesIO()
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(out, "WEBP", quality=90)
    return out.getvalue()


# ---------------------------------------------------------------- parametric pieces


def tube(pts, r, closed, sides=10, flat=1.0):
    pts = np.asarray(pts, float)
    n = len(pts)
    r = np.broadcast_to(r, n)
    tan = np.roll(pts, -1, 0) - np.roll(pts, 1, 0)
    if not closed:
        tan[0], tan[-1] = pts[1] - pts[0], pts[-1] - pts[-2]
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    ref = np.array([0, 0, 1.0])
    v, nn, f = [], [], []
    for i in range(n):
        a = np.cross(tan[i], ref)
        if np.linalg.norm(a) < 0.2:
            a = np.cross(tan[i], [0, 1.0, 0])
        a /= np.linalg.norm(a)
        b = np.cross(tan[i], a)
        for k in range(sides):
            t = 2 * np.pi * k / sides
            d = np.cos(t) * a + np.sin(t) * b * flat
            v.append(pts[i] + d * r[i])
            nn.append(d / np.linalg.norm(d))
    for i in range(n if closed else n - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            c, d = ((i + 1) % n) * sides + k, ((i + 1) % n) * sides + (k + 1) % sides
            f += [[a, c, b], [b, c, d]]
    v, nn, f = np.array(v, np.float32), np.array(nn, np.float32), np.array(f, np.uint32)
    g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (g * nn[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    return v, f, nn


def lens_outline(s, n=44):
    """Rounded rectangle, a little wider at the top, wrapped around the face."""
    out = []
    for t in np.linspace(0, 2 * np.pi, n, endpoint=False):
        c, si = np.cos(t), np.sin(t)
        e = 2 / 3.6
        x = np.sign(c) * abs(c) ** e * 0.0365
        y = np.sign(si) * abs(si) ** e * 0.0245
        x *= 1 + 0.10 * (y / 0.0245) * (1 if x > 0 else 0.4)
        X = 0.0525 + x
        out.append([s * X, EY + y, 0.1575 - 3.2 * max(X - 0.02, 0) ** 2 + y * 0.10])
    return np.array(out)


def glasses():
    parts = []
    for s in (1, -1):
        o = lens_outline(s)
        top = step(-0.004, 0.010, o[:, 1] - EY)
        parts.append(tube(o, 0.0019 + 0.0018 * top, True, 10))
        hinge = o[np.argmax(o[:, 0] * s + 0.4 * o[:, 1])]
        parts.append(tube(curve([hinge, V(s * 0.1265, EY + 0.020, 0.095), V(s * 0.1400, EY + 0.019, 0.03), V(s * 0.1420, EY + 0.012, -0.02), V(s * 0.1360, EY - 0.016, -0.046)], 16), 0.0024, False, 8))
    parts.append(tube(curve([V(-0.0195, EY + 0.0085, 0.1575), V(0, EY + 0.013, 0.1635), V(0.0195, EY + 0.0085, 0.1575)], 9), 0.0023, False, 8))
    return parts


def lens_mesh(s):
    o = lens_outline(s)
    c = o.mean(0) + np.array([0, 0, 0.002])
    v = np.vstack([c, o]).astype(np.float32)
    n = len(o)
    f = np.array([[0, 1 + i, 1 + (i + 1) % n] for i in range(n)], np.uint32)
    if s < 0:
        f = f[:, ::-1]
    nrm = np.tile(V(0, 0, 1), (n + 1, 1))
    nrm[1:, 0] += ((o[:, 0] - c[0]) * 9).astype(np.float32)
    nrm /= length(nrm)[:, None]
    return v, f, nrm


# ---- sunglasses: a heavy black frame, flat across the top and round below

SHADE = V(0.0605, EY + 0.0045, 0)
SHADE_A, SHADE_B = 0.0480, 0.0385


def shade_z(x):
    return 0.1610 - 2.5 * np.maximum(np.abs(x) - 0.012, 0) ** 2


def shade_shape(x, y, grow=0.0):
    """Less than one inside a lens. Wider at the top, with the outer corner lifted."""
    u = np.abs(x) - SHADE[0]
    v = y - SHADE[1]
    v = v - 0.10 * np.clip(u, 0, 1) * step(-0.03, 0.03, v)
    a = (SHADE_A + grow) * (1 + 0.11 * np.clip(v / SHADE_B, -1.2, 1.2))
    b = SHADE_B + grow
    e = np.where(v > 0, 3.6, 2.35)
    return (np.abs(u / a) ** e + np.abs(v / b) ** e) ** (1 / e)


def shades_sdf(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    v = y - SHADE[1]
    outer = (shade_shape(x, y) - 1) * 0.036
    rim = 0.0062 + 0.0048 * step(0.0, 0.03, v)
    inner = (shade_shape(x, y, 0) - 1) * 0.036 + rim
    flat = smax(outer, -inner, 0.003)
    # bridge
    bx = smax(np.abs(x) - 0.026, np.abs(v - 0.0150 + 4.0 * x * x) - 0.0072, 0.004)
    flat = smin(flat, bx, 0.008)
    thick = np.abs(z - shade_z(x)) - 0.0036
    return smax(flat, thick, 0.0030)


def shade_arms():
    parts = []
    for s in (1, -1):
        y = SHADE[1] + 0.0215
        pts = curve([V(s * 0.1060, y, shade_z(0.106) - 0.002), V(s * 0.1300, y, 0.104), V(s * 0.1425, y - 0.001, 0.03), V(s * 0.1440, y - 0.008, -0.02), V(s * 0.1370, y - 0.036, -0.048)], 20)
        r = np.interp(np.arange(20), [0, 3, 14, 19], [0.0056, 0.0050, 0.0040, 0.0036])
        parts.append(tube(pts, r, False, 10, 0.55))
    return parts


def rivets():
    parts = []
    for s in (1, -1):
        for dx in (0.0, 0.0052):
            x = 0.0965 + dx
            v, f, n, _ = uv_sphere(0.0021, 8)
            parts.append((v * V(1.0, 0.75, 0.6) + V(s * x, SHADE[1] + 0.0275, shade_z(x) + 0.0038), f, n))
    return parts


def shade_lens(s, rings=8, n=72):
    """Domed, with normals that curve harder than the glass, so it mirrors a wide view."""
    v, nn, f = [], [], []
    for i in range(rings + 1):
        for k in range(n):
            t = 2 * np.pi * k / n
            r = 1e-4 + i / rings
            # walk out from the middle to the edge of the shape in this direction
            lo, hi = 0.0, 0.08
            for _ in range(22):
                m = (lo + hi) / 2
                inside = shade_shape(np.array(SHADE[0] + np.cos(t) * m), np.array(SHADE[1] + np.sin(t) * m)) < 0.90
                lo, hi = (m, hi) if inside else (lo, m)
            du, dv = np.cos(t) * lo * r, np.sin(t) * lo * r
            x = SHADE[0] + du
            v.append([s * x, SHADE[1] + dv, shade_z(x) + 0.0015 + 0.0028 * (1 - r * r)])
            nn.append([s * (du * 9.0 + 0.10), dv * 9.0, 1.0])
    for i in range(rings):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            f += [[a, a + n, b], [b, a + n, b + n]]
    v, nn, f = np.array(v, np.float32), np.array(nn, np.float32), np.array(f, np.uint32)
    if s < 0:
        f = f[:, ::-1]
    return v, f, nn / length(nn)[:, None]


def uv_sphere(r, n=28):
    v, uv, f = [], [], []
    for i in range(n + 1):
        ph = np.pi * i / n  # from +Z pole
        for k in range(n + 1):
            t = 2 * np.pi * k / n
            d = np.array([np.sin(ph) * np.cos(t), np.sin(ph) * np.sin(t), np.cos(ph)])
            v.append(d)
            # planar projection on to the front of the eye
            uv.append([0.5 + d[0] * 0.5, 0.5 - d[1] * 0.5] if d[2] > 0 else [0.02, 0.02])
    for i in range(n):
        for k in range(n):
            a, b = i * (n + 1) + k, i * (n + 1) + k + 1
            c, d = a + n + 1, b + n + 1
            f += [[a, c, b], [b, c, d]]
    v = np.array(v, np.float32)
    return v * r, np.array(f, np.uint32), v.copy(), np.array(uv, np.float32)


def lid(r, n=20):
    """Upper eyelid: a quarter shell that turns on the X axis to blink."""
    v, f = [], []
    for i in range(n + 1):
        for k in range(n + 1):
            a = np.pi * (k / n)  # ear to nose
            b = np.radians(-4 + 110 * i / n)  # front edge to behind
            d = np.array([np.cos(a), np.sin(a) * np.sin(b), np.sin(a) * np.cos(b)])
            v.append(d)
    for i in range(n):
        for k in range(n):
            a, b = i * (n + 1) + k, i * (n + 1) + k + 1
            f += [[a, b, a + n + 1], [b, b + n + 1, a + n + 1]]
    v, f = np.array(v, np.float32), np.array(f, np.uint32)
    g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (g * v[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    return v * r, f, v.copy()


def fix_seam(v, f, n, uv, extra):
    """Duplicate vertices where the texture wraps at the back of the head."""
    u = uv[f][:, :, 0]
    wrap = (u.max(1) - u.min(1)) > 0.5
    add = np.unique(f[wrap][u[wrap] < 0.5])
    base = len(v)
    remap = np.arange(len(v))
    remap[add] = base + np.arange(len(add))
    v2, n2 = np.vstack([v, v[add]]), np.vstack([n, n[add]])
    uv2 = np.vstack([uv, uv[add] + [1, 0]]).astype(np.float32)
    extra2 = [np.concatenate([e, e[add]]) for e in extra]
    f = f.copy()
    ff = f[wrap]
    low = u[wrap] < 0.5
    ff[low] = remap[ff[low]]
    f[wrap] = ff
    return v2, f, n2, uv2, extra2


# ---------------------------------------------------------------- GLB


class Glb:
    def __init__(self):
        self.bin = bytearray()
        self.g = {"asset": {"version": "2.0", "generator": "sculpt.py"}, "scene": 0, "scenes": [{"nodes": []}],
                  "nodes": [], "meshes": [], "materials": [], "accessors": [], "bufferViews": [], "textures": [],
                  "images": [], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 33071}], "skins": []}

    def view(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        bv = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data)}
        if target:
            bv["target"] = target
        self.bin += data
        self.g["bufferViews"].append(bv)
        return len(self.g["bufferViews"]) - 1

    def acc(self, a, kind, target=34962, bounds=False):
        ct = {np.dtype("float32"): 5126, np.dtype("uint32"): 5125, np.dtype("uint16"): 5123}[a.dtype]
        o = {"bufferView": self.view(a.tobytes(), target), "componentType": ct, "count": len(a), "type": kind}
        if bounds:
            o["min"], o["max"] = a.min(0).tolist(), a.max(0).tolist()
        self.g["accessors"].append(o)
        return len(self.g["accessors"]) - 1

    def texture(self, data):
        self.g["images"].append({"bufferView": self.view(data), "mimeType": "image/webp"})
        self.g["textures"].append({"sampler": 0, "extensions": {"EXT_texture_webp": {"source": len(self.g["images"]) - 1}}})
        self.g["extensionsUsed"] = ["EXT_texture_webp"]
        self.g["extensionsRequired"] = ["EXT_texture_webp"]
        return len(self.g["textures"]) - 1

    def material(self, name, color="#ffffff", rough=0.8, metal=0.0, tex=None, alpha=None, double=False):
        c = linear(srgb(color)).tolist()
        m = {"name": name, "pbrMetallicRoughness": {"baseColorFactor": c + [1 if alpha is None else alpha], "roughnessFactor": rough, "metallicFactor": metal}}
        if tex is not None:
            m["pbrMetallicRoughness"]["baseColorTexture"] = {"index": tex}
        if alpha is not None:
            m["alphaMode"] = "BLEND"
        if double:
            m["doubleSided"] = True
        self.g["materials"].append(m)
        return len(self.g["materials"]) - 1

    def mesh(self, name, v, f, n, mat, uv=None, col=None, skin=None):
        at = {"POSITION": self.acc(v.astype(np.float32), "VEC3", bounds=True), "NORMAL": self.acc(n.astype(np.float32), "VEC3")}
        if uv is not None:
            at["TEXCOORD_0"] = self.acc(uv.astype(np.float32), "VEC2")
        if col is not None:
            at["COLOR_0"] = self.acc(col.astype(np.float32), "VEC3")
        if skin is not None:
            at["JOINTS_0"], at["WEIGHTS_0"] = self.acc(skin[0], "VEC4"), self.acc(skin[1], "VEC4")
        self.g["meshes"].append({"name": name, "primitives": [{"attributes": at, "indices": self.acc(f.reshape(-1).astype(np.uint32), "SCALAR", 34963), "material": mat}]})
        return len(self.g["meshes"]) - 1

    def node(self, **k):
        self.g["nodes"].append(k)
        return len(self.g["nodes"]) - 1

    def save(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.g["buffers"] = [{"byteLength": len(self.bin)}]
        for k in ("textures", "images", "skins"):
            if not self.g[k]:
                del self.g[k]
        j = json.dumps(self.g).encode()
        j += b" " * (-len(j) % 4)
        with open(path, "wb") as fh:
            fh.write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(self.bin)))
            fh.write(struct.pack("<II", len(j), 0x4E4F534A) + j)
            fh.write(struct.pack("<II", len(self.bin), 0x004E4942) + bytes(self.bin))


def join(parts):
    v, f, n, c, jn, wt, off = [], [], [], [], [], [], 0
    for a in parts:
        v.append(a[0]), f.append(a[1] + off), n.append(a[2]), c.append(a[3]), jn.append(a[4][0]), wt.append(a[4][1])
        off += len(a[0])
    return np.vstack(v), np.vstack(f), np.vstack(n), np.vstack(c), (np.vstack(jn), np.vstack(wt))


def main(out):
    glb = Glb()

    def piece(fn, lo, hi, h, color, w, soft=0.0015):
        v, f, n = mesh(fn, lo, hi, h, soft)
        col = linear(srgb(color))[None] * occlusion(v, n)[:, None]
        return v, f, n, col, weights(v, w(v))

    ink, stone, white, pink = "#2b2e3b", "#c3b59d", "#f1ede4", "#d81b60"
    print("clothes")
    cloth = [piece(shirt_sdf, (-0.56, 0.74, -0.17), (0.56, 1.40, 0.17), 0.006, ink, cloth_weights),
             piece(trousers_sdf, (-0.18, 0.07, -0.13), (0.18, 0.94, 0.13), 0.0065, stone, leg_weights)]
    for side, s in (("L", 1), ("R", -1)):
        lo, hi = (s * 0.098 - 0.07, -0.01, -0.12), (s * 0.098 + 0.07, 0.14, 0.18)
        cloth.append(piece(lambda p: shoe_sdf(p, s, False), lo, hi, 0.005, white, one(f"foot{side}")))
        cloth.append(piece(lambda p: shoe_sdf(p, s, True), lo, hi, 0.005, pink, one(f"foot{side}")))
    for y in (0.87, 0.945, 1.02, 1.095):
        p = np.array([[0, y, 0.2]], np.float32)
        for _ in range(40):
            p[0, 2] -= shirt_sdf(p)[0] * 0.7
        c = V(0, y, p[0, 2])
        cloth.append(piece(lambda q: smax(length((q - c)[..., :2]) - 0.0062, np.abs(q[..., 2] - c[2]) - 0.0028, 0.003), c - 0.012, c + 0.012, 0.0022, "#0c0d12", torso_weights))
    print("skin")
    arms = []
    for side, s in (("L", 1), ("R", -1)):
        _, b, c = arm_points(s)
        axis = (c - b) / np.linalg.norm(c - b)

        def wrist(v):
            t = step(FORE - 0.02, FORE + 0.015, (v - b) @ axis)
            return [(f"foreArm{side}", 1 - t), (f"hand{side}", t)]

        arms.append(piece(lambda p: arm_skin_sdf(p, s), np.minimum(b, c) - 0.12, np.maximum(b, c) + 0.12, 0.0042, "#ffffff", wrist))
    hv, hf, hn = mesh(head_sdf, (-0.18, 1.12, -0.18), (0.18, 1.73, 0.19), 0.0040)
    ao = occlusion(hv, hn)
    hj, hw = weights(hv, head_weights(hv))
    uv = face_uv(hv)
    hv, hf, hn, uv, (ao, hj, hw) = fix_seam(hv, hf, hn, uv, [ao, hj, hw])
    skin = join(arms)
    arm_uv = np.tile(np.array([[0.02, 0.06]], np.float32), (len(skin[0]), 1))  # plain skin at the back of the neck
    sv = np.vstack([hv, skin[0]])
    sf = np.vstack([hf, skin[1] + len(hv)])
    sn = np.vstack([hn, skin[2]])
    sc = np.vstack([np.repeat(ao[:, None], 3, 1), skin[3]])
    # shadowed skin goes warm rather than grey
    sc = np.stack([sc[:, 0] ** 0.60, sc[:, 1] ** 0.78, sc[:, 2] ** 0.85], -1)
    su = np.vstack([uv, arm_uv])
    ss = (np.vstack([hj, skin[4][0]]), np.vstack([hw, skin[4][1]]))

    print("hair")
    hair = [piece(hair_sdf, (-0.19, 1.39, -0.21), (0.19, 1.81, 0.19), 0.0040, "#0b090a", one("head"), 0.0040),
            piece(brow_sdf, (-0.112, 1.550, 0.07), (0.112, 1.605, 0.15), 0.0028, "#100c0c", one("head"))]

    m_cloth = glb.material("cloth", rough=0.88)
    m_skin = glb.material("skin", rough=0.62, tex=glb.texture(face_texture()))
    m_hair = glb.material("hair", rough=0.6)
    m_eye = glb.material("eye", rough=0.12, tex=glb.texture(eye_texture()))
    m_lid = glb.material("lid", "#a8704f", rough=0.62, double=True)
    m_frame = glb.material("frame", "#131318", rough=0.28, metal=0.35)
    m_lens = glb.material("lens", "#eaf2ff", rough=0.04, alpha=0.10)
    m_shade = glb.material("shade", "#0b0b0e", rough=0.22, metal=0.1)
    m_rivet = glb.material("rivet", "#d9d9d6", rough=0.25, metal=0.9)
    m_mirror = glb.material("mirror", "#0a0c12", rough=0.05)

    # skeleton
    joint_nodes = {}
    for name, (parent, pos) in JOINTS.items():
        local = pos - JOINTS[parent][1] if parent else pos
        joint_nodes[name] = glb.node(name=name, translation=[float(x) for x in local], children=[])
        if parent:
            glb.g["nodes"][joint_nodes[parent]]["children"].append(joint_nodes[name])
    ibm = np.zeros((len(NAMES), 16), np.float32)
    for i, n in enumerate(NAMES):
        ibm[i] = np.eye(4).reshape(-1)
        ibm[i, 12:15] = -JOINTS[n][1]
    glb.g["skins"].append({"joints": [joint_nodes[n] for n in NAMES], "skeleton": joint_nodes["hips"], "inverseBindMatrices": glb.acc(ibm, "MAT4", None)})

    roots = [joint_nodes["hips"]]
    cv = join(cloth)
    roots.append(glb.node(name="clothes", mesh=glb.mesh("clothes", cv[0], cv[1], cv[2], m_cloth, col=cv[3], skin=cv[4]), skin=0))
    roots.append(glb.node(name="skin", mesh=glb.mesh("skin", sv, sf, sn, m_skin, uv=su, col=sc, skin=ss), skin=0))

    head = JOINTS["head"][1]
    kids = glb.g["nodes"][joint_nodes["head"]]["children"]
    h = join(hair)
    kids.append(glb.node(name="hair", mesh=glb.mesh("hair", h[0] - head, h[1], h[2], m_hair, col=h[3])))
    fr, off = [[], [], []], 0
    for v, f, n in glasses():
        fr[0].append(v - head), fr[1].append(f + off), fr[2].append(n)
        off += len(v)
    kids.append(glb.node(name="glasses", mesh=glb.mesh("glasses", *[np.vstack(a) for a in fr], m_frame)))
    def stack(parts):
        out, at = [[], [], []], 0
        for v, f, n in parts:
            out[0].append(v - head), out[1].append(f + at), out[2].append(n)
            at += len(v)
        return [np.vstack(a) for a in out]

    sh = mesh(shades_sdf, (-0.118, EY - 0.044, 0.115), (0.118, EY + 0.050, 0.170), 0.0013, 0.0006)
    kids.append(glb.node(name="shades", mesh=glb.mesh("shades", *stack([sh] + shade_arms()), m_shade)))
    kids.append(glb.node(name="rivets", mesh=glb.mesh("rivets", *stack(rivets()), m_rivet)))
    kids.append(glb.node(name="mirrors", mesh=glb.mesh("mirrors", *stack([shade_lens(1), shade_lens(-1)]), m_mirror)))
    ev, ef, en, eu = uv_sphere(EYE_R)
    eye = glb.mesh("eye", ev, ef, en, m_eye, uv=eu)
    lv, lf, ln = lid(EYE_R + 0.0016)
    lidm = glb.mesh("lid", lv, lf, ln, m_lid)
    for side, s in (("L", 1), ("R", -1)):
        pos = (EYE * V(s, 1, 1) - head).tolist()
        kids.append(glb.node(name=f"eye{side}", mesh=eye, translation=pos))
        kids.append(glb.node(name=f"lid{side}", mesh=lidm, translation=pos))
        v, f, n = lens_mesh(s)
        kids.append(glb.node(name=f"lens{side}", mesh=glb.mesh("lens", v - head, f, n, m_lens)))
    glb.g["nodes"].append({"name": "character", "children": roots})
    glb.g["scenes"][0]["nodes"] = [len(glb.g["nodes"]) - 1]
    for nd in glb.g["nodes"]:
        if not nd.get("children", True):
            del nd["children"]
    glb.save(out)
    print("triangles", sum(a["count"] for i, a in enumerate(glb.g["accessors"]) if a["type"] == "SCALAR") // 3)


if __name__ == "__main__":
    main(sys.argv[1])
