// The UR arm with its gripper and wrist camera. Shared by the Skyscraper page and the home page.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wrap } from './photo.js';

export function makeArm(gltf, { TL }, world, scans = null) {
  const M = THREE.MeshPhysicalMaterial, add = (g, m, x = 0, y = 0, z = 0, to = world) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  // Arm: frames follow Universal Robots' published kinematics for this arm
  const frames = [[0, 0, .1625, 0, 0, 0], [0, 0, 0, 1.5707963, 0, 0], [-.425, 0, 0, 0, 0, 0], [-.3922, 0, .1333, 0, 0, 0], [0, -.0997, 0, 1.5707963, 0, 0], [0, .0996, 0, 1.5707963, Math.PI, Math.PI]];
  const mo = [[0, 0, 0, 0, 0, Math.PI], [0, 0, .138, Math.PI / 2, 0, -Math.PI / 2], [0, 0, .007, Math.PI / 2, 0, -Math.PI / 2], [0, 0, -.127, Math.PI / 2, 0, 0], [0, 0, -.0997, 0, 0, 0], [0, -.0005, -.0989, Math.PI / 2, 0, 0]];
  const mats = { JointGrey: new M({ color: 0x26282c, roughness: .46, metalness: .2, clearcoat: .25, clearcoatRoughness: .4 }), Black: new M({ color: 0x0a0a0b, roughness: .55 }), URBlue: new M({ color: 0x3f86b6, roughness: .34, clearcoat: .6, clearcoatRoughness: .25 }), LinkGrey: new M({ color: 0xb9bdc2, roughness: .3, metalness: .92, clearcoat: .15 }) };
  // fine texture of moulded plastic and brushed tube, with handling marks
  if (scans) { const d = (k, a) => `float a0=fbz(p.xy*${k}.+p.z*${k + 5}.);diffuseColor.rgb*=${(1 - a / 2).toFixed(2)}+${a}*a0;dRough=(a0-.5)*.3;`; wrap(mats.JointGrey, scans.concrete, { scale: 7, bump: .3, colour: 0, rough: .5, dirt: d(26, .35) }); wrap(mats.Black, scans.concrete, { scale: 9, bump: .3, colour: 0, rough: .5, dirt: d(31, .4) }); wrap(mats.URBlue, scans.paint, { scale: 5, bump: .15, colour: 0, rough: .6, dirt: d(22, .18) }); wrap(mats.LinkGrey, scans.paint, { scale: 1.5, bump: .05, colour: 0, rough: .7, dirt: d(18, .22) }); mats.LinkGrey.roughness = .42; mats.LinkGrey.clearcoat = 0; }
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
  return { arm, links, fing, tip, cg, mats, T };
}
