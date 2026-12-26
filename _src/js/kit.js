// Shared plumbing for the 3D scenes: renderer, pause when off screen, resolution that adapts to the machine.
import { WebGLRenderer, ACESFilmicToneMapping, SRGBColorSpace, Texture, LinearMipmapLinearFilter, HalfFloatType, WebGLRenderTarget, Vector2 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
  const r = new WebGLRenderer({ canvas, antialias: !bloom, alpha, powerPreference: 'high-performance' });
  r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = tone; r.shadowMap.enabled = shadows;
  let dpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : maxDpr), w = 0, h = 0, comp = null, bp = null;
  const s = { host, canvas, r, w, h, onSize: [], frame: null, draw: null, visible: false, t: 0, compose };
  function compose(scene, camera, pre) {
    const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: coarse ? 2 : 4 });
    comp = new EffectComposer(r, rt); const rp = new RenderPass(scene, camera); if (pre) pre(comp, rp); comp.addPass(rp);
    if (bloom) { bp = new UnrealBloomPass(new Vector2(4, 4), bloom[0], bloom[1], bloom[2]);
      // One undefined pixel would be blurred over the whole frame and turn it black, so drop those before the blur.
      const hp = bp.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('float v = luminance', 'uvec4 bits = floatBitsToUint(texel); if (any(equal(bits & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0., 0., 0., 1.); float v = luminance');
      if (!hp.fragmentShader.includes('floatBitsToUint')) console.warn('bloom guard not applied'); comp.addPass(bp); }
    comp.addPass(new OutputPass()); s.comp = comp; s.bloom = bp; s.draw = () => comp.render(); size(true); return comp;
  }
  function size(force) {
    const b = host.getBoundingClientRect(), nw = Math.max(1, Math.round(b.width)), nh = Math.max(1, Math.round(b.height));
    if (window.__cap && s.w && !force) return; if (!force && nw === s.w && nh === s.h) return;
    s.w = nw; s.h = nh; r.setPixelRatio(dpr); r.setSize(nw, nh, false);
    if (comp) { comp.setPixelRatio(dpr); comp.setSize(nw, nh); }
    s.onSize.forEach(f => f(nw, nh));
  }
  s.size = size;
  new ResizeObserver(() => { size(); if (!s.running) tick(performance.now(), true); }).observe(host);
  new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) start(); }, { rootMargin: '120px' }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  let last = 0, slow = 0, n = 0;
  function start() { if (!s.running && s.visible && s.frame) { s.running = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now, once) {
    if (!s.frame) { s.running = false; return; }
    const raw = last ? now - last : 16; last = now; const dt = Math.min(raw, 50) / 1000; s.t += dt;
    s.frame(dt, s.t); if (s.draw) s.draw();
    // Drop resolution a step if this machine can't hold the frame rate.
    if (++n > 20 && raw < 200) { slow = slow * .94 + raw * .06; if (slow > 24 && dpr > .8 && n > 60) { dpr = Math.max(.8, dpr * .8); n = 0; slow = 0; size(true); } }
    if (once === true) return;
    if (s.visible && !document.hidden) requestAnimationFrame(tick); else s.running = false;
  }
  s.go = f => { s.frame = f; size(true); if (window.__cap) { host.classList.add('ready'); window.__step = dt => { s.t += dt; f(dt, s.t); s.draw && s.draw(); }; window.__step(.001); return; } start(); if (!s.running) tick(performance.now(), true); host.classList.add('ready'); };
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
