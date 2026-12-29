// Sevens — backdrop, the 77 light, the portal through the heel, contact shadows, studio light.
import * as THREE from 'three';
import { GROUND } from './shoe.js';

const VID = `
uniform sampler2D tVid; uniform vec2 uRes; uniform float uVidAspect;
vec3 film(){ vec2 p = gl_FragCoord.xy / uRes; float a = uRes.x / uRes.y; vec2 s = a > uVidAspect ? vec2(1., uVidAspect / a) : vec2(a / uVidAspect, 1.); return texture2D(tVid, (p - .5) * s + .5).rgb; }
`;

export class Stage {
  constructor(renderer) {
    this.scene = new THREE.Scene(); const v3 = () => ({ value: new THREE.Color() });
    this.vid = { tVid: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uVidAspect: { value: 16 / 9 } };
    // backdrop: paper / film, then the colour world that arrives as two slanted bars, like the legs of the mark
    const u = this.bgU = { ...this.vid, cIn: v3(), cOut: v3(), wIn: v3(), wOut: v3(), nIn: v3(), nOut: v3(), uSpot: { value: new THREE.Vector2(.5, .55) }, uVidOn: { value: 0 }, uWipe: { value: 0 }, uFlood: { value: 0 }, uDim: { value: 0 }, uT: { value: 0 } };
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `${VID}
      varying vec2 vUv; uniform vec3 cIn, cOut, wIn, wOut, nIn, nOut; uniform vec2 uSpot; uniform float uVidOn, uWipe, uFlood, uDim, uT;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 grad(vec3 a, vec3 b){ float asp = uRes.x / uRes.y; float d = length((vUv - uSpot) * vec2(min(asp, 1.6), 1.)); return mix(a, b, smoothstep(.05, 1.05, d)); }
      // 1 where the new world is: a leading bar, a gap, then the full field
      float bars(float t){ float asp = uRes.x / uRes.y, w = .13 / max(asp, .8) * 1.3, aa = 1.5 / uRes.x;
        float s = 1. - vUv.x + (vUv.y - .5) * .474 / asp; float gap = w * .8, m = .24 / asp + .02; float e = mix(-m, 1. + m + w + gap, t); float a = smoothstep(aa, -aa, s - e) * smoothstep(-aa, aa, s - (e - w)); float b = smoothstep(aa, -aa, s - (e - w - gap)); return max(a, b); }
      void main(){
        vec3 c = grad(cIn, cOut);
        if (uVidOn > .001) { vec3 f = film(); f *= 1. - uDim * smoothstep(.75, 0., vUv.y); c = mix(c, f, uVidOn); }
        if (uWipe > .001) { vec3 w = grad(wIn, wOut); if (uFlood > .001) w = mix(w, grad(nIn, nOut), bars(uFlood)); c = mix(c, w, bars(uWipe)); }
        c += (hash(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 128.;
        gl_FragColor = vec4(c, 1.);
      }` }));
    bg.renderOrder = -100; bg.frustumCulled = false; this.scene.add(bg);
    // the heel is trimmed along the stem of the seven: paper up to a slanted edge, with one thin echo of that edge
    this.cutU = { uRes: this.vid.uRes, cIn: u.cIn, cOut: u.cOut, uSpot: u.uSpot, uCut: { value: 0 } };
    const cut = this.cut = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.cutU, depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 cIn, cOut; uniform vec2 uSpot, uRes; uniform float uCut;
      void main(){ float asp = uRes.x / uRes.y, aa = 1.2 / uRes.x, s = vUv.x - (vUv.y - .5) * .474 / asp, e = mix(-.4, .375, uCut), w = .013;
        float a = smoothstep(aa, -aa, s - e); a = max(a, smoothstep(-aa, aa, s - e - w * 1.5) * smoothstep(aa, -aa, s - e - w * 2.5));
        float d = length((vUv - uSpot) * vec2(min(asp, 1.6), 1.)); gl_FragColor = vec4(mix(cIn, cOut, smoothstep(.05, 1.05, d)), a); }` }));
    cut.renderOrder = 200; cut.frustumCulled = false; cut.visible = false; this.scene.add(cut);

    // the mark as a light box: two sevens, drawn stroke after stroke
    const P1 = [[17, 23], [98.6, 23], [100.9, 26.8], [61.5, 101], [51.2, 101], [88.2, 31.2], [17, 31.2]], P2 = [[17, 37.8], [77, 37.8], [43.5, 101], [33.3, 101], [62.4, 46], [17, 46]];
    this.sign = new THREE.Group(); this.signU = { uCol: v3(), uP: { value: new THREE.Vector2(1, 1) }, uG: { value: 0 }, cPi: v3(), cPo: v3(), uSpot: u.uSpot, uRes: this.vid.uRes };
    [P1, P2].forEach((p, i) => {
      const sh = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2((x - 59) / 78, (62 - y) / 78)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.ShaderMaterial({
        uniforms: this.signU, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, transparent: false, defines: { IDX: i },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 vP; uniform vec3 uCol, cPi, cPo; uniform vec2 uP, uSpot, uRes; uniform float uG; void main(){ float p = IDX == 0 ? uP.x : uP.y; float s = vP.y > (IDX == 0 ? .39 : .2) ? (vP.x + .54) / 1.09 * .5 : .5 + ((IDX == 0 ? .39 : .2) - vP.y) / .9 * .5; if (1. - s > p) discard; vec2 uv = gl_FragCoord.xy / uRes; float d = length((uv - uSpot) * vec2(min(uRes.x / uRes.y, 1.6), 1.)); gl_FragColor = vec4(mix(uCol, mix(cPi, cPo, smoothstep(.05, 1.05, d)), uG), 1.); }`
      }));
      m.renderOrder = -90; m.frustumCulled = false; this.sign.add(m);
    });
    this.scene.add(this.sign);
    const T = new THREE.TextureLoader();
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(240 / 78, 240 / 78), new THREE.MeshBasicMaterial({ alphaMap: T.load('assets/img/glow.png'), color: 0xffffff, transparent: true, opacity: .5, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    this.glow.material.transparent = false; this.glow.renderOrder = -95; this.glow.position.set(.01, .025, 0); this.sign.add(this.glow);
    // its reflection in the black floor
    this.signR = this.sign.clone(); this.scene.add(this.signR);
    this.signRU = { uCol: v3(), uP: this.signU.uP };
    this.signR.children.forEach((m, i) => { m.renderOrder = -97; if (i < 2) { m.material = m.material.clone(); m.material.uniforms = this.signRU; } else m.visible = false; });

    this.shadowTex = T.load('assets/img/shadow.png');
    // the two real openings in the heel: behind them the film is already running
    const q = [[-.3405, -.1355, -.2475, -.1375, -.198, -.1985, -.2915, -.1975], [-.1735, -.1365, -.0825, -.143, -.032, -.1985, -.1245, -.197]];
    const pos = [], idx = []; q.forEach((c, k) => { const cx = (c[0] + c[2] + c[4] + c[6]) / 4, cy = (c[1] + c[3] + c[5] + c[7]) / 4; for (let i = 0; i < 4; i++) pos.push(cx + (c[i * 2] - cx) * 1.12, cy + (c[i * 2 + 1] - cy) * 1.14, .03); idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx);
    this.portalU = { ...this.vid, uOn: { value: 0 }, uFogP: v3() };
    this.portal = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: this.portalU, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${VID} uniform float uOn; uniform vec3 uFogP; void main(){ gl_FragColor = vec4(mix(uFogP, film(), uOn), 1.); }` }));
    this.portal.renderOrder = 21; this.portal.frustumCulled = false;

    // studio
    const env = new THREE.Scene(); env.background = new THREE.Color(.16, .16, .165);
    const box = (x, y, z, w, h, i, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(...look); env.add(m); };
    box(0, 5, -1.2, 6, 3.2, 7.5); box(4.6, 1.6, -3.6, 1.1, 4.2, 6); box(-5, 1.4, -1.6, .9, 4, 5); box(0, 1.8, 5, 5, 1, 4.5); box(0, -4, 0, 9, 9, .35);
    const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(env, .035).texture; pm.dispose();
    this.key = new THREE.DirectionalLight(0xffffff, 1.4); this.key.castShadow = true; const c = this.key.shadow.camera; c.left = c.bottom = -.75; c.right = c.top = .75; c.near = .5; c.far = 6; this.key.shadow.bias = -.0004; this.key.shadow.normalBias = .006; this.key.shadow.radius = 5;
    this.rim = new THREE.DirectionalLight(0xffffff, 0); this.hemi = new THREE.HemisphereLight(0xffffff, 0xb8b6b2, .4);
    this.scene.add(this.key, this.key.target, this.rim, this.rim.target, this.hemi);
  }
  shadow(order) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: this.shadowTex }, k: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(0., 0., 0., texture2D(t, u).r * k); }' }));
    m.renderOrder = order; m.frustumCulled = false; m.position.y = GROUND; this.scene.add(m); return m;
  }
  layer(order, renderer) { // later layers are printed over earlier ones, like exposures on one plate
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.001, .001), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
    m.renderOrder = order; m.frustumCulled = false; m.onBeforeRender = () => renderer.clearDepth(); this.scene.add(m); return m;
  }
}
