"""Where the sportswear is, and a clean cut along its hems."""

import numpy as np


def clip(v, t, f):
    """keeps where f>0, cut along a clean line"""
    s = f > 0
    k = s[t].sum(1)
    keep = t[k == 3]
    mix = t[(k > 0) & (k < 3)]
    V = [v]
    new = {}
    n = [len(v)]
    add = []

    def cut(a, b):
        key = (min(a, b), max(a, b))
        if key not in new:
            u = f[a] / (f[a] - f[b])
            add.append(v[a] + (v[b] - v[a]) * u)
            new[key] = n[0]
            n[0] += 1
        return new[key]

    out = []
    for tri in mix:
        for r in range(3):
            a, b, c = np.roll(tri, -r)
            if s[a] and not s[b] and not s[c]:
                out.append((a, cut(a, b), cut(a, c)))
            if s[a] and s[b] and not s[c]:
                ac, bc = cut(a, c), cut(b, c)
                out += [(a, b, bc), (a, bc, ac)]
    v = np.vstack([v] + ([np.array(add)] if add else []))
    t = np.vstack([keep] + ([np.array(out)] if out else []))
    u, i = np.unique(t, return_inverse=True)
    return v[u], i.reshape(-1, 3)


def line(points, y):
    p = np.array(points)
    return np.interp(y, p[:, 0], p[:, 1])


XM = -8.0


def covered(p):
    """above 0 where the sportswear is"""
    x, y, z = p[:, 0] - XM, p[:, 1], p[:, 2]
    neck = np.sqrt(x**2 + ((y - 1510) * 0.95) ** 2 + ((z + 5) * 0.75) ** 2) - 74
    ax = np.abs(x)
    hole = np.where(y < 1440, (np.sqrt(((ax - 205) / 80) ** 2 + ((y - 1440) / 112) ** 2) - 1) * 80, 125 - ax)
    return np.minimum.reduce([y - 620, 1535 - y, hole, neck])


def bare(p, c, arm):
    """above 0 where skin shows, with a little below the hems. c: how far outside the clothes"""
    return np.maximum(18 - covered(p), np.minimum(c + np.where(p[:, 1] < 1220, 1.5, -2.5), 14 - arm))
