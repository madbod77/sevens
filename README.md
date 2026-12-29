# Sevens by madbod.77

A 3D motion page for a sneaker whose heel stands on the two sevens of the madbod.77 logo.
Live: https://madbod77.github.io/sevens/

**This is a design concept.** There is no physical pair yet, the price is a draft and the site takes no payment.

- One three.js scene; scrolling drives a single GSAP timeline: light, one step in seven phases, the heel, seven parts, a flight through the sole into a film, then color and size.
- Without a graphics card the page shows stills of the same scene. With `prefers-reduced-motion` it holds still poses.
- `src/` is the source, `assets/app.js` is the bundle: `npm install && node build.mjs`.

The sneaker design, 3D model, stills and film were generated for madbod.77. The behavior of five components comes from 21st.dev (MIT); authors are listed in [credits.html](credits.html). The typeface is a renamed subset of Mona Sans (SIL OFL 1.1).
The 77 mark, the name, the design and the images belong to madbod.77. Third-party licenses are in [THIRD-PARTY.txt](THIRD-PARTY.txt).
