"""what surrounds the villa and what lights it; run by light.py prep"""
def cube(lo, hi, c):
    lo, hi = np.array(lo, float), np.array(hi, float); q = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]); f = np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]]); return q, f, np.tile([*c, 0], (12, 1))
X = [cube(lo, hi, (.3,.28,.26)) for lo, hi in Z['proxies']]
MZ = np.array([1, 1, -1.])
for lo, hi in (((-.4,-.3,-4.1),(-.03,5.2,4.4)), ((-.4,4.60,-4.6),(8.25,5.4,4.6)), ((8.0,4.75,-4.6),(25.5,5.6,4.6)), ((25.3,4.95,-4.6),(37.5,5.6,4.6)), ((-.4,-.3,-4.6),(8.2,5.2,-3.65)), ((8.2,-.3,-4.6),(25.4,5.4,-2.15)), ((25.4,-1.6,-4.6),(37.5,5.4,-4.05)), ((-.4,-1.9,-4.6),(37.5,-1.24,4.6)), ((-.4,-1.35,-4.6),(26.9,-.04,4.6))): X.append(cube(np.minimum(lo*MZ, hi*MZ), np.maximum(lo*MZ, hi*MZ), (.1,.1,.1)))
X.append(cube((-80,-2.3,-80), (90,-2.0,80), (.15,.17,.10)))
keep = np.ones(len(F), bool)
for n in mats:
    if n[:4] in ('leaf', 'knob'): keep &= ~((F[:, 0] >= rng[n][0]) & (F[:, 0] < rng[n][1]))   # the door stands open while the light is traced
VV, FF, AA = [V], [F[keep]], [A[keep]]; k = len(V)
for q, f, a in X: VV.append(q); FF.append(f+k); AA.append(a); k += len(q)
w = lambda n, a, t=np.float32: np.ascontiguousarray(a, t).tofile(f'{D}/{n}.bin')
w('vtx', np.concatenate(VV)); w('idx', np.concatenate(FF), np.uint32); w('alb', np.concatenate(AA)); w('pts', pts); w('nrm', N0)
S = np.array([.40, .20, -.89]); S /= np.linalg.norm(S); w('sun', S)
L = lambda p, r, c, d=(0,-1,0), ci=-1, co=-1: [*p, r, *c, ci, *d, co]; warm = np.array([1., .62, .30])
B = [L(p, .015 if P < 30 else .5, warm*P*.05) for p, P in zip(Z['bulbs'], Z['power'])] + [L((8.4+2.4*(2*i+1.5), 3.35, 0), .1, warm*1.9) for i in range(3)]
dn = np.array([0,-1,.36]); dn /= np.linalg.norm(dn); PIC = [L(p + [0,-.03,-.03], .05, warm*.55, dn, np.cos(np.radians(25)), np.cos(np.radians(62))) for p in Z['spots']] + [L((32.6,2.8,0), .45, warm*.8)]
w('lamp', np.array(B)); w('pic', np.array(PIC))
