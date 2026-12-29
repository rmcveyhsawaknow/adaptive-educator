"""Turns arms, hands, feet and jaw as in a woman who stands. The right arm down to the wrist is the left one mirrored."""

from folder import FOLDER
import sys, pickle, numpy as np
from man import split
from step06_shapes import world
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree, ConvexHull
from scipy.spatial.transform import Rotation as Ro
import fast_simplification

B = pickle.load(open(FOLDER + "/bones.pkl", "rb"))
O = pickle.load(open(FOLDER + "/elbow.pkl", "rb"))


def iso(f, o):
    v, t, _, _ = marching_cubes(np.pad(f, 1, constant_values=-9).astype(np.float32), 0)
    return world(v - 1, o), t[:, ::-1]


def biggest(m):
    return split(*m)[0]


u = lambda a: a / np.linalg.norm(a)


def turn(axis, ang):
    return Ro.from_rotvec(u(np.asarray(axis, float)) * np.radians(ang)).as_matrix()


def least(a, b):
    a, b = u(a), u(b)
    c = np.cross(a, b)
    s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-9 else Ro.from_rotvec(c / s * np.arctan2(s, a @ b)).as_matrix()


move = lambda v, R, p, q=None: (v - p) @ R.T + (p if q is None else q)


def sphere(p):
    A = np.c_[2 * p, np.ones(len(p))]
    x = np.linalg.lstsq(A, (p**2).sum(1), rcond=None)[0]
    return x[:3], np.sqrt(x[3] + x[:3] @ x[:3])


S = {n: [biggest(iso(O[n][0], O[n][1]))] for n in O}
left = {n: S[n][0] for n in S}
# joints of the left arm as it lay
H = left["humerus"][0]
ax = u(H[H[:, 1] < H[:, 1].min() + 20].mean(0) - H[H[:, 1] > H[:, 1].max() - 20].mean(0))


def head(H):
    top = H[:, 1].max()
    p = H[(H[:, 1] > top - 45)]
    c = p.mean(0)
    med = -np.sign(c[0])
    q = p[(p[:, 0] - c[0]) * med > 4]
    return sphere(q)


Sh, r = head(H)
E = H[H @ ax > (H @ ax).max() - 22].mean(0)
fa = np.vstack([left["radius"][0], left["ulna"][0]])
far = np.linalg.norm(fa - E, axis=1)
Wr = fa[far > far.max() - 14].mean(0)
d, f = u(E - Sh), u(Wr - E)
print(
    "head",
    Sh.round(),
    r.round(1),
    "elbow",
    E.round(),
    "wrist",
    Wr.round(),
    "bend",
    np.degrees(np.arccos(d @ f)).round(),
    "lengths",
    np.linalg.norm(E - Sh).round(),
    np.linalg.norm(Wr - E).round(),
)
ab, fw, bend = np.radians(13), 0.02, 14
dn = u(np.array([np.sin(ab), -np.cos(ab), fw]))
R1 = least(d, dn)
f1 = R1 @ f
# twist about the upper arm so that the forearm bends to the front, a little to the inside
want = np.array([-0.25, 0, 1])
want -= dn * (want @ dn)
perp = f1 - dn * (f1 @ dn)
a = np.degrees(np.arctan2(np.cross(perp, want) @ dn, perp @ want))
R1 = turn(dn, a) @ R1
print("twist", a.round())
f1 = R1 @ f
hinge = np.cross(dn, f1)
now = np.degrees(np.arccos(dn @ f1))
R2 = turn(hinge, bend - now) @ R1
E1 = move(E, R1, Sh)
hands = split(*B["hand"])
L = [p for p in hands if p[0][:, 0].mean() > 0]
Rg = [p for p in hands if p[0][:, 0].mean() < 0]
join = lambda ps: (
    np.vstack([p[0] for p in ps]),
    np.vstack([p[1] + k for p, k in zip(ps, np.cumsum([0] + [len(p[0]) for p in ps[:-1]]))]),
)


def placehand(h, Rf, w0, w1, fdir, side):
    v = move(h, Rf, w0, w1)
    a = u(v[np.linalg.norm(v - w1, axis=1).argsort()][: int(len(v) * 0.62)].mean(0) - w1)
    ang = np.degrees(np.arccos(a @ fdir))
    R = least(a, u(fdir + np.array([-side * 0.06, 0, 0.10])))
    print("hand to forearm", ang.round())
    return move(v, R, w1)


out = {}
W1 = move(Wr, R2, E, E1)
fd = R2 @ f
arm = {"humerus": [move(left["humerus"][0], R1, Sh)]}
arm["forearm"] = [move(left[n][0], R2, E, E1) for n in ("radius", "ulna")]
hL = join(L)
hL = (placehand(hL[0], R2, Wr, W1, fd, 1), hL[1])
# the right arm: the left one mirrored, at the right shoulder. Its hand is her own.
rh = max([p for p in split(*B["humerus"]) if p[0][:, 0].mean() < 0], key=lambda p: len(p[1]))
ShR, rr = head(rh[0])
print("right head", ShR.round(), rr.round(1))
F = np.array([-1, 1, 1])
mir = lambda v: (v - Sh) * F + ShR
fl = lambda t: t[:, ::-1]
# how the right forearm lay: fit the mirrored left one to what the scan has of it
real = np.vstack([p[0] for p in split(*B["forearm"]) if p[0][:, 0].mean() < 0 and len(p[1]) > 5000])
low = real[real[:, 1] < real[:, 1].min() + 130]
src0 = fa * F
ws = Wr * F
dirs = f * F
c0 = low[low[:, 1] < low[:, 1].min() + 14].mean(0)
dl = u(c0 - low[low[:, 1] > low[:, 1].max() - 10].mean(0))
best = None
tr = cKDTree(low[::7])
near = src0[(src0 - ws) @ dirs > -125][::9]
for k in range(-6, 7):
    R = turn(dl, k * 10) @ least(dirs, dl)
    b = c0 - R @ ws
    for i in range(40):
        p = near @ R.T + b
        dd, j = tr.query(p)
        g = dd < np.percentile(dd, 80)
        x, y = near[g], tr.data[j[g]]
        mx, my = x.mean(0), y.mean(0)
        U, D, V = np.linalg.svd((y - my).T @ (x - mx))
        R = U @ np.diag([1, 1, np.linalg.det(U @ V)]) @ V
        b = my - R @ mx
    e = np.sort(dd)[: int(len(dd) * 0.8)].mean()
    if best is None or e < best[0]:
        best = (e, R, b)
print("right forearm fit", best[0].round(2))
_, Ra, ba = best
WrR = Ra @ ws + ba
R2m = np.diag(F) @ R2 @ np.diag(F)
W1R = mir(W1)
hR = join(Rg)
hR = (placehand(hR[0], R2m @ Ra.T, WrR, W1R, fd * F, -1), hR[1])
t = {n: left[n][1] for n in left}
out["humerus"] = [(arm["humerus"][0], t["humerus"]), (mir(arm["humerus"][0]), fl(t["humerus"]))]
out["forearm"] = [(arm["forearm"][i], t[n]) for i, n in enumerate(("radius", "ulna"))] + [
    (mir(arm["forearm"][i]), fl(t[n])) for i, n in enumerate(("radius", "ulna"))
]
out["hand"] = split(*hL) + split(*hR)
# feet flat on the floor
SOLE = 76.5
# where the foot turns: the middle of the round top of the ankle bone
ANKLE = {1: np.array([35.5, 146, -22]), -1: np.array([-60.8, 139, -46])}
# her hips were a little askew, so one foot lay lower: the lower legs make up for a part of it
LEVEL = {1: -2.5, -1: 1.5}
feet = split(*B["foot"])
out["foot"] = []
floor = []
ank = {}
FT = {}
for side in (1, -1):
    ft = join([p for p in feet if (p[0][:, 0].mean() + 14) * side > 0])
    v = ft[0]
    An = ANKLE[side]
    toe = v[v[:, 2] > np.percentile(v[:, 2], 85)].mean(0)
    heel = v[v[:, 2] < np.percentile(v[:, 2], 8)].mean(0)
    a0 = u(toe - heel)
    R = least(a0, u(np.array([side * 0.14, -0.12, 1])))
    v = move(v, R, An)
    for i in range(4):
        h = ConvexHull(v[::5])
        n = h.equations[:, :3]
        g = n[:, 1] < -0.75
        best = np.argmax(
            h.simplices.shape[0]
            and np.where(
                g,
                [
                    np.linalg.norm(np.cross(h.points[s[1]] - h.points[s[0]], h.points[s[2]] - h.points[s[0]]))
                    for s in h.simplices
                ],
                0,
            )
        )
        R = least(n[best], np.array([0, -1, 0]))
        v = move(v, R, An)
    low = v[:, 1].min().round(1)
    v = v + np.array([0, SOLE - v[:, 1].min(), 0])
    o0 = ft[0][::7]
    o1 = v[::7]
    U, D, V = np.linalg.svd((o1 - o1.mean(0)).T @ (o0 - o0.mean(0)))
    RR = U @ np.diag([1, 1, np.linalg.det(U @ V)]) @ V
    FT[side] = (RR, o0.mean(0), o1.mean(0) - [0, 0, 0])
    print("rigid", np.abs((o0 - o0.mean(0)) @ RR.T + o1.mean(0) - o1).max().round(3))
    out["foot"] += split(v, ft[1])
    floor.append(v[:, 1].min())
    print("before it stands on the floor", low)
    ank[side] = An
    print("ankle", An.round(), "sole", v[:, 1].min().round(1))
for n in (
    "skull",
    "jaw",
    "spine",
    "ribs",
    "breastbone",
    "collarbones",
    "blades",
    "pelvis",
    "femur",
    "kneecap",
    "lowerleg",
):
    out[n] = split(*B[n])
for n in ("kneecap", "lowerleg"):
    out[n] = [(v + [0, LEVEL[1 if v[:, 0].mean() > -7 else -1], 0], t) for v, t in out[n]]
# her upper teeth were gone: those of the man's model, in her upper jaw. The mouth lay open: closed.
from man import man

Mp = split(*man()["skull"])
tooth = [q for q in Mp if q[0][:, 1].max() < 1564 and q[0][:, 2].min() > 130 and 50 < len(q[1]) < 140]
print("teeth", len(tooth))
out["skull"] = [q for q in out["skull"] if len(q[1]) > 20000] + [
    (
        (
            (np.c_[v[:, 0], np.minimum(v[:, 1], 1549.5), v[:, 2]] - [0, 1546, 182.5]) * [0.94, 0.94, 0.94]
            + [-4, 1588, 104.5]
        ),
        t,
    )
    for v, t in tooth
]
own = cKDTree(out["skull"][0][0])
for v, _ in out["skull"]:
    if len(v) < 200:
        v[:, 1] += max(0, own.query(v)[0].min() - 0.5)
jv, jt = out["jaw"][0]
c = np.array([0, 1598, 22.0])
out["jaw"] = [(move(jv, turn([1, 0, 0], -12.5), c, c - [0, 0, 7]), jt)]
J = dict(Sh=Sh, ShR=ShR, E=E1, W=W1, ER=mir(E1), WR=W1R, ank=ank, floor=floor, sole=SOLE, foot=FT)
pickle.dump((out, J), open(FOLDER + "/posed.pkl", "wb"))
print({k: len(v) for k, v in out.items()})
