"""Reads the slices of the CT scan into one block of numbers."""

from folder import FOLDER
import subprocess, struct, sys, numpy as np, os
from concurrent.futures import ThreadPoolExecutor


def one(n):
    b = subprocess.run(["gzip", "-dc", f"{FOLDER}/slices/{n}.Z"], capture_output=True).stdout
    o = 2394
    f = lambda k: struct.unpack(">f", b[o + k : o + k + 4])[0]
    assert b[:4] == b"IMGF", n
    im = np.frombuffer(b[3416 : 3416 + 512 * 512 * 2], ">i2").reshape(512, 512).astype(np.int16)
    return im, (n, f(50), f(126), f(130), f(134), f(138), len(b))


with ThreadPoolExecutor(8) as p:
    r = list(p.map(one, range(1001, 2735)))
v = np.stack([x[0] for x in r])
m = np.array([x[1] for x in r])
np.save(FOLDER + "/vol.npy", v)
np.save(FOLDER + "/meta.npy", m)
print(v.shape, v.min(), v.max())
