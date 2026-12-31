// The neighbourhood around the delivery: everything that makes a street look lived in. Porches, driveways, fences, cars, shrubs, rooftop plant.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coarse } from './kit.js';

// One small car, its parts told apart by vertex colour: body white (tinted per car), glass and tyres dark, lamps bright
function carShape() {
  const parts = [], put = (g, c, x = 0, y = 0, z = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.translate(x, y, z); const n = g.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); parts.push(g); };
  const side = (pts, w, b) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -w / 2 + b); };
  put(side([[-2.05, .34], [-2.1, .72], [-2.06, .92, -1.9, .95], [1.0, .93], [1.85, .82, 2.05, .7], [2.1, .4], [2.0, .32]], 1.74, .06), [1, 1, 1]);
  put(side([[-1.75, .92], [-1.3, 1.36, -1.05, 1.38], [.15, 1.38], [.4, 1.36, 1.05, .92]], 1.5, .08), [.02, .024, .03]);
  put(new THREE.BoxGeometry(1.25, .05, 1.3), [1, 1, 1], -.45, 1.455, 0);
  for (const z of [-1, 1]) { for (const x of [-1.3, 1.32]) { put(new THREE.CylinderGeometry(.325, .325, .2, 20).rotateX(Math.PI / 2), [.018, .018, .02], x, .325, z * .82); put(new THREE.CylinderGeometry(.2, .2, .03, 14).rotateX(Math.PI / 2), [.4, .41, .43], x, .325, z * .925); }
    put(new THREE.BoxGeometry(.05, .12, .36), [.9, .9, .86], 2.13, .68, z * .62); put(new THREE.BoxGeometry(.05, .12, .34), [.5, .02, .012], -2.14, .76, z * .62); }
  return mergeGeometries(parts);
}

// homes: [x, z, width, depth, height, seed, side of the block it faces]
export function town({ sc, rv, homes, towers, blocks, Y, leafy, clear }) {
  let q = 9173; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D(), c = new THREE.Color(), M = THREE.MeshPhysicalMaterial;
  const kinds = {}, box = (k, x, y, z, w, h, d, ry = 0, rx = 0, col = null) => (kinds[k] ??= []).push([x, y, z, w, h, d, ry, rx, col]);
  const shrubs = [], cars = [], PAINT = [0xd8dadb, 0x1b1d21, 0x6f757c, 0x8d1f1c, 0x1f3a5c, 0xb9b3a6, 0x2f3b33, 0xe6e6e3, 0x44484e];
  for (const [x, z, w, d, h, k, f] of homes) {
    const fz = z + f * d / 2, road = (Math.floor(z / 76) + .5) * 76 + f * 29.6, sx = k < .5 ? -1 : 1, dx = x + sx * w * .2, len = Math.abs(road - fz);
    // porch: step, two posts, a small roof, the door and its lamp
    box('stone', dx, Y + .12, fz + f * .95, 3.2, .24, 1.9); box('trim', dx, Y + 2.72, fz + f * .95, 3.5, .14, 2.15); box('roof', dx, Y + 2.86, fz + f * .98, 3.62, .15, 2.3);
    for (const e of [-1.45, 1.45]) box('trim', dx + e, Y + 1.45, fz + f * 1.75, .13, 2.45, .13); box('trim', dx, Y + 1.32, fz + f * .03, 1.25, 2.3, .08); box('door', dx, Y + 1.28, fz + f * .07, .96, 2.1, .07, 0, 0, [0x5a1d17, 0x1c2f3d, 0x2f3b2c, 0x3a2a1e][k * 4 | 0]); box('lamp', dx + .78, Y + 2.0, fz + f * .1, .13, .24, .13); box('glow', dx, Y + .245, fz + f * 1.0, 2.6, .01, 1.5);
    // path and driveway to the pavement
    box('stone', dx, Y + .02, fz + f * (1.8 + (len - 1.8) / 2), 1.15, .06, len - 1.8); const gx = x - sx * (w / 2 + 1.75), gl = len + d * .55; box('drive', gx, Y + .015, road - f * gl / 2, 2.7, .05, gl); box('drive', gx, Y - .09, road + f * 1.2, 2.9, .3, 2.6);
    if (R() < .72) cars.push([gx + (R() - .5) * .2, Y + .04, road - f * (3.2 + R() * (gl - 7)), f > 0 ? 1.5708 : -1.5708]);
    // chimney, corner boards, gutters, a line where the floors meet
    const chx = x + sx * w * .22, chz = z - f * d * .2; box('brick', chx, Y + h + 1.45, chz, .85, 2.9, .7); box('stone', chx, Y + h + 2.95, chz, 1, .14, .85); for (const e of [-.17, .17]) box('dark', chx + e * 1.1, Y + h + 3.12, chz, .2, .26, .2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box('trim', x + a * (w / 2), Y + h / 2, z + b * (d / 2), .2, h, .2); box('trim', x, Y + 2.95, z, w + .08, .16, d + .08); box('trim', x, Y + h - .02, z, w + .22, .3, d + .22); box('stone', x, Y + .22, z, w + .12, .5, d + .12);
    // fences between the gardens
    const mid = (Math.floor(z / 76) + .5) * 76, side = x + 8, back = z - f * d * .3, L = Math.abs(back - mid); box('fence', side, Y + .68, (back + mid) / 2, .05, 1.36, L); box('fence', side, Y + 1.38, (back + mid) / 2, .12, .06, L); for (let i = 0; i <= L; i += 2.4) box('fence', side, Y + .74, back + (mid - back) * i / L, .13, 1.48, .13);
    if (f > 0) { box('fence', x, Y + .68, mid, 16, 1.36, .05); box('fence', x, Y + 1.38, mid, 16, .06, .12); for (let i = -8; i < 8; i += 2.3) box('fence', x + i, Y + .74, mid, .13, 1.48, .13); }
    if (R() < .45) { const px = x + (R() - .5) * 5, pz = z - f * (d / 2 + 2.2); box('deck', px, Y + .14, pz, 4.4, .28, 3.6); box('dark', px, Y + .62, pz, 1.5, .06, .9); for (const e of [-1.1, 1.1]) box('dark', px + e, Y + .5, pz, .45, .5, .5); } else if (R() < .5) { box('deck', x + 4.4, Y + 1, z - f * (d / 2 + 8), 2.6, 2, 2.1); box('roof', x + 4.4, Y + 2.08, z - f * (d / 2 + 8), 2.9, .16, 2.4); }
    // planting: along the front wall, beside the path, and loose in the garden
    for (let i = 0; i < 9; i++) { const e = (i / 8 - .5) * (w - .8); if (Math.abs(x + e - dx) < 2) continue; shrubs.push([x + e, fz + f * (.75 + R() * .3), .38 + R() * .34]); } for (let i = 0; i < 5; i++) shrubs.push([x + (R() - .5) * 13, z - f * (d / 2 + 2 + R() * 9), .4 + R() * .6]); for (const e of [-1, 1]) if (R() < .6) shrubs.push([dx + e * 1.25, road - f * (1 + R() * 2), .34 + R() * .2]);
  }
  // a hedge along some front gardens
  for (const [x, z, , , , k, f] of homes) if (k > .55) { const road = (Math.floor(z / 76) + .5) * 76 + f * 29.1; for (let i = -7; i <= 7; i += .75) { const X = x + i; if (Math.abs(i) > 2.2 && Math.abs(i) < 6) shrubs.push([X, road, .44 + R() * .08]); } }
  // cars parked along the kerbs
  for (let j = -1; j <= 1; j++) for (const e of [-1, 1]) for (let i = -17; i <= 17; i++) { const a = i * 6.6 + R(), g = Math.abs((((a + 38) % 76) + 76) % 76 - 38); if (g < 27 && R() < .42 && !clear(a, j * 76 + e * 4.7)) cars.push([a, .01, j * 76 + e * 4.7, e > 0 ? 0 : Math.PI]); }
  for (let j = -2; j <= 1; j++) for (const e of [-1, 1]) for (let i = -9; i <= 9; i++) { const a = i * 6.6 + R(), g = Math.abs((((a + 38) % 76) + 76) % 76 - 38); if (g < 27 && R() < .36) cars.push([j * 76 + 38 + e * 4.7, .01, a, e > 0 ? -1.5708 : 1.5708]); }
  // machinery on the flat roofs
  for (const [x, z, w, d, h, k] of towers) { if (Math.hypot(x, z) > 330) continue; const y = .15 + h; box('trimd', x, y + .3, z - d / 2 + .15, w, .7, .3); box('trimd', x, y + .3, z + d / 2 - .15, w, .7, .3); box('trimd', x - w / 2 + .15, y + .3, z, .3, .7, d); box('trimd', x + w / 2 - .15, y + .3, z, .3, .7, d); box('unit', x + w * (k - .5) * .4, y + 1.3, z + d * .18, 3.4, 2.6, 2.8); const n = 2 + (R() * 4 | 0); for (let i = 0; i < n; i++) { const X = x + (R() - .5) * w * .72, Z = z + (R() - .5) * d * .72, s = 1.1 + R() * 1.3; box('unit', X, y + s * .42, Z, s * 1.5, s * .84, s); box('dark', X, y + s * .86, Z, s * 1.1, .05, s * .7); } for (let i = 0; i < 2; i++) box('unit', x + (R() - .5) * w * .5, y + .25, z, .35, .35, d * (.3 + R() * .3)); }

  const std = p => rv(new M(p)), mats = { stone: std({ color: 0x77746e, roughness: .92 }), drive: std({ color: 0x4a4947, roughness: .95 }), trim: std({ color: 0xb9b5ab, roughness: .6 }), trimd: std({ color: 0x55524e, roughness: .85 }), roof: std({ color: 0x3a322c, roughness: .92, envMapIntensity: .6 }), door: std({ color: 0xffffff, roughness: .42, clearcoat: .4 }), brick: std({ color: 0x4c2a20, roughness: .95 }), dark: std({ color: 0x15161a, roughness: .7 }), fence: std({ color: 0x4f3c2b, roughness: .92 }), deck: std({ color: 0x5b4430, roughness: .85 }), unit: std({ color: 0x5d6064, roughness: .6, metalness: .5 }), lamp: rv(new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.6) })), glow: std({ color: 0x77746e, roughness: 1, emissive: new THREE.Color(1, .55, .24), emissiveIntensity: .22 }) }, unit = new THREE.BoxGeometry(1, 1, 1);
  for (const k in kinds) { const L = kinds[k], im = new THREE.InstancedMesh(unit, mats[k], L.length); L.forEach(([x, y, z, w, h, d, ry, rx, col], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col !== null) im.setColorAt(i, c.set(col)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; sc.add(im); }
  { const im = new THREE.InstancedMesh(carShape(), std({ vertexColors: true, roughness: .3, metalness: .15, clearcoat: 1, clearcoatRoughness: .06 }), cars.length); cars.forEach(([x, y, z, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a + (R() - .5) * .03, 0); const s = .96 + R() * .12; o.scale.set(s, s * (.98 + R() * .14), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(PAINT[R() * PAINT.length | 0])); }); im.receiveShadow = im.castShadow = true; im.frustumCulled = false; sc.add(im); }
  { const im = new THREE.InstancedMesh(leafy.g, leafy.m, shrubs.length); shrubs.forEach(([x, z, k], i) => { o.position.set(x, Y + k * .62, z); o.rotation.set(0, R() * 6.3, 0); o.scale.set(k, k * .85, k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const b = .6 + R() * .6, t = R(); im.setColorAt(i, t < .1 ? c.setRGB(.15 * b, .05 * b, .05 * b) : t < .25 ? c.setRGB(.1 * b, .12 * b, .04 * b) : c.setRGB(.03 * b, .08 * b, .026 * b)); }); im.receiveShadow = true; im.frustumCulled = false; sc.add(im); }
}
