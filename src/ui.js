// Sevens — everything that is not 3D: words, the baby monitor, colour and size, the bag with its box.
// Behaviour of five components comes from 21st.dev (all MIT), rewritten without React:
//   Vertical Cut Reveal, Letter 3D Swap, 3D CSS Box — Daniel Petho, https://21st.dev/@danielpetho (danielpetho/fancy)
//   Sliding Number, Progressive Blur — ibelick, https://21st.dev/@ibelick (ibelick/motion-primitives)
export const PRICE = 177;
export const COLORS = {
  chalk: { name: 'Chalk', when: 'For leaving at 7:17 am', shot: 'day', mark: '#101011', ink: '#0b0b0c', sw: '#eceae6', parts: { upper: ['#f4f1eb', .55], tongue: ['#f4f1eb', .55], toe: ['#e2d9cb', .5], laces: ['#f8f6f1', .6], lining: ['#bd8f60', .35], last: '#cdb28c', insole: '#857060', cork: '#b08052', foam: '#dccfb4', midsole: '#f1eee8', seven1: '#c4a065', seven2: '#c4a065', outsole: '#2b2725' } },
  soot: { name: 'Soot', when: 'For coming home at 3:17 am', shot: 'night', mark: '#e4e3e0', ink: '#e9e8e5', sw: '#1d1d1f', parts: { upper: ['#2a2a2d', .8], tongue: ['#2a2a2d', .8], toe: ['#38383b', .7], laces: ['#1f1f21', .8], lining: ['#a8764a', .4], last: '#8a6a48', insole: '#857060', cork: '#b08052', foam: '#4a4a4d', midsole: '#2c2c2f', seven1: '#c4a065', seven2: '#c4a065', outsole: '#19191b' } },
  cherry: { name: 'Cherry', when: 'For going out at 7:17 pm', shot: 'dusk', mark: '#f0e2dd', ink: '#f0e2dd', sw: '#6d1220', parts: { upper: ['#5e0d1b', .8], tongue: ['#5e0d1b', .8], toe: ['#701827', .7], laces: ['#520b17', .8], lining: ['#dcc3a2', .4], last: '#c2a27c', insole: '#8d7663', cork: '#b08052', foam: '#8a2a38', midsole: '#64101e', seven1: '#c4a065', seven2: '#c4a065', outsole: '#2a070d' } }
};
export const state = { color: 'chalk', size: 42, bag: [] };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const foot = s => (s / 1.5 - 1.5).toFixed(1);

// Vertical Cut Reveal: words rise out of a cut line
function cut(el, text = el.textContent) {
  el.textContent = ''; const sr = Object.assign(document.createElement('span'), { className: 'sr', textContent: text }); el.append(sr);
  const box = document.createElement('span'); box.ariaHidden = 'true';
  text.trim().split(/[ \n]+/).forEach((w, i, a) => { const o = document.createElement('span'); o.className = 'w'; const n = document.createElement('span'); n.textContent = w; n.style.setProperty('--i', i); o.append(n); box.append(o, i < a.length - 1 ? ' ' : ''); }); el.append(box); lines(el);
}
// a headline rises line by line: every word of a line moves together
const lines = el => { let y = null, k = -1; el.querySelectorAll('.w').forEach(w => { if (y === null || Math.abs(w.offsetTop - y) > 4) { y = w.offsetTop; k++; } w.firstChild.style.setProperty('--i', k); }); };
export const allLines = () => document.querySelectorAll('.cut,[data-cut]').forEach(lines);
// Letter 3D Swap: each letter is a box with two faces
function swap(el) {
  const t = el.textContent; el.textContent = ''; el.append(Object.assign(document.createElement('span'), { className: 'sr', textContent: t }));
  const b = document.createElement('span'); b.className = 'l3'; b.ariaHidden = 'true';
  [...t].forEach((c, i) => { const s = document.createElement('span'); s.style.setProperty('--i', i); const f = document.createElement('i'), g = document.createElement('i'); f.textContent = g.textContent = c === ' ' ? '\u00a0' : c; s.append(f, g); b.append(s); }); el.append(b);
}
// Sliding Number: a column of digits per place
export function slide(el, str) {
  str = String(str); if (el.dataset.v === str && el.dataset.w) return; el.dataset.v = str; el.dataset.w = el.offsetWidth ? 1 : ''; let sr = $('.sr', el), n = $('.sn', el);
  if (!n) { el.textContent = ''; sr = Object.assign(document.createElement('span'), { className: 'sr' }); n = document.createElement('span'); n.className = 'sn'; n.ariaHidden = 'true'; el.append(sr, n); }
  sr.textContent = str; const shape = str.replace(/\d/g, '0');
  if (n.dataset.s !== shape) { n.dataset.s = shape; n.replaceChildren(...[...str].map(c => { const s = document.createElement('span'); if (/\d/.test(c)) { s.className = 'd'; const k = document.createElement('span'); k.append(...Array.from({ length: 10 }, (_, i) => Object.assign(document.createElement('b'), { textContent: i }))); s.append(k); } else s.textContent = c; return s; })); n.offsetWidth; }
  const st = getComputedStyle(n), fs = parseFloat(st.fontSize) || 16, ls = Math.max(0, -parseFloat(st.letterSpacing) || 0) / fs; // each column is as wide as the digit it shows
  [...str].forEach((c, i) => { if (!/\d/.test(c)) return; const d = n.children[i], w = d.firstChild.children[+c].offsetWidth; d.style.setProperty('--n', c); d.style.setProperty('--w', w ? (w / fs + .004 + ls).toFixed(3) + 'em' : 'auto'); d.style.marginRight = -ls.toFixed(3) + 'em'; /* tight tracking must not cut the digit */ });
}

const KIN = [[1477, 'Slept through a siege'], [1577, 'Slept through his own wedding'], [1677, 'Slept through this portrait'], [1777, 'Slept through a revolution'], [1877, 'Slept through the first telephones'], [1977, 'Slept through disco'], [2026, 'Asleep in the next room']];
export function initUI({ reduced, goto }) {
  const root = document.documentElement, ui = { onColor() {} };
  $$('[data-cut]').forEach(e => cut(e)); $$('[data-swap]').forEach(e => swap(e));
  const beats = $$('[data-at]').map(e => { const [a, b] = e.dataset.at.split(' ').map(Number); return { e, a, b, on: e.classList.contains('on'), kids: $$('.cut, .fade, .pblur', e) }; }); ui.beats = beats;
  const nameEl = $('#cname'), yearEl = $('#year'), deed = $('#deed'), parts = $$('#parts li'), dbEl = $('#db'), clockEl = $('#clock'), cam = $('.cam'), status = $('#status'), bar = $('#bar'), mon = $('#monitor'); slide(yearEl, 1477); slide(dbEl, 7); slide(clockEl, '6:53');
  document.addEventListener('focusin', e => { const x = beats.find(b => b.e === e.target.closest('[data-at]')); if (x && !x.on && root.classList.contains('gl')) goto(Math.min(x.b, 109) * .5 + x.a * .5); }); // keyboard: a focused control brings its scene
  let kin = -1, layer = -2, dbT = 0, st = '', ck = ''; const ftr = $('footer');
  const say = (state, text) => { if (st === state + text) return; st = state + text; cam.dataset.state = state; status.textContent = text; mon.dataset.state = state; };
  const shop = $('#choose'); ui.verdict = (peak, wakes) => { const t = wakes > 2 ? 'The whole lake heard\u00a0you' : wakes ? 'You made it, sort\u00a0of' : 'You made\u00a0it', n = Math.round(peak); if ($('#verdict').dataset.t !== t) { $('#verdict').dataset.t = t; cut($('#verdict'), t); } $('#score').textContent = wakes ? `Your loudest step was ${n} dB. He sat up ${wakes === 1 ? 'once' : wakes === 2 ? 'twice' : wakes + ' times'} and blamed the\u00a0wind.` : `Your loudest step was ${n} dB. He never heard a\u00a0thing.`; };
  ui.frame = (T, now, q, k, l, clock, Tx = T) => {
    for (const x of beats) { const on = Tx >= x.a && Tx < x.b; if (x.on !== on) { x.on = on; x.e.classList.toggle('on', on); } }
    if (k !== kin && k >= 0) { kin = k; slide(yearEl, KIN[k][0]); deed.classList.remove('in'); setTimeout(() => { deed.textContent = KIN[k][1]; deed.classList.add('in'); }, kin < 0 ? 0 : 130); }
    if (l !== layer) { layer = l; parts.forEach((p, i) => p.classList.toggle('on', i === l)); }
    if (now - dbT > 110) { dbT = now; slide(dbEl, Math.round(q.db)); } bar.style.transform = `scaleX(${Math.min(1, q.db / 77).toFixed(3)})`; mon.classList.toggle('loud', q.db > 42); if (clock !== ck) { ck = clock; slide(clockEl, clock); }
    if (T > 97.4) say('empty', 'Where is he?'); else if (q.awake) say('awake', 'Heard that'); else if (q.db > 40 && T < 95) say('sleep', 'Shh'); else say('sleep', q.wakes ? 'Asleep again' : 'Asleep');
    const s = T < 100 ? 0 : 5; if (root.dataset.scene !== String(s)) root.dataset.scene = s; const edge = (ui.foot ?? 1e9) - scrollY, away = edge < innerHeight * .8; if (away !== ui.away) { ui.away = away; root.classList.toggle('away', away); } const o = Math.min(1, Math.max(0, (edge / innerHeight - 1.02) / .12)).toFixed(2); if (o !== ui.o) { ui.o = o; shop.style.opacity = o === '1.00' ? '' : o; } // the shop fades before the footer reaches it
  };
  $('#again').addEventListener('click', () => ui.again?.());

  // colour, size
  const setName = c => { nameEl.classList.remove('on'); const go = () => { cut(nameEl, COLORS[c].name); $('#ctime').textContent = COLORS[c].when; nameEl.offsetWidth; nameEl.classList.add('on'); }; reduced ? go() : setTimeout(go, 260); };
  $$('input[name=color]').forEach(r => r.addEventListener('change', () => { state.color = r.value; ui.onColor(r.value); setName(r.value); }));
  const footEl = $('#foot'); slide(footEl, foot(42));
  $$('input[name=size]').forEach(r => r.addEventListener('change', () => { state.size = +r.value; slide(footEl, foot(state.size)); }));

  // bag
  const dlg = $('#bag'), list = $('#items'), KEY = 'sevens-bag';
  try { state.bag = (JSON.parse(localStorage.getItem(KEY)) || []).filter(x => COLORS[x.c] && x.s >= 36 && x.s <= 46 && x.q > 0); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state.bag)); } catch {} };
  const box = $('#box'); const paintBox = c => { box.style.setProperty('--b', COLORS[c].sw); box.style.setProperty('--bi', c === 'chalk' ? '#0b0b0c' : '#f2efec'); $('#boxc').textContent = COLORS[c].name; $('#boxs').textContent = state.bag.at(-1)?.s ?? state.size; };
  const draw = () => {
    const n = state.bag.reduce((a, x) => a + x.q, 0); $$('[data-count]').forEach(e => { e.textContent = n; e.hidden = !n; }); $('#openbag').setAttribute('aria-label', n ? `Bag, ${n} ${n > 1 ? 'pairs' : 'pair'}` : 'Bag, empty');
    dlg.classList.toggle('empty', !n); slide($('#total'), money(n * PRICE)); paintBox(state.bag.at(-1)?.c ?? state.color);
    list.replaceChildren(...state.bag.map((x, i) => { const li = document.createElement('li'); li.innerHTML = `<span class="sw" style="--c:${COLORS[x.c].sw}"></span><span class="t">${COLORS[x.c].name}, ${x.s}</span><span class="q"><button type="button" aria-label="One fewer">−</button><output>${x.q}</output><button type="button" aria-label="One more">+</button></span>`; const [m, p] = li.querySelectorAll('button'); m.onclick = () => { if (--x.q < 1) state.bag.splice(i, 1); save(); draw(); }; p.onclick = () => { x.q = Math.min(9, x.q + 1); save(); draw(); }; return li; }));
  };
  const open = () => { if (!dlg.open) dlg.showModal(); draw(); spin(); };
  $('#openbag').addEventListener('click', open); $('#closebag').addEventListener('click', () => dlg.close()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#tochoose').addEventListener('click', () => dlg.close()); ui.bag = open;
  $('#add').addEventListener('click', () => { const f = state.bag.find(x => x.c === state.color && x.s === state.size); f ? f.q = Math.min(9, f.q + 1) : state.bag.push({ c: state.color, s: state.size, q: 1 }); save(); rot.y = -200; rot.vy = reduced ? 0 : 420; open(); });

  // 3D CSS Box: spring rotation, drag to turn
  const rot = { x: -24, y: -32, vy: 0, drag: 0 }; const cube = $('.cube', box); let raf = 0, lt = 0, p0;
  function spin() { cancelAnimationFrame(raf); lt = performance.now(); const f = n => { const dt = Math.min(.05, (n - lt) / 1000); lt = n; if (!rot.drag) { const goal = -32; rot.vy += (-(rot.y - goal) * 26 - rot.vy * 7) * dt; rot.y += rot.vy * dt; rot.x += (-24 - rot.x) * Math.min(1, dt * 5); } cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`; if (dlg.open && (rot.drag || Math.abs(rot.vy) > .3 || Math.abs(rot.y + 32) > .2)) raf = requestAnimationFrame(f); else raf = 0; }; if (reduced) { rot.y = -32; cube.style.transform = `rotateX(-24deg) rotateY(-32deg)`; } else raf = requestAnimationFrame(f); }
  box.addEventListener('pointerdown', e => { rot.drag = 1; p0 = [e.clientX, e.clientY, rot.x, rot.y]; box.setPointerCapture(e.pointerId); if (!raf) spin(); });
  box.addEventListener('pointermove', e => { if (!rot.drag) return; rot.vy = (e.movementX || 0) * 30; rot.y = p0[3] + (e.clientX - p0[0]) * .6; rot.x = Math.max(-70, Math.min(30, p0[2] - (e.clientY - p0[1]) * .5)); if (reduced) cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`; });
  ['pointerup', 'pointercancel'].forEach(k => box.addEventListener(k, () => { rot.drag = 0; if (!raf) spin(); }));

  draw(); cut(nameEl, COLORS.chalk.name); nameEl.classList.add('on'); root.classList.add('ui');
  return ui;
}
