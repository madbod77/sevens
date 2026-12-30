// npm install && node build.mjs  ->  assets/app.js and the styles inside index.html
import { build, transform } from 'esbuild'; import { readFileSync, writeFileSync } from 'fs';
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', target: 'es2021', outfile: 'assets/app.js', legalComments: 'none', banner: { js: '/* Sevens, madbod.77. three.js r185 (MIT), meshoptimizer (MIT); source: /src */' } });
// the first paint must not wait for a second request: the styles travel inside the page
const css = (await transform(readFileSync('assets/css/style.css', 'utf8'), { loader: 'css', minify: true, target: ['safari16', 'chrome110', 'firefox115'] })).code.trim().replaceAll('../', 'assets/'), h = readFileSync('index.html', 'utf8');
writeFileSync('index.html', h.replace(/<style id="css">[\s\S]*?<\/style>/, () => `<style id="css">${css}</style>`));
