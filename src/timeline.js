// Sevens — one camera, one paused timeline. Time unit = one act of the page; scrolling only moves the time.
import gsap from 'gsap';
export const XE = 6 * .47;                    // where the pair stands after its step
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const HERO = [hex('#b3b5b7'), hex('#85888b')], PAPER = [hex('#c9cacb'), hex('#979a9c')];
const D = Math.log;

export function build(mobile) {
  const S = {
    az: mobile ? -220 : -213, el: 8, ld: D(mobile ? 1.86 : 1.98), tx: .0, ty: .24, tz: 0, follow: 0, ox: 0, oy: mobile ? .07 : -.1, fy: .15,
    u: 0, hy: 0, hz: -10, hr: 0, shx: 0, sry: 0, conv: 0, word: 0, light: 0,
    key: 1.55, rim: 1.0, hemi: .12, env: .6, floor: 1,
    ex: 0, s1: 0, s2: 0, portal: 0, vid: 0, dim: 0, wipe: 0, pair: 1
  };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  const to = (t, d, v, m, ease) => tl.to(S, { ...v, ...(mobile && m), duration: d, ease: ease || 'power2.inOut' }, t);
  tl.to({}, { duration: 6 }, 0);

  // 0 — the pair floats in a gray studio, its name stands behind it. Scrolling turns it to the side and the word sinks through its baseline
  to(.1, .36, { word: 1 }, null, 'none');
  to(0, .62, { hz: 0 }); to(.1, .8, { light: 1 });
  to(0, .94, { az: -181, el: 3, ty: .2, oy: .02, ld: D(2.05), fy: 0 }, { az: -212, el: 7, oy: .06, ld: D(2) });
  to(.98, .4, { ty: 0 }, null, 'power1.inOut');

  // 1 — the step, exposed seven times; on a tall screen the seven stand on a diagonal so that all of them fit
  to(1.0, .7, { u: 6 }, null, 'none');
  to(1.0, .7, { follow: 1 }, null, 'none');
  to(1.0, .46, { ld: D(5.25), oy: -.13 }, { ld: D(3.86), az: -250, el: 26, oy: -.024 }, 'power2.out');
  to(1.8, .15, { conv: 1 }, null, 'power1.inOut');
  tl.set(S, { u: -1, shx: XE, follow: 0, tx: XE * .95 }, 1.955);

  // 2 — the heel comes close, the toe runs away from the camera; ink runs through one seven, then through the other
  to(1.84, .32, { ld: D(1.42), az: -138, el: 7, oy: .0 }, { ld: D(1.12), az: -143, el: 8, oy: .16 });
  to(1.96, .2, { tx: XE - .17, ty: -.05, ox: .2 }, { ox: 0, tx: XE - .2 }, 'power2.out');
  to(2.1, .2, { s1: 1 }, null, 'power1.inOut'); to(2.24, .2, { s2: 1 }, null, 'power1.inOut');
  to(2.16, .6, { az: -146, ld: D(1.33) }, { ld: D(1.04) }, 'none');

  // 3 — seven layers, one above the other
  to(2.74, .28, { ld: D(2.84), az: -207, el: 16, tx: XE, ty: .03, key: 1.05, env: .5, ox: .165, oy: .0 }, { ld: D(2.9), ox: 0, oy: .2, el: 16 });
  to(2.86, .36, { ex: 1 }, null, 'none');
  to(3.2, .54, { az: -222 }, null, 'none');
  to(3.72, .22, { ex: 0, key: 1.5, env: .6 }, null, 'none');
  to(3.8, .12, { s1: 0 }, null, 'none'); to(3.8, .12, { s2: 0 }, null, 'none');

  // 4 — through the heel into the film
  to(3.82, .14, { portal: 1 });
  to(3.79, .25, { az: -180, el: 0, ox: 0, oy: 0, tx: XE - .1094, ty: -.1695, ld: D(1.3), floor: .5 }, { ld: D(.8) }, 'power2.inOut');
  to(4.03, .24, { ld: D(.058) }, { ld: D(.045) }, 'power1.in');
  tl.set(S, { vid: 1, pair: 0, portal: 0 }, 4.27);
  to(4.2, .1, { dim: .62 });

  // 5 — the colour world: two bars cross the boundary itself, the pair walks in after them
  tl.set(S, { az: -205, el: 7, tx: XE, ty: .0, ox: .0, oy: 0, ld: D(2.12), shx: XE - 2.4, floor: 1, key: 1.25, rim: 1.2, hemi: .5, env: .75 }, 4.68);
  if (mobile) tl.set(S, { ld: D(1.86), oy: .175, ox: 0 }, 4.68); else tl.set(S, { ox: -.155, oy: -.065, ld: D(2.02) }, 4.68);
  to(4.7, .2, { wipe: 1 }, null, 'power1.inOut');
  tl.set(S, { pair: 1 }, 4.74);
  to(4.75, .2, { shx: XE }, null, 'power3.out');
  return { tl, S, rest: [0, 1.76, 2.6, 3.5, 4.5, 5.2, 6] };
}
