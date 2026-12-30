"""geo.npz + light.npz -> model/house/house.glb: one node per zone and material, light in two colour attributes (square root encoded)"""
import numpy as np, json, struct
D = 'model/house'; Z = np.load(D+'/geo.npz'); L = np.load(D+'/light.npz'); mats = sorted(k[:-2] for k in Z.files if k.endswith('_P')); MAX = {'sky': 1.4, 'sun': 1.4, 'pic': 1.6, 'lamp': 3.}
enc = lambda v, m: np.sqrt(np.clip(v/m, 0, 1)); lum = lambda v: v @ [.30, .55, .15]
buf = bytearray(); views, accs, meshes, nodes = [], [], [], []
def acc(a, ct, ty, tgt, norm=False, mm=False):
    while len(buf) % 4: buf.append(0)
    views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes, 'target': tgt}); buf.extend(a.tobytes()); d = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(a), 'type': ty}
    if norm: d['normalized'] = True
    if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
    accs.append(d); return len(accs)-1
zone = lambda x: np.digitize(x, [8.2, 25.4, 37.2])
rng = np.random.default_rng(1)
for m in mats:
    a, b = L['r_'+m]; P, N, U, F = Z[m+'_P'], Z[m+'_N'], Z[m+'_U'], Z[m+'_F'].astype(int); sky, sun, pic, lamp = (L[k][a:b] for k in ('sky', 'sun', 'pic', 'lamp'))
    c0 = np.c_[enc(sky, MAX['sky']), enc(lum(lamp), MAX['lamp'])]; c1 = np.c_[enc(sun, MAX['sun']), enc(lum(pic), MAX['pic'])]; z = zone(P[F].mean(1)[:, 0])
    for k in range(4):
        f = F[z == k]
        if not len(f): continue
        q, iv = np.unique(f, return_inverse=True); u8 = lambda c: (c[q]*255 + .5).astype(np.uint8); at = {'POSITION': acc(P[q].astype(np.float32), 5126, 'VEC3', 34962, mm=True), 'NORMAL': acc(N[q].astype(np.float32), 5126, 'VEC3', 34962), 'COLOR_0': acc(u8(c0), 5121, 'VEC4', 34962, True), 'COLOR_1': acc(u8(c1), 5121, 'VEC4', 34962, True)}
        if m[:3] == 'art' or m in ('sheer', 'shade'): at['TEXCOORD_0'] = acc(U[q].astype(np.float32), 5126, 'VEC2', 34962)
        meshes.append({'name': f'{m}.{k}', 'primitives': [{'attributes': at, 'indices': acc(iv.reshape(-1, 1).astype(np.uint32), 5125, 'SCALAR', 34963)}]}); nodes.append({'name': f'{m}.{k}', 'mesh': len(meshes)-1})
while len(buf) % 4: buf.append(0)
js = json.dumps({'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}).encode(); js += b' '*(-len(js) % 4)
open(D+'/house.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); print(len(meshes), 'meshes', len(buf)//1024, 'KB')
