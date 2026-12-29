"""Which points of a grid lie inside a shape."""

import numpy as np


def inside(v, t, o, shape):
    """voxels inside a mesh, by crossings along x. v in voxels (z,y,x) from o"""
    out = np.zeros((shape[0], shape[1], shape[2] + 1), np.int32)
    v = v - np.array(o) + 1e-4
    for a, b, c in v[t]:
        z0, z1 = int(np.ceil(min(a[0], b[0], c[0]))), int(np.floor(max(a[0], b[0], c[0])))
        y0, y1 = int(np.ceil(min(a[1], b[1], c[1]))), int(np.floor(max(a[1], b[1], c[1])))
        z0, y0 = max(z0, 0), max(y0, 0)
        z1, y1 = min(z1, shape[0] - 1), min(y1, shape[1] - 1)
        if z1 < z0 or y1 < y0:
            continue
        zz, yy = np.mgrid[z0 : z1 + 1, y0 : y1 + 1]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9:
            continue
        u = ((zz - a[0]) * (c[1] - a[1]) - (yy - a[1]) * (c[0] - a[0])) / d
        w = ((b[0] - a[0]) * (yy - a[1]) - (b[1] - a[1]) * (zz - a[0])) / d
        g = (u >= 0) & (w >= 0) & (u + w <= 1)
        if g.any():
            x = np.clip(np.ceil(a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2])), 0, shape[2]).astype(int)
            np.add.at(out, (zz[g], yy[g], x[g]), 1)
    return np.cumsum(out, 2)[:, :, :-1] % 2 == 1
