// Sevens — backdrop, the word, the portal through the heel, contact shadows, studio light.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { GROUND } from './shoe.js';
import { WORD } from './letters.js';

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
    // the word behind the pair: real outlines, one mesh per letter, laid exactly over the heading of the page; it leaves through its own baseline
    this.word = new THREE.Group(); this.wordU = { uBox: { value: new THREE.Vector4() }, uAsp: { value: 1 }, uInk: v3() };
    WORD.forEach((l, i) => {
      const sh = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${l.d}"/></svg>`).paths.flatMap(q => q.toShapes ? q.toShapes() : SVGLoader.createShapes(q)), g = new THREE.ShapeGeometry(sh, 14); g.translate(l.x, 0, 0);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.wordU, uOff: { value: new THREE.Vector2() } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false,
        vertexShader: 'uniform vec4 uBox; uniform vec2 uOff; varying float vY; void main(){ vec2 p = position.xy + uOff; vY = p.y; gl_Position = vec4(uBox.xy + p * uBox.zw, 0., 1.); }',
        fragmentShader: 'uniform vec3 uInk; varying float vY; void main(){ if (vY < -.0135) discard; gl_FragColor = vec4(uInk, 1.); }' }));
      m.renderOrder = -90; m.frustumCulled = false; this.word.add(m);
    });
    this.word.visible = false; this.scene.add(this.word);

    const T = new THREE.TextureLoader();
    this.shadowTex = T.load('assets/img/shadow.png');
    // the two real openings in the heel: behind them the film is already running
    const q = [[-.3582, -.1375, -.2432, -.1375, -.192, -.2015, -.307, -.2015], [-.1872, -.1375, -.0827, -.1375, -.0315, -.2015, -.136, -.2015]];
    const pos = [], idx = []; q.forEach((c, k) => { const cx = (c[0] + c[2] + c[4] + c[6]) / 4, cy = (c[1] + c[3] + c[5] + c[7]) / 4; for (let i = 0; i < 4; i++) pos.push(cx + (c[i * 2] - cx) * 1.12, cy + (c[i * 2 + 1] - cy) * 1.14, .03); idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx);
    this.portalU = { ...this.vid, uOn: { value: 0 }, uFogP: v3() };
    this.portal = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: this.portalU, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${VID} uniform float uOn; uniform vec3 uFogP; void main(){ gl_FragColor = vec4(mix(uFogP, film(), uOn), 1.); }` }));
    this.portal.renderOrder = 21; this.portal.frustumCulled = false;

    // studio: one big soft box above, two tall strips that draw the edges, a gray floor; the camera side stays dim so that form can be read
    const env = new THREE.Scene(); env.background = new THREE.Color(.20, .205, .21);
    const box = (x, y, z, w, h, i, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 1.01), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(...look); env.add(m); };
    box(.6, 5, .6, 5.2, 3.4, 9); box(5, 1.5, -1.4, 1.2, 4.6, 7); box(-5, 1.8, 1.8, 1, 4.6, 6); box(1.8, 2.6, 5, 3.4, 1.1, 2.6); box(0, -4, 0, 12, 12, .42);
    const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
    this.key = new THREE.DirectionalLight(0xffffff, 1.4); this.key.castShadow = true; const c = this.key.shadow.camera; c.left = c.bottom = -.85; c.right = c.top = .85; c.near = .5; c.far = 6; this.key.shadow.bias = -.0004; this.key.shadow.normalBias = .004; this.key.shadow.radius = 6;
    this.rim = new THREE.DirectionalLight(0xffffff, 0); this.hemi = new THREE.HemisphereLight(0xffffff, 0x8f9092, .4);
    this.scene.add(this.key, this.key.target, this.rim, this.rim.target, this.hemi);
  }
  shadow(order) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: this.shadowTex }, k: { value: 0 }, soft: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // only the colour gets darker: the canvas itself must stay solid
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k, soft; void main(){ float a = 0.; vec2 d = vec2(.022, .036) * soft; for (int i = -2; i < 3; i++) for (int j = -2; j < 3; j++) a += texture2D(t, u + d * vec2(i, j), soft * 2.6).r; gl_FragColor = vec4(0., 0., 0., a * .04 * k); }' }));
    m.renderOrder = order; m.frustumCulled = false; m.position.y = GROUND; this.scene.add(m); return m;
  }
  layer(order, renderer) { // later layers are printed over earlier ones, like exposures on one plate
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.001, .001), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
    m.renderOrder = order; m.frustumCulled = false; m.onBeforeRender = () => renderer.clearDepth(); this.scene.add(m); return m;
  }
}
