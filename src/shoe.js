// Sevens — the shoe. The upper comes from one atlas; the sole is modelled in clean layers. Every part has its own material:
// a colour, a tiling texture laid on from three sides, and contact shade baked per vertex (r: assembled, g: taken apart).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { L, SUN, SHADOW } from './light.js';

export const GROUND = -0.2273, SIZE = .31;   // one unit of the model is a 31 cm shoe
const DEG = Math.PI / 180;

const VERT_HEAD = `
uniform float uBend; varying vec3 vObj; varying vec3 vObjN; varying vec3 vW;
#ifdef SHOE
attribute vec2 ao; varying vec2 vAo;
#endif
mat2 bendAt(float x){ float a = smoothstep(.10, .34, x) * uBend; float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
const vec2 BALL = vec2(.17, -.19);
`;
const FRAG_HEAD = `
uniform vec4 uTintA, uTintB; uniform float uSweep, uEx, uDet, uDetS, uIn, uWhich; uniform vec3 uMarkCol;
uniform sampler2D uDetail, uMark; uniform mat3 normalMatrix; varying vec3 vObj; varying vec3 vObjN; varying vec3 vW; varying vec2 vAo;
${SUN} ${SHADOW}
vec3 sides(vec3 n){ vec3 w = pow(abs(n), vec3(4.)); return w / (w.x + w.y + w.z); }
vec3 bumps(vec3 p, vec3 n){ vec3 w = sides(n); vec2 a = texture2D(uDetail, p.zy).xy * 2. - 1., b = texture2D(uDetail, p.xz).xy * 2. - 1., c = texture2D(uDetail, p.xy).xy * 2. - 1.; return w.x * vec3(0., a.y, a.x) + w.y * vec3(b.x, 0., b.y) + w.z * vec3(c.x, c.y, 0.); }
vec3 colours(vec3 p, vec3 n){ vec3 w = sides(n); return w.x * texture2D(uDetail, p.zy).rgb + w.y * texture2D(uDetail, p.xz).rgb + w.z * texture2D(uDetail, p.xy).rgb; }
`;
// thirteen parts, three programs: the first visit waits for the graphics driver to build each one
const kindOf = n => n === 'upper' || n === 'tongue' ? 'leather' : ATLAS.has(n) ? 'cloth' : 'solid', WHICH = { upper: 1, insole: 2, cork: 3 };
function patch(mat, part, u) {
  const kind = kindOf(part);
  mat.defines = { ...mat.defines, SHOE: 1 };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, L);
    s.vertexShader = VERT_HEAD + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat2 bR = bendAt(position.x); vObjN = objectNormal; objectNormal.xy = bR * objectNormal.xy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vAo = ao; transformed.xy = BALL + bR * (transformed.xy - BALL); vW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    let extra = '';
    if (kind === 'leather') extra = `
      vec2 m = (vObj.xy - vec2(-.392, -.028)) / .088; m.x *= sign(vObjN.z); m += .5;
      if (uWhich > .5 && m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1.) { float k = texture2D(uMark, m).a * smoothstep(.25, .5, abs(vObjN.z)); diffuseColor.rgb = mix(diffuseColor.rgb, uMarkCol, k); }`;
    if (kind === 'solid') extra = `
      if (uWhich > 2.5) diffuseColor.rgb = pow(colours(vObj * uDetS, vObjN), vec3(1.25)) * .82;
      vec2 m = vec2(-(vObj.x + .295), vObj.z) / .15 + .5;
      if (uWhich > 1.5 && uWhich < 2.5 && m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1.) diffuseColor.rgb *= 1. - .62 * texture2D(uMark, m).a * smoothstep(.5, .8, vObjN.y);`;
    s.fragmentShader = FRAG_HEAD + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${kind !== 'solid' ? 'float lum = pow(clamp(dot(diffuseColor.rgb, vec3(.3333)) / .74, .12, 1.12), uTintA.a);' : 'float lum = 1.;'}
      float edge = vObj.x - vObj.y * .8;
      diffuseColor.rgb = mix(uTintB.rgb, uTintA.rgb, smoothstep(uSweep - .012, uSweep + .012, -edge)) * lum;
      ${extra}`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if (uIn > .5) directLight.color *= (uIn < 1.5 ? sunAt(vW) : 1.) * shadowOf(vW + normalize(vObjN) * .001, gl_FragCoord.xy);'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + normalMatrix * bumps(vObj * uDetS, vObjN) * uDet);`)
      .replace('#include <aomap_fragment>', `
      { float o = mix(vAo.x, vAo.y, uEx); o = pow(o, .8); vec3 al = diffuseColor.rgb; vec3 m = max(vec3(o), ((o * (2.0404 * al - .3324) - 4.7951 * al + .6417) * o + 2.7552 * al + .6903) * o);
        reflectedLight.indirectDiffuse *= m; reflectedLight.indirectSpecular *= o; reflectedLight.directDiffuse *= mix(vec3(1.), m, .55); reflectedLight.directSpecular *= mix(.35, 1., o);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= o;
        #endif
      }`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = vec3(gl_FragColor.r >= 0. ? min(gl_FragColor.r, 14.) : 0., gl_FragColor.g >= 0. ? min(gl_FragColor.g, 14.) : 0., gl_FragColor.b >= 0. ? min(gl_FragColor.b, 14.) : 0.);');
  };
  mat.customProgramCacheKey = () => 'sevens3-' + kind;
}

export const PARTS = ['outsole', 'seven1', 'seven2', 'midsole', 'foam', 'cork', 'insole', 'last', 'lining', 'toe', 'upper', 'tongue', 'laces'];
const ATLAS = new Set(['lining', 'toe', 'upper', 'tongue', 'laces']);
export const INSIDE = new Set(['foam', 'cork', 'last']); // hidden while the shoe is whole
const RE = /^(outsole|seven1|seven2|midsole|foam|cork|insole|last|lining|toe|upper|tongue|laces)/;
export async function loadShoe(url, onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), gltf = await loader.loadAsync(url, onProgress);
  gltf.scene.updateMatrixWorld(true);
  const parts = {}; let maps;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const g = new THREE.BufferGeometry(); // un-quantise: the bend and the masks work in real shoe units
    for (const n of ['position', 'normal', 'uv']) {
      const a = o.geometry.attributes[n]; if (!a) continue; const k = a.itemSize, f = new Float32Array(a.count * k);
      for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) f[i * k + j] = a.getComponent(i, j);
      g.setAttribute(n, new THREE.BufferAttribute(f, k));
    }
    const c = o.geometry.attributes.color, f = new Float32Array(g.attributes.position.count * 2).fill(1); if (c) for (let i = 0; i < c.count; i++) { f[i * 2] = c.getX(i); f[i * 2 + 1] = c.getY(i); }
    g.setAttribute('ao', new THREE.BufferAttribute(f, 2)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld);
    let name = o.name, p = o; while (!RE.test(name) && p.parent) { p = p.parent; name = p.name; }
    name = name.match(RE)[1]; parts[name] = g; if (o.material.map) maps ||= o.material;
  });
  return { parts, map: maps.map, normalMap: maps.normalMap };
}

// roughness, atlas normal strength, tiling texture, tiles per shoe length, its strength
const LOOK = {
  outsole: [.62, 0, 'fine', 11, .22], seven1: [.24, 0, 'fine', 14, .02], seven2: [.24, 0, 'fine', 14, .02], midsole: [.55, 0, 'fine', 14, .10], foam: [.8, 0, 'fine', 9, .4], cork: [.82, 0, 'cork', 6, 0],
  insole: [.6, 0, 'grain', 6.5, .16], last: [.7, 0, 'fine', 10, .2], lining: [.62, .4, 'grain', 7.5, .14], toe: [.92, .6, 'fine', 10, .5], upper: [.42, .8, 'grain', 6.2, .20], tongue: [.44, .8, 'grain', 6.2, .20], laces: [.8, .6, 'weave', 21, .42]
};

export class Shoe {
  constructor(tex, { shadows = false, order = 0, lite = false } = {}) {
    this.root = new THREE.Group(); this.mesh = {}; this.u = {}; this.lite = lite;
    const shared = this.shared = {
      uBend: { value: 0 }, uSweep: { value: 9 }, uIn: { value: 1 }, uMarkCol: { value: new THREE.Color(0x101011) }, uMark: { value: tex.mark }
    };
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    this.depth.onBeforeCompile = s => {
      s.uniforms.uBend = shared.uBend;
      s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vObjN = vec3(0.); transformed.xy = BALL + bendAt(position.x) * (transformed.xy - BALL);');
    };
    for (const n of PARTS) {
      const [r, ns, det, scale, k] = LOOK[n];
      const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: r, metalness: 0, side: ATLAS.has(n) ? THREE.DoubleSide : THREE.FrontSide, normalScale: new THREE.Vector2(ns, ns) });
      if (n === 'seven1' || n === 'seven2') { m.metalness = 1; m.envMapIntensity = 1.25; }
      if (n === 'upper' || n === 'tongue') { m.clearcoat = .22; m.clearcoatRoughness = .34; }
      const u = this.u[n] = { ...shared, uTintA: { value: new THREE.Vector4(1, 1, 1, .5) }, uTintB: { value: new THREE.Vector4(1, 1, 1, .5) }, uEx: { value: 0 }, uDetail: { value: tex[det] }, uDetS: { value: scale }, uDet: { value: k }, uWhich: { value: WHICH[n] || 0 } };
      patch(m, n, u);
      const o = this.mesh[n] = new THREE.Mesh(new THREE.BufferGeometry(), m);
      o.castShadow = o.receiveShadow = false; void shadows; o.customDepthMaterial = this.depth; o.renderOrder = order; o.frustumCulled = false; o.visible = !INSIDE.has(n);
      this.root.add(o);
    }
  }
  use(d) {
    for (const n of PARTS) {
      const o = this.mesh[n], m = o.material; o.geometry = d.parts[n];
      if (ATLAS.has(n)) { m.map = d.map; m.normalMap = d.normalMap; } m.needsUpdate = true;
    }
    this.ready = true;
  }
  get meshes() { return this.list ||= Object.values(this.mesh); }
}

