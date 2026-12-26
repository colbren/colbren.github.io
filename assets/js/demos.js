/* Small working models inside each project. Every one runs the real algorithm on simulated data. */
(() => {
  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MAG = '#e5007d', INK = '#0b2230';
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  const runners = {}; let live = null;
  function fit(c) { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
  let raf = 0, prev = 0;
  function loop(now) { raf = 0; const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; const r = runners[live]; if (!r) return; r(dt, now / 1000); if (!calm) raf = requestAnimationFrame(loop); }
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  addEventListener('scene', e => { live = e.detail; wake(); });
  addEventListener('resize', () => { once(); wake(); });
  // stop everything once the projects are off screen
  const stage = $('[data-stage]'); if (!stage) return;
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { live = stage.dataset.on; wake(); } else live = null; video(); }).observe(stage);

  /* WorldWalk: turn the strip */
  const pano = $('[data-pano]'), film = pano.firstElementChild, city = $('[data-city]');
  const LEGS = [[0, 'Paris'], [.1227, 'Vienna'], [.5751, 'Budapest'], [.8162, 'Istanbul']]; // where the seams fall in the strip
  let turn = 0, vel = 1, grab = null, rest = 0;
  function showPano() {
    const h = pano.clientHeight, w = 5168 / 289 * h, max = w - pano.clientWidth; turn = clamp(turn, 0, 1);
    film.style.transform = `translate3d(${-turn * max}px,0,0)`;
    const mid = (turn * max + pano.clientWidth * .3) / w; let name = LEGS[0][1]; for (const [a, n] of LEGS) if (mid >= a) name = n;
    if (city.textContent !== name) { city.textContent = name; if (!calm) city.animate([{ fontStretch: '62%', opacity: .2 }, { fontStretch: '125%', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    pano.setAttribute('aria-valuenow', Math.round(turn * 100)); pano.setAttribute('aria-valuetext', name); return max;
  }
  runners.worldwalk = dt => { if (!grab && performance.now() > rest) { turn += vel * dt * .022; if (turn >= 1) vel = -1; if (turn <= 0) vel = 1; } showPano(); };
  pano.addEventListener('pointerdown', e => { grab = [e.clientX, turn]; pano.setPointerCapture(e.pointerId); });
  pano.addEventListener('pointermove', e => { if (!grab) return; turn = grab[1] - (e.clientX - grab[0]) / showPano(); showPano(); });
  for (const t of ['pointerup', 'pointercancel']) pano.addEventListener(t, () => { grab = null; rest = performance.now() + 1800; });
  pano.addEventListener('keydown', e => { const d = { ArrowRight: .03, ArrowLeft: -.03 }[e.key]; if (d) { e.preventDefault(); turn += d; rest = performance.now() + 4000; showPano(); } });

  /* Satellites: circular orbits, a rotating Earth, one antenna */
  const sky = $('[data-sky]'), gantt = $('[data-gantt]'), info = $('[data-passinfo]');
  const RE = 6371, MU = 398600.44, LAT = 21.297 * Math.PI / 180, LON = -157.817 * Math.PI / 180, DAY = 43200;
  const SATS = [[500, 51.6, 200, 40], [540, 97.5, 95, 200], [480, 42, 200, 120], [600, 97.8, 300, 10], [520, 63.4, 150, 290], [560, 53, 20, 250], [490, 97.4, 103, 196]].map(([alt, inc, ra, m], i) => ({ n: 'Sat ' + 'ABCDEFG'[i], a: RE + alt, i: inc * Math.PI / 180, ra: ra * Math.PI / 180, m: m * Math.PI / 180, w: Math.sqrt(MU / Math.pow(RE + alt, 3)) }));
  function look(s, t) {
    const u = s.m + s.w * t, cu = Math.cos(u), su = Math.sin(u), ci = Math.cos(s.i), O = s.ra - 7.2921159e-5 * t, cO = Math.cos(O), sO = Math.sin(O);
    const x = s.a * (cO * cu - sO * su * ci) - RE * Math.cos(LAT) * Math.cos(LON), y = s.a * (sO * cu + cO * su * ci) - RE * Math.cos(LAT) * Math.sin(LON), z = s.a * su * Math.sin(s.i) - RE * Math.sin(LAT);
    const e = -Math.sin(LON) * x + Math.cos(LON) * y, n = -Math.sin(LAT) * Math.cos(LON) * x - Math.sin(LAT) * Math.sin(LON) * y + Math.cos(LAT) * z, up = Math.cos(LAT) * Math.cos(LON) * x + Math.cos(LAT) * Math.sin(LON) * y + Math.sin(LAT) * z;
    return [Math.atan2(e, n), Math.asin(up / Math.hypot(x, y, z))];
  }
  const passes = []; const MASK = 8 * Math.PI / 180;
  SATS.forEach((s, k) => { let p = null; for (let t = 0; t <= DAY; t += 15) { const el = look(s, t)[1]; if (el > MASK) { p ||= { k, a: t, max: 0 }; p.b = t; p.max = Math.max(p.max, el); } else if (p) { if (p.b - p.a > 60) passes.push(p); p = null; } } });
  // Weighted interval scheduling: longest, highest passes win, with two minutes to re-point the dish
  passes.sort((x, y) => x.b - y.b); const best = [0], pickd = [];
  passes.forEach((p, i) => { p.v = (p.b - p.a) * (1 + p.max); let j = i; while (j > 0 && passes[j - 1].b + 120 > p.a) j--; const take = best[j] + p.v; pickd[i] = take > best[i] ? j : -1; best[i + 1] = Math.max(take, best[i]); });
  for (let i = passes.length; i > 0;) { if (pickd[i - 1] >= 0) { passes[i - 1].ok = true; i = pickd[i - 1]; } else i--; }
  const booked = passes.filter(p => p.ok); let sel = booked.reduce((a, b) => b.max > a.max ? b : a, booked[0]), at = 0;
  const hm = t => `${String(t / 3600 | 0).padStart(2, '0')}:${String((t / 60 | 0) % 60).padStart(2, '0')}`;
  function drawSky(dt) {
    let [g, w, h] = fit(sky); const R = Math.min(w, h) / 2 - 24, X = w / 2, Y = h / 2, pt = ([az, el]) => { const r = R * (1 - el / (Math.PI / 2)); return [X + r * Math.sin(az), Y - r * Math.cos(az)]; };
    g.fillStyle = '#0b3a52'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.fillStyle = '#115069'; g.beginPath(); g.arc(X, Y, R * 2 / 3, 0, 7); g.fill(); g.fillStyle = '#1a6b83'; g.beginPath(); g.arc(X, Y, R / 3, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(X, Y); g.lineTo(X + R * Math.sin(a), Y - R * Math.cos(a)); } g.stroke();
    g.fillStyle = '#cfe9ec'; g.font = '600 14px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(([t, a, b]) => g.fillText(t, X + a * (R + 13), Y + b * (R + 13)));
    const s = SATS[sel.k], pts = []; for (let t = sel.a; t <= sel.b; t += 10) pts.push(pt(look(s, t)));
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.setLineDash([3, 6]); g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); g.setLineDash([]);
    at += dt / 6; if (at > 1.15) at = 0; const f = calm ? .5 : clamp(at, 0, 1), T = sel.a + f * (sel.b - sel.a), here = look(s, T);
    g.strokeStyle = MAG; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); pts.slice(0, Math.max(1, Math.ceil(pts.length * f))).forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.lineTo(...pt(here)); g.stroke();
    const [x, y] = pt(here); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, Y); g.lineTo(x, y); g.stroke();
    g.save(); g.translate(x, y); g.rotate(.6); g.fillStyle = '#f4dc97'; g.fillRect(-21, -5, 13, 10); g.fillRect(8, -5, 13, 10); g.fillStyle = '#fff'; g.fillRect(-7, -8, 14, 16); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill();
    info.textContent = `${s.n} at ${hm(T)}, ${Math.round(here[1] * 57.3)}° above the horizon`;
    [g, w, h] = fit(gantt); const L = 50, rh = (h - 22) / SATS.length, px = t => L + t / DAY * (w - L - 6); g.font = '500 13px Archivo, sans-serif'; g.textBaseline = 'middle';
    SATS.forEach((q, k) => { g.textAlign = 'left'; g.fillStyle = '#cfe9ec'; g.fillText(q.n, 0, rh * (k + .5)); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(L, Math.round(rh * (k + 1)), w - L, 1); });
    for (let k = 0; k <= 12; k += 3) { g.textAlign = k === 12 ? 'right' : k ? 'center' : 'left'; g.fillStyle = '#a9cfd6'; g.fillText(hm(k * 3600), px(k * 3600), h - 8); }
    for (const p of passes) { const x0 = px(p.a), bw = Math.max(5, px(p.b) - x0), y0 = rh * p.k + rh * .2, bh = rh * .6; if (p.ok) { g.fillStyle = MAG; g.fillRect(x0, y0, bw, bh); } else { g.strokeStyle = '#cfe9ec'; g.lineWidth = 1.2; g.strokeRect(x0 + .6, y0 + .6, bw - 1.2, bh - 1.2); } if (p === sel) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x0 - 3, y0 - 3, bw + 6, bh + 6); } }
  }
  runners.satellites = drawSky;
  gantt.addEventListener('pointerdown', e => { const b = gantt.getBoundingClientRect(), L = 50, k = (e.clientY - b.top) / ((b.height - 22) / SATS.length) | 0, t = (e.clientX - b.left - L) / (b.width - L - 6) * DAY; const far = p => Math.abs((p.a + p.b) / 2 - t) + Math.abs(p.k - k) * 2400, c = [...passes].sort((p, q) => far(p) - far(q))[0]; if (c) { sel = c; at = 0; wake(); } });

  /* Rover: an extended Kalman filter over [x, y, heading] */
  const ekf = $('[data-ekf]'), errOut = $('[data-err]'); let mode = 2, R0;
  const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))), tr = A => A[0].map((_, j) => A.map(r => r[j]));
  const path = s => [20 + 17.5 * Math.sin(s), 6 + 6 * Math.sin(2 * s + .6)];
  function resetRover() { const p = path(0), q = path(.01), th = Math.atan2(q[1] - p[1], q[0] - p[0]); R0 = { s: 0, th, x: [p[0], p[1], th], P: [[1, 0, 0], [0, 1, 0], [0, 0, .05]], tru: [], est: [], fix: [], clock: 0, err: mode === 2 ? .1 : mode ? 1 : 3 }; }
  function stepRover(dt) {
    const r = R0, a = path(r.s); let ds = .001; const b = path(r.s + ds), sp = Math.hypot(b[0] - a[0], b[1] - a[1]) / ds; r.s += 2.2 * dt / sp; const p = path(r.s), q = path(r.s + .001), th = Math.atan2(q[1] - p[1], q[0] - p[0]);
    let dth = Math.atan2(Math.sin(th - r.th), Math.cos(th - r.th)); r.th = th; const d = Math.hypot(p[0] - a[0], p[1] - a[1]) * (1 + gauss() * .05), w = dth + gauss() * .004;
    if (mode) { const h = r.x[2] + w / 2; r.x = [r.x[0] + d * Math.cos(h), r.x[1] + d * Math.sin(h), r.x[2] + w]; const F = [[1, 0, -d * Math.sin(h)], [0, 1, d * Math.cos(h)], [0, 0, 1]]; r.P = mm(mm(F, r.P), tr(F)); const c = .0002; r.P[0][0] += c; r.P[1][1] += c; r.P[2][2] += .00004; }
    r.clock += dt; if (r.clock > .2) { r.clock = 0; const sig = mode === 2 ? .1 : 2.1, z = [p[0] + gauss() * sig, p[1] + gauss() * sig]; r.fix.push(z); if (r.fix.length > 130) r.fix.shift();
      if (mode) { const S = [[r.P[0][0] + sig * sig, r.P[0][1]], [r.P[1][0], r.P[1][1] + sig * sig]], D = S[0][0] * S[1][1] - S[0][1] * S[1][0], Si = [[S[1][1] / D, -S[0][1] / D], [-S[1][0] / D, S[0][0] / D]], K = mm(r.P.map(v => [v[0], v[1]]), Si), y = [z[0] - r.x[0], z[1] - r.x[1]]; r.x = r.x.map((v, i) => v + K[i][0] * y[0] + K[i][1] * y[1]); r.P = r.P.map((v, i) => v.map((c, j) => c - K[i][0] * r.P[0][j] - K[i][1] * r.P[1][j])); } else r.x = [z[0], z[1], 0]; }
    r.tru.push(p); r.est.push([r.x[0], r.x[1]]); if (r.tru.length > 1150) { r.tru.shift(); r.est.shift(); } const e = Math.hypot(p[0] - r.x[0], p[1] - r.x[1]); r.err = Math.sqrt(r.err * r.err * .985 + e * e * .015);
  }
  function drawRover(dt) {
    if (dt) stepRover(dt); const [g, w, h] = fit(ekf), k = Math.min(w / 38, h / 15), X = x => w / 2 + (x - 20) * k, Y = y => h / 2 - (y - 6) * k, r = R0;
    const line = (a, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); };
    g.fillStyle = 'rgba(11,34,48,.55)'; for (const f of r.fix) { g.beginPath(); g.arc(X(f[0]), Y(f[1]), 2.4, 0, 7); g.fill(); }
    line(r.tru, 'rgba(255,255,255,.95)', 7); line(r.est, MAG, 2.5);
    const p = r.tru.at(-1); if (p) { g.save(); g.translate(X(p[0]), Y(p[1])); g.rotate(-r.th); g.fillStyle = INK; g.fillRect(-11, -7, 22, 14); g.fillStyle = MAG; for (const [a, b] of [[-12, -12], [4, -12], [-12, 7], [4, 7]]) g.fillRect(a, b, 9, 5); g.restore(); }
    errOut.textContent = `off by ${r.err >= 1 ? r.err.toFixed(1) + ' m' : Math.round(r.err * 100) + ' cm'}`;
  }
  resetRover(); const warm = () => { for (let i = 0; i < 1100; i++) stepRover(.033); }; warm(); runners.rover = drawRover;
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = +b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(o => o.setAttribute('aria-pressed', o === b)); resetRover(); warm(); wake(); }));

  /* Swarm: each robot steers to its slot relative to where it believes the others are */
  const sw = $('[data-swarm]'); let form = 'diamond', held = -1, bots = null, mouse = [0, 0], wander = 0;
  const FORMS = { diamond: [[0, -1], [1, 0], [0, 1], [-1, 0]], line: [[-1.5, 0], [-.5, 0], [.5, 0], [1.5, 0]], square: [[-.72, -.72], [.72, -.72], [.72, .72], [-.72, .72]] };
  function swarm(dt, now) {
    const [g, w, h] = fit(sw), R = Math.min(w, h) * .23; if (!bots) bots = FORMS.diamond.map(([x, y]) => ({ x: w * .5 + x * R, y: h * .5 + y * R, a: 0 }));
    const F = FORMS[form]; wander += dt; const home = [w * .5 + Math.sin(wander * .5) * w * .07, h * .5 + Math.cos(wander * .37) * h * .06];
    bots.forEach((b, i) => {
      if (i === held) { b.x += (mouse[0] - b.x) * .3; b.y += (mouse[1] - b.y) * .3; return; }
      let tx = 0, ty = 0, n = 0; bots.forEach((o, j) => { if (j === i) return; const q = j === held ? 4 : 1; tx += q * (o.x + (F[i][0] - F[j][0]) * R + gauss() * 1.4); ty += q * (o.y + (F[i][1] - F[j][1]) * R + gauss() * 1.4); n += q; });
      tx /= n; ty /= n; if (held < 0) { tx += (home[0] + F[i][0] * R - b.x) * .35; ty += (home[1] + F[i][1] * R - b.y) * .35; }
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), v = Math.min(d * 2.2, 230) * (dt || 0); if (d > .5) { b.x += dx / d * v; b.y += dy / d * v; if (d > 5) { const t = Math.atan2(dy, dx); b.a += Math.atan2(Math.sin(t - b.a), Math.cos(t - b.a)) * .08; } }
      b.x = clamp(b.x, 30, w - 30); b.y = clamp(b.y, 30, h - 30);
    });
    g.strokeStyle = 'rgba(11,34,48,.12)'; g.lineWidth = 1; g.beginPath(); const s = 44; for (let x = w / 2 % s; x < w; x += s) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = h / 2 % s; y < h; y += s) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
    g.strokeStyle = MAG; g.lineWidth = 1.5; g.beginPath(); bots.forEach((a, i) => bots.forEach((b, j) => { if (j > i) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } })); g.stroke();
    bots.forEach((b, i) => { g.fillStyle = 'rgba(229,0,125,.13)'; g.beginPath(); g.arc(b.x, b.y, 38 + Math.sin(now * 3 + i) * 2, 0, 7); g.fill(); g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = '#0b2230'; g.fillRect(-13, -23, 26, 7); g.fillRect(-13, 16, 26, 7); g.fillStyle = '#17475f'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.fillStyle = '#f4dc97'; g.fillRect(4, -6, 12, 12); g.restore(); });
  }
  runners.swarm = swarm; const pos = e => { const b = sw.getBoundingClientRect(); return [(e.clientX - b.left) * sw.clientWidth / b.width, (e.clientY - b.top) * sw.clientHeight / b.height]; };
  sw.addEventListener('pointerdown', e => { mouse = pos(e); const d = (bots || []).map(b => Math.hypot(b.x - mouse[0], b.y - mouse[1])), i = d.indexOf(Math.min(...d)); if (d[i] < 60) { held = i; sw.setPointerCapture(e.pointerId); e.preventDefault(); } });
  sw.addEventListener('pointermove', e => { mouse = pos(e); sw.style.cursor = held >= 0 ? 'grabbing' : (bots || []).some(b => Math.hypot(b.x - mouse[0], b.y - mouse[1]) < 60) ? 'grab' : ''; });
  for (const t of ['pointerup', 'pointercancel']) sw.addEventListener(t, () => held = -1);
  document.querySelectorAll('[data-form]').forEach(b => b.addEventListener('click', () => { form = b.dataset.form; document.querySelectorAll('[data-form]').forEach(o => o.setAttribute('aria-pressed', o === b)); if (calm) for (let i = 0; i < 120; i++) swarm(.03, 0); }));

  /* Skyscraper: only play the video while it's the project on screen */
  const vid = $('[data-play]'); function video() { if (live === 'skyscraper' && !calm) vid.play().catch(() => { }); else vid.pause(); } addEventListener('scene', video); if (calm) vid.controls = true;

  /* GeoCloak: wipe between photo and importance map */
  const wipe = $('[data-wipe]'), rng = wipe.querySelector('input'); let touched = false; const setW = v => wipe.style.setProperty('--w', v + '%'); rng.addEventListener('input', () => { touched = true; setW(rng.value); }); setW(rng.value);
  runners.geocloak = (dt, now) => { if (!touched && !calm) { const v = 50 + 34 * Math.sin(now * .8); rng.value = v; setW(v); } };

  function once() { showPano(); drawSky(0); drawRover(0); swarm(0, 0); } // so every inset has a picture before it's reached
  once(); document.fonts?.ready.then(once);
})();
