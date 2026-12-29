"""Turns the bones into closed shapes, and joins ribs and breastbone with cartilage."""

from folder import FOLDER
import numpy as np, time, sys
from scipy.ndimage import (
    label,
    find_objects,
    binary_closing,
    binary_fill_holes,
    gaussian_filter,
    generate_binary_structure,
    distance_transform_edt,
    iterate_structure,
)
from skimage.measure import marching_cubes
import fast_simplification, pickle
from concurrent.futures import ProcessPoolExecutor

C = "skull jaw spine ribs breastbone collarbones blades humerus forearm hand pelvis femur kneecap lowerleg foot".split()
P = np.array([1.0, 0.9375, 0.9375])
W = np.load(FOLDER + "/W.npy", mmap_mode="r")
s = np.load(FOLDER + "/s2.npy", mmap_mode="r")


def world(v, o):  # voxel (z,y,x) to mm
    v = (v + np.array(o)) * P
    return np.c_[v[:, 2] - 255.5 * 0.9375, 1734 - v[:, 0], -(v[:, 1]) + 150]


def surface(m, o, sig=0.9, level=0.5):
    m = np.pad(m, 3)
    f = gaussian_filter(m.astype(np.float32), sig)
    v, t, _, _ = marching_cubes(f, level)
    return world(v - 3, o), t[:, ::-1]


def one(i):
    n = C[i - 1]
    L = np.asarray(W) == i
    if n == "breastbone":
        cart = np.load(FOLDER + "/cart.npy")
        w = np.asarray(W[290:600, 40:210, 130:380])
        c = cart & (w != 4)
        L = L.copy()
        sub = L[290:600, 40:210, 130:380]
        lb, k = label(c | sub)
        z = np.bincount(lb.ravel())
        keep = np.zeros(k + 1, bool)
        for q, o in enumerate(find_objects(lb), 1):
            # what lies above the first rib in front, or behind it, is another bone
            keep[q] = z[q] >= 700 and o[1].start < 95 and o[1].stop < 125 and (o[0].stop > 30 or z[q] > 20000)
        m = keep[lb]
        m[:38, :, :] &= np.arange(170)[None, :, None] < 107
        # between a rib and its cartilage the scan is too pale in places: a straight strip joins them
        lb, _ = label(m)
        big = np.bincount(lb.ravel())[1:].argmax() + 1
        rb, k = label(w == 4, np.ones((3, 3, 3)))
        rest = np.where((lb > 0) & (lb != big), lb, 0)
        rb[rest > 0] = rest[rest > 0] + k
        D, near = distance_transform_edt(lb != big, sampling=P, return_indices=True)
        made = 0
        zz = np.mgrid[0:310, 0:170, 0:250]
        for q, o in enumerate(find_objects(rb), 1):
            if o is None:
                continue
            g = rb[o] == q
            if g.sum() < (1500 if q <= k else 1):
                continue
            dd = np.where(g, D[o], 999)
            at = np.array(np.unravel_index(dd.argmin(), dd.shape)) + [x.start for x in o]
            far = D[tuple(at)]
            if not 2 < far < 70 or at[1] > 115:
                continue
            to = near[(slice(None), *at)]
            pt = np.argwhere(g) + [x.start for x in o]
            a1 = pt[np.linalg.norm((pt - at) * P, axis=1) < 9].mean(0)
            pm = np.argwhere(m[tuple(slice(max(0, c - 10), c + 10) for c in to)]) + np.maximum(0, to - 10)
            b1 = pm[np.linalg.norm((pm - to) * P, axis=1) < 9].mean(0)
            d = (b1 - a1) * P
            lo = np.maximum(0, np.minimum(a1, b1).astype(int) - 10)
            hi = np.maximum(a1, b1).astype(int) + 10
            bx = tuple(slice(*x) for x in zip(lo, hi))
            v = (np.stack([c[bx] for c in zz], -1) - a1) * P
            tt = np.clip(v @ d / (d @ d), 0, 1)
            m[bx] |= (np.linalg.norm(v - tt[..., None] * d, axis=-1) < 5) & ~(w[bx] == 4)
            made += 1
            print(q, (a1 + [290, 40, 130]).round(), (b1 + [290, 40, 130]).round(), far.round())
        L[290:600, 40:210, 130:380] = m
        wide = np.stack(np.mgrid[0:240, 0:170, 0:310], -1)
        at = (slice(400, 640), slice(40, 210), slice(100, 410))
        # five ribs that still ended a little short, in millimeters: the end of the rib, and where its cartilage goes on
        for a1, b1 in (
            ((95, 1279, 50), (86, 1274, 57)),
            ((-121, 1162, 36), (-114, 1158, 41)),
            ((121.5, 1174, 23), (113, 1155, 36)),
            ((-135.5, 1154, 2), (-114, 1157, 40)),
            ((118.5, 1141, 14), (112, 1155, 36)),
        ):
            a1, b1 = (
                np.array([1734 - y - 400, (150 - z) / 0.9375 - 40, x / 0.9375 + 255.5 - 100])
                for x, y, z in (a1, b1)
            )
            d = (b1 - a1) * P
            v = (wide - a1) * P
            tt = np.clip(v @ d / (d @ d), 0, 1)
            L[at] |= (np.linalg.norm(v - tt[..., None] * d, axis=-1) < 5) & ~(np.asarray(W[at]) == 4)
            made += 1
        print("strips of our own", made)
    b = find_objects(L.astype(np.uint8))[0]
    o = [max(0, q.start - 8) for q in b]
    b = tuple(slice(a, q.stop + 8) for a, q in zip(o, b))
    m = L[b]
    lb, k = label(m)
    z = np.bincount(lb.ravel())
    least = {
        "hand": 250,
        "foot": 250,
        "kneecap": 5000,
        "femur": 20000,
        "lowerleg": 20000,
        "humerus": 20000,
        "forearm": 3000,
        "skull": 20000,
        "jaw": 5000,
        "collarbones": 3000,
        "blades": 8000,
        "ribs": 1200,
        "breastbone": 300,
        "spine": 900,
        "pelvis": 3000,
    }[n]
    keep = z >= least
    keep[0] = False
    m = keep[lb]
    ball = iterate_structure(generate_binary_structure(3, 1), 2)
    if n in ("hand", "foot"):
        ball = generate_binary_structure(3, 1)
    pad = np.pad(m, 4)
    out = binary_closing(pad, ball)
    if n != "skull":
        for ax in range(3):
            a = np.moveaxis(out, ax, 0)
            for q in range(len(a)):
                if a[q].any():
                    h = binary_fill_holes(a[q]) & ~a[q]
                    # a ring of ribs or the canal of the spine is not marrow
                    if h.any():
                        l2, k2 = label(h)
                        z2 = np.bincount(l2.ravel())
                        lim = {
                            "spine": 100 if ax == 0 else 60,
                            "ribs": 80,
                            "pelvis": 900,
                            "breastbone": 150,
                            "jaw": 150,
                            "blades": 150,
                            "collarbones": 300,
                        }.get(n, 4000)
                        if n == "spine" and ax == 0:
                            for g, ob in enumerate(find_objects(l2), 1):
                                # the bodies are in front of the canal, which has nothing in it but soft tissue
                                a[q][ob][(l2[ob] == g) & (z2[g] > 0)] = z2[g] < 4000 and not iscanal(
                                    L, b, s, q - 4, l2 == g
                                )
                        else:
                            ok = z2 < lim
                            ok[0] = False
                            a[q][ok[l2]] = True
    out = binary_fill_holes(out) if n != "skull" else out
    v, t = surface(out, [a - 4 for a in o])
    return n, v, t


def iscanal(L, b, s, q, h):
    z = b[0].start + q
    h = h[4:-4, 4:-4]
    v = np.asarray(s[z][b[1], b[2]])[h]
    return len(v) == 0 or (np.median(v) < 62 and h.sum() > 90)


if __name__ == "__main__":
    t0 = time.time()
    R = {}
    with ProcessPoolExecutor(4) as p:
        for n, v, t in p.map(one, range(1, 16)):
            R[n] = (v, t)
            print(n, len(t), v.min(0).round(), v.max(0).round(), round(time.time() - t0), flush=True)
    pickle.dump(R, open(FOLDER + "/bones.pkl", "wb"))
