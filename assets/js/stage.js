/* The zoom: each project sits inside the last one as a small inset. Scrolling zooms about a fixed point
   until the inset fills the screen, so the scale bar can run continuously from 2,000 km to a pixel. */
(() => {
  const stage = document.querySelector('[data-stage]'); if (!stage) return;
  const scenes = [...stage.querySelectorAll('.scene')], ruler = stage.querySelector('.ruler');
  const bar = stage.querySelector('[data-bar]'), dist = stage.querySelector('[data-dist]');
  const S0 = .15, HOLD = .5, LEN = 1.5; // inset size, share of scroll spent reading, screens per project
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const mq = matchMedia('(min-width: 1000px) and (min-height: 690px) and (prefers-reduced-motion: no-preference)');
  let on = false, current = -1, queued = false;

  scenes.forEach((s, i) => {
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = '#' + s.id; a.innerHTML = `<b></b><span></span>`; a.firstChild.textContent = s.dataset.size; a.lastChild.textContent = s.dataset.name;
    li.append(a); ruler.append(li);
    const tag = document.createElement('p'); tag.className = 'size'; tag.textContent = s.dataset.size; s.querySelector('.copy').prepend(tag);
    const next = scenes[i + 1]; if (!next) return;
    const go = document.createElement('a'); go.className = 'inset'; go.href = '#' + next.id; go.tabIndex = -1; go.setAttribute('aria-hidden', 'true'); s.append(go);
    const cap = document.createElement('span'); cap.textContent = `Zoom to ${next.dataset.size}`; go.append(cap);
  });
  const links = [...ruler.querySelectorAll('a')];

  function nice(m) { // 1-2-5 steps, like a printed map scale
    const e = Math.pow(10, Math.floor(Math.log10(m))), f = m / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e;
  }
  const fmt = m => m >= 1000 ? (m / 1000).toLocaleString('en-US') + ' km' : m >= 1 ? +m.toFixed(0) + ' m' : m >= .01 ? +(m * 100).toFixed(0) + ' cm' : m >= .0009 ? +(m * 1000).toFixed(0) + ' mm' : +(m * 1000).toFixed(2) + ' mm';

  function setCurrent(i) {
    if (i === current) return; current = i;
    scenes.forEach((s, k) => s.classList.toggle('live', k === i));
    links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    stage.dataset.on = scenes[i].id; dispatchEvent(new CustomEvent('scene', { detail: scenes[i].id }));
  }

  function draw() {
    queued = false; if (!on) return;
    const H = innerHeight, W = stage.clientWidth, top = stage.getBoundingClientRect().top;
    const p = clamp(-top / (H * LEN), 0, scenes.length - 1 + HOLD), i = Math.min(scenes.length - 1, Math.floor(p));
    let t = i < scenes.length - 1 ? clamp((p - i - HOLD) / (1 - HOLD), 0, 1) : 0; t = t * t * (3 - 2 * t);
    const z = Math.pow(1 / S0, t);
    scenes.forEach((s, k) => {
      if (k !== i && k !== i + 1) { s.style.visibility = 'hidden'; return; }
      s.style.visibility = 'visible';
      const f = (scenes[i].dataset.focus || '.5,.5').split(',').map(Number);
      const o = [(f[0] - S0 / 2) / (1 - S0) * W, (f[1] - S0 / 2) / (1 - S0) * H];
      s.style.transformOrigin = `${o[0]}px ${o[1]}px`;
      if (k === i) { s.style.transform = t ? `scale(${z})` : 'none'; s.style.zIndex = 1; s.style.setProperty('--fade', clamp(1 - t * 3.2, 0, 1)); s.style.setProperty('--edge', '0px');
        const g = s.querySelector('.inset'); if (g) g.style.cssText = `left:${(f[0] - S0 / 2) * 100}%;top:${(f[1] - S0 / 2) * 100}%;width:${S0 * 100}%;height:${S0 * 100}%`; }
      else { s.style.transform = `scale(${S0 * z})`; s.style.zIndex = 2; s.style.setProperty('--fade', 1); s.style.setProperty('--edge', `${3 / (S0 * z) * (1 - t)}px`); s.style.pointerEvents = t > .9 ? '' : 'none'; }
      if (k === i) s.style.pointerEvents = '';
      s.inert = k === i ? t > .5 : t <= .5;
    });
    const a = Math.log10(+scenes[i].dataset.m), b = Math.log10(+(scenes[i + 1] || scenes[i]).dataset.m), per = Math.pow(10, mix(a, b, t)) , n = nice(per);
    bar.style.width = 130 * n / per + 'px'; dist.textContent = fmt(n);
    setCurrent(t > .5 ? i + 1 : i);
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  function mode() {
    on = mq.matches; stage.classList.toggle('zoom', on);
    stage.style.height = on ? `calc(${(scenes.length - 1 + HOLD) * LEN * 100}vh + 100vh)` : '';
    scenes.forEach(s => { s.inert = false; if (!on) s.removeAttribute('style'); }); current = -1;
    if (on) draw(); else watch();
  }
  let io; function watch() { io ||= new IntersectionObserver(es => es.forEach(e => { if (!on && e.isIntersecting) setCurrent(scenes.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' }); scenes.forEach(s => io.observe(s)); }

  function jump(id, smooth) {
    const i = scenes.findIndex(s => s.id === id); if (i < 0 || !on) return false;
    const y = stage.getBoundingClientRect().top + scrollY + i * LEN * innerHeight + (i ? 2 : 0);
    scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' }); return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    if (jump(a.hash.slice(1), true)) { e.preventDefault(); history.replaceState(null, '', a.hash); }
  });
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); mq.addEventListener('change', mode);
  mode(); if (location.hash) requestAnimationFrame(() => jump(location.hash.slice(1), false));
})();
