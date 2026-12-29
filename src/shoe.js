// Sevens — the shoe: material groups on one atlas, toe bend, colour sweep, the two sevens in the heel, fade into the backdrop.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const GROUND = -0.2273;
const DEG = Math.PI / 180;

const VERT_HEAD = `
uniform float uBend; varying vec3 vObj; varying vec3 vObjN;
mat2 bendAt(float x){ float a = smoothstep(.10, .34, x) * uBend; float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
const vec2 BALL = vec2(.17, -.19);
`;
const FRAG_HEAD = `
uniform vec4 uTintA, uTintB; uniform float uSweep, uFade, uAvg; uniform vec3 uFog, uInk, uMarkCol; uniform vec2 uSeven;
uniform sampler2D uSevens, uMark; varying vec3 vObj; varying vec3 vObjN;
vec3 tint(vec3 c, float l, vec4 t){ return mix(c, t.rgb * pow(l, 1.35), t.a); }
`;

function patch(mat, part, u) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = VERT_HEAD + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat2 bR = bendAt(position.x); vObjN = objectNormal; objectNormal.xy = bR * objectNormal.xy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; transformed.xy = BALL + bR * (transformed.xy - BALL);');
    let extra = '';
    if (part === 'midsole') extra = `
      vec2 q = vec2((vObj.x + .5) / .5, (vObj.y + .23) / .14);
      if (q.x > 0. && q.x < 1. && q.y > .01 && q.y < .99) {
        vec3 a = texture2D(uSevens, vec2(q.x, .5 + q.y * .5)).rgb, b = texture2D(uSevens, vec2(q.x, q.y * .5)).rgb;
        float k = a.b * smoothstep(a.r - .03, a.r, uSeven.x) * step(.001, uSeven.x) + b.b * smoothstep(b.r - .03, b.r, uSeven.y) * step(.001, uSeven.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, uInk, clamp(k, 0., 1.) * smoothstep(.3, .55, abs(vObjN.z)));
      }`;
    if (part === 'upper') extra = `
      vec2 m = (vObj.xy - vec2(-.392, -.028)) / .088; m.x *= sign(vObjN.z); m += .5;
      if (m.x > 0. && m.x < 1. && m.y > 0. && m.y < 1.) diffuseColor.rgb = mix(diffuseColor.rgb, uMarkCol, texture2D(uMark, m).a * smoothstep(.25, .5, abs(vObjN.z)));`;
    const pre = part === 'outsole' ? 'diffuseColor.rgb = min(diffuseColor.rgb, vec3(.13));' : '';
    s.fragmentShader = FRAG_HEAD + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${pre}
      float lum = dot(diffuseColor.rgb, vec3(.3333)) / uAvg;
      float edge = vObj.x - vObj.y * .8;
      diffuseColor.rgb = mix(tint(diffuseColor.rgb, lum, uTintB), tint(diffuseColor.rgb, lum, uTintA), smoothstep(uSweep - .012, uSweep + .012, -edge));
      ${extra}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = max(roughnessFactor, ' + (part === 'outsole' ? '.62' : '.46') + ');')
      .replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, uFade);\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'sevens-' + part;
}

export async function loadShoe(url, onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url, onProgress);
  gltf.scene.updateMatrixWorld(true);
  const parts = {}; let maps;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    // un-quantise: the bend and the masks work in real shoe units
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'uv']) {
      const a = o.geometry.attributes[n], k = a.itemSize, f = new Float32Array(a.count * k);
      for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) f[i * k + j] = a.getComponent(i, j);
      g.setAttribute(n, new THREE.BufferAttribute(f, k));
    }
    g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld);
    let name = o.name, p = o; while (!/^(outsole|midsole|lining|toe|upper|tongue|laces)/.test(name) && p.parent) { p = p.parent; name = p.name; }
    name = name.match(/^(outsole|midsole|lining|toe|upper|tongue|laces)/)[1];
    parts[name] = g; maps ||= o.material;
  });
  return { parts, map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap };
}

const LOOK = { // roughness multiplier, normal strength, sheen
  outsole: [1, .7], midsole: [.95, .5], lining: [1.05, .8], toe: [1.25, 1], upper: [.8, 1.1], tongue: [.85, 1], laces: [1.2, 1]
};
export const PARTS = Object.keys(LOOK);

export class Shoe {
  constructor(tex, { shadows = false, order = 0 } = {}) {
    this.root = new THREE.Group(); this.mesh = {}; this.u = {};
    const shared = this.shared = {
      uBend: { value: 0 }, uFade: { value: 0 }, uFog: { value: new THREE.Color() }, uSweep: { value: 9 },
      uInk: { value: new THREE.Color(0x0b0b0c) }, uMarkCol: { value: new THREE.Color(0x101011) }, uSeven: { value: new THREE.Vector2() },
      uSevens: { value: tex.sevens }, uMark: { value: tex.mark }, uAvg: { value: .72 }
    };
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    this.depth.onBeforeCompile = s => {
      s.uniforms.uBend = shared.uBend;
      s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vObjN = vec3(0.); transformed.xy = BALL + bendAt(position.x) * (transformed.xy - BALL);');
    };
    for (const n of PARTS) {
      const [r, ns] = LOOK[n];
      const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: r, metalness: 0, side: THREE.DoubleSide, normalScale: new THREE.Vector2(ns, ns) });
      if (n === 'toe') { m.sheen = .35; m.sheenRoughness = .6; m.sheenColor = new THREE.Color(0xffffff); }
      if (n === 'upper' || n === 'tongue') { m.clearcoat = .12; m.clearcoatRoughness = .42; }
      if (n === 'outsole') { m.specularIntensity = .22; m.envMapIntensity = .5; }
      const u = this.u[n] = { ...shared, uTintA: { value: new THREE.Vector4(1, 1, 1, 0) }, uTintB: { value: new THREE.Vector4(1, 1, 1, 0) }, uFade: { value: 0 } };
      patch(m, n, u);
      const o = this.mesh[n] = new THREE.Mesh(new THREE.BufferGeometry(), m);
      o.castShadow = o.receiveShadow = shadows; o.customDepthMaterial = this.depth; o.renderOrder = order; o.frustumCulled = false;
      this.root.add(o);
    }
  }
  use(d) {
    for (const n of PARTS) {
      const o = this.mesh[n], m = o.material; o.geometry = d.parts[n];
      m.map = d.map; m.normalMap = d.normalMap; m.roughnessMap = d.roughnessMap; m.needsUpdate = true;
    }
    this.ready = true;
  }
  fade(v, only) { for (const n of PARTS) this.u[n].uFade.value = only && only[n] !== undefined ? only[n] : v; }
}

// seven positions of one step: lift, tilt (deg, + = toe up), toe bend (deg), pivot under heel or ball
const K = [
  [.24, 15, 0, -.44], [0, 17, 0, -.44], [0, 5, 0, -.44], [0, 0, 0, .2], [0, -15, 16, .2], [0, -39, 33, .2], [.2, -50, 10, .2]
];
export const STRIDE = .47;
export function pose(u, out = {}) {
  const i = Math.min(5, Math.max(0, Math.floor(u))), f = Math.min(1, Math.max(0, u - i)), s = f * f * (3 - 2 * f), a = K[i], b = K[i + 1];
  const L = k => a[k] + (b[k] - a[k]) * s;
  const px = u < 2.6 ? -.44 : .2, r = L(1) * DEG, c = Math.cos(r), n = Math.sin(r);
  out.lift = L(0); out.rz = r; out.bend = L(2) * DEG;
  out.x = u * STRIDE + px - (c * px - n * GROUND); out.y = out.lift + GROUND - (n * px + c * GROUND);
  return out;
}
