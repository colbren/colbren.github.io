// Red desert ground shared by the rover page and the home page: photoscanned soil, stones and cliff rock under a dusty sky.
import * as THREE from 'three';
import { clamp, lerp, smooth, coarse } from './kit.js';
import { scan, models, terrain, chain, scatter, wrap, NOISE, NOISE_T, noiseTex } from './photo.js';

function noise() { // seeded value noise
  const P = new Float32Array(65536); let s = 42; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; P[i] = s / 2147483647; }
  const g = (x, y) => P[((x & 255) << 8) | (y & 255)], f = t => t * t * (3 - 2 * t);
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y); return lerp(lerp(g(X, Y), g(X + 1, Y), u), lerp(g(X, Y + 1), g(X + 1, Y + 1), u), v) * 2 - 1; };
}
export const n2 = noise(), fbm = (x, y, o) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 7.1; y = y * 2.03 - 3.7; a *= .5; } return s; };
let open = null; // a compass direction to keep clear, so the horizon and sky show there
const mesa = (x, z) => { const r = Math.hypot(x, z); if (r < 34) return 0; const a = Math.atan2(z, x), e = fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + r * .012, 4) + .12 - (open === null ? 0 : .3 * smooth(.45, .95, Math.cos(a - open)) * smooth(96, 58, r)), w = fbm(x * .16 + 3, z * .16, 4) * .05; const k = smooth(.04, .1, e + w) * .5 + smooth(.15, .19, e + w) * .3 + smooth(.23, .26, e + w) * .2; return smooth(36, 62, r) * k * 15 + smooth(34, 60, r) * fbm(x * .09, z * .09, 4) * 2.4; };
export const H = (x, z) => fbm(x * .07, z * .07, 5) * 2.6 + fbm(x * .5 + 40, z * .5, 3) * .16 + mesa(x, z);
export const SUN = new THREE.Vector3(-.62, .3, -.5).normalize();

// Tyre tracks pressed into the soil, lit by the same low sun: a ribbon with two raised edges and a bar for every cleat.
// a.x runs along the track (rep: how many cleats per unit), a.y across it.
export function treads(u, sunD, rep) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...u, rep: { value: rep }, S: { value: sunD }, nz: { value: noiseTex() } },
    vertexShader: 'attribute vec2 a;varying vec2 v;varying vec3 q;varying float d;void main(){v=a;q=position;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float at,rep${u.uMode ? ',uMode' : ''};uniform vec3 S;varying vec2 v;varying vec3 q;varying float d;${NOISE_T}
      float ht(float s,float x){float r=fbz(q.xz*9.)-.5,c=fract(s),b=smoothstep(.0,.16,c)*smoothstep(.62,.46,c),in_=smoothstep(.98,.8,abs(x)+r*.12);return in_*(-1.+.62*b)+.85*exp(-pow((abs(x)-.98-r*.1)*7.5,2.));}
      void main(){if(v.x>at)discard;float x=(v.y-.5)*2.5,s=v.x*rep,w=fwidth(s),fine=smoothstep(.75,.2,w);vec2 T=normalize(vec2(dFdx(q.x)*dFdy(v.y)-dFdy(q.x)*dFdx(v.y),dFdx(q.z)*dFdy(v.y)-dFdy(q.z)*dFdx(v.y))+1e-9)*sign(dFdx(v.x)*dFdy(v.y)-dFdy(v.x)*dFdx(v.y)),N=vec2(-T.y,T.x);
        float e=.05,h=ht(s,x),hs=(ht(s+e,x)-ht(s-e,x))/(2.*e)*.34*fine,hx=(ht(s,x+e)-ht(s,x-e))/(2.*e)*.2,g=fbz(q.xz*22.)-.5;vec2 sl=T*hs+N*hx;float lit=dot(normalize(vec3(-sl.x,1.,-sl.y)),S)/S.y;
        float a=smoothstep(1.25,1.02,abs(x)+g*.16)*smoothstep(at,at-.004,v.x)*smoothstep(${u.uMode ? '30.,10.' : '26.,9.'},d)*(.86+.3*g);
        // below 1 it darkens the ground beneath, above 1 it catches the sun
        float k=clamp(.5+.5*lit,.18,1.75)*mix(1.,.8,smoothstep(0.,-1.,h));k=mix(1.,k,a);${u.uMode ? 'k=mix(k,1.,uMode);' : ''}gl_FragColor=vec4(vec3(.5*k),1.);}`,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor }); // result = ground x 2 x this
}

export async function makeMars(r, sc, { mode = { value: 0 }, wheels = { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -99, 0)) }, sunD = SUN, clear = null } = {}) {
  open = clear;
  const [A, B, C, rocks, paint, concrete] = await Promise.all([scan('laterite'), scan('redmud'), scan('rockface'), models('rocks'), scan('paint'), scan('concrete')]);
  const dim = m => chain(m, 'dim', sh => { sh.uniforms.uMode = mode; sh.fragmentShader = 'uniform float uMode;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=1.-uMode*.93;outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.33)))*vec3(.7,.9,1.1),uMode*.8);\n#include <opaque_fragment>'); });
  // air: butterscotch haze, brighter and bluer around a small sun, as in photographs from the surface
  const hz = new THREE.Color(0xc49a76), sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { m: mode, s: { value: sunD }, h: { value: hz } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float m;uniform vec3 s,h;varying vec3 d;${NOISE}void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(h,vec3(.44,.34,.28),smoothstep(0.,.34,y));c=mix(c,vec3(.21,.175,.17),smoothstep(.2,.95,y));float k=max(dot(n,s),0.);c+=vec3(1.,.74,.52)*pow(k,9.)*.34+vec3(.95,.92,.95)*pow(k,70.)*.55+vec3(1.,.95,.88)*pow(k,2600.)*22.;float cl=fbz(vec2(atan(n.x,n.z)*2.2,y*9.)+3.);c*=1.+.1*(cl-.5)*smoothstep(.02,.2,y)*smoothstep(.8,.3,y);c=mix(c,vec3(.027,.035,.047),m);gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; sc.add(sky);
  // ground
  const seg = coarse ? 260 : 460, gs = 150, g = new THREE.PlaneGeometry(1, 1, seg, seg).rotateX(-Math.PI / 2), ps = g.attributes.position, warp = v => { const a = Math.abs(v * 2), t = a * .28 + a * a * a * .72; return Math.sign(v) * t * gs * .5; };
  for (let i = 0; i < ps.count; i++) { const x = warp(ps.getX(i)), z = warp(ps.getZ(i)); ps.setXYZ(i, x, H(x, z), z); } g.computeVertexNormals();
  const gm = terrain(new THREE.MeshStandardMaterial({ roughness: 1 }), { a: A, b: B, rock: C, sa: .36, sb: .42, sr: .11, bump: 1.25, mix: 'smoothstep(.36,.62,fbz(p*.24+3.)+.10*(vnz(p*2.7)-.5))', uniforms: { wh: wheels }, head: `uniform vec3 wh[4];float rip(vec2 p){vec2 q=p+vec2(fbz(p*.7),fbz(p*.7+9.))*1.1;return sin(q.x*17.+q.y*5.)*.5+.5;}`,
    tint: `float gl=dot(gc,vec3(.3,.5,.2));gc=mix(gc,gl*vec3(1.62,.98,.66),.7)*vec3(1.75,1.66,1.6);gc*=mix(.72,1.2,fbz(p*.09+1.));float sn=smoothstep(.46,.62,fbz(p*.21+7.))*smoothstep(.86,.96,normalize(vGn).y);gc=mix(gc,vec3(.43,.262,.168)*(.8+.4*fbz(p*5.)),sn*.6);gn.xy*=1.-.45*sn;gc/=1.+1.6*max(0.,dot(gc,vec3(.33))-.42);
      vec3 bnd=vec3(1.)-.3*smoothstep(.35,.65,vnz(vec2(vGw.y*1.7+fbz(p*.05)*4.,3.)))*smoothstep(30.,46.,length(vGw.xz));gc*=bnd;
      {vec3 c4=(wh[0]+wh[1]+wh[2]+wh[3])*.25;vec2 f4=normalize((wh[0]-wh[1]).xz+1e-5),dd=vGw.xz-c4.xz,lo=vec2(dot(dd,f4),dot(dd,vec2(-f4.y,f4.x)));float bx=length(max(abs(lo)-vec2(.26,.16),0.)),ao=1.-.42*smoothstep(.42,0.,bx);for(int i=0;i<4;i++){vec2 e=vGw.xz-wh[i].xz,l=vec2(dot(e,f4),dot(e,vec2(-f4.y,f4.x)));ao*=1.-.72*smoothstep(.17,.02,length(max(abs(l)-vec2(.02,.05),0.)));}gc*=ao;}` });
  chain(gm, 'rip', sh => { sh.fragmentShader = sh.fragmentShader.replace('normal=normalize(normal+(viewMatrix*vec4(gn.x', '{float k=smoothstep(18.,5.,length(vViewPosition))*sn,e=.02,r0=rip(vGw.xz);vec3 q=vec3(rip(vGw.xz+vec2(e,0.))-r0,0.,rip(vGw.xz+vec2(0.,e))-r0)/e;normal=normalize(normal-(viewMatrix*vec4(q,0.)).xyz*.011*k*smoothstep(.45,.6,fbz(vGw.xz*.5+20.)));}normal=normalize(normal+(viewMatrix*vec4(gn.x'); });
  const ground = new THREE.Mesh(g, dim(gm)); ground.receiveShadow = true; sc.add(ground);
  // scanned rock, stained by the soil, with dust on top and around the base
  const stained = (m, k = 1) => dim(chain(m.clone(), 'dust' + k, sh => { sh.uniforms.nz = { value: noiseTex() }; sh.vertexShader = 'varying vec3 vDn,vDp;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec3 n=objectNormal;vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nn=mat3(instanceMatrix)*n;q=instanceMatrix*q;\n#endif\nvDn=mat3(modelMatrix)*n;vDp=(modelMatrix*q).xyz;}'); sh.fragmentShader = `varying vec3 vDn,vDp;${NOISE_T}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.38,.96,.74),.66)*1.1;float n=fbz(vDp.xz*3.+vDp.y);float du=smoothstep(.45,.95,normalize(vDn).y+(n-.5)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.25,.155)*(.75+.5*n),du*.6*${k.toFixed(2)});}`); }));
  const unit = (list, flat = 1, k0 = 0xffffff, lo = null, near = .02) => { const { g: g0, m } = list[0], q = g0.clone(), l = lo?.[0].g.clone(); q.computeBoundingBox(); const b = q.boundingBox.clone(), k = 2 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z); for (const e of [q, l]) e?.translate(-(b.max.x + b.min.x) / 2, -b.min.y, -(b.max.z + b.min.z) / 2).scale(k, k * flat, k).translate(0, -.42, 0); const w = stained(m); w.color.set(k0); return { g: q, lo: l, m: w, near }; };
  const big = [0, 1, 2].map(i => unit(rocks[`big${i}_0`], 1, 0xffffff, rocks[`biglo${i}_0`], .06)), mid = [0, 1, 2, 3].map(i => unit(rocks['mid_' + i], 1, 0xa08c80, rocks['midlo_' + i], .025)), small = [0, 1, 2, 3, 4].map(i => unit(rocks['small_' + i], 1, 0xa89488, rocks['smalllo_' + i], .013));
  const sun = new THREE.DirectionalLight(0xffcfa4, 4.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); sc.add(sun, sun.target);
  // light bounced from sky and soil
  { const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(); es.add(sky.clone(), new THREE.Mesh(new THREE.SphereGeometry(150, 32, 12, 0, 6.2832, Math.PI * .505, Math.PI * .5), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { s: { value: sunD } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 s;varying vec3 d;${NOISE}void main(){vec3 n=normalize(d);float a=smoothstep(0.,-.7,n.y);vec2 q=n.xz/max(.08,-n.y);gl_FragColor=vec4(mix(vec3(.46,.29,.19),vec3(.15,.085,.055),a)*(.55+.9*fbz(q*2.))*(.8+.4*dot(normalize(n.xz+1e-4),-normalize(s.xz))),1.);}` }))); sc.environment = pm.fromScene(es, .012, .1, 300).texture; pm.dispose(); }
  return { sky, ground, sun, hz, dim, big, mid, small, stained, scans: { paint, concrete }, wrap: (m, o) => wrap(m, C, o), sunD };
}
