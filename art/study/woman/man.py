"""Reads the stored shapes of the man, and splits a shape into the pieces that do not touch."""

import os
import gzip, json, struct, numpy as np


def man(f=os.path.join(os.path.dirname(__file__), "..", "human-body.bin.gz")):
    b = gzip.open(f).read()
    n = struct.unpack("<I", b[:4])[0]
    at = 4 + n
    R = {}
    for e in json.loads(b[4:at]):
        k = e["points"] * 6
        v = np.frombuffer(b[at : at + k], "<i2").reshape(-1, 3) / 10.0
        at += k  # millimeters
        k = e["triangles"] * 12
        t = np.cumsum(np.frombuffer(b[at : at + k], "<i4")).reshape(-1, 3)
        at += k
        R[e["part"]] = (v, t)
    return R


def split(v, t):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    n = len(v)
    g = coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n))
    k, l = connected_components(g, directed=False)
    out = []
    for q in np.unique(l[t[:, 0]]):
        tt = t[l[t[:, 0]] == q]
        u, i = np.unique(tt, return_inverse=True)
        out.append((v[u], i.reshape(-1, 3)))
    return sorted(out, key=lambda a: -len(a[1]))
