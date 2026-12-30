// Keys on a line of time, joined without corners: the camera never stops between two keys and never overshoots a held one.
export class Track {
  constructor(keys) { // [t, v0, v1, ...]
    this.t = keys.map(k => k[0]); this.v = keys.map(k => k.slice(1)); const n = keys.length, w = this.v[0].length; this.out = new Array(w).fill(0);
    this.m = this.v.map((_, i) => Array.from({ length: w }, (_, j) => { if (!i || i === n - 1) return 0; const a = (this.v[i][j] - this.v[i - 1][j]) / (this.t[i] - this.t[i - 1]), b = (this.v[i + 1][j] - this.v[i][j]) / (this.t[i + 1] - this.t[i]); if (a * b <= 0) return 0; const h0 = this.t[i] - this.t[i - 1], h1 = this.t[i + 1] - this.t[i]; return 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); }));
  }
  at(x) {
    const { t, v, m, out } = this, n = t.length; let i = 0; if (x <= t[0]) return v[0]; if (x >= t[n - 1]) return v[n - 1]; while (x > t[i + 1]) i++;
    const h = t[i + 1] - t[i], u = (x - t[i]) / h, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2;
    for (let j = 0; j < out.length; j++) out[j] = a * v[i][j] + b * h * m[i][j] + c * v[i + 1][j] + d * h * m[i + 1][j]; return out;
  }
}
