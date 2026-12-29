"""Makes an invented face that fits her skull, from the invented face of the man."""

from folder import FOLDER
import sys, pickle, numpy as np, time
from man import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs

t0 = time.time()
M = man()
O, J = pickle.load(open(FOLDER + "/posed.pkl", "rb"))
sk = O["skull"][0][0]
jw = O["jaw"][0][0]
hv = np.vstack([sk[::3], jw[::2]] + [v for v, _ in O["skull"][1:]])
print("her skull", sk.min(0).round(), sk.max(0).round(), "jaw", jw.min(0).round(), jw.max(0).round())
mj = M["jaw"][0]
ms = M["skull"][0]
print("his jaw", mj.min(0), mj.max(0))
chin = jw[jw[:, 2] > 60][:, 1].min()
XC = -7.0
bump = lambda p, c, r: np.exp(-(((p - np.array(c)) / np.array(r)) ** 2).sum(1))


def fem(p):
    """from the man's invented face to another invented one, a woman's"""
    p = p.copy().astype(float)
    a = np.c_[np.abs(p[:, 0]), p[:, 1], p[:, 2]]
    n = bump(a, (0, 1578, 192), (20, 24, 24))
    p[:, 2] += 6 * n
    p[:, 0] *= 1 - 0.24 * n
    p[:, 1] += 5 * bump(a, (0, 1566, 196), (18, 12, 18))
    b = bump(a, (28, 1622, 168), (40, 13, 24))
    p[:, 2] -= 3.5 * b  # brow
    p[:, 2] += 3.0 * bump(a, (0, 1541, 176), (19, 9, 16))  # lips
    p[:, 2] += 2.0 * bump(a, (38, 1575, 155), (16, 16, 20))  # cheeks
    l = (
        np.clip((1560 - p[:, 1]) / 50, 0, 1)
        * np.clip((p[:, 1] - 1480) / 25, 0, 1)
        * np.clip((p[:, 2] - 60) / 50, 0, 1)
    )
    p[:, 0] *= 1 - 0.2 * l
    p[:, 2] -= 4 * l * np.clip(1 - a[:, 0] / 25, 0, 1)
    e = bump(a, (31, 1596, 160), (20, 11, 30))
    p[:, 1] = 1596 + (p[:, 1] - 1596) * (1 + 0.16 * e)
    p[:, 2] += (
        3
        * np.clip((1562 - a[:, 1]) / 30, 0, 1)
        * np.clip((a[:, 1] - 1490) / 20, 0, 1)
        * np.clip((p[:, 2] - 90) / 60, 0, 1)
    )
    return p


KY = np.array([[1440, chin - 68], [1500, chin - 3], [1597, 1629], [1714.5, 1731.5], [1740, 1757]])


def toher(p):
    q = np.empty_like(p)
    q[:, 0] = (p[:, 0]) * 0.93 + XC
    q[:, 1] = np.interp(p[:, 1], KY[:, 0], KY[:, 1])
    q[:, 2] = (p[:, 2] - 86.5) * 0.905 + 14.5
    return q


warp = lambda v: toher(fem(v))
v, t = M["skin"]
t = t[(v[t][:, :, 1] > 1462).all(1)]
u, i = np.unique(t, return_inverse=True)
v = v[u].astype(float)
t = i.reshape(-1, 3)
W = warp(v)


# finer, so that it can be moved off her skull smoothly
def sub(v, t):
    e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    q, inv = np.unique(e, axis=0, return_inverse=True)
    inv = inv.reshape(3, -1).T + len(v)
    m = v[q].mean(1)
    return np.vstack([v, m]), np.vstack(
        [
            np.c_[t[:, 0], inv[:, 0], inv[:, 2]],
            np.c_[t[:, 1], inv[:, 1], inv[:, 0]],
            np.c_[t[:, 2], inv[:, 2], inv[:, 1]],
            inv,
        ]
    )


W, t = sub(W, t)
W, t = sub(W, t)


def normals(v, t):
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    N = np.zeros_like(v)
    [np.add.at(N, t[:, k], n) for k in range(3)]
    return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)


from scipy.ndimage import maximum_filter

Cc = np.array([XC, 1625, 5.0])
NA, NB = 180, 90


def polar(p):
    q = p - Cc
    r = np.linalg.norm(q, axis=1)
    return (
        r,
        (np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) + 0.5) * NA,
        np.arccos(np.clip(q[:, 1] / r, -1, 1)) / np.pi * NB,
    )


r, A, Bb = polar(np.vstack([sk, jw] + [v for v, _ in O["skull"][1:]]))
R = np.zeros((NA, NB))
np.maximum.at(R, (A.astype(int) % NA, np.minimum(Bb.astype(int), NB - 1)), r)
R = maximum_filter(R, 3, mode=("wrap", "nearest"))
from scipy.ndimage import map_coordinates

look = lambda F, A, B: map_coordinates(F, [A % NA, B], order=1, mode=("grid-wrap"))
r, A, Bb = polar(W)
L = np.zeros((NA, NB))
q = look(R, A, Bb)
ear = (np.abs(W[:, 0] - XC) > 66) & (np.abs(W[:, 2]) < 22) & (W[:, 1] < 1665)
lack = np.where(
    (q > 0)
    & ~ear
    & (r > q - 25)
    & (W[:, 1] > chin - 2)
    & ~((np.abs(W[:, 0] - XC) < 14) & (np.abs(W[:, 1] - 1605) < 32)),
    np.maximum(0, q + 4.5 - r),
    0,
)
print("push", lack.max().round(1), (lack > 0).mean().round(2))
np.maximum.at(L, (A.astype(int) % NA, np.minimum(Bb.astype(int), NB - 1)), lack)
L = gaussian_filter(maximum_filter(L, 3, mode=("wrap", "nearest")), 2.4, mode=("wrap", "nearest"))
ce = [warp(M["eyes"][0][np.sign(M["eyes"][0][:, 0]) == s].astype(float)).mean(0) for s in (-1, 1)]


def push(p):
    r, A, Bb = polar(p)
    k = look(L, A, Bb)
    k *= np.clip((p[:, 1] - chin + 25) / 25, 0, 1)
    m = (p - Cc) / r[:, None] * k[:, None]
    for c in ce:  # the lids go with the eye
        q = c - Cc
        rr, a, b = polar(c[None])
        s = q / rr * look(L, a, b)
        w = np.exp(-np.maximum(0, np.linalg.norm((p - c) * [1, 1.25, 0.6], axis=1) - 13) ** 2 / 60)[:, None]
        m = m * (1 - w) + s * w
    return p + m


W2 = push(W)


def lips(p):
    x, y = (p[:, 0] - XC), p[:, 1] - 1570
    k = np.clip(1 - (x / 25) ** 2, 0, 1)
    up = np.exp(-(((y - 4.2) / 3.2) ** 2)) * 2.2 * (1 - 0.25 * np.exp(-((x / 3) ** 2)))
    lo = np.exp(-(((y + 4.6) / 3.8) ** 2)) * 2.9
    cr = -1.6 * np.exp(-((y / 1.1) ** 2))
    p = p.copy()
    p[:, 2] += (up + lo + cr) * k * (p[:, 2] > 70)
    return p


W2 = lips(W2)
mv = [push(c[None])[0] - c for c in ce]
shift = lambda v: v + np.where((v[:, :1] < XC), mv[0], mv[1])
ey = [shift(warp(M[k][0].astype(float))) for k in ("eyes", "irises")]
brows0 = None
P = {"skin": (W2, t), "eyes": (ey[0], M["eyes"][1]), "irises": (ey[1], M["irises"][1])}
hr = split(*M["hair"])
brows = [(push(warp((v - v.mean(0)) * [1, 0.62, 1] + v.mean(0) + [0, 1.5, 0.5])), t) for v, t in hr[1:]]
P["brows"] = brows
pickle.dump((P, ce), open(FOLDER + "/head.pkl", "wb"))
print(round(time.time() - t0, 1))
