// WorldWalk in the browser: rotation is a line, not a circle. Keep turning and each street hands you to the next city.
// Blending follows the team's viewer (github.com/afifi-yusuf/worldwalk): curved cut, colour match, five-band blend.
import * as THREE from 'three';
import { stage, texture, reduced, small, clamp, coarse } from './kit.js';
import route from './route.json';

const D = Math.PI / 180, N = route.cities.length, T0 = 20, T1 = 1190;
document.querySelectorAll('[data-pano]').forEach(h => boot(h).catch(e => { console.warn(e); h.classList.add('nogl'); }));

async function boot(host) {
  const ui = q => host.querySelector(q), s = stage(host.querySelector('.pano-gl'), { maxDpr: 2 });
  s.r.toneMapping = THREE.NoToneMapping;
  const grey = new THREE.DataTexture(new Uint8Array([12, 12, 13, 255]), 1, 1); grey.needsUpdate = true;
  const curves = route.fit.map(f => { const t = new THREE.DataTexture(new Uint8Array(f.curve), 1, 128, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  const tex = Array(N).fill(null), wait = Array(N).fill(null);
  const load = i => i < 0 || i >= N ? null : wait[i] ||= texture(`/assets/pano/sfkyo-${i}${small ? '-2k' : ''}.webp`).then(t => { t.wrapS = THREE.RepeatWrapping; s.r.initTexture(t); tex[i] = t; });
  const u = { A: { value: grey }, B: { value: grey }, curve: { value: curves[0] }, oA: { value: 0 }, oB: { value: 0 }, yaw: { value: 0 }, pitch: { value: 0 }, tanF: { value: 1 }, asp: { value: 1 }, seam: { value: 9 }, gA: { value: new THREE.Vector3(1, 1, 1) }, gB: { value: new THREE.Vector3(1, 1, 1) }, show: { value: 0 }, dim: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ depthTest: false, uniforms: u,
    vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform sampler2D A,B,curve;uniform float oA,oB,yaw,pitch,tanF,asp,seam,show,dim;uniform vec3 gA,gB;varying vec2 v;
      const float PI=3.14159265;const float BL=.5236;
      vec2 P(float lon,float lat){return vec2(fract(lon/(2.*PI)+.5),lat/PI+.5);}
      float X(float p,float w){float t=clamp(p/max(w,1e-5)+.5,0.,1.);return t*t*(3.-2.*t);}
      void main(){
        vec3 r=normalize(vec3(v.x*asp*tanF,v.y*tanF,-1.));float c=cos(pitch),s=sin(pitch);
        vec3 d=vec3(r.x,r.y*c-r.z*s,r.y*s+r.z*c);float az=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.)),lon=yaw+az;
        float bend=(texture2D(curve,vec2(.5,lat/PI+.5)).r*2.-1.)*.31416;float past=az-seam-bend;
        vec3 ga=mix(vec3(1.),gA,1.-smoothstep(0.,1.309,-past)),gb=mix(vec3(1.),gB,1.-smoothstep(0.,1.309,past));
        vec2 ua=P(lon+oA,lat),ub=P(lon+oB,lat);vec3 col;
        if(past<-BL*.5)col=textureLod(A,ua,0.).rgb*ga;else if(past>BL*.5)col=textureLod(B,ub,0.).rgb*gb;
        else{vec3 a=textureLod(A,ua,0.).rgb*ga,b=textureLod(B,ub,0.).rgb*gb;col=vec3(0.);
          for(int i=0;i<5;i++){vec3 an=textureLod(A,ua,float(i+1)).rgb*ga,bn=textureLod(B,ub,float(i+1)).rgb*gb;col+=mix(a-an,b-bn,X(past,BL*exp2(.7*float(i-5))));a=an;b=bn;}
          col+=mix(a,b,X(past,BL));}
        vec3 g=pow(max(col,0.),vec3(1./2.2));float l=dot(g,vec3(.299,.587,.114));g=mix(vec3(l),g,1.08);g=(g-.5)*1.07+.5;
        g*=1.-.3*smoothstep(.35,1.1,length(v*vec2(asp,1.))/length(vec2(asp,1.)));
        float ln=1.-smoothstep(.0,.0035,abs(past));float ed=1.-smoothstep(0.,.0016,abs(abs(past)-BL*.5));
        g=mix(g,vec3(1.,.82,.24),show*max(ln,ed*.55));g+=show*vec3(1.,.82,.24)*.1*step(abs(past),BL*.5);
        gl_FragColor=vec4(clamp(g,0.,1.)*dim,1.);}` });
  const sc = new THREE.Scene(), cam = new THREE.Camera(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q);
  s.draw = () => s.r.render(sc, cam);

  const start = +(host.dataset.start || 58); let held = false, tr = start, vel = 0, pitch = 0, tp = 0, auto = !reduced, drag = null, idle = 0, dim = 0, city = -1, jump = null, showT = 0, zoom = 1, tz = 1;
  const city$ = ui('[data-city]'), by$ = ui('[data-by]'), head = ui('[data-head]'), rib = ui('[data-ribbon]'), play = ui('[data-play]'), seamB = ui('[data-seams]'), marks = ui('[data-marks]');
  const at = x => { let k = 0; while (k < N - 1 && x > route.seams[k]) k++; return k; };
  const pct = x => (x - T0) / (T1 - T0) * 100;
  if (marks) { marks.innerHTML = route.cities.map((c, i) => { const a = i ? route.seams[i - 1] : T0, b = i < N - 1 ? route.seams[i] : T1; return `<button type="button" data-go="${i}" style="left:${pct(a)}%;width:${pct(b) - pct(a)}%"><span>${c}</span></button>`; }).join(''); marks.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const i = +b.dataset.go, a = i ? route.seams[i - 1] : T0, z = i < N - 1 ? route.seams[i] : T1; go(i === 0 ? start : a + Math.min(70, (z - a) / 2)); }); }
  function go(x) { load(at(x)); load(at(x) - 1); load(at(x) + 1); jump = { from: tr, to: x, t: 0 }; vel = 0; }
  function setAuto(v) { auto = v; if (play) { play.setAttribute('aria-pressed', v); play.textContent = v ? 'Pause' : 'Turn'; } }
  setAuto(auto);
  play?.addEventListener('click', () => setAuto(!auto));
  seamB?.addEventListener('click', () => { showT = showT ? 0 : 1; seamB.setAttribute('aria-pressed', !!showT); });
  const el = s.canvas; el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; el.setPointerCapture(e.pointerId); host.classList.add('drag'); jump = null; vel = 0; });
  el.addEventListener('pointermove', e => { if (!drag) return; const k = 2 * Math.atan(u.tanF.value) / D / s.h, dx = (drag.x - e.clientX) * k * 1.1, now = performance.now(), dt = Math.max(8, now - drag.t) / 1000; tr += dx; vel = vel * .6 + dx / dt * .4; if (!coarse) tp = clamp(tp + (e.clientY - drag.y) * k * D * .7, -.5, .5); drag = { x: e.clientX, y: e.clientY, t: now }; idle = 0; });
  const up = () => { if (drag && performance.now() - drag.t > 90) vel = 0; drag = null; host.classList.remove('drag'); idle = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  host.tabIndex = 0; host.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { vel += e.key === 'ArrowRight' ? 45 : -45; vel = clamp(vel, -120, 120); idle = 0; e.preventDefault(); } if (e.key === ' ' && e.target === host) { setAuto(!auto); e.preventDefault(); } });
  // Dragging on the strip scrubs the whole trip
  if (rib) { let on = false; const mv = e => { const b = rib.getBoundingClientRect(); jump = null; vel = 0; idle = 0; tr = clamp(T0 + (e.clientX - b.left) / b.width * (T1 - T0), T0, T1); }; rib.addEventListener('pointerdown', e => { if (e.target.closest('button') && e.pointerType === 'touch') return; on = true; rib.setPointerCapture(e.pointerId); mv(e); }); rib.addEventListener('pointermove', e => on && mv(e)); addEventListener('pointerup', () => on = false); }

  s.onSize.push((w, h) => { u.asp.value = w / h; });
  await Promise.all([load(at(start)), load(at(start) + 1)]); setTimeout(() => { for (let i = 0; i < N; i++) load(i); }, 1200);
  s.go(dt => {
    idle += dt; if (held) { vel = 0; idle = 0; dim = 1; }
    if (jump) { jump.t += dt / 1.1; const t = jump.t; if (t >= .5 && !jump.moved) { const k = at(jump.to); if (tex[k]) { tr = jump.to; jump.moved = 1; } else jump.t = .5; } if (t >= 1) jump = null; }
    else if (!drag) { const want = auto && idle > .6 ? 9 : 0; vel += (want - vel) * (1 - Math.exp(-dt * (Math.abs(vel) > 14 ? 2.6 : 1.5))); tr += vel * dt; if (tr > T1 - 8 && auto) go(start); }
    if (tr < T0) { tr += (T0 - tr) * .15; vel *= .8; } if (tr > T1) { tr += (T1 - tr) * .15; vel *= .8; }
    if (auto && idle > 3) tp *= Math.exp(-dt * .8); pitch += (tp - pitch) * (1 - Math.exp(-dt * 8));
    const k = at(tr); let i = k; // pick which seam is nearest the view
    const prev = k > 0 ? tr - route.seams[k - 1] : 1e9, next = k < N - 1 ? route.seams[k] - tr : 1e9; const j = prev < next ? k - 1 : k; // seam index
    const ja = clamp(j, 0, N - 2), wide = Math.min(prev, next) < 175;
    // Stop short of a street that hasn't arrived yet instead of flashing grey
    const A = ja, B = ja + 1; if (!tex[A]) load(A); if (!tex[B]) load(B);
    u.A.value = tex[A] || tex[B] || grey; u.B.value = tex[B] || tex[A] || grey; u.oA.value = (tex[A] ? route.off[A] : route.off[B]) * D; u.oB.value = (tex[B] ? route.off[B] : route.off[A]) * D;
    u.curve.value = curves[ja]; u.gA.value.fromArray(route.fit[ja].a); u.gB.value.fromArray(route.fit[ja].b);
    let sm = (route.seams[ja] - tr) * D; u.seam.value = clamp(sm, -9, 9);
    u.yaw.value = tr * D; u.pitch.value = pitch + .02; const f = (s.w / s.h < .8 ? 78 : 62) * D; u.tanF.value = Math.tan(f / 2);
    const want = jump ? Math.abs(jump.t - .5) * 2 : 1; dim += (want - dim) * (jump ? 1 : 1 - Math.exp(-dt * 1.6)); u.dim.value = clamp(dim); u.show.value += (showT - u.show.value) * .12;
    if (k !== city) { city = k; if (city$) { city$.classList.remove('in'); void city$.offsetWidth; city$.textContent = route.cities[k]; city$.classList.add('in'); } if (by$) by$.textContent = route.by[k]; marks && [...marks.children].forEach((b, n) => b.toggleAttribute('aria-current', n === k)); }
    if (head) head.style.left = clamp(pct(tr), 0, 100) + '%';
  });
  host.__pano = { get tr() { return tr; }, set tr(v) { tr = v; vel = 0; idle = -9; }, set hold(v) { held = v; }, reset() { tr = start; vel = pitch = tp = 0; jump = null; dim = 1; }, setAuto, seam: v => { showT = v; } };
}
