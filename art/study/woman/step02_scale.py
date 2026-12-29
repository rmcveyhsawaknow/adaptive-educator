"""Brings all slices to pixels of one size. The scan was made with several."""

from folder import FOLDER
import numpy as np
from scipy.ndimage import affine_transform

v = np.load(FOLDER + "/vol.npy", mmap_mode="r")
m = np.load(FOLDER + "/meta.npy")
j = int(np.argmax(np.diff(m[:, 2]) > 5))
print("jump after index", j, m[j], m[j + 1])
P = 0.9375
out = np.empty(v.shape, np.int16)
for i in range(len(v)):
    s = P / m[i, 1]
    out[i] = (
        v[i]
        if abs(s - 1) < 1e-6
        else affine_transform(v[i], [s, s], offset=255.5 * (1 - s), order=1, cval=0, output=np.int16)
    )
np.save(FOLDER + "/grid.npy", out)
