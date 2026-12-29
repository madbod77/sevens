"""sole.npz + upper.npz + the atlas of raw.glb -> model/parts.glb (one node per part, one shared material)."""
import json, struct, numpy as np
R = np.load('model/raw.npz'); f = open('model/grouped.glb', 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20+n]); b = f[20+n+8:]
UV = {}
for m in j['meshes']: a = j['accessors'][m['primitives'][0]['attributes']['TEXCOORD_0']]; v = j['bufferViews'][a['bufferView']]; UV[m['name']] = np.frombuffer(b, np.float32, a['count']*2, v['byteOffset']).reshape(-1, 2)
buf = bytearray(); views = []; accs = []; meshes = []; nodes = []
def add(arr, ct, ty, target, mm=False):
    while len(buf) % 4: buf.append(0)
    views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': arr.nbytes, 'target': target}); buf.extend(arr.tobytes()); a = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(arr), 'type': ty}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs)-1
for file in ('model/sole.npz', 'model/upper.npz'):
    Z = np.load(file)
    for n in sorted({k[:-2] for k in Z.files}):
        P, N, F = Z[n+'_P'], Z[n+'_N'], Z[n+'_F']; U = UV[n][Z[n+'_I']] if n+'_I' in Z.files else np.zeros((len(P), 2), np.float32)
        meshes.append({'name': n, 'primitives': [{'attributes': {'POSITION': add(P, 5126, 'VEC3', 34962, True), 'NORMAL': add(N, 5126, 'VEC3', 34962), 'TEXCOORD_0': add(U.astype(np.float32), 5126, 'VEC2', 34962)}, 'indices': add(F.reshape(-1, 1).astype(np.uint32), 5125, 'SCALAR', 34963), 'material': 0}]}); nodes.append({'name': n, 'mesh': len(meshes)-1})
imgs = []
for im in j['images']:
    v = j['bufferViews'][im['bufferView']]
    while len(buf) % 4: buf.append(0)
    views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': v['byteLength']}); buf.extend(b[v['byteOffset']:v['byteOffset']+v['byteLength']]); imgs.append({'mimeType': im['mimeType'], 'bufferView': len(views)-1})
while len(buf) % 4: buf.append(0)
o = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}], 'images': imgs, 'textures': j['textures'], 'samplers': j.get('samplers', [{}]), 'materials': j['materials']}
js = json.dumps(o).encode(); js += b' ' * (-len(js) % 4); open('model/parts.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); print('parts.glb', len(buf)//1000000, 'MB')
