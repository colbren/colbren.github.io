// Photographic look shared by the 3D scenes: area-light shadows, ambient occlusion, lens focus, studio softboxes and a film finish.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Frames are drawn smaller than the screen and built up over time, so read textures at the detail the finished picture will have
export const SHARPER = '-.75';
for (const [k, a] of [['map_fragment', 'texture2D( map, vMapUv )'], ['normal_fragment_maps', 'texture2D( normalMap, vNormalMapUv )'], ['roughnessmap_fragment', 'texture2D( roughnessMap, vRoughnessMapUv )']]) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replaceAll(a, a.replace(' )', `, ${SHARPER} )`));

// ---- Shadows that are sharp at contact and soften with distance (percentage-closer soft shadows) ----
let patched = false;
export function softShadows(r) {
  r.shadowMap.type = THREE.BasicShadowMap; if (patched) return; patched = true;
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment, fn = src.lastIndexOf('float getShadow('), at = src.lastIndexOf('#else', fn), end = src.indexOf('#if NUM_SUN_LIGHT_SHADOWS > 0', fn);
  if (fn < 0 || at < 0 || end < 0) { console.warn('soft shadows unavailable'); r.shadowMap.type = THREE.PCFShadowMap; return; }
  C.shadowmap_pars_fragment = src.slice(0, at) + `#else
    vec2 vgl(int i,float n,float p){float r=sqrt((float(i)+.5)/n),a=float(i)*2.39996323+p;return vec2(cos(a),sin(a))*r;}
    float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowIntensity,float shadowBias,float shadowRadius,vec4 shadowCoord){
      vec3 c=shadowCoord.xyz/shadowCoord.w;vec3 dx=dFdx(c),dy=dFdy(c);float dt=dx.x*dy.y-dx.y*dy.x;vec2 G=abs(dt)<1e-13?vec2(0.):clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/dt,-4.,4.);c.z+=shadowBias-dot(abs(G),1./shadowMapSize);if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
      vec2 px=1./shadowMapSize;float p=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+fract(shadowRadius*1000.))*6.2831853; // the last digits of the radius carry a new phase every frame
      float R=clamp(shadowRadius*.12,2.,shadowMapSize.x*.03),b=0.,n=0.;
      for(int i=0;i<6;i++){vec2 o=vgl(i,6.,p)*R*px;float d=textureLod(shadowMap,c.xy+o,0.).r;if(d<c.z+dot(G,o)-R*px.x*.02){b+=d;n++;}}
      if(n<.5)return 1.;float w=clamp((c.z-b/n)*shadowRadius,1.1,shadowMapSize.x*.04),s=0.;
      for(int i=0;i<11;i++){vec2 o=vgl(i,11.,p+1.7)*w*px;s+=step(c.z+dot(G,o)-w*px.x*.012,textureLod(shadowMap,c.xy+o,0.).r);}
      return mix(1.,s/11.,shadowIntensity);}
  #endif
  ` + src.slice(end);
}
// Give a directional light a physical size: its angular radius in degrees
export function area(light, deg) { const c = light.shadow.camera; light.userData.ang = deg * Math.PI / 180; light.shadow.radius = Math.tan(light.userData.ang) * (c.far - c.near) / (c.right - c.left) * light.shadow.mapSize.x; return light; }

// ---- Studio: a dark room with softboxes, turned into image-based light ----
export function studio(r, { top = 0x14161a, low = 0x08090b, boxes = [], blur = .004 } = {}) {
  const sc = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 d;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.5,normalize(d).y)),1.);}' })); sc.add(sky);
  for (const { p, s, c = 0xffffff, k = 10, e = .18 } of boxes) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s[0], s[1]), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k) }, e: { value: e } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float e;varying vec2 v;void main(){vec2 q=min(v,1.-v);float a=smoothstep(0.,e,q.x)*smoothstep(0.,e,q.y);float h=1.-.45*length(v-.5);gl_FragColor=vec4(c*h,a);}' })); m.position.set(...p); m.lookAt(0, 0, 0); sc.add(m); }
  const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(sc, blur).texture; pm.dispose(); return t;
}

// The room behind a bench, already out of focus: dim shapes, a warm glow and a few distant lamps
export function workshop(R) { return new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, uniforms: { o: { value: 1 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float o;varying vec3 d;float h(float n){return fract(sin(n*91.17)*4758.5);}void main(){vec3 n=normalize(d);float a=atan(n.x,n.z),y=n.y;vec3 c=mix(vec3(.0125,.013,.0155),vec3(.034,.036,.042),smoothstep(-.6,.5,y));c+=vec3(.12,.066,.03)*exp(-pow((y-.02)*4.6,2.))*(.55+.45*sin(a*1.7+1.));
    for(int i=0;i<9;i++){float k=float(i)*.7-2.9;float e=.035;vec2 q=abs(vec2(a,y)-vec2(k,.02+.06*h(k)))-vec2(.1+.12*h(k+2.),.09+.12*h(k+5.));c*=1.-.6*smoothstep(e,-e,max(q.x,q.y));}
    for(int i=0;i<34;i++){float k=float(i);vec2 p=vec2(h(k)*6.28-3.14,.03+.4*pow(h(k+40.),1.6)-.05);float r=.018+.03*h(k+80.);vec2 q=vec2(a,y)-p;q.x*=cos(p.y);float l=length(q),m=smoothstep(r,r*.86,l)*(.7+.5*smoothstep(r*.5,r,l));float w=h(k+120.);c+=m*mix(vec3(1.,.55,.22),vec3(.5,.72,1.),step(.72,w))*(.1+.55*pow(h(k+160.),3.));}gl_FragColor=vec4(c,o);}` })); }

// ---- Ambient occlusion and lens focus, from the depth buffer ----
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D D;uniform mat4 iP;uniform vec2 px;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;vec4 q=iP*vec4(vec3(u,textureLod(D,u,0.).r)*2.-1.,1.);return q.xyz/q.w;}`;
const fs = (fragmentShader, uniforms, defines) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines: defines || {}, depthTest: false, depthWrite: false }));
export class Lux extends Pass {
  constructor(cam, { ao = null, dof = null } = {}) {
    super(); this.cam = cam; this.ao = ao; this.dof = dof; this.q = 2; this.off = false; const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = T(); this.b = T(); this.c = T(); this.d = T();
    const U = this.U = { D: { value: null }, iP: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, sd: { value: 0 } };
    this.fa = fs(`${DEPTH}uniform float R,f,sd;varying vec2 v;void main(){vec2 v0=v-.5*px;float z=textureLod(D,v0,0.).r;if(z>=1.){gl_FragColor=vec4(1.,1e4,0.,1.);return;}vec3 p=P(v0);
      vec3 l=P(v0-vec2(px.x,0.)),r=P(v0+vec2(px.x,0.)),u=P(v0+vec2(0.,px.y)),d=P(v0-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;vec3 n=normalize(cross(dx,dy));
      float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853,rs=min(R*f/-p.z,.22),o=0.;vec2 as=vec2(px.y>0.?px.x/px.y:1.,1.);
      for(int i=0;i<9;i++){float k=(float(i)+.5)/9.,a=float(i)*2.39996323+ph;vec2 s=vec2(cos(a),sin(a))*rs*(k*k*.92+.012);s.x*=px.x/px.y;vec2 w=v+s;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;vec3 q=P(w)-p;float e=dot(q,q),h=dot(q,n)-.0022*-p.z;o+=max(0.,h/sqrt(e+1e-9))*smoothstep(R*R*1.6,R*R*.15,e);}
      gl_FragColor=vec4(clamp(1.-o/9.*2.3,0.,1.),-p.z,0.,1.);}`, { ...U, R: { value: ao?.r || .1 }, f: { value: 1 } });
    this.fb = fs(`uniform sampler2D A;uniform vec2 s;varying vec2 v;void main(){vec2 c=textureLod(A,v,0.).rg;float o=c.r,w=1.;for(int i=1;i<5;i++)for(int j=-1;j<2;j+=2){vec2 q=textureLod(A,v+s*float(i*j),0.).rg;float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.g-c.g)/(c.g*.012));o+=q.r*k;w+=k;}gl_FragColor=vec4(o/w,c.g,0.,1.);}`, { A: { value: null }, s: { value: new THREE.Vector2() } });
    this.fc = fs(`uniform sampler2D C,A;uniform float k,on;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=vec4(0.,0.,0.,1.);float a=mix(1.,textureLod(A,v,0.).r,k*on);vec3 al=clamp(c.rgb,0.,1.);float L=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(1.,4.,L)*.6);vec3 m=max(vec3(a),((a*(2.04*al-.332)-(4.795*al-.6417))*a+(2.755*al+.69))*a);gl_FragColor=vec4(c.rgb*m,c.a);}`, { C: { value: null }, A: { value: null }, k: { value: ao?.k ?? 1 }, on: { value: 1 } });
    // Focus: gather over a disc whose size is the circle of confusion
    const CO = `uniform float F,ap,mxc;float coc(float z){return clamp((z-F)/z*ap,-mxc,mxc);}`;
    this.fd = fs(`${DEPTH}${CO}uniform sampler2D C;uniform float sd;varying vec2 v;void main(){float z0=-P(v-.5*px).z,c0=coc(z0);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853;vec3 s=min(textureLod(C,v,0.).rgb,24.);float w=1.,mx=abs(c0);float as=px.x/px.y;
      for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996323+ph;vec2 o=vec2(cos(a)*as,sin(a))*r;vec2 u=v+o*mxc;float z=-P(u).z,c=coc(z);float d=r*mxc;float k=smoothstep(d-px.y*2.,d+px.y*2.,z<z0-.001*z0?abs(c):min(abs(c),abs(c0)));s+=min(textureLod(C,u,0.).rgb,24.)*k;w+=k;if(z<z0)mx=max(mx,abs(c)*k);}gl_FragColor=vec4(s/w,mx);}`, { ...U, C: { value: null }, F: { value: 1 }, ap: { value: 0 }, mxc: { value: .012 } });
    this.fe = fs(`uniform sampler2D C,B;uniform vec2 px;varying vec2 v;void main(){vec4 b=textureLod(B,v,0.)*.4+.15*(textureLod(B,v+vec2(px.x,0.),0.)+textureLod(B,v-vec2(px.x,0.),0.)+textureLod(B,v+vec2(0.,px.y),0.)+textureLod(B,v-vec2(0.,px.y),0.));vec4 c=textureLod(C,v,0.);gl_FragColor=vec4(mix(c.rgb,b.rgb,smoothstep(px.y*.6,px.y*2.4,b.a)),c.a);}`, { ...U, C: { value: null }, B: { value: null } });
  }
  setSize(w, h) { const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1); this.a.setSize(W, H); this.b.setSize(W, H); this.c.setSize(w, h); this.d.setSize(W, H); this.U.px.value.set(1 / w, 1 / h); }
  render(r, out, inp) {
    const U = this.U, go = (q, t) => { r.setRenderTarget(t); q.render(r); }, m = (q, o) => { for (const k in o) q.material.uniforms[k].value = o[k]; }, ao = this.ao && this.q > 0 && !this.off, dof = this.dof && this.dof.a > 0 && this.q > 1 && !this.off && !window.__lens; U.D.value = inp.depthTexture; U.iP.value.copy(this.cam.projectionMatrixInverse); U.sd.value = window.__ns ?? this.phase ?? 0; this.depth = inp.depthTexture;
    if (ao) { m(this.fa, { R: this.ao.r, f: this.cam.projectionMatrix.elements[5] * .5 }); go(this.fa, this.a); const p = U.px.value; m(this.fb, { A: this.a.texture, s: new THREE.Vector2(p.x * 2, 0) }); go(this.fb, this.b); m(this.fb, { A: this.b.texture, s: new THREE.Vector2(0, p.y * 2) }); go(this.fb, this.a); }
    m(this.fc, { C: inp.texture, A: this.a.texture, k: this.ao?.k ?? 1, on: ao ? 1 : 0 }); go(this.fc, dof ? this.c : this.renderToScreen ? null : out);
    if (dof) { m(this.fd, { C: this.c.texture, F: this.dof.f, ap: this.dof.a, mxc: this.dof.m || .012 }); go(this.fd, this.d); m(this.fe, { C: this.c.texture, B: this.d.texture }); go(this.fe, this.renderToScreen ? null : out); }
  }
}

// ---- Temporal reconstruction: each frame is drawn small and shifted by part of a pixel. The finished picture is full size and
// is built from many of those frames, each lined up with the last one by depth, so edges and textures resolve to the screen's own pixels.
const MOVERS = 6;
export class Temporal extends Pass {
  constructor(cam, far) {
    super(); this.needsSwap = false; this.cam = cam; this.far = far; this.i = 0; this.fresh = true; const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = T(); this.b = T(); this.J = new THREE.Vector2(); this.cams = [...new Set([cam, far])]; this.M = new THREE.Matrix4(); this.w = 4; this.h = 4;
    this.st = new Map(this.cams.map(c => [c, { now: new THREE.Matrix4(), was: new THREE.Matrix4(), inv: new THREE.Matrix4() }]));
    // At the small size: how each spot moved since the last frame, and the range of colours around it
    const TM = 'vec3 e(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 d(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);c=clamp(c,0.,.9995);return c/(1.-max(c.r,max(c.g,c.b)));}vec3 g(sampler2D C,ivec2 p){return e(texelFetch(C,p,0).rgb);}';
    this.n = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.p = new FullScreenQuad(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform sampler2D C,D;uniform mat4 inv,now,was,invF,nowF,wasF;uniform vec2 px;uniform mat4 mv[${MOVERS}];uniform vec4 ms[${MOVERS}];uniform vec4 mp[${MOVERS}];${TM}
      void main(){ivec2 P=ivec2(gl_FragCoord.xy),M=textureSize(C,0)-1;vec3 m=vec3(0.),m2=m;float z=2.;ivec2 zp=P;for(int i=0;i<5;i++){ivec2 o=i==0?ivec2(0):i==1?ivec2(1,0):i==2?ivec2(-1,0):i==3?ivec2(0,1):ivec2(0,-1),q=clamp(P+o,ivec2(0),M);vec3 t=g(C,q);m+=t;m2+=t*t;ivec2 k2=clamp(P+(i==0?o:ivec2(o.x-o.y,o.x+o.y)),ivec2(0),M);float k=texelFetch(D,k2,0).r;if(k<z){z=k;zp=k2;}}m*=.2;
      vec2 n=(vec2(zp)+.5)*px*2.-1.;bool sky=z>=1.;vec4 w=(sky?invF:inv)*vec4(n,sky?.9999:z*2.-1.,1.);w/=w.w;vec4 w0=w;if(!sky)for(int i=0;i<${MOVERS};i++)if(distance(w.xyz,ms[i].xyz)<ms[i].w&&dot(vec4(w.xyz,1.),mp[i])>0.){w0=mv[i]*w;break;}vec4 p0=(sky?wasF:was)*w0,p1=(sky?nowF:now)*w;vec2 v=(p1.xy/p1.w-p0.xy/p0.w)*.5;if(p0.w<=0.)v=vec2(9.);
      o0=vec4(m,v.x);o1=vec4(sqrt(max(m2*.2-m*m,0.))*1.06,v.y);}`, uniforms: { C: { value: null }, D: { value: null }, inv: { value: null }, now: { value: null }, was: { value: null }, invF: { value: null }, nowF: { value: null }, wasF: { value: null }, px: { value: new THREE.Vector2() }, mv: { value: [...Array(MOVERS)].map(() => new THREE.Matrix4()) }, ms: { value: [...Array(MOVERS)].map(() => new THREE.Vector4(0, 0, 0, -1)) }, mp: { value: [...Array(MOVERS)].map(() => new THREE.Vector4(0, 0, 0, 1)) } } }));
    // At full size: blend this frame's samples into the picture so far
    this.q = fs(`uniform sampler2D C,H,A,B;uniform vec2 px,PX,J;uniform float fresh;varying vec2 v;${TM}
      vec3 cub(vec2 u){vec2 q=u/PX,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*PX,b=(c+o)*PX,z=(c+2.)*PX;vec4 r=vec4(textureLod(H,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(H,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(H,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(H,vec2(z.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(H,vec2(b.x,z.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
      void main(){vec2 s=(v+J)/px,b=floor(s-.5);ivec2 M=textureSize(C,0)-1;vec3 cur=vec3(0.);float W=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 q=b+vec2(x,y),o=q+.5-s;float k=exp(-2.4*dot(o,o));cur+=g(C,clamp(ivec2(q),ivec2(0),M))*k;W+=k;}cur/=W;if(fresh>.5){gl_FragColor=vec4(d(cur),1.);return;}
      ivec2 I=clamp(ivec2(s),ivec2(0),M);vec4 a=texelFetch(A,I,0),e1=texelFetch(B,I,0);vec2 vel=vec2(a.w,e1.w),u=v-vel;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=vec4(d(cur),1.);return;}
      float sp=length(vel/PX),go=clamp(sp*.12,0.,1.);vec3 h=e(cub(u)),dl=h-a.rgb,r=abs(dl)/(e1.rgb*mix(1.9,1.15,go)+.0015);float t=max(r.x,max(r.y,r.z));if(t>1.)h=a.rgb+dl/t;
      // a sample counts for the output pixels it actually landed near
      vec2 near=(floor(s)+.5-s)*px/PX;float hit=exp(-.9*dot(near,near));gl_FragColor=vec4(d(mix(h,cur,mix(.075,.2,go)*mix(.22,1.25,hit))),1.);}`,
      { C: { value: null }, H: { value: null }, A: { value: null }, B: { value: null }, px: { value: new THREE.Vector2() }, PX: { value: new THREE.Vector2() }, J: { value: this.J }, fresh: { value: 1 } });
  }
  setSize(w, h) { for (const q of [this.p, this.q]) q.material.uniforms.px.value.set(1 / w, 1 / h); this.n.setSize(w, h); this.w = w; this.h = h; }
  setOut(w, h) { if (this.a.width === w && this.a.height === h) return; this.a.setSize(w, h); this.b.setSize(w, h); this.q.material.uniforms.PX.value.set(1 / w, 1 / h); this.fresh = true; }
  // Objects that move on their own: list of { o: object, r: radius, c: centre in the object's space, floor: ignore what is below this height, on: the object that height belongs to }
  follow(list = []) { const u = this.p.material.uniforms; for (let i = 0; i < MOVERS; i++) { const f = list[i], S = u.ms.value[i]; if (!f || !f.o.visible) { S.w = -1; if (f) f.w = null; continue; } f.o.updateWorldMatrix(true, false); const m = f.o.matrixWorld; if (f.w) u.mv.value[i].copy(this.M.copy(m).invert()).premultiply(f.w); else u.mv.value[i].identity(); (f.w ??= new THREE.Matrix4()).copy(m); const v = new THREE.Vector3(...(f.c || [0, 0, 0])).applyMatrix4(m); S.set(v.x, v.y, v.z, f.r); if (f.floor !== undefined) { const e = f.on ? (f.on.updateWorldMatrix(true, false), f.on.matrixWorld.elements) : m.elements, l = Math.hypot(e[4], e[5], e[6]) || 1, x = e[4] / l, y = e[5] / l, z = e[6] / l; u.mp.value[i].set(x, y, z, -(x * e[12] + y * e[13] + z * e[14]) - f.floor); } } }
  // Shift the cameras before the frame is drawn, and put them back afterwards
  begin() { const H = (i, b) => { let q = 1, v = 0; while (i) { q /= b; v += q * (i % b); i = i / b | 0; } return v; }, n = ++this.i % 32 + 1, x = (H(n, 2) - .5) * 2 / this.w, y = (H(n, 3) - .5) * 2 / this.h; this.J.set(x / 2, y / 2);
    for (const c of this.cams) { const s = this.st.get(c), e = c.projectionMatrix.elements; c.updateMatrixWorld(); s.now.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert()); s.e8 = e[8]; s.e9 = e[9]; e[8] -= x; e[9] -= y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); s.inv.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); } }
  end() { for (const c of this.cams) { const s = this.st.get(c), e = c.projectionMatrix.elements; e[8] = s.e8; e[9] = s.e9; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); s.was.copy(s.now); } }
  render(r, out, inp) { const p = this.p.material.uniforms, u = this.q.material.uniforms, a = this.st.get(this.cam), f = this.st.get(this.far); p.C.value = u.C.value = inp.texture; p.D.value = this.depth(); p.inv.value = a.inv; p.now.value = a.now; p.was.value = a.was; p.invF.value = f.inv; p.nowF.value = f.now; p.wasF.value = f.was; r.setRenderTarget(this.n); this.p.render(r); u.A.value = this.n.textures[0]; u.B.value = this.n.textures[1]; u.H.value = this.a.texture; u.fresh.value = this.fresh ? 1 : 0; this.fresh = false; r.setRenderTarget(this.b); this.q.render(r);[this.a, this.b] = [this.b, this.a]; }
}
// Hands the reconstructed picture to the passes that run at full size
export class Source extends Pass {
  constructor(get) { super(); this.get = get; this.q = fs('uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}', { C: { value: null } }); }
  render(r, out) { this.q.material.uniforms.C.value = this.get(); r.setRenderTarget(this.renderToScreen ? null : out); this.q.render(r); }
}

// ---- Averages many jittered renders into one frame; used only when recording stills and loops ----
export class Average extends Pass {
  constructor() { super(); this.i = 0; const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, depthBuffer: false }); this.a = T(); this.b = T(); this.m = fs('uniform sampler2D C,A;uniform float w;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=textureLod(A,v,0.);gl_FragColor=mix(textureLod(A,v,0.),c,w);}', { C: { value: null }, A: { value: null }, w: { value: 1 } }); this.o = fs('uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}', { C: { value: null } }); }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); }
  render(r, out, inp) { const u = this.m.material.uniforms; u.C.value = inp.texture; u.A.value = this.a.texture; u.w.value = 1 / (this.i + 1); r.setRenderTarget(this.b); this.m.render(r);[this.a, this.b] = [this.b, this.a]; this.o.material.uniforms.C.value = this.a.texture; r.setRenderTarget(out); this.o.render(r); }
}

// ---- Tone curve, slight lens falloff and fine grain ----
export class Finish extends Pass {
  constructor({ map = 'ACESFilmicToneMapping', grain = .022, vig = .28, sat = 1, con = 1, tint = 0xffffff, crisp = .5 } = {}) { super(); this.t = 0; this.q = fs(`#include <tonemapping_pars_fragment>
    uniform sampler2D C;uniform float grain,vig,t,sat,con,crisp;uniform vec2 px;uniform vec3 tint;varying vec2 v;vec3 T(vec2 o){vec3 c=max(textureLod(C,v+o*px,0.).rgb,0.);return c/(1.+c);}float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 d=v-.5;vec3 c=T(vec2(0.)),n0=T(vec2(1.,0.)),n1=T(vec2(-1.,0.)),n2=T(vec2(0.,1.)),n3=T(vec2(0.,-1.)),lo=min(c,min(min(n0,n1),min(n2,n3))),hi=max(c,max(max(n0,n1),max(n2,n3)));c=clamp(c+(c-(n0+n1+n2+n3)*.25)*crisp,lo,hi);c=min(c,.999);c/=1.-c;float e=dot(d,d);c*=mix(1.,smoothstep(.95,.1,e),vig)*tint;c=${map}(max(c,0.));float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);c=sRGBTransferOETF(vec4(c,1.)).rgb;c=mix(c,c*c*(3.-2.*c),con-1.);float n=h(gl_FragCoord.xy+fract(t)*913.)+h(gl_FragCoord.xy+fract(t*1.7)*577.)-1.;c+=n*(grain*(1.-l*.6)+.004);gl_FragColor=vec4(c,1.);}`, { C: { value: null }, toneMappingExposure: { value: 1 }, grain: { value: grain }, vig: { value: vig }, t: { value: 0 }, sat: { value: sat }, con: { value: con }, tint: { value: new THREE.Color(tint) }, crisp: { value: crisp }, px: { value: new THREE.Vector2() } }); this.q.material.toneMapped = false; }
  setSize(w, h) { this.q.material.uniforms.px.value.set(1 / w, 1 / h); }
  render(r, out, inp) { const u = this.q.material.uniforms; u.C.value = inp.texture; u.toneMappingExposure.value = r.toneMappingExposure; u.t.value = window.__cap ? .37 : (performance.now() % 1000) / 1000; r.setRenderTarget(this.renderToScreen ? null : out); this.q.render(r); }
}
