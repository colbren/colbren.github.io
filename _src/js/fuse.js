// Research: how a robot finds itself indoors. One simulated lap, seen three ways: radio only, motion sensor only, and both through a Kalman filter.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hdr, light, scan } from './photo.js';
import { makeBot } from './botmodel.js';
import { makeBench } from './bench.js';
import { stage, scrub, track, beats, clamp, lerp, smooth, reduced } from './kit.js';

// ---- The lap, in meters. Same sensors as the paper: ultra-wideband at 10 Hz, accelerometer at 50 Hz.
const TAU = Math.PI * 2, N = 1500, DT = .02, A0 = 2.2;
const path = u => { const a = A0 + u * TAU; return [.64 * Math.cos(a) + .05 * Math.cos(2 * a), .37 * Math.sin(a) + .07 * Math.sin(2 * a + .6)]; };
function lap() {
  let q = 77; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, G = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(TAU * R());
  const T = [], imu = [], ekf = [], fix = [], P = i => path(i / N), acc = i => { const a = P(i - 1), b = P(i), c = P(i + 1); return [(a[0] - 2 * b[0] + c[0]) / DT / DT, (a[1] - 2 * b[1] + c[1]) / DT / DT]; };
  const v0 = [(P(1)[0] - P(-1)[0]) / 2 / DT, (P(1)[1] - P(-1)[1]) / 2 / DT]; let I = [...P(0), ...v0], X = [...P(0), ...v0], C = [[4e-4, 0, 0, 0], [0, 4e-4, 0, 0], [0, 0, 1e-4, 0], [0, 0, 0, 1e-4]];
  const F = [[1, 0, DT, 0], [0, 1, 0, DT], [0, 0, 1, 0], [0, 0, 0, 1]], mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))), tr = A => A[0].map((_, j) => A.map(r => r[j])), qa = .008, ra = .034 ** 2;
  for (let i = 0; i <= N; i++) {
    const p = P(i); T.push(p); imu.push([I[0], I[1]]); ekf.push([X[0], X[1]]);
    // what the accelerometer reports: noise, a small constant bias, and a heading that slowly slips
    const a = acc(i), h = .05 * i / N + .008, m = [a[0] * Math.cos(h) - a[1] * Math.sin(h) - .00125 + G() * .02, a[0] * Math.sin(h) + a[1] * Math.cos(h) + .0009 + G() * .02];
    const step = S => [S[0] + S[2] * DT + m[0] * DT * DT / 2, S[1] + S[3] * DT + m[1] * DT * DT / 2, S[2] + m[0] * DT, S[3] + m[1] * DT]; I = step(I); X = step(X);
    C = mul(mul(F, C), tr(F)); for (const k of [0, 1]) { C[k][k] += qa * qa * DT ** 4 / 4; C[k + 2][k + 2] += qa * qa * DT * DT; C[k][k + 2] += qa * qa * DT ** 3 / 2; C[k + 2][k] += qa * qa * DT ** 3 / 2; }
    if (i % 5 === 0) { const n = P(i + 1), z = [n[0] + G() * .034, n[1] + G() * .034]; fix.push({ t: i / N, p: z });
      for (const k of [0, 1]) { const s = C[k][k] + ra, K = C.map(r => r[k] / s), e = z[k] - X[k]; X = X.map((v, j) => v + K[j] * e); const row = [...C[k]]; C = C.map((r, a) => r.map((v, b) => v - K[a] * row[b])); } }
  }
  return { T, imu, ekf, fix };
}

const host = document.querySelector('[data-fuse]');
if (host) boot().catch(e => { console.warn(e); host.classList.add('nogl'); });
async function boot() {
  const D = lap(), at = (L, u) => { const f = clamp(u) * N, i = Math.min(N - 1, f | 0), k = f - i; return [lerp(L[i][0], L[i + 1][0], k), lerp(L[i][1], L[i + 1][1], k)]; };
  const s = stage(host, { shadows: 'soft', bloom: [.22, .5, .95], tone: 1.05 }), r = s.r, lab = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .01, 30);
  const look3 = { ao: { r: .03, k: 1 }, dof: { f: 1, a: .012, m: .011 }, finish: { grain: .007, vig: .2, con: 1.08 } }; s.compose(lab, cam, look3); s.onSize.push((w, h) => { cam.aspect = w / h; cam.fov = w / h < .9 ? 46 : 32; cam.updateProjectionMatrix(); });
  const [photo, floor] = await Promise.all([hdr('lab'), scan('floor')]), TURN = .12, room = light(r, photo, { turn: TURN, boxes: [{ p: [-5, 6, 3], s: [5, 3.4], k: 11, c: 0xfff1de }, { p: [7, 4, -1], s: [1.4, 7], k: 9, c: 0xd8e7ff }] }); lab.environment = room; lab.environmentIntensity = 1.05;
  const B = makeBench(s, lab, cam, room, 1.05, { photo, turn: TURN, floor }), M = THREE.MeshPhysicalMaterial;

  const bot = makeBot({ tower: true }), twin = bot.group.clone(true); lab.add(bot.group); B.mirror.add(twin); twin.traverse(o => { if (o.isMesh) o.castShadow = false; });
  s.moving = [{ get o() { return bot.group; }, r: .11, c: [0, .07, 0], floor: .002 }];
  // Where the robot believes it is: the same robot as a hologram
  const holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: 0 }, c: { value: new THREE.Color(.32, .6, 1.6) } }, vertexShader: 'varying vec3 n,e;varying float y;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-normalize(m.xyz);y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float o;uniform vec3 c;varying vec3 n,e;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(c*(.13+f*.62)*(.78+.22*sin(y*900.)),o);}' });
  const ghost = bot.group.clone(true); ghost.traverse(o => { if (o.isMesh) { o.material = holo; o.castShadow = o.receiveShadow = false; } }); ghost.renderOrder = 6; lab.add(ghost);

  // Four radio anchors on stands
  const white = new M({ color: 0xeceae4, roughness: .45, clearcoat: .2 }), dark = new M({ color: 0x121316, roughness: .5, metalness: .4 }), AN = [[-.92, -.6], [.92, -.6], [.92, .6], [-1.34, .52]], AH = .2;
  const anchor = () => { const g = new THREE.Group(), add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; }, rb = (w, h, d, q) => new RoundedBoxGeometry(w, h, d, 3, q);
    add(new THREE.CylinderGeometry(.042, .046, .006, 48), dark, 0, .003, 0); add(new THREE.CylinderGeometry(.0035, .0035, AH - .03, 20), dark, 0, AH / 2 - .012, 0); add(rb(.034, .068, .0125, .004), white, 0, AH, 0); add(rb(.034, .016, .0175, .004), white, 0, AH - .027, .0025); add(new THREE.CylinderGeometry(.0013, .0013, .0006, 16), dark, .0095, AH + .017, .0064, Math.PI / 2); add(new THREE.CylinderGeometry(.0013, .0013, .0006, 16), dark, .0095, AH + .011, .0064, Math.PI / 2);
    add(new THREE.BoxGeometry(.0036, .0062, .0005), new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 1.9, .6) }), .0095, AH + .003, .0064).castShadow = false; return g; };
  AN.forEach(([x, z]) => { const g = anchor(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); lab.add(g); const m = g.clone(true); B.mirror.add(m); });

  // Ribbons drawn on the bench, revealed up to u
  const ribbon = (L, w, color, dash = 0) => { const n = L.length, P = new Float32Array(n * 6), K = new Float32Array(n * 6), ix = []; let len = 0; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 6)], b = L[Math.min(n - 1, i + 6)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1; if (i) len += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); for (const k of [0, 1]) { const e = k ? 1 : -1; P.set([L[i][0] - dz / d * w * e, 0, L[i][1] + dx / d * w * e], (i * 2 + k) * 3); K.set([i / (n - 1), e, len], (i * 2 + k) * 3); } if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { u: { value: 0 }, o: { value: 1 }, c: { value: new THREE.Color(...color) }, dash: { value: dash } }, vertexShader: 'attribute vec3 k;varying vec3 q;void main(){q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float u,o,dash;uniform vec3 c;varying vec3 q;void main(){if(q.x>u)discard;float a=abs(q.y),core=1.-smoothstep(.22,.36,a),halo=exp(-a*a*5.)*.16;if(dash>0.)core*=smoothstep(.0,.12,abs(fract(q.z/dash)-.5)-.2);float head=exp(-max(0.,(u-q.x))*46.)*step(.0001,u)*step(u,.9995);gl_FragColor=vec4(c*(core+halo)*(1.+head*1.6),o);}' });
    const o = new THREE.Mesh(g, m); o.position.y = .0016; o.renderOrder = 4; o.frustumCulled = false; lab.add(o); return m.uniforms; };
  const line = { true: ribbon(D.T, .0062, [.5, .52, .56], .034), imu: ribbon(D.imu, .012, [.26, .52, 1.5]), ekf: ribbon(D.ekf, .012, [1.9, .5, .13]) };
  // Radio fixes
  const dg = new THREE.InstancedBufferGeometry(); { const c = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2); dg.index = c.index; dg.setAttribute('position', c.attributes.position); const I = new Float32Array(D.fix.length * 3); D.fix.forEach((f, i) => I.set([f.p[0], f.p[1], f.t], i * 3)); dg.setAttribute('at', new THREE.InstancedBufferAttribute(I, 3)); dg.instanceCount = D.fix.length; }
  const dots = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u: { value: 0 }, o: { value: 1 } }, vertexShader: 'attribute vec3 at;uniform float u;varying vec2 q;varying float h;void main(){float a=u-at.z;h=exp(-max(a,0.)*60.);float s=a<0.?0.:.0062*(1.+h*1.5)*smoothstep(0.,.004,a);q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*s*1.7+vec3(at.x,.0022,at.y),1.);}', fragmentShader: 'uniform float o;varying vec2 q;varying float h;void main(){float d=length(q)*1.7,a=(1.-smoothstep(.82,1.,d))+exp(-d*d*1.8)*.2;gl_FragColor=vec4(vec3(1.25,.92,.42)*(.72+h*2.2)*a,o);}' });
  const dotm = new THREE.Mesh(dg, dots); dotm.frustumCulled = false; dotm.renderOrder = 5; lab.add(dotm);
  // Pulses from the anchors, and the 10 cm circle around the robot
  const pulse = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, o: { value: 0 }, w: { value: 0 }, b: { value: new THREE.Vector2() }, a: { value: AN.map(p => new THREE.Vector2(...p)) } }, vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,o,w;uniform vec2 b,a[4];varying vec2 v;void main(){float s=0.;for(int i=0;i<4;i++){float d=length(v-a[i]),D=length(b-a[i]),f=fract(t*.42+float(i)*.25),r=f*D,k=smoothstep(0.,.08,f)*(1.-smoothstep(.9,1.,f));s+=(exp(-pow((d-r)/.0042,2.))*.55+exp(-pow((d-r+.03)/.035,2.))*step(d,r)*.06)*k*smoothstep(.5,.97,dot(normalize(v-a[i]),normalize(b-a[i])));}float q=length(v-b),c=exp(-pow((q-.1)/.0011,2.))*.75+step(q,.1)*.022;gl_FragColor=vec4(vec3(1.05,.8,.42)*s*o*.62+vec3(.8,.85,.95)*c*w,1.);}' })); pulse.position.y = .0012; pulse.renderOrder = 3; lab.add(pulse);

  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec), tags = [...sec.querySelectorAll('[data-tag]')], out = Object.fromEntries([...sec.querySelectorAll('[data-err]')].map(e => [e.dataset.err, e]));
  const err = (L, u) => { const a = at(L, u), b = at(D.T, u); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const K = { near: track([[0, 1], [.14, 1], [.27, 0], [1, 0]]), az: track([[0, .72], [.14, .35], [.3, .2], [.68, -.1], [1, .3]]), d: track([[.27, 2.35], [.68, 2.45], [.86, 2.3], [1, 1.55]]), e: track([[.27, .82], [.68, .95], [1, .5]]), in: track([[.88, 0], [1, .8]]) };
  const pin = { uwb: [.004, .1, .004], imu: [.006, .1375, -.0145] }, v = new THREE.Vector3(), look = new THREE.Vector3(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), l1 = new THREE.Vector3(); let mx = 0, my = 0, ex = 0, ey = 0, was = null; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const seg = (a, b, p) => clamp((p - a) / (b - a));
  s.go((dt, t) => {
    const p = prog(dt); ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3;
    const u1 = seg(.2, .43, p), u2 = seg(.47, .68, p), u3 = seg(.72, .97, p), U = u1 + u2 + u3, u = p < .455 ? u1 : p < .7 ? u2 : u3, w = at(D.T, u), a = path(u - .002), b = path(u + .002), th = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (const g of [bot.group, twin]) { g.position.set(w[0], 0, w[1]); g.rotation.y = th; } if (was !== null) for (const g of bot.wheels) g.rotation.z -= (U - was) * 3.3 / .023; was = U;
    // what the robot believes in lap two
    const g = at(D.imu, u2), go = smooth(.47, .5, p) * (1 - smooth(.7, .73, p)); ghost.visible = go > .01; ghost.position.set(g[0], .0005, g[1]); ghost.rotation.y = th + .05 * u2; holo.uniforms.o.value = go;
    line.true.u.value = p > .455 ? 1 : u1; line.true.o.value = .5 * smooth(.19, .22, p); line.imu.u.value = u2; line.imu.o.value = smooth(.46, .48, p) * lerp(1, .3, smooth(.7, .76, p)); line.ekf.u.value = u3; line.ekf.o.value = smooth(.71, .73, p);
    dots.uniforms.u.value = p > .455 ? 2 : u1 + (u1 ? 1e-4 : -1); dots.uniforms.o.value = lerp(1, .26, smooth(.45, .5, p)) * lerp(1, 1.35, smooth(.72, .76, p));
    pulse.material.uniforms.t.value = reduced ? .3 : t; pulse.material.uniforms.b.value.set(w[0], w[1]); pulse.material.uniforms.o.value = smooth(.16, .24, p) * (1 - .8 * smooth(.44, .5, p)) + .25 * smooth(.7, .76, p); pulse.material.uniforms.w.value = smooth(.45, .5, p);
    if (out.imu) out.imu.textContent = Math.round(err(D.imu, u2) * 100);

    const wide = s.w / s.h > 1.1, n = K.near(p), az = K.az(p) + ex * .16 + (reduced ? 0 : Math.sin(t * .13) * .03), far = K.d(p) * (wide ? 1 : 1.72), el = K.e(p) - ey * .06;
    // close on the tower first, then up and back to see the whole lap
    const face = Math.PI / 2 + th + az - .18, nd = wide ? .44 : .6; c1.set(w[0] + Math.sin(face) * nd, .135 - ey * .03, w[1] + Math.cos(face) * nd); l1.set(w[0], .082, w[1]); const f = K.in(p); look.set(w[0] * f, .01, w[1] * f); c0.set(look.x + Math.sin(az) * Math.cos(el) * far, Math.sin(el) * far, look.z + Math.cos(az) * Math.cos(el) * far);
    const m = n * n * (3 - 2 * n); cam.position.lerpVectors(c0, c1, m); look.lerp(l1, Math.pow(m, .55)); cam.lookAt(look); cam.setViewOffset(s.w, s.h, wide ? -s.w * lerp(lerp(.175, .13, smooth(.74, .82, p)), .17, m) : 0, wide ? s.h * lerp(-.02, 0, m) : s.h * lerp(.13, .16, m), s.w, s.h); cam.updateMatrixWorld();
    lab.environmentIntensity = lerp(.42, .36, m); B.key.intensity = lerp(3.6, 2.5, m); B.back.intensity = lerp(1.4, .35, m);
    look3.dof.f = cam.position.distanceTo(look); look3.dof.a = lerp(.0025, .0065, m);
    for (const e of tags) { v.set(...pin[e.dataset.tag]).applyMatrix4(bot.group.matrixWorld).project(cam); e.style.opacity = smooth(.02, .06, p + (reduced ? 1 : 0) * .1) * (1 - smooth(.13, .17, p)); e.style.transform = `translate(${(v.x * .5 + .5) * s.w}px,${(-v.y * .5 + .5) * s.h}px)`; }
    say(p);
  });
}
