/* Hero: a layered relief of Oʻahu (real elevation + bathymetry) with a live particle filter on top.
   The filter never sees where the cursor is. It only gets the cursor's motion and the height of the
   ground underneath, which is how terrain-relative navigation works on aircraft and planetary landers. */
(() => {
  const root = document.querySelector('[data-chart]');
  if (!root) return;
  const glCanvas = root.querySelector('.chart-gl'), over = root.querySelector('.chart-over');
  const readout = root.querySelector('[data-readout]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 946, H = 704, ASPECT = W / H;
  const BOX = { w: -158.62, e: -157.32, n: 21.92, s: 21.02 };
  const KM = 134.7; // width of the grid on the ground

  const LAYERS = [ // [height in meters, color]
    [-3300, '#07344b'], [-2500, '#0a4059'], [-1800, '#0e4d68'], [-1200, '#135d78'], [-800, '#1a6f89'],
    [-500, '#25839a'], [-280, '#3a9bab'], [-110, '#62b7bd'], [-28, '#9bd6d0'],
    [1, '#fbecc0'], [55, '#f7dc97'], [130, '#f2c670'], [220, '#ecab55'], [330, '#e38f45'],
    [450, '#d6733b'], [590, '#c25a35'], [740, '#a64531'], [900, '#86352f'], [1060, '#64292d'],
  ];
  const STEP = 0.0175, WALL = innerWidth < 700 ? 2 : 3;

  let hgt = null, gl = null, prog, U, dirty = true, intro = calm ? 1 : 0, t0 = 0;
  let dpr = 1, vw = 0, vh = 0, mvp = null, tiltX = 0, tiltY = 0, wantX = 0, wantY = 0, scroll = 0, visible = true;

  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = t => 1 - Math.pow(1 - t, 3);

  async function load() {
    const r = await fetch(root.dataset.chart);
    if (!r.ok) throw new Error('terrain ' + r.status);
    const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const n = W * H, out = new Float32Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = ((buf[i] | buf[n + i] << 8) << 16) >> 16; // stored in quarter meters
      out[i] = d + (x ? out[i - 1] : y ? out[i - W] : 0);
    }
    // Let the sea floor fall away near the border so the model ends in curves, not a cut rectangle.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W * 2 - 1, v = y / H * 2 - 1;
      const r2 = Math.pow(Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(v), 2.6), 1 / 2.6);
      const wob = .035 * Math.sin(5 * Math.atan2(v, u) + 1) + .02 * Math.sin(11 * Math.atan2(v, u));
      const k = clamp((r2 + wob - .66) / .34, 0, 1);
      out[y * W + x] = out[y * W + x] / 4 - 4200 * k * k * (3 - 2 * k);
    }
    return out;
  }

  function height(u, v) {
    const x = clamp(u * W - .5, 0, W - 1.001), y = clamp(v * H - .5, 0, H - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * W + i;
    return (hgt[k] * (1 - a) + hgt[k + 1] * a) * (1 - b) + (hgt[k + W] * (1 - a) + hgt[k + W + 1] * a) * b;
  }
  function lift(h) { // model height of the layer that shows at this elevation
    let k = 0; while (k < LAYERS.length && h > LAYERS[k][0]) k++;
    return k * STEP;
  }

  const VS = `#version 300 es
  in vec2 p; uniform mat4 M; uniform float z; uniform float A; out vec2 uv;
  void main(){ uv = p*.5+.5; uv.y = 1.-uv.y; gl_Position = M*vec4(p.x*A, p.y, z, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D T; uniform float lvl, nxt, top, fade; uniform vec3 col;
  const vec2 S = vec2(${W}.,${H}.);
  float cubic(vec2 p){ // smooth B-spline lookup in four taps
    p = p*S-.5; vec2 i=floor(p), f=p-i, f2=f*f, f3=f2*f;
    vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3;
    vec2 g0=w0+w1, g1=w2+w3, a=(i-.5+w1/g0)/S, b=(i+1.5+w3/g1)/S;
    a+=.5/S*0.; return g0.y*(g0.x*texture(T,a+.5/S*0.+vec2(0.)).r+g1.x*texture(T,vec2(b.x,a.y)).r)
         + g1.y*(g0.x*texture(T,vec2(a.x,b.y)).r+g1.x*texture(T,b).r); }
  void main(){
    float h = cubic(uv), w = max(fwidth(h),.001);
    float a = smoothstep(-.7*w,.7*w,h-lvl);
    if(a<.004) discard;
    vec3 c = col;
    if(top>.5){
      float s=0.; vec2 L=vec2(-.0030,-.0040);
      for(int i=1;i<=4;i++){ float g=texture(T,uv+L*float(i)*.62).r; s+=smoothstep(nxt-6.,nxt+6.,g)*(1.-float(i)*.17); }
      float cover=smoothstep(nxt-1.,nxt+1.,h);
      c*=1.-.17*min(s,2.1)*(1.-cover);
      float rim=1.-smoothstep(0.,2.2*w,h-lvl); c=mix(c,min(c*1.16+.05,vec3(1.)),rim*.55);
    } else c*=.62;
    o=vec4(c*a*fade,a*fade);
  }`;

  function initGL() {
    gl = glCanvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    U = Object.fromEntries(['M', 'z', 'A', 'lvl', 'nxt', 'top', 'fade', 'col'].map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W, H, 0, gl.RED, gl.FLOAT, hgt);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.A, ASPECT);
    return true;
  }

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  function camera() {
    const narrow = vw < 900, a = vw / vh, f = 3.4;
    const pitch = -(.66 - scroll * .42) + tiltY * .07, yaw = -.2 + tiltX * .09 + scroll * .25;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const Rz = new Float32Array([cy, sy, 0, 0, -sy, cy, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const Rx = new Float32Array([1, 0, 0, 0, 0, cp, sp, 0, 0, -sp, cp, 0, 0, 0, 0, 1]);
    const dist = narrow ? 4.4 / Math.min(1, a * 1.18) : 3.55 * Math.max(1, 1.5 / a) - scroll * .5;
    const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -dist, 1]);
    const n = .1, F = 30, Pm = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]);
    const cx = narrow ? 0 : .33, cyy = narrow ? .36 : .02; // where the island sits on screen
    Pm[8] = -cx; Pm[9] = -cyy;
    mvp = mul(Pm, mul(T, mul(Rx, Rz)));
  }
  function project(u, v, z) {
    const x = (u * 2 - 1) * ASPECT, y = 1 - v * 2, m = mvp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * vw, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * vh];
  }
  function unproject(px, py) { // screen to map, by walking onto the layer the point lands on
    let z = 9 * STEP, u = .5, v = .5;
    for (let it = 0; it < 4; it++) {
      const m = mvp, X = px / vw * 2 - 1, Y = 1 - py / vh * 2;
      const a = m[0] - X * m[3], b = m[4] - X * m[7], c = X * (m[11] * z + m[15]) - m[8] * z - m[12];
      const d = m[1] - Y * m[3], e = m[5] - Y * m[7], g = Y * (m[11] * z + m[15]) - m[9] * z - m[13];
      const D = a * e - b * d, x = (c * e - b * g) / D, y = (a * g - c * d) / D;
      u = (x / ASPECT + 1) / 2; v = (1 - y) / 2; if (u < 0 || v < 0 || u > 1 || v > 1) break; z = lift(height(u, v));
    }
    return [u, v];
  }

  function drawModel() {
    gl.viewport(0, 0, glCanvas.width, glCanvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(U.M, false, mvp);
    const N = LAYERS.length;
    for (let k = 0; k < N; k++) {
      const t = clamp(intro * (N * .5 + 6) / 6 - k * .5 / 6 * 1, 0, 1), e = ease(t);
      if (t <= 0) continue;
      const z = (k + 1) * STEP + (1 - e) * .38, c = hex(LAYERS[k][1]);
      gl.uniform1f(U.lvl, LAYERS[k][0]); gl.uniform1f(U.nxt, k + 1 < N && intro > .02 ? LAYERS[k + 1][0] : 9999); gl.uniform1f(U.fade, Math.min(1, t * 2.5)); gl.uniform3fv(U.col, c);
      gl.uniform1f(U.top, 0);
      for (let s = WALL; s > 0; s--) { gl.uniform1f(U.z, z - STEP * s / (WALL + 1)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.uniform1f(U.top, 1); gl.uniform1f(U.z, z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  /* ---- particle filter ---- */
  const N = 1100, P = new Float32Array(N * 2), Q = new Float32Array(N * 2), wt = new Float32Array(N);
  let truth = [.62, .7], last = null, est = [.5, .5], spread = 60, pointer = null, lastMove = -1e9;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  function scatter() { for (let i = 0; i < N; i++) { P[2 * i] = .1 + Math.random() * .8; P[2 * i + 1] = .1 + Math.random() * .8; } }
  function filter(du, dv) {
    const z = height(truth[0], truth[1]), sig = 22 + Math.abs(z) * (z < 0 ? .07 : .06), step = Math.hypot(du, dv);
    let sum = 0;
    for (let i = 0; i < N; i++) {
      P[2 * i] += du + gauss() * (.0010 + step * .16); P[2 * i + 1] += dv + gauss() * (.0014 + step * .2);
      const u = P[2 * i], v = P[2 * i + 1], out = u < .03 || v < .03 || u > .97 || v > .97;
      const e = out ? 9 : (height(u, v) - z) / sig; sum += wt[i] = Math.exp(-.5 * Math.min(e * e, 60) * .16) + 1e-9;
    }
    let c = wt[0] / sum, j = 0; const r = Math.random() / N;
    for (let i = 0; i < N; i++) { const x = r + i / N; while (x > c && j < N - 1) c += wt[++j] / sum; Q[2 * i] = P[2 * j]; Q[2 * i + 1] = P[2 * j + 1]; }
    P.set(Q);
    for (let i = 0; i < 26; i++) { const k = Math.random() * N | 0; const u = .1 + Math.random() * .8, v = .1 + Math.random() * .8; if (height(u, v) > -1600) { P[2 * k] = u; P[2 * k + 1] = v; } } // stay able to recover
    // robust centre: median, then mean of what is near it
    const xs = Array.from({ length: N }, (_, i) => P[2 * i]).sort((a, b) => a - b), ys = Array.from({ length: N }, (_, i) => P[2 * i + 1]).sort((a, b) => a - b);
    est = [xs[N >> 1], ys[N >> 1]];
    const d = Array.from({ length: N }, (_, i) => Math.hypot(P[2 * i] - est[0], (P[2 * i + 1] - est[1]) / ASPECT)).sort((a, b) => a - b);
    spread += (d[N * .6 | 0] * KM - spread) * .12;
  }

  const PLACES = [
    { t: 'Mililani, home', lon: -158.0153, lat: 21.4513, dx: -14, dy: -46, end: 1 },
    { t: 'UH Mānoa', lon: -157.8171, lat: 21.2969, dx: 34, dy: 34 },
    { t: 'Kaʻala, 1,220 m', lon: -158.1434, lat: 21.5069, dx: -30, dy: -64, end: 1 },
  ].map(p => ({ ...p, u: (p.lon - BOX.w) / (BOX.e - BOX.w), v: (BOX.n - p.lat) / (BOX.n - BOX.s) }));
  const SEA = [{ t: 'Kaʻiwi Channel', lon: -157.56, lat: 21.2, s: 19 }, { t: 'Kaʻieʻie Waho', lon: -158.47, lat: 21.50, s: 19 }].map(p => ({ ...p, u: (p.lon - BOX.w) / (BOX.e - BOX.w), v: (BOX.n - p.lat) / (BOX.n - BOX.s) }));

  const ctx = over.getContext('2d');
  function drawOver(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, vw, vh);
    const a = clamp((intro - .75) * 4, 0, 1); if (!a) return;
    const at = p => project(p.u, p.v, lift(height(p.u, p.v)));
    ctx.globalAlpha = a; ctx.textBaseline = 'middle';
    if (vw >= 700) {
      for (const p of SEA) { const [x, y] = at(p); ctx.font = `italic ${p.s}px "Caslon Chart", Georgia, serif`; ctx.fillStyle = 'rgba(232,248,246,.8)'; ctx.textAlign = 'center'; ctx.fillText(p.t, x, y); }
      ctx.font = '600 13px Archivo, sans-serif';
      for (const p of PLACES) {
        const [x, y] = at(p), X = x + p.dx, Y = y + p.dy;
        ctx.strokeStyle = '#0b2230'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y); ctx.stroke();
        ctx.fillStyle = '#0b2230'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
        const w = ctx.measureText(p.t).width + 14, L = p.end ? X - w : X; ctx.fillStyle = '#fff'; ctx.fillRect(L, Y - 11, w, 22); ctx.fillStyle = '#0b2230'; ctx.textAlign = 'left'; ctx.fillText(p.t, L + 7, Y + .5);
      }
    }
    // beliefs
    ctx.fillStyle = '#e5007d'; ctx.globalAlpha = a * .8;
    const r = vw < 700 ? 1.5 : 1.9;
    for (let i = 0; i < N; i++) { const u = P[2 * i], v = P[2 * i + 1]; if (u < .02 || v < .02 || u > .98 || v > .98) continue; const [x, y] = project(u, v, lift(height(u, v))); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
    ctx.globalAlpha = a;
    const [ex, ey] = project(est[0], est[1], lift(height(est[0], est[1]))), [tx, ty] = project(truth[0], truth[1], lift(height(truth[0], truth[1])));
    const R = clamp(spread / KM * vw * .62, 13, 150);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ex, ey, R, R * .8, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.beginPath(); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(ex + p * R, ey + q * R * .8); ctx.lineTo(ex + p * (R + 9), ey + q * (R * .8 + 9)); } ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tx, ty, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#e5007d'; ctx.beginPath(); ctx.arc(tx, ty, 3, 0, 7); ctx.fill();
    const label = `± ${spread < 10 ? spread.toFixed(1) : Math.round(spread)} km`; ctx.font = '700 15px Archivo, sans-serif'; const lw = ctx.measureText(label).width + 16;
    const lx = Math.min(ex + R + 14, vw - lw - 8); ctx.fillStyle = '#e5007d'; ctx.fillRect(lx, ey - 13, lw, 26); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(label, lx + 8, ey + 1);
    if (readout && (now | 0) % 6 === 0) readout.textContent = label;
    ctx.globalAlpha = 1;
  }

  function resize() {
    vw = root.clientWidth; vh = root.clientHeight; dpr = Math.min(devicePixelRatio || 1, vw < 700 ? 2 : 1.75);
    for (const c of [glCanvas, over]) { c.width = vw * dpr; c.height = vh * dpr; }
    camera(); dirty = true;
  }

  let frame = 0, held = [0, 0];
  function tick(now) {
    if (!visible) { raf = 0; return; }
    raf = requestAnimationFrame(tick); frame++;
    if (intro < 1) { t0 ||= now; intro = clamp((now - t0) / 2300, 0, 1); dirty = true; }
    const ax = (wantX - tiltX) * .06, ay = (wantY - tiltY) * .06;
    if (Math.abs(ax) + Math.abs(ay) > .0004) { tiltX += ax; tiltY += ay; dirty = true; }
    const s = clamp(scrollY / vh, 0, 1); if (Math.abs(s - scroll) > .0005) { scroll = s; dirty = true; }
    if (dirty) { camera(); drawModel(); dirty = false; }
    if (intro > .7) {
      if (pointer && now - lastMove < 6000) { const [u, v] = unproject(pointer[0], pointer[1]); if (u > .06 && v > .06 && u < .94 && v < .94) truth = [truth[0] + (u - truth[0]) * .14, truth[1] + (v - truth[1]) * .14]; }
      else { const q = now * .00016; const g = [.5 + .2 * Math.cos(q) + .05 * Math.cos(3.1 * q), .55 + .24 * Math.sin(q * 1.0) + .04 * Math.sin(2.3 * q)]; truth = [truth[0] + (g[0] - truth[0]) * .03, truth[1] + (g[1] - truth[1]) * .03]; }
      if (!last) last = truth;
      const du = truth[0] - last[0], dv = truth[1] - last[1]; last = [...truth];
      if (frame % 2) { filter(du + held[0], dv + held[1]); held = [0, 0]; } else held = [du, dv];
    }
    drawOver(frame);
  }
  let raf = 0; const start = () => { if (!raf && hgt) raf = requestAnimationFrame(tick); };

  load().then(h => {
    hgt = h; if (!initGL()) throw new Error('no webgl2');
    scatter(); resize(); root.classList.add('ready');
    if (calm) { for (let i = 0; i < 90; i++) { const q = i * .012, n = [.5 + .2 * Math.cos(q), .55 + .24 * Math.sin(q)]; const d = [n[0] - truth[0], n[1] - truth[1]]; truth = n; filter(i ? d[0] : 0, i ? d[1] : 0); } drawModel(); drawOver(0); addEventListener('resize', () => { resize(); drawModel(); drawOver(0); }); return; }
    addEventListener('resize', resize);
    root.parentElement.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return; // on touch screens the target flies itself
      const b = root.getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; lastMove = performance.now();
      { wantX = pointer[0] / vw * 2 - 1; wantY = pointer[1] / vh * 2 - 1; }
    }, { passive: true });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(root);
    document.fonts?.ready.then(() => dirty = true); start();
  }).catch(e => { root.classList.add('failed'); console.warn('Relief map unavailable:', e.message); });
})();
