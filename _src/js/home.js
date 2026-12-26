// Home: a few thousand steel beads build a rover, a satellite, a robot arm and a glass photo sphere, one out of the other.
// Each form is a real model from the project pages; the beads are sampled from its surface and the model is wiped in behind them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { stage, scrub, track, beats, texture, clamp, lerp, smooth, reduced, coarse, small } from './kit.js';
import { studio, area } from './lux.js';
import { makeRover } from './rovermodel.js';
import { makeCubeSat } from './earth.js';
import { makeArm } from './armmodel.js';
import D from './build.json';

const host = document.querySelector('[data-forge]');
if (host) boot().catch(e => { console.warn('3D unavailable', e); host.classList.add('nogl'); });

const NB = coarse ? 4200 : 9000;
const WIPE = `uniform float uIn,uOut,uH;uniform mat4 uRig;float wq(vec3 p){return p.y/uH*.8+.1+.045*sin(p.x*9.+p.y*5.)+.045*sin(p.z*11.-p.y*7.);}`;
const wipeAt = (x, y, z, h) => y / h * .8 + .1 + .045 * Math.sin(x * 9 + y * 5) + .045 * Math.sin(z * 11 - y * 7);

async function boot() {
  const s = stage(host, { shadows: 'soft', bloom: [.18, .5, .95], tone: 1.05 }), r = s.r;
  const [gltf, raw, city] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/model/ur5e.glb'), fetch('/assets/model/build.bin').then(x => x.arrayBuffer()), texture(`/assets/pano/sfkyo-0${small ? '-2k' : ''}.webp`, { aniso: 16 })]);
  city.wrapS = THREE.RepeatWrapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60); sc.background = new THREE.Color(0);
  const look3 = { ao: { r: .22, k: 1 }, finish: { grain: .012, vig: .25, con: 1.08 } }; s.compose(sc, cam, look3);
  s.onSize.push((w, h) => { cam.aspect = w / h; cam.fov = w / h < .9 ? 44 : 30; cam.updateProjectionMatrix(); });
  sc.environment = studio(r, { top: 0x20242d, low: 0x07080c, boxes: [{ p: [-6, 7, 4], s: [7, 5], k: 12, c: 0xfff1de }, { p: [8, 4, 0], s: [1.8, 9], k: 14, c: 0xdce9ff }, { p: [0, 9, -5], s: [11, 2.2], k: 11 }, { p: [-9, 2, -5], s: [1.4, 8], k: 10, c: 0xc6dbff }] });
  const key = new THREE.DirectionalLight(0xffeedb, 3.9); key.position.set(-3.2, 6, 3.4); key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -.0004; key.shadow.normalBias = .006; Object.assign(key.shadow.camera, { left: -2.9, right: 2.9, top: 2.9, bottom: -2.6, near: 1, far: 14 }); key.target.position.set(0, .8, 0); area(key, 2.6); s.areas = [key];
  const rim = new THREE.DirectionalLight(0x9db8ff, 2.6); rim.position.set(3.5, 2.6, -4); sc.add(key, key.target, rim);
  sc.environmentIntensity = 1.25; const world = new THREE.Group(), rig = new THREE.Group(); world.add(rig); sc.add(world);

  // ---- the four forms, each fitted to the same stage
  const rigInv = { value: new THREE.Matrix4() };
  const form = (g, size, axis, lift = 0) => {
    const holder = new THREE.Group(); holder.add(g); holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), d = b.getSize(new THREE.Vector3()), k = size / d[axis], c = b.getCenter(new THREE.Vector3()); holder.scale.setScalar(k); holder.position.set(-c.x * k, -b.min.y * k + lift, -c.z * k); rig.add(holder); holder.updateMatrixWorld(true);
    const H = d.y * k + lift, u = { uIn: { value: 0 }, uOut: { value: 0 }, uH: { value: H }, uRig: rigInv }, seen = new Set(), vsh = x => x.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvRg=(uRig*modelMatrix*w4).xyz;}');
    const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'uniform mat4 uRig;varying vec3 vRg;\n' + vsh(sh.vertexShader); sh.fragmentShader = WIPE + 'varying vec3 vRg;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float w=wq(vRg);if(w>uIn||w<uOut)discard;}'); };
    holder.traverse(o => { if (!o.isMesh) return; o.customDepthMaterial = dep; const m = o.material; if (seen.has(m)) return; seen.add(m); if (m.isShaderMaterial) { Object.assign(m.uniforms, u); return; } const f = m.onBeforeCompile, ck = m.customProgramCacheKey; const old = ck.call(m); m.onBeforeCompile = function (sh, rr) { f.call(this, sh, rr); Object.assign(sh.uniforms, u); sh.vertexShader = 'uniform mat4 uRig;varying vec3 vRg;\n' + vsh(sh.vertexShader); sh.fragmentShader = WIPE + 'varying vec3 vRg;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat wv=wq(vRg);if(wv>uIn||wv<uOut)discard;').replace('#include <opaque_fragment>', '{float e=min(uIn<1.05?uIn-wv:9.,uOut>0.?wv-uOut:9.);outgoingLight+=vec3(1.,.36,.12)*2.6*exp(-e*105.);}\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => old + '|wipe'; });
    return { holder, u, H, k };
  };
  const rover = makeRover({ dust: .25 }); rover.group.rotation.y = -.0;
  const sat = makeCubeSat(); sat.group.rotation.set(.18, 0, .3);
  const armG = new THREE.Group(), aw = new THREE.Group(); aw.rotation.x = -Math.PI / 2; armG.add(aw); const A = makeArm(gltf, D, aw), bin = new Int16Array(raw); aw.add(new THREE.Mesh(new THREE.CylinderGeometry(.13, .135, .014, 64).rotateX(Math.PI / 2).translate(0, 0, .002), A.mats.LinkGrey));
  const block = new THREE.Mesh(new THREE.BoxGeometry(.075, .025, .014), new THREE.MeshPhysicalMaterial({ color: 0x8e1d15, roughness: .5, clearcoat: .3 })); block.castShadow = true; block.rotation.set(Math.PI / 2, Math.PI / 2, 0); block.position.set(0, 0, D.TL - .006); A.T.add(block); A.fing.forEach(f => f.g.position.x = f.k * .0125);
  const J0 = [-.45, -1.75, 1.55, -1.37, -1.5708, .35]; const pose = (t, k) => A.links.forEach((l, i) => l.rotation.z = J0[i] + k * [.42 * Math.sin(t * .5), .16 * Math.sin(t * .7 + .4) - .06, .2 * Math.sin(t * .7 + 1.1) - .18, -.12 * Math.sin(t * .7), 0, .5 * Math.sin(t * .5)][i]); pose(0, 0);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80), new THREE.ShaderMaterial({ uniforms: { t: { value: city }, spin: { value: 0 } }, vertexShader: `uniform mat4 uRig;varying vec3 vRg,Wp,L,Nw;void main(){Nw=mat3(modelMatrix)*position;vec4 w=modelMatrix*vec4(position,1.);Wp=w.xyz;L=normalize(position);vRg=(uRig*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: WIPE + `varying vec3 vRg,Wp,L,Nw;uniform sampler2D t;uniform float spin;const float PI=3.14159265;
    float bx(vec2 p,vec2 c,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p-c));return d.x*d.y;}
    void main(){float w=wq(vRg);if(w>uIn||w<uOut)discard;vec3 n=normalize(Nw);vec3 V=normalize(cameraPosition-Wp);vec3 m=normalize(L);vec3 T=normalize(vec3(m.z,0.,-m.x));float nv=max(dot(n,V),0.);nv=clamp(nv,.0,1.);vec3 vt=V-n*dot(n,V);float dp=.16/max(nv,.25);
      float lon=atan(m.x,m.z)-dot(vt,T)*dp,lat=asin(clamp(m.y,-1.,1.))-vt.y*dp*.7;vec2 g=vec2(lon/(2.*PI)+spin,lat/PI+.5);vec2 dx=dFdx(g),dy=dFdy(g);if(abs(dx.x)>.5)dx.x-=sign(dx.x);if(abs(dy.x)>.5)dy.x-=sign(dy.x);vec3 c=textureGrad(t,vec2(fract(g.x),g.y),dx,dy).rgb;c=pow(c,vec3(1.12))*1.25*(.4+.6*smoothstep(0.,.85,nv));
      vec3 R=reflect(-V,n);float F=.045+.955*pow(1.-nv,5.);vec2 q=R.xz/max(R.y,.06);vec3 e=mix(vec3(.02,.026,.05),vec3(.1,.13,.22),pow(1.-abs(R.y),5.))+vec3(1.,.96,.9)*3.*bx(q,vec2(-.75,.35),vec2(.34,.8),.06)*step(.06,R.y)+vec3(.75,.86,1.)*1.6*bx(q,vec2(1.5,-.4),vec2(.22,1.1),.08)*step(.06,R.y);
      c+=e*F*2.2+vec3(.35,.5,1.)*pow(1.-nv,3.5)*.4;float ed=min(uIn<1.05?uIn-w:9.,uOut>0.?w-uOut:9.);c+=vec3(1.,.36,.12)*2.6*exp(-ed*70.);gl_FragColor=vec4(c,1.);}` })); ball.castShadow = true;
  armG.updateMatrixWorld(true);
  const F = [form(rover.group, 2.7, 'x'), form(sat.group, 3.7, 'x', .5), form(armG, 2.25, 'y'), form(ball, 2.1, 'y')];

  // ---- points on each surface, sorted so what leaves first lands first
  let q = 17; const R = () => (q = q * 16807 % 2147483647) / 2147483647, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), full = new THREE.Matrix4();
  function sample({ holder, H }) {
    const tri = [], cum = []; let sum = 0; rig.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(rig.matrixWorld).invert();
    holder.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const g = o.geometry, p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3, st = Math.max(1, Math.floor(n / 6000)); full.multiplyMatrices(inv, o.matrixWorld); const col = o.material.color || new THREE.Color(.45, .6, .85); for (let i = 0; i < n; i += st) { const id = k => ix ? ix.getX(i * 3 + k) : i * 3 + k; a.fromBufferAttribute(p, id(0)).applyMatrix4(full); b.fromBufferAttribute(p, id(1)).applyMatrix4(full); c.fromBufferAttribute(p, id(2)).applyMatrix4(full); const A0 = [a.x, a.y, a.z], e1 = [b.x - a.x, b.y - a.y, b.z - a.z], e2 = [c.x - a.x, c.y - a.y, c.z - a.z], ar = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) * st; if (!(ar > 0)) continue; sum += ar; tri.push([A0, e1, e2, col]); cum.push(sum); } });
    const out = []; for (let i = 0; i < NB; i++) { const v = R() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < v ? lo = m + 1 : hi = m; } const [P, e1, e2, col] = tri[lo]; let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const x = P[0] + e1[0] * u + e2[0] * w, y = P[1] + e1[1] * u + e2[1] * w, z = P[2] + e1[2] * u + e2[2] * w; out.push([x, y, z, wipeAt(x, y, z, H), col.r, col.g, col.b]); } return out.sort((m, n) => m[3] - n[3]);
  }
  const cloud = [...Array(NB)].map(() => { const an = R() * 6.283, rr = 1.7 + R() * 2.2, y = R() * 2.6; return [Math.cos(an) * rr, y, Math.sin(an) * rr, y / 2.6, .5, .55, .62]; }).sort((m, n) => m[3] - n[3]);
  const P = [cloud, ...F.map(sample)], pack = L => { const p = new Float32Array(NB * 4), k = new Float32Array(NB * 3); L.forEach((v, i) => { p.set(v.slice(0, 4), i * 4); k.set(v.slice(4), i * 3); }); return { p: new THREE.InstancedBufferAttribute(p, 4), k: new THREE.InstancedBufferAttribute(k, 3) }; }, bufs = P.map(pack);
  const bg = new THREE.InstancedBufferGeometry(), src = new THREE.IcosahedronGeometry(1, 1); src.deleteAttribute('uv'); { const p = src.attributes.position, n = src.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); } bg.setAttribute('position', src.attributes.position); bg.setAttribute('normal', src.attributes.normal); bg.instanceCount = NB; bg.setAttribute('h', new THREE.InstancedBufferAttribute(new Float32Array(NB * 3).map(() => R()), 3));
  const BU = { u: { value: 0 }, T: { value: 0 } };
  const flight = `attribute vec4 pA,pB;attribute vec3 kA,kB,h;uniform float u,T;varying vec3 vK;
    vec3 bead(out float sc){float l=pA.w*.42+h.x*.05,a=.5+pB.w*.45+h.y*.03;float e=clamp((u-l)/(a-l),0.,1.),m=e*e*(3.-2.*e),k=sin(3.14159*e);vec3 p=mix(pA.xyz,pB.xyz,m);
      float an=m*6.28318*(h.z>.12?1.:2.);p.xz*=1.+k*(.35+1.05*h.x*h.x);p.y+=k*(.15+.95*h.y-.25*h.z);p.y=max(p.y,.03);float s=sin(an),c=cos(an);p.xz=mat2(c,-s,s,c)*p.xz;p+=k*.09*vec3(sin(T*1.3+h.x*40.),sin(T*1.1+h.y*40.),sin(T*1.7+h.z*40.));
      sc=(.0085+.0125*h.z*h.z*h.z)*smoothstep(0.,.035,u-l)*(1.-smoothstep(a+.012,a+.05,u))*(1.+.9*k);vK=mix(mix(kA,kB,m),vec3(.75,.78,.84),.12+.4*k);return p;}\n`;
  const bm = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: .2 }); const bv = x => flight + x.replace('#include <begin_vertex>', 'float sc;vec3 bp=bead(sc);vec3 transformed=position*sc+bp;'); bm.onBeforeCompile = sh => { Object.assign(sh.uniforms, BU); sh.vertexShader = bv(sh.vertexShader); sh.fragmentShader = 'varying vec3 vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vK;'); };
  const bd = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); bd.onBeforeCompile = sh => { Object.assign(sh.uniforms, BU); sh.vertexShader = bv(sh.vertexShader); };
  const beadsM = new THREE.Mesh(bg, bm); beadsM.customDepthMaterial = bd; beadsM.castShadow = !coarse; beadsM.receiveShadow = true; beadsM.frustumCulled = false; rig.add(beadsM); let leg = -1; const setLeg = i => { if (leg === i) return; leg = i; bg.setAttribute('pA', bufs[i].p); bg.setAttribute('kA', bufs[i].k); bg.setAttribute('pB', bufs[i + 1].p); bg.setAttribute('kB', bufs[i + 1].k); };

  // ---- polished black floor that carries a soft reflection, and a low band of light behind it
  const mr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), res = new THREE.Vector2(1, 1); s.onSize.push((w, h) => { const d = r.getPixelRatio(); res.set(w * d, h * d); mr.setSize(Math.max(2, w * d / 3 | 0), Math.max(2, h * d / 3 | 0)); });
  const tint = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { M: { value: mr.texture }, res: { value: res }, ...tint }, vertexShader: 'varying vec3 w;varying vec3 e;void main(){w=position;vec4 m=modelViewMatrix*vec4(position,1.);e=m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `uniform sampler2D M;uniform vec2 res;uniform vec3 a,b;varying vec3 w,e;
    void main(){vec2 uv=gl_FragCoord.xy/res;float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,d=length(w.xz);vec3 R=vec3(0.);float bl=.05/max(.6,-e.z);for(int i=0;i<14;i++){float k=sqrt((float(i)+.5)/14.),t=float(i)*2.39996+ph;R+=min(texture2D(M,uv+vec2(cos(t)*res.y/res.x*.5,sin(t)*1.6)*k*bl).rgb,5.);}R/=14.;
      float f=.1+.75*pow(1.-abs(normalize(e).y),3.);vec3 c=vec3(.006,.0065,.009)+R*f;c+=mix(b,a,.5)*.13*exp(-d*d*.16);vec3 n=normalize(w-cameraPosition);c=mix(c,mix(a,b,smoothstep(-.45,.45,n.x))*.36+vec3(.0015,.002,.004),smoothstep(3.,26.,d));gl_FragColor=vec4(c,1.);}` })); sc.add(floor);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(7, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .55 })); shade.position.y = .002; shade.receiveShadow = true; shade.renderOrder = 2; sc.add(shade);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: tint, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 d;void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(a,b,smoothstep(-.45,.45,n.x))*(.29*exp(-y*6.)+.07*exp(-y*2.))+vec3(.0015,.002,.004);gl_FragColor=vec4(c,1.);}' })); sky.renderOrder = -5; sc.add(sky);
  function reflectPass() {
    floor.visible = shade.visible = sky.visible = false; world.scale.y = -1; world.updateMatrixWorld(true); rigInv.value.copy(rig.matrixWorld).invert(); key.position.y *= -1; rim.position.y *= -1; key.castShadow = false; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(mr); r.render(sc, cam); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; key.castShadow = true; key.position.y *= -1; rim.position.y *= -1; world.scale.y = 1; world.updateMatrixWorld(true); rigInv.value.copy(rig.matrixWorld).invert(); floor.visible = shade.visible = sky.visible = true;
  }

  // ---- the running order
  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec), legs = [[.25, .37], [.47, .59], [.69, .81]]; let mx = 0, my = 0, ex = 0, ey = 0, start = reduced || window.__cap && !window.__intro ? 1 : 0, turn = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const C = { ry: track([[0, -.62], [.24, -.2], [.31, -.1], [.4, -.8], [.48, -.7], [.53, .2], [.64, .1], [.75, .5], [.86, -.15], [1, .25]]), h: track([[0, 1.15], [.24, .85], [.42, .95], [.58, 1.2], [.68, 1], [.86, .8], [1, .8]]), d: track([[0, 6.4], [.24, 5.9], [.31, 7.6], [.42, 7.4], [.53, 7.9], [.64, 7], [.75, 7.6], [.86, 6.2], [1, 5.7]]), ly: track([[0, .92], [.24, .88], [.42, 1.35], [.64, 1.12], [.86, 1], [1, 1]]) };
  const T0 = [[.2, .085, .035], [.05, .09, .24], [.13, .07, .19], [.06, .13, .26]], T1 = [[.09, .06, .16], [.14, .09, .3], [.27, .11, .05], [.2, .11, .12]], mixT = (L, f, o) => { const i = Math.min(3, Math.floor(f)), j = Math.min(3, i + 1), k = f - i; o.setRGB(...L[i].map((v, n) => lerp(v, L[j][n], k))); };
  s.moving = [{ get o() { return rig; }, r: 1e4 }];
  s.go((dt, t) => {
    const p = prog(dt); start = Math.min(1, start + dt / 3.2); ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3; if (!reduced) turn += dt;
    let li = 0, u = 1, at = 0; if (p < legs[0][0]) { u = lerp(.12, 1, 1 - Math.pow(1 - start, 1.6)); } else { for (let i = 0; i < 3; i++) if (p >= legs[i][0]) { li = i + 1; u = clamp((p - legs[i][0]) / (legs[i][1] - legs[i][0])); at = i + smooth(0, 1, u); } }
    setLeg(li); BU.u.value = u * 1.03; BU.T.value = turn; beadsM.visible = u < 1; F.forEach((f, i) => { let a = -1, o = 0; if (i === li) a = u >= 1 ? 9 : (u * 1.03 - .5 - .03) / .45; if (i === li - 1) { a = 9; o = (u * 1.03 - .02) / .42; } f.u.uIn.value = a; f.u.uOut.value = o; f.holder.visible = a > 0 && o < 1.1; });
    const idle = u >= 1 ? 1 : 0; sat.group.rotation.y = 0; const swing = li === 2 && idle ? smooth(legs[1][1], legs[1][1] + .04, p) * (1 - smooth(legs[2][0] - .035, legs[2][0], p)) : 0; if (F[2].holder.visible) pose(turn, reduced ? 0 : swing);
    ball.material.uniforms.spin.value = .415 + (reduced ? 0 : turn * .008);
    const wide = s.w / s.h > 1.1; rig.rotation.y = C.ry(p) + ex * .35 + (reduced ? 0 : Math.sin(turn * .22) * .09) + (1 - Math.pow(start, .5)) * -1.2; cam.position.set(0, C.h(p) - ey * .3, C.d(p) * (wide ? 1 : 1.2)); cam.lookAt(0, C.ly(p), 0); cam.setViewOffset(s.w, s.h, wide ? -s.w * lerp(.215, .185, smooth(.08, .16, p)) : 0, wide ? 0 : s.h * .17, s.w, s.h);
    { const g = Math.max(0, 1 - Math.abs(at - 1)); key.intensity = lerp(3.9, 1.5, g); sc.environmentIntensity = lerp(1.25, .6, g); } mixT(T0, at, tint.a.value); mixT(T1, at, tint.b.value); cam.updateMatrixWorld(); reflectPass(); say(p);
  });
}
