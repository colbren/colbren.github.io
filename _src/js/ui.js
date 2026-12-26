// Navigation, reveals, loops and page transitions.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, bar = $('.bar'), menu = $('.menu'), mb = $('[data-menu]'), sheet = $('[data-sheet]');

// Project menu
let shut; const open = v => { menu.classList.toggle('open', v); menu.inert = !v; mb.setAttribute('aria-expanded', v); bar.classList.toggle('over', v); };
if (menu) {
  open(false); const over = e => { if (e.pointerType === 'mouse') { clearTimeout(shut); open(true); } }, out = e => { if (e.pointerType === 'mouse') shut = setTimeout(() => open(false), 220); };
  mb.addEventListener('click', e => { if (e.pointerType === 'mouse' && e.detail) { location.href = '/projects/'; return; } open(mb.getAttribute('aria-expanded') !== 'true'); });
  mb.addEventListener('pointerenter', over); mb.addEventListener('pointerleave', out); menu.addEventListener('pointerenter', over); menu.addEventListener('pointerleave', out);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); toggle(false); } }); menu.addEventListener('focusout', e => { if (!menu.contains(e.relatedTarget) && e.relatedTarget) open(false); });
}
// Phone menu
const toggle = v => { if (!sheet) return; document.documentElement.classList.toggle('sheet', v); sheet.setAttribute('aria-expanded', v); sheet.setAttribute('aria-label', v ? 'Close menu' : 'Open menu'); $('.phone').inert = !v; };
if (sheet) { toggle(false); sheet.addEventListener('click', () => toggle(!document.documentElement.classList.contains('sheet'))); $$('.phone a').forEach(a => a.addEventListener('click', () => toggle(false))); }

// The bar takes its colour from whatever is under it, and steps aside on the way down
const tones = $$('[data-tone]'), sub = $('.local'); let y0 = scrollY; const flat = !$('[data-flight], .pano');
const paint = () => { const y = scrollY; let t = document.body.dataset.tone || 'dark'; for (const e of tones) { const b = e.getBoundingClientRect(); if (b.top <= 34 && b.bottom > 34) t = e.dataset.tone; } bar.dataset.on = t; if (Math.abs(y - y0) > 6) { bar.classList.toggle('away', y > y0 && y > innerHeight * (flat ? .15 : .5) && !menu?.classList.contains('open')); y0 = y; } bar.classList.toggle('solid', y > (flat ? 24 : innerHeight * .8));
  if (sub) { const f = $('[data-flight]'), end = f ? f.offsetTop + f.offsetHeight - innerHeight * 1.02 : 0; sub.classList.toggle('show', y > innerHeight * .35); sub.dataset.on = t; let cur = null; for (const s of secs) if (s.el.getBoundingClientRect().top < innerHeight * .45) cur = s; secs.forEach(s => s.a.toggleAttribute('aria-current', s === cur)); } };
const secs = sub ? $$('a[href^="#"]', sub).map(a => ({ a, el: $(a.getAttribute('href')) })).filter(s => s.el) : [];
let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; paint(); }); } }, { passive: true }); addEventListener('resize', paint); if (bar) paint();

// Headlines rise line by line; other blocks ease in
if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('anim');
  $$('[data-lines]').forEach(h => { const words = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', words.join(' ')); h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><i style="--i:${i}">${w}</i></span>`).join(' '); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .05 }); $$('[data-lines],[data-rise]').forEach(e => io.observe(e));
}
// Loops play only while visible
const vo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on && !calm) { if (v.preload !== 'auto') v.preload = 'auto'; v.play().catch(() => { }); } else v.pause(); }), { rootMargin: '80px' }); $$('video[data-loop]').forEach(v => vo.observe(v));

// Clicking a project carries its picture into the next page
let hit = null; document.addEventListener('click', e => { hit = e.target.closest('a[data-morph]'); }, true);
addEventListener('pageswap', e => { if (e.viewTransition && hit) { const m = $('.pic', hit); if (m) m.style.viewTransitionName = 'hero'; $('.hero-pic')?.style.setProperty('view-transition-name', 'none'); } });
addEventListener('pageshow', e => { if (e.persisted) $$('.pic').forEach(p => p.style.viewTransitionName = ''); });
$('[data-print]')?.addEventListener('click', () => print());

// Project tags as a filter: everything else fades back
const sift = $$('[data-sift]'); sift.forEach(b => b.addEventListener('click', () => { const g = b.dataset.sift; sift.forEach(o => o.setAttribute('aria-pressed', o === b)); $$('.tile[data-tags]').forEach(t => t.classList.toggle('off', !!g && !t.dataset.tags.split('|').includes(g))); }));
