"""geo.npz -> what the path tracer needs (light.py prep) ... its answer L0..L3.bin -> light.npz (light.py done). The tracer itself is tools/bake.mjs, WebGPU, on the PC."""
import numpy as np, subprocess, sys, os
D = 'model/house'; STEP = sys.argv[1]; Z = np.load(D+'/geo.npz'); mats = sorted(k[:-2] for k in Z.files if k.endswith('_P'))
ALB = {'paint': (.72,.71,.68), 'oak': (.29,.19,.115), 'marble': (.36,.36,.36), 'lime': (.55,.52,.47), 'stone': (.5,.47,.43), 'gilt': (.55,.4,.18), 'brass': (.5,.36,.16), 'wood': (.12,.06,.035), 'shade': (.85,.78,.68,.5), 'sheer': (.86,.85,.83,.6)}
V, F, N, A, off, rng = [], [], [], [], 0, {}
for n in mats: a, f = Z[n+'_P'], Z[n+'_F'].astype(np.int64); rng[n] = (off, off+len(a)); V.append(a); N.append(Z[n+'_N']); F.append(f+off); c = ALB.get(n, (.18,.14,.10)); A.append(np.tile(np.r_[c, [0]*(4-len(c))], (len(f), 1))); off += len(a)
V, N, F, A = np.concatenate(V), np.concatenate(N), np.concatenate(F), np.concatenate(A); N = N / np.linalg.norm(N, axis=1, keepdims=True)
key = np.round(np.c_[V*500, N*6]).astype(np.int64); _, first, kk = np.unique(key, axis=0, return_index=True, return_inverse=True); kk = kk.ravel(); K = kk.max()+1; idx = kk[F.ravel()]; cnt = np.maximum(np.bincount(idx, minlength=K), 1)
mean = lambda v: np.stack([np.bincount(idx, np.repeat(v[:, i], 3), K)/cnt for i in range(v.shape[1])], 1)
P0, N0 = V[first].astype(float), N[first].astype(float); d = mean(V[F].mean(1)) - P0; d -= (d*N0).sum(1, keepdims=True)*N0; l = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(1, .012/np.maximum(l, 1e-9))*np.minimum(1, l/.01)  # look from a little inside the face
pts = (P0 + d + N0*.0016).astype(np.float32)
if STEP == 'prep':
    sys.path.insert(0, 'tools'); exec(open('tools/light_scene.py').read()); sys.exit()
out = {}
for i, n in enumerate(('sky', 'sun', 'pic', 'lamp')):
    a = np.fromfile(f'{D}/L{i}.bin', np.float32).reshape(-1, 4); v = a[:, :3]/a[:, 3:]
    for _ in range(2): v = .45*v + .55*mean(v[kk[F]].mean(1))
    print(n, 'mean', v.mean(0).round(3), 'p50', np.percentile(v, 50).round(3), 'p99', np.percentile(v, 99).round(2)); out[n] = v[kk].astype(np.float32)
np.savez(D+'/light.npz', **out, **{'r_'+n: np.array(v) for n, v in rng.items()})
