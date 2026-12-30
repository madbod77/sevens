# Sevens by madbod.77

**Don't wake him.** A 3D page for a sneaker with two sevens cut right through the heel. Its owner is asleep; scrolling walks the empty pair out of his villa on tiptoe. Scroll too fast and he sits up.
Live: https://madbod77.github.io/sevens/

**This is a design concept.** There is no physical pair yet and the site takes no payment. The layer materials are planned, not final.

- **The house is built in code.** `tools/house.py` makes the salon, the gallery, the stair and the porch; `tools/bake.html` is a small WebGPU path tracer that bakes sky, moon, sun bounce and lamp light into the vertices as separate layers, so the morning can move from 6:53 to 7:17 while you scroll.
- **The sun is real geometry.** Its beams through the windows are computed per pixel, and at 7:07 it passes through the two openings in the sole and writes 77 on the wall.
- **Scrolling is walking.** `src/walk.js` is a list of footfalls, `src/score.js` holds camera and light over story time, `src/quiet.js` turns scroll speed into decibels. The microphone is optional, asked for only on a click, and nothing it hears leaves the page.
- **No animation library.** three.js for drawing, everything else is in `src/`.
- Without a graphics card, or without JavaScript, the same story is told in stills. `prefers-reduced-motion` gets a shorter, still version.
- `src/` is the source, `assets/app.js` is the bundle: `npm install && node build.mjs`. The tools start from the original upper mesh and textures, which are not in this repository.

The shoe's upper, the portraits and the photographs were generated for madbod.77. The behavior of five interface components comes from 21st.dev (MIT); authors are listed in [credits.html](credits.html). The typeface is a renamed subset of Mona Sans (SIL OFL 1.1).
The 77 mark, the name, the design and the images belong to madbod.77. Third-party licenses are in [THIRD-PARTY.txt](THIRD-PARTY.txt).
