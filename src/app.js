import * as THREE from 'three';
import { loadShoe, Shoe, pose, STRIDE, GROUND, PARTS } from './shoe.js';
import { Stage } from './stage.js';
import { build, PAPER, NIGHT, XE } from './timeline.js';
import { initUI, COLORS, state } from './ui.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const acts = [...document.querySelectorAll('[data-act]')], canvas = $('#gl'), video = $('#film');
const ui = initUI({ reduced });

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); } catch (e) { flat(); }
if (renderer) start();

// no graphics card: the same page with stills of the same scene and an ordinary video
function flat() {
  video.inert = false;
  root.classList.remove('gl'); root.classList.add('no-gl', 'ready'); video.controls = !reduced && false; video.preload = 'metadata';
  const pic = $('.choose .still'); const paint = c => { pic.src = `assets/img/still-${c}.webp`; pic.alt = `Sevens in ${COLORS[c].name}`; root.dataset.tone = 'dark'; $('.choose').dataset.c = c; }; ui.onColor = paint; paint('chalk');
  if (!reduced && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (e.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: .3 }).observe(video);
}

function start() {
  root.classList.add('gl');
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.sortObjects = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const stage = new Stage(renderer), { scene } = stage, cam = new THREE.PerspectiveCamera(28, 1, .012, 40);
  let W, H, mobile, tl, S, rest, bounds = [], T = 0, TT = 0, running = true;
  stage.key.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);

  // textures drawn in place: the mark is the owner's vector
  const mc = document.createElement('canvas'); mc.width = mc.height = 256; const g = mc.getContext('2d'); g.scale(256 / 88, 256 / 88); g.translate(-15.5, -18);
  g.fill(new Path2D('M17 23H98.67A2.6 2.6 0 0 1 100.97 26.82L61.5 101H51.2L88.22 31.2H17ZM17 37.8H77L43.5 101H33.3L62.46 46H17Z'));
  const mark = new THREE.CanvasTexture(mc); mark.anisotropy = 8; mark.generateMipmaps = true;
  const sevens = new THREE.TextureLoader().load('assets/img/sevens.png'); sevens.generateMipmaps = false; sevens.minFilter = THREE.LinearFilter;
  const tex = { mark, sevens };

  const main = new Shoe(tex, { shadows: true, order: 20 }); main.root.add(stage.portal); stage.layer(19, renderer);
  const floorMain = stage.shadow(-20);
  const N = 7, ech = Array.from({ length: N }, (_, i) => { const s = new Shoe(tex, { order: 1 + i * 2 }); stage.layer(i * 2, renderer); s.root.visible = false; s.floor = stage.shadow(-20 - i); scene.add(s.root); return s; });
  const mirror = new Shoe(tex, { order: -80 }); mirror.root.scale.y = -1; mirror.root.visible = false; scene.add(mirror.root);
  scene.add(main.root); main.root.visible = false;

  // colour of the pair
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const setTint = (key, c) => [main, ...ech, mirror].forEach(s => { PARTS.forEach(p => { const t = COLORS[c].parts[p]; s.u[p][key].value.set(...(t ? lin(t) : [1, 1, 1]), t ? 1 : 0); }); });
  let curC = 'chalk', nextC = 'chalk', sweep = 1, viewC = 'chalk';
  const world = c => COLORS[c].world.map(h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace));
  const applyMark = c => [main, ...ech].forEach(s => s.shared.uMarkCol.value.set(COLORS[c].mark));
  setTint('uTintA', 'chalk'); setTint('uTintB', 'chalk'); applyMark('chalk');
  ui.onColor = c => { if (c === nextC) return; if (sweep < 1) { curC = nextC; } setTint('uTintA', curC = nextC); setTint('uTintB', c); nextC = c; sweep = reduced ? 1 : 0; kick = 1; wake(); };

  // --- loading: the two strokes of the sign are the progress bar
  let load = 0, loadShown = 0, intro = 0, t0 = performance.now();
  const smallFirst = innerWidth < 800 || navigator.connection?.saveData;
  const dir = 'assets/model/';
  const prog = k => e => { if (e.total) load = Math.max(load, k * e.loaded / e.total); };
  loadShoe(dir + (smallFirst ? 'sevens-s.glb' : 'sevens.glb'), prog(.95)).then(async d => {
    main.use(d); main.root.visible = true; load = 1;
    if (smallFirst) { [...ech, mirror].forEach(s => s.use(d)); await new Promise(r => setTimeout(r, 1200)); main.use(await loadShoe(dir + 'sevens.glb')); }
    else { const s = await loadShoe(dir + 'sevens-s.glb'); [...ech, mirror].forEach(x => x.use(s)); }
    root.classList.add('ready'); wake();
  }).catch(e => { console.warn('model', e); running = false; flat(); });

  // --- film as a texture; the element itself stays in the page as the fallback
  video.inert = true;
  let live = false;
  const still = new THREE.TextureLoader().load(innerWidth / innerHeight < .9 ? 'assets/img/film-poster-m.webp' : 'assets/img/film-poster.webp', t => { if (!live) stage.vid.uVidAspect.value = t.image.width / t.image.height; }); still.generateMipmaps = false; still.minFilter = THREE.LinearFilter;
  const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.NoColorSpace; vt.generateMipmaps = false; stage.vid.tVid.value = still;
  

  const swapFilm = () => { if (!live && video.readyState >= 2 && video.currentTime > .02) { live = true; stage.vid.tVid.value = vt; stage.vid.uVidAspect.value = video.videoWidth / video.videoHeight; } };

  // sharpness follows the frame time. If fewer pixels did not make frames faster, the limit is elsewhere (a phone saving power, a busy computer): keep it sharp
  const Q = { level: 0, sum: 0, n: 0, prev: 0, lock: false }, ratio = () => Math.min(devicePixelRatio, W < 800 ? 2 : 1.75) * [1, .75, .55, .42][Q.level];
  const sharp = l => { Q.level = l; stage.key.castShadow = l < 2; renderer.setPixelRatio(ratio()); renderer.setSize(W, H, false); renderer.getDrawingBufferSize(stage.vid.uRes.value); };
  function judge(ms) {
    if (Q.lock || document.hidden || intro < 1 || ms > 900) return; Q.sum += ms; if (++Q.n < 16) return; const avg = Q.sum / Q.n; Q.sum = Q.n = 0;
    if (Q.prev && avg > Q.prev * .86) { Q.lock = true; sharp(Q.level - 1); return; }
    if (avg > 36 && Q.level < 3) { Q.prev = avg; sharp(Q.level + 1); } else Q.prev = 0;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; flat(); });

  function resize() {
    const r = $('.probe').getBoundingClientRect(); W = innerWidth; H = Math.max(innerHeight, Math.round(r.height));
    const long = H > 2600; root.classList.toggle('long', long); if (long) { root.classList.remove('gl'); return; } if (root.classList.contains('long') === false && !root.classList.contains('no-gl')) root.classList.add('gl'); // a whole-page capture or print: stills instead of a 15 000 px canvas
    renderer.setPixelRatio(ratio()); renderer.setSize(W, H, false);
    canvas.style.height = H + 'px'; cam.aspect = W / H; renderer.getDrawingBufferSize(stage.vid.uRes.value);
    const m = W / H < .9; if (m !== mobile) { mobile = m; ({ tl, S, rest } = build(mobile)); window.__sevens = { S, get T() { return T; }, y: t => { const i = Math.min(5, Math.floor(t)); return bounds[i] + (bounds[i + 1] - bounds[i]) * (t - i); } }; }
    const y = scrollY; bounds = acts.map(a => a.getBoundingClientRect().top + y); bounds.push(document.documentElement.scrollHeight); wake();
  }
  const timeAt = y => { let i = 0; while (i < bounds.length - 2 && y >= bounds[i + 1]) i++; return i + clamp((y - bounds[i]) / Math.max(1, bounds[i + 1] - bounds[i])); };
  addEventListener('resize', resize); new ResizeObserver(resize).observe(document.body);
  addEventListener('scroll', () => wake(), { passive: true });

  // --- pointer: parallax everywhere, free turning in acts 3 and 5
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, turn = { v: 0, a: 0, el: 0, vel: 0, drag: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; if (e.pointerType === 'mouse') wake(); }, { passive: true });
  document.querySelectorAll('[data-turn]').forEach(z => {
    let lx = 0; z.addEventListener('pointerdown', e => { turn.drag = true; lx = e.clientX; z.setPointerCapture(e.pointerId); z.classList.add('held'); });
    z.addEventListener('pointermove', e => { if (!turn.drag) return; const d = (e.clientX - lx) / innerWidth * 260; lx = e.clientX; turn.a += d; turn.vel = d * 60; wake(); });
    const end = () => { turn.drag = false; z.classList.remove('held'); wake(); }; z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    z.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); turn.vel = k * 190; wake(); } });
  });

  // --- frame
  const tag = $('.buy'), tagP = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let wasOn = false; const hist = [], P = {}, col = new THREE.Color(), fog = new THREE.Color(), tmp = new THREE.Color();
  let last = performance.now(), idle = 0, kick = 0, raf = 0, clock = 0;
  function wake() { idle = 0; if (!raf && running) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const put = (s, x, y, rz, ry) => { s.root.position.set(x, y, 0); s.root.rotation.set(0, ry, rz, 'YZX'); };
  const setShadow = (m, x, lift, rz, k) => { const a = Math.abs(rz); m.visible = k > .01; m.position.x = x + (rz > 0 ? -1 : 1) * Math.min(.3, a * .55); m.scale.set(1 - Math.min(.55, a * .8), 1, 1 - lift * .8); m.material.uniforms.k.value = k * clamp(1 - lift * 2.4) * .62; };

  function frame(now) {
    raf = 0; if (root.classList.contains('long')) return; const ms = now - last, dt = Math.min(.12, ms / 1000); last = now; if (ms > 1) judge(ms); clock += dt;
    TT = timeAt(scrollY); if (reduced) { const i = Math.min(5, Math.floor(TT)); TT = T = TT >= 6 ? 6 : rest[i]; } else T += (TT - T) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(TT - T) < .00005) T = TT;
    tl.time(T); const act = Math.floor(T), h = S;
    ui.frame(TT, T);

    loadShown += (load - loadShown) * (1 - Math.exp(-dt * 6)); if (load === 1 && loadShown > .985) loadShown = 1;
    if (main.ready && loadShown > .9) intro = reduced ? 1 : Math.min(1, intro + dt / 1.55);
    const inn = 1 - Math.pow(1 - intro, 4);

    // user turning
    if (!turn.drag) { turn.a += turn.vel * dt; turn.vel *= Math.exp(-dt * 3.2); } else turn.vel *= Math.exp(-dt * 12);
    const turnable = (T > 3.08 && T < 3.76) || T > 4.86; if (!turnable) { turn.a = ((turn.a + 180) % 360 + 360) % 360 - 180; turn.a *= Math.exp(-dt * 7); turn.vel = 0; }
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 4)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 4));
    const par = reduced ? 0 : T > 3.9 && T < 4.72 ? 0 : 1;

    // where the pair is
    let x = h.shx, y = 0, rz = 0, ry = h.sry - turn.a * Math.PI / 180, lift = 0, bend = 0; const step = h.u >= 0;
    const heroIn = T < 1 ? 1 : 0; x -= (1 - inn) * 2.6 * heroIn;
    if (step) { pose(h.u, P); const c = h.conv, q = pose(3, {}); x = mix(P.x, XE, c); y = mix(P.y, 0, c); rz = P.rz * (1 - c); bend = P.bend * (1 - c); lift = P.lift * (1 - c); }
    const breathe = reduced ? 0 : Math.sin(clock * .9) * .012 * (T < .8 ? 1 - T : T > 4.9 ? 1 : 0); ry += breathe * 2.2 + ptr.sx * .16 * par * (T < 1 || T > 4.72 ? 1 : .35);
    put(main, x, y, rz, ry); main.shared.uBend.value = bend; main.shared.uSeven.value.set(h.s1, h.s2); stage.cut.visible = h.cut > .002; stage.cutU.uCut.value = h.cut;
    main.root.visible = !!main.ready && h.pair > .5 && T < 5.999;

    // parts
    const E = { laces: .36, tongue: .235, upper: .13, toe: .04, lining: -.03, midsole: -.17, outsole: -.27 }; const sel = ui.part;
    PARTS.forEach(p => { const m = main.mesh[p]; m.position.set(p === 'toe' ? .15 * h.ex : p === 'tongue' ? .02 * h.ex : 0, E[p] * h.ex, 0); });

    // camera
    const asp = W / H, wide = clamp((1.2 - asp) / .5), fit = Math.max(1, 1.5 / asp * mix(1, .7, wide)), near = clamp((h.ld + 1.2) / 1.0); // at the opening the frame no longer depends on the screen shape
    const shortK = mobile ? clamp((asp - .47) / .13) : 0, sH = shortK * clamp((.75 - T) * 3), sC = shortK * clamp((T - 4.66) * 6), sL = (mobile ? Math.max(shortK, clamp((780 - H) / 90)) : 0) * clamp((T - 2.7) * 6) * clamp((3.86 - T) * 6); // short phone screens: room for the name and the list
    const dist = Math.exp(h.ld + sH * .13 + sC * .16 + sL * .3) * mix(1, fit, near), az = (h.az + ptr.sx * 5 * par) * Math.PI / 180, el = (h.el + ptr.sy * 3 * par) * Math.PI / 180;
    const tx = step ? mix(h.tx, mix(mobile ? .64 : .5, .95, h.conv) * P.x, h.follow) : h.tx;
    cam.position.set(tx + dist * Math.cos(el) * Math.sin(az), h.ty + dist * Math.sin(el), h.tz + dist * Math.cos(el) * Math.cos(az)); cam.lookAt(tx, h.ty, h.tz);
    cam.setViewOffset(W, H, -h.ox * W, (h.oy + sH * .085 - sC * .035 + sL * .085) * H, W, H);
    // the price tag hangs on the heel: it follows that point of the shoe as the camera leans
    if (tag && T < .5 && W / H >= 1.2) { cam.updateMatrixWorld(); const u = Math.min(H, W / 1.5) / 100; tagP.set(-.42, -.2, -.13).applyAxisAngle(up, ry).project(cam); tag.style.setProperty('--tx', ((tagP.x + 1) / 2 * W - .62 * W - 43.69 * u).toFixed(1) + 'px'); tag.style.setProperty('--ty', ((1 - tagP.y) / 2 * H - .4 * H - 21.53 * u).toFixed(1) + 'px'); }

    // light
    stage.key.position.set(x + .9, 2.4, -1.7); stage.key.target.position.set(x, 0, 0); stage.rim.position.set(x - .8, 1.1, 2.4); stage.rim.target.position.set(x, 0, 0);
    stage.key.intensity = h.key; stage.rim.intensity = h.rim; stage.hemi.intensity = h.hemi; scene.environmentIntensity = h.env; scene.environmentRotation.y = Math.PI;

    // backdrop
    const b = stage.bgU, A = h.paper ? PAPER : NIGHT; b.cIn.value.setRGB(...A[0], THREE.LinearSRGBColorSpace); b.cOut.value.setRGB(...A[1], THREE.LinearSRGBColorSpace);
    b.uSpot.value.set(.5 + h.ox, .56 + h.oy); b.uVidOn.value = h.vid; b.uDim.value = h.dim; b.uWipe.value = h.wipe; b.uT.value = clock;
    if (sweep < 1) { sweep = Math.min(1, sweep + dt / 1.15); if (sweep === 1) curC = nextC; }
    const e = sweep < .5 ? 2 * sweep * sweep : 1 - Math.pow(-2 * sweep + 2, 2) / 2, wc = world(curC), wn = world(nextC); b.wIn.value.copy(wc[0]); b.wOut.value.copy(wc[1]); b.nIn.value.copy(wn[0]); b.nOut.value.copy(wn[1]); b.uFlood.value = sweep < 1 ? e : 1; if (sweep === 1) { b.wIn.value.copy(wn[0]); b.wOut.value.copy(wn[1]); b.uFlood.value = 0; }
    main.shared.uSweep.value = sweep < 1 ? mix(-.75, .75, e) : 9; [...ech, mirror].forEach(s => s.shared.uSweep.value = main.shared.uSweep.value);
    if (sweep >= .5 && viewC !== nextC) applyMark(viewC = nextC); main.shared.uInk.value.set(COLORS[viewC].ink);

    // the sign
    const vis = h.signS > .01 && T < 1; stage.sign.visible = vis; stage.signR.visible = vis && h.refl > .01;
    if (vis) {
      const s = h.signS; stage.sign.position.set(-h.signX, h.signY, h.signZ); stage.sign.rotation.y = Math.PI; stage.sign.scale.set(s, s, 1);
      stage.signU.uCol.value.setRGB(h.sr, h.sg, h.sb, THREE.LinearSRGBColorSpace); stage.signU.uG.value = h.signG; stage.signU.cPi.value.setRGB(...PAPER[0], THREE.LinearSRGBColorSpace); stage.signU.cPo.value.setRGB(...PAPER[1], THREE.LinearSRGBColorSpace); stage.glow.material.opacity = h.glow * clamp(loadShown * 1.2 - .2); stage.glow.scale.setScalar(1);
      stage.signU.uP.value.set(clamp(loadShown / .72), clamp((loadShown - .22) / .78));
      stage.signR.position.set(stage.sign.position.x, 2 * GROUND - stage.sign.position.y, h.signZ); stage.signR.rotation.y = Math.PI; stage.signR.scale.set(s, -s, 1);
      const k = .075 * h.refl; stage.signRU.uCol.value.setRGB(mix(NIGHT[1][0], 1, k), mix(NIGHT[1][1], 1, k), mix(NIGHT[1][2], 1, k), THREE.LinearSRGBColorSpace);
    }

    // colours the echoes dissolve into (display space, straight from the backdrop)
    const F = (T > 4.685 ? wn[0].clone().lerp(wn[1], .3) : fog.setRGB(...A[0], THREE.LinearSRGBColorSpace).lerp(tmp.setRGB(...A[1], THREE.LinearSRGBColorSpace), h.paper ? .3 : .75));
    [main, ...ech, mirror].forEach(s => s.shared.uFog.value.copy(F));
    let only = null; if (h.ex > .4 && sel) { only = {}; PARTS.forEach(p => only[p] = p === sel ? 0 : .72); }
    PARTS.forEach(p => { const u = main.u[p].uFade, t = only ? only[p] : 0; u.value += (t - u.value) * (1 - Math.exp(-dt * 9)); if (u.value < .002) u.value = 0; });
    setShadow(floorMain, x, lift + h.ex * .3, rz, h.floor * (main.root.visible ? 1 : 0));

    // echoes: the first act keeps three behind the pair, the step leaves seven, the last act shows them only while the pair turns
    if (main.root.visible !== wasOn) { wasOn = main.root.visible; hist.length = 0; } // a pair that has just walked in has no past
    hist.unshift({ t: clock, x, y, rz, ry }); while (hist.length > 90) hist.pop();
    const past = d => { const t = clock - d; let i = 0; while (i < hist.length - 1 && hist[i].t > t) i++; return hist[i]; };
    const speed = Math.abs(ry - past(.12).ry) + Math.abs(x - past(.12).x) * 1.6;
    ech.forEach((s, i) => {
      let on = false, f = 1, k = 0;
      if (T < 1 && h.ech > .005) { const j = N - 1 - i; if (j < 3) { const q = past(.1 * (j + 1)), sp = (j + 1) * h.ech * (mobile ? .85 : 1); put(s, q.x - sp * .33, 0, 0, q.ry); s.root.position.z = sp * .42; s.shared.uBend.value = 0; f = [.5, .72, .86][j]; f = 1 - (1 - f) * h.echF * clamp(intro * 1.6 - .1 * j); on = f < .995 && main.root.visible; } }
      else if (step) { const du = h.u - i; if (du > .015 && i < 7) { const q = pose(i, {}), c = clamp((h.conv * 1.5 - (6 - i) * .06)); const cc = c * c; put(s, mix(q.x, XE, cc), mix(q.y, 0, cc), q.rz * (1 - cc), 0); s.shared.uBend.value = q.bend * (1 - cc); f = mix(.16, .74, clamp((6 - i) / 6 * clamp(h.u / 4))); f = mix(f, 1, c); if (i === 6) f = 1; on = f < .99; k = (1 - f) * h.floor * .9; setShadow(s.floor, s.root.position.x, q.lift, q.rz * (1 - cc), k); } }
      else if (h.trail > .5 && !reduced) { const j = N - 1 - i; if (j < 4) { const q = past(.055 * (j + 1)); put(s, q.x, q.y, q.rz, q.ry); s.shared.uBend.value = 0; f = 1 - clamp(speed * 2.4 - .06) * [.62, .44, .28, .15][j]; on = f < .97 && main.root.visible; } }
      s.root.visible = on && !!s.ready; if (!(k > .01)) s.floor.visible = false; if (on) s.fade(f);
    });
    const rf = T < 1 && h.refl > .01 && main.root.visible && mirror.ready; mirror.root.visible = !!rf; if (rf) { mirror.root.position.set(x, 2 * GROUND, 0); mirror.root.rotation.set(0, ry, 0); mirror.fade(1 - .17 * h.refl * clamp(intro * 2)); }

    // portal and film
    stage.portal.visible = h.portal > .01; stage.portalU.uOn.value = h.portal; stage.portalU.uFogP.value.copy(F);
    const film = T > 3.72 && T < 4.95; if (film && !reduced) { if (video.paused) { if (video.preload !== 'auto') video.preload = 'auto'; video.play().catch(() => {}); } } else if (!video.paused) video.pause();
    swapFilm(); if (T > 2.2 && T < 4.75 && video.preload === 'none' && !reduced) { video.preload = 'auto'; video.load(); }
    if (reduced && film && video.readyState < 2) video.preload = 'auto';

    const covered = scrollY > bounds[6] + 40; if (!covered) renderer.render(scene, cam);
    const busy = Math.abs(TT - T) > .0002 || intro < 1 || film || sweep < 1 || Math.abs(turn.vel) > .5 || turn.drag || speed > .002 || Math.abs(ptr.x - ptr.sx) > .002 || only || PARTS.some(p => main.u[p].uFade.value > 0);
    idle = busy ? 0 : idle + dt; const alive = !document.hidden && !covered && ((T < .85 || T > 4.85) && !reduced);
    if (kick) kick = 0;
    if ((idle < 1.2 || alive) && running) raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  resize(); T = TT = timeAt(scrollY); wake();
}
