// Bundles _src/js into assets/js. Run:  cd _src && npm install && node build.mjs
import { build } from 'esbuild'; import { readdirSync, rmSync } from 'fs';
const out = new URL('../assets/js/', import.meta.url).pathname;
rmSync(out, { recursive: true, force: true });
const pages = ['ui', 'home', 'pano', 'walk', 'sat', 'dish', 'arm', 'rover', 'swarm', 'fuse', 'geo', 'orbit', 'dispatch', 'link', 'figs'];
const have = readdirSync(new URL('./js/', import.meta.url)).map(f => f.replace('.js', ''));
await build({ entryPoints: pages.filter(p => have.includes(p)).map(p => new URL(`./js/${p}.js`, import.meta.url).pathname), bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', outdir: out, chunkNames: 'chunk-[hash]', logLevel: 'info' });
