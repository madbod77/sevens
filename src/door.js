// Sevens — the last picture: he stands in his doorway in socks, the pair floats between him and you. A photograph behind, the 3D pair in front, one lens.
import * as THREE from 'three';
import { GROUND, SIZE } from './shoe.js';
import { L } from './light.js';
const IMG = [1536, 1024], HOR = 686, F = 3050, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = x => x * x * (3 - 2 * x), ramp = (x, a, b) => sm(clamp((x - a) / (b - a)));
const LIGHT = { // key direction and colour, sky, back light, stone
  day: { d: [-.80, .30, .52], c: [3.3, 2.45, 1.62], sky: [.50, .56, .66], back: [.10, .09, .08], ground: [.42, .34, .26], exp: 1.05 },
  dusk: { d: [.12, .42, -.9], c: [1.5, .86, .42], sky: [.62, .55, .78], back: [2.6, 1.35, .55], ground: [.26, .20, .22], exp: 1.15 },
  night: { d: [-.62, .66, .42], c: [1.35, 1.5, 1.75], sky: [.20, .22, .27], back: [.05, .05, .06], ground: [.08, .09, .12], exp: 1.35 }
};
const mixn = (a, b, k) => a + (b - a) * k;
export class Door {
  constructor(r, t, pair, small) {
    this.r = r; this.t = t; this.pair = pair; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(19, 1, .1, 30); this.small = small; this.shot = 'day'; this.pics = {}; this.envs = {}; this.a = this.b = null; this.k = 1; this.now = 'day'; this.was = 'day'; this.key = new THREE.DirectionalLight(0xffffff, 1); this.scene.add(this.key, this.key.target);
    const lime = t('villa/lime', { mirror: 1 }), pr = [[.0001, 0], [.56, 0], [.575, -.006], [.58, -.018], [.572, -.032], [.55, -.04], [.55, -1.3], [.0001, -1.3]].map(p => new THREE.Vector2(...p)); const g = new THREE.LatheGeometry(pr.reverse(), 96); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * .9 + p.getY(i) * .7, p.getZ(i) * .9 + p.getY(i) * .4);
    this.stone = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: lime, roughness: .52, color: 0xe9e2d8 })); this.scene.add(this.stone);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFeet: L.uFeet, k: { value: .95 }, off: { value: new THREE.Vector2() }, c: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: 'varying vec3 w; uniform vec4 uFeet[6]; uniform float k; uniform vec2 off; uniform vec3 c; void main(){ if (length(w.xz - c.xz) > .555) discard; float o = 1., s = 1.; for (int i = 0; i < 6; i++){ vec3 d = uFeet[i].xyz - w; float h = max(d.y, .02); vec2 q = d.xz; o *= 1. - .86 * exp(-dot(q, q) / (.0042 + h * h * .30)) / (1. + h * 3.5); q += off * h; s *= 1. - .55 * exp(-dot(q, q) / (.0038 + h * .012)); } gl_FragColor = vec4(0., 0., 0., (1. - o * mix(1., s, k)) * .9); }' })); this.shade.renderOrder = 5; this.scene.add(this.shade);
  }
  pic(n) { return this.pics[n] ||= this.t('villa/door-' + n); }
  async bring(n) { const x = this.pic(n); for (let i = 0; i < 400 && !x.image?.width; i++) await new Promise(f => setTimeout(f, 30)); if (x.image?.decode) await x.image.decode().catch(() => {}); this.r.initTexture(x); }
  env(n) { // soft light around the pair, painted to match the photograph
    if (this.envs[n]) return this.envs[n]; const l = LIGHT[n], s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.r), add = (c, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color(...l.sky.map(x => x * .55)); add(l.sky.map(x => x * 2.6), 9, 6, [0, 6, 1.5]); add(l.sky.map((x, i) => x * .8 + l.c[i] * .75), 3.6, 5, [-5.5, 2.4, 2.6]); add(l.back, 1.8, 3.6, [0, 1.2, -6]); add(l.ground, 14, 14, [0, -3, 0]); add(l.sky.map(x => x * 1.5), 3, 4, [5.5, 2, 1]); const e = pm.fromScene(s, .02, .1, 100, { size: this.small ? 64 : 128 }).texture; pm.dispose(); return this.envs[n] = e;
  }
  async ready(post) { post.endU.tP.value = this.pic('day'); this.env('day'); const w = this.pic('day'); for (let i = 0; i < 200 && !w.image?.width; i++) await new Promise(f => setTimeout(f, 25)); this.r.initTexture(w); this.enter(); this.scene.environment = this.env('day'); this.r.setRenderTarget(post.main); await this.r.compileAsync(this.scene, this.cam); }
  show(n, now) { if (n === this.now && this.k >= 1) return; this.was = this.now; this.now = n; this.k = now ? 1 : 0; const p = this.pic(n); void p; }
  enter() { this.pair.forEach(s => { this.scene.add(s.root); s.shared.uIn.value = 0; s.shared.uBend.value = 0; }); this.t0 = 0; }
  leave(scene) { this.pair.forEach(s => { scene.add(s.root); s.shared.uIn.value = 1; }); }
  frame({ T, now, dt, W, H, tall, turn, ptr, fade, reduced, post }) {
    if (this.k < 1 && this.pic(this.now).image?.width) this.k = Math.min(1, this.k + dt / 1.1); const k = sm(this.k), A = LIGHT[this.was], B = LIGHT[this.now], m = (a, b) => a + (b - a) * k, on = ramp(T, 101.6, 104.8), ch = ramp(T, 104, 106.2), c = this.cam, E = post.endU;
    // the photograph covers the screen; its horizon and its lens decide the camera
    const push = reduced ? 1 : 1.0 + .045 * ramp(T, 100, 104), z = Math.max(W / IMG[0], H / IMG[1]) * 1.02 * push, ih = IMG[1] * z, iw = IMG[0] * z, ax = .5 - ptr.sx * .012 * (tall ? 0 : 1), ay = tall ? .5 : .60; const ox = (W - iw) * ax, oy = (H - ih) * ay; E.uPic.value.set(ox / W, 1 - (oy + ih) / H, iw / W, ih / H); E.tP.value = this.pic(this.was); E.tP2.value = this.pic(this.now).image?.width ? this.pic(this.now) : this.pic(this.was); E.uPm.value = k; E.uPhoto.value = 1; E.uSoft.value = (reduced ? .5 : 1) * on * (tall ? 1.6 : 2.5);
    const Y = tall ? clamp(this.card - .08, .34, .475) : .675, hor = tall ? Math.min(oy + HOR * z, mixn(oy + HOR * z, (Y - .075) * H, on)) : oy + HOR * z; // on a phone the pair stands higher than the horizon of the picture: lift the eye so the top of the stone shows
    c.aspect = W / H; c.fov = 2 * Math.atan(H / 2 / (F * z)) * 180 / Math.PI; c.position.set(0, .4, 0); c.rotation.set(0, 0, 0); c.updateProjectionMatrix(); c.projectionMatrix.elements[9] = -(1 - 2 * hor / H); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    // the pair comes in from below, over a low round of stone
    const f = F * z, want = tall ? Math.min(W * .54, H * .36) : Math.min(W * .33, H * .62), d = SIZE * f / want, hy = hor, X = tall ? .45 : W / H > 1.25 ? .30 : .27, wx = (X - .5) * W / f * d, wy = .4 + (hy - Y * H) / f * d - (1 - on) * (tall ? .92 : .50), bob = reduced ? 0 : Math.sin(now * .0011) * .0045, air = reduced ? 0 : 1 - ramp(T, 103.2, 105.6), base = wy + GROUND * SIZE; // they come down and stand on the stone
    this.stone.position.set(wx, base, -d - .03); this.shade.position.set(wx, base + .001, -d - .03); this.shade.material.uniforms.c.value.copy(this.stone.position); this.stone.scale.setScalar(tall ? .80 : 1); this.shade.scale.setScalar(tall ? .8 : 1);
    const ta = turn.a * Math.PI / 180 + (reduced ? 0 : ptr.sx * .12) + (1 - on) * -.9, pose = [[-.012, 0, .062, Math.PI - .42, 0], [.105, .012, -.105, Math.PI - .16, .0]], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
    this.pair.forEach((s, i) => { const [x, y, zz, yaw] = pose[i], cs = Math.cos(ta), sn = Math.sin(ta); s.root.scale.setScalar(SIZE); s.root.position.set(wx + x * cs + zz * sn, wy + (y * .5 + .016 + bob * (i ? -1 : 1)) * air, -d + zz * cs - x * sn); e.set((i ? -.02 : .03) * air, yaw + ta, ((i ? -.05 : -.03) + bob * 2) * air, 'YZX'); s.root.quaternion.setFromEuler(e); s.root.updateMatrixWorld(true); [-.3, 0, .3].forEach((lx, j) => { v.set(lx, GROUND + .06, 0).applyMatrix4(s.root.matrixWorld); L.uFeet.value[i * 3 + j].set(v.x, v.y, v.z, .055); }); }); void q;
    this.key.position.set(...B.d.map((x, i) => m(A.d[i], x))).multiplyScalar(4); this.key.color.setRGB(...B.c.map((x, i) => m(A.c[i], x))); this.key.intensity = Math.PI * .82; const kd = this.key.position; this.shade.material.uniforms.off.value.set(kd.x / Math.max(kd.y, .2), kd.z / Math.max(kd.y, .2)); this.scene.environment = this.env(k < .5 ? this.was : this.now); this.scene.environmentIntensity = 1 - .35 * Math.sin(Math.PI * k); 
    post.endU.uExp.value = m(A.exp, B.exp); post.endU.uFade.value = fade; post.endU.uVig.value = .20 + .12 * ch; post.endU.uGlow.value = .03; post.endU.uT.value = (now % 977) / 977; post.draw(this.scene, c, { dof: false, air: false, glow: 1, clear: 0 });
  }
}
