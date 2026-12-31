// WorldWalk intro: a hall of street photos kept as glass spheres. Five of them unroll, get cut where they match, join into one strip and close around you.
import * as THREE from 'three';
import { stage, scrub, track, beats, texture, lerp, smooth, clamp, reduced, small } from './kit.js';
import { hdr, scan, dome, NOISE_T, noiseTex } from './photo.js';
import route from './route.json';

const TURN = .3, D = Math.PI / 180, N = 5, TOTAL = 1836, FLOOR = -1, seams = route.seams.map(x => x * D), off = route.off.map(x => x * D);
const S0 = -80 * D, S1 = 1250 * D, HOME = 58 * D; // the strip's two ends, and the heading the viewer opens on
const range = [...Array(N)].map((_, i) => [i ? seams[i - 1] : S0, i < N - 1 ? seams[i] : S1]), mid = range.map(([a, b]) => (a + b) / 2);
const host = document.querySelector('[data-walk]');
if (host) boot().catch(e => { console.warn(e); host.classList.add('nogl'); });

const GLASS = `
  float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p-c));return d.x*d.y;}
  uniform sampler2D hall;vec3 hallAt(vec3 r,float l){vec3 c=textureLod(hall,vec2(fract(atan(r.z,r.x)/6.2831853+.5+${TURN}),asin(clamp(r.y,-1.,1.))/3.14159265+.5),l).rgb;return (exp2(c*12.0001)-1.)/64.;}
  // what the glass reflects: the hangar it stands in, with its windows
  vec3 room(vec3 r){vec3 c=hallAt(r,1.5);c=c/(1.+c*.12);return c*mix(vec3(.62,.72,1.),vec3(1.1,.95,.8),clamp(dot(c,vec3(.5)),0.,1.))*.55;}`;
const GRADE = `vec3 grade(vec3 c){vec3 g=pow(max(c,0.),vec3(1./2.2));float l=dot(g,vec3(.299,.587,.114));g=mix(vec3(l),g,1.08);g=(g-.5)*1.07+.5;return pow(clamp(g,0.,1.),vec3(2.2));}`;

async function boot() {
  const s = stage(host, { bloom: [.18, .5, .92] }), r = s.r; r.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .02, 160); sc.background = new THREE.Color(0x03040a); s.compose(sc, cam);
  const file = i => `/assets/pano/sfkyo-${i}${small || i > 1 ? '-2k' : ''}.webp`, wrap = t => { t.wrapS = THREE.RepeatWrapping; return t; };
  const [hall, CO, small5, ...big] = await Promise.all([hdr('hangar'), scan('concrete'), texture('/assets/pano/five.webp'), ...[0, 1, 2, 3, 4].map(i => texture(file(i), { aniso: 16 }).then(wrap))]);
  const curve = route.fit.map(f => { const t = new THREE.DataTexture(new Uint8Array(f.curve), 1, 128, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });

  // ---- the five that matter: each is a sheet that can be a ball, flat, or part of the finished trip
  const PN = 640, pathD = new Float32Array(PN * 4), path = new THREE.DataTexture(pathD, PN, 1, THREE.RGBAFormat, THREE.FloatType);
  const G = { hall: { value: hall }, path: { value: path }, wind: { value: 0 }, latK: { value: 0 }, latA: { value: -34 * D }, latB: { value: 55 * D }, merge: { value: 0 }, glow: { value: 0 }, out: { value: 0 } };
  const vert = `uniform sampler2D path;uniform float wind,latK,roll,mir;uniform vec3 pos;attribute vec2 q;varying float S;varying float La;varying vec3 Wp,Nn,Tt;varying float Y;
    vec4 P(float s){float f=clamp((s-(${S0.toFixed(5)}))/(${(S1 - S0).toFixed(5)}),0.,1.)*${PN - 1}.;float i=floor(f);return mix(texelFetch(path,ivec2(int(i),0),0),texelFetch(path,ivec2(min(int(i)+1,${PN - 1}),0),0),f-i);}
    uniform float c;
    void main(){S=q.x;La=q.y;float K=1.-roll,L=wind>0.?-latK:K;vec2 xz,n;
      if(wind>0.){vec4 p=P(S);xz=p.xy;n=normalize(p.zw);}else{float a=K*(S-c),k=max(K,1e-4);xz=K>1e-3?vec2(sin(a)/k,(cos(a)-1.)/k):vec2(S-c,0.);n=vec2(sin(a),cos(a));}
      float b=L*La,k=abs(L)<1e-3?0.:(1.-cos(b))/L,y=abs(L)<1e-3?La:sin(b)/L;
      vec3 w=vec3(xz.x-n.x*k,y,xz.y-n.y*k)+(wind>0.?vec3(0.):pos);Nn=vec3(n.x*cos(b),sin(b),n.y*cos(b));Tt=vec3(n.y,0.,-n.x);Y=w.y-(${FLOOR}.);if(mir>.5){w.y=2.*(${FLOOR}.)-w.y;}Wp=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  const frag = `uniform sampler2D A,B,Z,cA,cB;uniform float c,ra,rb,oS,oA,oB,trim,spin,merge,glow,roll,mir,latA,latB,hasA,hasB,lit,wind,out_;uniform vec3 g1,g2,g3,g4;varying float S,La,Y;varying vec3 Wp,Nn,Tt;
    const float PI=3.14159265;${GLASS}${GRADE}
    vec3 T(sampler2D t,float s,float la,vec4 g,float m){return textureGrad(t,vec2(fract(s/(2.*PI)+.5),la/PI+.5),g.xy*m,g.zw*m).rgb;}
    float X(float p,float w){float t=clamp(p/max(w,1e-5)+.5,0.,1.);return t*t*(3.-2.*t);}
    float B1(sampler2D t,float la){return (texture2D(t,vec2(.5,la/PI+.5)).r*2.-1.)*.31416;}
    void main(){
      vec3 V=normalize(cameraPosition-Wp),n=normalize(Nn);if(mir>.5)n.y=-n.y;float ball=1.-roll;float nv=dot(n,V);bool back=nv<0.;if(back&&ball>.98)discard;
      vec4 g=vec4(dFdx(S)/(2.*PI),dFdx(La)/PI,dFdy(S)/(2.*PI),dFdy(La)/PI);
      // the photo sits a little way under the glass
      vec3 vt=V-n*nv;float dp=.16*ball/max(abs(nv),.25);float s=S-dot(vt,Tt)*dp/max(cos(La),.3),la=La-vt.y*dp*cos(La);
      float ea=mix(c-PI,ra+B1(cA,La)*hasA,trim),eb=mix(c+PI,rb+B1(cB,La)*hasB,trim);float da=S-ea,db=eb-S,px0=mir>.5?0.:fwidth(S)*trim;if(da<-px0||db<-px0)discard;
      float la0=mix(-PI*.5,latA,trim),la1=mix(PI*.5,latB,trim);float pl=fwidth(La)+1e-5,cov=trim>0.?clamp(min(La-la0,la1-La)/pl+.5,0.,1.):1.;if(hasA<.5||merge<.01)cov*=trim>0.?clamp(da/fwidth(S)+.5,0.,1.):1.;if(hasB<.5||merge<.01)cov*=trim>0.?clamp(db/fwidth(S)+.5,0.,1.):1.;if(cov<.02)discard;
      float ss=s+spin,m=mir>.5?7.:1.;vec3 col=T(B,ss+oS,la,g,m);
      if(merge>0.){float w=merge*.5236;
        if(hasA>.5&&da<w){vec3 l=T(A,ss+oA,la,g,m),lb=T(A,ss+oA,la,g,40.),cb=T(B,ss+oS,la,g,40.);vec3 ga=mix(vec3(1.),g1,(1.-smoothstep(0.,1.309,da))*merge),gb=mix(vec3(1.),g2,(1.-smoothstep(0.,1.309,da))*merge);l*=ga;lb*=ga;cb*=gb;col*=gb;col=mix(l-lb,col-cb,X(da,w*.12))+mix(lb,cb,X(da,w));}
        else if(hasA>.5)col*=mix(vec3(1.),g2,(1.-smoothstep(0.,1.309,da))*merge);
        if(hasB>.5&&db<w){vec3 l=T(Z,ss+oB,la,g,m),lb=T(Z,ss+oB,la,g,40.),cb=T(B,ss+oS,la,g,40.);vec3 ga=mix(vec3(1.),g3,(1.-smoothstep(0.,1.309,db))*merge),gb=mix(vec3(1.),g4,(1.-smoothstep(0.,1.309,db))*merge);l*=gb;lb*=gb;cb*=ga;col*=ga;col=mix(col-cb,l-lb,X(-db,w*.12))+mix(cb,lb,X(-db,w));}
        else if(hasB>.5)col*=mix(vec3(1.),g3,(1.-smoothstep(0.,1.309,db))*merge);}
      col=grade(col);float av=abs(nv);
      if(back)col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),.2)*.46;
      float shade=mix(1.,.42+.58*smoothstep(0.,.85,av),ball);col*=shade*lit;
      // glass
      vec3 R=reflect(-V,n);float F=.045+.955*pow(1.-clamp(av,0.,1.),5.);if(!back)col+=room(R)*F*2.2*ball*(mir>.5?.3:1.)+vec3(.35,.5,1.)*pow(1.-av,3.5)*.35*ball;
      float e=min(hasA>.5||trim<1.?da:9.,hasB>.5||trim<1.?db:9.),px=length(vec2(dFdx(S),dFdy(S)));col+=vec3(1.,.34,.1)*glow*(smoothstep(max(.012,px*1.5),0.,e)*2.4+.5*exp(-e*22.));
      float al=cov;if(mir>.5)al*=.34*exp(-Y*1.25)*lit;
      gl_FragColor=vec4(col,al);
      #include <colorspace_fragment>
    }`;
  const V3 = a => ({ value: new THREE.Vector3(...a) }), one = [1, 1, 1];
  const piece = [...Array(N)].map((_, i) => {
    const [a, b] = range[i], W = Math.max(2 * Math.PI, b - a) + .8, nx = Math.round(W / (2.2 * D)), ny = 40, q = new Float32Array((nx + 1) * (ny + 1) * 2), id = [];
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { const k = (y * (nx + 1) + x) * 2; q[k] = mid[i] - W / 2 + W * x / nx; q[k + 1] = (y / ny - .5) * Math.PI; if (x < nx && y < ny) { const m = y * (nx + 1) + x; id.push(m, m + 1, m + nx + 1, m + 1, m + nx + 2, m + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('q', new THREE.BufferAttribute(q, 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.length / 2 * 3), 3)); g.setIndex(id);
    const u = { ...G, out_: G.out, A: { value: big[Math.max(0, i - 1)] }, B: { value: big[i] }, Z: { value: big[Math.min(N - 1, i + 1)] }, cA: { value: curve[Math.max(0, i - 1)] }, cB: { value: curve[Math.min(N - 2, i)] }, c: { value: mid[i] }, ra: { value: a }, rb: { value: b }, oS: { value: off[i] }, oA: { value: off[Math.max(0, i - 1)] }, oB: { value: off[Math.min(N - 1, i + 1)] }, hasA: { value: i > 0 ? 1 : 0 }, hasB: { value: i < N - 1 ? 1 : 0 }, g1: V3(i ? route.fit[i - 1].a : one), g2: V3(i ? route.fit[i - 1].b : one), g3: V3(i < N - 1 ? route.fit[i].a : one), g4: V3(i < N - 1 ? route.fit[i].b : one), trim: { value: 0 }, roll: { value: 0 }, spin: { value: 0 }, lit: { value: 1 }, glow: { value: 0 }, pos: { value: new THREE.Vector3() } };
    const mk = mir => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...u, mir: { value: mir } }, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, transparent: !!mir, alphaToCoverage: !mir })); m.frustumCulled = false; m.renderOrder = mir ? -5 : 0; sc.add(m); return m; };
    return { u, real: mk(0), mirror: mk(1) };
  });
  // the hangar behind everything, after sunset and out of focus
  const sky = dome(hall, { R: 120, turn: TURN, gain: .075, blur: .02, grade: 'c=c/(1.+c*1.4);c*=mix(vec3(.45,.55,.85),vec3(1.1,.95,.82),smoothstep(.0,.5,dot(c,vec3(1.6))))*smoothstep(-.12,.02,n.y);' }); sky.renderOrder = -10; sc.add(sky);
  // polished concrete, reflecting the windows
  const ground = new THREE.Mesh(new THREE.CircleGeometry(118, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false, transparent: true, uniforms: { hall: { value: hall }, cC: { value: CO.c }, cN: { value: CO.n }, nz: { value: noiseTex() } }, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform sampler2D cC,cN;varying vec3 w;${NOISE_T}${GLASS}
    void main(){vec2 p=w.xz;vec3 V=normalize(cameraPosition-w);float ds=distance(cameraPosition,w),st=fbz(p*.45)*.6+fbz(p*2.1)*.4;vec3 a=texture2D(cC,p*.21).rgb,b=texture2D(cC,mat2(.8,.6,-.6,.8)*p*.13).rgb;vec3 c=mix(a,b,.5)*vec3(1.02,1.,1.)*(.35+1.1*st);vec3 t=texture2D(cN,p*.21).rgb;vec3 n=normalize(vec3((t.x-.5)*.10+(fbz(p*1.1)-.5)*.03,1.,(t.y-.5)*.10+(fbz(p*1.1+9.)-.5)*.03));
      vec2 jn=abs(fract(p/6.)-.5)*6.;c*=1.-.6*smoothstep(2.985,2.995,max(jn.x,jn.y));
      vec3 R=reflect(-V,n);float F=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 h=hallAt(normalize(vec3(R.x,abs(R.y),R.z)),4.+2.5*st);h=h/(1.+h*.35);
      c=c*.10*mix(vec3(.8,.88,1.1),vec3(1.),st)+h*.10*F*(1.35-.8*st);c=mix(c,vec3(.012,.0115,.014),1.-exp(-max(ds-8.,0.)*.022));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); ground.position.y = FLOOR; ground.renderOrder = -7; sc.add(ground);
  // where the spheres stand in the hall
  const spot = [[1.62, 0], [-3.4, -7.5], [3.8, -14.5], [-5.2, -22], [4.6, -31]].map(([x, z]) => new THREE.Vector3(x, 0, z));

  // ---- the other 1,831, drawn as flat cards shaded like spheres
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, cards = [], M = TOTAL - N;
  for (let k = 0; cards.length < M; k++) { const z = 9 - Math.pow(rnd(), .62) * 92, x = (rnd() - .5) * (26 + Math.max(0, 8 - z) * 1.15), rad = .22 + rnd() ** 2.2 * .62; if (spot.some((q, i) => Math.hypot(q.x - x, q.z - z) < (i ? 1.7 : 2.5) + rad)) continue; if (z > -1 && Math.abs(x) < 5.4) continue; if (z > 3) continue; if (k < 9000 && cards.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad + .05)) continue; cards.push([x, z, rad]); }
  cards.sort((a, b) => a[1] - b[1]);
  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = M;
  quad.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(cards.flat()), 3)); quad.setAttribute('h', new THREE.InstancedBufferAttribute(new Float32Array(cards.flatMap(() => [Math.floor(rnd() * 5), rnd(), rnd(), rnd()])), 4));
  const F = { hall: { value: hall }, five: { value: small5 }, t: { value: 0 }, fade: { value: 1 }, focus: { value: 5 }, sharp: { value: 1 } };
  const card = (mir, frag, extra = '') => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: extra ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...F, mir: { value: mir } }, vertexShader: `attribute vec3 o;attribute vec4 h;uniform float mir,fade,focus,t;varying vec2 v;varying vec4 H;varying vec3 U,Vv,Bk;varying float soft,dist;varying float hy;
    void main(){float r=o.z;float sink=(1.-fade)*(1.2+h.w*2.);vec3 c=vec3(o.x,${FLOOR}.+r-sink,o.y);H=h;v=position.xy;
      ${extra ? `vec3 w=vec3(o.x,${FLOOR}.,o.y)+vec3(v.x,0.,v.y)*r*3.4;dist=distance(cameraPosition,c);U=Vv=Bk=vec3(0.);soft=0.;hy=0.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);` : `if(mir>.5)c.y=2.*(${FLOOR}.)-c.y;Bk=normalize(cameraPosition-c);dist=distance(cameraPosition,c);U=normalize(cross(vec3(0.,1.,0.),Bk));Vv=cross(Bk,U);soft=clamp(abs(1./dist-1./focus)*.16,0.,.6)+fwd(dist,r);
      vec3 w=c+(U*v.x+Vv*v.y)*r*(1.+soft);hy=0.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);`}}`.replace('void main', 'float fwd(float d,float r){return .0022*d/r;}\n    void main'), fragmentShader: frag })); m.frustumCulled = false; sc.add(m); return m; };
  const ballF = `uniform sampler2D five;uniform float mir,fade,t;varying vec2 v;varying vec4 H;varying vec3 U,Vv,Bk;varying float soft,dist;const float PI=3.14159265;${GLASS}${GRADE}
    void main(){vec2 q=v*(1.+soft);float d=length(q);float al=1.-smoothstep(1.-soft,1.+soft,d);if(al<.004)discard;vec2 qc=q*min(1.,.985/max(d,1e-4));float z=sqrt(max(0.,1.-dot(qc,qc)));vec3 n=normalize(U*qc.x+Vv*qc.y+Bk*z);if(mir>.5)n.y=-n.y;
      vec2 e=qc/max(z,.3)*.16;float lat=asin(clamp(n.y-e.y*.5,-1.,1.)),lon=atan(n.x,n.z)+H.y*6.283+t*(.05+.06*H.z)*(H.w>.5?1.:-1.);float px=fwidth(q.x)/PI*512./.9;
      vec2 uv=vec2(fract(lon/(2.*PI)),(clamp(lat/PI+.5,.02,.98)+H.x)/5.);vec3 c=textureLod(five,uv,max(0.,log2(max(px,1e-4)))+(mir>.5?2.2:0.)+soft*5.).rgb;c=grade(c)*(.55+.75*H.z)*mix(vec3(1.),vec3(1.12,.97,.84),H.w*.6);
      c*=.36+.64*smoothstep(0.,.85,z);vec3 V=Bk,R=reflect(-V,n);float F=.045+.955*pow(1.-z,5.);c+=room(R)*F*2.*(mir>.5?.3:1.)+vec3(.35,.5,1.)*pow(1.-z,3.5)*.3;
      float fog=exp(-max(dist-6.,0.)*.026);if(mir>.5){float h=(1.+(v.y>0.?-v.y:-v.y));al*=.42*exp(-(1.-q.y)*1.15);}gl_FragColor=vec4(mix(vec3(.011,.0125,.026),c,fog),al*smoothstep(0.,.5,fade)*(mir>.5?fog:1.));
      #include <colorspace_fragment>
    }`;
  const poolF = `uniform sampler2D five;uniform float fade;varying vec2 v;varying vec4 H;varying float dist;void main(){float d=length(v);float k=pow(max(0.,1.-d),2.6)*exp(-max(dist-6.,0.)*.03);vec3 c=textureLod(five,vec2(.5,(.42+H.x)/5.),7.).rgb;gl_FragColor=vec4(c*k*.16*fade,1.);
      #include <colorspace_fragment>
    }`;
  const fMir = card(1, ballF), fPool = card(0, poolF, 'pool'), fBall = card(0, ballF); fMir.renderOrder = -6; fPool.renderOrder = -4; fBall.renderOrder = 3;
  // light the five throw on the floor
  const pool = piece.map((_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { five: F.five, i: { value: i }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D five;uniform float i,k;varying vec2 v;void main(){float d=length(v);vec3 c=textureLod(five,vec2(.4,(.42+i)/5.),7.).rgb;gl_FragColor=vec4(c*k*.24*pow(max(0.,1.-d),2.4),1.);
      #include <colorspace_fragment>
    }` })); m.rotation.x = -Math.PI / 2; m.renderOrder = -4; sc.add(m); return m; });
  // the chosen route, drawn along the floor
  const pts = spot.map(q => new THREE.Vector3(q.x, FLOOR + .015, q.z)), rc = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), rn = 220, rp = new Float32Array((rn + 1) * 6), rk = new Float32Array((rn + 1) * 2), rs = new Float32Array((rn + 1) * 2), ri = [];
  for (let i = 0; i <= rn; i++) { const q = rc.getPointAt(i / rn), t = rc.getTangentAt(i / rn); for (let j = 0; j < 2; j++) { const e = j ? .16 : -.16; rp.set([q.x + t.z * e, q.y, q.z - t.x * e], (i * 2 + j) * 3); rk[i * 2 + j] = i / rn; rs[i * 2 + j] = j * 2 - 1; } if (i < rn) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('k', new THREE.BufferAttribute(rk, 1)); rg.setAttribute('e', new THREE.BufferAttribute(rs, 1)); rg.setIndex(ri);
  const line = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { h: { value: 0 }, o: { value: 1 } }, vertexShader: 'attribute float k,e;varying float K,E;void main(){K=k;E=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float h,o;varying float K,E;void main(){float a=step(K,h)*(exp(-abs(E)*9.)*1.5+.22*pow(max(0.,1.-abs(E)),2.))+exp(-abs(K-h)*90.)*pow(max(0.,1.-abs(E)),2.)*1.4*step(.002,h)*step(h,.998);gl_FragColor=vec4(vec3(1.,.36,.12)*a*o,1.);}' })); line.renderOrder = -3; line.frustumCulled = false; sc.add(line);

  // Curl of the finished strip: a tight circle where you stand, then an opening spiral so later cities sit behind it
  const bend = d => { const a = Math.abs(d); return 1 / (1 + .175 * Math.max(0, a - 1.75)); };
  function wind(k) { const h = (S1 - S0) / (PN - 1), i0 = Math.round((HOME - S0) / h), put = (i, x, z, a) => { pathD[i * 4] = x; pathD[i * 4 + 1] = z; pathD[i * 4 + 2] = Math.sin(a); pathD[i * 4 + 3] = Math.cos(a); }; for (const dir of [1, -1]) { let x = HOME, z = 0, a = 0; for (let i = i0; i >= 0 && i < PN; i += dir) { put(i, x, z, a); const da = -k * bend((i - i0) * h) * h * dir, m = a + da / 2; x += Math.cos(m) * h * dir; z -= Math.sin(m) * h * dir; a += da; } } path.needsUpdate = true; }

  const sec = host.closest('[data-flight]'), prog = scrub(sec), say = beats(sec), names = [...sec.querySelectorAll('[data-name]')], view = sec.querySelector('[data-pano]'); let mx = 0, my = 0, ex = 0, ey = 0, wide = 1;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  s.onSize.push((w, h) => { cam.aspect = w / h; wide = w / h > 1.1; });
  const seam0 = seams[0], C = {
    pos: track([[0, [0, .35, 5.6]], [.1, [-.3, .9, 6.2]], [.24, [0, 5.4, 9.5]], [.33, [1.6, 4.2, 9.5]], [.41, [-1.4, .55, 6.4]], [.49, [1.1, .2, 4.3]], [.56, [1.5, .12, 3.3]], [.66, [-2.6, 1, 5.2]], [.72, [2.5, 4.4, 13]], [.81, [HOME + .2, 8.4, 7.4]], [.87, [HOME, 2.6, 1.7]], [.915, [HOME, 0, 1]]]),
    look: track([[0, [0, .02, 0]], [.1, [0, .1, -2]], [.24, [0, -.6, -9]], [.33, [.4, -.6, -8]], [.41, [2.6, -.05, 0]], [.49, [1.4, 0, 0]], [.56, [seam0 - .55, .02, 0]], [.66, [6.5, -.1, -1.5]], [.72, [6.5, -.2, 0]], [.81, [HOME, -.4, 1.2]], [.87, [HOME, -.3, .1]], [.915, [HOME, .02, 0]]]), fov: track([[0, 34], [.24, 40], [.41, 36], [.56, 34], [.72, 40], [.83, 44], [.915, 62]]), field: track([[0, 1], [.31, 1], [.4, 0], [1, 0]]), wind: track([[0, 0], [.67, 0], [.81, 1], [1, 1]]) };
  const v = new THREE.Vector3(), look = new THREE.Vector3(); let shown = null, clock = 0;
  if (!small) for (const t of big) r.initTexture(t);
  s.go((dt, t) => {
    const p = prog(dt); clock += reduced ? 0 : dt; ex += (mx - ex) * dt * 3; ey += (my - ey) * dt * 3; const calm = 1 - smooth(.84, .9, p);
    const c = C.pos(p), l = C.look(p), tall = wide ? 1 : 1.55, near = smooth(.84, .915, p); look.set(...l); cam.position.set(...c); if (!wide) { const k = lerp(tall, 1, near); cam.position.sub(look).multiplyScalar(k).add(look); if (p < .34) { cam.position.x += 1.2 * (1 - smooth(.05, .24, p)); look.x += 1.2 * (1 - smooth(.05, .24, p)); } }
    cam.position.x += ex * .5 * calm; cam.position.y -= ey * .3 * calm; cam.fov = C.fov(p); cam.up.set(0, 1, 0); cam.lookAt(look); const sh = calm * (wide ? smooth(.38, .43, p) * (1 - smooth(.62, .67, p)) * .12 : 0); cam.setViewOffset(s.w, s.h, -s.w * sh, wide ? 0 : s.h * .1 * calm, s.w, s.h);
    const w = C.wind(p); G.wind.value = w > 0 ? 1 : 0; if (w > 0) wind(w); G.latK.value = w; const op = smooth(.845, .9, p); G.latA.value = lerp(-34, -75, op) * D; G.latB.value = lerp(55, 80, op) * D; G.merge.value = smooth(.565, .62, p);
    F.t.value = clock; F.fade.value = C.field(p); F.focus.value = lerp(5.5, 16, smooth(.1, .24, p)); fBall.visible = fMir.visible = fPool.visible = F.fade.value > .002; line.material.uniforms.h.value = smooth(.17, .3, p); line.material.uniforms.o.value = 1 - smooth(.32, .37, p); line.visible = p > .17 && p < .38;
    const sw = smooth(.31, .41, p);
    piece.forEach((q, i) => { const u = q.u, a = .425 + i * .018, ro = smooth(a, a + .095, p); u.roll.value = ro; u.trim.value = smooth(a, a + .085, p); u.spin.value = (1 - smooth(a - .1, a + .03, p)) * ((i ? .6 : .75) + clock * .05); const lift = Math.sin(Math.PI * sw) * (.9 + i * .25);
      u.pos.value.set(lerp(spot[i].x, mid[i], sw), lift + (1 - ro) * (reduced ? 0 : Math.sin(clock * .7 + i) * .015), lerp(spot[i].z, 0, sw)); u.glow.value = smooth(a + .02, a + .07, p) * (1 - smooth(.585, .64, p)); const fog = Math.exp(-Math.max(0, cam.position.distanceTo(u.pos.value) - 9) * .02 * (1 - sw)); u.lit.value = fog;
      q.mirror.visible = p < .9; pool[i].position.set(u.pos.value.x, FLOOR + .004, u.pos.value.z + .1); pool[i].material.uniforms.k.value = (1 - w) * (1 - ro * .72) / (1 + lift * .8); pool[i].scale.set(1 + ro * (range[i][1] - range[i][0]) * .16, 1, 1); pool[i].visible = w < 1; });
    if (names.length) { const a = smooth(.27, .31, p) * (1 - smooth(.4, .43, p)), b = smooth(.62, .65, p) * (1 - smooth(.7, .735, p)); cam.updateMatrixWorld(); names.forEach((el, i) => { const q = piece[i].u; v.copy(q.pos.value); v.y += lerp(1.18, 1.12, q.roll.value); if (p > .5) v.x = i ? mid[i] : .9; v.project(cam); const on = Math.max(a, b) * (v.z < 1 && Math.abs(v.x) < 1.1 ? 1 : 0); el.style.opacity = on; el.style.transform = `translate(${(v.x * .5 + .5) * s.w}px,${(-v.y * .5 + .5) * s.h}px)`; }); }
    // hand over to the live viewer, which is standing on the same spot
    if (view && !window.__noview) { const o = smooth(.925, .955, p), on = o > 0 ? 1 : 0; if (on !== shown) { shown = on; view.style.display = on ? 'block' : 'none'; } view.style.opacity = o; const h = view.__pano; if (h) { h.hold = o < 1; if (!on) h.reset(); } view.inert = o < .6; }
    say(p);
  });
}
