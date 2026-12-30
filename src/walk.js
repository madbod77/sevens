// Sevens — a pair with nobody in it, leaving the house on tiptoe. The way out is a list of footfalls; time is a number between them.
import * as THREE from 'three';
import { GROUND, SIZE } from './shoe.js';
const WAY = [[1.2, -.42], [3.2, -.42], [6.2, -.2], [8.2, 0], [9.6, -.35], [11.2, -.9], [19.9, -.9], [21.0, -.4], [21.9, .9], [22.55, 1.5], [23.5, 1.1], [25.2, .3], [26.8, .1], [29.6, .1], [36, .05], [41.0, 0], [42.32, 0]];
export const floorY = x => x < 27.02 ? 0 : x < 29.52 ? -.15 * Math.ceil((x - 27) / .36) : Math.abs(x - 42.3) < .86 ? -1.06 : -1.2;
const seg = WAY.slice(1).map((b, i) => Math.hypot(b[0] - WAY[i][0], b[1] - WAY[i][1])); const total = seg.reduce((a, b) => a + b);
const along = d => { let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const f = d / seg[i], a = WAY[i], b = WAY[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
const smooth = d => { let x = 0, z = 0, n = 0; for (let k = -4; k <= 4; k++) { const p = along(Math.min(total, Math.max(0, d + k * .16))); x += p[0]; z += p[1]; n++; } return [x / n, z / n]; };
export const FALL = []; { // one footfall after another, alternating; on the stair one foot per tread
  let d = 0, k = 0; while (d < total) {
    let [x, z] = smooth(d); const [x1, z1] = smooth(d + .06), yaw = Math.atan2(-(z1 - z), x1 - x); if (x > 26.9 && x < 29.6) { const n = Math.max(1, Math.round((x - 27) / .36 + .5)); x = 27 + .36 * (n - .5) - .005; }
    const s = k % 2 ? 1 : -1, w = .104; FALL.push({ x: x + Math.sin(yaw) * s * w, z: z + Math.cos(yaw) * s * w, y: floorY(x), yaw, foot: k % 2 }); d += x > 26.4 && x < 29.7 ? .36 : x > 36 ? .46 : .4; k++; } }
export const stepAt = x => { let i = 0; while (i < FALL.length - 1 && FALL[i].x < x) i++; return i; };
const E = new THREE.Euler(0, 0, 0, 'YZX'), ball = new THREE.Vector3(.2, GROUND, 0), v = new THREE.Vector3(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = x => x * x * (3 - 2 * x), bell = (x, c, w) => { const q = (x - c) / w; return Math.exp(-q * q); };
export const pose = { x: 0, y: 0, z: 0, yaw: 0, rz: 0, rx: 0, bend: 0 };
/** where foot (0 | 1) is at time u */
export function footAt(u, foot, p = {}) {
  const n = FALL.length - 1; u = clamp(u, 1, n); let i = Math.min(n - 1, Math.floor(u)), f = u - i; const next = FALL[i + 1]; p.lift = p.rz = p.rx = p.bend = 0;
  if (next.foot !== foot) { const a = FALL[i]; p.x = a.x; p.y = a.y; p.z = a.z; p.yaw = a.yaw; p.fly = 0; return p; }   // it stands
  const a = FALL[i - 1], b = next, g = sm(clamp((f - .16) / .72)), dy = b.y - a.y; p.x = a.x + (b.x - a.x) * g; p.z = a.z + (b.z - a.z) * g; p.yaw = a.yaw + (b.yaw - a.yaw) * g; p.fly = Math.sin(Math.PI * clamp((f - .12) / .84));
  p.y = dy < -.01 ? a.y + dy * sm(clamp((f - .5) / .42)) : dy > .01 ? a.y + dy * sm(clamp((f - .08) / .4)) : a.y; p.lift = .046 * Math.pow(p.fly, 1.2); // heel first off the floor, then a careful toe
  p.rz = -.72 * bell(f, .26, .17) - .26 * bell(f, .80, .12); p.bend = .42 * bell(f, .14, .11); p.rx = .05 * p.fly * (foot ? 1 : -1); return p;
}
export function place(root, p, k = SIZE) { // turn about the ball of the foot
  root.scale.setScalar(k); E.set(p.rx || 0, p.yaw, p.rz || 0, 'YZX'); root.quaternion.setFromEuler(E); v.copy(ball).multiplyScalar(k).applyQuaternion(root.quaternion); const bx = Math.cos(p.yaw) * .2 * k, bz = -Math.sin(p.yaw) * .2 * k; root.position.set(p.x + bx - v.x, p.y + (p.lift || 0) - v.y, p.z + bz - v.z); root.updateMatrixWorld(true);
}
// the one stop on the way: at 7:07 the first foot stands square to the sun, close to the wall
export const STOP = (() => { let k = 0; FALL.forEach((f, i) => { if (f.foot === 1 && Math.abs(f.x - 22.47) < Math.abs(FALL[k].x - 22.47)) k = i; }); Object.assign(FALL[k], { x: 22.47, z: 1.66, yaw: -.4224 }); Object.assign(FALL[k + 1], { x: 22.96, z: 1.42, yaw: .12 }); return k; })();
