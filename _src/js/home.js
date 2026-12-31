// Home: one continuous shot through four cameras. Into the rover's stereo camera and out over the Earth, into the satellite's
// telescope and out in the workshop, into the arm's wrist camera and out on the street, which turns from one city into the next.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { stage, scrub, track, beats, texture, clamp, lerp, smooth, reduced, coarse, small } from './kit.js';
import { area } from './lux.js';
import { makeMars, H } from './mars.js';
import { makeRover } from './rovermodel.js';
import { makeEarth, makeStars, makeCubeSat, satScans, orbitEnv } from './earth.js';
import { makeArm } from './armmodel.js';
import { hdr, dome, light, scan, skin, wrap, scatter } from './photo.js';
import D from './build.json';
import route from './route.json';

const host = document.querySelector('[data-forge]');

const V3 = THREE.Vector3, PI = Math.PI, FOV = 30, TONE = 1.05;
// Where each dive into a lens starts, and where the picture inside it has filled the screen
const DIVE = [[.255, .335], [.485, .562], [.705, .785]];
const seeded = q => () => (q = (q * 16807) % 2147483647) / 2147483647;

// ---- The lens: shows the next world inside a round piece of glass, and undistorts as it grows to fill the frame
class Portal extends Pass {
  constructor() {
    super(); this.on = false; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: coarse ? 2 : 4 });
    this.u = { A: { value: null }, B: { value: this.rt.texture }, c: { value: new THREE.Vector2(.5, .5) }, R: { value: 0 }, F: { value: 1 }, asp: { value: 1 }, k: { value: 0 } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D A,B;uniform vec2 c;uniform float R,F,asp,k;varying vec2 v;
      vec3 b(vec2 q,float s){vec2 u=q*F*s;u.x/=asp;u+=.5;u=1.-abs(1.-mod(u,2.));return min(textureLod(B,u,0.).rgb,40.);}
      void main(){vec3 a=textureLod(A,v,0.).rgb;vec2 q=(v-c)*vec2(asp,1.)/R;float d=length(q),w=max(fwidth(d),.002),m=clamp(R/F,0.,1.),g=1.-smoothstep(.55,1.,m);
        if(d>1.22){gl_FragColor=vec4(a,1.);return;}
        float s=max(m,.5*min(asp,1.)/F)*(1.-g*.34*(1.-d*d)),ca=g*.022*d*d;vec3 e=vec3(b(q,s*(1.-ca)).r,b(q,s).g,b(q,s*(1.+ca)).b);
        e*=mix(1.,1.-.93*smoothstep(.62,1.,d),g);                                        // darkens towards the barrel
        float n1=smoothstep(.09,0.,abs(length(q-vec2(-.16,.2))-.74))*smoothstep(.1,.9,dot(normalize(q+1e-4),vec2(-.6,.8)));
        float n2=smoothstep(.2,0.,length((q-vec2(.36,-.42))*vec2(1.,1.5)));
        e+=g*(vec3(.62,.72,1.)*n1*.22+vec3(.5,.28,.72)*n2*.07);                          // coated glass
        vec3 ring=mix(vec3(.004),vec3(.05,.052,.058)*(.6+.9*max(0.,dot(normalize(q),vec2(-.5,.86)))),smoothstep(.03,.0,abs(d-1.1)));
        vec3 col=mix(e,ring,smoothstep(1.-w,1.+w,d)*step(.0001,g));float in_=mix(1.,smoothstep(1.2+w,1.2-w,d),g);
        gl_FragColor=vec4(mix(a,col,k*in_),1.);}` }));
  }
  setSize(w, h) { this.rt.setSize(Math.round(w * .85), Math.round(h * .85)); }
  render(r, out, inp) { this.u.A.value = inp.texture; r.setRenderTarget(this.renderToScreen ? null : out); this.q.render(r); }
}

// Camera on a sphere around a point
const orbit = (cam, at, az, el, d) => cam.position.set(at.x + Math.sin(az) * Math.cos(el) * d, at.y + Math.sin(el) * d, at.z + Math.cos(az) * Math.cos(el) * d);

// ---------- 1. Mars ----------
async function mars(r) {
  const sc = new THREE.Scene(), wh = { value: [0, 1, 2, 3].map(() => new V3(0, -99, 0)) }, sunD = new V3(.36, .27, -.8).normalize();
  const m = await makeMars(r, sc, { wheels: wh, sunD }), { sun, hz } = m; sc.fog = new THREE.Fog(hz.clone(), 14, 118); area(sun, .7); sc.environmentIntensity = 1.05; sun.intensity = 5;
  const R = seeded(4243), Z = 0, X0 = -5, lane = (x, z) => Math.abs(z - Z) < .62 && x > -14 && x < 6.5, view = (x, z) => { const a = Math.atan2(x, z), d = Math.hypot(x, z); return d < 7 && a > .55 && a < 1.9; };
  const put = (n, k0, k1, pw, d0, d1, sink) => { const L = []; for (let t = 0; t < n * 6 && L.length < n; t++) { const a = R() * 6.283, d = lerp(d0, d1, Math.sqrt(R())), x = Math.cos(a) * d, z = Math.sin(a) * d, k = k0 + Math.pow(R(), pw) * (k1 - k0); if (lane(x, z) || (k > .1 && view(x, z)) || (k > .1 && Math.abs(z) < 1.5 + k && x > -9 && x < 6)) continue; L.push({ p: [x, H(x, z) + k * sink, z], r: [(R() - .5) * .3, R() * 6.3, (R() - .5) * .3], s: k, v: [.8 + R() * .5, .75 + R() * .5, .8 + R() * .5] }); } return L; };
  const half = coarse ? .5 : 1; m.big.forEach(q => sc.add(scatter([q], put(12, .4, 1.5, 1.6, 4, 40, .1)))); m.mid.forEach(q => sc.add(scatter([q], put(90 * half, .08, .42, 2.6, 1.4, 30, .16)))); m.small.forEach(q => { sc.add(scatter([q], put(330 * half, .02, .1, 3, .5, 16, .18))); sc.add(scatter([q], put(560 * half, .008, .035, 3, .4, 6, .2), { cast: false })); });
  const rover = makeRover({ scans: m.scans }); sc.add(rover.group); const wp = rover.wheels.map(() => new V3()); wh.value = wp;
  // tyre tracks behind it
  const tk = { at: { value: 0 } }; for (const s of [-1, 1]) { const n = 700, pos = new Float32Array(n * 6), a = new Float32Array(n * 4), ix = []; for (let i = 0; i < n; i++) { const x = -26 + i / (n - 1) * 32; for (const e of [0, 1]) { const z = Z + s * rover.track + (e - .5) * .15; pos.set([x, H(x, z) + .012, z], (i * 2 + e) * 3); a.set([x, e], (i * 2 + e) * 2); } if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: tk, vertexShader: 'attribute vec2 a;varying vec2 v;varying float d;void main(){v=a;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float at;varying vec2 v;varying float d;void main(){if(v.x>at)discard;float x=abs(v.y-.5)*2.,l=fract(v.x/.044),w=fwidth(v.x/.044);float lug=smoothstep(0.,.12+w,l)*smoothstep(.42+w,.3,l);lug=mix(lug,.35,smoothstep(.3,1.,w));float e=smoothstep(1.,.86,x),lip=smoothstep(.8,.92,x)*e;gl_FragColor=vec4(mix(vec3(.075,.026,.012),vec3(.42,.2,.11),lip),e*(.34+.4*lug*(1.-lip))*smoothstep(at,at-.1,v.x)*smoothstep(24.,7.,d));}' })); o.frustumCulled = false; sc.add(o); }
  // dust lifted by the wheels and by the wind
  const nD = coarse ? 50 : 130, dq = [...Array(nD)].map(() => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 9, m: 1, k: 1 })), dP = new Float32Array(nD * 3), dA = new Float32Array(nD * 2), dG = new THREE.BufferGeometry(); dG.setAttribute('position', new THREE.BufferAttribute(dP, 3)); dG.setAttribute('a', new THREE.BufferAttribute(dA, 2)); const dU = { px: { value: 1 } };
  const dust = new THREE.Points(dG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: dU, vertexShader: 'attribute vec2 a;uniform float px;varying float o,sd;void main(){sd=fract(float(gl_VertexID)*.618);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;o=a.x*smoothstep(.5,1.8,-v.z);gl_PointSize=min(px*a.y/-v.z,900.);}', fragmentShader: 'varying float o,sd;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float d=length(gl_PointCoord-.5)*2.;vec2 q=gl_PointCoord*3.+sd*40.,i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float w=mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y),e=max(0.,1.-d-w*.45);gl_FragColor=vec4(.74,.45,.29,o*e*e*1.6);}' })); dust.frustumCulled = false; sc.add(dust); let dI = 0, acc = 0, prev = null, go = reduced || window.__cap ? 1 : 0;
  const puff = (x, z, k, v) => { const d = dq[dI++ % nD]; d.x = x; d.z = z; d.y = H(x, z) + .03; d.vx = -.25 * v + (Math.random() - .5) * .2 - .12; d.vz = (Math.random() - .5) * .25 + .1; d.vy = .08 + Math.random() * .2; d.l = 0; d.m = 1.6 + Math.random() * 2; d.k = k; };
  const a = new V3(), fw = new V3(), rt = new V3(), up = new V3(), m4 = new THREE.Matrix4(), T = new V3(), sway = track([[0, 0], [1, 0]]);
  const C = { az: track([[0, .82], [.12, .98], [.255, 1.2], [.34, 1.42]]), el: track([[0, .055], [.12, .1], [.255, .12], [.34, .08]]), d: track([[0, 5], [.12, 4.1], [.255, 2.3], [.34, 1.7]]), y: track([[0, .62], [.12, .58], [.255, .5]]) };
  const lensO = new THREE.Object3D(); lensO.position.set(.0225, 0, .06); rover.head.add(lensO);
  return {
    sc, look: { ao: { r: .3, k: 1 }, a: .0045 }, areas: [sun], moving: [{ o: rover.group, r: 1.15, c: [0, .6, 0], floor: .06 }], r: .0095, axis: new V3(1, 0, 0), lensO, size: (h, px) => { dU.px.value = h * px * 1.4; },
    step(p, t, dt, cam, e) {
      go = Math.min(1, go + dt / 8); const x = X0 + 3.6 * (1 - Math.pow(1 - go, 2.2)) + 1.4 * smooth(0, .2, p);
      const B = rover.base, W = rover.track, hw = (u, z) => H(x + u, Z + z), rf = hw(B, W), rb = hw(-B, W), lf = hw(B, -W), lb = hw(-B, -W), sr = Math.atan2(rf - rb, B * 2), sl = Math.atan2(lf - lb, B * 2), pi = (sr + sl) / 2; a.set(x, (rf + rb + lf + lb) / 4 - .008, Z); fw.set(1, Math.tan(pi), 0).normalize(); rt.set(0, (rf + rb - lf - lb) / (4 * W), 1).normalize(); up.crossVectors(rt, fw).normalize(); rt.crossVectors(fw, up); m4.makeBasis(fw, up, rt); rover.group.quaternion.setFromRotationMatrix(m4); rover.group.position.copy(a); rover.rockers[1].rotation.z = sr - pi; rover.rockers[-1].rotation.z = sl - pi;
      const mv = prev === null ? 0 : x - prev; prev = x; for (const w of rover.wheels) w.rotation.z -= w.userData.dir * mv / rover.R; const calm = 1 - smooth(.2, .26, p); rover.head.rotation.y = (Math.sin(t * .5) * .3 + .12) * calm; const w = Math.sin(t * .6) * .02 * calm; rover.pose(w * 2 + .5 * smooth(.12, .25, p), 2.3 + w, -2.66 - w * .5, .3, 0); rover.group.updateMatrixWorld(true); rover.wheels.forEach((q, i) => q.getWorldPosition(wp[i])); tk.at.value = x - B;
      acc = Math.min(3, acc + Math.abs(mv) * 26 + dt * 2.4); while (acc > 1) { acc--; if (Math.random() < .45 && Math.abs(mv) > 1e-4) { const k = wp[Math.random() * 4 | 0]; puff(k.x, k.z, 1, 1); } else puff(x + (Math.random() - .5) * 9, (Math.random() - .5) * 9, 2.6, .8); }
      dq.forEach((d, i) => { d.l += dt; const q = d.l / d.m; if (q < 1) { d.x += d.vx * dt * d.k; d.y += d.vy * dt; d.z += d.vz * dt; d.vy *= 1 - dt * .9; } dP.set([d.x, d.y, d.z], i * 3); dA.set([q < 1 ? (d.k > 1 ? .05 : .13) * Math.sin(Math.min(1, q * 4) * 1.57) * (1 - q) : 0, (.16 + q * .8) * d.k], i * 2); }); dG.attributes.position.needsUpdate = dG.attributes.a.needsUpdate = true;
      sun.position.copy(a).addScaledVector(sunD, 18); sun.target.position.copy(a);
      T.copy(a); T.y += C.y(p); T.x += .1; orbit(cam, T, C.az(p) + e.x * .16 + (reduced ? 0 : Math.sin(t * .1) * .03), C.el(p) + e.y * .05, C.d(p) * (e.wide ? 1 : 1.5)); cam.position.y = Math.max(cam.position.y, H(cam.position.x, cam.position.z) + .22); return T;
    }
  };
}

// ---------- 2. Orbit ----------
async function space(r) {
  const [earth, stars, scans] = await Promise.all([makeEarth(), makeStars(), satScans()]), sc = new THREE.Scene(), K = .004; sc.background = new THREE.Color(0); sc.add(stars, earth.group);
  const sunD = earth.sun.set(.66, .5, .42).normalize(), home = new V3(.05, 1.02, 1.0), T = new V3(), q = new THREE.Quaternion();
  const sun = new THREE.DirectionalLight(0xfff3e2, 4.2), shine = new THREE.DirectionalLight(0xa9c2ea, .8); sun.position.copy(sunD).multiplyScalar(5); shine.position.set(-.2, -3, .6); sc.add(sun, shine); sc.environment = orbitEnv(r, sunD.clone(), home.clone().negate().normalize()); sc.environmentIntensity = 1.5;
  const sat = makeCubeSat({ scans }), rig = new THREE.Group(); rig.add(sat.group); rig.scale.setScalar(K); rig.position.copy(home); sc.add(rig); earth.globe.rotation.y = 1;
  const lensO = new THREE.Object3D(); lensO.position.set(0, 1, .645); sat.group.add(lensO);
  const C = { az: track([[.25, .75], [.4, .42], [.5, .2], [.57, .1]]), el: track([[.25, .55], [.4, .42], [.57, .3]]), d: track([[.25, 34], [.335, 21], [.485, 12.5], [.57, 10]]), dep: track([[.27, 0], [.4, 1]]) };
  return {
    sc, look: { ao: { r: .16 * K, k: .9 }, a: 0 }, areas: [], moving: [{ o: rig, r: 6 * K }], r: .285 * K, axis: new V3(0, 0, 1), lensO, near: .02,
    step(p, t, dt, cam, e) {
      earth.globe.rotation.y += dt * .0045; earth.drift.value += dt * .0003; sat.deploy(C.dep(p));
      const calm = 1 - smooth(.46, .5, p); rig.rotation.set(.16 + Math.sin(t * .23) * .03 * calm, .38 - .5 * smooth(.3, .5, p) + Math.sin(t * .17) * .04 * calm, -.3 + .16 * smooth(.3, .5, p)); rig.updateMatrixWorld(true);
      T.copy(home); orbit(cam, T, C.az(p) + e.x * .12, C.el(p) + e.y * .08, C.d(p) * K * (e.wide ? 1 : 1.55)); return T;
    }
  };
}

// ---------- 3. Workshop ----------
async function shop(r) {
  const [gltf, raw, room, TB, PL, PT, CO] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/model/ur5e.glb'), fetch('/assets/model/build.bin').then(x => x.arrayBuffer()), hdr('shop'), scan('table'), scan('ply'), scan('paint'), scan('concrete')]);
  const bin = new Int16Array(raw), { N, F, TW, H: BH } = D, SQ = 16 * N, joints = (i, out) => { const a = clamp(Math.floor(i), 0, SQ + F - 1), b = Math.min(a + 1, SQ + F - 1), t = clamp(i - a); for (let k = 0; k < 6; k++) out[k] = lerp(bin[a * 6 + k], bin[b * 6 + k], t) / 5000; return out; };
  const sc = new THREE.Scene(), bg = new THREE.Color(0x101114), TURN = .02; sc.background = bg; sc.fog = new THREE.Fog(bg, 2.4, 7);
  sc.environment = light(r, room, { turn: TURN, boxes: [{ p: [-6, 7, 4], s: [6, 4], k: 9, c: 0xffefd9 }, { p: [8, 5, 1], s: [1.6, 8], k: 7, c: 0xe3eeff }] }); sc.environmentIntensity = .5; sc.add(dome(room, { R: 5.5, turn: TURN, gain: .34, blur: .028, grade: 'c=c/(1.+c*.55);c*=vec3(1.04,.98,.9)*mix(.45,1.,smoothstep(-.5,.15,n.y));' }));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6); key.position.set(-1.1, 1.9, 1.25); key.target.position.set(.3, .2, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0002; key.shadow.normalBias = .002; Object.assign(key.shadow.camera, { left: -.75, right: .85, top: .85, bottom: -.75, near: .5, far: 4.5 }); area(key, 3.2); sc.add(key, key.target); const rim = new THREE.DirectionalLight(0xcfe0ff, 1.1); rim.position.set(1.5, 1, -1.5); sc.add(rim);
  const world = new THREE.Group(); world.rotation.x = -PI / 2; sc.add(world); const M = THREE.MeshPhysicalMaterial, rb = (w, h, d, q = .003) => new RoundedBoxGeometry(w, h, d, 4, q), add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; world.add(o); return o; };
  add(rb(1.9, 1.3, .045, .004), skin(TB, { rep: [1.5, 1.05], bump: 1.1, rough: .9, color: 0xd9cdc2, specularIntensity: .7 }), .33, .02, -.0225).castShadow = false;
  add(rb(.24, .24, .012), wrap(new M({ color: 0x9a9da1, metalness: 1, roughness: .42 }), PT, { scale: 5, bump: .3, colour: 0, dirt: 'float z0=fbz(p.xy*30.);diffuseColor.rgb*=.75+.35*z0;dRough=(z0-.5)*.35;' }), 0, 0, .006); for (const [x, y] of [[.1, .1], [-.1, .1], [.1, -.1], [-.1, -.1]]) add(new THREE.CylinderGeometry(.0075, .0075, .008, 6), new M({ color: 0x24262a, metalness: .9, roughness: .4 }), x, y, .015).rotation.x = PI / 2;
  const { arm, links, fing, tip, cg } = makeArm(gltf, D, world, { paint: PT, concrete: CO }), wood = [0xb02a20, 0x1f8048].map(c => skin(PL, { rep: [.55, .3], color: new THREE.Color(c).multiplyScalar(2.5), bump: .8, rough: .85, clearcoat: .12, clearcoatRoughness: .5 })), geo = rb(.075, .025, .014, .0012), blocks = D.blk.map(b => add(geo, wood[b[3]]));
  const J = [], set = j => { links.forEach((l, k) => l.rotation.z = j[k]); arm.updateMatrixWorld(true); }, tmp = new THREE.Matrix4(); sc.updateMatrixWorld(true); const inv = world.matrixWorld.clone().invert(), at = (i, u) => i * N + u * (N - 1);
  const grip = D.blk.map((b, i) => { set(joints(at(i, .39), J)); tmp.multiplyMatrices(inv, tip.matrixWorld).invert(); const m = new THREE.Matrix4().makeRotationZ(b[2]); m.setPosition(b[0], b[1], BH / 2); return tmp.clone().multiply(m); });
  const lensO = new THREE.Object3D(); lensO.position.set(.012, 0, .0145); cg.add(lensO);
  // The pose in which the arm turns its wrist camera to face you, solved from where the camera should be and which way it should look
  const from = joints(at(11, .95), []), LOOK = (() => { const goal = new V3(.4, .4, .2), dir = new V3(.36, .1, .93).normalize(), P = new V3(), A = new V3(), B = new V3(), cost = j => { set(j); lensO.getWorldPosition(P); A.setFromMatrixColumn(cg.matrixWorld, 2); B.setFromMatrixColumn(cg.matrixWorld, 0); return P.distanceToSquared(goal) * 14 + A.distanceToSquared(dir) + B.y * B.y * .3 + j.reduce((s, v, i) => s + (v - from[i]) ** 2, 0) * .004; }; let b = [...from], c = cost(b), st = .4; while (st > .0008) { let hit = 0; for (let k = 0; k < 6; k++) for (const s of [st, -st]) { const n = [...b]; n[k] += s; const e = cost(n); if (e < c) { b = n; c = e; hit = 1; } } if (!hit) st *= .6; } return b; })();
  const qz = (o, y) => o.quaternion.setFromAxisAngle(new V3(0, 0, 1), y), carry = new THREE.Matrix4(), sv = new V3(), T = new V3(), tp = new V3(), L = track([[.48, 7.2], [.7, 11.95]]);
  const C = { az: track([[.48, 1.15], [.6, .72], [.705, .5], [.79, .36]]), el: track([[.48, .5], [.6, .26], [.705, .16], [.79, .1]]), d: track([[.48, 1.75], [.58, 1.35], [.705, 1.15], [.79, .8]]) };
  return {
    sc, look: { ao: { r: .07, k: 1 }, a: .009 }, areas: [key], moving: [], r: .0085, axis: new V3(0, 0, 1), lensO,
    step(p, t, dt, cam, e) {
      const i = L(p), n = Math.min(15, Math.floor(i)), u = Math.min(1, i - n), f = smooth(.675, .735, p); joints(at(n, u), J); if (f > 0) for (let k = 0; k < 6; k++) J[k] = lerp(J[k], LOOK[k], f); set(J);
      const open = u < .37 || u > .88 ? .01625 : u < .41 ? lerp(.01625, .0125, (u - .37) / .04) : u < .84 ? .0125 : lerp(.0125, .01625, (u - .84) / .04); fing.forEach(g => g.g.position.x = g.k * open);
      blocks.forEach((o, k) => { const b = D.blk[k], q = D.slots[k]; if (k > n || (k === n && u < .39)) { o.position.set(b[0], b[1], BH / 2); qz(o, b[2]); } else if (k < n || u > .84) { o.position.set(q[0], q[1], q[2]); qz(o, q[3]); } else { carry.multiplyMatrices(inv, tip.matrixWorld).multiply(grip[k]); carry.decompose(o.position, o.quaternion, sv); } });
      tip.getWorldPosition(tp); T.set(.36, .2, .04).lerp(tp, .22); orbit(cam, T, C.az(p) + e.x * .14 + (reduced ? 0 : Math.sin(t * .18) * .03), C.el(p) + e.y * .05, C.d(p) * (e.wide ? 1 : 1.35)); return T;
    }
  };
}

// ---------- 4. Street: two photo spheres joined along a soft seam, as in WorldWalk ----------
async function street(r) {
  const tx = await Promise.all([0, 1].map(i => texture(`/assets/pano/sfkyo-${i}${small ? '-2k' : ''}.webp`, { aniso: 16 }))), RAD = PI / 180, f = route.fit[0]; tx.forEach(t => { t.wrapS = THREE.RepeatWrapping; });
  const cv = new THREE.DataTexture(new Uint8Array(f.curve), 1, 128, THREE.RedFormat); cv.magFilter = cv.minFilter = THREE.LinearFilter; cv.needsUpdate = true;
  // The photographs already carry their own tone curve, so undo the one the frame is about to go through
  const I = new THREE.Matrix3().set(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777).invert(), O = new THREE.Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602).invert();
  const u = { A: { value: tx[0] }, B: { value: tx[1] }, curve: { value: cv }, oA: { value: route.off[0] * RAD }, oB: { value: route.off[1] * RAD }, gA: { value: new V3(...f.a) }, gB: { value: new V3(...f.b) }, seam: { value: route.seams[0] * RAD }, yaw: { value: 0 }, I: { value: I }, O: { value: O }, E: { value: TONE } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D A,B,curve;uniform float oA,oB,yaw,seam,E;uniform vec3 gA,gB;uniform mat3 I,O;varying vec3 d;const float PI=3.14159265;const float BL=.5236;
    vec2 P(float lon,float lat){return vec2(fract(lon/(2.*PI)+.5),lat/PI+.5);}float X(float p,float w){float t=clamp(p/max(w,1e-5)+.5,0.,1.);return t*t*(3.-2.*t);}
    vec3 un(vec3 c){c=O*min(c,.955);vec3 a=1.-.983729*c,b=.0245786-.432951*c,k=-(.000090537+.238081*c);c=(-b+sqrt(max(b*b-4.*a*k,0.)))/(2.*a);return max(I*c,0.)*.6/E;}
    void main(){vec3 n=normalize(d);float az=mod(atan(n.x,-n.z)-yaw+PI,2.*PI)-PI,lat=asin(clamp(n.y,-1.,1.)),lon=yaw+az,past=lon-seam-(texture2D(curve,vec2(.5,lat/PI+.5)).r*2.-1.)*.31416;
      vec3 ga=mix(vec3(1.),gA,1.-smoothstep(0.,1.309,-past)),gb=mix(vec3(1.),gB,1.-smoothstep(0.,1.309,past)),col;vec2 ua=P(lon+oA,lat),ub=P(lon+oB,lat);
      if(past<-BL*.5)col=textureLod(A,ua,0.).rgb*ga;else if(past>BL*.5)col=textureLod(B,ub,0.).rgb*gb;else{vec3 a=textureLod(A,ua,0.).rgb*ga,b=textureLod(B,ub,0.).rgb*gb;col=vec3(0.);for(int i=0;i<5;i++){vec3 an=textureLod(A,ua,float(i+1)).rgb*ga,bn=textureLod(B,ub,float(i+1)).rgb*gb;col+=mix(a-an,b-bn,X(past,BL*exp2(.7*float(i-5))));a=an;b=bn;}col+=mix(a,b,X(past,BL));}
      gl_FragColor=vec4(un(clamp(col,0.,1.)),1.);}` })); const sc = new THREE.Scene(); sc.add(m); m.frustumCulled = false;
  const T = new V3(), yaw = track([[.7, 38], [.82, 56], [1, 150]]);
  return { sc, fov: 58, look: { ao: { r: .1, k: 0 }, a: 0 }, areas: [], moving: [], step(p, t, dt, cam, e) { const y = (yaw(p) + e.x * 14 + (reduced ? 0 : Math.sin(t * .12) * 1.5)) * RAD; u.yaw.value = y; cam.position.set(0, 0, 0); const a = .03 - e.y * .12; return T.set(Math.sin(y) * Math.cos(a), Math.sin(a), -Math.cos(y) * Math.cos(a)); } };
}

async function boot() {
  const s = stage(host, { shadows: 'soft', bloom: [.2, .55, .95], tone: TONE }), r = s.r, make = [mars, space, shop, street], W = [await mars(r)];
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 260), camB = cam.clone(), look3 = { ao: { r: .3, k: 1 }, dof: { f: 3, a: 0, m: .012 }, finish: { grain: .014, vig: .28, con: 1.08 } }, portal = new Portal(), comp = s.compose(W[0].sc, cam, look3), rp = comp.passes[0]; comp.insertPass(portal, comp.passes.indexOf(s.bloom)); portal.enabled = false;
  s.onSize.push((w, h) => { portal.u.asp.value = w / h; portal.u.F.value = .5 * Math.hypot(w / h, 1); for (const o of W) o.size?.(h, r.getPixelRatio()); }); s.size(true);
  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec); let mx = 0, my = 0; const e = { x: 0, y: 0, wide: true }; addEventListener('pointermove', v => { mx = v.clientX / innerWidth - .5; my = v.clientY / innerHeight - .5; }, { passive: true });
  const L = new V3(), n = new V3(), v = new V3(), d0 = new V3(), tgt = new V3(); let cur = -1;
  // Place a camera in world i: its own move, then the dive along the axis of its lens
  function shoot(i, p, t, dt, c) {
    const w = W[i], T = w.step(p, t, dt, c, e), asp = s.w / s.h, tan = Math.tan(FOV * PI / 360) * (e.wide ? 1 : 1.42); tgt.copy(T); let off = e.wide ? 1 : 1, dist = c.position.distanceTo(T); c.fov = w.fov ? (e.wide ? w.fov : 74) : Math.atan(tan) * 360 / PI; c.far = i === 0 ? 260 : i === 1 ? 60 : 24;
    if (w.lensO && p > DIVE[i][0]) { const q = clamp((p - DIVE[i][0]) / (DIVE[i][1] - DIVE[i][0])), k = Math.pow(q, 1.35); w.lensO.getWorldPosition(L); n.copy(w.axis).transformDirection(w.lensO.matrixWorld); d0.copy(c.position).sub(L); const a = d0.length(), z = w.lensR * .5 / tan / (.5 * Math.hypot(asp, 1)) * .97; dist = Math.exp(lerp(Math.log(a), Math.log(z), k)); d0.normalize().lerp(n, smooth(0, .62, q)).normalize(); c.position.copy(L).addScaledVector(d0, dist); tgt.lerp(L, smooth(0, .42, q)); off *= 1 - smooth(0, .6, q); }
    c.near = clamp(dist * .2, i === 1 ? .0002 : .001, i === 0 ? .1 : .02); c.aspect = asp; c.up.set(0, 1, 0); c.lookAt(tgt); if (w.fov) off = 0; c.setViewOffset(s.w, s.h, e.wide ? -s.w * .15 * off : 0, e.wide ? 0 : s.h * .12 * off, s.w, s.h); c.updateMatrixWorld(); return dist;
  }
  const ready = o => { o.lensR = o.r; o.size?.(s.h, r.getPixelRatio()); return o; }; ready(W[0]);
  async function more() { for (let i = 1; i < make.length; i++) { const w = ready(await make[i](r)); if (!window.__cap) { const c = cam.clone(); w.step(DIVE[i - 1][0], 0, 0, c, e); await r.compileAsync(w.sc, c); const rt = new THREE.WebGLRenderTarget(32, 18); r.setRenderTarget(rt); r.render(w.sc, c); r.setRenderTarget(null); rt.dispose(); } W.push(w); } }
  if (window.__cap) await more();
  s.go((dt, t) => {
    const real = prog(dt), p = Math.min(real, W.length < 4 ? DIVE[W.length - 1][0] : 1); e.x += (mx - e.x) * dt * 2.5; e.y += (my - e.y) * dt * 2.5; e.wide = s.w / s.h > 1.1;
    let i = 0; while (i < 3 && p >= DIVE[i][1]) i++; const w = W[i];
    if (i !== cur) { cur = i; rp.scene = w.sc; s.areas = w.areas; for (const m of w.moving) m.w = null; s.moving = w.moving; look3.ao.r = w.look.ao.r; if (s.taa) s.taa.fresh = true; }
    const dist = shoot(i, p, t, dt, cam), into = i ? smooth(DIVE[i - 1][1], DIVE[i - 1][1] + .03, p) : 1, dive = i < 3 ? smooth(DIVE[i][0], DIVE[i][0] + .03, p) : 0; s.look.ao.r = w.look.ao.r; s.look.ao.k = w.look.ao.k * into; look3.dof.f = dist; look3.dof.a = w.look.a * into * (1 - dive);
    s.bloom.strength = lerp(.2, .03, smooth(DIVE[2][0], DIVE[2][0] + .03, p));
    // the next world, seen through the glass
    portal.enabled = i < 3 && p > DIVE[i][0]; if (portal.enabled) {
      w.lensO.getWorldPosition(v); const z = v.distanceTo(cam.position); v.project(cam); const R = w.lensR / z * .5 / Math.tan(cam.fov * PI / 360), U = portal.u; U.c.value.set(v.x * .5 + .5, v.y * .5 + .5); U.R.value = R; U.k.value = smooth(.012, .05, R); if (U.k.value > 0) { shoot(i + 1, p, t, dt, camB); r.setRenderTarget(portal.rt); r.clear(); r.render(W[i + 1].sc, camB); r.setRenderTarget(null); } else portal.enabled = false;
    }
    say(real);
  });
  if (!window.__cap) more().catch(x => console.warn(x));
}

if (host) boot().catch(e => { console.warn('3D unavailable', e); host.classList.add('nogl'); });
