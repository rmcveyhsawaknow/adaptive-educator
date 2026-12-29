"""Makes the outline of the body and of the sportswear, plainer and slimmer than she was."""

from folder import FOLDER
import sys, pickle, time, numpy as np
from man import *
from scipy.ndimage import (
    map_coordinates,
    gaussian_filter,
    label,
    binary_fill_holes,
    distance_transform_edt as edt,
    binary_opening,
    find_objects,
)
from scipy.spatial import cKDTree, ConvexHull
from skimage.measure import marching_cubes
from skimage.draw import polygon

t0 = time.time()
XM = -8.0
HIP = 860.0


def ease(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


XL = -5.5


def spread(x, y):
    return np.sign(x - XL) * 0.04 * np.maximum(0, HIP - y)  # the legs do not touch below the shorts


O, J = pickle.load(open(FOLDER + "/posed.pkl", "rb"))
FT = J["foot"]  # side -> (rotation, ankle)
lay = pickle.load(open(FOLDER + "/bones.pkl", "rb"))
ST = 2.5
yy = np.arange(50, 1625, ST)
zz = np.arange(-165, 210, ST)
xx = np.arange(-330, 330, ST, dtype=np.float32)
yy = yy.astype(np.float32)
zz = zz.astype(np.float32)
SH = (len(yy), len(zz), len(xx))
Y, Z, X = np.meshgrid(yy, zz, xx, indexing="ij", sparse=True)
g = np.load(FOLDER + "/body.npy", mmap_mode="r")
raw = np.asarray(g[::2, :440:2, ::2]).astype(np.float32) - 1024


def scan(x, y, z, cval=0.0):  # 1 inside her body as she lay
    c = np.broadcast_arrays((1734 - y) / 2, (150 - z) / 0.9375 / 2 + 45, (x / 0.9375 + 255.5) / 2)
    return map_coordinates(M0, c, order=1, cval=cval, mode="constant")


m = raw > -300
m = binary_opening(m, iterations=2)
for k in range(len(m)):
    m[k] = binary_fill_holes(m[k])
l, n = label(m)
m = l == np.bincount(l.ravel())[1:].argmax() + 1
# without the arms: they lay at her sides and her hands on her belly
w = lambda i: 1734 - 2 * np.arange(m.shape[0])
h = (1734 - 2 * np.arange(m.shape[0]))[:, None, None]
xw = ((2 * np.arange(m.shape[2])) - 255.5) * 0.9375
zw = 150 - (2 * np.arange(m.shape[1]) - 90) * 0.9375
lim = np.interp(h, [880, 960, 1060, 1250, 1390, 1520], [232, 208, 182, 172, 172, 143])
torso = (h > 880) & (h < 1520)
m &= ~(torso & ((xw[None, None] < -lim) | (xw[None, None] > lim - 14)))
for n_, r in (("hand", 17), ("forearm", 36), ("humerus", 0)):
    if not r:
        continue
    v = lay[n_][0]
    idx = (
        np.c_[(1734 - v[:, 1]) / 2, (150 - v[:, 2]) / 0.9375 / 2 + 45, (v[:, 0] / 0.9375 + 255.5) / 2]
        .round()
        .astype(int)
    )
    b = np.ones(m.shape, bool)
    ok = ((idx >= 0) & (idx < np.array(m.shape))).all(1)
    b[tuple(idx[ok].T)] = False
    m &= edt(b, sampling=(2, 1.875, 1.875)) > r
q = binary_opening(m[300:460], iterations=5)
m[300:460] = q
M0 = m.astype(np.float32)
print("scan", round(time.time() - t0, 1))
# legs a little apart
y_ = np.broadcast_to(Y, SH)
x0 = X - spread(X, Y)
gap = (x0 - XL) * np.sign(X - XL) < 0
# she lay on her back, which made it flat: a hollow at the waist, and round below it
back = np.interp(Y, [560, 700, 880, 1000, 1100, 1200, 1320, 1450], [0, -4, -20, -4, 13, 8, -5, 0])
back = back.astype(np.float32)
# plainer and a little slimmer than she was
sx = np.interp(Y, [560, 760, 900, 1010, 1120, 1230, 1330], [1, 0.95, 0.92, 0.89, 0.87, 0.93, 1]).astype(
    np.float32
)
sz = np.interp(Y, [700, 900, 1000, 1130, 1300, 1420], [1, 0.93, 0.9, 0.87, 0.92, 1]).astype(np.float32)
B = (
    scan(
        np.where(Y > HIP, XM + (x0 - XM) / sx, XM + (x0 - XM) / (1 + (sx - 1) * ease((Y - 560) / 200))),
        y_,
        np.where(Z > 0, Z / sz, Z - back * ease(-Z / 70)),
    )
    > 0.5
)
B &= ~gap
legpts = []
foot = np.zeros(SH, bool)
bl = lay["lowerleg"][0][::9]
bf = lay["foot"][0][::9]
low = yy < 230
sub = (low, slice(None), slice(None))
G = np.stack(np.broadcast_arrays(X, Y[low], Z), -1)
Tl, Tf = cKDTree(bl), cKDTree(bf)
b = B[low]
q = np.stack([np.broadcast_to(x0[low], G.shape[:3])[b], G[..., 1][b], G[..., 2][b]], -1)
dl = Tl.query(q, workers=4)[0]
b[b] = (dl < Tf.query(q, workers=4)[0] + 16) & (dl < np.interp(q[:, 1], [150, 185, 230], [24, 30, 90]))
B[low] = b
for side in (1, -1):
    R, p0, p1 = FT[side]
    q = G.copy()
    q[..., 0] -= spread(np.array(p1[0]), p1[1])
    q = (q - p1) @ R + p0  # back to how the foot lay
    on = (q[..., 0] + 14) * side > 0
    f = on & ((G[..., 0] - XM) * side > 0)
    q = q[f]
    e = scan(q[..., 0], q[..., 1], q[..., 2]) > 0.5
    q = q[e]
    d2 = Tf.query(q, workers=4)[0]
    e[e] = (
        (d2 < Tl.query(q, workers=4)[0] + 16)
        & (d2 < 25)
        & (
            cKDTree(bf[(bf[:, 0] + 14) * side > 0]).query(q, workers=4)[0]
            < cKDTree(bf[(bf[:, 0] + 14) * side < 0]).query(q, workers=4)[0]
        )
    )
    f[f] = e
    foot[low] |= f
print("legs", round(time.time() - t0, 1))
sd = lambda m, s=ST: ((edt(~m) - edt(m) + np.where(m, 0.5, -0.5)) * s).astype(np.float32)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def cone(p, a, b, ra, rb):
    d = b - a
    t = np.clip(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d @ d), 0, 1)
    return np.sqrt(
        (p[0] - a[0] - t * d[0]) ** 2 + (p[1] - a[1] - t * d[1]) ** 2 + (p[2] - a[2] - t * d[2]) ** 2
    ) - (ra + (rb - ra) * t)


P = (X, Y, Z)
torsoonly = B.copy()
torsoonly &= ~((Y > 1488) & (Z > 35 - (Y - 1488) * 0.9))
torsoonly[yy > 1535] = False
S = gaussian_filter(np.clip(sd(torsoonly), -30, 30), 2.2)
S = smin(S, gaussian_filter(np.clip(sd(foot), -20, 20), 1.1), 20)


def arms(P):
    A = None
    for s, (a, e, w) in ((1, (J["Sh"], J["E"], J["W"])), (-1, (J["ShR"], J["ER"], J["WR"]))):
        mid = a + (e - a) * 0.45 + [0, 0, 6]
        f = e + (w - e) * 0.25
        q = smin(cone(P, a + [s * 3, -4, 0], mid, 42, 40.5), cone(P, mid, e + [0, 0, -2], 40.5, 34), 25)
        q = smin(q, cone(P, e + [0, 0, -2], f + [0, 0, 2], 33.5, 35), 20)
        q = smin(q, cone(P, f + [0, 0, 2], w, 35, 23.5), 16)
        A = q if A is None else np.minimum(A, q)
    return A


def bonefield(names, r, smooth=1.0):
    b = np.ones(SH, bool)
    lo = np.array(SH)
    hi = np.zeros(3, int)
    for n in names:
        for v, t in O[n]:
            v = v.copy()
            if n in ("femur", "kneecap", "lowerleg", "foot"):
                v[:, 0] += (
                    spread(v[:, 0], v[:, 1])
                    if n != "foot"
                    else spread(
                        np.array(FT[1 if v[:, 0].mean() > -14 else -1][2][0]),
                        FT[1 if v[:, 0].mean() > -14 else -1][2][1],
                    )
                )
            i = ((v[:, [1, 2, 0]] - [yy[0], zz[0], xx[0]]) / ST).round().astype(int)
            ok = ((i >= 0) & (i < np.array(SH))).all(1)
            i = i[ok]
            b[tuple(i.T)] = False
            lo = np.minimum(lo, i.min(0))
            hi = np.maximum(hi, i.max(0))
    out = np.full(SH, 40, np.float32)
    s = tuple(slice(max(0, a - 14), c + 15) for a, c in zip(lo, hi))
    out[s] = gaussian_filter(np.minimum(edt(b[s]) * ST, 60).astype(np.float32), smooth)
    return out - r


S0 = smin(S, bonefield(["ribs", "breastbone", "blades", "collarbones"], 7), 8)
S0 = smin(S0, bonefield(["pelvis"], 3, 2.5), 30)
S = smin(S0, arms(P), 36)
S = smin(S, bonefield(["humerus", "forearm", "femur", "kneecap", "lowerleg", "foot"], 5), 6)
S = smin(S, cone(P, np.array([XM, 1465, -34.0]), np.array([XM, 1600, -14.0]), 54, 46), 18)
S = np.maximum(S, J["sole"] - 9 - Y)
print("skin", round(time.time() - t0, 1))
# close sportswear: the outline of the body at each height, without its dips
cl = np.zeros(SH, bool)
xi = np.arange(SH[2])
for i, y in enumerate(yy):
    if not 600 < y < 1540:
        continue
    tb = (S0[i] < 0) & (y < 1500) | torsoonly[i]
    parts = [tb] if y > 765 else [tb & (xx[None] > XL), tb & (xx[None] <= XL)]
    for p in parts:
        a = np.argwhere(
            p & ~np.pad(p[1:-1, 1:-1] & p[2:, 1:-1] & p[:-2, 1:-1] & p[1:-1, 2:] & p[1:-1, :-2], 1)
        )
        if len(a) < 20:
            continue
        c = a[ConvexHull(a).vertices]
        r, s = polygon(c[:, 0], c[:, 1], p.shape)
        cl[i][r, s] = True
free = cl
cl = cl.copy()
for i in range(SH[2]):  # and from the chest down to the hips the top hangs free
    q = cl[:, :, i].copy()
    q[(yy < 930) | (yy > 1440)] = False
    a = np.argwhere(q)
    if len(a) > 50:
        c = a[ConvexHull(a).vertices]
        r, s = polygon(c[:, 0], c[:, 1], q.shape)
        g_ = s > -zz[0] / ST
        cl[r[g_], s[g_], i] = True
C = gaussian_filter(0.5 * np.clip(sd(cl), -40, 40) + 0.5 * np.clip(sd(free), -40, 40), (8, 6.5, 6.5))
C = np.minimum(C, gaussian_filter(S0, 2) + 8 * ease((Y - 680) / 80) * ease((1325 - Y) / 80))
C = np.minimum(C, S0 + 30 * ease((Y - 660) / 50) * ease((1325 - Y) / 50)) - 3.5
np.savez(
    FOLDER + "/fields.npz",
    S=S.astype(np.float32),
    C=C.astype(np.float32),
    A=arms(P).astype(np.float32),
    yy=yy,
    zz=zz,
    xx=xx,
)
print("clothes", round(time.time() - t0, 1))
