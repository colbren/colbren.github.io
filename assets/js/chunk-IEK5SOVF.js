import{a as w,b as H,c as Ge}from"./chunk-Z4EKQ6WM.js";import{A as ee,B as S,Ba as Ue,K as Fe,M as He,Na as qe,O as m,Pa as xe,Q as y,R as Be,S as Le,T as ve,Ta as L,U as _,Ua as T,V as F,Va as ke,Z as E,a as we,aa as Ae,b as be,d as me,e as Me,f as Te,h as ye,j as _e,k as Se,l as Ce,m as Z,ma as De,n as Ee,na as te,o as Re,p as ze,qb as Ne,tb as Ie,ub as Oe,vb as Ve,z as Pe}from"./chunk-EG5OUFS6.js";var We=!1;function Qe(n){if(n.shadowMap.type=we,We)return;We=!0;let e=Ie,t=e.shadowmap_pars_fragment,r=t.lastIndexOf("float getShadow("),i=t.lastIndexOf("#else",r),a=t.indexOf("#if NUM_SUN_LIGHT_SHADOWS > 0",r);if(r<0||i<0||a<0){console.warn("soft shadows unavailable"),n.shadowMap.type=be;return}e.shadowmap_pars_fragment=t.slice(0,i)+`#else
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
  `+t.slice(a)}function rt(n,e){let t=n.shadow.camera;return n.userData.ang=e*Math.PI/180,n.shadow.radius=Math.tan(n.userData.ang)*(t.far-t.near)/(t.right-t.left)*n.shadow.mapSize.x,n}function st(n,{top:e=1316378,low:t=526603,boxes:r=[],blur:i=.004}={}){let a=new Ae,s=new te(new xe(20,32,16),new T({side:me,depthWrite:!1,uniforms:{a:{value:new E(e)},b:{value:new E(t)}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform vec3 a,b;varying vec3 d;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.5,normalize(d).y)),1.);}"}));a.add(s);for(let{p:c,s:h,c:b=16777215,k:d=10,e:A=.18}of r){let P=new te(new qe(h[0],h[1]),new T({side:Me,transparent:!0,uniforms:{c:{value:new E(b).multiplyScalar(d)},e:{value:A}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform vec3 c;uniform float e;varying vec2 v;void main(){vec2 q=min(v,1.-v);float a=smoothstep(0.,e,q.x)*smoothstep(0.,e,q.y);float h=1.-.45*length(v-.5);gl_FragColor=vec4(c*h,a);}"}));P.position.set(...c),P.lookAt(0,0,0),a.add(P)}let u=new Oe(n),l=u.fromScene(a,i).texture;return u.dispose(),l}function ot(n){return new te(new xe(n,48,32),new T({side:me,fog:!1,depthWrite:!1,transparent:!0,uniforms:{o:{value:1}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`uniform float o;varying vec3 d;float h(float n){return fract(sin(n*91.17)*4758.5);}void main(){vec3 n=normalize(d);float a=atan(n.x,n.z),y=n.y;vec3 c=mix(vec3(.0125,.013,.0155),vec3(.034,.036,.042),smoothstep(-.6,.5,y));c+=vec3(.12,.066,.03)*exp(-pow((y-.02)*4.6,2.))*(.55+.45*sin(a*1.7+1.));
    for(int i=0;i<9;i++){float k=float(i)*.7-2.9;float e=.035;vec2 q=abs(vec2(a,y)-vec2(k,.02+.06*h(k)))-vec2(.1+.12*h(k+2.),.09+.12*h(k+5.));c*=1.-.6*smoothstep(e,-e,max(q.x,q.y));}
    for(int i=0;i<34;i++){float k=float(i);vec2 p=vec2(h(k)*6.28-3.14,.03+.4*pow(h(k+40.),1.6)-.05);float r=.018+.03*h(k+80.);vec2 q=vec2(a,y)-p;q.x*=cos(p.y);float l=length(q),m=smoothstep(r,r*.86,l)*(.7+.5*smoothstep(r*.5,r,l));float w=h(k+120.);c+=m*mix(vec3(1.,.55,.22),vec3(.5,.72,1.),step(.72,w))*(.1+.55*pow(h(k+160.),3.));}gl_FragColor=vec4(c,o);}`}))}var Ze="varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",je="uniform sampler2D D;uniform mat4 iP;uniform vec2 px;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;vec4 q=iP*vec4(vec3(u,textureLod(D,u,0.).r)*2.-1.,1.);return q.xyz/q.w;}",R=(n,e,t)=>new H(new T({vertexShader:Ze,fragmentShader:n,uniforms:e,defines:t||{},depthTest:!1,depthWrite:!1})),ie=class extends w{constructor(e,{ao:t=null,dof:r=null}={}){super(),this.cam=e,this.ao=t,this.dof=r,this.q=2,this.off=!1;let i=()=>new _(4,4,{type:S,depthBuffer:!1});this.a=i(),this.b=i(),this.c=i(),this.d=i();let a=this.U={D:{value:null},iP:{value:new F},px:{value:new m},sd:{value:0}};this.fa=R(`${je}uniform float R,f,sd;varying vec2 v;void main(){vec2 v0=v-.5*px;float z=textureLod(D,v0,0.).r;if(z>=1.){gl_FragColor=vec4(1.,1e4,0.,1.);return;}vec3 p=P(v0);
      vec3 l=P(v0-vec2(px.x,0.)),r=P(v0+vec2(px.x,0.)),u=P(v0+vec2(0.,px.y)),d=P(v0-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;vec3 n=normalize(cross(dx,dy));
      float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853,rs=min(R*f/-p.z,.22),o=0.;vec2 as=vec2(px.y>0.?px.x/px.y:1.,1.);
      for(int i=0;i<9;i++){float k=(float(i)+.5)/9.,a=float(i)*2.39996323+ph;vec2 s=vec2(cos(a),sin(a))*rs*(k*k*.92+.012);s.x*=px.x/px.y;vec2 w=v+s;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;vec3 q=P(w)-p;float e=dot(q,q),h=dot(q,n)-.0022*-p.z;o+=max(0.,h/sqrt(e+1e-9))*smoothstep(R*R*1.6,R*R*.15,e);}
      gl_FragColor=vec4(clamp(1.-o/9.*2.3,0.,1.),-p.z,0.,1.);}`,{...a,R:{value:t?.r||.1},f:{value:1}}),this.fb=R("uniform sampler2D A;uniform vec2 s;varying vec2 v;void main(){vec2 c=textureLod(A,v,0.).rg;float o=c.r,w=1.;for(int i=1;i<5;i++)for(int j=-1;j<2;j+=2){vec2 q=textureLod(A,v+s*float(i*j),0.).rg;float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.g-c.g)/(c.g*.012));o+=q.r*k;w+=k;}gl_FragColor=vec4(o/w,c.g,0.,1.);}",{A:{value:null},s:{value:new m}}),this.fc=R("uniform sampler2D C,A;uniform float k,on;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);float a=mix(1.,textureLod(A,v,0.).r,k*on);vec3 al=clamp(c.rgb,0.,1.);float L=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(1.,4.,L)*.6);vec3 m=max(vec3(a),((a*(2.04*al-.332)-(4.795*al-.6417))*a+(2.755*al+.69))*a);gl_FragColor=vec4(c.rgb*m,c.a);}",{C:{value:null},A:{value:null},k:{value:t?.k??1},on:{value:1}});let s="uniform float F,ap,mxc;float coc(float z){return clamp((z-F)/z*ap,-mxc,mxc);}";this.fd=R(`${je}${s}uniform sampler2D C;uniform float sd;varying vec2 v;void main(){float z0=-P(v-.5*px).z,c0=coc(z0);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853;vec3 s=min(textureLod(C,v,0.).rgb,24.);float w=1.,mx=abs(c0);float as=px.x/px.y;
      for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996323+ph;vec2 o=vec2(cos(a)*as,sin(a))*r;vec2 u=v+o*mxc;float z=-P(u).z,c=coc(z);float d=r*mxc;float k=smoothstep(d-px.y*2.,d+px.y*2.,z<z0-.001*z0?abs(c):min(abs(c),abs(c0)));s+=min(textureLod(C,u,0.).rgb,24.)*k;w+=k;if(z<z0)mx=max(mx,abs(c)*k);}gl_FragColor=vec4(s/w,mx);}`,{...a,C:{value:null},F:{value:1},ap:{value:0},mxc:{value:.012}}),this.fe=R("uniform sampler2D C,B;uniform vec2 px;varying vec2 v;void main(){vec4 b=textureLod(B,v,0.)*.4+.15*(textureLod(B,v+vec2(px.x,0.),0.)+textureLod(B,v-vec2(px.x,0.),0.)+textureLod(B,v+vec2(0.,px.y),0.)+textureLod(B,v-vec2(0.,px.y),0.));vec4 c=textureLod(C,v,0.);gl_FragColor=vec4(mix(c.rgb,b.rgb,smoothstep(px.y*.6,px.y*2.4,b.a)),c.a);}",{...a,C:{value:null},B:{value:null}})}setSize(e,t){let r=Math.max(1,e>>1),i=Math.max(1,t>>1);this.a.setSize(r,i),this.b.setSize(r,i),this.c.setSize(e,t),this.d.setSize(r,i),this.U.px.value.set(1/e,1/t)}render(e,t,r){let i=this.U,a=(c,h)=>{e.setRenderTarget(h),c.render(e)},s=(c,h)=>{for(let b in h)c.material.uniforms[b].value=h[b]},u=this.ao&&this.q>0&&!this.off,l=this.dof&&this.dof.a>0&&this.q>1&&!this.off&&!window.__lens;if(i.D.value=r.depthTexture,i.iP.value.copy(this.cam.projectionMatrixInverse),i.sd.value=window.__ns??this.phase??0,this.depth=r.depthTexture,u){s(this.fa,{R:this.ao.r,f:this.cam.projectionMatrix.elements[5]*.5}),a(this.fa,this.a);let c=i.px.value;s(this.fb,{A:this.a.texture,s:new m(c.x*2,0)}),a(this.fb,this.b),s(this.fb,{A:this.b.texture,s:new m(0,c.y*2)}),a(this.fb,this.a)}s(this.fc,{C:r.texture,A:this.a.texture,k:this.ao?.k??1,on:u?1:0}),a(this.fc,l?this.c:this.renderToScreen?null:t),l&&(s(this.fd,{C:this.c.texture,F:this.dof.f,ap:this.dof.a,mxc:this.dof.m||.012}),a(this.fd,this.d),s(this.fe,{C:this.c.texture,B:this.d.texture}),a(this.fe,this.renderToScreen?null:t))}},ae=class extends w{constructor(e,t){super(),this.cam=e,this.far=t,this.i=0,this.fresh=!0;let r=()=>new _(4,4,{type:S,depthBuffer:!1});this.a=r(),this.b=r(),this.J=new m,this.cams=[...new Set([e,t])],this.M=new F,this.w=4,this.h=4,this.st=new Map(this.cams.map(i=>[i,{now:new F,was:new F,inv:new F}])),this.q=R(`uniform sampler2D C,H,D;uniform mat4 inv,now,was,invF,nowF,wasF;uniform vec2 px,j;uniform float fresh;uniform mat4 mv[6];uniform vec4 ms[6];uniform vec4 mp[6];varying vec2 v;
      vec3 e(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 d(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);c=clamp(c,0.,.9995);return c/(1.-max(c.r,max(c.g,c.b)));}
      vec3 cub(vec2 u){vec2 q=u/px,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*px,b=(c+o)*px,z=(c+2.)*px;vec4 r=vec4(textureLod(H,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(H,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(H,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(H,vec2(z.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(H,vec2(b.x,z.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
      void main(){vec3 c0=textureLod(C,v,0.).rgb;if(any(isnan(c0))||any(isinf(c0)))c0=vec3(0.);vec3 c=e(c0);if(fresh>.5){gl_FragColor=vec4(c0,1.);return;}
      vec3 m=c,m2=c*c;float z=textureLod(D,v,0.).r;vec2 zo=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;vec2 o=vec2(x,y)*px;vec3 t=textureLod(C,v+o,0.).rgb;if(any(isnan(t))||any(isinf(t)))t=vec3(0.);t=e(t);m+=t;m2+=t*t;if(x*y!=0){float k=textureLod(D,v+o,0.).r;if(k<z){z=k;zo=o;}}}m/=9.;vec3 sd=sqrt(max(m2/9.-m*m,0.));
      vec2 n=(v+zo)*2.-1.;bool sky=z>=1.;vec4 w=(sky?invF:inv)*vec4(n,sky?.9999:z*2.-1.,1.);w/=w.w;vec4 w0=w;if(!sky)for(int i=0;i<6;i++)if(distance(w.xyz,ms[i].xyz)<ms[i].w&&dot(vec4(w.xyz,1.),mp[i])>0.){w0=mv[i]*w;break;}vec4 p0=(sky?wasF:was)*w0,p1=(sky?nowF:now)*w;vec2 vel=(p1.xy/p1.w-p0.xy/p0.w)*.5,u=v-vel;
      if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||p0.w<=0.){gl_FragColor=vec4(c0,1.);return;}
      vec3 h=e(cub(u)),ex=sd*1.35+.0015,dl=h-m;vec3 a=abs(dl)/ex;float t=max(a.x,max(a.y,a.z));if(t>1.)h=m+dl/t;float sp=length(vel/px);gl_FragColor=vec4(d(mix(h,c,mix(.09,.2,clamp(sp*.08,0.,1.)))),1.);}`,{C:{value:null},H:{value:null},D:{value:null},inv:{value:null},now:{value:null},was:{value:null},invF:{value:null},nowF:{value:null},wasF:{value:null},px:{value:new m},mv:{value:[...Array(6)].map(()=>new F)},ms:{value:[...Array(6)].map(()=>new ve(0,0,0,-1))},mp:{value:[...Array(6)].map(()=>new ve(0,0,0,1))},j:{value:this.J},fresh:{value:1}}),this.o=R("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}setSize(e,t){this.a.setSize(e,t),this.b.setSize(e,t),this.q.material.uniforms.px.value.set(1/e,1/t),this.w=e,this.h=t,this.fresh=!0}follow(e=[]){let t=this.q.material.uniforms;for(let r=0;r<6;r++){let i=e[r],a=t.ms.value[r];if(!i||!i.o.visible){a.w=-1,i&&(i.w=null);continue}i.o.updateWorldMatrix(!0,!1);let s=i.o.matrixWorld;i.w?t.mv.value[r].copy(this.M.copy(s).invert()).premultiply(i.w):t.mv.value[r].identity(),(i.w??=new F).copy(s);let u=new y(...i.c||[0,0,0]).applyMatrix4(s);if(a.set(u.x,u.y,u.z,i.r),i.floor!==void 0){let l=s.elements,c=Math.hypot(l[4],l[5],l[6])||1,h=l[4]/c,b=l[5]/c,d=l[6]/c;t.mp.value[r].set(h,b,d,-(h*l[12]+b*l[13]+d*l[14])-i.floor)}}}begin(){let e=(a,s)=>{let u=1,l=0;for(;a;)u/=s,l+=u*(a%s),a=a/s|0;return l},t=++this.i%16+1,r=(e(t,2)-.5)*2/this.w,i=(e(t,3)-.5)*2/this.h;this.J.set(r/2,i/2);for(let a of this.cams){let s=this.st.get(a),u=a.projectionMatrix.elements;a.updateMatrixWorld(),s.now.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse.copy(a.matrixWorld).invert()),s.e8=u[8],s.e9=u[9],u[8]-=r,u[9]-=i,a.projectionMatrixInverse.copy(a.projectionMatrix).invert(),s.inv.multiplyMatrices(a.matrixWorld,a.projectionMatrixInverse)}}end(){for(let e of this.cams){let t=this.st.get(e),r=e.projectionMatrix.elements;r[8]=t.e8,r[9]=t.e9,e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),t.was.copy(t.now)}}render(e,t,r){let i=this.q.material.uniforms,a=this.st.get(this.cam),s=this.st.get(this.far);i.C.value=r.texture,i.H.value=this.a.texture,i.D.value=this.depth(),i.inv.value=a.inv,i.now.value=a.now,i.was.value=a.was,i.invF.value=s.inv,i.nowF.value=s.now,i.wasF.value=s.was,i.fresh.value=this.fresh?1:0,this.fresh=!1,e.setRenderTarget(this.b),this.q.render(e),[this.a,this.b]=[this.b,this.a],this.o.material.uniforms.C.value=this.a.texture,e.setRenderTarget(this.renderToScreen?null:t),this.o.render(e)}},re=class extends w{constructor(){super(),this.i=0;let e=()=>new _(4,4,{type:ee,depthBuffer:!1});this.a=e(),this.b=e(),this.m=R("uniform sampler2D C,A;uniform float w;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=textureLod(A,v,0.);gl_FragColor=mix(textureLod(A,v,0.),c,w);}",{C:{value:null},A:{value:null},w:{value:1}}),this.o=R("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}setSize(e,t){this.a.setSize(e,t),this.b.setSize(e,t)}render(e,t,r){let i=this.m.material.uniforms;i.C.value=r.texture,i.A.value=this.a.texture,i.w.value=1/(this.i+1),e.setRenderTarget(this.b),this.m.render(e),[this.a,this.b]=[this.b,this.a],this.o.material.uniforms.C.value=this.a.texture,e.setRenderTarget(t),this.o.render(e)}},se=class extends w{constructor({map:e="ACESFilmicToneMapping",grain:t=.022,vig:r=.28,sat:i=1,con:a=1,tint:s=16777215}={}){super(),this.t=0,this.q=R(`#include <tonemapping_pars_fragment>
    uniform sampler2D C;uniform float grain,vig,t,sat,con;uniform vec3 tint;varying vec2 v;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 d=v-.5;vec3 c=textureLod(C,v,0.).rgb;float e=dot(d,d);c*=mix(1.,smoothstep(.95,.1,e),vig)*tint;c=${e}(max(c,0.));float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);c=sRGBTransferOETF(vec4(c,1.)).rgb;c=mix(c,c*c*(3.-2.*c),con-1.);float n=h(gl_FragCoord.xy+fract(t)*913.)+h(gl_FragCoord.xy+fract(t*1.7)*577.)-1.;c+=n*(grain*(1.-l*.6)+.004);gl_FragColor=vec4(c,1.);}`,{C:{value:null},toneMappingExposure:{value:1},grain:{value:t},vig:{value:r},t:{value:0},sat:{value:i},con:{value:a},tint:{value:new E(s)}}),this.q.material.toneMapped=!1}render(e,t,r){let i=this.q.material.uniforms;i.C.value=r.texture,i.toneMappingExposure.value=e.toneMappingExposure,i.t.value=window.__cap?.37:performance.now()%1e3/1e3,e.setRenderTarget(this.renderToScreen?null:t),this.q.render(e)}};var q={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};var oe=class extends w{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof T?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=L.clone(e.uniforms),this.material=new T({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new H(this.material)}render(e,t,r){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=r.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var j=class extends w{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,r){let i=e.getContext(),a=e.state;a.buffers.color.setMask(!1),a.buffers.depth.setMask(!1),a.buffers.color.setLocked(!0),a.buffers.depth.setLocked(!0);let s,u;this.inverse?(s=0,u=1):(s=1,u=0),a.buffers.stencil.setTest(!0),a.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),a.buffers.stencil.setFunc(i.ALWAYS,s,4294967295),a.buffers.stencil.setClear(u),a.buffers.stencil.setLocked(!0),e.setRenderTarget(r),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),a.buffers.color.setLocked(!1),a.buffers.depth.setLocked(!1),a.buffers.color.setMask(!0),a.buffers.depth.setMask(!0),a.buffers.stencil.setLocked(!1),a.buffers.stencil.setFunc(i.EQUAL,1,4294967295),a.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),a.buffers.stencil.setLocked(!0)}},ne=class extends w{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var le=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let r=e.getSize(new m);this._width=r.width,this._height=r.height,t=new _(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:S}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new oe(q),this.copyPass.material.blending=Te,this.timer=new Ne}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),r=!1;for(let i=0,a=this.passes.length;i<a;i++){let s=this.passes[i];if(s.enabled!==!1){if(s.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),s.render(this.renderer,this.writeBuffer,this.readBuffer,e,r),s.needsSwap){if(r){let u=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(u.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(u.EQUAL,1,4294967295)}this.swapBuffers()}j!==void 0&&(s instanceof j?r=!0:s instanceof ne&&(r=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new m);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let r=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(r,i),this.renderTarget2.setSize(r,i);for(let a=0;a<this.passes.length;a++)this.passes[a].setSize(r,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var Ke={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new E(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 ); // clamp to the half float range to prevent NaN, negative and infinite values from propagating

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var k=class n extends w{constructor(e,t=1,r,i){super(),this.strength=t,this.radius=r,this.threshold=i,this.resolution=e!==void 0?new m(e.x,e.y):new m(256,256),this.clearColor=new E(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let a=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);this.renderTargetBright=new _(a,s,{type:S,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let b=new _(a,s,{type:S,depthBuffer:!1});b.texture.name="UnrealBloomPass.h"+h,b.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(b);let d=new _(a,s,{type:S,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),a=Math.round(a/2),s=Math.round(s/2)}let u=Ke;this.highPassUniforms=L.clone(u.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new T({uniforms:this.highPassUniforms,vertexShader:u.vertexShader,fragmentShader:u.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];a=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new m(1/a,1/s),a=Math.round(a/2),s=Math.round(s/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new y(1,1,1),new y(1,1,1),new y(1,1,1),new y(1,1,1),new y(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=L.clone(q.uniforms),this.blendMaterial=new T({uniforms:this.copyUniforms,vertexShader:q.vertexShader,fragmentShader:q.fragmentShader,premultipliedAlpha:!0,blending:ye,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new E,this._oldClearAlpha=1,this._basic=new De,this._fsQuad=new H(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.materialHighPassFilter.dispose(),this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let r=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(r,i);for(let a=0;a<this.nMips;a++)this.renderTargetsHorizontal[a].setSize(r,i),this.renderTargetsVertical[a].setSize(r,i),this.separableBlurMaterials[a].uniforms.invSize.value=new m(1/r,1/i),r=Math.round(r/2),i=Math.round(i/2)}render(e,t,r,i,a){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let s=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),a&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let u=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=u.texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),u=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(r),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=s}_getSeparableBlurMaterial(e){let t=[],r=e/3;for(let s=0;s<e;s++)t.push(.39894*Math.exp(-.5*s*s/(r*r))/r);let i=[],a=[];for(let s=1;s<e;s+=2){let u=t[s],l=s+1<e?t[s+1]:0,c=u+l;i.push((s*u+(s+1)*l)/c),a.push(c)}return new T({defines:{KERNEL_PAIRS:i.length},uniforms:{colorTexture:{value:null},invSize:{value:new m(.5,.5)},direction:{value:new m(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:i},gaussianWeights:{value:a}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new T({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}};k.BlurDirectionX=new m(1,0);k.BlurDirectionY=new m(0,1);var Q={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var ue=class extends w{constructor(){super(),this.isOutputPass=!0,this.uniforms=L.clone(Q.uniforms),this.material=new ke({name:Q.name,uniforms:this.uniforms,vertexShader:Q.vertexShader,fragmentShader:Q.fragmentShader}),this._fsQuad=new H(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,r){this.uniforms.tDiffuse.value=r.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Be.getTransfer(this._outputColorSpace)===He&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===_e?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Se?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Ce?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Z?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Re?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===ze?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Ee&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var et=matchMedia("(prefers-reduced-motion: reduce)").matches,ce=matchMedia("(pointer: coarse)").matches,Ut=Math.min(innerWidth,screen.width)<800,fe=(n,e=0,t=1)=>Math.min(t,Math.max(e,n)),Xe=(n,e,t)=>n+(e-n)*t;var tt=(n,e,t)=>{let r=fe((t-n)/(e-n));return r*r*(3-2*r)};async function qt(n,{srgb:e=!0,aniso:t=8,flip:r=!0}={}){let i=await(await fetch(n)).blob(),a=await createImageBitmap(i,{imageOrientation:r?"flipY":"none",colorSpaceConversion:"none"}),s=new Le(a);return s.flipY=!1,s.anisotropy=t,s.generateMipmaps=!0,s.minFilter=Pe,e&&(s.colorSpace=Fe),s.needsUpdate=!0,s}function kt(n,{bloom:e=null,alpha:t=!1,shadows:r=!1,maxDpr:i=2,tone:a=1,still:s=!1}={}){let u=n.querySelector("canvas")||n.appendChild(document.createElement("canvas")),l=new Ve({canvas:u,antialias:!e,alpha:t,preserveDrawingBuffer:!!window.__cap,powerPreference:"high-performance"});l.toneMapping=Z,l.toneMappingExposure=a,l.shadowMap.enabled=r,r==="soft"&&Qe(l);let c=Math.min(devicePixelRatio||1,ce?1.75:i),h=0,b=0,d=null,A=null,P=1,o={host:n,canvas:u,r:l,w:h,h:b,onSize:[],frame:null,draw:null,visible:!1,t:0,compose:Ye};function Ye(x,v,f){let g=new _(4,4,{type:S,samples:f?0:ce?2:4,depthTexture:f?new Ue(4,4,ee):null});if(d=new le(l,g),d.addPass(new Ge(x,v)),o.cam=f?.cam||v,f&&(o.look=new ie(o.cam,f),ce&&(o.look.q=0),d.addPass(o.look),window.__acc||(o.taa=new ae(o.cam,v),o.taa.depth=()=>o.look.depth,d.addPass(o.taa))),e){A=new k(new m(4,4),e[0],e[1],e[2]);let C=A.materialHighPassFilter;C.fragmentShader=C.fragmentShader.replace("float v = luminance","uvec4 bits = floatBitsToUint(texel); if (any(equal(bits & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0., 0., 0., 1.); float v = luminance"),C.fragmentShader.includes("floatBitsToUint")||console.warn("bloom guard not applied"),d.addPass(A)}let z=window.__acc?new re:null;return z&&d.addPass(z),d.addPass(f?new se(f.finish):new ue),o.comp=d,o.bloom=A,o.draw=z?()=>Je(z):o.taa?$e:()=>d.render(),N(!0),d}function $e(){let x=(o.taa.i+1)*.61803%1;o.look.phase=x;for(let v of o.areas||[])v.userData.rad??=v.shadow.radius,v.shadow.radius=v.userData.rad+x*.001;o.taa.follow(o.moving),o.taa.begin(),d.render(),o.taa.end()}function Je(x){let v=window.__acc,f=o.cam,g=f.position.clone(),z=(o.areas||[]).map(p=>({l:p,p:p.position.clone(),q:p.shadow.radius})),C=o.look?.dof,O=new y,Y=new y,V=new y,B=(p,M)=>{let D=1,$=0;for(p++;p;)D/=M,$+=D*(p%M),p=p/M|0;return $};window.__lens=v>8,l.shadowMap.autoUpdate=!0;for(let p=0;p<v;p++){x.i=p,window.__ns=B(p,11),f.position.copy(g),f.updateProjectionMatrix();let M=f.projectionMatrix.elements,D=o.w*c,$=o.h*c;if(M[8]+=(B(p,2)-.5)*2/D,M[9]+=(B(p,3)-.5)*2/$,C&&C.a>0){let U=C.a*C.f/M[5]*1.9,G=Math.sqrt(B(p,5))*U,pe=B(p,7)*6.2832,J=Math.cos(pe)*G,W=Math.sin(pe)*G;f.matrixWorld.extractBasis(O,Y,V),f.position.addScaledVector(O,J).addScaledVector(Y,W),M[8]-=M[0]*J/C.f,M[9]-=M[5]*W/C.f}f.projectionMatrixInverse.copy(f.projectionMatrix).invert(),f.updateMatrixWorld();for(let{l:U,p:G,q:pe}of z){V.copy(G).sub(U.target.position);let J=V.length();O.set(0,1,0).cross(V).normalize(),Y.crossVectors(V,O).normalize();let W=B(p,13)*6.2832,ge=Math.sqrt(B(p,17))*Math.tan(U.userData.ang)*J;U.position.copy(G).addScaledVector(O,Math.cos(W)*ge).addScaledVector(Y,Math.sin(W)*ge),U.shadow.radius=2}d.render()}f.position.copy(g),f.updateProjectionMatrix(),f.updateMatrixWorld();for(let{l:p,p:M,q:D}of z)p.position.copy(M),p.shadow.radius=D}function N(x){let v=n.getBoundingClientRect(),f=Math.max(1,Math.round(v.width)),g=Math.max(1,Math.round(v.height));window.__cap&&o.w&&!x||!x&&f===o.w&&g===o.h||(o.w=f,o.h=g,o.look&&!window.__cap&&(c=Math.min(devicePixelRatio||1,Math.max(.6,Math.sqrt((ce?9e5:Math.max(19e5,Math.min(f*g,32e5)))/(f*g))*P))),l.setPixelRatio(c),l.setSize(f,g,!1),d&&(d.setPixelRatio(c),d.setSize(f,g)),o.onSize.forEach(z=>z(f,g)))}o.size=N,new ResizeObserver(()=>{N(),o.running||X(performance.now(),!0)}).observe(n),new IntersectionObserver(([x])=>{o.visible=x.isIntersecting,o.visible&&de()},{rootMargin:"120px"}).observe(n),document.addEventListener("visibilitychange",()=>{document.hidden||de()});let K=0,I=0,he=0;function de(){!o.running&&o.visible&&o.frame&&(o.running=!0,K=0,requestAnimationFrame(X))}function X(x,v){if(!o.frame){o.running=!1;return}let f=K?x-K:16;K=x;let g=Math.min(f,50)/1e3;o.t+=g,o.frame(g,o.t),o.draw&&o.draw(),f<1e3&&++he>12&&(I=I?I*.92+f*.08:f,I>21&&he>40&&(he=0,I=0,o.look&&P<.75&&o.look.q>0?o.look.q--:(o.look?P>.5:c>.8)&&(P*=.84,o.look||(c=Math.max(.8,c*.8)),N(!0)))),v!==!0&&(o.visible&&!document.hidden?requestAnimationFrame(X):o.running=!1)}return o.go=x=>{if(o.frame=x,N(!0),window.__cap&&!n.closest(".pano")){n.classList.add("ready"),window.__step=v=>{o.t+=v,x(v,o.t),o.draw&&o.draw()},window.__s=o,window.__step(.001);return}de(),o.running||X(performance.now(),!0),n.classList.add("ready")},o}function Nt(n){let e=null,t=()=>{if(window.__p!==void 0)return window.__p;let r=n.getBoundingClientRect();return fe(-r.top/Math.max(1,r.height-innerHeight))};return r=>{let i=t();return e=e===null||et||window.__p!==void 0?i:e+(i-e)*(1-Math.exp(-r*9)),e}}function It(n){return e=>{if(e<=n[0][0])return n[0][1];for(let t=1;t<n.length;t++)if(e<=n[t][0]){let[r,i]=n[t-1],[a,s]=n[t],u=tt(r,a,e);return Array.isArray(i)?i.map((l,c)=>Xe(l,s[c],u)):Xe(i,s,u)}return n[n.length-1][1]}}function Ot(n){let e=[...n.querySelectorAll("[data-beat]")].map(t=>({el:t,r:t.dataset.beat.split(",").map(Number)}));return t=>{for(let{el:r,r:[i,a]}of e){let u=i<=0?1:fe((t-i)/.035),l=a>=1?1:fe((a-t)/.035),c=Math.min(u,l),h=1-c*c*(3-2*c);r.style.opacity=1-h,r.style.transform=`translate3d(0,${h*(u<1?48:-48)}px,0)`,r.style.visibility=c<.01?"hidden":"visible",r.inert=c<.5}}}export{rt as a,st as b,ot as c,et as d,ce as e,Ut as f,fe as g,Xe as h,tt as i,qt as j,kt as k,Nt as l,It as m,Ot as n};
