"""blender -b --python tools/bl_ao.py -- in.glb out.glb : soft contact shade per vertex, written as COLOR_0 (r: the shoe assembled, g: each layer on its own)"""
import bpy, numpy as np, time, json, struct, sys
src, dst = sys.argv[sys.argv.index('--')+1:][:2]; f = open(src, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20+n]); b = bytearray(f[28+n:])
def get(i, t, c): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; return np.frombuffer(bytes(b[v['byteOffset']:v['byteOffset']+a['count']*c*4]), t).reshape(-1, c)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; ob = {}
UP = {'toe', 'upper', 'tongue', 'laces', 'lining', 'last'}
s.render.engine = 'CYCLES'; s.cycles.samples = 40; p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; s.cycles.device = 'GPU'
s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = .45; s.render.bake.target = 'VERTEX_COLORS'; s.render.bake.margin = 0
# one object for the whole shoe: a single bake call instead of thirteen
V = []; T = []; off = 0; rng = {}
for m in j['meshes']:
    q = m['primitives'][0]; P = get(q['attributes']['POSITION'], np.float32, 3); F = get(q['indices'], np.uint32, 1).reshape(-1, 3); rng[m['name']] = (off, off + len(P)); V.append(P); T.append(F.astype(np.int64) + off); off += len(P)
V = np.concatenate(V); T = np.concatenate(T); W = np.c_[V[:,0], -V[:,2], V[:,1]].astype(np.float32)
_, w = np.unique(np.round(V, 5), axis=0, return_inverse=True); w = w.ravel(); part = np.zeros(len(V), int)
for i, (a, z) in enumerate(rng.values()): part[a:z] = i
key = w * 64 + part  # smooth inside a part, never across a border
_, kk = np.unique(key, return_inverse=True); K = kk.max() + 1
def bake(co):
    m = bpy.data.meshes.new('m'); m.vertices.add(len(co)); m.vertices.foreach_set('co', co.ravel()); m.loops.add(T.size); m.loops.foreach_set('vertex_index', T.ravel().astype(np.int32)); m.polygons.add(len(T)); m.polygons.foreach_set('loop_start', np.arange(0, T.size, 3)); m.polygons.foreach_set('loop_total', np.full(len(T), 3)); m.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); m.update()
    a = m.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); m.color_attributes.active_color = a; o = bpy.data.objects.new('m', m); s.collection.objects.link(o); mt = bpy.data.materials.new('m'); mt.use_nodes = True; m.materials.append(mt)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time(); bpy.ops.object.bake(type='AO'); print('AO', round(time.time() - t, 1), 's')
    c = np.zeros(T.size * 4, np.float32); m.color_attributes['ao'].data.foreach_get('color', c); c = c.reshape(-1, 4)[:, 0]; bpy.data.objects.remove(o); idx = kk[T.ravel()]; cnt = np.maximum(np.bincount(idx, minlength=K), 1); v = np.bincount(idx, c, K) / cnt
    for _ in range(2): q = v[kk[T]].mean(1); v = .45*v + .55*np.bincount(idx, np.repeat(q, 3), K) / cnt
    return v[kk]
A = bake(W); W2 = W.copy()
for i, (nme, (a, z)) in enumerate(rng.items()): W2[a:z, 0] += 0 if nme in UP else 6 * (i + 1)
B = bake(W2)
for m in j['meshes']:
    a, z = rng[m['name']]; print('AO', m['name'], A[a:z].mean().round(2), B[a:z].mean().round(2)); c = np.c_[A[a:z], B[a:z], A[a:z]*0, A[a:z]*0+1]; c = (np.clip(c, 0, 1)*255).round().astype(np.uint8)
    while len(b) % 4: b.append(0)
    j['bufferViews'].append({'buffer': 0, 'byteOffset': len(b), 'byteLength': c.nbytes, 'target': 34962}); b.extend(c.tobytes()); j['accessors'].append({'bufferView': len(j['bufferViews'])-1, 'componentType': 5121, 'normalized': True, 'count': len(c), 'type': 'VEC4'}); m['primitives'][0]['attributes']['COLOR_0'] = len(j['accessors'])-1
while len(b) % 4: b.append(0)
j['buffers'] = [{'byteLength': len(b)}]; js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
