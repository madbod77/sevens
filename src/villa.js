// Sevens — the villa. Geometry and light come from tools/house.py and tools/light.py; here every surface gets its material.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { L, SUN, SHADOW } from './light.js';

const VERT = `
attribute vec4 color_1; varying vec3 vP, vN; varying vec4 vA, vB; varying vec2 vUv; varying vec4 vR; uniform mat4 mReflect; uniform float uTime;
void main(){ vec3 p = position; vN = normalize(mat3(modelMatrix) * normal); vA = color * color; vB = color_1 * color_1;
#ifdef HAS_UV
  vUv = uv;
#endif
  vec4 w = modelMatrix * vec4(p, 1.);
#ifdef SHEER
  float k = clamp((3.4 - w.y) / 3.4, 0., 1.); w.z += k * k * (.022 * sin(uTime * .7 + w.x * 2.1) + .012 * sin(uTime * 1.3 + w.x * 5.)); w.x += k * k * .012 * sin(uTime * .9 + w.x * 1.7);
#endif
  vP = w.xyz; vR = mReflect * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const HEAD = `
varying vec3 vP, vN; varying vec4 vA, vB; varying vec2 vUv; varying vec4 vR;
uniform vec3 uSky, uBounce, uPic, uLamp; uniform float uTime; uniform vec4 uFeet[6]; uniform float uFeetK; uniform samplerCube tEnv; uniform float uEnvK;
${SUN} ${SHADOW}
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float feet(vec3 p, vec3 n){ float o = 1.; for (int i = 0; i < 6; i++){ vec3 d = uFeet[i].xyz - p; float r = uFeet[i].w, l = dot(d, d); o *= 1. - uFeetK * clamp(max(0., dot(n, d) + r * .55) * r * r / (l * sqrt(l) + r * r * r * .35), 0., .93); } return o; }
vec3 baked(){ return vA.rgb * 1.4 * uSky + vB.rgb * 1.4 * (vP.x < 8.2 ? uMoonCol * .333 : uBounce) + vec3(1., .60, .30) * (vB.a * 1.6 * uPic + vA.a * 3. * uLamp); }
vec3 env(vec3 r, float lod){ return textureLod(tEnv, vec3(-r.x, r.yz), lod).rgb * uEnvK; }
vec3 lit(vec3 p, vec3 n, out float s){ vec3 bd = beamDir(p), bc = beamCol(p); float c = max(0., dot(n, bd)); s = 0.; if (dot(bc, bc) > 1e-5) { s = sunAt(p); if (s > .002) s *= shadowOf(p + n * .002, gl_FragCoord.xy); } return baked() * feet(p, n) + bc * c * s; }
float ggx(vec3 n, vec3 v, vec3 l, float a){ vec3 h = normalize(v + l); float d = max(0., dot(n, h)); d = d * d * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d) * .25 / max(.08, max(dot(n, l), 0.) + max(dot(n, v), 0.)); }
`;
const REFL = `
uniform sampler2D tReflect; uniform float uReflK, uReflY; uniform vec2 uReflPx;
vec3 mirror(vec2 off, float blur){ vec2 c = vR.xy / vR.w + off; vec3 s = vec3(0.); float w = 0.; for (int i = 0; i <= 6; i++){ float k = exp(-float(i * i) * .075); s += textureLod(tReflect, c + vec2(0., float(i) * blur * .011), blur * 2.6).rgb * k; w += k; } return s / w; }
`;
const FLOOR = {
  oak: `
  uniform sampler2D tOak;
  void surf(vec3 p, float px, out vec3 al, out vec3 n, out float rough){
    vec2 q = p.xz; const float W = .088, N = 6.; mat2 R = mat2(.70710678, .70710678, -.70710678, .70710678); q = R * q / W; vec2 dx = dFdx(q), dy = dFdy(q);
    vec2 c = floor(q); float k = mod(c.x - c.y, 2. * N); vec2 id, uv; float hz = step(k, N - .5); // herringbone: a plank along x or along y
    if (hz > .5) { id = vec2(c.x - k, c.y); uv = vec2(q.x - id.x, fract(q.y)); } else { id = vec2(c.x + .5, c.y + k - 2. * N + 1.); uv = vec2(q.y - id.y, fract(q.x)); dx = dx.yx; dy = dy.yx; }
    vec2 r = h2(id), r2 = h2(id + 7.7); vec2 sc = vec2(W / 1.05, W / .70); vec2 g = uv * sc + r * 3.; al = textureGrad(tOak, g, dx * sc, dy * sc).rgb;
    float l = dot(al, vec3(.3, .55, .15)); al = mix(vec3(l), al, .78) * mix(.60, 1.06, r2.x) * vec3(.86, .80, .74) * mix(vec3(1.05, 1., .95), vec3(.97, 1., 1.03), r2.y);
    vec2 e = min(uv, vec2(N, 1.) - uv) * W; float d = min(e.x, e.y), gap = 1. - smoothstep(.0002, .0011 + px * .6, d), near = 1. - smoothstep(.001, .006, px); al *= 1. - .72 * gap / (1. + px * 260.);
    vec2 t = (r - .5) * .0065; vec2 bv = vec2(0.); if (e.y < .0035) bv.y = (uv.y < .5 ? -1. : 1.) * (1. - e.y / .0035); if (e.x < .0035) bv.x = (uv.x < .5 ? -1. : 1.) * (1. - e.x / .0035); t += bv * .16 * near; t.y += (uv.y - .5) * .012; t += (l - .22) * .05 * near; if (hz < .5) t = t.yx; t = t * R; n = normalize(vec3(t.x, 1., t.y)); rough = .24 + .18 * r2.y + .3 * gap + (.25 - l) * .5; }`,
  marble: `
  uniform sampler2D tMarW, tMarB;
  void surf(vec3 p, float px, out vec3 al, out vec3 n, out float rough){
    const float W = .46; vec2 q = mat2(.70710678, .70710678, -.70710678, .70710678) * (p.xz - vec2(37., 0.)) / W, dx = dFdx(q), dy = dFdy(q), c = floor(q), f = fract(q), r = h2(c); float b = mod(c.x + c.y, 2.); vec2 g = f; if (r.x > .5) g = 1. - g; if (r.y > .5) { g = g.yx; dx = dx.yx; dy = dy.yx; }
    vec2 s = vec2(.36, .54), u = g * s + r * 5.; al = b > .5 ? textureGrad(tMarW, u, dx * s, dy * s).rgb * .78 : textureGrad(tMarB, u, dx * s, dy * s).rgb * .9 + .006; float d = min(min(f.x, f.y), min(1. - f.x, 1. - f.y)) * W, gap = 1. - smoothstep(.0003, .0010 + px * .5, d); al = mix(al, vec3(.30, .29, .27), gap * .6 / (1. + px * 200.)); vec2 t = (h2(c + 3.) - .5) * .006; n = normalize(vec3(t.x, 1., t.y)); rough = .12 + .5 * gap; }`,
  lime: `
  uniform sampler2D tLime, tMarW;
  vec3 mar(vec3 p, vec3 n){ vec3 w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z; float st = floor((p.x - 27.) / .36) * step(27., p.x) * step(p.x, 29.6); p.x += st * .37; p.z += 1.17 + st * .53; return texture2D(tMarW, p.zy * vec2(.42, .63)).rgb * w.x + texture2D(tMarW, p.zx * vec2(.42, .63)).rgb * w.y + texture2D(tMarW, p.xy * vec2(.42, .63)).rgb * w.z; }
  vec3 tri(vec3 p, vec3 n){ vec3 w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z; return texture2D(tLime, p.zy * .8).rgb * w.x + texture2D(tLime, p.xz * .8).rgb * w.y + texture2D(tLime, p.xy * .8).rgb * w.z; }
  void surf(vec3 p, float px, out vec3 al, out vec3 n, out float rough){ n = normalize(vN); al = p.x < 37.2 ? mar(p, n) * vec3(.80, .775, .74) : tri(p, n) * vec3(.98, .96, .94); rough = p.x < 37.2 ? .3 : .5;
    if (n.y > .9 && p.x > 37.4 && p.y < -1.19) { vec2 q = vec2(p.x / .62, p.z / 1.1); q.y += mod(floor(q.x), 2.) * .5; vec2 c = floor(q), f = fract(q), r = h2(c); al = texture2D(tLime, p.xz * .8 + r * 3.).rgb * mix(.80, 1.02, r.x); vec2 e = min(f, 1. - f) * vec2(.62, 1.1); float d = min(e.x, e.y); al *= 1. - .55 * (1. - smoothstep(.0015, .004 + px, d)); vec2 t = (r - .5) * .012; n = normalize(vec3(t.x, 1., t.y)); rough = .42 + .2 * r.y; } }`
};
const frag = (kind) => {
  const isFloor = kind in FLOOR; return `${HEAD} ${isFloor ? REFL + FLOOR[kind] : ''}
uniform vec3 uTint; uniform sampler2D tMap;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), c; float s; float px = length(fwidth(vP));
${isFloor ? `
  vec3 al, n; float ro; surf(vP, px, al, n, ro); vec3 g = N; if (dot(g, vec3(0., 1., 0.)) < .9) n = g; c = al * lit(vP, g, s);
  float nv = max(dot(n, V), .02), F = ${kind === 'marble' ? '.045 + .955' : kind === 'oak' ? '.04 + .62' : '.03 + .28'} * pow(1. - nv, 5.); 
  if (g.y > .9 && abs(vP.y - uReflY) < .02) { float bl = ${kind === 'marble' ? '.10' : '.30'} + ro * ${kind === 'marble' ? '.5' : '1.5'}; c += mirror((n.xz) * vec2(.55, -.8), bl) * F * uReflK * mix(1., feet(vP, g), .4); }
  vec3 bd = beamDir(vP); c += beamCol(vP) * s * ggx(n, V, bd, ro * ro + .02) * max(0., dot(n, bd) + .02) * (${kind === 'lime' ? '.25' : '1.'});` : kind === 'metal' ? `
  vec3 r = reflect(-V, N); c = uTint * (env(r, 2.6) * .85 + env(r, 5.) * .35) + uTint * .22 * lit(vP, N, s); c += uTint * beamCol(vP) * s * ggx(N, V, beamDir(vP), .16) * 1.2 * max(0., dot(N, beamDir(vP)));` : kind === 'art' ? `
  vec2 u = vUv; vec3 t = texture2D(tMap, u).rgb; c = t * lit(vP, N, s) * 1.25; vec3 r = reflect(-V, N); c += env(r, 4.) * .022; ` : kind === 'sheer' ? `
  if (!gl_FrontFacing) N = -N; vec3 b = baked(); c = vec3(.90, .885, .85) * (b * 1.15 + uSky * vec3(.62, .70, .82) * .16) + beamCol(vP) * vec3(1., .95, .86) * .20 * sunAt(vP + vec3(0., 0., -.25)); c *= .86 + .14 * sin(vUv.x * 900.) * sin(vUv.y * 900.) * (1. - smoothstep(.0002, .001, px));` : kind === 'flame' ? `
  c = vec3(.35, .3, .24) * (baked() + .02) + vec3(1., .55, .20) * 26. * uLamp;` : kind === 'glow' ? `
  c = vec3(1., .62, .32) * 9. * uPic + .01;` : kind === 'shade' ? `
  c = vec3(.80, .74, .64) * baked() + vec3(1., .60, .28) * 2.6 * uLamp * (.6 + .5 * vUv.y);` : `
  vec3 tint = uTint; ${kind === 'paint' ? `float gz = smoothstep(8.1, 8.3, vP.x), hz = smoothstep(25.3, 25.5, vP.x); tint = mix(mix(vec3(.62, .655, .635), vec3(.80, .785, .75), gz), vec3(.74, .745, .73), hz); if (N.y < -.5) tint = mix(tint, vec3(.84), .7);` : ''} c = tint * lit(vP, N, s); float f = pow(1. - max(dot(N, V), 0.), 5.); c += env(reflect(-V, N), 5.) * (.015 + .12 * f) * ${kind === 'paint' ? '1.' : '.6'};`}
  gl_FragColor = vec4(min(max(c, 0.), 40.), 1.); }`;
};
const KIND = { oak: 'oak', marble: 'marble', lime: 'lime', stone: 'plain', paint: 'paint', leafa: 'door', leafb: 'door', knoba: 'metal', knobb: 'metal', gilt: 'metal', brass: 'metal', sheer: 'sheer', shade: 'shade', bulb: 'flame', candle: 'plain', wood: 'plain', glow: 'glow' };
const TINT = { gilt: [.82, .60, .28], brass: [.72, .52, .26], knoba: [.72, .52, .26], knobb: [.72, .52, .26], leafa: [.80, .79, .76], leafb: [.80, .79, .76], stone: [.62, .58, .52], candle: [.9, .86, .76], wood: [.10, .05, .03] };

export async function loadVilla(url, tex, onProgress) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, onProgress), group = new THREE.Group(), zones = [[], [], [], []], mats = {};
  const U = { ...L, tEnv: { value: null }, uEnvK: { value: 1 }, tReflect: { value: null }, mReflect: { value: new THREE.Matrix4() }, uReflK: { value: 1 }, uReflY: { value: 0 }, tOak: { value: tex.oak }, tMarW: { value: tex.marbleW }, tMarB: { value: tex.marbleB }, tLime: { value: tex.lime } };
  const make = name => { const kind = name.startsWith('art') ? 'art' : KIND[name]; const m = new THREE.ShaderMaterial({ uniforms: { ...U, uTint: { value: new THREE.Vector3(...(TINT[name] || [.7, .7, .7])) }, tMap: { value: kind === 'art' ? tex.art[+name.slice(3)] : null } }, vertexColors: true, defines: { ...(kind === 'sheer' ? { SHEER: 1 } : {}), ...(['art', 'sheer', 'shade'].includes(kind) ? { HAS_UV: 1 } : {}) }, vertexShader: VERT, fragmentShader: frag(kind), side: kind === 'sheer' || kind === 'shade' ? THREE.DoubleSide : THREE.FrontSide }); m.toneMapped = false; return m; };
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (!o.isMesh) return; let p = o, n = o.name; while (!/^[a-z]+\d?\.?\d$/.test(n) && p.parent) { p = p.parent; n = p.name; } const [, name, z] = n.match(/^([a-z]+\d*?)\.?(\d)$/); const m = new THREE.Mesh(o.geometry, mats[name] ||= make(name)); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.name = n; m.frustumCulled = true; group.add(m); zones[+z].push(m); });
  const doors = ['a', 'b'].map((s, i) => { const g = new THREE.Group(); g.position.set(37.03, 0, i ? 1.15 : -1.15); for (const n of ['leaf' + s, 'knob' + s]) { const m = group.children.find(o => o.name.startsWith(n)); if (m) { const inv = new THREE.Matrix4().makeTranslation(-g.position.x, 0, -g.position.z); m.matrix.premultiply(inv); g.add(m); m.matrixWorldNeedsUpdate = true; } } group.add(g); return g; });
  return { group, zones, mats, U, doors };
}
export function sky(tex) { // the lake at the end of the garden, always infinitely far
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, uDome: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: 1 } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform vec3 uDome; uniform float uGlow; void main(){ vec3 n = normalize(d); float az = atan(n.z, n.x), el = asin(clamp(n.y, -1., 1.)); vec2 u = vec2(.5 + az / 1.72, .497 + el / .86); vec3 c = textureLod(t, vec2(u.x, clamp(u.y, .02, .985)), 0.).rgb; float l = dot(c, vec3(.3, .5, .2)); c *= 1. + uGlow * 9. * smoothstep(.80, .98, l) * step(0., n.y); gl_FragColor = vec4(c * uDome, 1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), m); s.frustumCulled = false; s.renderOrder = 50; return s;
}
