// Sevens — the morning. One sun for the whole house: where it stands, what it lets through the tall windows, the soft shadow of the pair.
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), f = x => ({ value: x });
export const L = { // shared by every material in the house
  uSunDir: v3(.4, .02, -.89), uSunCol: v3(), uMoonDir: { value: new THREE.Vector3(.34, .55, -1).normalize() }, uMoonCol: v3(), uSky: v3(1, 1, 1), uBounce: v3(), uPic: v3(), uLamp: v3(), uDoor: f(0), uTime: f(0),
  tShadow: f(null), mShadow: { value: new THREE.Matrix4() }, uShadowOn: f(0), uSoft: f(1), uFeet: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 9, 0, .05)) }, uFeetK: f(1)
};
// before sunrise the salon has the moon; the rest of the house gets the sun. windows: salon (two, plane z = -3.6), gallery (seven bays, plane z = -2.1), hall (two, plane z = -4), the front door (plane x = 37)
export const SUN = `
uniform vec3 uSunDir, uSunCol, uMoonDir, uMoonCol; uniform float uDoor;
vec3 beamDir(vec3 p){ return p.x < 8.3 ? uMoonDir : uSunDir; } vec3 beamCol(vec3 p){ return p.x < 8.3 ? uMoonCol : uSunCol; }
float inn(float d, float h, float b){ return 1. - smoothstep(h - b, h + b, abs(d)); }
float thin(float d, float h, float b){ return min(1., h / b) * inn(d, max(h, b * .5), b); }
float pane(vec2 p, vec2 q, float cx, float w, float y0, float y1, float b){
  float c = (y0 + y1) * .5, hh = (y1 - y0) * .5, o = inn(p.x - cx, w * .5 - .07, b) * inn(p.y - c, hh - .07, b) * inn(q.x - cx, w * .5, b) * inn(q.y - c, hh, b);
  float s = (y1 - y0) / 5., k = abs(fract((p.y - y0) / s + .5) - .5) * s;
  return o * (1. - inn(p.x - cx, .045, b)) * (1. - thin(p.x - cx - w * .25, .013, b)) * (1. - thin(p.x - cx + w * .25, .013, b)) * (1. - thin(k, .016, b)); }
float sunAt(vec3 p){ // one window is tested, the one the ray of this place leaves through
  float a = step(8.3, p.x), b = step(25.4, p.x); vec3 d = mix(uMoonDir, uSunDir, a); float zi = mix(mix(-3.6, -2.1, a), -4., b), t = (zi - .25 - p.z) / d.z; vec3 h = p + d * t, q = p + d * max(0., (zi - p.z) / d.z);
  float cx = mix(mix(h.x < 3.8 ? 2. : 5.6, 9.6 + 2.4 * clamp(floor((h.x - 8.4) / 2.4), 0., 6.), a), h.x < 32.6 ? 30.9 : 34.3, b), w = mix(mix(1.5, 1.34, a), 1.5, b), y0 = mix(mix(.14, .02, a), .1, b), y1 = mix(mix(3.55, 3.28, a), 3.7, b);
  float v = pane(h.xy, q.xy, cx, w, y0, y1, .003 + max(t, 0.) * mix(.009, .0055, a));
  float e = (37.25 - p.x) / max(d.x, .02); vec3 g = p + d * e; float s = .004 + max(e, 0.) * .006; v = max(v, b * step(.01, uDoor) * inn(g.z, 1.12 * uDoor, s) * inn(g.y - .65, 1.85, s));
  return max(max(v, step(t, 0.)), step(37.28, p.x)); }
`;
export const SHADOW = `
uniform sampler2D tShadow; uniform mat4 mShadow; uniform float uShadowOn, uSoft;
float shadowOf(vec3 p, vec2 px){
  if (uShadowOn < .5) return 1.; vec4 q = mShadow * vec4(p, 1.); vec3 c = q.xyz * .5 + .5; if (any(lessThan(c.xy, vec2(.005))) || any(greaterThan(c.xy, vec2(.995))) || c.z > 1.) return 1.;
  float a = fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))) * 6.2831853, z = c.z - .0012, bl = 0., n = 0.;
  for (int i = 0; i < 8; i++){ float r = sqrt((float(i) + .5) / 8.) * .011, t = float(i) * 2.3999632 + a; float d = textureLod(tShadow, c.xy + r * vec2(cos(t), sin(t)), 0.).r; if (d < z) { bl += d; n += 1.; } }
  if (n < .5) return 1.; float w = clamp((z - bl / n) * SHADOW_DEPTH * .0095 / SHADOW_SIZE, .0005, .02) * uSoft, s = 0.;
  for (int i = 0; i < 16; i++){ float r = sqrt((float(i) + .5) / 16.) * w, t = float(i) * 2.3999632 + a; s += step(z, textureLod(tShadow, c.xy + r * vec2(cos(t), sin(t)), 0.).r); }
  return s / 16.; }
`.replace('SHADOW_DEPTH', '6.').replace('SHADOW_SIZE', '1.1');
export class SunShadow { // depth of the pair seen from the sun
  constructor(size) {
    this.cam = new THREE.OrthographicCamera(-.55, .55, .55, -.55, 0, 6); this.rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
    this.rt.depthTexture.compareFunction = null; L.tShadow.value = this.rt.depthTexture; this.scene = new THREE.Scene();
  }
  render(r, at, meshes, on, d = L.uSunDir.value) {
    L.uShadowOn.value = on ? 1 : 0; if (!on) return; const c = this.cam; c.position.copy(at).addScaledVector(d, 3); c.up.set(0, 1, 0); c.lookAt(at); c.updateMatrixWorld(); c.updateProjectionMatrix(); L.mShadow.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    L.tShadow.value = null; r.setRenderTarget(this.rt); r.clear(true, true, false); this.draw(r, meshes); r.setRenderTarget(null); L.tShadow.value = this.rt.depthTexture;
  }
  draw(r, meshes) { // the same meshes, a depth-only material
    const keep = meshes.map(o => [o, o.material, o.layers.mask]); for (const o of meshes) { o.material = o.customDepthMaterial; o.layers.set(3); } this.cam.layers.set(3);
    r.render(this.root, this.cam); for (const [o, m, l] of keep) { o.material = m; o.layers.mask = l; }
  }
}
