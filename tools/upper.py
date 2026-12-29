"""model/raw.npz -> model/upper.npz: the whole upper in one piece, trimmed along the sole and closed underneath, calmer leather.
Labels stay per part (toe, upper, tongue, laces, lining) so each keeps its own material; `last` is the new closed underside."""
import numpy as np, scipy.sparse as sp
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
R = np.load('model/raw.npz'); Q = np.load('model/profile.npz'); O = Q['outline']; xs = Q['xs']; rim = Q['rim'] - .004
names = ['toe', 'upper', 'tongue', 'laces', 'lining']; PP = []; FF = []; L = []; off = 0; src = []
for i, n in enumerate(names): PP.append(R[n+'_P']); FF.append(R[n+'_F'].astype(np.int64) + off); L.append(np.full(len(FF[-1]), i)); src.append(np.arange(len(PP[-1]))); off += len(PP[-1])
P = np.concatenate(PP).astype(float); F = np.concatenate(FF); L = np.concatenate(L)
_, w = np.unique(np.round(P, 5), axis=0, return_inverse=True); w = w.ravel(); nv = w.max() + 1; V = np.zeros((nv, 3)); V[w] = P; W = F[...].copy(); W = w[F]
dn = np.vstack([O, O[:1]]); 
def D2(x, z):
    d, i = cKDTree(dn).query(np.c_[x, z]); return -d * np.where(True, 1, 1)
cy = np.interp(V[:,0], xs, rim) + .0025
# faces of the outside that sit in the rim line go; the lining keeps its walls but its floor is lifted above the new insole
isl = np.zeros(nv, bool); isl[W[L == 4]] = True; isout = np.zeros(nv, bool); isout[W[L < 2]] = True
low = V[:,1] < cy; keep = ~((low[W].all(1)) & (L != 4)); print('drop', (~keep).sum()); W, L, F = W[keep], L[keep], F[keep]
fl = isl & ~isout; print('lining min', V[fl,1].min(), 'over rim', (cy - V[:,1])[fl].max()); V[fl,1] = np.maximum(V[fl,1], (cy - .020)[fl] + .002*np.tanh((V[fl,1] - cy[fl] + .02)/.01))
# calmer leather: umbrella smoothing of the upper only, held near its seams and other parts
def adj(W): 
    e = np.vstack([W[:,[0,1]], W[:,[1,2]], W[:,[2,0]]]); A = sp.csr_matrix((np.ones(len(e)*2), (np.r_[e[:,0], e[:,1]], np.r_[e[:,1], e[:,0]])), (nv, nv)); A.data[:] = 1; return A
A = adj(W); deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
vl = np.full(nv, -1); 
for i in range(5): vl[W[L == i]] = i
mixv = np.zeros(nv, bool); e = sp.triu(A).tocoo(); m = vl[e.row] != vl[e.col]; mixv[e.row[m]] = mixv[e.col[m]] = True
hold = mixv.astype(float)
for _ in range(14): hold = np.maximum(hold, (A @ hold) / deg)
S = V.copy()
for _ in range(60): S = S + .5 * ((A @ S) / deg[:, None] - S); S = S - .52 * ((A @ S) / deg[:, None] - S) if _ % 2 else S
d = np.linalg.norm(S - V, axis=1); print('smooth shift p50/p99', np.percentile(d[vl == 1], [50, 99]))
import sys
K = float(sys.argv[1]) if len(sys.argv) > 1 else .75
kk = np.where(np.isin(vl, [1, 2]), K * np.clip(1 - hold * 1.6, 0, 1), 0)[:, None]; V = V * (1 - kk) + S * kk
# one clean border, laid exactly on the trim line
ed = np.vstack([W[:,[0,1]], W[:,[1,2]], W[:,[2,0]]]); key = np.sort(ed, 1); u, inv, c = np.unique(key, axis=0, return_inverse=True, return_counts=True); be = ed[c[inv.ravel()] == 1]
G = sp.csr_matrix((np.ones(len(be)), (be[:,0], be[:,1])), (nv, nv)); k, cc = sp.csgraph.connected_components(G, False); big = np.bincount(cc[be[:,0]]).argmax(); be = be[cc[be[:,0]] == big]
nxt = dict(zip(be[:,0], be[:,1])); loop = [be[0,0]]
while nxt[loop[-1]] != loop[0] and len(loop) < len(be) + 5: loop.append(nxt[loop[-1]])
loop = np.array(loop); print('loop', len(loop), len(be)); X = V[loop]; X[:,1] = np.interp(X[:,0], xs, rim) + .0015; V[loop] = X
cen = np.c_[np.clip(X[:,0], -.36, .36), X[:,2]*0]; dr = cen - X[:,[0,2]]; dr /= np.linalg.norm(dr, axis=1)[:,None]; dr = np.c_[gaussian_filter1d(dr[:,0], 6, mode='wrap'), gaussian_filter1d(dr[:,1], 6, mode='wrap')]
rings = [X]
for inn, down in ((.0005,.006),(.002,.011),(.006,.0155),(.013,.018),(.03,.0185)): r = X.copy(); r[:,0] += dr[:,0]*inn; r[:,2] += dr[:,1]*inn; r[:,1] -= down; rings.append(r)
r = X.copy(); r[:,0] = cen[:,0]; r[:,2] = 0; r[:,1] -= .0185; rings.append(r)
n = len(loop); LV = np.concatenate(rings); LF = []
for a in range(len(rings)-1): i0 = np.arange(n) + a*n; i1 = np.roll(np.arange(n), -1) + a*n; LF += [np.c_[i1, i0, i0+n], np.c_[i1, i0+n, i1+n]]
LF = np.concatenate(LF)
def normals(V, F, m):
    f = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]]); N = np.zeros((m, 3)); [np.add.at(N, F[:,c], f) for c in range(3)]; return N / (np.linalg.norm(N, axis=1)[:,None] + 1e-12)
NV = normals(V, W, nv); out = {}
for i, nme in enumerate(names):
    f = F[L == i]; q, iv = np.unique(f, return_inverse=True); gi = np.searchsorted(np.r_[0, np.cumsum([len(p) for p in PP])], q, 'right') - 1; base = np.r_[0, np.cumsum([len(p) for p in PP])][i]
    out[nme+'_P'] = V[w[q]].astype(np.float32); out[nme+'_N'] = NV[w[q]].astype(np.float32); out[nme+'_F'] = iv.reshape(-1, 3).astype(np.int32); out[nme+'_I'] = (q - base).astype(np.int32)
LN = normals(LV, LF, len(LV)); out['last_P'], out['last_N'], out['last_F'] = LV.astype(np.float32), LN.astype(np.float32), LF.astype(np.int32)
np.savez('model/upper.npz', **out); print({k: v.shape for k, v in out.items() if k.endswith('F')})
