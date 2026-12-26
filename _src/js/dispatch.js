// A toy delivery city for the Autolane section. Random orders, made-up fleet: nearest free vehicle takes the job.
const c = document.querySelector('[data-dispatch]'), g = c.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 9, S = 1, rnd = (s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0) >>> 0) / 4294967296)(11);
const H = Array.from({ length: N * N }, () => { const r = rnd(); return r < .16 ? .04 : .08 + r * r * .62; });
let W, V, U, ox, oy; const size = () => { const b = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = b.width; V = b.height; c.width = W * d; c.height = V * d; g.setTransform(d, 0, 0, d, 0, 0); U = Math.max(W / (N * 1.28), V / (N * .92)); ox = W / 2; oy = V / 2 - N * U * .25 + U * .2; };
const P = (x, y, z = 0) => [ox + (x - y) * U * .866, oy + (x + y) * U * .5 - z * U];
const node = () => [rnd() * (N + 1) | 0, rnd() * (N + 1) | 0];
const cars = Array.from({ length: 13 }, () => { const [x, y] = node(); return { x, y, path: [], job: null, trail: [] }; }), jobs = [];
const route = (a, b, flip) => flip ? [[b[0], a[1]], b] : [[a[0], b[1]], b]; let next = 0, T = 0;
function step(dt) {
  T += dt; if ((next -= dt) < 0 && jobs.length < 12) { next = .35 + rnd() * .5; let a = node(), b = node(); if (a[0] !== b[0] || a[1] !== b[1]) jobs.push({ a, b, t: 0, car: null, got: false }); }
  for (const j of jobs) { j.t += dt; if (!j.car && j.t > .5) { let best = null, d = 1e9; for (const k of cars) if (!k.job) { const e = Math.abs(k.x - j.a[0]) + Math.abs(k.y - j.a[1]); if (e < d) { d = e; best = k; } } if (best) { j.car = best; best.job = j; const at = [Math.round(best.x), Math.round(best.y)]; best.path = [at, ...route(at, j.a, rnd() < .5)]; } } }
  for (const k of cars) { let m = dt * 1.75; while (m > 0 && k.path.length) { const [x, y] = k.path[0], dx = x - k.x, dy = y - k.y, d = Math.abs(dx) + Math.abs(dy); if (d <= m) { k.x = x; k.y = y; m -= d; k.path.shift(); if (!k.path.length && k.job) { const j = k.job; if (!j.got) { j.got = true; k.path = route([k.x, k.y], j.b, rnd() < .5); } else { k.job = null; jobs.splice(jobs.indexOf(j), 1); } } } else { k.x += Math.sign(dx) * Math.min(m, Math.abs(dx)); if (!dx) k.y += Math.sign(dy) * m; m = 0; } }
    k.trail.push([k.x, k.y]); if (k.trail.length > 70) k.trail.shift(); }
}
function poly(p, f) { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
function line(p, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
function draw() {
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, W, V); g.lineJoin = g.lineCap = 'round';
  for (let i = -6; i <= N + 6; i++) { line([P(i, -6), P(i, N + 6)], '#1b1d23', U * .3); line([P(-6, i), P(N + 6, i)], '#1b1d23', U * .3); }
  for (const k of cars) for (let i = 1; i < k.trail.length; i++) line([P(...k.trail[i - 1]), P(...k.trail[i])], `rgba(${k.job?.got ? '255,120,70' : '255,255,255'},${i / k.trail.length * .5})`, 3.5);
  const items = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) items.push([x + y + 1, () => { const h = H[x * N + y], a = .19, b = .81, X = x, Y = y; poly([P(X + a, Y + b), P(X + b, Y + b), P(X + b, Y + b, h), P(X + a, Y + b, h)], '#262a33'); poly([P(X + b, Y + a), P(X + b, Y + b), P(X + b, Y + b, h), P(X + b, Y + a, h)], '#191b21'); poly([P(X + a, Y + a, h), P(X + b, Y + a, h), P(X + b, Y + b, h), P(X + a, Y + b, h)], h < .1 ? '#1c2a22' : '#3d424e'); }]);
  for (const k of cars) items.push([k.x + k.y + .02, () => { const [x, y] = P(k.x, k.y, .07); g.shadowColor = k.job?.got ? '#ff4f1f' : '#fff'; g.shadowBlur = 16; g.fillStyle = k.job?.got ? '#ff4f1f' : '#fff'; g.beginPath(); g.arc(x, y, U * .085, 0, 7); g.fill(); g.shadowBlur = 0; }]);
  items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
  for (const j of jobs) if (j.car) { const k = j.car; line([[k.x, k.y], ...k.path].map(p => P(...p)), j.got ? 'rgba(255,99,51,.9)' : 'rgba(255,255,255,.4)', 2.5); }
  for (const j of jobs) { const q = j.got ? j.b : j.a, [x, y] = P(...q), h = U * .75 * Math.min(1, j.t * 3), r = (T * .9 + j.t) % 1; g.strokeStyle = `rgba(255,79,31,${1 - r})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * U * .5, r * U * .29, 0, 0, 7); g.stroke(); line([[x, y], [x, y - h]], '#ff4f1f', 2); g.fillStyle = '#ff4f1f'; g.fillRect(x - U * .1, y - h - U * .1, U * .2, U * .2); }
}
size(); for (let i = 0; i < 700; i++) step(1 / 60); draw(); new ResizeObserver(() => { size(); draw(); }).observe(c.parentElement);
let on = false, last = 0; const tick = n => { if (!on || document.hidden) { last = 0; return; } step(Math.min(.05, last ? (n - last) / 1000 : .016)); last = n; draw(); requestAnimationFrame(tick); };
if (!calm) { new IntersectionObserver(([e]) => { const w = on; on = e.isIntersecting; if (on && !w) requestAnimationFrame(tick); }).observe(c); document.addEventListener('visibilitychange', () => { if (!document.hidden && on) requestAnimationFrame(tick); }); }
