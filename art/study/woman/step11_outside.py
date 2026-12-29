"""Joins body, hands and head, adds hair, and leaves out the skin below the clothes."""

from folder import FOLDER
import sys, pickle, time, numpy as np
from man import *
from dress import *
from tools import *
from lines import inside
from scipy.ndimage import map_coordinates, gaussian_filter, label, distance_transform_edt as edt
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification as fs

t0 = time.time()
F = np.load(FOLDER + "/fields.npz")
O, J = pickle.load(open(FOLDER + "/posed.pkl", "rb"))
HD, ce = pickle.load(open(FOLDER + "/head.pkl", "rb"))
XC = -7.0
st = float(F["yy"][1] - F["yy"][0])
o = np.array([F["yy"][0], F["zz"][0], F["xx"][0]], float)
h = 1.25
gy, gz, gx = (
    np.arange(o[0], 1770, h),
    np.arange(o[1], o[1] + (len(F["zz"]) - 1) * st, h),
    np.arange(o[2], o[2] + (len(F["xx"]) - 1) * st, h),
)


def fine(A, ys):
    n = len(F["yy"])
    y = (ys - o[0]) / st
    i = np.clip(y.astype(int), 0, n - 2)
    u = np.clip(y - i, 0, 1)[:, None, None].astype(np.float32)
    B = A[i] * (1 - u) + A[i + 1] * u
    for ax, g in ((1, gz), (2, gx)):
        q = (g - o[ax]) / st
        i = np.clip(q.astype(int), 0, A.shape[ax] - 2)
        u = (q - i).astype(np.float32).reshape([-1 if k == ax else 1 for k in range(3)])
        B = np.take(B, i, ax) * (1 - u) + np.take(B, i + 1, ax) * u
    return B


S = fine(F["S"], gy)
S[gy > 1622] = 30
print("fine", S.shape, round(time.time() - t0, 1))


def box(lo, hi):
    return tuple(
        slice(max(0, int((a - g[0]) / h)), int((b - g[0]) / h) + 1) for a, b, g in zip(lo, hi, (gy, gz, gx))
    )


# hands: skin of our own around her bones
for side in (1, -1):
    v = np.vstack([q for q, _ in O["hand"] if q[:, 0].mean() * side > 0])
    b = box(v.min(0)[[1, 2, 0]] - 16, v.max(0)[[1, 2, 0]] + 16)
    m = np.ones([s.stop - s.start for s in b], bool)
    i = ((v[:, [1, 2, 0]] - [gy[b[0]][0], gz[b[1]][0], gx[b[2]][0]]) / h).round().astype(int)
    m[tuple(i.T)] = False
    f = gaussian_filter((edt(m) * h).astype(np.float32), 1.6) - 7.6
    S[b] = smin(S[b], f, 8)
# the head
v, t = HD["skin"]
v, t = sub(v, t)
a, bb, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
ctr = (a + bb + c) / 3
N = np.cross(bb - a, c - a)
N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
b = box([1505, -125, -115], [1768, 150, 100])
G = np.stack(np.meshgrid(gy[b[0]], gz[b[1]], gx[b[2]], indexing="ij"), -1)[..., [2, 0, 1]].astype(np.float32)
d, j = cKDTree(ctr).query(G, workers=4, distance_upper_bound=14)
ok = np.isfinite(d)
D = np.full(d.shape, 14.0, np.float32)
sg = np.zeros(d.shape, np.float32)
jj = j[ok]
q = G[ok] - ctr[jj]
s = (q * N[jj]).sum(1)
e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
_, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True)
lone = (cnt[inv.ravel()] == 1).reshape(3, -1).any(0)
sg[ok] = np.where(lone[jj], 0, np.where(s > 0, 1, -1))
w = gaussian_filter((sg != 0).astype(np.float32), 2)
g_ = gaussian_filter(sg, 2)
s_ = np.where(
    sg == 0, np.where(g_ / np.maximum(w, 1e-3) > -0.25, 1, -1), sg
)  # at the rim of a sheet its neighbors decide


def lines(ax):  # inside or not, by the crossings of straight lines with the skin
    o1 = (1, 2, 0) if ax == 2 else (1, 0, 2)
    from numpy import array

    q = v[:, [1, 2, 0]]
    q = (q - [gy[b[0]][0], gz[b[1]][0], gx[b[2]][0]]) / h
    if ax == 1:
        return np.swapaxes(inside(q[:, [0, 2, 1]], t, (0, 0, 0), (d.shape[0], d.shape[2], d.shape[1])), 1, 2)
    return inside(q, t, (0, 0, 0), d.shape)


vote = s_ + np.where(lines(2), -1, 1) + np.where(lines(1), -1, 1)
s_ = np.where(vote > 0, 1, -1)
D[ok] = s_[ok] * np.where(d[ok] < 2.5, np.maximum(np.abs(s), d[ok] - 1.0), d[ok])
eyes = [(np.asarray(c), R) for c, R in zip(ce_moved(HD), eye_radii(HD))]
ball = np.minimum(*[np.linalg.norm(G - c, axis=-1) - R for c, R in eyes])
far = ~ok & (ball > 3)
l, n = label(far)
out = np.unique(l[-1])
D[far] = np.where(np.isin(l[far], out[out > 0]), 14, -14)
D[ball < 3] = np.minimum(D[ball < 3], np.where(ball[ball < 3] < 0, ball[ball < 3], 14))
D = -smin(-D, (G[..., 1] - (1533 + (52 - G[..., 2]) * 0.55)), 7)  # his neck is left out
Hd = D.copy()
T = smin(S[b], D, 12)
T = np.maximum(T, -(ball - 0.7))
S[b] = T
print("head", round(time.time() - t0, 1))


def surface(S, ys):
    v, t, _, _ = marching_cubes(S, 0)
    return np.c_[gx[0] + v[:, 2] * h, ys + v[:, 0] * h, gz[0] + v[:, 1] * h], t


v, t = surface(S, gy[0])
print("surface", len(t), round(time.time() - t0, 1))
C = F["C"]
cat = lambda v, C=C: map_coordinates(C, ((v[:, [1, 2, 0]] - o) / st).T, order=1, mode="nearest")
v, t = clip(
    v,
    t,
    bare(
        v,
        cat(v),
        np.minimum(
            cat(v, F["A"]),
            cKDTree(np.vstack([q[::5] for q, _ in O["hand"]])).query(v, workers=4, distance_upper_bound=40)[0]
            - 8,
        ),
    ),
)
ps = [p for p in split(v, t) if len(p[1]) > 3000]
print("pieces", [len(p[1]) for p in ps])
from scipy.sparse import coo_matrix

v = np.vstack([p[0] for p in ps])
t = np.vstack([p[1] + k for p, k in zip(ps, np.cumsum([0] + [len(p[0]) for p in ps[:-1]]))])
v = smooth(v, t, 3)
k = (v[t][:, :, 1] > 1500).all(1)
skin = (v, t)
cv, ct, _, _ = marching_cubes(C, 0)
cv = np.c_[F["xx"][0] + cv[:, 2] * st, F["yy"][0] + cv[:, 0] * st, F["zz"][0] + cv[:, 1] * st]
cv = smooth(cv, ct, 6)
cv, ct = clip(cv, ct, covered(cv))
cv, ct = max(split(cv, ct), key=lambda p: len(p[1]))
# hair
x, y, z = G[..., 0] - XC, G[..., 1], G[..., 2]
line_ = np.interp(
    z, [-90, -50, -22, -12, 4, 22, 42, 66, 100], [1572, 1578, 1600, 1640, 1654, 1652, 1662, 1690, 1700]
) - 11 * (x / 62) ** 2 * np.clip((z - 40) / 30, 0, 1)
phi = np.arctan2(x, -(z + 5))
groove = 0.8 * np.sin(phi * 34 + 0.02 * y) * np.clip((np.hypot(x, z + 5) - 15) / 40, 0, 1)
full = gaussian_filter(Hd, 1.5)
cap = full - 9 - groove - 3 * np.clip((y - 1650) / 80, 0, 1)
hair = -smin(-cap, (y - line_) * 0.8, 7)
# it hangs down to just above the shoulders, over the ears
wa = np.interp(y, [1500, 1560, 1620, 1665, 1700], [88, 98, 99, 89, 62])
wb = np.interp(y, [1500, 1530, 1600, 1660, 1700], [62, 74, 92, 98, 80])
zc = np.interp(y, [1500, 1600, 1700], [-22, -8, 5])
r = np.sqrt((x / wa) ** 2 + ((z - zc) / wb) ** 2)
fall = (r - 1) * 70 - groove * 1.2
fall = -smin(-fall, -(z - np.interp(y, [1500, 1580, 1640, 1690], [16, 33, 35, 41])), 9)
fall = -smin(-fall, y - 1507, 8)
fall = -smin(-fall, 1690 - y, 8)
hair = smin(hair, fall, 10)
hair = np.maximum(hair, -(S[b] - 1.2))
hair = np.maximum(hair, -(Hd - 1.0))
hv, ht, _, _ = marching_cubes(np.pad(hair, 1, constant_values=9), 0)
hv = np.c_[
    gx[b[2]][0] + (hv[:, 2] - 1) * h, gy[b[0]][0] + (hv[:, 0] - 1) * h, gz[b[1]][0] + (hv[:, 1] - 1) * h
]
hv = smooth(hv, ht, 2)
hv, ht = max(split(hv, ht), key=lambda p: len(p[1]))
R = {
    "clothes": (cv, ct),
    "skin": skin,
    "hair": (hv, ht),
    "brows": HD["brows"],
    "eyes": HD["eyes"],
    "irises": HD["irises"],
    "pupils": pupils(HD),
}
pickle.dump(R, open(FOLDER + "/outside.pkl", "wb"))
print("done", len(cv), len(hv), round(time.time() - t0, 1))
