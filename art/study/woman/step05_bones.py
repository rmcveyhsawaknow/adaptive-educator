"""Gives every point of bone to one of 15 kinds of bones. It grows from the numbered pieces of dense bone."""

from folder import FOLDER
import numpy as np, time
from scipy.ndimage import label, find_objects
from skimage.segmentation import watershed

t0 = time.time()
s = np.load(FOLDER + "/s.npy")
L = np.load(FOLDER + "/L.npy")
C = "skull jaw spine ribs breastbone collarbones blades humerus forearm hand pelvis femur kneecap lowerleg foot junk".split()
K = {n: i + 1 for i, n in enumerate(C)}
A = {}


def a(n, *i):
    for j in i:
        A[j] = K[n]


a("spine", 43, 44, 52, 53, 54, 55, 57, 63, 66, 69, 83, 100, 8)
a("ribs", 46, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 38, 39, 40, 50, 51, 58, 62, 65, 106)
a("breastbone", 74)
a("collarbones", 16, 18)
a("blades", 13, 14)
a(
    "hand",
    41,
    45,
    47,
    49,
    56,
    59,
    60,
    61,
    64,
    68,
    70,
    71,
    72,
    75,
    77,
    79,
    80,
    84,
    88,
    89,
    90,
    92,
    95,
    96,
    97,
    98,
    101,
    103,
    107,
)
for i in (80,):
    A[i] = K["foot"]
a("pelvis", 9, 10)
a("femur", 2, 3, 76, 82)
a("kneecap", 21, 22)
a("lowerleg", 4, 5)
a("foot", 12, 15, 17, 19, 37, 48, 73, 78, 81, 85, 86, 87, 93, 99, 105)
a("lowerleg", 42, 91, 108, 35)
a("breastbone", 67, 94, 102, 104)
lut = np.zeros(L.max() + 1, np.uint8)
for i, v in A.items():
    lut[i] = v
M = lut[L]
q = (L == 31) & (np.arange(300)[None, :, None] < 147)
M[q] = K["breastbone"]
z = np.arange(len(s))[:, None, None]
y = np.arange(300)[None, :, None]
# lowest spine
sac = (M == K["spine"]) & (z > 750 - 0.63 * (np.minimum(y, 204) - 174))
M[sac] = K["pelvis"]
# the elbows leave the picture: toward its round edge everything gets brighter, so take that off
yy, xx = np.mgrid[90:390, 0:512]
r = np.hypot(yy - 255.5, xx - 255.5)
for z0 in range(280, 760, 20):
    b = s[z0 : z0 + 20]
    for side in (xx < 150, xx > 360):
        ref = None
        for r0 in np.arange(200, 256, 1.0):
            e = side & (r >= r0) & (r < r0 + 1)
            v = b[:, e]
            w = v[v > -60]
            if len(w) < 60:
                continue
            m = np.percentile(w, 40)
            if ref is None:
                ref = m
            b[:, e] = v - max(0, m - ref)
s[:, r > 253.5] = -1000
M[:, r > 253.5] = 0
np.save(FOLDER + "/s2.npy", s)
# a rib that touches the spine
q = (L == 8) & (z < 600) & ((np.arange(512)[None, None, :] > 284) | (np.arange(512)[None, None, :] < 200))
M[q] = K["ribs"]
del q
b = M[300:480, 60:150, 215:285]
b[(s[300:480, 60:150, 215:285] > 300) & (b == 0)] = K["breastbone"]


def comps(T, box, rule, mn=300):
    z0, z1, y0, y1, x0, x1 = box
    q = s[z0:z1, y0:y1, x0:x1]
    l, n = label(q > T)
    c = np.bincount(l.ravel())
    for i, o in enumerate(find_objects(l), 1):
        if c[i] < mn:
            continue
        v = rule(
            (
                o[0].start + z0,
                o[0].stop + z0,
                o[1].start + y0,
                o[1].stop + y0,
                o[2].start + x0,
                o[2].stop + x0,
            ),
            c[i],
        )
        if v:
            r = M[z0:z1, y0:y1, x0:x1][o]
            r[l[o] == i] = K[v]


def head(b, n):
    if n > 200000:
        return "skull"
    if n > 20000:
        return "jaw"
    if b[1] <= 165 and b[3] < 110:
        return "skull"
    if b[2] > 125 and 200 < b[4] and b[5] < 300:
        return "spine"


comps(900, (0, 275, 0, 300, 172, 325), head, 200)
arm = lambda b, n: "humerus" if b[0] < 320 else "forearm" if b[0] > 520 else None
comps(1000, (270, 740, 0, 300, 0, 92), lambda b, n: arm(b, n) if b[0] < 700 else None)
comps(1000, (270, 700, 0, 300, 408, 512), arm)
comps(
    700,
    (1500, 1734, 0, 300, 230, 380),
    lambda b, n: "lowerleg" if b[0] < 1560 else "foot",
    200,
)
W = np.zeros(s.shape, np.uint8)


def run(z0, z1):
    q = np.clip(-(s[z0:z1].astype(np.int16) // 10), -200, 200).astype(np.int16)
    return watershed(q, M[z0:z1].astype(np.int32), mask=s[z0:z1] > 170).astype(np.uint8)


from concurrent.futures import ProcessPoolExecutor

R = [(0, 480, 0, 420), (360, 960, 420, 900), (840, 1340, 900, 1290), (1220, 1734, 1290, 1734)]
with ProcessPoolExecutor(2) as p:
    for (a0, a1, b0, b1), w in zip(R, p.map(run, [r[0] for r in R], [r[1] for r in R])):
        W[b0:b1] = w[b0 - a0 : b1 - a0]
        print(a0, time.time() - t0, flush=True)
np.save(FOLDER + "/W.npy", W)

# cartilage between the ribs and the breastbone: denser than muscle, less dense than bone
from scipy.ndimage import gaussian_filter, binary_opening, binary_dilation

g = np.load(FOLDER + "/body.npy", mmap_mode="r")[290:600, 130:300, 130:380].astype(np.float32) - 1024
c = gaussian_filter(np.clip(g, -100, 250), 1.6)
w = W[290:600, 40:210, 130:380]
m = (c > 88) & (s[290:600, 40:210, 130:380] > 40)
m = binary_opening(m, iterations=2) | ((w == 4) | (w == 5))
yy = np.arange(170)[None, :, None]
m &= ~binary_dilation((w > 0) & (w != 4) & (w != 5), iterations=2)
l, n = label(m & (w != 4))
k = np.bincount(l.ravel())
near = np.unique(l[(w == 5)])
print(
    "cart",
    [
        (int(i), int(k[i]), [(o.start, o.stop) for o in find_objects((l == i).astype(int))[0]])
        for i in near
        if i and k[i] > 200
    ],
)
np.save(FOLDER + "/cart.npy", m)
print({n: int((W == i).sum()) for n, i in K.items()})
