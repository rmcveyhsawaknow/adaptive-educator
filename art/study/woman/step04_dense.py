"""Finds the pieces of dense bone that do not touch each other. They get numbers from the largest to the smallest."""

from folder import FOLDER
import numpy as np, sys, time
from scipy.ndimage import gaussian_filter, label
from concurrent.futures import ThreadPoolExecutor

t0 = time.time()
g = np.load(FOLDER + "/body.npy", mmap_mode="r")[:, 90:390].astype(np.float32) - 1024


def sm(k):
    a, b = max(0, k - 6), min(len(g), k + 156)
    s = gaussian_filter(g[a:b], 0.6)
    return s[k - a : k - a + 150] if k + 150 <= len(g) else s[k - a :]


with ThreadPoolExecutor(6) as p:
    s = np.concatenate(list(p.map(sm, range(0, len(g), 150))))
np.save(FOLDER + "/s.npy", s.astype(np.int16))
print(s.shape, time.time() - t0)
T = 500
l, n = label(s > T)
c = np.bincount(l.ravel())
idx = [i for i in np.argsort(-c[1:]) + 1 if c[i] > 400]
print(len(idx))
lut = np.zeros(n + 1, np.int32)
lut[idx] = np.arange(1, len(idx) + 1)
L = lut[l].astype(np.int16)
np.save(FOLDER + "/L.npy", L)
