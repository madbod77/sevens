// Sevens — how loud you are. Scrolling is walking; walking fast wakes him. If you let it, the page listens to the room as well (nothing is recorded, nothing leaves the browser).
// screens a second to decibels: a reader's pace stays under 45, 1.5 screens a second is 58, a fling is 77
const loud = v => { const x = v / 1.5; return x < 1 ? 7 + 51 * Math.pow(x, .8) : 58 + 19 * (1 - Math.exp(1 - x)); };
export class Quiet {
  constructor() { this.db = 7; this.v = 0; this.peak = 0; this.wakes = 0; this.lamp = 0; this.until = 0; this.cool = 0; this.hush = 0; this.mic = 0; this.room = 0; this.over = 0; this.last = null; }
  async listen(on) {
    if (!on) { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.mic = 0; this.room = 0; return false; }
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }); const c = this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); await c.resume(); this.an = c.createAnalyser(); this.an.fftSize = 1024; this.buf = new Float32Array(1024); c.createMediaStreamSource(this.stream).connect(this.an); this.mic = 1; return true;
  }
  /** y in screens, walking: does this part of the house hear steps */
  tick(now, dt, y, walking) {
    const dy = this.last === null ? 0 : Math.abs(y - this.last); this.last = y; const v = Math.min(9, dy / Math.max(dt, .008)); this.v += (v - this.v) * (1 - Math.exp(-dt * (v > this.v ? 13 : 6)));
    let db = walking && now > this.hush ? loud(this.v) : 7;
    if (this.mic) { this.an.getFloatTimeDomainData(this.buf); let s = 0; for (const x of this.buf) s += x * x; const m = 20 * Math.log10(Math.sqrt(s / this.buf.length) + 1e-6); this.room += (Math.max(0, Math.min(77, 78 + m * 1.35)) - this.room) * (1 - Math.exp(-dt * 14)); if (walking || walking === null) db = Math.max(db, this.room); }
    this.db += (db - this.db) * (1 - Math.exp(-dt * (db > this.db ? 16 : 3.2))); if (walking) this.peak = Math.max(this.peak, this.db); this.over = this.db > 52 ? this.over + dt : 0; let woke = false;
    if (this.over > .2 && now > this.cool && walking) { this.wakes++; this.until = now + 1500; this.cool = now + 6500; woke = true; }
    const on = now < this.until, a = this.until - now; this.awake = on; const k = on ? (a > 1440 ? .55 : a > 1395 ? .15 : 1) : 0; this.lamp += (k - this.lamp) * (1 - Math.exp(-dt * (on ? 60 : 5))); if (!on && this.lamp < .002) this.lamp = 0; return woke;
  }
}
