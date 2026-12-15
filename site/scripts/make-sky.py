"""Paints the night sky behind the Sourdough site: a Milky Way band, stars, dust lanes and a mountain ridge.

Everything is drawn from seeded noise, so no photo or outside image is used. Run from the site folder:
    python3 scripts/make-sky.py
It writes public/sky-2400.webp and public/sky-1280.webp (wide), and public/sky-phone.webp (tall). Needs numpy and Pillow.
"""
import numpy as np
from PIL import Image, ImageFilter
import sys
TALL = 'tall' in sys.argv
W, H = (1080, 1920) if TALL else (2560, 1440)
rng = np.random.default_rng(42)

def noise(scale, seed):
    r = np.random.default_rng(seed)
    gw, gh = max(2, int(W / scale)), max(2, int(H / scale))
    small = Image.fromarray(r.random((gh, gw)).astype(np.float32), mode='F')
    return np.asarray(small.resize((W, H), Image.BICUBIC), dtype=np.float32)

def fbm(base, octaves, seed, gain=0.55):
    total = np.zeros((H, W), np.float32); amp = 1.0; norm = 0
    for i in range(octaves):
        total += amp * noise(base / (2 ** i), seed + i); norm += amp; amp *= gain
    return total / norm

def box(a, r, axis):
    r = max(1, int(r))
    pad = [(0, 0)] * a.ndim; pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
    hi = np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis=axis)
    lo = np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)

def blur(a, radius):
    r = max(1, round(radius * 0.9))
    for _ in range(3):
        a = box(box(a, r, 0), r, 1)
    return a

y, x = np.mgrid[0:H, 0:W].astype(np.float32)
# Band runs from the lower left to the upper right, gently curved.
p0 = np.array([0.08 * W, 1.05 * H]); p1 = np.array([0.98 * W, -0.05 * H])
direction = (p1 - p0) / np.linalg.norm(p1 - p0); normal = np.array([-direction[1], direction[0]])
along = ((x - p0[0]) * direction[0] + (y - p0[1]) * direction[1]) / np.linalg.norm(p1 - p0)
across = (x - p0[0]) * normal[0] + (y - p0[1]) * normal[1]
across = across + 0.06 * H * np.sin(along * 3.1) 
sigma = 0.24 * W if TALL else 0.16 * H
core = np.exp(-((along - 0.42) / 0.28) ** 2)
profile = np.exp(-(across / sigma) ** 2)
wide = np.exp(-(across / (sigma * 2.2)) ** 2)
clouds = fbm(110, 7, 1)
clouds = np.clip((clouds - 0.38) * 2.6, 0, 1.4)
fine = np.clip((fbm(18, 4, 5) - 0.3) * 1.8, 0, 1.3)
band = profile * (0.3 + 0.8 * core) * (0.12 + clouds) * (0.45 + 0.75 * fine) * 0.62 + 0.10 * wide * (0.6 + 0.4 * core)
# Dark dust lanes, strongest along the middle of the band.
dust_noise = fbm(90, 6, 20)
lane = np.exp(-((across - 0.18 * sigma * np.sin(along * 9)) / (0.38 * sigma)) ** 2)
dust = np.clip((dust_noise - 0.40) * 3.2, 0, 1) * lane
ridged = 1 - np.abs(2 * fbm(55, 5, 40) - 1)
fil = np.clip((ridged - 0.78) * 6, 0, 1) * profile
band = band * (1 - 0.88 * np.clip(dust + 0.5 * fil, 0, 1))
band = blur(band, 1.5) * 0.4 + band * 0.6

tint = fbm(300, 3, 60)
warm = np.stack([1.0, 0.86, 0.68])
cool = np.stack([0.52, 0.66, 1.0])
violet = np.stack([0.78, 0.62, 1.0])
mixw = (np.clip(core * 0.85, 0, 1) * np.clip((0.75 - along) / 0.35, 0, 1))[..., None]
mixv = np.clip((tint - 0.45) * 3, 0, 1)[..., None]
band_color = (warm * mixw + cool * (1 - mixw)) * (1 - 0.5 * mixv) + violet * 0.5 * mixv
img = band[..., None] * band_color * 1.25

# Pink glowing gas clouds along the band.
for i in range(9):
    t = 0.15 + 0.75 * rng.random(); off = (rng.random() - 0.5) * sigma * 1.2
    cx = p0[0] + direction[0] * t * np.linalg.norm(p1 - p0) + normal[0] * off
    cy = p0[1] + direction[1] * t * np.linalg.norm(p1 - p0) + normal[1] * off
    rad = (0.02 + 0.04 * rng.random()) * H
    blob = np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * rad ** 2)))
    img += blob[..., None] * np.array([0.9, 0.3, 0.55]) * (0.05 + 0.07 * rng.random())

# Sky: deep navy, a little lighter toward the horizon.
sky = (np.array([0.008, 0.014, 0.05]) + np.array([0.02, 0.05, 0.14]) * (y / H)[..., None] ** 2.2)
img += sky

# Stars, crowded into the band.
stars = np.zeros((H, W, 3), np.float32)
n = 1100000
sx = rng.random(n) * W; sy = rng.random(n) * H
keep = rng.random(n) < 0.08 + 0.92 * np.clip(band[sy.astype(int), sx.astype(int)] * 2.4, 0, 1)
sx, sy = sx[keep], sy[keep]
mag = rng.pareto(2.2, sx.size) * 0.06 + 0.025
temp = rng.random(sx.size)
colors = np.where(temp[:, None] < 0.6, [0.85, 0.9, 1.0], np.where(temp[:, None] < 0.85, [1.0, 0.95, 0.85], [1.0, 0.8, 0.62]))
np.add.at(stars, (sy.astype(int), sx.astype(int)), colors * mag[:, None])
glow = np.stack([blur(stars[..., c], 2.2) for c in range(3)], -1)
img += stars * 1.6 + glow * 3.0
# A few bright stars with a soft halo.
for i in range(45):
    cx, cy = rng.random() * W, rng.random() * H * 0.8
    r = 0.8 + rng.random() * 1.1
    halo = np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * (r * 3) ** 2)))
    core_px = np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * r ** 2)))
    c = np.array([0.9, 0.93, 1.0]) if rng.random() < 0.7 else np.array([1.0, 0.88, 0.75])
    img += (core_px[..., None] * 1.6 + halo[..., None] * 0.08) * c

# Horizon glow behind the mountains.
img += np.exp(-((H * 0.86 - y) / (0.12 * H)) ** 2)[..., None] * np.array([0.05, 0.08, 0.16]) * (y < H * 0.9)[..., None]

# Tone map.
out = 1 - np.exp(-img * 1.7)
out = np.clip(out, 0, 1) ** (1 / 1.15)

# Mountains: a hazy far ridge and a dark near ridge.
def ridge(base_frac, amp_frac, seed, rough):
    r = np.random.default_rng(seed)
    pts = 2 ** 10 + 1
    h = np.zeros(pts); h[0], h[-1] = r.random(), r.random()
    step, scale = pts - 1, 1.0
    while step > 1:
        half = step // 2
        for i in range(half, pts - 1, step):
            h[i] = (h[i - half] + h[i + half]) / 2 + (r.random() - 0.5) * scale
        step = half; scale *= rough
    h = (h - h.min()) / (h.max() - h.min())
    xs = np.linspace(0, pts - 1, W)
    return H * base_frac - np.interp(xs, np.arange(pts), h) * H * amp_frac
far = ridge(0.90, 0.10, 7, 0.55) if TALL else ridge(0.90, 0.17, 7, 0.55)
near = ridge(0.985, 0.09, 11, 0.5) if TALL else ridge(0.99, 0.20, 11, 0.5)
far_mask = (y >= far[None, :])
near_mask = (y >= near[None, :])
haze = np.array([0.055, 0.07, 0.12])
out = np.where(far_mask[..., None], haze * (1 - 0.5 * ((y - far[None, :]) / (H * 0.2)).clip(0, 1))[..., None], out)
out = np.where(near_mask[..., None], np.array([0.012, 0.016, 0.03]), out)
# Soft edge on the ridges.
im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
if TALL:
    im.save('public/sky-phone.webp', quality=62, method=6)
    print('wrote public/sky-phone.webp')
else:
    im.resize((2400, 1350), Image.LANCZOS).save('public/sky-2400.webp', quality=74, method=6)
    im.resize((1280, 720), Image.LANCZOS).save('public/sky-1280.webp', quality=72, method=6)
    print('wrote public/sky-2400.webp and public/sky-1280.webp')
    import subprocess
    subprocess.run([sys.executable, '-I', __file__, 'tall'], check=True)
