// Shared plumbing for the 3D scenes: renderer, pause when off screen, resolution that adapts to the machine.
import { WebGLRenderer, ACESFilmicToneMapping, SRGBColorSpace, Texture, LinearMipmapLinearFilter, HalfFloatType, WebGLRenderTarget, Vector2, Vector3, DepthTexture, FloatType } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Lux, Average, Finish, Temporal, Source, softShadows } from './lux.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = matchMedia('(pointer: coarse)').matches;
export const small = Math.min(innerWidth, screen.width) < 800;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export async function texture(url, { srgb = true, aniso = 8, flip = true } = {}) {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { imageOrientation: flip ? 'flipY' : 'none', colorSpaceConversion: 'none' });
  const t = new Texture(bmp);
  t.flipY = false; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true; return t;
}

export function stage(host, { bloom = null, alpha = false, shadows = false, maxDpr = 2, tone = 1, still = false } = {}) {
  const canvas = host.querySelector('canvas') || host.appendChild(document.createElement('canvas'));
  const r = new WebGLRenderer({ canvas, antialias: !bloom, alpha, preserveDrawingBuffer: !!window.__cap, powerPreference: 'high-performance' });
  r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = tone; r.shadowMap.enabled = shadows; if (shadows === 'soft') softShadows(r);
  let dpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : maxDpr), w = 0, h = 0, comp = null, bp = null;
  let fit = 1, post = null; // fit: how much of the starting resolution this machine can hold; 1 is all of it
  const s = { host, canvas, r, w, h, onSize: [], frame: null, draw: null, visible: false, t: 0, compose };
  function compose(scene, camera, look) {
    const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: look ? 0 : coarse ? 2 : 4, depthTexture: look ? new DepthTexture(4, 4, FloatType) : null });
    comp = post = new EffectComposer(r, rt); comp.addPass(new RenderPass(scene, camera)); s.cam = look?.cam || camera; if (look) { s.look = new Lux(s.cam, look); if (coarse) s.look.q = 0; comp.addPass(s.look); if (!window.__acc) { s.taa = new Temporal(s.cam, camera); s.taa.depth = () => s.look.depth; comp.addPass(s.taa); comp.renderToScreen = false; post = new EffectComposer(r, new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false })); post.addPass(new Source(() => s.taa.a.texture)); } }
    if (bloom) { bp = new UnrealBloomPass(new Vector2(4, 4), bloom[0], bloom[1], bloom[2]);
      // One undefined pixel would be blurred over the whole frame and turn it black, so drop those before the blur.
      const hp = bp.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('float v = luminance', 'uvec4 bits = floatBitsToUint(texel); if (any(equal(bits & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0., 0., 0., 1.); float v = luminance');
      if (!hp.fragmentShader.includes('floatBitsToUint')) console.warn('bloom guard not applied'); post.addPass(bp); if (!window.__cap || s.taa) { const f = bp.setSize.bind(bp); bp.setSize = (w, h) => { const k = Math.min(1, 1.24 / dpr); f(Math.round(w * k), Math.round(h * k)); }; } } // the glow keeps its size at any resolution
    const avg = window.__acc ? new Average() : null; if (avg) post.addPass(avg);
    post.addPass(look ? new Finish(look.finish) : new OutputPass()); s.comp = comp; s.post = post; s.bloom = bp; s.draw = avg ? () => sample(avg) : s.taa ? temporal : () => comp.render(); size(true); return comp;
  }
  function temporal() {
    const ph = (s.taa.i + 1) * .61803 % 1; s.look.phase = ph; for (const l of s.areas || []) { l.userData.rad ??= l.shadow.radius; l.shadow.radius = l.userData.rad + ph * .001; }
    s.taa.follow(s.moving); s.taa.begin(); comp.render(); s.taa.end(); post.render();
  }
  // Recording only: average jittered renders so edges, area lights and lens blur resolve cleanly
  function sample(avg) {
    const N = window.__acc, c = s.cam, P = c.position.clone(), L = (s.areas || []).map(l => ({ l, p: l.position.clone(), q: l.shadow.radius })), f = s.look?.dof, X = new Vector3(), Y = new Vector3(), Z = new Vector3(), h = (i, b) => { let q = 1, v = 0; i++; while (i) { q /= b; v += q * (i % b); i = i / b | 0; } return v; }; window.__lens = N > 8; r.shadowMap.autoUpdate = true;
    for (let i = 0; i < N; i++) { avg.i = i; window.__ns = h(i, 11); c.position.copy(P); c.updateProjectionMatrix(); const e = c.projectionMatrix.elements, W = s.w * dpr, H = s.h * dpr; e[8] += (h(i, 2) - .5) * 2 / W; e[9] += (h(i, 3) - .5) * 2 / H; if (f && f.a > 0) { const R = f.a * f.f / e[5] * 1.9, q = Math.sqrt(h(i, 5)) * R, a = h(i, 7) * 6.2832, ax = Math.cos(a) * q, ay = Math.sin(a) * q; c.matrixWorld.extractBasis(X, Y, Z); c.position.addScaledVector(X, ax).addScaledVector(Y, ay); e[8] -= e[0] * ax / f.f; e[9] -= e[5] * ay / f.f; } c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
      for (const { l, p, q } of L) { Z.copy(p).sub(l.target.position); const d = Z.length(); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X).normalize(); const a = h(i, 13) * 6.2832, k = Math.sqrt(h(i, 17)) * Math.tan(l.userData.ang) * d; l.position.copy(p).addScaledVector(X, Math.cos(a) * k).addScaledVector(Y, Math.sin(a) * k); l.shadow.radius = 2; } comp.render(); }
    c.position.copy(P); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const { l, p, q } of L) { l.position.copy(p); l.shadow.radius = q; }
  }
  function size(force) {
    const b = host.getBoundingClientRect(), nw = Math.max(1, Math.round(b.width)), nh = Math.max(1, Math.round(b.height));
    if (window.__cap && s.w && !force) return; if (!force && nw === s.w && nh === s.h) return;
    s.w = nw; s.h = nh; const A = nw * nh, top = devicePixelRatio || 1;
    if (s.taa) { dpr = Math.min(top, Math.sqrt((coarse ? 2.4e6 : 4.8e6) / A)); s.ratio = Math.max(.5, Math.min(dpr, Math.sqrt((coarse ? 9e5 : 1.8e6) / A) * fit)); } else { if (s.look && !window.__cap) dpr = Math.min(top, 2); s.ratio = dpr; }
    r.setPixelRatio(dpr); r.setSize(nw, nh, false);
    if (comp) { comp.setPixelRatio(s.ratio); comp.setSize(nw, nh); } if (post && post !== comp) { post.setPixelRatio(dpr); post.setSize(nw, nh); s.taa.setOut(Math.floor(nw * dpr), Math.floor(nh * dpr)); }
    s.onSize.forEach(f => f(nw, nh));
  }
  s.size = size;
  new ResizeObserver(() => { size(); if (!s.running) tick(performance.now(), true); }).observe(host);
  new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) start(); }, { rootMargin: '120px' }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  let last = 0, slow = 0, n = 0, wait = 90; window.__info = () => ({ fit, ratio: s.ratio, dpr, q: s.look?.q, slow });
  function start() { if (!s.running && s.visible && s.frame) { s.running = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now, once) {
    if (!s.frame) { s.running = false; return; }
    const raw = last ? now - last : 16; last = now; const dt = Math.min(raw, 50) / 1000; s.t += dt;
    s.frame(dt, s.t); if (s.draw) s.draw();
    // Follow what this machine can hold: a step down when frames come late, and back up once they have been on time for a while. Each step down makes it wait longer before trying again.
    // One long frame while something loads doesn't count as slow.
    if (raw < 1000 && ++n > 12) {
      const f = Math.min(raw, 45); slow = slow ? slow * .92 + f * .08 : f;
      if (slow > 20.5 && n > 40 && !s.busy) { n = 0; slow = 0; wait = Math.min(4000, wait * 2); if (s.look && fit < .62 && s.look.q > 0) s.look.q--; else if (s.look ? fit > .5 : dpr > .8) { fit *= .84; if (!s.look) dpr = Math.max(.8, dpr * .8); size(true); } }
      else if (s.taa && slow < 17.6 && n > wait && fit < 1) { n = 0; if (s.look.q < 2 && !coarse && fit > .62) s.look.q++; else { fit = Math.min(1, fit * 1.12); size(true); } }
      else if (!s.look && fit < 1 && slow < 17.6 && n > wait) { n = 0; fit = Math.min(1, fit / .84); dpr = Math.min(devicePixelRatio || 1, maxDpr, dpr / .8); size(true); }
    }
    if (once === true) return;
    if (s.visible && !document.hidden) requestAnimationFrame(tick); else s.running = false;
  }
  s.go = f => { s.frame = f; size(true); if (window.__cap && !host.closest('.pano')) { host.classList.add('ready'); window.__step = dt => { s.t += dt; f(dt, s.t); s.draw && s.draw(); }; window.__s = s; (window.__scenes ??= {})[Object.keys(host.dataset)[0]] = { s, step: window.__step }; window.__step(.001); return; } start(); if (!s.running) tick(performance.now(), true); host.classList.add('ready'); };
  return s;
}

// Progress 0..1 through a tall section whose child is sticky, eased so the wheel never feels steppy.
export function scrub(section) {
  let cur = null;
  const raw = () => { if (window.__p !== undefined) return window.__p; const b = section.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)); };
  return dt => { const g = raw(); cur = cur === null || reduced || window.__p !== undefined ? g : cur + (g - cur) * (1 - Math.exp(-dt * 9)); return cur; };
}

// Keyframes: [[p, value], ...] with smooth interpolation. Values are numbers or arrays.
export function track(keys) {
  return p => {
    if (p <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
      const [a, va] = keys[i - 1], [b, vb] = keys[i], t = smooth(a, b, p);
      return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], t)) : lerp(va, vb, t);
    }
    return keys[keys.length - 1][1];
  };
}

// Text beats: <div data-beat="from,to"> fades and slides as the section's progress passes through its range.
export function beats(sec) {
  const L = [...sec.querySelectorAll('[data-beat]')].map(el => ({ el, r: el.dataset.beat.split(',').map(Number) }));
  return p => { for (const { el, r: [a, z] } of L) {
    const f = .035, i = a <= 0 ? 1 : clamp((p - a) / f), o = z >= 1 ? 1 : clamp((z - p) / f), v = Math.min(i, o), k = 1 - v * v * (3 - 2 * v);
    el.style.opacity = 1 - k; el.style.transform = `translate3d(0,${k * (i < 1 ? 48 : -48)}px,0)`; el.style.visibility = v < .01 ? 'hidden' : 'visible'; el.inert = v < .5;
  } };
}
