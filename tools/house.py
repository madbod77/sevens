"""The villa, made of numbers. three.js axes: +x is the way out, +y up, +z the window side. Metres.
(built with the windows on +z, written mirrored: windows on -z, portraits on +z)
salon x 0..8 | gallery 8.4..25.2 (seven bays) | stair hall 25.6..37 | terrace 37.5..47.   -> model/house/geo.npz"""
import numpy as np
rng = np.random.default_rng(77)
X, Y, Z = np.eye(3); G = {}
def add(mat, P, N, UV, F, bake=True):
    P = np.asarray(P, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); F = np.asarray(F, int).reshape(-1, 3)
    g = np.cross(P[F[:,1]] - P[F[:,0]], P[F[:,2]] - P[F[:,0]]); a = np.linalg.norm(g, axis=1); keep = a > 1e-10; F = F[keep]; g = g[keep]
    bad = (g * (N[F[:,0]] + N[F[:,1]] + N[F[:,2]])).sum(1) < 0; F[bad] = F[bad][:, ::-1]
    G.setdefault(mat, []).append((P, N, np.asarray(UV, float).reshape(-1, 2), F))
def grid(nu, nv, skip=None):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij')
    if skip is not None: i, j = i[~skip], j[~skip]
    i, j = i.ravel(), j.ravel(); a = i * nv + j; return np.r_[np.c_[a, a + nv, a + nv + 1], np.c_[a, a + nv + 1, a + 1]]
def ticks(L, step, extra=()):
    e = np.unique(np.round(np.r_[0, L, [x for x in extra if 0 < x < L]], 5)); out = [0.]
    for a, b in zip(e[:-1], e[1:]): k = max(1, int(np.ceil((b - a) / step - 1e-6))); out += list(a + (b - a) * np.arange(1, k + 1) / k)
    return np.array(out)
def wall(mat, o, u, v, L, H, n, holes=(), step=.13, uv0=(0, 0)):
    o, u, v, n = map(lambda a: np.asarray(a, float), (o, u, v, n)); hu = [x for h in holes for x in (h[0], h[2])]; hv = [x for h in holes for x in (h[1], h[3])]
    U, V = ticks(L, step, hu), ticks(H, step, hv); cu, cv = (U[1:] + U[:-1]) / 2, (V[1:] + V[:-1]) / 2; sk = np.zeros((len(cu), len(cv)), bool)
    for h in holes: sk |= ((cu > h[0]) & (cu < h[2]))[:, None] & ((cv > h[1]) & (cv < h[3]))[None]
    A, B = np.meshgrid(U, V, indexing='ij'); P = o + A[..., None] * u + B[..., None] * v
    add(mat, P, np.broadcast_to(n, P.shape), np.dstack([A + uv0[0], B + uv0[1]]), grid(len(U), len(V), sk))
def prof_split(p, ang=38):
    """profile polyline -> vertices with normals, sharp corners split"""
    p = np.asarray(p, float); d = np.diff(p, axis=0); L = np.linalg.norm(d, axis=1); k = L > 1e-9; d = d[k] / L[k][:, None]; p = np.vstack([p[:-1][k], p[-1]]); n = np.c_[d[:,1], -d[:,0]]; q, m, s = [], [], []
    for i in range(len(d)):
        a = n[i] if i == 0 or n[i] @ n[i-1] < np.cos(np.radians(ang)) else n[i] + n[i-1]; b = n[i] if i == len(d)-1 or n[i] @ n[i+1] < np.cos(np.radians(ang)) else n[i] + n[i+1]
        q += [p[i], p[i+1]]; m += [a / np.linalg.norm(a), b / np.linalg.norm(b)]
    return np.array(q), np.array(m)
def run(mat, prof, p0, p1, out, up, step=.3, mo=(0, 0), mh=(0, 0)):
    """extrude a moulding: profile (o, h). mo/mh: how far each end moves along the path per unit of o / h (mitres)"""
    p0, p1, out, up = map(lambda a: np.asarray(a, float), (p0, p1, out, up)); q, m = prof_split(prof); L = np.linalg.norm(p1 - p0); d = (p1 - p0) / L; t = ticks(L, step) / L
    s0 = -(q[:,0]*mo[0] + q[:,1]*mh[0]); s1 = L + q[:,0]*mo[1] + q[:,1]*mh[1]; al = s0 + (s1 - s0) * t[:, None]
    P = p0 + al[..., None]*d + (q[:,0,None]*out + q[:,1,None]*up)[None]; N = np.broadcast_to((m[:,0,None]*out + m[:,1,None]*up)[None], P.shape); w = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    nt, nq = len(t), len(q); i, j = np.meshgrid(np.arange(nt-1), np.arange(0, nq, 2), indexing='ij'); a = (i*nq + j).ravel(); add(mat, P, N, np.dstack([al, np.broadcast_to(w, al.shape)]), np.r_[np.c_[a, a+nq, a+nq+1], np.c_[a, a+nq+1, a+1]])
def frame(mat, prof, o, u, v, n, r, step=.3):
    """moulding around rectangle r = (u0, v0, u1, v1); profile height runs outward from the rectangle"""
    o, u, v = map(lambda a: np.asarray(a, float), (o, u, v)); c = lambda a, b: o + a*u + b*v; a0, b0, a1, b1 = r
    for p, q, up in ((c(a0,b0), c(a1,b0), -v), (c(a1,b0), c(a1,b1), u), (c(a1,b1), c(a0,b1), v), (c(a0,b1), c(a0,b0), -u)): run(mat, prof, p, q, n, up, step, mh=(1, 1))
def lathe(mat, prof, c, seg=20, step_uv=1.):
    q, m = prof_split(prof, 30); t = np.linspace(0, 2*np.pi, seg + 1); C, S = np.cos(t)[:, None], np.sin(t)[:, None]; P = np.dstack([q[:,0]*C, np.broadcast_to(q[:,1], (seg+1, len(q))), q[:,0]*S]) + np.asarray(c, float); N = np.dstack([m[:,0]*C, np.broadcast_to(m[:,1], (seg+1, len(q))), m[:,0]*S])
    nq = len(q); i, j = np.meshgrid(np.arange(seg), np.arange(0, nq, 2), indexing='ij'); a = (i*nq + j).ravel(); add(mat, P, N, np.dstack([np.broadcast_to(t[:, None]*.2, P.shape[:2]), P[..., 1]]), np.r_[np.c_[a, a+nq, a+nq+1], np.c_[a, a+nq+1, a+1]])
def box(mat, lo, hi, step=.4, faces='xXyYzZ'):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); d = hi - lo
    if 'x' in faces: wall(mat, lo, Z, Y, d[2], d[1], -X, step=step)
    if 'X' in faces: wall(mat, lo + d*X, Z, Y, d[2], d[1], X, step=step)
    if 'y' in faces: wall(mat, lo, X, Z, d[0], d[2], -Y, step=step)
    if 'Y' in faces: wall(mat, lo + d*Y, X, Z, d[0], d[2], Y, step=step)
    if 'z' in faces: wall(mat, lo, X, Y, d[0], d[1], -Z, step=step)
    if 'Z' in faces: wall(mat, lo + d*Z, X, Y, d[0], d[1], Z, step=step)
arc = lambda cx, cy, r, a0, a1, k=5: [(cx + r*np.cos(np.radians(a)), cy + r*np.sin(np.radians(a))) for a in np.linspace(a0, a1, k)]
# --- profiles (o: off the wall, h: up / outward)
BASE = [(0,0), (.034,0), (.034,.15), (.03,.156), (.03,.166)] + arc(.012,.166,.018,0,90,5) + [(.012,.19), (.006,.2), (0,.2)]
PANEL = [(0,0), (.006,0), (.008,.006)] + arc(.008,.018,.012,-90,90,6) + [(.012,.032), (.02,.038), (.022,.05), (.012,.058), (.006,.066), (0,.066)]
CASE = [(-.002,0), (.03,0), (.034,.008), (.034,.06), (.026,.066), (.026,.074)] + arc(.026,.092,.018,-90,60,6) + [(.05,.118), (.052,.14), (.03,.15), (0,.15)]
CORN = [(0,-.30), (.02,-.30), (.02,-.255)] + arc(.02,-.235,.02,-90,90,5) + [(.03,-.205), (.034,-.16), (.06,-.12), (.10,-.10), (.10,-.075), (.16,-.075), (.16,-.045)] + [(.16 + .05*np.sin(a), -.045 + .045*(1-np.cos(a))) for a in np.linspace(.3, np.pi/2, 5)] + [(.21,0), (0,0)]
GILT = [(0,0), (.012,0), (.014,.012), (.022,.018)] + arc(.022,.03,.012,-90,60,5) + [(.03,.05), (.05,.07), (.062,.092)] + arc(.056,.106,.018,-20,120,7) + [(.03,.128), (.0,.13)]
RAIL = [(0,0), (.02,0), (.03,.02), (.02,.04), (0,.04)]
def pilaster(mat, x, z, s, y0, y1, w=.36, axis='x'):
    """flat pilaster on a wall that faces s*z (axis x) """
    u = X if axis == 'x' else Z; n = s * (Z if axis == 'x' else X); c = np.array([x, 0, z], float); d = .05; h = y1 - y0
    p = c + y0*Y - u*w/2; wall(mat, p + n*d, u, Y, w, h, n, step=.15)
    for e, m in ((0, -1), (w, 1)): wall(mat, p + e*u, n, Y, d, h, m*u, step=.15)
    frame(mat, [(0,0), (-.012,.004), (-.012,.012), (0,.016)], p + n*d, u, Y, n, (.075, .42, w-.075, h-.42), .3)
    cap = [(0,-.2), (.012,-.2), (.02,-.185), (.012,-.17), (.012,-.09), (.03,-.075), (.055,-.05), (.055,0), (0,0)]; bs = [(0,.0), (.045,.0), (.045,.2), (.03,.215), (.036,.24), (.02,.262), (0,.27)]
    for pr, y in ((cap, y1), (bs, y0)): run(mat, pr, p + n*d + (y-y0)*Y, p + n*d + w*u + (y-y0)*Y, n, Y, .3, mo=(1, 1)); [run(mat, pr, p + e*u + (y-y0)*Y + (0 if e == 0 else 0)*n, p + e*u + d*n + (y-y0)*Y, m*u, Y, .3, mo=(0, 1)) for e, m in ((0, -1), (w, 1))]
def window(zp, xc, y0, y1, w, dep=.34, pane=(2, 5), casing=True, s=1):
    """tall window in a wall z = zp whose room lies at smaller z (s = 1)"""
    a, b = xc - w/2, xc + w/2; n = -s * Z
    for x, m in ((a, 1), (b, -1)): wall('paint', (x, y0, zp), s*Z, Y, dep, y1-y0, m*X, step=.12)
    wall('paint', (a, y1, zp), X, s*Z, w, dep, -Y, step=.12); wall('paint', (a, y0, zp), X, s*Z, w, dep, Y, step=.12)
    if casing: frame('paint', CASE, (0, 0, zp), X, Y, n, (a, y0, b, y1)); run('paint', [(0,0), (.03,0), (.05,.03), (.09,.05), (.09,.075), (0,.085)], (a-.17, y1+.16, zp), (b+.17, y1+.16, zp), n, Y, mo=(1, 1))
    zz = zp + s*(dep - .09); t = .05; f = .07
    for x0, x1, q0, q1 in ((a, a+f, y0, y1), (b-f, b, y0, y1), (a, b, y0, y0+f), (a, b, y1-f, y1), (xc-t*.9, xc+t*.9, y0, y1)): box('paint', (x0, q0, zz-.03), (x1, q1, zz+.03), .5)
    for k in range(1, pane[1]): y = y0 + (y1-y0)*k/pane[1]; box('paint', (a, y-.016, zz-.02), (b, y+.016, zz+.02), .5)
    for q in (.25, .75): box('paint', (a + w*q - .013, y0, zz-.018), (a + w*q + .013, y1, zz+.018), .5)
def drape(xc, z, y0, y1, w0, w1, side, folds=6, amp=.045, tie=None):
    """gathered curtain: hangs from a rod, falls in folds, gently caught on one side"""
    nu, nv = folds*10 + 1, 26; u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); W = w0 + (w1 - w0)*V**1.6; ph = rng.random()*6; k = np.sin(U*folds*2*np.pi + ph + .8*np.sin(U*7 + ph))
    x = xc + side*(U*W); zz = z + amp*k*(.55 + .6*V) + .02*np.sin(U*4 + V*3 + ph); y = y1 - (y1-y0)*V + .0
    P = np.dstack([x, y, zz]); du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    if N[..., 2].mean() > 0: N = -N
    add('sheer', P, N, np.dstack([U*2, V*3]), grid(nu, nv))
def baluster(mat, c, h, r=.062, seg=14):
    p = [(0,0), (r*1.05,0), (r*1.05,.05*h), (r*.62,.08*h), (r*.55,.12*h), (r*.8,.2*h), (r*1.02,.32*h), (r*.92,.42*h), (r*.62,.56*h), (r*.42,.74*h), (r*.4,.82*h), (r*.62,.85*h), (r*.62,.875*h), (r*.42,.9*h), (r*.95,.95*h), (r*.95,h)]; lathe(mat, p, c, seg)
# =========================================================== salon
H = 4.5; SW = 3.6; WZ = [(2.0, 1.5), (5.6, 1.5)]
wall('oak', (0, 0, -SW), X, Z, 8.4, 2*SW, Y, step=.1, uv0=(0, -SW)); wall('paint', (0, H, -SW), X, Z, 8, 2*SW, -Y, step=.2)
wall('paint', (0, 0, -SW), Z, Y, 2*SW, H, X, step=.09)
wall('paint', (0, 0, -SW), X, Y, 8, H, Z, step=.14)
wall('paint', (0, 0, SW), X, Y, 8, H, -Z, [(c-w/2, .14, c+w/2, 3.55) for c, w in WZ], .12)
DW = .98; DH = 3.3
wall('paint', (8, 0, -SW), Z, Y, 2*SW, H, -X, [(SW-DW, 0, SW+DW, DH)], .14)
for c, w in WZ: window(SW, c, .14, 3.55, w)
for c, w in WZ: drape(c - w/2 - .16, SW - .13, .015, 3.72, .34, .30, 1, 5); drape(c + w/2 + .16, SW - .13, .015, 3.72, .34, .30, -1, 5); run('brass', [(.0,-.012), (.012,0), (0,.012), (-.012,0), (0,-.012)], (c-w/2-.26, 3.74, SW-.13), (c+w/2+.26, 3.74, SW-.13), -Z, Y)
for a, b, o, d in (((0,0,-SW), (0,0,SW), X, 1), ((0,0,-SW), (8,0,-SW), Z, 1)): run('paint', BASE, a, b, o, Y, mo=(-1, -1)); run('paint', CORN, np.add(a, (0,H,0)), np.add(b, (0,H,0)), o, Y, mo=(-1, -1))
run('paint', CORN, (0,H,SW), (8,H,SW), -Z, Y, mo=(-1,-1)); run('paint', CORN, (8,H,-SW), (8,H,SW), -X, Y, mo=(-1,-1))
xs = [0] + [e for c, w in WZ for e in (c-w/2-.15, c+w/2+.15)] + [8]
for a, b in zip(xs[::2], xs[1::2]): run('paint', BASE, (a,0,SW), (b,0,SW), -Z, Y)
for a, b in ((-SW, -DW-.15), (DW+.15, SW)): run('paint', BASE, (8,0,a), (8,0,b), -X, Y)
# back wall: one wide panel behind the daybed, two narrow ones
for r in ((-1.62, .42, 1.62, 3.85), (-3.3, .42, -2.16, 3.85), (2.16, .42, 3.3, 3.85)): frame('paint', PANEL, (0,0,0), Z, Y, X, r, .12); frame('paint', [(0,0), (.006,.004), (.006,.014), (0,.018)], (0,0,0), Z, Y, X, (r[0]+.1, r[1]+.1, r[2]-.1, r[3]-.1), .12)
for zc in (-1.89, 1.89): pilaster('paint', 0, zc, 1, 0, H-.3, .32, 'z')
for r in ((.4, .42, 2.5, 3.85), (2.95, .42, 5.05, 3.85), (5.5, .42, 7.6, 3.85)): frame('paint', PANEL, (0,0,-SW), X, Y, Z, r, .2)
for a, b in ((-3.3, -1.4), (1.4, 3.3)): frame('paint', PANEL, (8,0,0), Z, Y, -X, (a, .42, b, 3.85), .2)
frame('paint', PANEL, (0,H,0), X, Z, -Y, (.9, -2.7, 7.1, 2.7), .3); frame('paint', PANEL, (0,H,0), X, Z, -Y, (1.2, -2.4, 6.8, 2.4), .3)
# sconces on the back wall: brass arm, two candles
BULB = []
def sconce(p, n):
    p = np.asarray(p, float); n = np.asarray(n, float); u = np.cross(Y, n); lathe('brass', [(0,-.12), (.02,-.11), (.045,-.02), (.05,.03), (.02,.12), (0,.14)], p + n*.02, 14)
    for s in (-1, 1): e = p + n*.13 + s*u*.1; run('brass', [(-.007,0), (0,-.007), (.007,0), (0,.007), (-.007,0)], p + n*.03, e, Y, np.cross(e-p, Y)/np.linalg.norm(np.cross(e-p, Y)), .1); lathe('brass', [(0,0), (.034,.006), (.036,.014), (.014,.018), (.013,.03)], e, 14); lathe('candle', [(0,.03), (.011,.03), (.011,.12), (0,.124)], e, 10); lathe('bulb', [(0,.122), (.009,.135), (.011,.15), (.006,.172), (0,.185)], e, 10); BULB.append((*(e + .155*Y), 'B', 6))
for zc in (-1.89, 1.89): sconce((.05, 2.05, zc), X)
# side table with a lamp, at the head end of the daybed, within his reach
def table(cx, cz, h=.62, r=.24):
    lathe('wood', [(0,0), (.13,0), (.15,.02), (.12,.045), (.05,.07), (.03,.12), (.036,.2), (.026,.32), (.02,.44), (.034,.52), (.03,.56), (.1,.585), (r-.01,.592), (r,.6), (r,.615), (r-.008,.62), (0,.62)], (cx, 0, cz), 28)
table(.55, 1.95); lathe('brass', [(0,.62), (.07,.62), (.075,.635), (.03,.65), (.018,.69), (.03,.76), (.036,.82), (.02,.88), (.008,.92), (.008,1.0)], (.55, 0, 1.95), 18); lathe('shade', [(.15,.93), (.1,1.17)], (.55, 0, 1.95), 28); BULB.append((.55, 1.05, 1.95, 'B', 22))
# doors to the gallery, standing open
def leaf(mat, hinge, ang, w, h, y0, name=None):
    a = np.radians(ang); u = np.array([np.cos(a), 0, np.sin(a)]); n = np.array([-np.sin(a), 0, np.cos(a)]); o = np.asarray(hinge, float) + y0*Y; t = .045
    for s in (-1, 1):
        q = o + s*n*t/2; wall(mat, q, u, Y, w, h, s*n, step=.16)
        for r in ((.13, .2, w-.13, .95), (.13, 1.12, w-.13, h-.2)): frame(mat, PANEL, q, u, Y, s*n, r, .25)
        lathe('brass' if mat == 'paint' else mat.replace('leaf', 'knob'), [(0,-.02), (.02,-.016), (.026,0), (.02,.016), (0,.02)], q + (w-.07)*u + 1.02*Y + s*n*.045, 12)
    wall(mat, o - n*t/2, n, Y, t, h, -u, step=.3); wall(mat, o + w*u - n*t/2, n, Y, t, h, u, step=.3)
leaf('paint', (8-.03, 0, -DW+.02), 183, .95, DH-.02, .008); leaf('paint', (8-.03, 0, DW-.02), 177, .95, DH-.02, .008)
frame('paint', CASE, (8,0,0), Z, Y, -X, (-DW, -.2, DW, DH)); frame('paint', CASE, (8.4,0,0), Z, Y, X, (-DW, -.2, DW, DH))
for s in (-1, 1): wall('paint', (8, 0, s*DW), X, Y, .4, DH, -s*Z, step=.13)
wall('paint', (8, DH, -DW), X, Z, .4, 2*DW, -Y, step=.13)
# =========================================================== gallery
GX0, BAY, NB = 8.4, 2.4, 7; GX1 = GX0 + BAY*NB; GW = 2.1; SP = 3.72; RISE = .92; WW = 1.34; WT = 3.28
wall('oak', (GX0, 0, -GW), X, Z, GX1-GX0+.4, 2*GW, Y, step=.1, uv0=(GX0, -GW))
wall('paint', (GX0, 0, -GW), X, Y, GX1-GX0, SP, Z, step=.1)
cx = [GX0 + BAY*(i+.5) for i in range(NB)]
wall('paint', (GX0, 0, GW), X, Y, GX1-GX0, SP, -Z, [(c-GX0-WW/2, .02, c-GX0+WW/2, WT) for c in cx], .12)
for c in cx: window(GW, c, .02, WT, WW); [drape(c + s*(WW/2 + .14), GW - .11, .015, WT+.2, .26, .2, -s, 4, .034) for s in (-1, 1)]; run('brass', [(.0,-.01), (.01,0), (0,.01), (-.01,0), (0,-.01)], (c-WW/2-.2, WT+.21, GW-.11), (c+WW/2+.2, WT+.21, GW-.11), -Z, Y)
def vault(x0, x1, w, sp, rise, off=0, step=.14, n=34):
    xs = ticks(x1-x0, step) + x0; t = np.linspace(0, np.pi, n); a, b = w-off, rise-off; Pz, Py = -a*np.cos(t), sp + b*np.sin(t); Nz, Ny = np.cos(t)/a, -np.sin(t)/b; l = np.hypot(Nz, Ny); P = np.dstack([np.broadcast_to(xs[:,None], (len(xs), n)), np.broadcast_to(Py, (len(xs), n)), np.broadcast_to(Pz, (len(xs), n))]); N = np.dstack([np.zeros(P.shape[:2]), np.broadcast_to(Ny/l, P.shape[:2]), np.broadcast_to(Nz/l, P.shape[:2])]); add('paint', P, N, np.dstack([P[...,0], np.broadcast_to(t*w, P.shape[:2])]), grid(len(xs), n)); return t, a, b
vault(GX0, GX1, GW, SP, RISE)
for i in range(NB+1):  # ribs over the pilasters
    x = GX0 + BAY*i; a0, a1 = max(GX0, x-.18), min(GX1, x+.18); t, a, b = vault(a0, a1, GW, SP, RISE, .05, .18)
    for xx, m in ((a0, -1), (a1, 1)):
        P = np.r_[np.c_[np.full(len(t), xx), SP + b*np.sin(t), -a*np.cos(t)], np.c_[np.full(len(t), xx), SP + RISE*np.sin(t), -GW*np.cos(t)]]; k = np.arange(len(t)-1); L = len(t); add('paint', P, np.broadcast_to(m*X, P.shape), P[:, 1:], np.r_[np.c_[k, k+1, k+1+L], np.c_[k, k+1+L, k+L]])
for x, s in ((GX0, 1), (GX1, -1)):  # end walls with the half round above
    op = DW if s == 1 else 1.25; oh = DH if s == 1 else 3.3
    wall('paint', (x, 0, -GW), Z, Y, 2*GW, SP, s*X, [(GW-op, 0, GW+op, oh)], .13); t = np.linspace(0, np.pi, 34); r = np.linspace(0, 1, 8); R, TT = np.meshgrid(r, t, indexing='ij'); P = np.dstack([np.full(R.shape, x), SP + RISE*R*np.sin(TT), -GW*R*np.cos(TT)]); add('paint', P, np.broadcast_to(s*X, P.shape), P[..., 1:], grid(8, 34))
for z, n in ((-GW, Z), (GW, -Z)): run('paint', CORN, (GX0, SP+.02, z), (GX1, SP+.02, z), n, Y, .15)
run('paint', BASE, (GX0,0,-GW), (GX1,0,-GW), Z, Y, .2)
for i in range(NB+1):
    x = np.clip(GX0 + BAY*i, GX0+.18, GX1-.18)
    for z, s in ((-GW, 1), (GW, -1)): pilaster('paint', x, z, s, 0, SP-.28)
for i in range(NB):
    a = cx[i]-WW/2-.15; run('paint', BASE, (GX0+BAY*i,0,GW), (a,0,GW), -Z, Y); run('paint', BASE, (cx[i]+WW/2+.15,0,GW), (GX0+BAY*(i+1),0,GW), -Z, Y)
PW, PH, PY = .96, 1.2, 1.66; SPOT = []
for i, c in enumerate(cx):
    frame('paint', PANEL, (0,0,-GW), X, Y, Z, (c-.86, .4, c+.86, 3.24), .1); frame('paint', [(0,0), (.006,.004), (.006,.014), (0,.018)], (0,0,-GW), X, Y, Z, (c-.78, .48, c+.78, 3.16), .1)
    o = (0, 0, -GW + .02); r = (c-PW/2, PY-PH/2, c+PW/2, PY+PH/2); frame('gilt', GILT, o, X, Y, Z, r, .2); wall(f'art{i}', (r[0]-.004, r[1]-.004, -GW+.028), X, Y, PW+.008, PH+.008, Z, step=.1)
    box('gilt', (r[0]-.12, r[1]-.12, -GW), (r[2]+.12, r[3]+.12, -GW+.022), .6, 'xXyYz')
    box('brass', (c-.13, r[1]-.235, -GW+.004), (c+.13, r[1]-.175, -GW+.012), .1)  # name plate
    y = r[3] + .2; run('brass', [(-.006,0), (0,-.006), (.006,0), (0,.006), (-.006,0)], (c, y, -GW+.02), (c, y+.05, -GW+.22), X, Y, .08); run('brass', [(0,-.022)] + arc(0,0,.022,-90,90,7) + arc(0,0,.02,90,-90,7), (c-.24, y+.05, -GW+.23), (c+.24, y+.05, -GW+.23), Z, Y, .12); SPOT.append((c, y+.02, -GW+.24)); wall('glow', (c-.22, y+.027, -GW+.218), X, Z, .44, .026, -Y, step=.2)
for s in (-1, 1): wall('paint', (GX1, 0, s*1.25), X, Y, .4, 3.3, -s*Z, step=.13)
wall('paint', (GX1, 3.3, -1.25), X, Z, .4, 2.5, -Y, step=.13); frame('paint', CASE, (GX1,0,0), Z, Y, -X, (-1.25, -.2, 1.25, 3.3)); frame('paint', CASE, (GX1+.4,0,0), Z, Y, X, (-1.25, -.2, 1.25, 3.3))
# =========================================================== stair hall
HX0, HX1, HW, HF, LX = 25.6, 37., 4., -1.2, 27.; HH = 4.9; TR, RI = .36, .15; WH = [(30.9, 1.5), (34.3, 1.5)]
wall('lime', (HX0, 0, -HW), X, Z, LX-HX0+.03, 2*HW, Y, step=.12, uv0=(HX0, -HW))
wall('marble', (LX, HF, -HW), X, Z, HX1-LX+.5, 2*HW, Y, step=.11, uv0=(LX, -HW)); wall('paint', (HX0, HH, -HW), X, Z, HX1-HX0, 2*HW, -Y, step=.25)
wall('paint', (HX0, HF, -HW), X, Y, HX1-HX0, HH-HF, Z, step=.15)
wall('paint', (HX0, HF, HW), X, Y, HX1-HX0, HH-HF, -Z, [(c-w/2-HX0, .1-HF, c+w/2-HX0, 3.7-HF) for c, w in WH], .15)
for c, w in WH: window(HW, c, .1, 3.7, w); [drape(c + s*(w/2 + .16), HW - .12, HF+.015, 3.9, .3, .28, -s, 5, .04) for s in (-1, 1)]
wall('paint', (HX0, 0, -HW), Z, Y, 2*HW, HH, X, [(HW-1.25, 0, HW+1.25, 3.3)], .15)
OW, OH = 1.15, 2.5   # front door: half width, top (y)
wall('paint', (HX1, HF, -HW), Z, Y, 2*HW, HH-HF, -X, [(HW-OW, 0, HW+OW, OH-HF)], .15)
for a, b, o in (((HX0,HH,-HW), (HX1,HH,-HW), Z), ((HX0,HH,HW), (HX1,HH,HW), -Z), ((HX0,HH,-HW), (HX0,HH,HW), X), ((HX1,HH,-HW), (HX1,HH,HW), -X)): run('paint', [(p*1.35, q*1.35) for p, q in CORN], a, b, o, Y, mo=(-1, -1))
run('paint', BASE, (LX,HF,-HW), (HX1,HF,-HW), Z, Y); run('paint', BASE, (LX,HF,HW), (HX1,HF,HW), -Z, Y)
for a, b in ((-HW, -OW-.15), (OW+.15, HW)): run('paint', BASE, (HX1,HF,a), (HX1,HF,b), -X, Y); frame('paint', PANEL, (HX1,HF,0), Z, Y, -X, (a+.45 if a < 0 else a+.35, .45, b-.35 if a < 0 else b-.45, 4.9), .2)
for i, xc in enumerate((28.4, 31.2, 34.0)): frame('paint', PANEL, (0,HF,-HW), X, Y, Z, (xc-1.05, .45 if i else 1.65, xc+1.05, 5.3), .2)
for z, s in ((-HW, 1), (HW, -1)): [pilaster('paint', x, z, s, HF, HH-.4, .4) for x in ((29.8, 32.6, 35.4) if s == 1 else (29.3, 32.6, 35.9))]
frame('paint', CASE, (HX1,0,0), Z, Y, -X, (-OW, HF-.2, OW, OH))
for s in (-1, 1): wall('paint', (HX1, HF, s*OW), X, Y, .5, OH-HF, -s*Z, step=.13)
wall('paint', (HX1, OH, -OW), X, Z, .5, 2*OW, -Y, step=.13)
for s, nme in ((1, 'leafa'), (-1, 'leafb')):
    leaf(nme, (HX1+.03, 0, s*OW), -90*s, OW-.004, OH-HF-.02, HF+.01)
# the stair: seven treads, then the floor
SWD = 1.7; NOSE = [(0,-.04), (.028,-.04), (.034,-.034)] + arc(.026,-.012,.012,-30,90,5) + [(0,0)]
for k in range(8):
    x = LX + TR*k; y = -RI*k; wall('lime', (x, y-RI, -SWD), Z, Y, 2*SWD, RI-.03, X, step=.1); run('lime', NOSE, (x, y, -SWD), (x, y, SWD), X, Y, .12)
    if k: wall('lime', (x-TR, y, -SWD), X, Z, TR, 2*SWD, Y, step=.06, uv0=(x, -SWD))
for s in (-1, 1):  # cheek walls
    z0, z1 = sorted((s*SWD, s*(SWD+.34))); x1 = LX + TR*7 + .22; box('lime', (LX, HF, z0), (x1, -.09, z1), .1, 'zZX'); b = [(0,0), (.03,.0), (.045,.02), (.045,.07), (.035,.09), (0,.09)]
    zc = (z0+z1)/2; box('lime', (LX-.02, -.09, z0-.04), (x1+.05, .0, z1+.04), .1)
    wall('lime', (LX, HF, s*(SWD+.34)) if s > 0 else (LX, HF, -HW), Z, Y, HW-SWD-.34, -HF, X, step=.12)
    n = int((HW-SWD-.5)/.2)
    for i in range(n): baluster('lime', (LX-.16, .1, s*(SWD+.5+.2*i)), .72)
    a, b2 = sorted((s*(SWD+.3), s*HW)); box('lime', (LX-.28, 0, a), (LX-.03, .1, b2), .2); box('lime', (LX-.29, .82, a), (LX-.02, .92, b2), .2); box('lime', (LX-.31, 0, zc-.17), (LX+.0, 1.0, zc+.17), .15)
    # stone urn on the end of each cheek wall
    lathe('lime', [(0,0), (.13,0), (.13,.03), (.07,.05), (.05,.09), (.07,.12), (.16,.2), (.2,.3), (.205,.38), (.19,.43), (.23,.46), (.235,.49), (.2,.495), (.18,.45), (0,.44)], (x1-.2, 0, zc), 28)
# chandelier: brass, twelve candles
def chandelier(c, R=.62, n=12):
    c = np.asarray(c, float); lathe('brass', [(0,-.42), (.03,-.4), (.05,-.34), (.02,-.28), (.05,-.2), (.11,-.12), (.12,-.04), (.05,.02), (.02,.1), (.035,.2), (.05,.3), (.02,.38), (.012,.5), (.012,1.9), (.09,1.95), (.1,2.0)], c, 20)
    for i in range(n):
        a = 2*np.pi*i/n; d = np.array([np.cos(a), 0, np.sin(a)]); r = R if i % 2 else R*.66; h = 0 if i % 2 else .2; ts = np.linspace(0, 1, 11); q = c + np.outer(.05 + (r-.05)*ts, d) + np.outer(-.08 + h*ts - .17*np.sin(np.pi*ts*1.05) + .06*ts, Y)
        for p0, p1 in zip(q[:-1], q[1:]): f = (p1-p0)/np.linalg.norm(p1-p0); s = np.cross(f, Y); s /= np.linalg.norm(s); run('brass', [(-.009,0), (0,-.009), (.009,0), (0,.009), (-.009,0)], p0, p1, s, np.cross(s, f), .2)
        e = q[-1]; lathe('brass', [(0,-.01), (.045,.004), (.05,.014), (.02,.018), (.016,.035)], e, 14); lathe('candle', [(0,.03), (.012,.03), (.012,.13), (0,.134)], e, 8); lathe('bulb', [(0,.132), (.01,.146), (.012,.16), (.007,.184), (0,.198)], e, 8)
    BULB.append((*c, 'B', 90))
chandelier((32.6, 2.9, 0))
# =========================================================== facade and terrace
FX = 37.5; TX1 = 47.; TW = 8.
wall('lime', (FX, HF, -TW), X, Z, TX1-FX, 2*TW, Y, step=.16, uv0=(FX, -TW))
wall('stone', (FX, HF, -TW), Z, Y, 2*TW, 6.6-HF, X, [(TW-OW, 0, TW+OW, OH-HF)], .5)
# balustrades
def rail(p0, p1):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); L = np.linalg.norm(p1-p0); d = (p1-p0)/L; out = np.cross(d, Y)
    for o, m in ((1, 1), (-1, -1)): run('lime', [(.0,0), (.15,0), (.15,.13), (.12,.15), (0,.15)], p0, p1, m*out, Y, .2); run('lime', [(0,.86), (.12,.86), (.15,.9), (.17,.92), (.17,.98), (.14,1.0), (0,1.0)], p0, p1, m*out, Y, .2)
    n = int(L/2.35); [box('lime', np.minimum(q-.21*abs(d)-.19*abs(out), q+.21*abs(d)+.19*abs(out)), np.maximum(q-.21*abs(d)-.19*abs(out), q+.21*abs(d)+.19*abs(out)) + 1.03*Y, .2) for q in (p0 + d*L*i/n for i in range(n+1))]
    for i in range(n):
        a, b = L*i/n + .21, L*(i+1)/n - .21; k = int(round((b-a)/.215)); [baluster('lime', p0 + d*(a + (b-a)*(j+.5)/k) + .15*Y, .71, .068, 12) for j in range(k)]
rail((TX1-.4, HF, -TW+.4), (TX1-.4, HF, TW-.4)); rail((FX+3.2, HF, TW-.4), (TX1-.8, HF, TW-.4)); rail((TX1-.8, HF, -TW+.4), (FX+3.2, HF, -TW+.4))
lathe('lime', [(.86,0), (.86,.02), (.84,.03), (.84,.1), (.85,.11), (.85,.125), (.835,.14), (0,.14)], (42.3, HF, 0), 72)  # low round podium
# --- helpers that only cast light and shade in the bake
SHADE = {}
def proxy(lo, hi): SHADE.setdefault('p', []).append((lo, hi))
proxy((.42, .26, -.98), (1.14, .46, .98)); proxy((.45, .46, -.62), (1.0, .66, .95)); proxy((.5, .46, .7), (1.05, .72, .97)); [proxy((x-.03, 0, z-.03), (x+.03, .27, z+.03)) for x in (.5, 1.08) for z in (-.92, .92)]
MZ = np.array([1, 1, -1.]); out = {}
for m, L in G.items():
    P, N, U, F, k = [], [], [], [], 0
    for p, n, u, f in L: P.append(p*MZ); N.append(n*MZ); U.append(np.c_[1-u[:,0], u[:,1]] if m[:3] == 'art' else u); F.append(f[:, ::-1] + k); k += len(p)
    out[m+'_P'] = np.concatenate(P).astype(np.float32); out[m+'_N'] = np.concatenate(N).astype(np.float32); out[m+'_U'] = np.concatenate(U).astype(np.float32); out[m+'_F'] = np.concatenate(F).astype(np.uint32)
    print(f'{m:9s} {k:7d} v {len(out[m+"_F"]):7d} f')
print('total', sum(len(v) for k, v in out.items() if k.endswith('_P')))
np.savez('model/house/geo.npz', **out, bulbs=np.array([b[:3] for b in BULB])*MZ, power=np.array([b[4] for b in BULB]), spots=np.array(SPOT)*MZ, proxies=np.array([[np.minimum(np.multiply(a, MZ), np.multiply(b, MZ)), np.maximum(np.multiply(a, MZ), np.multiply(b, MZ))] for a, b in SHADE['p']]))
