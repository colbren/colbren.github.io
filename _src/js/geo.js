// GeoCloak: the photo comes apart in depth. Each region's height is how much it helped the model name the place.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { stage, scrub, track, beats, texture, lerp, smooth, reduced } from './kit.js';
const host = document.querySelector('[data-geo]');
if (host) boot().catch(e => { console.warn(e); host.classList.add('nogl'); });
async function boot() {
  const s = stage(host, { shadows: true, tone: 1 }), r = s.r; r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.PCFShadowMap;
  const [photo, mask] = await Promise.all([texture('/assets/img/geocloak-photo.webp'), texture('/assets/img/geocloak-masks.webp', { srgb: false })]);
  const sc = new THREE.Scene(), bg = new THREE.Color(0xecebe7); sc.background = bg; const cam = new THREE.PerspectiveCamera(28, 1, .1, 40); s.draw = () => r.render(sc, cam); s.onSize.push((w, h) => { cam.aspect = w / h; cam.fov = w / h < .9 ? 40 : 28; cam.updateProjectionMatrix(); });
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-1.6, 3, 4.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.001; Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 10 }); sc.add(key);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .2 })); wall.position.z = -.35; wall.receiveShadow = true; sc.add(wall);
  const G = new THREE.Group(); sc.add(G);
  // order in the atlas (origin bottom-left after flip): 0 courthouse, 1 state flag, 2 US flag, 3 small roof
  const cell = [[0, .5], [.5, .5], [0, 0], [.5, 0]], heat = [0xf47a2c, 0xe8102e, 0x93a3b3, 0xf6c04e], score = [.86, 1.32, .06, .56], U = { k: { value: 0 }, hot: { value: 0 }, cut: { value: 0 } };
  const vs = `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { p: { value: photo }, m: { value: mask }, ...U }, vertexShader: vs, fragmentShader: `uniform sampler2D p,m;uniform float k,hot,cut;varying vec2 v;float M(vec2 o){return texture2D(m,v*.5+o).r;}void main(){vec3 c=texture2D(p,v).rgb;float g=dot(c,vec3(.3,.59,.11));float a=max(max(M(vec2(0.,.5)),M(vec2(.5,.5))),max(M(vec2(0.)),M(vec2(.5,0.))));vec3 d=mix(c,vec3(g)*.7+.22,k*.82);d=mix(d,vec3(.8,.79,.77),a*k*.9);gl_FragColor=vec4(d,1.);
    #include <colorspace_fragment>
    }` })); base.material.shadowSide = THREE.DoubleSide; base.castShadow = true; base.receiveShadow = true; G.add(base);
  const layers = cell.map((o, i) => {
    const u = { p: { value: photo }, m: { value: mask }, o: { value: new THREE.Vector2(...o) }, h: { value: new THREE.Color(heat[i]) }, a: { value: 0 }, gone: { value: 0 }, side: { value: 0 }, flat_: { value: i === 1 ? .6 : i === 0 ? .12 : 0 }, ...U }; const g = new THREE.Group(); G.add(g);
    const fs = `uniform sampler2D p,m;uniform vec2 o;uniform vec3 h;uniform float a,gone,side,k,hot,flat_;varying vec2 v;float H(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}void main(){float q=texture2D(m,v*.5+o).r;if(q<.5||a<.004)discard;vec2 b=floor(v*110.);float n=H(b)*.72+.28*H(floor(v*22.));if(n<gone)discard;vec3 c=texture2D(p,v).rgb;float g=dot(c,vec3(.3,.59,.11));vec3 d=mix(c,h*(mix(g,.62,flat_)*1.15+.32),hot*.88);if(side>.5)d=mix(mix(vec3(.93),c,.25),h,hot)*.72;d=mix(d,h*1.5,smoothstep(gone-.06,gone,n)*0.+step(n,gone+.05)*step(.001,gone));gl_FragColor=vec4(d,1.);
      #include <colorspace_fragment>
      }`; const N = i === 0 ? 9 : 7, L = [];
    for (let j = 0; j < N; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...u, side: { value: j < N - 1 ? 1 : 0 } }, vertexShader: vs, fragmentShader: fs })); if (j === N - 1) { m.castShadow = true; m.material.shadowSide = THREE.DoubleSide; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.customDepthMaterial.onBeforeCompile = sh => { sh.uniforms.mk = { value: mask }; sh.uniforms.of = u.o; sh.uniforms.gn = u.gone; sh.vertexShader = 'varying vec2 vq;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvq=uv;'); sh.fragmentShader = 'uniform sampler2D mk;uniform vec2 of;uniform float gn;varying vec2 vq;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(texture2D(mk,vq*.5+of).r<.5||gn>.5)discard;'); }; } g.add(m); L.push(m); }
    return { g, L, u, s: score[i] };
  });
  // Shadow of the raised pieces falls on the photo
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShadowMaterial({ opacity: .34 })); catcher.position.z = .002; catcher.receiveShadow = true; G.add(catcher);
  const sec = document.querySelector('[data-flight]'), prog = scrub(sec), say = beats(sec), tags = [...host.parentElement.querySelectorAll('[data-tag]')]; let mx = 0, my = 0, ex = 0, ey = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const K = { lift: track([[0, 0], [.2, 0], [.42, 1], [.84, 1], [1, .5]]), hot: track([[0, 0], [.36, 0], [.5, 1], [.74, 1], [.86, .15], [1, 0]]), ry: track([[0, -.16], [.2, -.22], [.44, -.66], [.62, .5], [.8, .34], [1, -.12]]), rx: track([[0, .03], [.44, .2], [.62, .16], [1, .04]]), d: track([[0, 5.4], [.44, 5.6], [.62, 5], [1, 5.6]]), gone: track([[0, 0], [.76, 0], [.9, 1.05], [1, 1.05]]) }; const v = new THREE.Vector3(), pins = { maine: [1, .22, -.28], court: [0, -.05, .62], us: [2, .26, -.1] };
  s.go((dt, t) => {
    const p = prog(dt), lf = K.lift(p); ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3; U.k.value = lf; U.hot.value = K.hot(p); const wide = s.w / s.h > 1.1;
    layers.forEach((l, i) => { const z = lf * l.s * .62; l.u.a.value = lf; l.g.visible = lf > .003; l.L.forEach((m, j) => { m.position.z = z - (l.L.length - 1 - j) * .0045 * (.2 + lf) + .003 * (i + 1); }); l.u.gone.value = i === 1 || i === 0 ? K.gone(p) : 0; });
    catcher.material.opacity = .34 * lf; G.rotation.set(K.rx(p) + ey * .1, K.ry(p) + ex * .3 + (reduced ? 0 : Math.sin(t * .3) * .02), 0); G.position.set(0, 0, 0); cam.position.set(0, 0, K.d(p) * (wide ? 1 : 1.12)); cam.lookAt(0, 0, 0); cam.setViewOffset(s.w, s.h, wide ? -s.w * .17 : 0, wide ? 0 : s.h * .13, s.w, s.h); cam.updateMatrixWorld(); G.updateMatrixWorld();
    for (const el of tags) { const [i, x, y] = pins[el.dataset.tag]; v.set(x, y, lf * score[i] * .62 + .01).applyMatrix4(G.matrixWorld).project(cam); const o = smooth(.5, .56, p) * (1 - smooth(.72, .77, p)); el.style.opacity = o; el.style.transform = `translate(${(v.x * .5 + .5) * s.w}px,${(-v.y * .5 + .5) * s.h}px)`; }
    say(p);
  });
}
