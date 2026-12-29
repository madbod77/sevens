// npm install && node build.mjs  ->  assets/app.js
import { build } from 'esbuild';
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', target: 'es2021', outfile: 'assets/app.js', legalComments: 'none', banner: { js: '/* Sevens, madbod.77. three.js r185 (MIT), GSAP 3.15 (standard licence), meshoptimizer (MIT); source: /src, notices: /THIRD-PARTY.txt */' } });
