"""Writes all parts for woman-body-source.ts, in the layout of the file of the man. The skin is still much too fine."""

from folder import FOLDER
import sys, pickle, gzip, json, struct, numpy as np
import fast_simplification as fs
from man import split

R = pickle.load(open(FOLDER + "/outside.pkl", "rb"))
O, J = pickle.load(open(FOLDER + "/posed.pkl", "rb"))
XM, XL, HIP = -8.0, -5.5, 860.0


def spread(x, y):
    return np.sign(x - XL) * 0.04 * np.maximum(0, HIP - y)


def place(v):
    return (np.asarray(v, float) - [XM, J["sole"] - 9, -82]) / 1000


def fewer(v, t, n):
    v = np.asarray(v, np.float32)
    t = np.ascontiguousarray(t).astype(np.int32)
    return (v, t) if len(t) <= n else fs.simplify(v, t, target_count=int(n))


def area(v, t):
    return np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum() / 2


def join(ps):
    k = np.cumsum([0] + [len(p[0]) for p in ps[:-1]])
    return np.vstack([p[0] for p in ps]), np.vstack([p[1] + i for p, i in zip(ps, k)])


N = dict(
    blades="shoulder-blades",
    collarbones="collarbones",
    humerus="upper-arm-bones",
    forearm="forearm-bones",
    hand="hand-bones",
    femur="thigh-bones",
    kneecap="kneecaps",
    lowerleg="lower-leg-bones",
    foot="foot-bones",
)
B = {}
for (
    n
) in "skull jaw spine ribs breastbone collarbones blades humerus forearm hand pelvis femur kneecap lowerleg foot".split():
    ps = []
    for v, t in O[n]:
        if len(t) < (60 if n == "skull" else 5000 if n == "ribs" else 700):
            continue
        v = np.array(v, float)
        if n in ("femur", "kneecap", "lowerleg"):
            v[:, 0] += spread(v[:, 0], v[:, 1])
        if n == "foot":
            a = J["foot"][1 if v[:, 0].mean() > -14 else -1][2]
            v[:, 0] += spread(np.array(a[0]), a[1])
        ps.append((v, t))
    B[N.get(n, n)] = ps
w = {k: [area(*p) ** 0.62 for p in ps] for k, ps in B.items()}
whole = sum(map(sum, w.values()))
L = []
for k, ps in B.items():
    L.append((k, join([fewer(*p, max(60, 95000 * a / whole)) for p, a in zip(ps, w[k])])))
L.append(("clothes", fewer(*R["clothes"], 9000)))
L.append(("skin", fewer(*R["skin"], 170000)))
L.append(("hair", join([fewer(*R["hair"], 7000)] + [(np.asarray(a), b) for a, b in R["brows"]])))
for k in ("eyes", "irises", "pupils"):
    L.append((k, R[k]))
head = []
body = b""
for k, (v, t) in L:
    q = np.clip(np.round(place(v) * 1e4), -32768, 32767).astype("<i2")
    t = np.asarray(t)
    assert len(q) == v.shape[0]
    d = np.diff(np.r_[0, t.ravel()]).astype("<i4")
    head.append(dict(part=k, points=len(q), triangles=len(t)))
    body += q.tobytes() + d.tobytes()
    print(k, len(t), (q.min(0) / 1e4).round(3), (q.max(0) / 1e4).round(3))
h = json.dumps(head, separators=(",", ":")).encode()
z = gzip.compress(struct.pack("<I", len(h)) + h + body, 9, mtime=0)
open(FOLDER + "/woman-parts.bin.gz", "wb").write(z)
print(len(z))
