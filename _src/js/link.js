// One spacecraft message, shown at every layer at once and lined up in time: tone, bits, SLIP bytes, CCSDS packet, value.
// The bytes are really encoded: a CCSDS space packet header, then SLIP framing with escapes. The voltages are invented.
const el = document.querySelector('[data-link]'), cv = el && el.querySelector('canvas'), g = cv && cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (g) {
  const APID = 100, volts = i => 7.92 + .22 * Math.sin(i * .5) + .07 * Math.sin(i * 1.7), hex = b => b.toString(16).toUpperCase().padStart(2, '0'), cache = new Map();
  // frame i -> bytes with the field each belongs to
  const frame = i => { if (cache.has(i)) return cache.get(i); const n = i & 0x3fff, v = Math.round(volts(i) * 1000), raw = [[APID >> 8 & 7, 0], [APID & 255, 0], [0xC0 | n >> 8, 1], [n & 255, 1], [0, 2], [1, 2], [v >> 8, 3], [v & 255, 3]], out = [[0xC0, -1]]; for (const [b, f] of raw) { if (b === 0xC0) out.push([0xDB, f, 1], [0xDC, f, 1]); else if (b === 0xDB) out.push([0xDB, f, 1], [0xDD, f, 1]); else out.push([b, f]); } out.push([0xC0, -1]); const names = [`APID ${APID}`, `Packet ${n}`, 'Length 2', `${(v / 1000).toFixed(2)} V`], fr = { out, names, v: v / 1000, n }; cache.set(i, fr); if (cache.size > 200) cache.delete(cache.keys().next().value); return fr; };
  let W, H, D, on = false, x = 0, last = 0, list = [], first = 400; // list: [{i, x0 (bytes from stream start)}]
  const LEN = [], at = i => { while (LEN.length <= i) LEN.push(LEN.length ? LEN.at(-1) + frame(first + LEN.length - 1).out.length : 0); return LEN[i]; };
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = el.clientWidth; H = el.clientHeight; cv.width = W * D; cv.height = H * D; draw(); };
  const col = (a, r, gr, b) => `rgba(${r},${gr},${b},${a})`;
  function draw() {
    if (!W) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); const bw = Math.max(74, Math.min(112, W / 14)), b1 = bw / 8, R = H / 5, top = 34, h = R - top - 14, fs = Math.max(13, Math.min(19, bw * .2)); g.textBaseline = 'middle'; g.textAlign = 'center';
    const L = Math.floor(x), v0 = x - 1, v1 = x + W / bw + 1, X = b => (b - x) * bw, edge = k => W * (.965 - k * .1); // each layer is decoded a little later than the one above
    const clip = (k, f) => { g.save(); g.beginPath(); g.rect(0, k * R, edge(k), R); g.clip(); f(k * R + top); g.restore(); };
    let i0 = 0; while (at(i0 + 1) < v0) i0++; const vis = []; for (let i = i0; at(i) < v1; i++) vis.push([frame(first + i), at(i), i]);
    const bits = []; for (const [f, s0] of vis) f.out.forEach(([b], j) => { for (let k = 0; k < 8; k++) bits.push([s0 + j + k / 8, b >> (7 - k) & 1]); });
    // 1 tone: two frequencies, phase continuous
    { const y = top + h / 2, gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#5b7bff'); gr.addColorStop(.55, '#c05a9a'); gr.addColorStop(1, '#ff8a45'); g.strokeStyle = gr; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); let ph = 0, go = false; for (const [p, b] of bits) { const n = 14; for (let k = 0; k < n; k++) { const xx = X(p + k / n / 8); if (xx > -20 && xx < W + 20) { const q = Math.sin(ph) * h * .44 * (.86 + .14 * Math.sin(xx * .013 + x)); go ? g.lineTo(xx, y - q) : g.moveTo(xx, y - q); go = true; } ph += (b ? 2 : 1) * 2 * Math.PI / n; } } g.stroke(); }
    // 2 bits
    clip(1, y => { g.strokeStyle = '#8fa4ff'; g.lineWidth = 1.7; g.beginPath(); let py = null; for (const [p, b] of bits) { const xx = X(p), yy = y + (b ? h * .08 : h * .58); if (py === null) g.moveTo(xx, yy); else if (yy !== py) { g.lineTo(xx, py); g.lineTo(xx, yy); } g.lineTo(xx + b1, yy); py = yy; } g.stroke(); if (b1 > 8.5) { g.font = `400 ${Math.min(13, b1 * 1.05)}px Switzer,sans-serif`; g.fillStyle = 'rgba(190,198,230,.72)'; for (const [p, b] of bits) g.fillText(b, X(p) + b1 / 2, y + h * .86); } });
    // 3 bytes
    clip(2, y => { g.font = `500 ${fs}px Switzer,sans-serif`; for (const [f, s0] of vis) f.out.forEach(([b, k, esc], j) => { const xx = X(s0 + j), end = k < 0; g.fillStyle = end ? '#ff5a24' : esc ? 'rgba(214,68,110,.5)' : 'rgba(92,112,255,.2)'; g.fillRect(xx + 1.5, y, bw - 3, h); g.fillStyle = '#fff'; g.fillText(hex(b), xx + bw / 2, y + h / 2 + 1); }); });
    // 4 packet fields
    clip(3, y => { const pal = ['rgba(74,96,232,.42)', 'rgba(112,82,214,.42)', 'rgba(160,70,170,.4)', 'rgba(255,106,46,.95)']; for (const [f, s0] of vis) for (let k = 0; k < 4; k++) { const a = f.out.findIndex(o => o[1] === k), n = f.out.filter(o => o[1] === k).length, xx = X(s0 + a), w = n * bw; g.fillStyle = pal[k]; g.fillRect(xx + 1.5, y, w - 3, h); g.fillStyle = '#fff'; g.font = `500 ${k === 3 ? fs * 1.28 : fs}px Switzer,sans-serif`; g.fillText(f.names[k], xx + w / 2, y + h / 2 + 1); } });
    // 5 value: every decoded packet adds a point, older ones slide left
    clip(4, y => { const Y = v => y + h * (1 - (v - 7.56) / .74), e = edge(4), pos = x + e / bw, gap = Math.max(58, W / 17); let c = 0; const end = i => at(i) + frame(first + i).out.length - 1; while (end(c + 1) < pos) c++; const s = c + (pos - end(c)) / (end(c + 1) - end(c)), P = []; for (let i = c; i > c - W / gap - 3; i--) P.push([e - 46 - (s - i) * gap, Y(frame(first + i).v), frame(first + i)]);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (const v of [7.7, 7.9, 8.1]) { g.beginPath(); g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); g.stroke(); } const path = () => { g.beginPath(); P.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); }; const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, 'rgba(255,110,50,.34)'); f.addColorStop(1, 'rgba(255,110,50,0)'); path(); g.lineTo(P.at(-1)[0], y + h); g.lineTo(P[0][0], y + h); g.fillStyle = f; g.fill(); path(); g.strokeStyle = '#ff7a3c'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#fff'; for (const [a, b] of P) { g.beginPath(); g.arc(a, b, 2.6, 0, 7); g.fill(); }
      const [a, b, q] = P[0], r = g.createRadialGradient(a, b, 0, a, b, 40), k = Math.max(.25, 1 - (s - c) * 3); r.addColorStop(0, col(.75 * k, 255, 122, 60)); r.addColorStop(1, 'rgba(255,122,60,0)'); g.fillStyle = r; g.fillRect(a - 40, b - 40, 80, 80); g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); g.font = `500 ${fs * 1.28}px Switzer,sans-serif`; g.fillText(q.v.toFixed(2) + ' V', a, b + (b < y + h * .5 ? 28 : -26)); });
    // decode fronts
    for (let k = 1; k < 5; k++) { const e = edge(k), y = k * R + top, r = g.createLinearGradient(e - 90, 0, e, 0); r.addColorStop(0, 'rgba(140,165,255,0)'); r.addColorStop(1, 'rgba(140,165,255,.2)'); g.fillStyle = r; g.fillRect(e - 90, y - 8, 90, h + 16); g.fillStyle = '#dfe6ff'; g.fillRect(e - 1, y - 8, 1.5, h + 16); }
  }
  const tick = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; x += dt * 1.25; draw(); requestAnimationFrame(tick); };
  x = 262; document.fonts?.ready.then(() => draw()); new ResizeObserver(size).observe(el);
  if (!calm) new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; requestAnimationFrame(t => { last = t; tick(t); }); } else if (!e.isIntersecting) on = false; }).observe(el);
}
