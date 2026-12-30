// Sevens — a pair of sneakers leaves the house while its owner sleeps. One camera, one line of time, moved by scrolling.
import * as THREE from 'three';
import { loadShoe, Shoe, PARTS, INSIDE, GROUND, SIZE } from './shoe.js';
import { loadVilla, sky } from './villa.js';
import { L, SunShadow } from './light.js';
import { Post } from './post.js';
import { FALL, footAt, place } from './walk.js';
import { steps, camera, morning, clockAt, END, CUT, STAIR, TOP, LOW } from './score.js';
import { Door } from './door.js';
import { Quiet } from './quiet.js';
import { House } from './sound.js';
import { initUI, COLORS, allLines } from './ui.js';

const $ = s => document.querySelector(s), root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = x => x * x * (3 - 2 * x), ramp = (x, a, b) => sm(clamp((x - a) / (b - a)));
const canvas = $('#gl'), main = $('main'); let W = 1, H = 1, tall = false, span = 1, T = 0, TT = 0, jump = null, wake = () => {};
const REST = [[7, 0], [20, 14], [28, 25], [55, 40], [72, 60], [90, 79], [100, 98.6], [104.4, 101], [999, 108]];

const top = t => t / END * span, goto = t => { t = clamp(t, 0, END); if (!root.classList.contains('gl') || reduced || Math.abs(t - T) < 9) { scrollTo(0, top(t)); return; } jump = { t, k: 0, done: 0 }; wake(); };
const ui = initUI({ reduced, goto }), quiet = new Quiet(), house = new House();
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || !root.classList.contains('gl')) return; e.preventDefault(); goto(a.hash === '#choose' ? 107 : 0); if (a.classList.contains('skip')) $('input[name=color]:checked').focus({ preventScroll: true }); });
ui.again = () => { quiet.peak = 0; quiet.wakes = 0; if (root.classList.contains('gl')) goto(0); else scrollTo(0, 0); };
$('#sound').addEventListener('click', async e => { const b = e.currentTarget, on = await house.toggle(); b.setAttribute('aria-pressed', on); });
$('#mic').addEventListener('click', async e => { const b = e.currentTarget; try { const on = await quiet.listen(!quiet.mic); b.setAttribute('aria-pressed', on); b.textContent = on ? 'He can hear you' : 'Let him hear you'; } catch { b.textContent = 'Microphone is off'; } });

const keep = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { return 1; } };
// a graphics card that drops the page (driver change, sleep) takes the baked light with it: start over once, then fall back to stills
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (keep('sevens-lost')) return flat(); keep('sevens-lost', '1'); location.reload(); });
let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) throw 0; } catch { r = null; flat(); }
if (r) start().catch(e => { console.warn('Sevens', e); flat(); });

function flat() { // no graphics card: the same story in stills
  root.classList.remove('gl'); root.classList.add('no-gl', 'ready'); const pic = $('.choose .still'), paint = c => { pic.src = `assets/img/v3-${c}.webp`; pic.alt = `Sevens in ${COLORS[c].name}. Behind them their owner stands in his doorway in white socks`; }; ui.onColor = paint; paint('chalk');
}

async function start() {
  // a phone first plays the headline undisturbed: files are fetched at once, the heavy work waits for the last line to land
  if (innerWidth < 800) { ['villa', 'sevens-s'].forEach(n => fetch(`assets/model/${n}.glb`).catch(() => {})); const fp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now(); await new Promise(f => setTimeout(f, Math.max(0, fp + 950 - performance.now()))); }
  r.debug.checkShaderErrors = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; const small = innerWidth < 800 || matchMedia('(pointer: coarse)').matches, M = small ? '-m' : '';
  const mgr = new THREE.TextureLoader(), aniso = small ? 4 : 8, t = (n, o = {}) => { const x = mgr.load('assets/' + n + '.webp', () => wake()); x.wrapS = x.wrapT = o.tile ? THREE.RepeatWrapping : o.mirror ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping; x.anisotropy = aniso; if (!o.raw) x.colorSpace = THREE.SRGBColorSpace; return x; };
  const tex = { oak: t('villa/oak', { mirror: 1 }), marbleW: t('villa/marble-w', { mirror: 1 }), marbleB: t('villa/marble-b', { mirror: 1 }), lime: t('villa/lime', { mirror: 1 }), art: [1477, 1577, 1677, 1777, 1877, 1977, 2026].map(y => t('villa/p' + y)), lake: t('villa/lake', { mirror: 1 }) };
  const mc = document.createElement('canvas'); mc.width = mc.height = 256; const g = mc.getContext('2d'); g.scale(256 / 88, 256 / 88); g.translate(-15.5, -18); g.fill(new Path2D('M17 23H98.67A2.6 2.6 0 0 1 100.97 26.82L61.5 101H51.2L88.22 31.2H17ZM17 37.8H77L43.5 101H33.3L62.46 46H17Z'));
  const mark = new THREE.CanvasTexture(mc); mark.anisotropy = 8; const stex = { mark, grain: t('img/grain', { tile: 1, raw: 1 }), fine: t('img/fine', { tile: 1, raw: 1 }), weave: t('img/weave', { tile: 1, raw: 1 }), cork: t('img/cork', { tile: 1 }) };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .03, 60);
  const [villa, data] = await Promise.all([loadVilla('assets/model/villa.glb', tex), loadShoe(small ? 'assets/model/sevens-s.glb' : 'assets/model/sevens.glb')]);
  const dome = sky(tex.lake); scene.add(villa.group, dome);
  const pair = [0, 1].map(() => { const s = new Shoe(stex); s.use(data); scene.add(s.root); return s; }), meshes = pair.flatMap(s => s.meshes);

  // the sleeper: a picture that breathes
  const sleepU = { ...L, t: { value: t('villa/sleeper' + M) } };
  const sleeper = new THREE.Mesh(new THREE.PlaneGeometry(2.16, .7103), new THREE.ShaderMaterial({ transparent: true, uniforms: sleepU, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = uv; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; varying vec3 w; uniform sampler2D t; uniform vec3 uSky, uLamp, uMoonCol; uniform float uTime; void main(){ vec2 p = u; float b = sin(uTime * 1.48) * .5 + .5; float k = exp(-pow((p.x - .70) / .13, 2.)) * smoothstep(.45, .62, p.y) * smoothstep(1.02, .80, p.y); p.y -= k * .010 * b; float arm = smoothstep(.36, .10, p.y) * exp(-pow((p.x - .735) / .05, 2.)); p.x += arm * .0022 * sin(uTime * .8);
      vec4 c = texture2D(t, p); if (c.a < .02) discard; vec3 l = uSky * vec3(.235, .245, .26) + uLamp * vec3(1.05, .70, .40) + uMoonCol * (.045 + .20 * smoothstep(.25, .95, u.x)); gl_FragColor = vec4(c.rgb * l, c.a); }` }));
  sleeper.rotation.y = Math.PI / 2; sleeper.position.set(1.02, .3535, .12); sleeper.renderOrder = 60; scene.add(sleeper);

  const beam = new THREE.DirectionalLight(0xffffff, Math.PI); scene.add(beam, beam.target); const shadow = new SunShadow(small ? 1024 : 2048); shadow.root = scene;
  const post = new Post(r, { small }), cube = new THREE.WebGLCubeRenderTarget(small ? 64 : 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), probe = new THREE.CubeCamera(.05, 40, cube), pm = new THREE.PMREMGenerator(r); let env = null;
  const door = new Door(r, t, pair, small);

  // colour of the pair
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, tint = (key, c) => pair.forEach(s => PARTS.forEach(p => { const [h, k = .5] = [].concat(COLORS[c].parts[p]); s.u[p][key].value.set(...lin(h), k); })), markOf = c => pair.forEach(s => s.shared.uMarkCol.value.set(COLORS[c].mark));
  let col = 'chalk', nextCol = 'chalk', sweep = 1; tint('uTintA', col); tint('uTintB', col); markOf(col);
  ui.onColor = c => { if (c === nextCol) return; if (sweep < 1) col = nextCol; tint('uTintA', col = nextCol); tint('uTintB', c); nextCol = c; sweep = reduced ? .999 : 0; door.show(COLORS[c].shot, reduced); wake(); };

  // sharpness follows the frame time
  const Q = { level: small ? 1 : 0, sum: 0, n: 0, prev: 0, lock: false }, CAP = [1.75, 1.35, 1, .8], ratio = () => Math.min(devicePixelRatio, small && W < 800 ? CAP[Q.level] * 1.25 : CAP[Q.level]);
  const size = () => { r.setPixelRatio(ratio()); r.setSize(W, H, false); post.size(Math.round(W * ratio()), Math.round(H * ratio())); };
  const judge = ms => { if (Q.lock || document.hidden || ms > 400 || ms < 3) return; (Q.a ||= []).push(ms); if (Q.a.length < 28) return; const a = Q.a.sort((x, y) => x - y)[14]; Q.a = []; if (Q.prev && a > Q.prev * .9) { Q.lock = true; Q.level--; size(); return; } if (a > 23 && Q.level < 3) { Q.prev = a; Q.level++; size(); } else Q.prev = 0; };
  let running = true, live = false; canvas.addEventListener('webglcontextlost', () => { running = false; }); setTimeout(() => keep('sevens-lost', null), 12000);
  const resize = () => { const b = $('.probe').getBoundingClientRect(); W = innerWidth; H = Math.max(innerHeight, Math.round(b.height)); const long = H > 2600; root.classList.toggle('long', long); if (long) { root.classList.remove('gl'); return; } if (!root.classList.contains('no-gl')) root.classList.add('gl'); canvas.style.height = H + 'px'; allLines(); door.card = $('.card').offsetTop / H; ui.foot = $('footer').getBoundingClientRect().top + scrollY; tall = W / H < 1; span = main.offsetHeight - innerHeight; size(); wake(); };
  addEventListener('resize', resize); addEventListener('scroll', () => wake(), { passive: true });
  // until the house is ready (the first visit can wait on the graphics driver) scrolling turns the pages of the same story in stills
  let page = $('.hero .still'); const early = () => { if (live || !root.classList.contains('gl')) return removeEventListener('scroll', early); const t = timeAt(scrollY); ui.frame(t, performance.now(), quiet, t < 28.4 ? 0 : clamp(Math.round((t - 28.4) / 3.9), 0, 6), layerNow(t), clockAt(t)); const p = [...document.querySelectorAll('.beat')].filter(b => parseFloat(b.dataset.at) <= t && b.querySelector('.still')).pop()?.querySelector('.still'); if (p && p !== page) { p.loading = 'eager'; const show = () => { if (live) return; page.classList.remove('cur'); p.classList.add('cur'); page = p; }; p.complete ? show() : p.addEventListener('load', show, { once: true }); } };
  addEventListener('scroll', early, { passive: true });
  const timeAt = y => clamp(y / span) * END;

  // pointer: a breath of parallax everywhere, free turning at the end
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, turn = { a: 0, vel: 0, drag: false }; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } }, { passive: true });
  const z = $('[data-turn]'); let lx = 0; z.addEventListener('pointerdown', e => { turn.drag = true; lx = e.clientX; z.setPointerCapture(e.pointerId); z.classList.add('held'); }); z.addEventListener('pointermove', e => { if (!turn.drag) return; const d = (e.clientX - lx) / innerWidth * 300; lx = e.clientX; turn.a += d; turn.vel = d * 60; }); const up = () => { turn.drag = false; z.classList.remove('held'); }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); turn.vel = k * 190; wake(); } });

  // --- where the pair is
  const P = [{}, {}], B = FALL[TOP].foot, A = 1 - B, SB = {}, EB = {}, SA = {}, EA = {}; footAt(TOP + 1, B, SB); footAt(LOW, B, EB); footAt(TOP + 1, A, SA); footAt(LOW, A, EA);
  const GROUP = [['last', 'lining', 'toe', 'upper', 'tongue', 'laces'], ['insole'], ['cork'], ['foam'], ['midsole'], ['seven1', 'seven2'], ['outsole']], PIV = [[0, -.02, 0], [0, -.095, 0], [0, -.10, 0], [0, -.112, 0], [0, -.13, 0], [-.27, -.163, 0], [0, -.205, 0]].map(p => new THREE.Vector3(...p));
  const xf = p => { const o = new THREE.Object3D(); place(o, p); return { q: o.quaternion.clone(), p: o.position.clone() }; }, FB = xf(SB), TB = xf(EB), m4 = new THREE.Matrix4(), one = new THREE.Vector3(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(); let split = false;
  const whole = s => { for (const n of PARTS) { const m = s.mesh[n]; m.matrixAutoUpdate = true; m.position.set(0, 0, 0); m.quaternion.identity(); m.visible = !INSIDE.has(n); s.u[n].uEx.value = 0; } };
  const stand = T => 27 + .36 * (T - .5), layerNow = T => T > 72.6 && T < STAIR.off ? clamp(Math.round((T - STAIR.from - .9) / STAIR.step), 0, 6) : -1;
  function onStair(T, now) { // one shoe hops down, the other comes apart ahead of it, a layer to a step, and is whole again at the bottom
    const a = pair[A], b = pair[B], j = clamp((T - STAIR.from - .2) / STAIR.step, 0, 6), i = Math.floor(j), f = sm(clamp((j - i - .42) / .5)), last = T > STAIR.off - .4, e = ramp(T, STAIR.off - .3, STAIR.off + 1.6), sx = n => n < .5 ? [SA.x, SA.y, SA.z] : [stand(n), -.15 * n, .02], n0 = sx(i), n1 = i < 6 ? sx(i + 1) : n0, h = Math.sin(Math.PI * f), pa = P[A]; Object.assign(pa, { x: mix(n0[0], n1[0], f), y: n0[1] + (n1[1] - n0[1]) * f * f, z: mix(n0[2], n1[2], f), yaw: mix(SA.yaw, .06, Math.min(1, j)), lift: .075 * h, rz: -.34 * Math.sin(Math.PI * Math.min(1, f * 1.4)) * h, rx: 0, bend: .3 * Math.sin(Math.PI * clamp(f * 2.2)) }); if (last) { pa.x = mix(pa.x, EA.x, e); pa.z = mix(pa.z, EA.z, e); pa.y = mix(pa.y, EA.y, e * e); pa.lift = .12 * Math.sin(Math.PI * e); pa.yaw = mix(pa.yaw, EA.yaw, e); }
    place(a.root, pa); a.shared.uBend.value = pa.bend; b.root.position.set(0, 0, 0); b.root.quaternion.identity(); b.root.scale.setScalar(1); b.shared.uBend.value = 0; split = true;
    GROUP.forEach((names, i) => { const t0 = STAIR.from + STAIR.step * i - .9, o = ramp(T, t0, t0 + 1.7), c = ramp(T, STAIR.off + (6 - i) * .2, STAIR.off + 1.3 + (6 - i) * .22), S = c > 0 ? TB : FB, k = c > 0 ? 1 - c : o, y0 = -.15 * (i + 1), wob = reduced ? 0 : Math.sin(now * .0009 + i * 1.7); qa.copy(S.q); eu.set(0, 0, (i === 5 ? .42 : -.95) + wob * .03); qb.setFromEuler(eu); eu.set(0, -Math.PI / 2 + (i === 5 ? .22 : .16) + wob * .05, 0); qb.multiply(new THREE.Quaternion().setFromEuler(eu)); qa.slerp(qb, k); v.copy(PIV[i]).multiplyScalar(SIZE).applyQuaternion(S.q).add(S.p); v2.set(stand(i + 1) + .02, y0 + .135 + wob * .004, tall ? 0 : -.17); v.lerp(v2, k); v.y += Math.sin(Math.PI * k) * (c > 0 ? .10 : .14); v.sub(v2.copy(PIV[i]).multiplyScalar(SIZE).applyQuaternion(qa)); m4.compose(v, qa, one.setScalar(SIZE)); for (const n of names) { const m = b.mesh[n]; m.matrixAutoUpdate = false; m.matrix.copy(m4); m.matrixWorldNeedsUpdate = true; m.visible = !INSIDE.has(n) || o > .01 && c < .99; b.u[n].uEx.value = k; } }); b.root.updateMatrixWorld(true); return i;
  }

  // --- frame
  const blackout = $('#gl'); void blackout; let warm = null, last = performance.now(), raf = 0, foot = -1, probeAt = new THREE.Vector3(99, 0, 0), probeT = 0, probeLamp = 0, froze = 0, idle = 0, skip = 0, mode = '', first = 0; const at = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  wake = () => { idle = 0; if (!raf && running && live) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const later = small ? [79, 106] : [79, 30, 106, 96, 90, 84], try_ = t => { warm = t; frame(performance.now()); warm = null; };
  function frame(now) {
    if (warm === null && later.length && idle > 1.4 && live && !jump && T < CUT) { const keepT = T, was = foot; try_(later.shift()); T = keepT; foot = was; probeT = 0; now = performance.now(); last = now - 16; idle = .9; }
    raf = 0; if (!running || root.classList.contains('long')) return; const ms = now - last, dt = Math.min(.1, ms / 1000); last = now; if (first > 90) judge(ms); first++; idle += dt; if (!document.hidden && warm === null) raf = requestAnimationFrame(frame); if (idle > 6 && !quiet.mic && (skip ^= 1)) { last = now - ms * 0; return; }
    // time
    TT = warm ?? timeAt(scrollY); if (warm !== null) T = warm; if (Math.abs(TT - T) > .01) idle = 0; const walking = T > 5.2 && T < 95 && !jump && warm === null, woke = !reduced && quiet.tick(now, dt, scrollY / innerHeight, walking); if (reduced) quiet.tick(now, dt, 0, null);
    if (woke) { house.lamp(); froze = now + 1250; } let fade = 0;
    if (jump) { quiet.hush = now + 900; if (!jump.done) { jump.k += dt / .16; if (jump.k >= 1) { jump.done = 1; jump.k = 1; scrollTo(0, top(jump.t)); T = TT = jump.t; foot = -1; probeT = 0; } } else jump.k -= dt / .2; fade = sm(clamp(jump.k)); if (jump.done && jump.k <= 0) jump = null; }
    else if (reduced) T = REST.find(x => TT < x[0])[1]; else { const gap = TT - T; if (Math.abs(gap) > 26) { goto(TT); } else if (now > froze) { const v = gap * (1 - Math.exp(-dt * 7.5)), lim = dt * 64; T += clamp(v, -lim, lim); if (Math.abs(TT - T) < .0004) T = TT; } }
    const inside = T < CUT, S = morning.at(T), u0 = steps.at(T)[0], ub = Math.floor(u0), u = T < 71 ? ub + mix(u0 - ub, sm(u0 - ub), .8) : u0, near = clamp(1 - Math.max(0, steps.at(T)[0] - 8) / 60); house.on && house.place(near); L.uTime.value = now / 1000;
    const fi = Math.floor(u); if (foot >= 0 && fi !== foot && inside && now > froze) house.step(quiet.db, u > TOP - 6); foot = fi;
    turn.a += turn.drag ? 0 : turn.vel * dt; turn.vel *= Math.exp(-dt * (turn.drag ? 12 : 3)); ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3.5)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3.5));
    if (sweep < 1) { sweep = Math.min(1, sweep + dt / 1.0); const s = mix(-.62, .95, sm(sweep)); pair.forEach(p => p.shared.uSweep.value = sweep < 1 ? s : 9); if (sweep === 1) { col = nextCol; tint('uTintA', col); tint('uTintB', col); } if (sweep > .5) markOf(nextCol); }
    const leap = !!jump || Math.abs(TT - T) > 7; if (leap !== ui.leap) { ui.leap = leap; root.classList.toggle('leap', leap); }
    if (warm === null) ui.verdict(quiet.peak, quiet.wakes), ui.frame(T, now, quiet, T < 28.4 ? 0 : clamp(Math.round((camera.wide.at(T)[0] - 9.9) / 2.4), 0, 6), layerNow(T), clockAt(T), reduced || T >= CUT || TT >= CUT ? T : leap && now > froze ? TT : now < froze ? T : T + clamp((TT - T) * .5, -2.2, 2.2)); r.info.reset();

    if (!inside) { if (mode !== 'door') { mode = 'door'; if (split) { whole(pair[B]); split = false; } door.enter(); } door.frame({ T, now, dt, W, H, tall, turn, ptr, fade, reduced, post }); return; }
    if (mode !== 'house') { mode = 'house'; door.leave(scene); probeT = 0; turn.a = 0; }
    // light
    const [s0, s1, s2, moon, sunI, bounce, pic, exp, dust, el, az, dom, dr, ap] = S; L.uSky.value.set(s0, s1, s2); L.uMoonCol.value.set(.80, .92, 1.12).multiplyScalar(moon); L.uSunCol.value.set(1, .68 + .012 * el, .40 + .022 * el).multiplyScalar(sunI); L.uBounce.value.set(bounce, bounce * (T > 66 ? 1.12 : 1), bounce * (T > 66 ? 1.35 : 1)); L.uPic.value.setScalar(pic); L.uLamp.value.setScalar(quiet.lamp * 1.25); L.uDoor.value = dr;
    const e = el * Math.PI / 180, z = az * Math.PI / 180; L.uSunDir.value.set(Math.cos(e) * Math.cos(z), Math.sin(e), -Math.cos(e) * Math.sin(z)); dome.material.uniforms.uDome.value.set(mix(.85, 1, clamp(sunI / 2)) * dom, dom, mix(1.35, 1, clamp(sunI / 2)) * dom); dome.material.uniforms.uGlow.value = clamp(sunI / 2);
    villa.doors[0].rotation.y = dr * 1.75; villa.doors[1].rotation.y = -dr * 1.75;
    if (T > 60 && !door.warm) { door.warm = true; door.bring('dusk').then(() => door.bring('night')); }
    // the pair
    if (T > STAIR.on && T < STAIR.to) { const i = onStair(T, now); void i; at.set(stand(clamp((T - STAIR.from) / STAIR.step, 0, 7)) + .2, 0, 0); at.y = -.15 * clamp((T - STAIR.from) / STAIR.step, 0, 7); if (T > STAIR.off) at.copy(TB.p); }
    else { if (split) { whole(pair[B]); split = false; } const idleTip = reduced ? 0 : ramp(4 - T, 0, 4) * Math.sin(now * .0021); for (const i of [0, 1]) { footAt(u, i, P[i]); if (P[i].fly > .1) { P[i].rz += idleTip * .035; P[i].lift += idleTip * .004; } place(pair[i].root, P[i]); pair[i].shared.uBend.value = P[i].bend; } at.copy(pair[0].root.position).add(pair[1].root.position).multiplyScalar(.5); if (T > 55 && T < 66) at.lerp(pair[1].root.position, 1 - ramp(T, 64.4, 66.4)); }
    const inSalon = at.x < 8.3, bd = inSalon ? L.uMoonDir.value : L.uSunDir.value; beam.position.copy(bd).multiplyScalar(5); beam.color.setRGB(...(inSalon ? L.uMoonCol : L.uSunCol).value.toArray());
    pair.forEach((s, i) => { const hidden = split && i === B; [-.3, 0, .3].forEach((x, k) => { v.set(x, GROUND + .17, 0).applyMatrix4(s.root.matrixWorld); const c = L.uFeet.value[i * 3 + k]; if (hidden) { const l = clamp(Math.round((T - STAIR.from - .9) / STAIR.step), 0, 6) + k - 1; c.set(stand(l + 1), -.15 * (l + 1) + .10, tall ? 0 : -.17, T < STAIR.off + 1 && l >= 0 && l < 7 ? .065 * ramp(T, STAIR.from + STAIR.step * l - .6, STAIR.from + STAIR.step * l + .8) : .0001); } else c.set(v.x, v.y, v.z, .055); }); });
    // camera
    const C = (tall ? camera.tall : camera.wide).at(T), px = reduced ? 0 : ptr.sx, py = reduced ? 0 : ptr.sy; look.set(C[3], C[4], C[5]); const fw = Math.max(ramp(T, 6, 9) * (1 - ramp(T, 15.5, 20)), ramp(T, 64.1, 65.6) * (1 - ramp(T, 69.5, 72.6)), ramp(T, 86.8, 89) * (1 - ramp(T, 93, 96.5))) * .9; if (fw > 0) look.lerp(v2.set(at.x - (tall ? 0 : T < 20 ? .16 : T > 60 && T < 74 ? .22 : 0), at.y + (tall ? .16 : .12), at.z), fw); cam.position.set(C[0], C[1], C[2]); fwd.subVectors(look, cam.position).normalize(); const near1 = Math.min(1, C[8] / 1.6); cam.position.x += -fwd.z * px * .10 * near1; cam.position.z += fwd.x * px * .10 * near1; cam.position.y = Math.max(cam.position.y - py * .05 * near1, (T < 71 ? .045 : cam.position.x > 29.6 ? -1.15 : -9)); cam.lookAt(look); const asp = W / H; cam.aspect = asp; cam.fov = clamp(C[6] * (tall ? Math.pow(clamp(.462 / asp, .55, 1.12), .8) : Math.pow(clamp(1.78 / asp, .8, 1.5), .55)), 12, 74); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] += C[7]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    const vis = [T < 27 || T > 70.6 && T < 91, T > 7.5 && T < 92, T > 12 && T < 97, T > 88.6]; villa.zones.forEach((zs, i) => zs.forEach(m => m.visible = vis[i])); villa.doors.forEach(d => d.visible = vis[2]); sleeper.visible = vis[0]; dome.visible = true;
    const hall = cam.position.x > 26.9 && T > 69, ry = hall ? -1.2 : 0;
    shadow.render(r, at, meshes, true, bd);
    if (now - probeT > (small ? 900 : 170) && (probeAt.distanceTo(at) > (small ? .5 : .22) || Math.abs(quiet.lamp - probeLamp) > .12 || !env || now - probeT > (small ? 4000 : 1600))) { probeT = now; probeAt.copy(at); probeLamp = quiet.lamp; pair.forEach(s => s.root.visible = false); villa.U.tEnv.value = null; villa.U.uEnvK.value = 0; const rk = villa.U.uReflK.value; villa.U.uReflK.value = 0; probe.position.set(at.x, at.y + .22, at.z); probe.update(r, scene); villa.U.uReflK.value = rk; villa.U.tEnv.value = cube.texture; villa.U.uEnvK.value = 1; env = pm.fromCubemap(cube.texture, env); scene.environment = env.texture; pair.forEach(s => s.root.visible = true); }
    post.mirror(scene, cam, ry, villa.U, []);
    Object.assign(post.u.uFocus, { value: C[8] }); post.u.uAp.value = ap * (H > W ? 1.1 : 1); post.endU.uExp.value = exp; post.airU.uDust.value = dust; post.endU.uFade.value = fade; post.endU.uFadeC.value.set(.012, .013, .016); post.endU.uPhoto.value = 0; post.endU.uT.value = (now % 977) / 977; post.endU.uVig.value = .34; post.endU.uGlow.value = .055;
    post.draw(scene, cam, { dof: Q.level < 3, air: Q.level < 2 || !small && Q.level < 3 && dust > .3 });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { quiet.last = null; wake(); } });
  resize(); T = TT = timeAt(scrollY); if (location.hash === '#choose') { scrollTo(0, top(107)); T = TT = 107; }
  // programs are built and textures sent before the picture is shown, so the first step never stumbles
  const all = [...Object.values(tex).flat(), ...Object.values(stex), sleepU.t.value]; await Promise.all(all.filter(x => x.image === undefined || x.image === null || !x.image.width).map(x => new Promise(f => { let n = 0; const q = setInterval(() => { if (x.image?.width || ++n > 400) { clearInterval(q); f(); } }, 25); })));
  performance.mark('files'); if (!small) document.querySelectorAll('.still').forEach(i => { i.loading = 'eager'; }); document.fonts.ready.then(allLines); const beamOn = scene.environment; void beamOn; for (const x of all) { if (x.image?.decode) await x.image.decode().catch(() => {}); r.initTexture(x); await new Promise(f => setTimeout(f)); } pm.compileCubemapShader(); for (let i = 0; i < 300 && !r.info.programs.every(p => p.isReady()); i++) await new Promise(f => setTimeout(f, 16)); env = pm.fromCubemap(cube.texture); scene.environment = env.texture; door.env('day'); performance.mark('env'); r.setRenderTarget(post.main); const depth = new THREE.Scene(); pair.forEach(s => depth.add(new THREE.Mesh(s.meshes[0].geometry, s.depth)));
  const jobs = [r.compileAsync(scene, cam)]; r.setRenderTarget(shadow.rt); jobs.push(r.compileAsync(depth, shadow.cam)); jobs.push(post.prepare()); jobs.push(door.ready(post)); await Promise.all(jobs); r.setRenderTarget(null); performance.mark('house'); performance.mark('door'); r.setRenderTarget(null);
  window.__sevens = { get T() { return T; }, y: t => top(t), quiet, Q, info: r.info, bench: n => { const g = r.getContext(), p = new Uint8Array(4), a = performance.now(); for (let i = 0; i < n; i++) { frame(performance.now()); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); } return (performance.now() - a) / n; } };
  // every material is drawn once behind the poster, so nothing is built in the middle of a step; a slow driver finishes the far rooms later, while the visitor rests
  const w0 = performance.now(); try_(0); while (later.length && performance.now() - w0 < 900) { try_(later.shift()); await new Promise(f => setTimeout(f)); } T = TT = timeAt(scrollY); first = 0; foot = -1; probeT = 0; performance.mark('warm');
  live = true; wake(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); const gl = r.getContext(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); await new Promise(f => { let n = 0; const q = setInterval(() => { const st = gl.isContextLost() ? null : gl.getSyncParameter(fence, gl.SYNC_STATUS); if (st === null || st === gl.SIGNALED || ++n > 120) { clearInterval(q); f(); } }, 16); }); root.classList.add('ready');
}
