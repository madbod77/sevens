// Sevens — one camera, one paused timeline. Time unit = one act of the page; scrolling only moves the time.
import gsap from 'gsap';
export const XE = 6 * .47;                    // where the pair stands after its step
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const PAPER = [hex('#dad8d5'), hex('#aaa8a4')], NIGHT = [hex('#17171a'), hex('#060607')];
const D = Math.log;

export function build(mobile) {
  const S = {
    az: -203, el: 5, ld: D(mobile ? 1.93 : 2.02), tx: .02, ty: .03, tz: 0, follow: 0, ox: mobile ? 0 : .12, oy: mobile ? .1 : .1,
    u: -1, shx: 0, sry: 0, conv: 0, bend: 0,
    signS: mobile ? .76 : .98, signX: mobile ? .5 : -.02, signY: mobile ? .41 : .17, signZ: 1.15, sr: 1, sg: .99, sb: .975, glow: .5, refl: 1, ech: 1, echF: 1,
    paper: 0, floor: 0, key: 1.0, rim: 2.6, hemi: .12, env: .62, signG: 0,
    cut: 0, ex: 0, s1: 0, s2: 0, portal: 0, vid: 0, dim: 0, wipe: 0, pair: 1, spin: 0, trail: 0
  };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  const to = (t, d, v, m, ease) => tl.to(S, { ...v, ...(mobile && m), duration: d, ease: ease || 'power2.inOut' }, t);
  tl.to({}, { duration: 6 }, 0);

  // 0 — the light. The camera leans in, then the mark grows until its white is the paper of the next act
  to(0, .44, { ld: D(1.8), az: -196, el: 3, ox: .05 }, { ld: D(1.78), ox: 0 }, 'power1.in');
  // the inner leg of the mark ends up over the centre of the view, wide enough to cover it on any screen
  to(.34, .52, { signS: 46, signX: 3.58, signY: 6.32 }, { signX: 3.76, signY: 6.22 }, 'power3.in');
  to(.29, .28, { ech: 0, echF: 0 }, null, 'power1.in');
  to(.67, .19, { signG: 1 });
  to(.33, .18, { refl: 0 }, null, 'none'); to(.45, .2, { glow: 0 });
  to(.54, .3, { sr: PAPER[0][0], sg: PAPER[0][1], sb: PAPER[0][2], key: 1.35, rim: .5, hemi: .85, env: .8 });
  tl.set(S, { paper: 1, signS: 0 }, .885);
  to(.8, .16, { floor: 1 });
  to(.78, .28, { oy: mobile ? .06 : -.02, az: mobile ? -212 : -180, el: mobile ? 7 : 2.5, ty: 0, ox: 0, ld: D(1.9) }, { ld: D(1.85) });

  // 1 — the step, exposed seven times; on a tall screen the seven stand on a diagonal so that all of them fit
  tl.set(S, { u: 0 }, 1.0);
  to(1.0, .7, { u: 6 }, null, 'none');
  to(1.0, .7, { follow: 1 }, null, 'none');
  to(1.0, .46, { ld: D(5.5), oy: -.09 }, { ld: D(3.86), az: -250, el: 26, oy: -.024 }, 'power2.out');
  to(1.8, .15, { conv: 1 }, null, 'power1.inOut');
  tl.set(S, { u: -1, shx: XE, follow: 0, tx: XE * .95 }, 1.955);

  // 2 — the heel. A slanted cut, parallel to the stem of the seven, clears the paper for the words
  to(1.84, .3, { ld: D(1.16), az: -163, el: 4, oy: .01 }, { ld: D(.92), az: -167, el: 4, oy: .14 });
  to(1.96, .16, { tx: XE - .2, ty: -.095, ox: .19 }, { ox: 0, tx: XE - .215 }, 'power2.out');
  to(1.97, .2, { cut: 1 }, { cut: 0 }, 'power3.out');
  to(2.12, .16, { s1: 1 }, null, 'none'); to(2.23, .16, { s2: 1 }, null, 'none');
  to(2.24, .52, { az: -169, ld: D(1.08) }, { ld: D(.88) }, 'none');
  to(2.95, .1, { cut: 0 }, null, 'none'); to(2.79, .12, { s1: 0 }, null, 'none'); to(2.76, .12, { s2: 0 }, null, 'none');

  // 3 — seven parts
  to(2.74, .26, { ld: D(2.75), az: -214, el: 13, tx: XE, ty: .035, ox: .15, oy: 0 }, { ld: D(2.4), ox: 0, oy: .19, el: 11 });
  to(2.94, .26, { ex: 1 }, null, 'power3.inOut');
  to(3.2, .54, { az: -226 }, null, 'none');
  to(3.75, .18, { ex: 0 }, null, 'power3.in');

  // 4 — through the heel into the film
  to(3.82, .14, { portal: 1 });
  to(3.79, .25, { az: -180, el: 0, ox: 0, oy: 0, tx: XE - .1035, ty: -.1685, ld: D(1.3), floor: .5 }, { ld: D(.8) }, 'power2.inOut');
  to(4.03, .24, { ld: D(.058) }, { ld: D(.045) }, 'power1.in');
  tl.set(S, { vid: 1, pair: 0, portal: 0 }, 4.27);
  to(4.2, .1, { dim: .62 });

  // 5 — the colour world: two bars cross the boundary itself, the pair walks in after them
  tl.set(S, { az: -205, el: 7, tx: XE, ty: .0, ox: .0, oy: 0, ld: D(2.12), shx: XE - 2.4, floor: 1, trail: 1, key: 1.25, rim: 1.2, hemi: .5, env: .75 }, 4.68);
  if (mobile) tl.set(S, { ld: D(1.72), oy: .2, ox: 0 }, 4.68); else tl.set(S, { ox: -.155, oy: -.045 }, 4.68);
  to(4.7, .2, { wipe: 1 }, null, 'power1.inOut');
  tl.set(S, { pair: 1 }, 4.74);
  to(4.75, .2, { shx: XE }, null, 'power3.out');
  return { tl, S, rest: [0, 1.76, 2.6, 3.5, 4.5, 5.2, 6] };
}
