// Skyscraper: a UR arm rebuilds the 16-block tower as you scroll. Joint angles were solved offline and are only played back here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stage, scrub, track, beats, clamp, lerp, reduced, smooth } from './kit.js';
import { area } from './lux.js';
import { hdr, dome, light, scan, skin, wrap } from './photo.js';
import { makeArm } from './armmodel.js';
import D from './build.json';

const host = document.querySelector('[data-arm]');
if (host) boot().catch(e => { console.warn(e); host.classList.add('nogl'); });

async function boot() {
  const s = stage(host, { shadows: 'soft', bloom: [.1, .5, .95], tone: 1.06 }), r = s.r;
  const [gltf, raw, room, TB, PL, PT, CO] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/model/ur5e.glb'), fetch('/assets/model/build.bin').then(x => x.arrayBuffer()), hdr('shop'), scan('table'), scan('ply'), scan('paint'), scan('concrete')]);
  const bin = new Int16Array(raw), { N, F, TL, TW, H } = D, SQ = 16 * N, nq = (SQ + F) * 6;
  const joints = (i, out) => { const a = clamp(Math.floor(i), 0, SQ + F - 1), b = Math.min(a + 1, SQ + F - 1), t = clamp(i - a); for (let k = 0; k < 6; k++) out[k] = lerp(bin[a * 6 + k], bin[b * 6 + k], t) / 5000; return out; };

  const sc = new THREE.Scene(), bg = new THREE.Color(0x101114); sc.background = bg; sc.fog = new THREE.Fog(bg, 2.4, 7);
  // a machine shop, photographed in HDR: it lights the scene and stands behind it, out of focus
  const TURN = .02; sc.environment = light(r, room, { turn: TURN, boxes: [{ p: [-6, 7, 4], s: [6, 4], k: 9, c: 0xffefd9 }, { p: [8, 5, 1], s: [1.6, 8], k: 7, c: 0xe3eeff }] }); sc.environmentIntensity = .62;
  const cam = new THREE.PerspectiveCamera(30, 1, .01, 20); const look3 = { ao: { r: .07, k: 1 }, dof: { f: 1, a: .01, m: .012 }, finish: { grain: .007, vig: .2, con: 1.1 } }; s.compose(sc, cam, look3); s.onSize.push((w, h) => { cam.aspect = w / h; cam.fov = w / h < .9 ? 44 : 30; cam.updateProjectionMatrix(); });
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6); key.position.set(-1.1, 1.9, 1.25); key.target.position.set(.3, .2, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0002; key.shadow.normalBias = .002;
  Object.assign(key.shadow.camera, { left: -.75, right: .85, top: .85, bottom: -.75, near: .5, far: 4.5 }); area(key, 3.2); s.areas = [key]; sc.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 1.1); rim.position.set(1.5, 1, -1.5); sc.add(rim);
  const world = new THREE.Group(); world.rotation.x = -Math.PI / 2; sc.add(world); // robot frame is z-up
  const rb0 = (w, h, d, q) => new RoundedBoxGeometry(w, h, d, 4, q), M = THREE.MeshPhysicalMaterial, add = (g, m, x = 0, y = 0, z = 0, to = world) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const floor = add(rb0(1.9, 1.3, .045, .004), skin(TB, { rep: [1.9, 1.3], bump: .75, rough: .8, color: new THREE.Color(1.6, 1.96, 2.25), specularIntensity: .8, clearcoat: .22, clearcoatRoughness: .32 }), .33, .02, -.0225); floor.castShadow = false;
  // the room beyond the bench, far enough back to fall out of focus
  const plateM = wrap(new M({ color: 0x9a9da1, metalness: 1, roughness: .42 }), PT, { scale: 5, bump: .3, colour: 0, dirt: 'float z0=fbz(p.xy*30.);diffuseColor.rgb*=.75+.35*z0;dRough=(z0-.5)*.35;' }); add(rb0(.24, .24, .012, .003), plateM, 0, 0, .006); for (const [x, y] of [[.1, .1], [-.1, .1], [.1, -.1], [-.1, -.1]]) { const b = add(new THREE.CylinderGeometry(.0075, .0075, .008, 6), new M({ color: 0x24262a, metalness: .9, roughness: .4 }), x, y, .015); b.rotation.x = Math.PI / 2; }
  const back = dome(room, { R: 5.5, turn: TURN, gain: .62, blur: .04, grade: 'c=c/(1.+c*.6);c=mix(vec3(dot(c,vec3(.33))),c,.72);c*=vec3(.93,.98,1.06)*mix(.55,1.,smoothstep(-.5,.15,n.y));' }); sc.add(back);
  const tape = new M({ color: 0x6d3bd1, roughness: .7 }); for (const a of [0, Math.PI / 2]) { const t = add(new THREE.PlaneGeometry(.15, .018), tape, TW[0], TW[1], .0006); t.rotation.z = a + Math.PI / 4; t.castShadow = false; }

  const { arm, links, fing, tip, cg, mats, T } = makeArm(gltf, D, world, { paint: PT, concrete: CO }), rb = (w, h, d, q = .003) => new RoundedBoxGeometry(w, h, d, 3, q);
  // What the camera sees
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.17, .27, 4, 1, true), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float o;varying vec2 v;void main(){float e=abs(fract(v.x*4.)-.5)*2.;gl_FragColor=vec4(vec3(1.,.34,.12)*(.05+.5*pow(e,24.)+.6*smoothstep(.03,.0,v.y))*mix(.35,1.,v.y)*o,1.);}' })); cone.rotation.set(-Math.PI / 2, Math.PI / 4, 0); cone.scale.set(1, 1, .72); cone.position.z = .15; cg.add(cone);
  const line = new THREE.LineBasicMaterial({ color: 0xff4f1f, transparent: true, opacity: 0 }); const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.081, .031, .017)), line); world.add(box);

  const wood = [0xb02a20, 0x1f8048].map(c => skin(PL, { rep: [.55, .3], tint: 0xffffff, color: new THREE.Color(c).multiplyScalar(2.5), bump: .8, rough: .85, clearcoat: .12, clearcoatRoughness: .5 })), geo = rb(.075, .025, .014, .0012);
  const blocks = D.blk.map((b, i) => add(geo, wood[b[3]]));
  // what the robot knows: an outline on every block it has found, and the tower it plans to build
  const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(.0762, .0262, .0152)), seenM = [], planM = []; D.blk.forEach((b, i) => { const m = new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, .5, .16), transparent: true, opacity: 0, depthWrite: false }), l = new THREE.LineSegments(eg, m); l.position.set(b[0], b[1], H / 2); l.rotation.z = b[2]; world.add(l); seenM.push(l); const q = D.slots[i], n = new THREE.Mesh(new THREE.BoxGeometry(.0745, .0245, .0136), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .3, .09), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })), e = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: new THREE.Color(1.8, .6, .2), transparent: true, opacity: 0, depthWrite: false })); n.position.set(q[0], q[1], q[2]); n.rotation.z = q[3]; n.add(e); world.add(n); planM.push([n, e]); });
  const qz = (o, y) => o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), y), carry = new THREE.Matrix4(), tmp = new THREE.Matrix4(), J = [];
  // Grip offsets: where each block sits in the gripper at the moment it closes
  function pose(i) { joints(i, J); links.forEach((l, k) => l.rotation.z = J[k]); arm.updateMatrixWorld(true); }
  sc.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(world.matrixWorld).invert();
  const grip = D.blk.map((b, i) => { pose(i * N + .39 * (N - 1)); tmp.multiplyMatrices(inv, tip.matrixWorld).invert(); const m = new THREE.Matrix4().makeRotationZ(b[2]); m.setPosition(b[0], b[1], H / 2); return tmp.clone().multiply(m); });
  const bp = (f, k) => nq + (f * 16 + k) * 7, qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec), count = document.querySelector('[data-count]'); let mx = 0, my = 0, ex = 0, ey = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  // progress -> sample index. One block slowly, fifteen quickly, then the push.
  const time = p => { if (p < .1) return 0; if (p < .44) { const a = (p - .1) / .34, K = [[0, 0], [.18, .2], [.36, .26], [.52, .375], [.66, .43], [.88, .78], [1, 1]]; let i = 1; while (i < K.length - 1 && a > K[i][0]) i++; const [x0, y0] = K[i - 1], [x1, y1] = K[i]; return lerp(y0, y1, clamp((a - x0) / (x1 - x0))) * (N - 1); } if (p < .76) { const a = (p - .44) / .32; return N - 1 + Math.pow(a, 1.12) * (15 * N); } return SQ - 1 + clamp((p - .79) / .17) * (F - 1); };
  // camera: azimuth, height, distance, how tightly it follows the gripper
  const wide = s.w / s.h > 1.1, C = { az: track([[0, .62], [.1, .4], [.2, .2], [.3, .28], [.36, .5], [.44, .9], [.6, 1.9], [.76, 2.5], [.86, 2.3], [1, 1.5]]), h: track([[0, .62], [.1, .55], [.2, .34], [.29, .07], [.35, .14], [.44, .34], [.6, .3], [.76, .17], [.86, .16], [1, .4]]), d: track([[0, 2.05], [.1, 1.75], [.2, 1.2], [.28, .4], [.34, .46], [.44, .95], [.6, .88], [.76, .66], [.86, .78], [1, 1.05]]), fol: track([[0, 0], [.12, .25], [.2, .8], [.28, 1], [.36, 1], [.46, 0], [1, 0]]) };
  const cen = track([[0, [.12, .42, -.02]], [.1, [.25, .3, -.05]], [.44, [.36, .15, .08]], [.6, [.45, .07, .15]], [.76, [TW[0], .06, -TW[1]]], [1, [TW[0], .03, -TW[1] - .02]]]), look = new THREE.Vector3(), tp = new THREE.Vector3();
  s.go((dt, t) => {
    const p = prog(dt), i = time(p), sweep = i > SQ - 1; pose(i); ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3;
    const n = Math.min(15, Math.floor(i / N)), u = sweep ? 1 : (i - n * N) / (N - 1);
    const open = sweep ? .008 : u < .37 || u > .88 ? .01625 : u < .41 ? lerp(.01625, .0125, (u - .37) / .04) : u < .84 ? .0125 : lerp(.0125, .01625, (u - .84) / .04); fing.forEach(f => f.g.position.x = f.k * open);
    if (sweep) { const f = i - (SQ - 1), a = Math.min(F - 1, Math.floor(f)), b = Math.min(F - 1, a + 1), w = clamp(f - a); blocks.forEach((o, k) => { const A = bp(a, k), B = bp(b, k); o.position.set(lerp(bin[A], bin[B], w) / 20000, lerp(bin[A + 1], bin[B + 1], w) / 20000, lerp(bin[A + 2], bin[B + 2], w) / 20000); qa.set(bin[A + 3], bin[A + 4], bin[A + 5], bin[A + 6]).normalize(); qb.set(bin[B + 3], bin[B + 4], bin[B + 5], bin[B + 6]).normalize(); o.quaternion.slerpQuaternions(qa, qb, w); }); }
    else blocks.forEach((o, k) => { const b = D.blk[k], q = D.slots[k]; if (k > n || (k === n && u < .39)) { o.position.set(b[0], b[1], H / 2); qz(o, b[2]); } else if (k < n || u > .84) { o.position.set(q[0], q[1], q[2]); qz(o, q[3]); } else { carry.multiplyMatrices(inv, tip.matrixWorld).multiply(grip[k]); carry.decompose(o.position, o.quaternion, qa.set(0, 0, 0, 1) && new THREE.Vector3()); } });
    const see = sweep ? 0 : smooth(.12, .2, u) * (1 - smooth(.27, .34, u)) * (p < .44 ? 1 : 0); cone.material.uniforms.o.value = see; line.opacity = see; const tb = D.blk[n]; box.position.set(tb[0], tb[1], H / 2); qz(box, tb[2]);
    seenM.forEach((l, k) => { const a = smooth(.115 + k * .0035, .13 + k * .0035, p) * (1 - smooth(.225, .26, p)) + (p > .44 && k > n && !sweep ? .55 * smooth(.44, .48, p) : 0); l.material.opacity = a; l.visible = a > .01 && k >= n; }); { const a = smooth(.36, .4, p) * (sweep ? 0 : 1); planM.forEach(([m, e], k) => { const next = k === n && u < .84 ? 1 : 0, on = a * (k > n || next ? 1 : 0); m.visible = on > .01; m.material.opacity = on * (next ? .3 + .12 * Math.sin(t * 6) : .045); e.material.opacity = on * (next ? 1 : .3); }); }
    tip.getWorldPosition(tp); const c = cen(p), fo = C.fol(p); look.set(lerp(c[0], tp.x, fo), lerp(c[1], tp.y + .03, fo), lerp(c[2], tp.z, fo));
    const az = C.az(p) + ex * .16 + (reduced ? 0 : Math.sin(t * .18) * .05), d = C.d(p) * (s.w / s.h < .9 ? 1.25 : 1), h = C.h(p) - ey * .06; cam.position.set(look.x + Math.sin(az) * d, look.y + h, look.z + Math.cos(az) * d); cam.lookAt(look);
    const sh = (s.w / s.h > 1.1 ? 1 : 0); cam.setViewOffset(s.w, s.h, -s.w * .16 * sh, sh ? 0 : s.h * .1, s.w, s.h);
    look3.dof.f = cam.position.distanceTo(fo > .3 || p > .1 ? look : tp); look3.dof.a = lerp(.007, .02, fo);
    if (count) count.textContent = sweep ? 16 : p < .1 ? 0 : n + (u > .84 ? 1 : 0); say(p);
  });
}
