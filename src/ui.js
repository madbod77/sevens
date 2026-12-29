// Sevens — everything that is not 3D: reveals, nav, colour and size, the bag with its box.
// Behaviour of five components comes from 21st.dev (all MIT), rewritten without React:
//   Vertical Cut Reveal, Letter 3D Swap, 3D CSS Box — Daniel Petho, https://21st.dev/@danielpetho (danielpetho/fancy)
//   Sliding Number, Progressive Blur — ibelick, https://21st.dev/@ibelick (ibelick/motion-primitives)
export const PRICE = 177;
export const COLORS = {
  chalk: { name: 'Chalk', tone: 'light', world: ['#d3d5d7', '#a2a5a9'], mark: '#101011', ink: '#0b0b0c', sw: '#eceae6', parts: { upper: ['#f4f1eb', .55], tongue: ['#f4f1eb', .55], toe: ['#e2d9cb', .5], laces: ['#f8f6f1', .6], lining: ['#bd8f60', .35], last: '#cdb28c', insole: '#945a2c', cork: '#b08052', foam: '#dccfb4', midsole: '#f1eee8', seven1: '#f1eee8', seven2: '#f1eee8', outsole: '#4b4a49' } },
  soot: { name: 'Soot', tone: 'dark', world: ['#47494d', '#16171a'], mark: '#e4e3e0', ink: '#e9e8e5', sw: '#1d1d1f', parts: { upper: ['#2a2a2d', .8], tongue: ['#2a2a2d', .8], toe: ['#38383b', .7], laces: ['#1f1f21', .8], lining: ['#a8764a', .4], last: '#8a6a48', insole: '#945a2c', cork: '#b08052', foam: '#4a4a4d', midsole: '#2c2c2f', seven1: '#ece9e3', seven2: '#ece9e3', outsole: '#19191b' } },
  cherry: { name: 'Cherry', tone: 'dark', world: ['#7d1526', '#2f050c'], mark: '#f0e2dd', ink: '#f0e2dd', sw: '#6d1220', parts: { upper: ['#5e0d1b', .8], tongue: ['#5e0d1b', .8], toe: ['#701827', .7], laces: ['#520b17', .8], lining: ['#dcc3a2', .4], last: '#c2a27c', insole: '#a87443', cork: '#b08052', foam: '#8a2a38', midsole: '#64101e', seven1: '#efe3d6', seven2: '#efe3d6', outsole: '#2a070d' } }
};
export const state = { color: 'chalk', size: 42, bag: [] };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const foot = s => (s / 1.5 - 1.5).toFixed(1);

// Vertical Cut Reveal: words rise out of a cut line
function cut(el, text = el.textContent) {
  el.textContent = ''; const sr = Object.assign(document.createElement('span'), { className: 'sr', textContent: text }); el.append(sr);
  const box = document.createElement('span'); box.ariaHidden = 'true';
  text.trim().split(/[ \n]+/).forEach((w, i, a) => { const o = document.createElement('span'); o.className = 'w'; const n = document.createElement('span'); n.textContent = w; n.style.setProperty('--i', i); o.append(n); box.append(o, i < a.length - 1 ? ' ' : ''); }); el.append(box);
}
// Letter 3D Swap: each letter is a box with two faces
function swap(el) {
  const t = el.textContent; el.textContent = ''; el.append(Object.assign(document.createElement('span'), { className: 'sr', textContent: t }));
  const b = document.createElement('span'); b.className = 'l3'; b.ariaHidden = 'true';
  [...t].forEach((c, i) => { const s = document.createElement('span'); s.style.setProperty('--i', i); const f = document.createElement('i'), g = document.createElement('i'); f.textContent = g.textContent = c; s.append(f, g); b.append(s); }); el.append(b);
}
// Sliding Number: a column of digits per place
function slide(el, str) {
  str = String(str); if (el.dataset.v === str && el.dataset.w) return; el.dataset.v = str; el.dataset.w = el.offsetWidth ? 1 : ''; let sr = $('.sr', el), n = $('.sn', el);
  if (!n) { el.textContent = ''; sr = Object.assign(document.createElement('span'), { className: 'sr' }); n = document.createElement('span'); n.className = 'sn'; n.ariaHidden = 'true'; el.append(sr, n); }
  sr.textContent = str; const shape = str.replace(/\d/g, '0');
  if (n.dataset.s !== shape) { n.dataset.s = shape; n.replaceChildren(...[...str].map(c => { const s = document.createElement('span'); if (/\d/.test(c)) { s.className = 'd'; const k = document.createElement('span'); k.append(...Array.from({ length: 10 }, (_, i) => Object.assign(document.createElement('b'), { textContent: i }))); s.append(k); } else s.textContent = c; return s; })); n.offsetWidth; }
  const st = getComputedStyle(n), fs = parseFloat(st.fontSize) || 16, ls = Math.max(0, -parseFloat(st.letterSpacing) || 0) / fs; // each column is as wide as the digit it shows
  [...str].forEach((c, i) => { if (!/\d/.test(c)) return; const d = n.children[i], w = d.firstChild.children[+c].offsetWidth; d.style.setProperty('--n', c); d.style.setProperty('--w', w ? (w / fs + .004 + ls).toFixed(3) + 'em' : 'auto'); d.style.marginRight = -ls.toFixed(3) + 'em'; /* tight tracking must not cut the digit */ });
}

export function initUI({ reduced }) {
  const root = document.documentElement, ui = { part: null, onColor() {} };
  $$('[data-cut]').forEach(e => cut(e)); $$('[data-swap]').forEach(e => swap(e));
  const timed = $$('[data-at]').map(e => { const [a, b] = e.dataset.at.split(' ').map(Number); return { e, a, b }; });
  const links = $$('.nav a[data-go]'), marks = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };

  const nameEl = $('#cname');
  // the step, counted
  const caps = ['Foot still in the air', 'Heel touches the stone', 'Sole rolls flat', 'Full weight on two slants', 'Heel lifts off', 'Toe bends', 'Airborne again'];
  const cap = $('#cap'), capN = $('#capn'); let capI = -1; slide(capN, 1);
  // parts
  const partB = $$('#parts button'); let manual = 0;
  const pick = (p, m) => { if (m) manual = performance.now(); ui.part = p; partB.forEach(b => b.setAttribute('aria-pressed', b.dataset.part === p)); };
  partB.forEach(b => { b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pick(b.dataset.part, 1)); b.addEventListener('focus', () => pick(b.dataset.part, 1)); b.addEventListener('click', () => pick(b.dataset.part, 1)); });
  $('#parts').addEventListener('pointerleave', () => { manual = 0; });

  let tone = '', act = -1, now = -1; const acts = $$('[data-act]');
  // keyboard: focusing something in a scene that is not on screen brings that scene
  document.addEventListener('focusin', e => { const i = acts.indexOf(e.target.closest('[data-act]')); if (i < 0 || (i === now && !ui.away) || !root.classList.contains('gl')) return; const r = acts[i].getBoundingClientRect(); scrollTo(0, r.top + scrollY + r.height * [0, .5, .5, .4, .45, .02][i]); });
  const ftr = $('footer');
  ui.frame = (TT, T) => {
    for (const x of timed) { const on = TT >= x.a && TT < x.b; if (x.on !== on) { x.on = on; x.e.classList.toggle('on', on); if (x.e === nameEl) nameEl.dataset.seen = on ? 1 : ''; } }
    const t = T < 4.06 ? 'light' : T < 4.83 ? 'dark' : COLORS[state.color].tone; if (t !== tone) root.dataset.tone = tone = t;
    const a = T < .9 ? 0 : Math.min(5, Math.floor(T + (T > 4.5 ? .17 : .08))); if (a !== act) { act = a; links.forEach(l => l.toggleAttribute('aria-current', +l.dataset.go === a)); root.dataset.scene = a; }
    const w = Math.min(5, Math.floor(T)); if (w !== now) { now = w; acts.forEach((e, i) => e.classList.toggle('now', i === w)); }
    const away = T > 5 && ftr.getBoundingClientRect().top < innerHeight * .86; if (away !== ui.away) { ui.away = away; root.classList.toggle('away', away); }
    const u = Math.max(0, Math.min(6, (T - 1.0) / .7 * 6)), i = Math.floor(u + .25); if (i !== capI) { capI = i; slide(capN, i + 1); cap.textContent = caps[i]; }
    if (T > 3.05 && T < 3.8) { if (performance.now() - manual > 2600 || !manual) { const k = Math.floor((T - 3.25) / .45 * 7); pick(k >= 0 && k < 7 ? partB[k].dataset.part : null); } } else if (ui.part) pick(null);
  };

  // colour, size
  const setName = c => { nameEl.classList.remove('on'); const go = () => { cut(nameEl, COLORS[c].name); nameEl.offsetWidth; if (nameEl.dataset.seen || reduced || root.classList.contains('no-gl')) nameEl.classList.add('on'); }; reduced ? go() : setTimeout(go, 260); };
  $$('input[name=color]').forEach(r => r.addEventListener('change', () => { state.color = r.value; ui.onColor(r.value); setName(r.value); setTimeout(() => { tone = ''; if (!root.classList.contains('no-gl')) root.dataset.tone = COLORS[r.value].tone; }, reduced ? 0 : 480); }));
  const footEl = $('#foot'); slide(footEl, foot(42));
  $$('input[name=size]').forEach(r => r.addEventListener('change', () => { state.size = +r.value; slide(footEl, foot(state.size)); }));

  // bag
  const dlg = $('#bag'), list = $('#items'), KEY = 'sevens-bag';
  try { state.bag = (JSON.parse(localStorage.getItem(KEY)) || []).filter(x => COLORS[x.c] && x.s >= 36 && x.s <= 46 && x.q > 0); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state.bag)); } catch {} };
  const box = $('#box'); const paintBox = c => { box.style.setProperty('--b', COLORS[c].sw); box.style.setProperty('--bi', COLORS[c].tone === 'light' ? '#0b0b0c' : '#f2efec'); $('#boxc').textContent = COLORS[c].name; $('#boxs').textContent = state.bag.at(-1)?.s ?? state.size; };
  const draw = () => {
    const n = state.bag.reduce((a, x) => a + x.q, 0); $$('[data-count]').forEach(e => { e.textContent = n; e.hidden = !n; }); $('#openbag').setAttribute('aria-label', n ? `Bag, ${n} ${n > 1 ? 'pairs' : 'pair'}` : 'Bag, empty');
    dlg.classList.toggle('empty', !n); slide($('#total'), money(n * PRICE)); paintBox(state.bag.at(-1)?.c ?? state.color);
    list.replaceChildren(...state.bag.map((x, i) => { const li = document.createElement('li'); li.innerHTML = `<span class="sw" style="--c:${COLORS[x.c].sw}"></span><span class="t">${COLORS[x.c].name}, ${x.s}</span><span class="q"><button type="button" aria-label="One fewer">−</button><output>${x.q}</output><button type="button" aria-label="One more">+</button></span>`; const [m, p] = li.querySelectorAll('button'); m.onclick = () => { if (--x.q < 1) state.bag.splice(i, 1); save(); draw(); }; p.onclick = () => { x.q = Math.min(9, x.q + 1); save(); draw(); }; return li; }));
  };
  const open = () => { if (!dlg.open) dlg.showModal(); draw(); spin(); };
  $('#openbag').addEventListener('click', open); $('#closebag').addEventListener('click', () => dlg.close()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#tochoose').addEventListener('click', () => dlg.close());
  $('#add').addEventListener('click', () => { const f = state.bag.find(x => x.c === state.color && x.s === state.size); f ? f.q = Math.min(9, f.q + 1) : state.bag.push({ c: state.color, s: state.size, q: 1 }); save(); rot.y = -200; rot.vy = reduced ? 0 : 420; open(); });

  // 3D CSS Box: spring rotation, drag to turn
  const rot = { x: -24, y: -32, vy: 0, drag: 0 }; const cube = $('.cube', box); let raf = 0, lt = 0, p0;
  function spin() { cancelAnimationFrame(raf); lt = performance.now(); const f = n => { const dt = Math.min(.05, (n - lt) / 1000); lt = n; if (!rot.drag) { const goal = -32; rot.vy += (-(rot.y - goal) * 26 - rot.vy * 7) * dt; rot.y += rot.vy * dt; rot.x += (-24 - rot.x) * Math.min(1, dt * 5); } cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`; if (dlg.open && (rot.drag || Math.abs(rot.vy) > .3 || Math.abs(rot.y + 32) > .2)) raf = requestAnimationFrame(f); else raf = 0; }; if (reduced) { rot.y = -32; cube.style.transform = `rotateX(-24deg) rotateY(-32deg)`; } else raf = requestAnimationFrame(f); }
  box.addEventListener('pointerdown', e => { rot.drag = 1; p0 = [e.clientX, e.clientY, rot.x, rot.y]; box.setPointerCapture(e.pointerId); if (!raf) spin(); });
  box.addEventListener('pointermove', e => { if (!rot.drag) return; rot.vy = (e.movementX || 0) * 30; rot.y = p0[3] + (e.clientX - p0[0]) * .6; rot.x = Math.max(-70, Math.min(30, p0[2] - (e.clientY - p0[1]) * .5)); if (reduced) cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`; });
  ['pointerup', 'pointercancel'].forEach(k => box.addEventListener(k, () => { rot.drag = 0; if (!raf) spin(); }));

  // film sound
  const film = $('#film'), snd = $('#sound'); snd.addEventListener('click', () => { film.muted = !film.muted; if (!film.muted) { film.currentTime = 0; film.play().catch(() => {}); } snd.setAttribute('aria-pressed', !film.muted); snd.querySelector('span').textContent = film.muted ? 'Turn sound on' : 'Turn sound off'; });
  draw(); cut(nameEl, COLORS.chalk.name); root.classList.add('ui');
  return ui;
}
