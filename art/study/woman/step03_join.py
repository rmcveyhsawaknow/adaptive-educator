"""Joins the two halves of the scan. The table moved between them."""

from folder import FOLDER
import numpy as np
from scipy.ndimage import gaussian_filter, shift

g = np.load(FOLDER + "/grid.npy")
a = gaussian_filter(np.clip(g[984].astype(float) - 1024, -200, 1500), 1.0)
b = gaussian_filter(np.clip(g[985].astype(float) - 1024, -200, 1500), 1.0)
w = a > 100
F = np.fft.ifft2(
    np.fft.fft2(np.clip(a, 200, None) - 200) * np.conj(np.fft.fft2(np.clip(b, 200, None) - 200))
).real
y, x = np.unravel_index(F.argmax(), F.shape)
y = y - 512 if y > 256 else y
x = x - 512 if x > 256 else x
print("coarse shift y,x", y, x)
best = None
for dy in np.arange(y - 2, y + 2.01, 0.5):
    for dx in np.arange(x - 2, x + 2.01, 0.5):
        e = np.mean((shift(b, (dy, dx), order=1) - a)[100:400, 60:450] ** 2)
        if best is None or e < best[0]:
            best = (e, dy, dx)
print(
    best,
    "normal step err",
    np.mean(
        (gaussian_filter(np.clip(g[983].astype(float) - 1024, -200, 1500), 1.0) - a)[100:400, 60:450] ** 2
    ),
)
_, dy, dx = best
for i in range(985, len(g)):
    g[i] = shift(g[i], (dy, dx), order=1, cval=0)
np.save(FOLDER + "/body.npy", g)
