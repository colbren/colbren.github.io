// Real light and real surfaces: skies and rooms photographed in HDR, and photoscanned ground, rock and plants.
// All CC0 from Poly Haven, converted to small files. *-c.webp is colour; *-n.webp holds normal x, normal y and roughness.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { texture, coarse, small } from './kit.js';
import { SHARPER } from './lux.js';

const DIR = '/assets/real/', PI = Math.PI;
export const NOISE = `float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}float fbz(vec2 p){return vnz(p)*.5+vnz(p*2.03+7.)*.27+vnz(p*4.1+3.)*.15+vnz(p*8.3)*.08;}`;

// The same noise, read from a small repeating picture. Much cheaper where a surface needs it many times per pixel.
export const NOISE_T = NOISE.replace(/float vnz.*$/s, 'uniform sampler2D nz;float vnz(vec2 p){return texture2D(nz,p*.0625).g;}float fbz(vec2 p){return texture2D(nz,p*.0625).r;}');
let nzT = null; export const noiseTex = () => { if (nzT) return nzT;
  const N = 512, C = 16, d = new Uint16Array(N * N * 2), W = 128, h = new Float32Array(W * W); let q = 977; for (let i = 0; i < h.length; i++) h[i] = (q = q * 16807 % 2147483647) / 2147483647;
  const oct = f => { const m = C * f, o = new Float32Array(N * N), ox = f * 37 & 127; for (let y = 0; y < N; y++) { const v = y / N * m, j = v | 0, g = v - j, b = g * g * (3 - 2 * g), r0 = (j + ox) % W * W, r1 = ((j + 1) % m + ox) % W * W; for (let x = 0; x < N; x++) { const u = x / N * m, i = u | 0, t = u - i, a = t * t * (3 - 2 * t), i1 = (i + 1) % m; o[y * N + x] = (h[r0 + i] * (1 - a) + h[r0 + i1] * a) * (1 - b) + (h[r1 + i] * (1 - a) + h[r1 + i1] * a) * b; } } return o; };
  const [a, b, c, e] = [1, 2, 4, 8].map(oct), H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < N * N; i++) { d[i * 2] = H(a[i] * .5 + b[i] * .27 + c[i] * .15 + e[i] * .08); d[i * 2 + 1] = H(a[i]); }
  nzT = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.HalfFloatType); nzT.wrapS = nzT.wrapT = THREE.RepeatWrapping; nzT.magFilter = THREE.LinearFilter; nzT.minFilter = THREE.LinearMipmapLinearFilter; nzT.generateMipmaps = true; nzT.needsUpdate = true; return nzT; };

// ---- HDR photographs, stored as 8-bit log values with a known peak
export async function hdr(name, peak = 64) { const t = await texture(DIR + name + '.webp', { srgb: false, aniso: 4 }); t.wrapS = THREE.RepeatWrapping; t.userData = { peak }; return t; }
const DEC = `vec3 hd(vec3 c,float M){return (exp2(c*log2(1.+64.*M))-1.)/64.;}vec2 eq(vec3 d,float a){return vec2(fract(atan(d.z,d.x)/6.2831853+.5+a),asin(clamp(d.y,-1.,1.))/3.14159265+.5);}`;
// The photograph as a sky dome. turn: 0..1 rotation. band: a sharper strip around the horizon, with the part of the height it covers.
export function dome(t, { R = 200, turn = 0, gain = 1, band = null, y0 = 0, y1 = 1, fog = false, extra = '', grade = '', uniforms = {}, bias = 0, blur = 0, fade = null } = {}) {
  const u = { t: { value: t }, b: { value: band }, M: { value: t.userData.peak }, turn: { value: turn }, gain: { value: new THREE.Color(gain, gain, gain) }, yy: { value: new THREE.Vector2(1 - y1, 1 - y0) }, bias: { value: bias }, o: fade || { value: 1 }, ...uniforms };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, transparent: !!fade, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D t,b;uniform float M,turn,bias,o;uniform vec2 yy;uniform vec3 gain;varying vec3 d;${DEC}${NOISE}${extra}
    void main(){vec3 n=normalize(d);vec2 q=eq(n,turn);vec2 dx=dFdx(q),dy=dFdy(q);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);float k=exp2(bias);vec3 c=${blur ? `vec3(0.);{vec3 T=normalize(cross(n,vec3(0.,1.,.01))),B=cross(n,T);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;for(int i=0;i<44;i++){float a=float(i)*2.39996+ph*.2,l=sqrt((float(i)+.5)/44.)*${blur.toFixed(3)};c+=hd(textureLod(t,eq(normalize(n+(T*cos(a)+B*sin(a))*l),turn),${Math.max(0, Math.log2(blur * 2048 / 6.283 / 5)).toFixed(1)}).rgb,M);}c/=44.;}` : 'hd(textureGrad(t,q,dx*k,dy*k).rgb,M);'}${band ? 'float h=(q.y-yy.x)/(yy.y-yy.x);if(h>0.&&h<1.){float s=1./(yy.y-yy.x);vec3 e=hd(textureGrad(b,vec2(q.x,h),dx*vec2(1.,s),dy*vec2(1.,s)).rgb,M);c=mix(c,e,smoothstep(0.,.04,h)*smoothstep(1.,.94,h));}' : ''}c*=gain;${grade}gl_FragColor=vec4(c,o);}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), m); o.renderOrder = -9; o.frustumCulled = false; o.userData.u = u; return o;
}
// Light from the photograph
export function light(r, t, { turn = 0, floor = null, boxes = null } = {}) {
  const sc = new THREE.Scene(), d = dome(t, { R: 20, turn, uniforms: { fl: { value: new THREE.Color(floor ?? 0) } }, extra: 'uniform vec3 fl;', grade: floor === null ? '' : 'c=mix(c,fl,smoothstep(.02,-.1,n.y));' }); sc.add(d);
  for (const { p, s, c = 0xffffff, k = 10 } of boxes || []) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 v;void main(){vec2 q=min(v,1.-v);float a=smoothstep(0.,.18,q.x)*smoothstep(0.,.18,q.y);gl_FragColor=vec4(c*(1.-.45*length(v-.5)),a);}' })); m.position.set(...p); m.lookAt(0, 0, 0); sc.add(m); }
  const pm = new THREE.PMREMGenerator(r), e = pm.fromScene(sc, 0, .1, 100).texture; pm.dispose(); return e;
}
// Direction of a point in the photograph, after turning it
export const toward = (u, v, turn = 0) => { const a = (u - .5 - turn) * 2 * PI, e = (.5 - v) * PI; return new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); };

// ---- Scanned surfaces
const got = {}, LARGE = new Set(['rockface', 'trail', 'redmud', 'laterite', 'floor', 'table', 'dryground', 'asphalt']), file = (n, k) => `${DIR}${n}-${k}${small && LARGE.has(n) ? '-1k' : ''}.webp`; // phones get half the resolution
export const scan = name => got[name] ??= Promise.all([texture(file(name, 'c'), { aniso: 8 }), texture(file(name, 'n'), { srgb: false, aniso: 8 })]).then(([c, n]) => { for (const t of [c, n]) t.wrapS = t.wrapT = THREE.RepeatWrapping; return { c, n }; });
export const chain = (m, key, f) => { const old = m.onBeforeCompile, ck = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { old.call(this, s, r); f(s); }; m.customProgramCacheKey = () => ck + '|' + key; return m; };
const UNPACK = THREE.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]+;/, x => x + 'mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));');
// Material that uses a scan through the mesh's own UVs
export function skin(sc, { rep = 1, tint = 0xffffff, rough = 1, bump = 1, map = true, ...o } = {}) {
  const f = t => { const k = t.clone(); k.repeat.set(...[].concat(rep, rep).slice(0, 2)); k.needsUpdate = true; return k; };
  const m = new THREE.MeshPhysicalMaterial({ map: map ? f(sc.c) : null, normalMap: f(sc.n), normalScale: new THREE.Vector2(bump, bump), roughness: rough, color: tint, ...o });
  return chain(m, 'pk', s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', UNPACK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*texture2D(normalMap,vNormalMapUv).b,.03,1.);'); });
}
// Material that lays a scan over a mesh from three sides, in the mesh's own space. For parts without useful UVs. amt: how much of the scan's colour shows.
export function wrap(m, sc, { scale = 1, bump = .6, colour = 1, rough = 1, dirt = '', world = false, uniforms = {} } = {}) {
  return chain(m, `wrap${scale}/${bump}/${colour}/${rough}/${world}/${dirt}`, s => { Object.assign(s.uniforms, { wC: { value: sc.c }, wN: { value: sc.n }, nz: { value: noiseTex() } }, uniforms);
    s.vertexShader = 'varying vec3 vOp,vOn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\n${world ? 'q=modelMatrix*q;n=mat3(modelMatrix)*n;' : ''}vOp=q.xyz;vOn=n;}`);
    s.fragmentShader = `varying vec3 vOp,vOn;uniform sampler2D wC,wN;${NOISE_T}${Object.keys(uniforms).map(k => `uniform ${uniforms[k].value?.isColor ? 'vec3' : 'float'} ${k};`).join('')}\nvec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy,${SHARPER}).rgb*w.x+texture2D(t,p.xz,${SHARPER}).rgb*w.y+texture2D(t,p.xy,${SHARPER}).rgb*w.z;}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 oN=normalize(vOn),wW=pow(abs(oN),vec3(6.));wW/=wW.x+wW.y+wW.z;vec3 wP=vOp*${scale.toFixed(3)},wc=tri(wC,wP,wW),wn=tri(wN,wP,wW);float wL=dot(wc,vec3(.3,.6,.1));diffuseColor.rgb*=mix(vec3(1.),wc,${colour.toFixed(3)});float dRough=0.;{vec3 p=vOp;${dirt}}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness*mix(1.,wn.b*1.6,${rough.toFixed(3)})+dRough,.04,1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 t=wn.xy*2.-1.;normal=normalize(normal+${bump.toFixed(3)}*(normalize(cross(normal,vec3(0.,1.,.001)))*t.x+normalize(cross(normal,normalize(cross(normal,vec3(0.,1.,.001)))))*-t.y));}`); });
}
// Ground: scans laid flat in world space, each sampled twice at different angles so the tiling never shows, blended by noise
export function terrain(m, { a, b, rock, sa = .5, sb = .5, sr = .12, bump = 1, mix: mk = 'smoothstep(.42,.6,fbz(p*.35))', tint = '', uniforms = {}, head = '' }) {
  for (const q of [a, b, rock]) if (q) { q.c.anisotropy = 4; q.n.anisotropy = 2; } // the ground reads many at once, and higher settings cost more than they show
  return chain(m, 'terr' + mk + tint, s => { Object.assign(s.uniforms, { nz: { value: noiseTex() }, aC: { value: a.c }, aN: { value: a.n }, bC: { value: b.c }, bN: { value: b.n }, ...(rock ? { rC: { value: rock.c }, rN: { value: rock.n } } : {}) }, uniforms);
    s.vertexShader = 'varying vec3 vGw,vGn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw=(modelMatrix*vec4(position,1.)).xyz;vGn=mat3(modelMatrix)*objectNormal;');
    s.fragmentShader = `varying vec3 vGw,vGn;uniform sampler2D aC,aN,bC,bN${rock ? ',rC,rN' : ''};${NOISE_T}${head}
      // one scan, two rotations, blended where low noise crosses the scan's own brightness
      const float SH=${2 ** +SHARPER};
      void lay(sampler2D C,sampler2D N,vec2 p,vec2 dx,vec2 dy,float s,out vec3 c,out vec3 n){vec2 u=p*s,x=dx*s*SH,y=dy*s*SH;mat2 R=mat2(.809,.588,-.588,.809)*s*.83;vec2 v=R*p+vec2(.37,.61),X=R*dx*SH,Y=R*dy*SH;float k0=fbz(p*.55+4.)-.5;vec3 c0=vec3(0.),c1=c0,n0=c0,n1=c0;bool A=k0<.2,B=k0>-.2;if(A){c0=textureGrad(C,u,x,y).rgb;n0=textureGrad(N,u,x,y).rgb;}if(B){c1=textureGrad(C,v,X,Y).rgb;n1=textureGrad(N,v,X,Y).rgb;}float k=A&&B?smoothstep(-.12,.12,k0+(dot(c1,vec3(.33))-dot(c0,vec3(.33)))*.35):A?0.:1.;n0.xy=n0.xy*2.-1.;n1.xy=n1.xy*2.-1.;n1.xy=mat2(.809,-.588,.588,.809)*n1.xy;c=mix(c0,c1,k);n=mix(n0,n1,k);}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 p=vec2(vGw.x,-vGw.z);vec3 gc,gn,hc,hn;vec2 dpx=dFdx(p),dpy=dFdy(p);float gk=${mk};if(gk<.995)lay(aC,aN,p,dpx,dpy,${sa.toFixed(3)},gc,gn);if(gk>.005)lay(bC,bN,p,dpx,dpy,${sb.toFixed(3)},hc,hn);if(gk>=.995){gc=hc;gn=hn;}if(gk<=.005){hc=gc;hn=gn;}vec3 far=texture2D(aC,p*${(sa * .11).toFixed(4)},${SHARPER}).rgb;gc=mix(gc,hc,gk);gn=mix(gn,hn,gk);gc*=mix(1.,.55+.9*dot(far,vec3(.4))/.32,.35);
        ${rock ? `vec3 gN=normalize(vGn);float st=smoothstep(.84,.62,gN.y+.16*(fbz(p*.6)-.5));if(st>0.){vec3 w=pow(abs(gN),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vGw*${sr.toFixed(3)};vec3 rc=texture2D(rC,q.zy,${SHARPER}).rgb*w.x+texture2D(rC,q.xz,${SHARPER}).rgb*w.y+texture2D(rC,q.xy,${SHARPER}).rgb*w.z,rn=texture2D(rN,q.zy,${SHARPER}).rgb*w.x+texture2D(rN,q.xz,${SHARPER}).rgb*w.y+texture2D(rN,q.xy,${SHARPER}).rgb*w.z;rn.xy=(rn.xy*2.-1.)*1.3;gc=mix(gc,rc,st);gn=mix(gn,rn,st);}` : ''}${tint}diffuseColor.rgb*=gc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*gn.z,.05,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gn.x,0.,-gn.y,0.)).xyz*${bump.toFixed(2)});`); });
}

// ---- Scanned objects
// Quantised attributes cannot hold a transform, so spell them out as floats first
const plain = g => { for (const k of ['position', 'normal']) { const a = g.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } return g; };
const kept = {}; export const models = name => kept[name] ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR + name + '.glb').then(g => { const o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(n => { if (!n.isMesh) return; const k = (n.parent?.name && /_\d+$/.test(n.parent.name) && !/_\d+$/.test(n.name) ? n.parent.name : n.name).replace(/^([a-z0-9]+_\d+)_\d+$/, '$1'); const ge = plain(n.geometry.clone()); ge.applyMatrix4(n.matrixWorld); for (const t of [n.material.map, n.material.normalMap]) if (t) t.anisotropy = 8; (o[k] ??= []).push({ g: ge, m: n.material }); }); return o; });
// Many copies of one scan, each drawn with only as many triangles as its size on screen deserves. q: { g, lo, m }
export function field(q, M, { cast = true, colors = null, near = .02 } = {}) {
  const n = M.length, G = new THREE.Group(), P = M.map(m => [m.elements[12], m.elements[13], m.elements[14], Math.cbrt(Math.abs(m.determinant()))]), at = new THREE.Vector3(1e9, 0, 0), inv = new THREE.Vector3();
  const I = [q.g, q.lo].map(g => { const o = new THREE.InstancedMesh(g, q.m, n); o.frustumCulled = false; o.castShadow = cast && !coarse; o.receiveShadow = true; if (colors) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); G.add(o); return o; });
  const sort = (r, sc, cam) => { inv.setFromMatrixPosition(cam.matrixWorld); if (inv.distanceToSquared(at) < .04) return; at.copy(inv); const c = [0, 0]; for (let i = 0; i < n; i++) { const p = P[i], k = p[3] / Math.max(.05, Math.hypot(p[0] - at.x, p[1] - at.y, p[2] - at.z)); if (k < .0003) continue; const j = k > near ? 0 : 1; M[i].toArray(I[j].instanceMatrix.array, c[j] * 16); if (colors) I[j].instanceColor.array.set(colors[i], c[j] * 3); c[j]++; } I.forEach((o, j) => { o.count = c[j]; o.visible = c[j] > 0; o.instanceMatrix.needsUpdate = true; if (colors) o.instanceColor.needsUpdate = true; }); };
  G.addEventListener('added', () => { let s = G; while (s.parent) s = s.parent; const L = s.userData.lod ??= []; if (!L.length) s.onBeforeRender = (r, sc, cam) => { for (const f of L) f(r, sc, cam); }; L.push(sort); }); return G;
}
// Place many copies: list of { p, r, s, c }
export function scatter(parts, list, { cast = true, tint = null, mat = null } = {}) { const G = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color(); if (parts[0].lo) return field(parts[0], list.map(q => { o.position.set(...q.p); o.rotation.set(...(q.r || [0, 0, 0])); o.scale.setScalar(q.s || 1); if (q.v) o.scale.multiply(new THREE.Vector3(...q.v)); o.updateMatrix(); return o.matrix.clone(); }), { cast, near: parts[0].near }); for (const { g, m } of parts) { const I = new THREE.InstancedMesh(g, mat ? mat(m) : m, list.length); list.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(...(q.r || [0, 0, 0])); o.scale.setScalar(1).multiplyScalar(q.s || 1); if (q.v) o.scale.multiply(new THREE.Vector3(...q.v)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (q.c) I.setColorAt(i, c.set(q.c)); }); I.castShadow = cast && !coarse; I.receiveShadow = true; G.add(I); } return G; }
