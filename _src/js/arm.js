// Skyscraper: a UR arm rebuilds the 16-block tower as you scroll. Joint angles were solved offline and are only played back here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stage, scrub, track, beats, clamp, lerp, reduced, smooth } from './kit.js';
import D from './build.json';

const host = document.querySelector('[data-arm]');
if (host) boot().catch(e => { console.warn(e); host.classList.add('nogl'); });

async function boot() {
  const s = stage(host, { shadows: true, tone: 1.02 }), r = s.r; r.shadowMap.type = THREE.PCFShadowMap;
  const [gltf, raw] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/model/ur5e.glb'), fetch('/assets/model/build.bin').then(x => x.arrayBuffer())]);
  const bin = new Int16Array(raw), { N, F, TL, TW, H } = D, SQ = 16 * N, nq = (SQ + F) * 6;
  const joints = (i, out) => { const a = clamp(Math.floor(i), 0, SQ + F - 1), b = Math.min(a + 1, SQ + F - 1), t = clamp(i - a); for (let k = 0; k < 6; k++) out[k] = lerp(bin[a * 6 + k], bin[b * 6 + k], t) / 5000; return out; };

  const sc = new THREE.Scene(), bg = new THREE.Color(0xe4e5e7); sc.background = bg; sc.fog = new THREE.Fog(bg, 2.6, 6);
  const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .03).texture; sc.environmentIntensity = .55;
  const cam = new THREE.PerspectiveCamera(30, 1, .01, 20); s.draw = () => r.render(sc, cam); s.onSize.push((w, h) => { cam.aspect = w / h; cam.fov = w / h < .9 ? 44 : 30; cam.updateProjectionMatrix(); });
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(.9, 2.1, 1.1); key.target.position.set(.3, .2, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0002; key.shadow.normalBias = .004;
  Object.assign(key.shadow.camera, { left: -.75, right: .85, top: .85, bottom: -.75, near: .5, far: 4.5 }); sc.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xcfe0ff, .8); rim.position.set(-1.5, 1, -1.5); sc.add(rim);
  const world = new THREE.Group(); world.rotation.x = -Math.PI / 2; sc.add(world); // robot frame is z-up
  const M = THREE.MeshPhysicalMaterial, add = (g, m, x = 0, y = 0, z = 0, to = world) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const floor = add(new THREE.CircleGeometry(9, 64), new M({ color: 0xdfe0e2, roughness: .62, metalness: 0 })); floor.castShadow = false;
  const tape = new M({ color: 0x6d3bd1, roughness: .7 }); for (const a of [0, Math.PI / 2]) { const t = add(new THREE.PlaneGeometry(.15, .018), tape, TW[0], TW[1], .0006); t.rotation.z = a + Math.PI / 4; t.castShadow = false; }

  // Arm: frames follow Universal Robots' published kinematics for this arm
  const frames = [[0, 0, .1625, 0, 0, 0], [0, 0, 0, 1.5707963, 0, 0], [-.425, 0, 0, 0, 0, 0], [-.3922, 0, .1333, 0, 0, 0], [0, -.0997, 0, 1.5707963, 0, 0], [0, .0996, 0, 1.5707963, Math.PI, Math.PI]];
  const mo = [[0, 0, 0, 0, 0, Math.PI], [0, 0, .138, Math.PI / 2, 0, -Math.PI / 2], [0, 0, .007, Math.PI / 2, 0, -Math.PI / 2], [0, 0, -.127, Math.PI / 2, 0, 0], [0, 0, -.0997, 0, 0, 0], [0, -.0005, -.0989, Math.PI / 2, 0, 0]];
  const mats = { JointGrey: new M({ color: 0x2f3236, roughness: .42, metalness: .35 }), Black: new M({ color: 0x0b0b0c, roughness: .5 }), URBlue: new M({ color: 0x5fa3cf, roughness: .35, clearcoat: .4 }), LinkGrey: new M({ color: 0xc9cccf, roughness: .3, metalness: .55, clearcoat: .3 }) };
  const root = gltf.scene, names = ['shoulder', 'upperarm', 'forearm', 'wrist1', 'wrist2', 'wrist3'];
  root.traverse(o => { if (o.isMesh) { o.material = mats[o.material.name] || mats.LinkGrey; o.castShadow = o.receiveShadow = true; } });
  const arm = new THREE.Group(); arm.rotation.z = Math.PI; world.add(arm); arm.add(root.getObjectByName('base'));
  const links = []; let par = arm; frames.forEach((f, i) => { const o = new THREE.Group(); o.position.set(f[0], f[1], f[2]); o.rotation.set(f[3], f[4], f[5], 'ZYX'); const l = new THREE.Group(); o.add(l); par.add(o); links.push(l); par = l; const g = new THREE.Group(); g.position.set(mo[i][0], mo[i][1], mo[i][2]); g.rotation.set(mo[i][3], mo[i][4], mo[i][5], 'ZYX'); g.add(root.getObjectByName(names[i])); l.add(g); });

  // Gripper and wrist camera
  const rb = (w, h, d, q = .003) => new RoundedBoxGeometry(w, h, d, 3, q), T = par;
  const cyl = add(new THREE.CylinderGeometry(.036, .036, .022, 48), mats.JointGrey, 0, 0, .011, T); cyl.rotation.x = Math.PI / 2; add(rb(.094, .052, .062, .006), mats.Black, 0, 0, .053, T); add(rb(.1, .03, .012, .003), mats.LinkGrey, 0, 0, .09, T);
  const fing = [-1, 1].map(k => { const g = new THREE.Group(); T.add(g); add(rb(.018, .024, .03, .003), mats.LinkGrey, k * .013, 0, .106, g); add(rb(.008, .014, .068, .0015), new M({ color: 0x1b1c1e, roughness: .6 }), k * .004, 0, TL - .034, g); return { g, k }; });
  const cg = new THREE.Group(); cg.position.set(0, .062, .03); T.add(cg); add(rb(.09, .025, .025, .008), new M({ color: 0xb9bcc0, metalness: .9, roughness: .3 }), 0, 0, 0, cg); for (const x of [-.032, -.012, .012, .03]) { const l = add(new THREE.CylinderGeometry(.0055, .0055, .003, 24), mats.Black, x, 0, .0125, cg); l.rotation.x = Math.PI / 2; } add(rb(.02, .05, .008, .002), mats.Black, 0, -.03, -.01, cg);
  const tip = new THREE.Object3D(); tip.position.z = TL; T.add(tip);
  // What the camera sees
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.17, .27, 4, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4f1f, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); cone.rotation.set(-Math.PI / 2, Math.PI / 4, 0); cone.scale.set(1, 1, .72); cone.position.z = .15; cg.add(cone);
  const line = new THREE.LineBasicMaterial({ color: 0xff4f1f, transparent: true, opacity: 0 }); const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.081, .031, .017)), line); world.add(box);

  const wood = [0xc62d22, 0x1f8a4c].map(c => new M({ color: c, roughness: .52, clearcoat: .25, clearcoatRoughness: .5 })), geo = rb(.075, .025, .014, .0012);
  const blocks = D.blk.map((b, i) => add(geo, wood[b[3]]));
  const qz = (o, y) => o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), y), carry = new THREE.Matrix4(), tmp = new THREE.Matrix4(), J = [];
  // Grip offsets: where each block sits in the gripper at the moment it closes
  function pose(i) { joints(i, J); links.forEach((l, k) => l.rotation.z = J[k]); arm.updateMatrixWorld(true); }
  sc.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(world.matrixWorld).invert();
  const grip = D.blk.map((b, i) => { pose(i * N + .39 * (N - 1)); tmp.multiplyMatrices(inv, tip.matrixWorld).invert(); const m = new THREE.Matrix4().makeRotationZ(b[2]); m.setPosition(b[0], b[1], H / 2); return tmp.clone().multiply(m); });
  const bp = (f, k) => nq + (f * 16 + k) * 7, qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

  const sec = document.querySelector('[data-flight]'), prog = scrub(sec), say = beats(sec), count = document.querySelector('[data-count]'); let mx = 0, my = 0, ex = 0, ey = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  // progress -> sample index. One block slowly, fifteen quickly, then the push.
  const time = p => { if (p < .1) return 0; if (p < .44) { const a = (p - .1) / .34, K = [[0, 0], [.18, .2], [.36, .26], [.52, .375], [.66, .43], [.88, .78], [1, 1]]; let i = 1; while (i < K.length - 1 && a > K[i][0]) i++; const [x0, y0] = K[i - 1], [x1, y1] = K[i]; return lerp(y0, y1, clamp((a - x0) / (x1 - x0))) * (N - 1); } if (p < .76) { const a = (p - .44) / .32; return N - 1 + Math.pow(a, 1.12) * (15 * N); } return SQ - 1 + clamp((p - .79) / .17) * (F - 1); };
  // camera: azimuth, height, distance, how tightly it follows the gripper
  const wide = s.w / s.h > 1.1, C = { az: track([[0, .62], [.1, .4], [.2, .2], [.3, .28], [.36, .5], [.44, .9], [.6, 1.9], [.76, 2.5], [.86, 2.3], [1, 1.5]]), h: track([[0, .62], [.1, .55], [.2, .34], [.29, .07], [.35, .14], [.44, .34], [.6, .3], [.76, .17], [.86, .16], [1, .4]]), d: track([[0, 2.3], [.1, 1.9], [.2, 1.2], [.28, .4], [.34, .46], [.44, 1.15], [.6, 1.15], [.76, .8], [.86, .86], [1, 1.25]]), fol: track([[0, 0], [.12, .25], [.2, .8], [.28, 1], [.36, 1], [.46, 0], [1, 0]]) };
  const cen = track([[0, [.12, .42, -.02]], [.1, [.25, .3, -.05]], [.44, [.36, .15, .08]], [.6, [.42, .1, .13]], [.76, [TW[0], .06, -TW[1]]], [1, [TW[0], .03, -TW[1] - .02]]]), look = new THREE.Vector3(), tp = new THREE.Vector3();
  s.go((dt, t) => {
    const p = prog(dt), i = time(p), sweep = i > SQ - 1; pose(i); ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3;
    const n = Math.min(15, Math.floor(i / N)), u = sweep ? 1 : (i - n * N) / (N - 1);
    const open = sweep ? .008 : u < .37 || u > .88 ? .01625 : u < .41 ? lerp(.01625, .0125, (u - .37) / .04) : u < .84 ? .0125 : lerp(.0125, .01625, (u - .84) / .04); fing.forEach(f => f.g.position.x = f.k * open);
    if (sweep) { const f = i - (SQ - 1), a = Math.min(F - 1, Math.floor(f)), b = Math.min(F - 1, a + 1), w = clamp(f - a); blocks.forEach((o, k) => { const A = bp(a, k), B = bp(b, k); o.position.set(lerp(bin[A], bin[B], w) / 20000, lerp(bin[A + 1], bin[B + 1], w) / 20000, lerp(bin[A + 2], bin[B + 2], w) / 20000); qa.set(bin[A + 3], bin[A + 4], bin[A + 5], bin[A + 6]).normalize(); qb.set(bin[B + 3], bin[B + 4], bin[B + 5], bin[B + 6]).normalize(); o.quaternion.slerpQuaternions(qa, qb, w); }); }
    else blocks.forEach((o, k) => { const b = D.blk[k], q = D.slots[k]; if (k > n || (k === n && u < .39)) { o.position.set(b[0], b[1], H / 2); qz(o, b[2]); } else if (k < n || u > .84) { o.position.set(q[0], q[1], q[2]); qz(o, q[3]); } else { carry.multiplyMatrices(inv, tip.matrixWorld).multiply(grip[k]); carry.decompose(o.position, o.quaternion, qa.set(0, 0, 0, 1) && new THREE.Vector3()); } });
    const see = sweep ? 0 : smooth(.12, .2, u) * (1 - smooth(.27, .34, u)) * (p < .44 ? 1 : 0); cone.material.opacity = see * .13; line.opacity = see; const tb = D.blk[n]; box.position.set(tb[0], tb[1], H / 2); qz(box, tb[2]);
    tip.getWorldPosition(tp); const c = cen(p), fo = C.fol(p); look.set(lerp(c[0], tp.x, fo), lerp(c[1], tp.y + .03, fo), lerp(c[2], tp.z, fo));
    const az = C.az(p) + ex * .16 + (reduced ? 0 : Math.sin(t * .18) * .05), d = C.d(p) * (s.w / s.h < .9 ? 1.25 : 1), h = C.h(p) - ey * .06; cam.position.set(look.x + Math.sin(az) * d, look.y + h, look.z + Math.cos(az) * d); cam.lookAt(look);
    const sh = (s.w / s.h > 1.1 ? 1 : 0); cam.setViewOffset(s.w, s.h, -s.w * .16 * sh, sh ? 0 : s.h * .1, s.w, s.h);
    if (count) count.textContent = sweep ? 16 : p < .1 ? 0 : n + (u > .84 ? 1 : 0); say(p);
  });
}
