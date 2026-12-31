// Joins the small parts that move together and share a material into one mesh each, so a model with hundreds of screws draws in a few calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function weld(G, keep = []) {
  const groups = []; G.traverse(o => { if (o === G || (o.isGroup && !keep.includes(o))) groups.push(o); });
  for (const g of groups) {
    const sets = new Map();
    for (const o of g.children) {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || keep.includes(o) || o.userData.rod || o.renderOrder || !o.visible || !o.frustumCulled || !(o.castShadow || o.receiveShadow) || Array.isArray(o.material) || o.material.isShaderMaterial || o.material.transparent) continue;
      const k = o.material.uuid + o.castShadow + o.receiveShadow; sets.has(k) ? sets.get(k).push(o) : sets.set(k, [o]);
    }
    for (const L of sets.values()) {
      if (L.length < 2) continue;
      const parts = L.map(o => { o.updateMatrix(); const s = o.geometry, q = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) q.setAttribute(a, s.attributes[a].clone()); const n = s.attributes.position.count; q.setIndex(s.index ? [...s.index.array] : [...Array(n).keys()]); return q.applyMatrix4(o.matrix); });
      const m = new THREE.Mesh(mergeGeometries(parts), L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; g.remove(...L); g.add(m); parts.forEach(q => q.dispose());
    }
  }
  return G;
}
