"""Tileable material textures, made here: leather grain, fine foam/nubuck grain, flat cotton weave (normal maps) and cork (colour)."""
import numpy as np
from scipy.ndimage import gaussian_filter as g
from scipy.spatial import cKDTree
from PIL import Image
n = 512; rng = np.random.default_rng(77); yy, xx = np.mgrid[:n, :n]; Q = np.c_[xx.ravel(), yy.ravel()].astype(float)
def cells(m, relax=2):
    p = rng.random((m, 2)) * n
    for it in range(relax + 1):
        t = np.vstack([p + [a*n, b*n] for a in (-1,0,1) for b in (-1,0,1)]); d, i = cKDTree(t).query(Q, k=2)
        if it < relax: j = i[:,0] % m; base = np.floor_divide(i[:,0], m); sh = np.array([[a*n, b*n] for a in (-1,0,1) for b in (-1,0,1)])[base]; q = Q - sh; p = np.c_[np.bincount(j, q[:,0], m), np.bincount(j, q[:,1], m)] / np.maximum(np.bincount(j, minlength=m), 1)[:,None] % n
    return d.reshape(n, n, 2), (i[:,0] % m).reshape(n, n)
def nmap(h, k, name):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; v = np.dstack([-dx, dy, np.ones_like(h)]); v /= np.linalg.norm(v, axis=2)[:,:,None]
    Image.fromarray(((v*.5+.5)*255).round().astype(np.uint8)).save(f'site/assets/img/{name}.webp', quality=88, method=6)
d, _ = cells(1500); e = d[...,1] - d[...,0]; peb = np.clip(e / 9, 0, 1)**.6; d2, _ = cells(5200, 1); peb2 = np.clip((d2[...,1]-d2[...,0]) / 5, 0, 1)**.7
nz = lambda s: (lambda a: a / a.std())(g(rng.standard_normal((n, n)), s, mode='wrap'))
nmap(g(peb*1.0 + peb2*.22 + nz(1.2)*.03, .8, mode='wrap'), 1.5, 'grain')
nmap(g(nz(.8)*.5 + nz(1.8)*.6 + nz(5)*.35, .5, mode='wrap'), .55, 'fine')
# plain weave: two sets of threads, over and under
c = 32; u = xx % c / c; v = yy % c / c; a = np.abs(np.sin(np.pi*u)); b = np.abs(np.sin(np.pi*v)); s = ((xx // c + yy // c) % 2 == 0); fl = .5 + .5*np.sin(2*np.pi*(xx+yy)/8); w = np.where(s, a*(.55+.45*b) + .06*fl, b*(.55+.45*a) + .06*(.5+.5*np.sin(2*np.pi*(xx-yy)/8))); nmap(g(w, 1, mode='wrap'), 3.2, 'weave')
d, i = cells(900, 1); rr = rng.random(900); hue = rng.random(900); base = np.array([176, 128, 82.]); dark = np.array([112, 72, 42.]); lite = np.array([206, 164, 116.])
m = rr[i][...,None]; col = np.where(m < .16, dark*(.8+hue[i][...,None]*.5), base*(1-m*.55) + lite*m*.55); edge = np.clip((d[...,1]-d[...,0]) / 5, 0, 1)[...,None]; col = col*(.80+.20*edge) + (nz(.9)*5)[...,None]; col = np.dstack([g(col[...,k], .7, mode='wrap') for k in range(3)])
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save('site/assets/img/cork.webp', quality=86, method=6)
