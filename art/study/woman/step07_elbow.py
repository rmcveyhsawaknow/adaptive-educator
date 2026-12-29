"""Completes the left elbow, whose outer side lies outside the scan, with the bones of the man, fitted to hers."""

from folder import FOLDER
import sys, numpy as np, pickle, time
from man import *
from step06_shapes import world
from scipy.spatial import cKDTree
from scipy.ndimage import label, binary_erosion, binary_closing, binary_fill_holes, gaussian_filter
from skimage.segmentation import watershed
from scipy.spatial.transform import Rotation as Ro

W = np.load(FOLDER + "/W.npy", mmap_mode="r")
s = np.load(FOLDER + "/s2.npy", mmap_mode="r")
Z, Y, X = (270, 760), (60, 290), (390, 512)
box = tuple(slice(*q) for q in (Z, Y, X))
w = np.asarray(W[box])
q = np.asarray(s[box]).astype(np.int16)
w = np.pad(w, ((0, 0), (0, 0), (0, 18)))
q = np.pad(q, ((0, 0), (0, 0), (0, 18)), constant_values=-1000)
X = (390, 530)
yy, xx = np.mgrid[Y[0] + 90 : Y[1] + 90, X[0] : X[1]]
r = np.hypot(yy - 255.5, xx - 255.5)
z = np.arange(*Z)
H = w == 8
F = w == 9
lim = np.where((z < 490)[:, None, None], 244, 251.5)
H &= r[None] < lim
F &= r[None] < 251.5
F &= (z > 505)[:, None, None]
mk = np.zeros(q.shape, np.int32)
l, n = label((q > 1000) & F)
c = np.bincount(l.ravel())
big = np.argsort(-c[1:])[:2] + 1
cy = [np.argwhere(l == b)[:, 1].mean() for b in big]
mk[l == big[int(np.argmin(cy))]] = 1
mk[l == big[int(np.argmax(cy))]] = 2  # radius in front
Fw = watershed(-q, mk, mask=F)
G = {"humerus": H, "radius": Fw == 1, "ulna": Fw == 2}
M = man()
hm = [p for p in split(*M["upper-arm-bones"]) if p[0][:, 0].mean() > 0][0]
fo = [p for p in split(*M["forearm-bones"]) if p[0][:, 0].mean() > 0][:2]
print([(p[0].min(0).round(), p[0].max(0).round()) for p in fo])
fo.sort(
    key=lambda p: p[0][p[0][:, 1] < p[0][:, 1].min() + 20][:, 2].mean()
    + p[0][p[0][:, 1] < p[0][:, 1].min() + 20][:, 0].mean()
)
src = {"humerus": hm, "radius": fo[1], "ulna": fo[0]}
rng = np.random.default_rng(0)


def sample(v, t, n):
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    A = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    i = rng.choice(len(t), n, p=A / A.sum())
    u = rng.random((n, 2))
    m = u.sum(1) > 1
    u[m] = 1 - u[m]
    return a[i] + (b - a)[i] * u[:, :1] + (c - a)[i] * u[:, 1:]


from lines import inside


def unworld(p):
    return np.c_[1734 - p[:, 1], 150 - p[:, 2], p[:, 0] / 0.9375 + 255.5] / np.array([1, 0.9375, 1])


out = {}
for n, m in G.items():
    m = m.copy()
    l, k = label(m)
    c = np.bincount(l.ravel())
    c[0] = 0
    m = l == c.argmax() if n != "humerus" else c[l] > 2000
    e = m & ~binary_erosion(m)
    full = np.stack([binary_fill_holes(a) for a in binary_closing(np.pad(m, 3), iterations=2)])[
        3:-3, 3:-3, 3:-3
    ]
    e = full & ~binary_erosion(full)
    idx = np.argwhere(e)
    keep = r[idx[:, 1], idx[:, 2]] < 247
    T = world(idx.astype(float), (Z[0], Y[0], X[0]))
    T = T[keep]
    T = T[rng.choice(len(T), min(6000, len(T)), False)]
    v, t = src[n]
    S = sample(v, t, 5000)
    tr = cKDTree(T)

    def axis(p):
        c = p.mean(0)
        d = np.linalg.svd(p - c, full_matrices=False)[2][0]
        return c, d * np.sign(-d[1])

    cs, ds = axis(S)
    ct, dt = axis(T)
    hs = (S - cs) @ ds
    ht = (T - ct) @ dt
    best = None
    for a in range(0, 12, 1):
        R0, _ = Ro.align_vectors([dt], [ds])
        R = (Ro.from_rotvec(dt * a * np.pi / 6) * R0).as_matrix()
        k = 1 if n != "humerus" else 1
        k = np.ptp(ht) / np.ptp(hs)
        A = k * R
        b = (
            T[ht.argmin()] * 0
            + ct
            + dt * (ht.min() + ht.max()) / 2
            - A @ (cs + ds * (hs.min() + hs.max()) / 2)
        )
        for it in range(60):
            p = S @ A.T + b
            vox = unworld(p)
            ok = np.hypot(vox[:, 1] + 90 - 255.5, vox[:, 2] - 255.5) < 246
            d, j = tr.query(p)
            u = ok & (d < max(4, 30 - it))
            x, y = S[u], T[j[u]]
            # both ways, so that her whole bone is used
            tr2 = cKDTree(p)
            d2, j2 = tr2.query(T[::3])
            x = np.vstack([x, S[j2]])
            y = np.vstack([y, T[::3]])
            mx, my = x.mean(0), y.mean(0)
            U, D, Vt = np.linalg.svd((y - my).T @ (x - mx))
            E = np.diag([1, 1, np.linalg.det(U @ Vt)])
            R = U @ E @ Vt
            k = np.trace(np.diag(D) @ E) / ((x - mx) ** 2).sum()
            A = k * R
            b = my - A @ mx
        err = np.mean(np.r_[d[ok], d2])
        if best is None or err < best[0]:
            best = (err, A, b, k)
    err, A, b, k = best
    for it in range(80):  # then a gentle stretch along each axis as well
        p = S @ A.T + b
        vox = unworld(p)
        ok = np.hypot(vox[:, 1] + 90 - 255.5, vox[:, 2] - 255.5) < 246
        d, j = tr.query(p)
        u = ok & (d < 5)
        d2, j2 = cKDTree(p).query(T[::3])
        g = d2 < 6
        x = np.vstack([S[u], S[j2[g]]])
        y = np.vstack([T[j[u]], T[::3][g]])
        mx, my = x.mean(0), y.mean(0)
        lam = len(x) * (600 if n == "ulna" else 60)
        N = (y - my).T @ (x - mx) + lam * A
        A = N @ np.linalg.inv((x - mx).T @ (x - mx) + lam * np.eye(3))
        b = my - A @ mx
    print(
        n,
        "similarity",
        round(best[0], 2),
        "mm scale",
        round(k, 3),
        "then",
        round(float(np.mean(np.r_[d[ok], d2])), 2),
        "det",
        np.linalg.det(A).round(3),
    )
    fit = inside(unworld(v @ A.T + b), t, (Z[0], Y[0], X[0]), m.shape)
    from scipy.ndimage import distance_transform_edt as D

    sd = lambda m: np.clip(D(~m, sampling=(1, 0.9375, 0.9375)) - D(m, sampling=(1, 0.9375, 0.9375)), -12, 12)
    st = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
    w = st((r - 232) / 14)[None] * st((z - 425) / 35)[:, None, None]
    new = (1 - w) * sd(full & (r[None] < 251)) + w * sd(fit)
    out[n] = (gaussian_filter(-new, 0.8), (Z[0], Y[0], X[0]), full, fit)
pickle.dump(out, open(FOLDER + "/elbow.pkl", "wb"))
