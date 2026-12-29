"""Smooth joining, finer triangles and smoothing."""

import numpy as np


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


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


def sides(HD):
    v = HD["eyes"][0]
    m = v[:, 0].mean()
    return [v[v[:, 0] < m], v[v[:, 0] > m]]


def ce_moved(HD):
    return [(q.min(0) + q.max(0)) / 2 for q in sides(HD)]


def eye_radii(HD):
    return [np.linalg.norm(q - (q.min(0) + q.max(0)) / 2, axis=1).max() for q in sides(HD)]


def smooth(v, t, rounds):
    from scipy.sparse import coo_matrix, diags

    n = len(v)
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    A = ((A + A.T) > 0).astype(float)
    edge = np.zeros(n, bool)
    B = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    X = (B - B.T).tocoo()
    m = X.data != 0
    edge[X.row[m]] = True
    L = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A
    v = v.copy()
    for r in range(rounds):
        for lam in (0.55, -0.57):
            d = L @ v - v
            d[edge] = 0
            v += lam * d
    return v


def pupils(HD):
    from man import split

    V = []
    T = []
    n = 0
    for (v, t), c in zip(sorted(split(*HD["irises"]), key=lambda p: p[0][:, 0].mean()), ce_moved(HD)):
        m = v.mean(0)
        a = m - c
        a /= np.linalg.norm(a)
        d = v - m
        r = np.linalg.norm(d - (d @ a)[:, None] * a, axis=1)
        r0 = np.percentile(r, 2) + 0.5
        h = (d @ a)[r < r0 + 0.4].mean() if (r < r0 + 0.4).any() else 0
        x = np.cross([0, 1, 0], a)
        x /= np.linalg.norm(x)
        y = np.cross(a, x)
        k = np.arange(24) * np.pi / 12
        V += [
            (m + a * (h + 0.35))[None],
            m + a * (h + 0.1) + r0 * (np.cos(k)[:, None] * x + np.sin(k)[:, None] * y),
        ]
        T += [np.c_[np.full(24, n), n + 1 + np.arange(24), n + 1 + (np.arange(24) + 1) % 24]]
        n += 25
    return np.vstack(V), np.vstack(T)
