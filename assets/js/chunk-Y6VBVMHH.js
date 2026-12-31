import{a as w,b as B,c as Ve}from"./chunk-7KBEDHPG.js";import{$ as D,$a as ne,Bb as Oe,C as Be,D as oe,E as y,Ha as Ne,O as Ae,Q as De,R as Le,T as h,V as E,X as qe,Y as ke,Z as be,Za as O,_ as M,_a as z,a as _e,b as ye,da as I,f as Se,h as Ce,m as Ee,n as Re,o as Pe,p as se,q as ze,r as Fe,s as He,sa as Ue,vb as Ie,x as Me,zb as le}from"./chunk-NMYGB6L3.js";var Ye="-.75";for(let[n,e]of[["map_fragment","texture2D( map, vMapUv )"],["normal_fragment_maps","texture2D( normalMap, vNormalMapUv )"],["roughnessmap_fragment","texture2D( roughnessMap, vRoughnessMapUv )"]])le[n]=le[n].replaceAll(e,e.replace(" )",`, ${Ye} )`));var We=!1;function je(n){if(n.shadowMap.type=_e,We)return;We=!0;let e=le,t=e.shadowmap_pars_fragment,r=t.lastIndexOf("float getShadow("),i=t.lastIndexOf("#else",r),a=t.indexOf("#if NUM_SUN_LIGHT_SHADOWS > 0",r);if(r<0||i<0||a<0){console.warn("soft shadows unavailable"),n.shadowMap.type=ye;return}e.shadowmap_pars_fragment=t.slice(0,i)+`#else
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
  `+t.slice(a)}function ft(n,e){let t=n.shadow.camera;return n.userData.ang=e*Math.PI/180,n.shadow.radius=Math.tan(n.userData.ang)*(t.far-t.near)/(t.right-t.left)*n.shadow.mapSize.x,n}var Ze="varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",Ge="uniform sampler2D D;uniform mat4 iP;uniform vec2 px;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;vec4 q=iP*vec4(vec3(u,textureLod(D,u,0.).r)*2.-1.,1.);return q.xyz/q.w;}",F=(n,e,t)=>new B(new z({vertexShader:Ze,fragmentShader:n,uniforms:e,defines:t||{},depthTest:!1,depthWrite:!1})),ce=class extends w{constructor(e,{ao:t=null,dof:r=null}={}){super(),this.cam=e,this.ao=t,this.dof=r,this.q=2,this.off=!1;let i=()=>new M(4,4,{type:y,depthBuffer:!1});this.a=i(),this.b=i(),this.c=i(),this.d=i();let a=this.U={D:{value:null},iP:{value:new D},px:{value:new h},sd:{value:0}};this.fa=F(`${Ge}uniform float R,f,sd;varying vec2 v;void main(){vec2 v0=v-.5*px;float z=textureLod(D,v0,0.).r;if(z>=1.){gl_FragColor=vec4(1.,1e4,0.,1.);return;}vec3 p=P(v0);
      vec3 l=P(v0-vec2(px.x,0.)),r=P(v0+vec2(px.x,0.)),u=P(v0+vec2(0.,px.y)),d=P(v0-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;vec3 n=normalize(cross(dx,dy));
      float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853,rs=min(R*f/-p.z,.22),o=0.;vec2 as=vec2(px.y>0.?px.x/px.y:1.,1.);
      for(int i=0;i<9;i++){float k=(float(i)+.5)/9.,a=float(i)*2.39996323+ph;vec2 s=vec2(cos(a),sin(a))*rs*(k*k*.92+.012);s.x*=px.x/px.y;vec2 w=v+s;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;vec3 q=P(w)-p;float e=dot(q,q),h=dot(q,n)-.0022*-p.z;o+=max(0.,h/sqrt(e+1e-9))*smoothstep(R*R*1.6,R*R*.15,e);}
      gl_FragColor=vec4(clamp(1.-o/9.*2.3,0.,1.),-p.z,0.,1.);}`,{...a,R:{value:t?.r||.1},f:{value:1}}),this.fb=F("uniform sampler2D A;uniform vec2 s;varying vec2 v;void main(){vec2 c=textureLod(A,v,0.).rg;float o=c.r,w=1.;for(int i=1;i<5;i++)for(int j=-1;j<2;j+=2){vec2 q=textureLod(A,v+s*float(i*j),0.).rg;float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.g-c.g)/(c.g*.012));o+=q.r*k;w+=k;}gl_FragColor=vec4(o/w,c.g,0.,1.);}",{A:{value:null},s:{value:new h}}),this.fc=F("uniform sampler2D C,A;uniform float k,on;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=vec4(0.,0.,0.,1.);float a=mix(1.,textureLod(A,v,0.).r,k*on);vec3 al=clamp(c.rgb,0.,1.);float L=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(1.,4.,L)*.6);vec3 m=max(vec3(a),((a*(2.04*al-.332)-(4.795*al-.6417))*a+(2.755*al+.69))*a);gl_FragColor=vec4(c.rgb*m,c.a);}",{C:{value:null},A:{value:null},k:{value:t?.k??1},on:{value:1}});let o="uniform float F,ap,mxc;float coc(float z){return clamp((z-F)/z*ap,-mxc,mxc);}";this.fd=F(`${Ge}${o}uniform sampler2D C;uniform float sd;varying vec2 v;void main(){float z0=-P(v-.5*px).z,c0=coc(z0);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853;vec3 s=min(textureLod(C,v,0.).rgb,24.);float w=1.,mx=abs(c0);float as=px.x/px.y;
      for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996323+ph;vec2 o=vec2(cos(a)*as,sin(a))*r;vec2 u=v+o*mxc;float z=-P(u).z,c=coc(z);float d=r*mxc;float k=smoothstep(d-px.y*2.,d+px.y*2.,z<z0-.001*z0?abs(c):min(abs(c),abs(c0)));s+=min(textureLod(C,u,0.).rgb,24.)*k;w+=k;if(z<z0)mx=max(mx,abs(c)*k);}gl_FragColor=vec4(s/w,mx);}`,{...a,C:{value:null},F:{value:1},ap:{value:0},mxc:{value:.012}}),this.fe=F("uniform sampler2D C,B;uniform vec2 px;varying vec2 v;void main(){vec4 b=textureLod(B,v,0.)*.4+.15*(textureLod(B,v+vec2(px.x,0.),0.)+textureLod(B,v-vec2(px.x,0.),0.)+textureLod(B,v+vec2(0.,px.y),0.)+textureLod(B,v-vec2(0.,px.y),0.));vec4 c=textureLod(C,v,0.);gl_FragColor=vec4(mix(c.rgb,b.rgb,smoothstep(px.y*.6,px.y*2.4,b.a)),c.a);}",{...a,C:{value:null},B:{value:null}})}setSize(e,t){let r=Math.max(1,e>>1),i=Math.max(1,t>>1);this.a.setSize(r,i),this.b.setSize(r,i),this.c.setSize(e,t),this.d.setSize(r,i),this.U.px.value.set(1/e,1/t)}render(e,t,r){let i=this.U,a=(u,d)=>{e.setRenderTarget(d),u.render(e)},o=(u,d)=>{for(let R in d)u.material.uniforms[R].value=d[R]},c=this.ao&&this.q>0&&!this.off,l=this.dof&&this.dof.a>0&&this.q>1&&!this.off&&!window.__lens;if(i.D.value=r.depthTexture,i.iP.value.copy(this.cam.projectionMatrixInverse),i.sd.value=window.__ns??this.phase??0,this.depth=r.depthTexture,c){o(this.fa,{R:this.ao.r,f:this.cam.projectionMatrix.elements[5]*.5}),a(this.fa,this.a);let u=i.px.value;o(this.fb,{A:this.a.texture,s:new h(u.x*2,0)}),a(this.fb,this.b),o(this.fb,{A:this.b.texture,s:new h(0,u.y*2)}),a(this.fb,this.a)}o(this.fc,{C:r.texture,A:this.a.texture,k:this.ao?.k??1,on:c?1:0}),a(this.fc,l?this.c:this.renderToScreen?null:t),l&&(o(this.fd,{C:this.c.texture,F:this.dof.f,ap:this.dof.a,mxc:this.dof.m||.012}),a(this.fd,this.d),o(this.fe,{C:this.c.texture,B:this.d.texture}),a(this.fe,this.renderToScreen?null:t))}},L=6,ue=class extends w{constructor(e,t){super(),this.needsSwap=!1,this.cam=e,this.far=t,this.i=0,this.fresh=!0;let r=()=>new M(4,4,{type:y,depthBuffer:!1});this.a=r(),this.b=r(),this.J=new h,this.cams=[...new Set([e,t])],this.M=new D,this.w=4,this.h=4,this.st=new Map(this.cams.map(a=>[a,{now:new D,was:new D,inv:new D}]));let i="vec3 e(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 d(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);c=clamp(c,0.,.9995);return c/(1.-max(c.r,max(c.g,c.b)));}vec3 g(sampler2D C,ivec2 p){return e(texelFetch(C,p,0).rgb);}";this.n=new M(4,4,{type:y,depthBuffer:!1,count:2,minFilter:Me,magFilter:Me}),this.p=new B(new ne({glslVersion:Le,depthTest:!1,depthWrite:!1,vertexShader:"in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`precision highp float;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;uniform sampler2D C,D;uniform mat4 inv,now,was,invF,nowF,wasF;uniform vec2 px;uniform mat4 mv[${L}];uniform vec4 ms[${L}];uniform vec4 mp[${L}];${i}
      void main(){ivec2 P=ivec2(gl_FragCoord.xy),M=textureSize(C,0)-1;vec3 m=vec3(0.),m2=m;float z=2.;ivec2 zp=P;for(int i=0;i<5;i++){ivec2 o=i==0?ivec2(0):i==1?ivec2(1,0):i==2?ivec2(-1,0):i==3?ivec2(0,1):ivec2(0,-1),q=clamp(P+o,ivec2(0),M);vec3 t=g(C,q);m+=t;m2+=t*t;ivec2 k2=clamp(P+(i==0?o:ivec2(o.x-o.y,o.x+o.y)),ivec2(0),M);float k=texelFetch(D,k2,0).r;if(k<z){z=k;zp=k2;}}m*=.2;
      vec2 n=(vec2(zp)+.5)*px*2.-1.;bool sky=z>=1.;vec4 w=(sky?invF:inv)*vec4(n,sky?.9999:z*2.-1.,1.);w/=w.w;vec4 w0=w;if(!sky)for(int i=0;i<${L};i++)if(distance(w.xyz,ms[i].xyz)<ms[i].w&&dot(vec4(w.xyz,1.),mp[i])>0.){w0=mv[i]*w;break;}vec4 p0=(sky?wasF:was)*w0,p1=(sky?nowF:now)*w;vec2 v=(p1.xy/p1.w-p0.xy/p0.w)*.5;if(p0.w<=0.)v=vec2(9.);
      o0=vec4(m,v.x);o1=vec4(sqrt(max(m2*.2-m*m,0.))*1.06,v.y);}`,uniforms:{C:{value:null},D:{value:null},inv:{value:null},now:{value:null},was:{value:null},invF:{value:null},nowF:{value:null},wasF:{value:null},px:{value:new h},mv:{value:[...Array(L)].map(()=>new D)},ms:{value:[...Array(L)].map(()=>new be(0,0,0,-1))},mp:{value:[...Array(L)].map(()=>new be(0,0,0,1))}}})),this.q=F(`uniform sampler2D C,H,A,B;uniform vec2 px,PX,J;uniform float fresh;varying vec2 v;${i}
      vec3 cub(vec2 u){vec2 q=u/PX,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*PX,b=(c+o)*PX,z=(c+2.)*PX;vec4 r=vec4(textureLod(H,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(H,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(H,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(H,vec2(z.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(H,vec2(b.x,z.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
      void main(){vec2 s=(v+J)/px,b=floor(s-.5);ivec2 M=textureSize(C,0)-1;vec3 cur=vec3(0.);float W=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 q=b+vec2(x,y),o=q+.5-s;float k=exp(-2.4*dot(o,o));cur+=g(C,clamp(ivec2(q),ivec2(0),M))*k;W+=k;}cur/=W;if(fresh>.5){gl_FragColor=vec4(d(cur),1.);return;}
      ivec2 I=clamp(ivec2(s),ivec2(0),M);vec4 a=texelFetch(A,I,0),e1=texelFetch(B,I,0);vec2 vel=vec2(a.w,e1.w),u=v-vel;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=vec4(d(cur),1.);return;}
      float sp=length(vel/PX),go=clamp(sp*.12,0.,1.);vec3 h=e(cub(u)),dl=h-a.rgb,r=abs(dl)/(e1.rgb*mix(1.9,1.15,go)+.0015);float t=max(r.x,max(r.y,r.z));if(t>1.)h=a.rgb+dl/t;
      // a sample counts for the output pixels it actually landed near
      vec2 near=(floor(s)+.5-s)*px/PX;float hit=exp(-.9*dot(near,near));gl_FragColor=vec4(d(mix(h,cur,mix(.075,.2,go)*mix(.22,1.25,hit))),1.);}`,{C:{value:null},H:{value:null},A:{value:null},B:{value:null},px:{value:new h},PX:{value:new h},J:{value:this.J},fresh:{value:1}})}setSize(e,t){for(let r of[this.p,this.q])r.material.uniforms.px.value.set(1/e,1/t);this.n.setSize(e,t),this.w=e,this.h=t}setOut(e,t){this.a.width===e&&this.a.height===t||(this.a.setSize(e,t),this.b.setSize(e,t),this.q.material.uniforms.PX.value.set(1/e,1/t),this.fresh=!0)}follow(e=[]){let t=this.p.material.uniforms;for(let r=0;r<L;r++){let i=e[r],a=t.ms.value[r];if(!i||!i.o.visible){a.w=-1,i&&(i.w=null);continue}i.o.updateWorldMatrix(!0,!1);let o=i.o.matrixWorld;i.w?t.mv.value[r].copy(this.M.copy(o).invert()).premultiply(i.w):t.mv.value[r].identity(),(i.w??=new D).copy(o);let c=new E(...i.c||[0,0,0]).applyMatrix4(o);if(a.set(c.x,c.y,c.z,i.r),i.floor!==void 0){let l=i.on?(i.on.updateWorldMatrix(!0,!1),i.on.matrixWorld.elements):o.elements,u=Math.hypot(l[4],l[5],l[6])||1,d=l[4]/u,R=l[5]/u,m=l[6]/u;t.mp.value[r].set(d,R,m,-(d*l[12]+R*l[13]+m*l[14])-i.floor)}}}begin(){let e=(a,o)=>{let c=1,l=0;for(;a;)c/=o,l+=c*(a%o),a=a/o|0;return l},t=++this.i%32+1,r=(e(t,2)-.5)*2/this.w,i=(e(t,3)-.5)*2/this.h;this.J.set(r/2,i/2);for(let a of this.cams){let o=this.st.get(a),c=a.projectionMatrix.elements;a.updateMatrixWorld(),o.now.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse.copy(a.matrixWorld).invert()),o.e8=c[8],o.e9=c[9],c[8]-=r,c[9]-=i,a.projectionMatrixInverse.copy(a.projectionMatrix).invert(),o.inv.multiplyMatrices(a.matrixWorld,a.projectionMatrixInverse)}}end(){for(let e of this.cams){let t=this.st.get(e),r=e.projectionMatrix.elements;r[8]=t.e8,r[9]=t.e9,e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),t.was.copy(t.now)}}render(e,t,r){let i=this.p.material.uniforms,a=this.q.material.uniforms,o=this.st.get(this.cam),c=this.st.get(this.far);i.C.value=a.C.value=r.texture,i.D.value=this.depth(),i.inv.value=o.inv,i.now.value=o.now,i.was.value=o.was,i.invF.value=c.inv,i.nowF.value=c.now,i.wasF.value=c.was,e.setRenderTarget(this.n),this.p.render(e),a.A.value=this.n.textures[0],a.B.value=this.n.textures[1],a.H.value=this.a.texture,a.fresh.value=this.fresh?1:0,this.fresh=!1,e.setRenderTarget(this.b),this.q.render(e),[this.a,this.b]=[this.b,this.a]}},fe=class extends w{constructor(e){super(),this.get=e,this.q=F("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}render(e,t){this.q.material.uniforms.C.value=this.get(),e.setRenderTarget(this.renderToScreen?null:t),this.q.render(e)}},he=class extends w{constructor(){super(),this.i=0;let e=()=>new M(4,4,{type:oe,depthBuffer:!1});this.a=e(),this.b=e(),this.m=F("uniform sampler2D C,A;uniform float w;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=textureLod(A,v,0.);gl_FragColor=mix(textureLod(A,v,0.),c,w);}",{C:{value:null},A:{value:null},w:{value:1}}),this.o=F("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}setSize(e,t){this.a.setSize(e,t),this.b.setSize(e,t)}render(e,t,r){let i=this.m.material.uniforms;i.C.value=r.texture,i.A.value=this.a.texture,i.w.value=1/(this.i+1),e.setRenderTarget(this.b),this.m.render(e),[this.a,this.b]=[this.b,this.a],this.o.material.uniforms.C.value=this.a.texture,e.setRenderTarget(t),this.o.render(e)}},pe=class extends w{constructor({map:e="ACESFilmicToneMapping",grain:t=.022,vig:r=.28,sat:i=1,con:a=1,tint:o=16777215,crisp:c=.5}={}){super(),this.t=0,this.q=F(`#include <tonemapping_pars_fragment>
    uniform sampler2D C;uniform float grain,vig,t,sat,con,crisp;uniform vec2 px;uniform vec3 tint;varying vec2 v;vec3 T(vec2 o){vec3 c=max(textureLod(C,v+o*px,0.).rgb,0.);return c/(1.+c);}float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 d=v-.5;vec3 c=T(vec2(0.)),n0=T(vec2(1.,0.)),n1=T(vec2(-1.,0.)),n2=T(vec2(0.,1.)),n3=T(vec2(0.,-1.)),lo=min(c,min(min(n0,n1),min(n2,n3))),hi=max(c,max(max(n0,n1),max(n2,n3)));c=clamp(c+(c-(n0+n1+n2+n3)*.25)*crisp,lo,hi);c=min(c,.999);c/=1.-c;float e=dot(d,d);c*=mix(1.,smoothstep(.95,.1,e),vig)*tint;c=${e}(max(c,0.));float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);c=sRGBTransferOETF(vec4(c,1.)).rgb;c=mix(c,c*c*(3.-2.*c),con-1.);float n=h(gl_FragCoord.xy+fract(t)*913.)+h(gl_FragCoord.xy+fract(t*1.7)*577.)-1.;c+=n*(grain*(1.-l*.6)+.004);gl_FragColor=vec4(c,1.);}`,{C:{value:null},toneMappingExposure:{value:1},grain:{value:t},vig:{value:r},t:{value:0},sat:{value:i},con:{value:a},tint:{value:new I(o)},crisp:{value:c},px:{value:new h}}),this.q.material.toneMapped=!1}setSize(e,t){this.q.material.uniforms.px.value.set(1/e,1/t)}render(e,t,r){let i=this.q.material.uniforms;i.C.value=r.texture,i.toneMappingExposure.value=e.toneMappingExposure,i.t.value=window.__cap?.37:performance.now()%1e3/1e3,e.setRenderTarget(this.renderToScreen?null:t),this.q.render(e)}};var j={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};var de=class extends w{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof z?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=O.clone(e.uniforms),this.material=new z({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new B(this.material)}render(e,t,r){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=r.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var J=class extends w{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,r){let i=e.getContext(),a=e.state;a.buffers.color.setMask(!1),a.buffers.depth.setMask(!1),a.buffers.color.setLocked(!0),a.buffers.depth.setLocked(!0);let o,c;this.inverse?(o=0,c=1):(o=1,c=0),a.buffers.stencil.setTest(!0),a.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),a.buffers.stencil.setFunc(i.ALWAYS,o,4294967295),a.buffers.stencil.setClear(c),a.buffers.stencil.setLocked(!0),e.setRenderTarget(r),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),a.buffers.color.setLocked(!1),a.buffers.depth.setLocked(!1),a.buffers.color.setMask(!0),a.buffers.depth.setMask(!0),a.buffers.stencil.setLocked(!1),a.buffers.stencil.setFunc(i.EQUAL,1,4294967295),a.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),a.buffers.stencil.setLocked(!0)}},me=class extends w{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var Y=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let r=e.getSize(new h);this._width=r.width,this._height=r.height,t=new M(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:y}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new de(j),this.copyPass.material.blending=Se,this.timer=new Ie}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),r=!1;for(let i=0,a=this.passes.length;i<a;i++){let o=this.passes[i];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,r),o.needsSwap){if(r){let c=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(c.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(c.EQUAL,1,4294967295)}this.swapBuffers()}J!==void 0&&(o instanceof J?r=!0:o instanceof me&&(r=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new h);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let r=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(r,i),this.renderTarget2.setSize(r,i);for(let a=0;a<this.passes.length;a++)this.passes[a].setSize(r,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var Qe={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new I(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var Q=class n extends w{constructor(e,t=1,r,i){super(),this.strength=t,this.radius=r,this.threshold=i,this.resolution=e!==void 0?new h(e.x,e.y):new h(256,256),this.clearColor=new I(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let a=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new M(a,o,{type:y,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let d=0;d<this.nMips;d++){let R=new M(a,o,{type:y,depthBuffer:!1});R.texture.name="UnrealBloomPass.h"+d,R.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(R);let m=new M(a,o,{type:y,depthBuffer:!1});m.texture.name="UnrealBloomPass.v"+d,m.texture.generateMipmaps=!1,this.renderTargetsVertical.push(m),a=Math.round(a/2),o=Math.round(o/2)}let c=Qe;this.highPassUniforms=O.clone(c.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new z({uniforms:this.highPassUniforms,vertexShader:c.vertexShader,fragmentShader:c.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];a=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let d=0;d<this.nMips;d++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[d])),this.separableBlurMaterials[d].uniforms.invSize.value=new h(1/a,1/o),a=Math.round(a/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let u=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=u,this.bloomTintColors=[new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1),new E(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=O.clone(j.uniforms),this.blendMaterial=new z({uniforms:this.copyUniforms,vertexShader:j.vertexShader,fragmentShader:j.fragmentShader,premultipliedAlpha:!0,blending:Ce,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new I,this._oldClearAlpha=1,this._basic=new Ue,this._fsQuad=new B(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.materialHighPassFilter.dispose(),this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let r=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(r,i);for(let a=0;a<this.nMips;a++)this.renderTargetsHorizontal[a].setSize(r,i),this.renderTargetsVertical[a].setSize(r,i),this.separableBlurMaterials[a].uniforms.invSize.value=new h(1/r,1/i),r=Math.round(r/2),i=Math.round(i/2)}render(e,t,r,i,a){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),a&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let c=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=c.texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),c=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(r),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){let t=[],r=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(r*r))/r);let i=[],a=[];for(let o=1;o<e;o+=2){let c=t[o],l=o+1<e?t[o+1]:0,u=c+l;i.push((o*c+(o+1)*l)/u),a.push(u)}return new z({defines:{KERNEL_PAIRS:i.length},uniforms:{colorTexture:{value:null},invSize:{value:new h(.5,.5)},direction:{value:new h(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:i},gaussianWeights:{value:a}},vertexShader:`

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

				}`})}_getCompositeMaterial(e){return new z({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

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

				}`})}};Q.BlurDirectionX=new h(1,0);Q.BlurDirectionY=new h(0,1);var Z={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var ve=class extends w{constructor(){super(),this.isOutputPass=!0,this.uniforms=O.clone(Z.uniforms),this.material=new ne({name:Z.name,uniforms:this.uniforms,vertexShader:Z.vertexShader,fragmentShader:Z.fragmentShader}),this._fsQuad=new B(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,r){this.uniforms.tDiffuse.value=r.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},qe.getTransfer(this._outputColorSpace)===De&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ee?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Re?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Pe?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===se?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Fe?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===He?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===ze&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var et=matchMedia("(prefers-reduced-motion: reduce)").matches,X=matchMedia("(pointer: coarse)").matches,Ot=Math.min(innerWidth,screen.width)<800,xe=(n,e=0,t=1)=>Math.min(t,Math.max(e,n)),Xe=(n,e,t)=>n+(e-n)*t;var tt=(n,e,t)=>{let r=xe((t-n)/(e-n));return r*r*(3-2*r)};async function Vt(n,{srgb:e=!0,aniso:t=8,flip:r=!0}={}){let i=await(await fetch(n)).blob(),a=await createImageBitmap(i,{imageOrientation:r?"flipY":"none",colorSpaceConversion:"none"}),o=new ke(a);return o.flipY=!1,o.anisotropy=t,o.generateMipmaps=!0,o.minFilter=Be,e&&(o.colorSpace=Ae),o.needsUpdate=!0,o}function Wt(n,{bloom:e=null,alpha:t=!1,shadows:r=!1,maxDpr:i=2,tone:a=1,still:o=!1}={}){let c=n.querySelector("canvas")||n.appendChild(document.createElement("canvas")),l=new Oe({canvas:c,antialias:!e,alpha:t,preserveDrawingBuffer:!!window.__cap,powerPreference:"high-performance"});l.toneMapping=se,l.toneMappingExposure=a,l.shadowMap.enabled=r,r==="soft"&&je(l);let u=Math.min(devicePixelRatio||1,X?1.75:i),d=0,R=0,m=null,q=null,S=1,C=null,s={host:n,canvas:c,r:l,w:d,h:R,onSize:[],frame:null,draw:null,visible:!1,t:0,compose:$e};function $e(x,v,f){let g=new M(4,4,{type:y,samples:f?0:X?2:4,depthTexture:f?new Ne(4,4,oe):null});if(m=C=new Y(l,g),m.addPass(new Ve(x,v)),s.cam=f?.cam||v,f&&(s.look=new ce(s.cam,f),X&&(s.look.q=0),m.addPass(s.look),window.__acc||(s.taa=new ue(s.cam,v),s.taa.depth=()=>s.look.depth,m.addPass(s.taa),m.renderToScreen=!1,C=new Y(l,new M(4,4,{type:y,depthBuffer:!1})),C.addPass(new fe(()=>s.taa.a.texture)))),e){q=new Q(new h(4,4),e[0],e[1],e[2]);let T=q.materialHighPassFilter;if(T.fragmentShader=T.fragmentShader.replace("float v = luminance","uvec4 bits = floatBitsToUint(texel); if (any(equal(bits & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0., 0., 0., 1.); float v = luminance"),T.fragmentShader.includes("floatBitsToUint")||console.warn("bloom guard not applied"),C.addPass(q),!window.__cap||s.taa){let H=q.setSize.bind(q);q.setSize=(V,N)=>{let P=Math.min(1,1.24/u);H(Math.round(V*P),Math.round(N*P))}}}let b=window.__acc?new he:null;return b&&C.addPass(b),C.addPass(f?new pe(f.finish):new ve),s.comp=m,s.post=C,s.bloom=q,s.draw=b?()=>Je(b):s.taa?Ke:()=>m.render(),k(!0),m}function Ke(){let x=(s.taa.i+1)*.61803%1;s.look.phase=x;for(let v of s.areas||[])v.userData.rad??=v.shadow.radius,v.shadow.radius=v.userData.rad+x*.001;s.taa.follow(s.moving),s.taa.begin(),m.render(),s.taa.end(),C.render()}function Je(x){let v=window.__acc,f=s.cam,g=f.position.clone(),b=(s.areas||[]).map(p=>({l:p,p:p.position.clone(),q:p.shadow.radius})),T=s.look?.dof,H=new E,V=new E,N=new E,P=(p,_)=>{let W=1,ae=0;for(p++;p;)W/=_,ae+=W*(p%_),p=p/_|0;return ae};window.__lens=v>8,l.shadowMap.autoUpdate=!0;for(let p=0;p<v;p++){x.i=p,window.__ns=P(p,11),f.position.copy(g),f.updateProjectionMatrix();let _=f.projectionMatrix.elements,W=s.w*u,ae=s.h*u;if(_[8]+=(P(p,2)-.5)*2/W,_[9]+=(P(p,3)-.5)*2/ae,T&&T.a>0){let G=T.a*T.f/_[5]*1.9,$=Math.sqrt(P(p,5))*G,we=P(p,7)*6.2832,re=Math.cos(we)*$,K=Math.sin(we)*$;f.matrixWorld.extractBasis(H,V,N),f.position.addScaledVector(H,re).addScaledVector(V,K),_[8]-=_[0]*re/T.f,_[9]-=_[5]*K/T.f}f.projectionMatrixInverse.copy(f.projectionMatrix).invert(),f.updateMatrixWorld();for(let{l:G,p:$,q:we}of b){N.copy($).sub(G.target.position);let re=N.length();H.set(0,1,0).cross(N).normalize(),V.crossVectors(N,H).normalize();let K=P(p,13)*6.2832,Te=Math.sqrt(P(p,17))*Math.tan(G.userData.ang)*re;G.position.copy($).addScaledVector(H,Math.cos(K)*Te).addScaledVector(V,Math.sin(K)*Te),G.shadow.radius=2}m.render()}f.position.copy(g),f.updateProjectionMatrix(),f.updateMatrixWorld();for(let{l:p,p:_,q:W}of b)p.position.copy(_),p.shadow.radius=W}function k(x){let v=n.getBoundingClientRect(),f=Math.max(1,Math.round(v.width)),g=Math.max(1,Math.round(v.height));if(window.__cap&&s.w&&!x||!x&&f===s.w&&g===s.h)return;s.w=f,s.h=g;let b=f*g,T=devicePixelRatio||1;s.taa?(u=Math.min(T,Math.sqrt((X?24e5:48e5)/b)),s.ratio=Math.max(.5,Math.min(u,Math.sqrt((X?9e5:18e5)/b)*S))):(s.look&&!window.__cap&&(u=Math.min(T,2)),s.ratio=u),l.setPixelRatio(u),l.setSize(f,g,!1),m&&(m.setPixelRatio(s.ratio),m.setSize(f,g)),C&&C!==m&&(C.setPixelRatio(u),C.setSize(f,g),s.taa.setOut(Math.floor(f*u),Math.floor(g*u))),s.onSize.forEach(H=>H(f,g))}s.size=k,new ResizeObserver(()=>{k(),s.running||ie(performance.now(),!0)}).observe(n),new IntersectionObserver(([x])=>{s.visible=x.isIntersecting,s.visible&&ge()},{rootMargin:"120px"}).observe(n),document.addEventListener("visibilitychange",()=>{document.hidden||ge()});let ee=0,A=0,U=0,te=90;window.__info=()=>({fit:S,ratio:s.ratio,dpr:u,q:s.look?.q,slow:A});function ge(){!s.running&&s.visible&&s.frame&&(s.running=!0,ee=0,requestAnimationFrame(ie))}function ie(x,v){if(!s.frame){s.running=!1;return}let f=ee?x-ee:16;ee=x;let g=Math.min(f,50)/1e3;if(s.t+=g,s.frame(g,s.t),s.draw&&s.draw(),f<1e3&&++U>12){let b=Math.min(f,45);A=A?A*.92+b*.08:b,A>20.5&&U>40&&!s.busy?(U=0,A=0,te=Math.min(4e3,te*2),s.look&&S<.62&&s.look.q>0?s.look.q--:(s.look?S>.5:u>.8)&&(S*=.84,s.look||(u=Math.max(.8,u*.8)),k(!0))):s.taa&&A<17.6&&U>te&&S<1?(U=0,s.look.q<2&&!X&&S>.62?s.look.q++:(S=Math.min(1,S*1.12),k(!0))):!s.look&&S<1&&A<17.6&&U>te&&(U=0,S=Math.min(1,S/.84),u=Math.min(devicePixelRatio||1,i,u/.8),k(!0))}v!==!0&&(s.visible&&!document.hidden?requestAnimationFrame(ie):s.running=!1)}return s.go=x=>{if(s.frame=x,k(!0),window.__cap&&!n.closest(".pano")){n.classList.add("ready"),window.__step=v=>{s.t+=v,x(v,s.t),s.draw&&s.draw()},window.__s=s,(window.__scenes??={})[Object.keys(n.dataset)[0]]={s,step:window.__step},window.__step(.001);return}ge(),s.running||ie(performance.now(),!0),n.classList.add("ready")},s}function Gt(n){let e=null,t=()=>{if(window.__p!==void 0)return window.__p;let r=n.getBoundingClientRect();return xe(-r.top/Math.max(1,r.height-innerHeight))};return r=>{let i=t();return e=e===null||et||window.__p!==void 0?i:e+(i-e)*(1-Math.exp(-r*9)),e}}function jt(n){return e=>{if(e<=n[0][0])return n[0][1];for(let t=1;t<n.length;t++)if(e<=n[t][0]){let[r,i]=n[t-1],[a,o]=n[t],c=tt(r,a,e);return Array.isArray(i)?i.map((l,u)=>Xe(l,o[u],c)):Xe(i,o,c)}return n[n.length-1][1]}}function Qt(n){let e=[...n.querySelectorAll("[data-beat]")].map(t=>({el:t,r:t.dataset.beat.split(",").map(Number)}));return t=>{for(let{el:r,r:[i,a]}of e){let c=i<=0?1:xe((t-i)/.035),l=a>=1?1:xe((a-t)/.035),u=Math.min(c,l),d=1-u*u*(3-2*u);r.style.opacity=1-d,r.style.transform=`translate3d(0,${d*(c<1?48:-48)}px,0)`,r.style.visibility=u<.01?"hidden":"visible",r.inert=u<.5}}}export{Ye as a,ft as b,et as c,X as d,Ot as e,xe as f,Xe as g,tt as h,Vt as i,Wt as j,Gt as k,jt as l,Qt as m};
