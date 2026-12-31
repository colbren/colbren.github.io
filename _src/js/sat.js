import * as THREE from 'three';
import { stage, scrub, smooth, track, reduced, beats } from './kit.js';
import { makeEarth, makeStars, makeCubeSat, satScans, orbitEnv } from './earth.js';

const host = document.querySelector('[data-orbit]');
if (host) boot().catch(e => { console.warn('3D unavailable', e); host.classList.add('nogl'); });

async function boot() {
  const s = stage(host, { bloom: [.3, .6, .95], maxDpr: 2 });
  const far = new THREE.Scene(), near = new THREE.Scene();
  const cf = new THREE.PerspectiveCamera(34, 1, .01, 100), cn = new THREE.PerspectiveCamera(34, 1, .05, 100);
  const [earth, stars, scans] = await Promise.all([makeEarth(), makeStars(), satScans()]);
  far.add(stars, earth.group);
  const sat = makeCubeSat({ inside: true, scans }), tags = [...host.closest('[data-flight]').querySelectorAll('[data-part]')], fill = new THREE.PointLight(0xffe9d2, 0, 0, 1.6), v = new THREE.Vector3(), rig = new THREE.Group(); rig.add(sat.group); near.add(rig); s.moving = [{ get o() { return four.visible ? four : sat.group; }, r: 1e4 }];
  const sun = new THREE.DirectionalLight(0xfff1de, 3.4); near.add(sun); const shine = new THREE.DirectionalLight(0xb4c8ea, 1.3); near.add(shine, fill); const front = new THREE.DirectionalLight(0xe6ecf6, 1.5); front.position.set(3, 4, 7); near.add(front);

  // The satellite is drawn after the Earth, with its own depth range.
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  s.compose(far, cf, { cam: cn, ao: { r: .16, k: .9 }, finish: { grain: .014, vig: .2, con: 1.08 } }); const np = new RenderPass(near, cn); np.clear = false; np.clearDepth = true; s.comp.insertPass(np, 1);
  s.onSize.push((w, h) => { for (const c of [cf, cn]) { c.aspect = w / h; c.fov = w / h < 1 ? 46 : 34; c.updateProjectionMatrix(); } });

  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec);
  const P = {
    dist: track([[0, 1.62], [.34, 1.52], [.66, 1.4], [1, 1.12]]), az: track([[0, .1], [.34, -.12], [.66, -.62], [1, -1.0]]), el: track([[0, .32], [.34, .26], [.66, .3], [1, .34]]),
    look: track([[0, [.2, .84, 0]], [.34, [-.05, .86, 0]], [.66, [.1, .78, 0]], [1, [.1, .5, 0]]]),
    sx: track([[0, 1.9], [.3, 1.75], [.46, 1.5], [.62, -2.5], [.84, -9], [1, -16]]), sy: track([[0, .5], [.33, .35], [.46, .4], [.62, .35], [1, 3]]), sz: track([[0, -13.5], [.3, -7.6], [.46, -7.2], [.62, -8.8], [1, -9]]),
    ry: track([[0, -.75], [.33, -.42], [.46, -.3], [.62, .7], [1, 1.5]]), rx: track([[0, .32], [.33, .4], [.46, .46], [.62, .2], [1, .2]]), rz: track([[0, -.42], [.33, -.14], [.62, .3], [1, .5]])
  };
  // four of them flying in a diamond, with ranging links between
  const DM = [[0, 1.25, 0], [1.7, 0, .5], [0, -1.25, -.2], [-1.7, 0, -.5]], four = new THREE.Group(), birds = DM.map((d, i) => { const c = makeCubeSat({ scans }); c.group.scale.setScalar(.27); four.add(c.group); return c.group; }), pr = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]], lg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)).setAttribute('k', new THREE.BufferAttribute(new Float32Array(12).map((_, i) => i % 2), 1)), lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, o: { value: 0 } }, vertexShader: 'attribute float k;varying float K;void main(){K=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,o;varying float K;void main(){float w=fract(t*.45),p=exp(-pow((K-w)*13.,2.))+exp(-pow((K-1.+w)*13.,2.));gl_FragColor=vec4(vec3(1.,.42,.16)*(.3+2.6*p)*o,1.);}' }), links = new THREE.LineSegments(lg, lm); links.frustumCulled = false; four.add(links); four.visible = false; near.add(four);
  const envQ = new THREE.Vector3(), sunW = new THREE.Vector3(), q = new THREE.Vector3(); let mx = 0, my = 0, ex = 0, ey = 0, envAt = -9, intro = reduced ? 1 : 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  earth.globe.rotation.y = 2.2;
  s.go((dt, t) => {
    const p = prog(dt); intro = Math.min(1, intro + dt / 3.4); const I = 1 - Math.pow(1 - intro, 4);
    ex += (mx - ex) * dt * 2.5; ey += (my - ey) * dt * 2.5;
    const az = P.az(p) + (1 - I) * -.5 + ex * .05, el = P.el(p) + (1 - I) * .12, d = P.dist(p) + (1 - I) * .5, L = P.look(p);
    cf.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d + .55, Math.cos(az) * Math.cos(el) * d); cf.lookAt(L[0], L[1], L[2]);
    sunW.set(1, .34, -.62).normalize(); earth.sun.copy(sunW);
    earth.globe.rotation.y += dt * .006; earth.drift.value += dt * .00035;
    cf.updateMatrixWorld(); q.copy(sunW).transformDirection(cf.matrixWorldInverse);
    sun.position.copy(q).multiplyScalar(10); shine.position.set(-q.x * .3, -6, 2);
    if (envAt < 0 || envQ.angleTo(q) > .09) { envAt = 1; envQ.copy(q); const old = near.environment; near.environment = orbitEnv(s.r, q.clone(), new THREE.Vector3(0, -1, -.25).normalize()); near.environmentIntensity = 3; old && old.dispose(); }
    const narrow = s.w / s.h < 1;
    rig.position.set(narrow ? P.sx(p) * .32 : P.sx(p) * Math.min(1.15, s.w / s.h / 1.7) , P.sy(p) + (narrow ? 1.5 : 0) + Math.sin(t * .4) * .05 + (1 - I) * -1.2, P.sz(p) * (narrow ? 1.35 : 1) - (1 - I) * 9);
    rig.rotation.set(P.rx(p) + ey * .12 + Math.sin(t * .23) * .03, P.ry(p) + ex * .3 + t * .02 * (1 - p), P.rz(p));
    s.r.toneMappingExposure = .25 + .85 * I;
    const op = smooth(.28, .37, p) * (1 - smooth(.49, .56, p)); sat.open(op); fill.intensity = op * 15; fill.position.set(rig.position.x - 1.6, rig.position.y + 2.2, rig.position.z + 4.4);
    if (tags.length) { rig.updateMatrixWorld(true); const o = smooth(.36, .4, p) * (1 - smooth(.47, .5, p)); for (const el of tags) { const m = sat.mods[+el.dataset.part]; m.getWorldPosition(v); v.applyMatrix4(cn.matrixWorldInverse); v.x += .5; v.applyMatrix4(cn.projectionMatrix); el.style.opacity = o; el.style.transform = `translate(${(v.x * .5 + .5) * s.w}px,${(-v.y * .5 + .5) * s.h}px)`; } }
    const fi = smooth(.72, .9, p); four.visible = fi > .001; if (four.visible) { const e = 1 - fi; four.position.set(narrow ? 0 : 1.75, (narrow ? 1.4 : .35) - e * 2.5, -8.6 - e * 16); four.rotation.set(.12 + ey * .1, -.35 + ex * .3 + t * .05 + e * 1.2, .12); const g = 1 + .16 * Math.sin(t * .5) + e * 1.6, at = lg.attributes.position; birds.forEach((b, i) => { b.position.set(DM[i][0] * g, DM[i][1] * g + Math.sin(t * .6 + i * 2) * .03, DM[i][2] * g); b.rotation.set(.5, -.5 + Math.sin(t * .2 + i) * .06, -.35 + Math.sin(t * .17 + i) * .05); }); pr.forEach(([a, b], i) => { birds[a].position.toArray(at.array, i * 6); birds[b].position.toArray(at.array, i * 6 + 3); }); at.needsUpdate = true; lm.uniforms.t.value = t; lm.uniforms.o.value = smooth(.84, .92, p); }
    say(p);
  });
}
