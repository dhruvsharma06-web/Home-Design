"""B4 house textures: three oak laminates and two marbles, painted procedurally after the photographed swatches and slabs.
All tile seamlessly (FFT-filtered noise is periodic by construction, drawn lines are wrapped). Deterministic.

  python tools/make_textures.py                       every texture
  python tools/make_textures.py oak_grey marble_white only files whose name starts with one of these
"""
import os
import sys
import time
from functools import lru_cache

import numpy as np
import scipy.fft as sf
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
TAU = 2 * np.pi


# ---------------------------------------------------------------- helpers
def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


@lru_cache(4)
def freqs(n):
    return sf.rfftfreq(n, 1 / n)[None, :].astype(np.float32), sf.fftfreq(n, 1 / n)[:, None].astype(np.float32)


def shape(n, seed, amp):
    """white noise filtered by amp(kx, ky), k in cycles per tile; unit variance"""
    kx, ky = freqs(n)
    f = sf.rfft2(np.random.default_rng(seed).standard_normal((n, n), np.float32), workers=-1)
    f *= amp(kx, ky)
    f[0, 0] = 0
    r = sf.irfft2(f, (n, n), workers=-1).astype(np.float32)
    return r / r.std()


def cloud(n, seed, lo, hi, beta=1.0):
    """isotropic noise with features between 1/lo and 1/hi of the tile"""
    def amp(kx, ky):
        k = np.hypot(kx, ky) + 1e-3
        return k ** -beta * (1 - np.exp(-(k / lo) ** 4)) * np.exp(-(k / hi) ** 2)
    return shape(n, seed, amp)


def streak(n, seed, length, width, ang=0.0, soft=1.0):
    """noise stretched along an angle; length and width in pixels (about one standard feature)"""
    ca, sa = np.cos(ang), np.sin(ang)

    def amp(kx, ky):
        a, b = (kx * ca + ky * sa) * length / n, (-kx * sa + ky * ca) * width / n
        return (1 + (3 * a) ** 2) ** -soft * np.exp(-(2.2 * b) ** 2)
    return shape(n, seed, amp)


def warp(img, dx=0.0, dy=0.0):
    n = img.shape[0]
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    return map_coordinates(img, [y + dy, x + dx], order=1, mode='grid-wrap', prefilter=False)


def tone(img, target):
    """exact mean colour"""
    img = img.copy()
    t = hexrgb(target)
    for _ in range(4):
        img *= (t / np.clip(img, 0, 255).mean((0, 1), dtype=np.float64)).astype(np.float32)
    return img


def save(name, img, q=88):
    a = np.clip(img + np.random.default_rng(9).uniform(0, 1, img.shape[:2])[..., None], 0, 255).astype(np.uint8)
    Image.fromarray(a).save(os.path.join(OUT, name), quality=q, optimize=True, subsampling=0 if name.endswith('_n.jpg') else 2)


def normal(h, k):
    """height field (up = towards the viewer) to a tangent space normal map, OpenGL (+Y up)"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * k
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * k
    nrm = np.stack([-dx, dy, np.ones_like(h)], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    return nrm * 127.5 + 127.5


def mix(img, col, a):
    return img + (np.asarray(col, np.float32) - img) * a[..., None]


# ---------------------------------------------------------------- oaks (grain along U)
@lru_cache(1)
def oak_grey():
    """1.2 m: crown cut leaves side by side; growth rings are circles cut by a plane whose depth drifts along the board.
    Each ring starts with a band of open pores (dark, half of them limed) and ends in smooth tan wood with a brown edge"""
    n, mm = 1024, 1200 / 1024
    rng = np.random.default_rng(12)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    w = streak(n, 1, 260, 60) * 5 + streak(n, 2, 80, 18) * 1.3
    yy = (y + w) % n
    ws = np.array([1.0, 1.25, 0.85, 1.15, 0.9]); L = len(ws); edge = np.concatenate([[0], np.cumsum(ws / ws.sum() * n)])
    leaf = np.clip(np.searchsorted(edge, yy, 'right') - 1, 0, L - 1)
    cen = (edge[:-1] + edge[1:]) / 2 + rng.uniform(-16, 16, L)
    t = np.arange(n) / n
    dep = np.stack([58 + 33 * np.interp((t + i * 0.381 + 0.03 * np.sin(TAU * (t + r))) % 1, [0, a, 1], [-1, 1, -1]) + 1.5 * np.sin(TAU * (3 * t + q))
                    for i, (a, q, r) in enumerate(zip([0.68, 0.34, 0.7, 0.3, 0.66], rng.random(L), rng.random(L)))])
    Y = (yy - cen[leaf]) * mm; D = dep[leaf, x.astype(int)]
    q = np.sqrt((Y * 1.05) ** 2 + D ** 2) / 10.5 + leaf * 23.7
    q += np.interp(q, np.arange(200), rng.uniform(-0.3, 0.3, 200)) + 0.06 * streak(n, 3, 70, 8) + 0.075 * streak(n, 9, 22, 2.6)
    k = np.floor(q).astype(int); f = q - k
    st = rng.uniform(0.55, 1.0, 400)[k % 400]; wd = rng.uniform(0.26, 0.62, 400)[(k * 7) % 400]
    early = np.exp(-(f / wd) ** 1.6) * ss(0, 0.05, f) * st; late = ss(0.6, 1, f) ** 2 * st
    ink = rng.uniform(0.15, 1, 400)[(k * 3) % 400]; front = np.exp(-(f / (0.5 * wd)) ** 2) * ss(0, 0.04, f)      # limed pores sit on the ring edge, open dark ones behind; rings differ
    p1, p2, p3 = streak(n, 4, 20, 0.9), streak(n, 5, 17, 0.9), streak(n, 6, 60, 1.4)
    dark = np.clip(ss(-0.1, 1.4, p1) * (0.12 + 1.05 * early * (1 - 0.55 * front * ink)), 0, 1)
    lime = np.clip(ss(-0.1, 1.3, p2) * (0.05 + 1.25 * front * ink), 0, 1)
    tn = streak(n, 7, 500, 26) * 0.7 + rng.uniform(-1, 1, L)[leaf] * 0.6
    img = np.empty((n, n, 3), np.float32); img[:] = (176, 151, 133)
    img += (tn * 3.6)[..., None] * (1, 0.96, 0.9) + (p3 * 2.8)[..., None]
    img = mix(img, (132, 107, 91), late * 0.5)
    img = mix(img, (122, 108, 100), np.clip(early * (1.05 - 0.6 * front * ink), 0, 1) * 0.9)
    img = mix(img, (84, 72, 66), dark * 0.66)
    img = mix(img, (226, 216, 206), lime * 0.8)
    h = -dark * 0.9 - lime * 0.6 + p3 * 0.05 + streak(n, 8, 9, 1.2) * 0.04
    return tone(img, '#9C897C'), normal(h, 0.4)


@lru_cache(1)
def oak_canterbury():
    """0.8 m: pale board with fine grain, crossed by thin stepped saw marks, reads as linen"""
    n = 1024
    jag = streak(n, 21, 60, 5) * 0.55 + cloud(n, 22, 2, 9) * 2.0             # neighbouring rows slip a little: the saw marks look stepped
    up = np.pi / 2
    c1, c2, c3, c4 = (warp(streak(n, 26 + i, l, w, up), jag) for i, (l, w) in enumerate([(70, 0.9), (150, 1.0), (30, 0.9), (110, 5)]))
    g1, g2, g3, g4 = streak(n, 23, 85, 0.95), streak(n, 24, 18, 0.9), streak(n, 25, 380, 16), streak(n, 33, 160, 5)
    m1, m2 = ss(-1.5, 1.0, cloud(n, 29, 4, 18)), ss(-1.3, 1.3, cloud(n, 30, 4, 18))
    saw = np.clip(ss(0.75, 2.1, c1) * (0.3 + 0.7 * m1) + ss(1.1, 2.5, c2) * 0.8, 0, 1)
    grain = np.clip(ss(0.75, 2.2, g1) * (0.35 + 0.65 * m2), 0, 1)
    lift = np.clip(ss(1.0, 2.4, c3) * 0.8 * m2 + ss(1.0, 2.4, g2) * 0.7, 0, 1)
    img = np.empty((n, n, 3), np.float32); img[:] = (217, 203, 192)
    img += (g1 * 1.6 + g2 * 2.3 + c1 * 1.3 + c3 * 1.8 + c4 * 1.7 + g3 * 1.6 + g4 * 1.6)[..., None] + (g3 * 0.5)[..., None] * (0.6, -0.3, -0.5)
    img = mix(img, (146, 124, 114), saw * 0.60)
    img = mix(img, (152, 130, 120), grain * 0.50)
    img = mix(img, (244, 236, 228), lift * 0.5)
    h = -saw * 0.6 - grain * 0.7 + lift * 0.8 + (g2 + c3) * 0.07
    return tone(img, '#CFC0B5'), normal(h, 0.4)


@lru_cache(1)
def oak_silver():
    """1.0 m: straight close grain, thin russet pores, calm"""
    n = 1024
    w = streak(n, 41, 240, 40) * 2.4 + streak(n, 42, 34, 9) * 0.7
    a, b, c, d, e = (warp(streak(n, 43 + i, *s), 0, w) for i, s in enumerate([(120, 0.95), (42, 0.9), (420, 4.0), (700, 24), (240, 1.6)]))
    m = ss(-1.0, 1.3, warp(streak(n, 48, 420, 9), 0, w))
    pore = np.clip(ss(0.45, 1.9, a) * (0.2 + 0.8 * m) + ss(0.8, 2.2, b) * (0.25 + 0.5 * m) + ss(1.3, 2.8, e) * 0.5, 0, 1)
    fine = streak(n, 49, 5, 0.8)
    img = np.empty((n, n, 3), np.float32); img[:] = (190, 175, 163)
    img += (a * 1.7 + b * 1.9 + c * 2.0 + d * 1.5 + fine * 2.0)[..., None] + (c * 0.35)[..., None] * (0.8, 0, -0.7)
    img = mix(img, (128, 100, 87), pore * 0.60)
    img = mix(img, (216, 205, 195), ss(0.9, 2.4, -a) * 0.45)
    h = -pore * 0.8 + b * 0.05 + fine * 0.10
    return tone(img, '#B5A498'), normal(h, 0.38)


# ---------------------------------------------------------------- marbles, 2048 px = 3 m
N = 2048


class Ink:
    """hairlines drawn at double size, wrapped round the tile"""
    def __init__(self):
        self.im = Image.new('L', (N * 2, N * 2)); self.d = ImageDraw.Draw(self.im)

    def path(self, pts, a, w=2):
        """pts in pixels of the tile, a = strength 0..1 per segment"""
        p = np.asarray(pts) * 2; S = N * 2
        for ox in (-S, 0, S):
            for oy in (-S, 0, S):
                q = p + (ox, oy)
                if q[:, 0].max() < -4 or q[:, 1].max() < -4 or q[:, 0].min() > S + 4 or q[:, 1].min() > S + 4: continue
                for i in range(len(q) - 1):
                    self.d.line([*q[i], *q[i + 1]], fill=int(255 * a[min(i, len(a) - 1)]), width=w)

    def get(self):
        return np.asarray(self.im.reduce(2), np.float32) / 255


def walk(rng, x, y, ang, steps, step, jit, drift=0.05):
    """angular line round a main direction: short straight pieces with kinks"""
    a = ang + rng.normal(0, jit); out = [(x, y)]
    for _ in range(steps):
        ang += rng.normal(0, drift)
        if rng.random() < 0.42: a = ang + rng.normal(0, jit)
        s = step * rng.uniform(0.4, 1.6); x += np.cos(a) * s; y += np.sin(a) * s; out.append((x, y))
    return out


def fade(rng, k, top):
    t = np.linspace(0, 1, k); return top * np.sin(np.pi * np.clip(t, 0.06, 0.94)) ** 0.6 * rng.uniform(0.35, 1, k)


class Lens:
    """one whitish feathered lens of a band: crisp on one side, melting into the stone on the other"""
    def __init__(self, rng, x, y, ang, length, wide, amp):
        self.x, self.y, self.ang, self.L, self.w, self.amp = x, y, ang, length, wide, amp
        self.wob = [(rng.uniform(0.35, 1) * length * k, f, rng.uniform(0, TAU)) for k, f in ((0.022, 0.8), (0.012, 2.1), (0.006, 4.7))]
        self.side = rng.choice([-1, 1]); self.nx = rng.integers(0, N, 2)

    def mid(self, t):
        return sum(a * np.sin(TAU * f * t + p) for a, f, p in self.wob)

    def at(self, t, off=0.0):
        a, s = (t - 0.5) * self.L, self.mid(t) + off; c, n = np.cos(self.ang), np.sin(self.ang)
        return self.x + a * c - s * n, self.y + a * n + s * c

    def paint(self, acc, md, fi, wisp):
        c, n = np.cos(self.ang), np.sin(self.ang); m = self.w * 5 + 70
        hx, hy = abs(c) * self.L / 2 + abs(n) * m, abs(n) * self.L / 2 + abs(c) * m
        X = np.arange(int(self.x - hx), int(self.x + hx)); Y = np.arange(int(self.y - hy), int(self.y + hy)); ix = np.ix_(Y % N, X % N)
        dx, dy = (X - self.x)[None, :].astype(np.float32), (Y - self.y)[:, None].astype(np.float32)
        t = (dx * c + dy * n) / self.L + 0.5; env = np.sin(np.pi * np.clip(t, 0, 1))
        j, j2 = (np.roll(md, self.nx + o, (0, 1))[ix] for o in (0, 700))
        s = (-dx * n + dy * c - self.mid(t) + fi[ix] * (1.2 + 2.2 * env) + j * 5) * self.side
        w = (2.5 + self.w * env ** 0.8) * np.clip(1 + 0.4 * j2, 0.35, 2)
        u = dx * c + dy * n; ws = map_coordinates(wisp, [(s * self.side - 0.07 * u + self.nx[0]) % N, (u + self.nx[1]) % N], order=1, mode='grid-wrap', prefilter=False)
        core = np.exp(-(np.where(s < 0, s / 0.45, s / 1.3) / w) ** 2); glow = np.exp(-(np.where(s < 0, s / 1.5, s / 3.6) / w) ** 2)
        v = env ** 0.55 * self.amp * (core * np.clip(0.50 + 0.21 * ws, 0.1, 1.0) + 0.30 * glow)
        acc[ix] = acc[ix] + v * (1 - acc[ix])


@lru_cache(2)
def beige(seed):
    rng = np.random.default_rng(seed); s = seed * 100
    md, fi, fi2 = cloud(N, s + 2, 5, 22, 1.2), cloud(N, s + 3, 14, 150, 1.5), cloud(N, s + 4, 14, 160, 1.0)
    rust, brown, pale, spot = Ink(), Ink(), Ink(), Ink()

    # bands: a few broken chains of lenses wandering down to the right, and faint strays
    wisp = streak(N, s + 20, 120, 6); lens = []
    for i, (yy, cnt) in enumerate([(0.12, 3), (0.40, 2), (0.60, 3), (0.86, 2)]):
        x, y = (i * 0.37 + rng.uniform(0, 0.2)) * N, (yy + rng.uniform(-0.05, 0.05)) * N; ang = rng.uniform(-0.05, 0.25)
        for _ in range(cnt):
            L = rng.uniform(420, 980); lens.append(Lens(rng, x, y, ang, L, rng.uniform(11, 25), rng.uniform(0.5, 0.78)))
            nxt = float(np.clip(ang + rng.normal(0.05, 0.13), -0.08, 0.42)); g = L * rng.uniform(0.62, 0.9)
            x += np.cos((ang + nxt) / 2) * g; y += np.sin((ang + nxt) / 2) * g + rng.normal(0, 16); ang = nxt
    big = len(lens)
    lens += [Lens(rng, *rng.uniform(0, N, 2), rng.normal(0.34, 0.25), rng.uniform(140, 420), rng.uniform(3, 9), rng.uniform(0.15, 0.42)) for _ in range(14)]
    band = np.zeros((N, N), np.float32)
    for l in lens: l.paint(band, md, fi, wisp)

    # body: fine even grain with soft clouds, a breath of pink and olive
    img = np.empty((N, N, 3), np.float32); img[:] = (190, 173, 153)
    c1, c2, c3, gr = cloud(N, s + 5, 2, 8, 1.0), cloud(N, s + 6, 10, 60, 0.8), cloud(N, s + 7, 60, 300, 0.5), cloud(N, s + 8, 250, 1000, 0.0)
    img += (c1 * 1.7 + c2 * 1.7 + c3 * 1.7 + gr * 1.8)[..., None]
    img += (cloud(N, s + 9, 1.5, 7, 0.8) * 1.0)[..., None] * (1, -0.2, -0.3)
    img = mix(img, (207, 193, 175), ss(0.8, 3.2, fi2) * 0.30)
    img = mix(img, (158, 141, 121), ss(0.8, 3.4, -np.roll(fi2, 700, 0)) * 0.24)
    img = mix(img, (234, 225, 212), np.clip(band, 0, 1) * 0.9)

    for l in lens[:big]:                                                   # crackle inside the bands, mostly along them
        for _ in range(int(l.L / 17)):
            t = rng.uniform(0.05, 0.95); p = l.at(t, l.side * rng.normal(0.4, 0.8) * l.w); k = int(rng.integers(5, 30))
            q = walk(rng, *p, l.ang + rng.normal(0.06, 0.16), k, 4.5, 0.45); (brown if rng.random() < 0.65 else rust).path(q, fade(rng, k, rng.uniform(0.35, 1) ** 1.8))
            if rng.random() < 0.3:
                m = int(rng.integers(3, 9)); brown.path(walk(rng, *q[int(rng.integers(0, k))], l.ang + rng.choice([-1, 1]) * rng.uniform(0.6, 1.5), m, 4.5, 0.45), fade(rng, m, 0.5))
    for i in range(8):                                                     # rusty nets between the bands
        cx, cy = rng.uniform(0, N, 2); r = rng.uniform(50, 130)
        for _ in range(int(rng.integers(6, 14))):
            k = int(rng.integers(8, 38)); q = walk(rng, cx + rng.normal(0, r), cy + rng.normal(0, r * 0.6), rng.choice([0.15, 0.7, 1.7, -0.5]) + rng.normal(0, 0.2), k, 5, 0.6, 0.12)
            (rust if rng.random() < 0.6 else brown).path(q, fade(rng, k, rng.uniform(0.4, 1)))
    for i in range(14):                                                    # long straight hairlines
        k = int(rng.integers(26, 80)); (rust if i % 2 else brown).path(walk(rng, *rng.uniform(0, N, 2), rng.normal(0.68, 0.16), k, 7, 0.14), fade(rng, k, rng.uniform(0.45, 0.95)))
    for _ in range(1000):                                                  # tiny hairs everywhere
        k = int(rng.integers(2, 9)); brown.path(walk(rng, *rng.uniform(0, N, 2), rng.uniform(0, TAU), k, 3.6, 0.5), fade(rng, k, rng.uniform(0.12, 0.5)))
    for _ in range(900):                                                   # pale fossils
        k = int(rng.integers(1, 5)); pale.path(walk(rng, *rng.uniform(0, N, 2), rng.uniform(0, TAU), k, 2.4, 0.45), [rng.uniform(0.12, 0.8)], int(rng.integers(2, 6)))
    for _ in range(120):                                                   # dark specks
        k = int(rng.integers(1, 4)); spot.path(walk(rng, *rng.uniform(0, N, 2), rng.uniform(0, TAU), k, 2.2, 1.2), [rng.uniform(0.25, 0.8)], int(rng.integers(2, 5)))
    img = mix(img, (234, 225, 212), pale.get() * 0.7)
    img = mix(img, (108, 88, 70), brown.get() * 0.8)
    img = mix(img, (158, 102, 64), rust.get() * 0.85)
    return mix(img, (84, 74, 64), spot.get() * 0.8)


@lru_cache(2)
def white(seed):
    """veins are the wrapped lines of ny*v - nx*u = whole number, bent by noise; the bend stays below the slope so they never curl"""
    s = seed * 100; y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    lo, md, fi, uf = cloud(N, s + 1, 1, 3, 1.2), cloud(N, s + 2, 4, 12, 1.2), cloud(N, s + 3, 12, 60, 1.1), cloud(N, s + 4, 60, 300, 1)

    def vein(ny, nx, k, a, cover, core, halo, sh=0.0):
        ph = ny * y - nx * x + sh + a * np.roll(lo, k * 391, (0, 1)) + a * 0.16 * np.roll(md, k * 211, 1) + a * 0.045 * np.roll(fi, k * 97, 0) + 0.0008 * uf
        d = (ph - np.round(ph)) * N / np.hypot(nx, ny)
        on = ss(cover, cover + 1.4, np.roll(cloud(N, s + 10 + k, 1.5, 6, 0.9), 0)); w = 0.45 + ss(-1.2, 2.0, np.roll(md, k * 450, 0)) * 0.7
        lean = 1 / (1 + np.exp(-4 * np.roll(lo, k * 700, 1))); hw = halo * w * np.where(d > 0, 0.25 + 0.75 * lean, 1 - 0.75 * lean)
        return np.exp(-(d / (core * w)) ** 2) * on, np.exp(-np.abs(d) / hw) * on

    c1, h1 = vein(2, 1, 1, 0.075, -1.4, 2.3, 44)
    c2, h2 = vein(3, 2, 2, 0.12, -0.2, 1.4, 20, 0.4)
    c3, h3 = vein(3, -1, 3, 0.11, 0.3, 1.1, 9, 0.2)
    c4, h4 = vein(6, 4, 4, 0.22, 0.4, 0.9, 6)
    gold = ss(-0.9, 1.3, cloud(N, s + 20, 2, 9, 1))
    img = np.empty((N, N, 3), np.float32); img[:] = (243, 240, 235)
    img += (cloud(N, s + 21, 2, 10, 1.2) * 1.2 + cloud(N, s + 22, 14, 120, 0.8) * 1.0 + cloud(N, s + 23, 300, 1000, 0) * 0.9)[..., None]
    img = mix(img, (224, 221, 216), ss(0.4, 2.6, cloud(N, s + 24, 2, 8, 1.3)) * 0.35)
    smoke = (0.68 + 0.16 * md + 0.14 * fi).clip(0.15, 1)
    H, C = np.clip(h1 * 0.62 + h2 * 0.42 + h3 * 0.26 + h4 * 0.16, 0, 1) * smoke, np.clip(c1 * 0.7 + c2 * 0.6 + c3 * 0.5 + c4 * 0.36, 0, 1)
    g = gold[..., None]
    img += (lerp(np.array([190, 187, 183], np.float32), np.array([214, 200, 176], np.float32), g) - img) * H[..., None]
    img += (lerp(np.array([146, 142, 137], np.float32), np.array([180, 150, 105], np.float32), g) - img) * (C * 0.62)[..., None]
    return img


def tiles(slab, seed, joint, line):
    """six polished tiles, 1.5 x 1.0 m, cut from shuffled parts of another slab, laid with 2 mm joints"""
    rng = np.random.default_rng(seed); out = np.empty_like(slab); ys = [0, 683, 1366, 2048]; H = 682
    src = np.roll(slab, rng.integers(0, N, 2), (0, 1))
    cells = [(r, c) for r in range(3) for c in range(2)]
    for (r, c), j in zip(cells, [3, 0, 4, 5, 1, 2]):
        a, b = cells[j]; t = src[a * 683:a * 683 + H, b * 1024:b * 1024 + 1024]
        if (r + c) % 2: t = t[::-1, ::-1]
        h = ys[r + 1] - ys[r]; t = np.pad(t, ((0, h - H), (0, 0), (0, 0)), 'edge')
        out[ys[r]:ys[r + 1], c * 1024:c * 1024 + 1024] = t * (1 + rng.uniform(-0.01, 0.01)) * (1 + rng.uniform(-0.003, 0.003, 3))
    cov = np.zeros((N, N), np.float32); half = 2 / 3000 * N / 2
    for e in ys[:3]: cov[[e, e - 1]] = half
    for e in (0, 1024): cov[:, [e, e - 1]] = half
    return mix(out, joint, cov * line)


def marble_beige(): return tone(beige(5), '#BFAE9A')
def marble_floor(): return tone(tiles(beige(12), 3, (134, 117, 99), 0.85), '#BFAE9A')
def marble_white(): return white(7)
def marble_white_floor(): return tiles(white(8), 4, (176, 170, 160), 0.8)


def kota(seed, polished):
    """Kota Brown limestone in 2 x 2 ft tiles, four to a 1.22 m square: warm khaki brown, soft mottling, faint bedding lines"""
    n = 1024; h = n // 2; rng = np.random.default_rng(seed)
    big, mid, fine = cloud(n, seed, 1, 7, 1.4), cloud(n, seed + 1, 6, 40, 1.0), cloud(n, seed + 2, 60, 330, 0.4); bed = streak(n, seed + 3, 420, 16, 0.12)
    v = 0.016 * big + 0.011 * mid + (0.010 if polished else 0.018) * fine + 0.012 * bed; red = ss(0.4, 2.2, cloud(n, seed + 4, 2, 12, 1.2))
    img = np.array([156, 138, 117], np.float32) * (1 + v[..., None]); img = mix(img, (158, 132, 106), red * 0.16); out = np.empty_like(img)
    for r in range(2):
        for c in range(2):
            t = np.roll(img, rng.integers(0, n, 2), (0, 1))[:h, :h]; t = np.rot90(t, int(rng.integers(0, 4)))
            out[r * h:(r + 1) * h, c * h:(c + 1) * h] = t * (1 + rng.uniform(-0.022, 0.022))
    cov = np.zeros((n, n), np.float32)
    for e in (0, h): cov[[e, e - 1]] = 1; cov[:, [e, e - 1]] = 1
    return mix(out, (112, 97, 81), cov * 0.8), cov, 0.9 * fine + 0.8 * mid + 0.5 * bed


def kota_floor(): return tone(kota(21, False)[0], '#A19482')
def kota_wall(): return tone(kota(33, True)[0], '#B4A795')
def kota_floor_n(): _, cov, hgt = kota(21, False); return normal(hgt * 0.5 - cov * 3, 0.35)


JOBS = {f'oak_{k}_{s}.jpg': (lambda f=f, i=i: f()[i]) for k, f in (('grey', oak_grey), ('canterbury', oak_canterbury), ('silver', oak_silver)) for i, s in enumerate('cn')}
JOBS.update({'marble_beige_c.jpg': marble_beige, 'marble_floor_c.jpg': marble_floor, 'marble_white_c.jpg': marble_white, 'marble_white_floor_c.jpg': marble_white_floor, 'kota_floor_c.jpg': kota_floor, 'kota_wall_c.jpg': kota_wall, 'kota_floor_n.jpg': kota_floor_n})

if __name__ == '__main__':
    want = [os.path.basename(a) for a in sys.argv[1:]]
    for name, job in JOBS.items():
        if want and not any(name.startswith(w) for w in want): continue
        t0 = time.time(); img = job(); save(name, img)
        m = np.clip(img, 0, 255).mean((0, 1), dtype=np.float64).round().astype(int)
        print(f'{name:28s} mean #{m[0]:02X}{m[1]:02X}{m[2]:02X}  {os.path.getsize(os.path.join(OUT, name)) // 1024:5d} KB  {time.time() - t0:.1f} s')
