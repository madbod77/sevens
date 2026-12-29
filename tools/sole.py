"""model/raw.npz (the scan-like shoe) -> model/sole.npz: a clean sole, modelled as distance fields.
Seven layers: insole, cork, foam, midsole, the two sevens, outsole (the upper is tools/upper.py). x: toe +, y: up, z: symmetric."""
import numpy as np, sys
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree
H = float(sys.argv[1]) if len(sys.argv) > 1 else .002
R = np.load('model/raw.npz')
# --- plan outline: star-shaped, symmetric, smooth
P = np.concatenate([R['midsole_P'], R['outsole_P']]); P = P[(P[:,1] < -.10) & (P[:,1] > -.215)]
x, z = P[:,0], np.abs(P[:,2]); th = np.arctan2(z, x); n = 361; b = np.linspace(0, np.pi, n); r = np.array([np.hypot(x, z)[np.abs(th - t) < .012].max() for t in b])
q = np.c_[r*np.cos(b), r*np.sin(b)]; q[0,1] = q[-1,1] = 0
def arc(q, m): s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, s[-1], m); return np.c_[np.interp(t, s, q[:,0]), np.interp(t, s, q[:,1])]
half = arc(q, 1200); full = np.vstack([half, half[-2:0:-1] * [1, -1]]); full = np.c_[gaussian_filter1d(full[:,0], 26, mode='wrap'), gaussian_filter1d(full[:,1], 26, mode='wrap')]
print('outline', full.min(0).round(4), full.max(0).round(4))
# --- heights along the shoe
xs = np.linspace(-.5, .5, 201)
def prof(PP, f, sm=5): v = np.array([f(PP[np.abs(PP[:,0]-a) < .01]) for a in np.clip(xs, -.47, .47)]); return gaussian_filter1d(v, sm, mode='nearest')
bot = prof(R['outsole_P'], lambda p: p[:,1].min(), 6); rim = prof(R['midsole_P'], lambda p: np.percentile(p[:,1], 99.6), 6) + .004
rim[xs < -.40] = np.minimum(rim[xs < -.40], rim[np.searchsorted(xs, -.40)] + .003)
fx = lambda v: (lambda X: np.interp(X, xs, v))
np.savez('model/profile.npz', outline=full, xs=xs, bot=bot, rim=rim)
# --- grid
gx = np.arange(-.512, .512 + H, H, np.float32); gy = np.arange(-.236, -.05, H, np.float32); gz = np.arange(-.194, .194 + H, H, np.float32)
XX, ZZ = np.meshgrid(gx, gz, indexing='ij'); pts = np.c_[XX.ravel(), ZZ.ravel()]
dense = arc(np.vstack([full, full[:1]]), 12000); d, i = cKDTree(dense).query(pts); tan = np.roll(dense, -3, 0)[i] - np.roll(dense, 3, 0)[i]; v = pts - dense[i]
sgn = np.sign(tan[:,0]*v[:,1] - tan[:,1]*v[:,0]); D2 = (d * -sgn).reshape(XX.shape).astype(np.float32)
if D2[len(gx)//2, len(gz)//2] > 0: D2 = -D2
D = D2[:, None, :]; X = gx[:, None, None]; Y = gy[None, :, None]; Z = gz[None, None, :]
B = fx(bot)(gx)[:, None, None].astype(np.float32); T = fx(rim)(gx)[:, None, None].astype(np.float32)
smax = lambda a, b, r: np.maximum(a, b) + np.maximum(r - np.abs(a - b), 0)**2 / (4*r)
smin = lambda a, b, r: -smax(-a, -b, r)
# --- the seven: bar + slanted leg, both ends parallel to the leg
yt, yi, yb, k, leg, dx = -.1140, -.1375, -.24, .80, .056, -.171
def poly(p):
    p = np.asarray(p, float); XY = np.stack(np.meshgrid(gx, gy, indexing='ij'), -1); best = np.full(XY.shape[:2], 1e9); ins = np.zeros(XY.shape[:2], bool)
    for a, b_ in zip(p, np.roll(p, -1, 0)):
        e = b_ - a; w = XY - a; t = np.clip((w @ e) / (e @ e), 0, 1); best = np.minimum(best, np.linalg.norm(w - t[..., None]*e, axis=-1))
        c = (a[1] <= XY[...,1]) != (b_[1] <= XY[...,1]); 
        with np.errstate(divide='ignore', invalid='ignore'): ins ^= c & (XY[...,0] < (b_[0]-a[0]) * (XY[...,1]-a[1]) / (b_[1]-a[1]) + a[0])
    return np.where(ins, -best, best).astype(np.float32)[:, :, None]
at = lambda x0, y: x0 + k*(yt - y)           # x of a slanted line that starts at x0 on the top edge
xo, xf = -.262, -.1015                       # outer edge of the leg, front end of the bar (on the top edge)
seven = lambda s: [(xf+s, yt), (at(xf,yi)+s, yi), (at(xo+leg,yi)+s, yi), (at(xo+leg,yb)+s, yb), (at(xo,yb)+s, yb), (xo+s, yt)]
hole = lambda x1, x2: [(at(x1,yi), yi), (at(x2,yi), yi), (at(x2,yb), yb), (at(x1,yb), yb)]
rnd = lambda p, r: poly(p)  # corners are softened later by the smooth intersections
s1, s2 = poly(seven(0)), poly(seven(dx)); h2, h1 = poly(hole(xf, xo+leg)), poly(hole(xo, xo+leg+dx))
# --- side wall: a little belly, narrower at the rim
t = np.clip((Y - B) / (T - B), 0, 1); wall = D + .0045*np.clip(t - .55, 0, 1)**1.5*3 - .0012
MB = B + .0245
mid = smax(smax(wall, Y - T, .012), MB - Y, .005)
floor = T - .036
mid = smax(mid, -smax(D + .0225, floor - Y, .006), .004)
cut = np.minimum(np.minimum(h1, h2), np.minimum(s1, s2) - .0009)
G = {}
G['midsole'] = smax(mid, -cut, .0045)
face = smax(wall + .0008, MB + .0006 - Y, .003)
seg = lambda s: smax(smax(s, face, .0045), Y - (yt + .0002), .003)
G['seven1'], G['seven2'] = seg(s1), seg(s2)
# --- outsole: rubber plate, a recessed ribbed top, chevron tread
out = smax(smax(D - .0008, Y - (MB - .0006), .003), B - Y, .014)
ch = np.abs(((X + np.abs(Z)*.51) / .034) % 1 - .5) * .034 * .89     # distance to a groove line, 27 degrees like the stem of the mark
out = smax(out, -np.maximum(np.maximum(ch - .0042, D + .016), Y - B - .006), .003)
rib = np.abs(((X - np.abs(Z)*.51) / .022) % 1 - .5) * .022 * .89
pad = np.abs(X + .245) - .205                                     # under the openings the plate is flat, with the mark of the brand sunk into it
out = smax(out, -np.maximum(np.maximum(np.maximum(.0030 - rib, D + .022), .006 - pad), MB - .0042 - Y), .0022)
def mark(p):
    p = np.asarray(p, float); p = np.c_[-(p[:,0] - 59)/78*.19 - .245, (62 - p[:,1])/78*.19]; XZ = np.stack([XX, ZZ], -1); best = np.full(XX.shape, 1e9); ins = np.zeros(XX.shape, bool)
    for a, e_ in zip(p, np.roll(p, -1, 0)):
        e = e_ - a; w = XZ - a; t = np.clip((w @ e) / (e @ e), 0, 1); best = np.minimum(best, np.linalg.norm(w - t[..., None]*e, axis=-1)); c = (a[1] <= XZ[...,1]) != (e_[1] <= XZ[...,1])
        with np.errstate(divide='ignore', invalid='ignore'): ins ^= c & (XZ[...,0] < (e_[0]-a[0]) * (XZ[...,1]-a[1]) / (e_[1]-a[1]) + a[0])
    return np.where(ins, -best, best).astype(np.float32)[:, None, :]
mk = np.minimum(mark([[17,23],[98.6,23],[100.9,26.8],[61.5,101],[51.2,101],[88.2,31.2],[17,31.2]]), mark([[17,37.8],[77,37.8],[43.5,101],[33.3,101],[62.4,46],[17,46]]))
out = smax(out, -np.maximum(mk, MB - .0042 - Y), .0016)
G['outsole'] = out
# --- inside the cup
f0 = floor + .0008; a, b_, c = f0 + .013, f0 + .0195, f0 + .025
hx = (X / .034) % 1 - .5; hz = ((Z / .034) + .5) % 1 - .5; dots = np.hypot(hx, hz) * .034 - .0072
G['foam'] = smax(smax(smax(D + .0245, Y - a, .005), f0 - Y, .004), -np.maximum(np.maximum(dots, D + .044), a - .007 - Y), .003)
G['cork'] = smax(smax(D + .025, Y - b_, .0025), a + .0004 - Y, .0025)
cup = .005 * np.clip(1 + (D + .026) / .035, 0, 1)**2 * np.clip((.12 - X) / .3, 0, 1)
G['insole'] = smax(smax(D + .026, Y - c - cup, .0035), b_ + .0004 - Y + -cup*0, .0025)

def nets(g):
    s = g < 0; idx = np.zeros(s.shape, np.int32)
    nx, ny, nz = [m - 1 for m in g.shape]; acc = np.zeros((nx, ny, nz, 3), np.float32); cnt = np.zeros((nx, ny, nz), np.int8)
    C = [(i, j, l) for i in (0,1) for j in (0,1) for l in (0,1)]
    for p in C:
        for ax in range(3):
            if p[ax]: continue
            e = list(p); e[ax] = 1; A = g[p[0]:p[0]+nx, p[1]:p[1]+ny, p[2]:p[2]+nz]; Bb = g[e[0]:e[0]+nx, e[1]:e[1]+ny, e[2]:e[2]+nz]
            m = (A < 0) != (Bb < 0); w = np.nonzero(m); t = A[w] / (A[w] - Bb[w]); o = np.tile(np.array(p, np.float32), (len(t), 1)); o[:, ax] = t
            acc[w] += o; cnt[w] += 1
    c = np.nonzero(cnt); vid = np.full(cnt.shape, -1, np.int32); vid[c] = np.arange(len(c[0])); V = np.stack(c, 1) + acc[c] / cnt[c][:, None]
    F = []
    for ax in range(3):
        u, w = [(1,2),(2,0),(0,1)][ax]; a_ = [slice(None)]*3; b2 = [slice(None)]*3; a_[ax] = slice(0,-1); b2[ax] = slice(1,None)
        A = s[tuple(a_)]; Bb = s[tuple(b2)]; m = A != Bb; e = np.stack(np.nonzero(m), 1); fl = A[m]
        ok = (e[:,u] > 0) & (e[:,w] > 0) & (e[:,u] < cnt.shape[u]) & (e[:,w] < cnt.shape[w]); e = e[ok]; fl = fl[ok]
        q = []
        for du, dw in ((1,1),(0,1),(0,0),(1,0)): o = e.copy(); o[:,u] -= du; o[:,w] -= dw; q.append(vid[o[:,0], o[:,1], o[:,2]])
        q = np.stack(q, 1); q[~fl] = q[~fl][:, ::-1]; F += [q[:, [0,1,2]], q[:, [0,2,3]]]
    return V, np.concatenate(F)
O = {}
for n_, g in G.items():
    g = np.broadcast_to(g, (len(gx), len(gy), len(gz))).astype(np.float32); V, F = nets(g)
    gr = np.stack([map_coordinates(a, V.T, order=1, mode='nearest') for a in np.gradient(g)], 1)
    for _ in range(2):   # pull the vertices onto the surface
        val = map_coordinates(g, V.T, order=1, mode='nearest'); V = V - (val / H)[:, None] * gr / (np.sum((gr/H)**2, 1)[:, None] + 1e-9) / H * H / H if False else V
    N = gr / (np.linalg.norm(gr, axis=1)[:, None] + 1e-12); W = V * H + [gx[0], gy[0], gz[0]]
    fn = np.cross(W[F[:,1]]-W[F[:,0]], W[F[:,2]]-W[F[:,0]]); 
    if (fn * N[F[:,0]]).sum() < 0: F = F[:, ::-1]
    O[n_+'_P'], O[n_+'_N'], O[n_+'_F'] = W.astype(np.float32), N.astype(np.float32), F.astype(np.int32); print(n_, len(W), len(F), W.min(0).round(3), W.max(0).round(3))
np.savez('model/sole.npz', **O)
