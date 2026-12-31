import{a as w,b as P,c as Ue}from"./chunk-CTPJ2FGL.js";import{A as ee,B as S,Ca as He,K as Ee,M as Re,O as m,Q as T,S as ze,T as Pe,U as pe,Ua as B,V as _,Va as E,W as z,Wa as Be,_ as H,a as ve,b as xe,f as ge,h as we,j as be,k as Me,l as Te,m as Z,n as _e,na as Fe,o as ye,p as Se,qb as Le,tb as Ae,vb as De,z as Ce}from"./chunk-AZXPWONB.js";var qe=!1;function Ne(n){if(n.shadowMap.type=ve,qe)return;qe=!0;let e=Ae,t=e.shadowmap_pars_fragment,a=t.lastIndexOf("float getShadow("),i=t.lastIndexOf("#else",a),r=t.indexOf("#if NUM_SUN_LIGHT_SHADOWS > 0",a);if(a<0||i<0||r<0){console.warn("soft shadows unavailable"),n.shadowMap.type=xe;return}e.shadowmap_pars_fragment=t.slice(0,i)+`#else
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
  `+t.slice(r)}function rt(n,e){let t=n.shadow.camera;return n.userData.ang=e*Math.PI/180,n.shadow.radius=Math.tan(n.userData.ang)*(t.far-t.near)/(t.right-t.left)*n.shadow.mapSize.x,n}var je="varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",ke="uniform sampler2D D;uniform mat4 iP;uniform vec2 px;vec3 P(vec2 u){u=(floor(u/px)+.5)*px;vec4 q=iP*vec4(vec3(u,textureLod(D,u,0.).r)*2.-1.,1.);return q.xyz/q.w;}",R=(n,e,t)=>new P(new E({vertexShader:je,fragmentShader:n,uniforms:e,defines:t||{},depthTest:!1,depthWrite:!1})),te=class extends w{constructor(e,{ao:t=null,dof:a=null}={}){super(),this.cam=e,this.ao=t,this.dof=a,this.q=2,this.off=!1;let i=()=>new _(4,4,{type:S,depthBuffer:!1});this.a=i(),this.b=i(),this.c=i(),this.d=i();let r=this.U={D:{value:null},iP:{value:new z},px:{value:new m},sd:{value:0}};this.fa=R(`${ke}uniform float R,f,sd;varying vec2 v;void main(){vec2 v0=v-.5*px;float z=textureLod(D,v0,0.).r;if(z>=1.){gl_FragColor=vec4(1.,1e4,0.,1.);return;}vec3 p=P(v0);
      vec3 l=P(v0-vec2(px.x,0.)),r=P(v0+vec2(px.x,0.)),u=P(v0+vec2(0.,px.y)),d=P(v0-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p;vec3 n=normalize(cross(dx,dy));
      float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853,rs=min(R*f/-p.z,.22),o=0.;vec2 as=vec2(px.y>0.?px.x/px.y:1.,1.);
      for(int i=0;i<9;i++){float k=(float(i)+.5)/9.,a=float(i)*2.39996323+ph;vec2 s=vec2(cos(a),sin(a))*rs*(k*k*.92+.012);s.x*=px.x/px.y;vec2 w=v+s;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;vec3 q=P(w)-p;float e=dot(q,q),h=dot(q,n)-.0022*-p.z;o+=max(0.,h/sqrt(e+1e-9))*smoothstep(R*R*1.6,R*R*.15,e);}
      gl_FragColor=vec4(clamp(1.-o/9.*2.3,0.,1.),-p.z,0.,1.);}`,{...r,R:{value:t?.r||.1},f:{value:1}}),this.fb=R("uniform sampler2D A;uniform vec2 s;varying vec2 v;void main(){vec2 c=textureLod(A,v,0.).rg;float o=c.r,w=1.;for(int i=1;i<5;i++)for(int j=-1;j<2;j+=2){vec2 q=textureLod(A,v+s*float(i*j),0.).rg;float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.g-c.g)/(c.g*.012));o+=q.r*k;w+=k;}gl_FragColor=vec4(o/w,c.g,0.,1.);}",{A:{value:null},s:{value:new m}}),this.fc=R("uniform sampler2D C,A;uniform float k,on;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);float a=mix(1.,textureLod(A,v,0.).r,k*on);vec3 al=clamp(c.rgb,0.,1.);float L=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(1.,4.,L)*.6);vec3 m=max(vec3(a),((a*(2.04*al-.332)-(4.795*al-.6417))*a+(2.755*al+.69))*a);gl_FragColor=vec4(c.rgb*m,c.a);}",{C:{value:null},A:{value:null},k:{value:t?.k??1},on:{value:1}});let s="uniform float F,ap,mxc;float coc(float z){return clamp((z-F)/z*ap,-mxc,mxc);}";this.fd=R(`${ke}${s}uniform sampler2D C;uniform float sd;varying vec2 v;void main(){float z0=-P(v-.5*px).z,c0=coc(z0);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+sd)*6.2831853;vec3 s=min(textureLod(C,v,0.).rgb,24.);float w=1.,mx=abs(c0);float as=px.x/px.y;
      for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),a=float(i)*2.39996323+ph;vec2 o=vec2(cos(a)*as,sin(a))*r;vec2 u=v+o*mxc;float z=-P(u).z,c=coc(z);float d=r*mxc;float k=smoothstep(d-px.y*2.,d+px.y*2.,z<z0-.001*z0?abs(c):min(abs(c),abs(c0)));s+=min(textureLod(C,u,0.).rgb,24.)*k;w+=k;if(z<z0)mx=max(mx,abs(c)*k);}gl_FragColor=vec4(s/w,mx);}`,{...r,C:{value:null},F:{value:1},ap:{value:0},mxc:{value:.012}}),this.fe=R("uniform sampler2D C,B;uniform vec2 px;varying vec2 v;void main(){vec4 b=textureLod(B,v,0.)*.4+.15*(textureLod(B,v+vec2(px.x,0.),0.)+textureLod(B,v-vec2(px.x,0.),0.)+textureLod(B,v+vec2(0.,px.y),0.)+textureLod(B,v-vec2(0.,px.y),0.));vec4 c=textureLod(C,v,0.);gl_FragColor=vec4(mix(c.rgb,b.rgb,smoothstep(px.y*.6,px.y*2.4,b.a)),c.a);}",{...r,C:{value:null},B:{value:null}})}setSize(e,t){let a=Math.max(1,e>>1),i=Math.max(1,t>>1);this.a.setSize(a,i),this.b.setSize(a,i),this.c.setSize(e,t),this.d.setSize(a,i),this.U.px.value.set(1/e,1/t)}render(e,t,a){let i=this.U,r=(c,d)=>{e.setRenderTarget(d),c.render(e)},s=(c,d)=>{for(let y in d)c.material.uniforms[y].value=d[y]},u=this.ao&&this.q>0&&!this.off,l=this.dof&&this.dof.a>0&&this.q>1&&!this.off&&!window.__lens;if(i.D.value=a.depthTexture,i.iP.value.copy(this.cam.projectionMatrixInverse),i.sd.value=window.__ns??this.phase??0,this.depth=a.depthTexture,u){s(this.fa,{R:this.ao.r,f:this.cam.projectionMatrix.elements[5]*.5}),r(this.fa,this.a);let c=i.px.value;s(this.fb,{A:this.a.texture,s:new m(c.x*2,0)}),r(this.fb,this.b),s(this.fb,{A:this.b.texture,s:new m(0,c.y*2)}),r(this.fb,this.a)}s(this.fc,{C:a.texture,A:this.a.texture,k:this.ao?.k??1,on:u?1:0}),r(this.fc,l?this.c:this.renderToScreen?null:t),l&&(s(this.fd,{C:this.c.texture,F:this.dof.f,ap:this.dof.a,mxc:this.dof.m||.012}),r(this.fd,this.d),s(this.fe,{C:this.c.texture,B:this.d.texture}),r(this.fe,this.renderToScreen?null:t))}},ie=class extends w{constructor(e,t){super(),this.cam=e,this.far=t,this.i=0,this.fresh=!0;let a=()=>new _(4,4,{type:S,depthBuffer:!1});this.a=a(),this.b=a(),this.J=new m,this.cams=[...new Set([e,t])],this.M=new z,this.w=4,this.h=4,this.st=new Map(this.cams.map(i=>[i,{now:new z,was:new z,inv:new z}])),this.q=R(`uniform sampler2D C,H,D;uniform mat4 inv,now,was,invF,nowF,wasF;uniform vec2 px,j;uniform float fresh;uniform mat4 mv[6];uniform vec4 ms[6];uniform vec4 mp[6];varying vec2 v;
      vec3 e(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 d(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);c=clamp(c,0.,.9995);return c/(1.-max(c.r,max(c.g,c.b)));}
      vec3 cub(vec2 u){vec2 q=u/px,c=floor(q-.5)+.5,f=q-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(c-1.)*px,b=(c+o)*px,z=(c+2.)*px;vec4 r=vec4(textureLod(H,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(H,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(H,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(H,vec2(z.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(H,vec2(b.x,z.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
      void main(){vec3 c0=textureLod(C,v,0.).rgb;if(any(isnan(c0))||any(isinf(c0)))c0=vec3(0.);vec3 c=e(c0);if(fresh>.5){gl_FragColor=vec4(c0,1.);return;}
      vec3 m=c,m2=c*c;float z=textureLod(D,v,0.).r;vec2 zo=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;vec2 o=vec2(x,y)*px;vec3 t=textureLod(C,v+o,0.).rgb;if(any(isnan(t))||any(isinf(t)))t=vec3(0.);t=e(t);m+=t;m2+=t*t;if(x*y!=0){float k=textureLod(D,v+o,0.).r;if(k<z){z=k;zo=o;}}}m/=9.;vec3 sd=sqrt(max(m2/9.-m*m,0.));
      vec2 n=(v+zo)*2.-1.;bool sky=z>=1.;vec4 w=(sky?invF:inv)*vec4(n,sky?.9999:z*2.-1.,1.);w/=w.w;vec4 w0=w;if(!sky)for(int i=0;i<6;i++)if(distance(w.xyz,ms[i].xyz)<ms[i].w&&dot(vec4(w.xyz,1.),mp[i])>0.){w0=mv[i]*w;break;}vec4 p0=(sky?wasF:was)*w0,p1=(sky?nowF:now)*w;vec2 vel=(p1.xy/p1.w-p0.xy/p0.w)*.5,u=v-vel;
      if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||p0.w<=0.){gl_FragColor=vec4(c0,1.);return;}
      vec3 h=e(cub(u)),ex=sd*1.35+.0015,dl=h-m;vec3 a=abs(dl)/ex;float t=max(a.x,max(a.y,a.z));if(t>1.)h=m+dl/t;float sp=length(vel/px);gl_FragColor=vec4(d(mix(h,c,mix(.09,.2,clamp(sp*.08,0.,1.)))),1.);}`,{C:{value:null},H:{value:null},D:{value:null},inv:{value:null},now:{value:null},was:{value:null},invF:{value:null},nowF:{value:null},wasF:{value:null},px:{value:new m},mv:{value:[...Array(6)].map(()=>new z)},ms:{value:[...Array(6)].map(()=>new pe(0,0,0,-1))},mp:{value:[...Array(6)].map(()=>new pe(0,0,0,1))},j:{value:this.J},fresh:{value:1}}),this.o=R("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}setSize(e,t){this.a.setSize(e,t),this.b.setSize(e,t),this.q.material.uniforms.px.value.set(1/e,1/t),this.w=e,this.h=t,this.fresh=!0}follow(e=[]){let t=this.q.material.uniforms;for(let a=0;a<6;a++){let i=e[a],r=t.ms.value[a];if(!i||!i.o.visible){r.w=-1,i&&(i.w=null);continue}i.o.updateWorldMatrix(!0,!1);let s=i.o.matrixWorld;i.w?t.mv.value[a].copy(this.M.copy(s).invert()).premultiply(i.w):t.mv.value[a].identity(),(i.w??=new z).copy(s);let u=new T(...i.c||[0,0,0]).applyMatrix4(s);if(r.set(u.x,u.y,u.z,i.r),i.floor!==void 0){let l=s.elements,c=Math.hypot(l[4],l[5],l[6])||1,d=l[4]/c,y=l[5]/c,p=l[6]/c;t.mp.value[a].set(d,y,p,-(d*l[12]+y*l[13]+p*l[14])-i.floor)}}}begin(){let e=(r,s)=>{let u=1,l=0;for(;r;)u/=s,l+=u*(r%s),r=r/s|0;return l},t=++this.i%16+1,a=(e(t,2)-.5)*2/this.w,i=(e(t,3)-.5)*2/this.h;this.J.set(a/2,i/2);for(let r of this.cams){let s=this.st.get(r),u=r.projectionMatrix.elements;r.updateMatrixWorld(),s.now.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse.copy(r.matrixWorld).invert()),s.e8=u[8],s.e9=u[9],u[8]-=a,u[9]-=i,r.projectionMatrixInverse.copy(r.projectionMatrix).invert(),s.inv.multiplyMatrices(r.matrixWorld,r.projectionMatrixInverse)}}end(){for(let e of this.cams){let t=this.st.get(e),a=e.projectionMatrix.elements;a[8]=t.e8,a[9]=t.e9,e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),t.was.copy(t.now)}}render(e,t,a){let i=this.q.material.uniforms,r=this.st.get(this.cam),s=this.st.get(this.far);i.C.value=a.texture,i.H.value=this.a.texture,i.D.value=this.depth(),i.inv.value=r.inv,i.now.value=r.now,i.was.value=r.was,i.invF.value=s.inv,i.nowF.value=s.now,i.wasF.value=s.was,i.fresh.value=this.fresh?1:0,this.fresh=!1,e.setRenderTarget(this.b),this.q.render(e),[this.a,this.b]=[this.b,this.a],this.o.material.uniforms.C.value=this.a.texture,e.setRenderTarget(this.renderToScreen?null:t),this.o.render(e)}},ae=class extends w{constructor(){super(),this.i=0;let e=()=>new _(4,4,{type:ee,depthBuffer:!1});this.a=e(),this.b=e(),this.m=R("uniform sampler2D C,A;uniform float w;varying vec2 v;void main(){vec4 c=textureLod(C,v,0.);if(any(isnan(c.rgb))||any(isinf(c.rgb)))c=textureLod(A,v,0.);gl_FragColor=mix(textureLod(A,v,0.),c,w);}",{C:{value:null},A:{value:null},w:{value:1}}),this.o=R("uniform sampler2D C;varying vec2 v;void main(){gl_FragColor=textureLod(C,v,0.);}",{C:{value:null}})}setSize(e,t){this.a.setSize(e,t),this.b.setSize(e,t)}render(e,t,a){let i=this.m.material.uniforms;i.C.value=a.texture,i.A.value=this.a.texture,i.w.value=1/(this.i+1),e.setRenderTarget(this.b),this.m.render(e),[this.a,this.b]=[this.b,this.a],this.o.material.uniforms.C.value=this.a.texture,e.setRenderTarget(t),this.o.render(e)}},re=class extends w{constructor({map:e="ACESFilmicToneMapping",grain:t=.022,vig:a=.28,sat:i=1,con:r=1,tint:s=16777215}={}){super(),this.t=0,this.q=R(`#include <tonemapping_pars_fragment>
    uniform sampler2D C;uniform float grain,vig,t,sat,con;uniform vec3 tint;varying vec2 v;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 d=v-.5;vec3 c=textureLod(C,v,0.).rgb;float e=dot(d,d);c*=mix(1.,smoothstep(.95,.1,e),vig)*tint;c=${e}(max(c,0.));float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);c=sRGBTransferOETF(vec4(c,1.)).rgb;c=mix(c,c*c*(3.-2.*c),con-1.);float n=h(gl_FragCoord.xy+fract(t)*913.)+h(gl_FragCoord.xy+fract(t*1.7)*577.)-1.;c+=n*(grain*(1.-l*.6)+.004);gl_FragColor=vec4(c,1.);}`,{C:{value:null},toneMappingExposure:{value:1},grain:{value:t},vig:{value:a},t:{value:0},sat:{value:i},con:{value:r},tint:{value:new H(s)}}),this.q.material.toneMapped=!1}render(e,t,a){let i=this.q.material.uniforms;i.C.value=a.texture,i.toneMappingExposure.value=e.toneMappingExposure,i.t.value=window.__cap?.37:performance.now()%1e3/1e3,e.setRenderTarget(this.renderToScreen?null:t),this.q.render(e)}};var D={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};var se=class extends w{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof E?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=B.clone(e.uniforms),this.material=new E({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new P(this.material)}render(e,t,a){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=a.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var G=class extends w{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,a){let i=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let s,u;this.inverse?(s=0,u=1):(s=1,u=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),r.buffers.stencil.setFunc(i.ALWAYS,s,4294967295),r.buffers.stencil.setClear(u),r.buffers.stencil.setLocked(!0),e.setRenderTarget(a),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(i.EQUAL,1,4294967295),r.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),r.buffers.stencil.setLocked(!0)}},oe=class extends w{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var ne=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let a=e.getSize(new m);this._width=a.width,this._height=a.height,t=new _(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:S}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new se(D),this.copyPass.material.blending=ge,this.timer=new Le}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),a=!1;for(let i=0,r=this.passes.length;i<r;i++){let s=this.passes[i];if(s.enabled!==!1){if(s.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),s.render(this.renderer,this.writeBuffer,this.readBuffer,e,a),s.needsSwap){if(a){let u=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(u.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(u.EQUAL,1,4294967295)}this.swapBuffers()}G!==void 0&&(s instanceof G?a=!0:s instanceof oe&&(a=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new m);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let a=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(a,i),this.renderTarget2.setSize(a,i);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(a,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var Ie={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new H(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};var U=class n extends w{constructor(e,t=1,a,i){super(),this.strength=t,this.radius=a,this.threshold=i,this.resolution=e!==void 0?new m(e.x,e.y):new m(256,256),this.clearColor=new H(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);this.renderTargetBright=new _(r,s,{type:S,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let d=0;d<this.nMips;d++){let y=new _(r,s,{type:S,depthBuffer:!1});y.texture.name="UnrealBloomPass.h"+d,y.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(y);let p=new _(r,s,{type:S,depthBuffer:!1});p.texture.name="UnrealBloomPass.v"+d,p.texture.generateMipmaps=!1,this.renderTargetsVertical.push(p),r=Math.round(r/2),s=Math.round(s/2)}let u=Ie;this.highPassUniforms=B.clone(u.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new E({uniforms:this.highPassUniforms,vertexShader:u.vertexShader,fragmentShader:u.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);for(let d=0;d<this.nMips;d++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[d])),this.separableBlurMaterials[d].uniforms.invSize.value=new m(1/r,1/s),r=Math.round(r/2),s=Math.round(s/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new T(1,1,1),new T(1,1,1),new T(1,1,1),new T(1,1,1),new T(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=B.clone(D.uniforms),this.blendMaterial=new E({uniforms:this.copyUniforms,vertexShader:D.vertexShader,fragmentShader:D.fragmentShader,premultipliedAlpha:!0,blending:we,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new H,this._oldClearAlpha=1,this._basic=new Fe,this._fsQuad=new P(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.materialHighPassFilter.dispose(),this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let a=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(a,i);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(a,i),this.renderTargetsVertical[r].setSize(a,i),this.separableBlurMaterials[r].uniforms.invSize.value=new m(1/a,1/i),a=Math.round(a/2),i=Math.round(i/2)}render(e,t,a,i,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();let s=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=a.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=a.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let u=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=u.texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=n.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),u=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(a),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=s}_getSeparableBlurMaterial(e){let t=[],a=e/3;for(let s=0;s<e;s++)t.push(.39894*Math.exp(-.5*s*s/(a*a))/a);let i=[],r=[];for(let s=1;s<e;s+=2){let u=t[s],l=s+1<e?t[s+1]:0,c=u+l;i.push((s*u+(s+1)*l)/c),r.push(c)}return new E({defines:{KERNEL_PAIRS:i.length},uniforms:{colorTexture:{value:null},invSize:{value:new m(.5,.5)},direction:{value:new m(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:i},gaussianWeights:{value:r}},vertexShader:`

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

				}`})}_getCompositeMaterial(e){return new E({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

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

				}`})}};U.BlurDirectionX=new m(1,0);U.BlurDirectionY=new m(0,1);var W={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};var le=class extends w{constructor(){super(),this.isOutputPass=!0,this.uniforms=B.clone(W.uniforms),this.material=new Be({name:W.name,uniforms:this.uniforms,vertexShader:W.vertexShader,fragmentShader:W.fragmentShader}),this._fsQuad=new P(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,a){this.uniforms.tDiffuse.value=a.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},ze.getTransfer(this._outputColorSpace)===Re&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===be?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Me?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Te?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Z?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===ye?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Se?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===_e&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var Qe=matchMedia("(prefers-reduced-motion: reduce)").matches,ue=matchMedia("(pointer: coarse)").matches,At=Math.min(innerWidth,screen.width)<800,ce=(n,e=0,t=1)=>Math.min(t,Math.max(e,n)),Oe=(n,e,t)=>n+(e-n)*t;var Ke=(n,e,t)=>{let a=ce((t-n)/(e-n));return a*a*(3-2*a)};async function Dt(n,{srgb:e=!0,aniso:t=8,flip:a=!0}={}){let i=await(await fetch(n)).blob(),r=await createImageBitmap(i,{imageOrientation:a?"flipY":"none",colorSpaceConversion:"none"}),s=new Pe(r);return s.flipY=!1,s.anisotropy=t,s.generateMipmaps=!0,s.minFilter=Ce,e&&(s.colorSpace=Ee),s.needsUpdate=!0,s}function Ut(n,{bloom:e=null,alpha:t=!1,shadows:a=!1,maxDpr:i=2,tone:r=1,still:s=!1}={}){let u=n.querySelector("canvas")||n.appendChild(document.createElement("canvas")),l=new De({canvas:u,antialias:!e,alpha:t,preserveDrawingBuffer:!!window.__cap,powerPreference:"high-performance"});l.toneMapping=Z,l.toneMappingExposure=r,l.shadowMap.enabled=a,a==="soft"&&Ne(l);let c=Math.min(devicePixelRatio||1,ue?1.75:i),d=0,y=0,p=null,j=null,Q=1,o={host:n,canvas:u,r:l,w:d,h:y,onSize:[],frame:null,draw:null,visible:!1,t:0,compose:Ve};function Ve(x,v,f){let g=new _(4,4,{type:S,samples:f?0:ue?2:4,depthTexture:f?new He(4,4,ee):null});if(p=new ne(l,g),p.addPass(new Ue(x,v)),o.cam=f?.cam||v,f&&(o.look=new te(o.cam,f),ue&&(o.look.q=0),p.addPass(o.look),window.__acc||(o.taa=new ie(o.cam,v),o.taa.depth=()=>o.look.depth,p.addPass(o.taa))),e){j=new U(new m(4,4),e[0],e[1],e[2]);let C=j.materialHighPassFilter;C.fragmentShader=C.fragmentShader.replace("float v = luminance","uvec4 bits = floatBitsToUint(texel); if (any(equal(bits & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0., 0., 0., 1.); float v = luminance"),C.fragmentShader.includes("floatBitsToUint")||console.warn("bloom guard not applied"),p.addPass(j)}let M=window.__acc?new ae:null;return M&&p.addPass(M),p.addPass(f?new re(f.finish):new le),o.comp=p,o.bloom=j,o.draw=M?()=>We(M):o.taa?Ge:()=>p.render(),q(!0),p}function Ge(){let x=(o.taa.i+1)*.61803%1;o.look.phase=x;for(let v of o.areas||[])v.userData.rad??=v.shadow.radius,v.shadow.radius=v.userData.rad+x*.001;o.taa.follow(o.moving),o.taa.begin(),p.render(),o.taa.end()}function We(x){let v=window.__acc,f=o.cam,g=f.position.clone(),M=(o.areas||[]).map(h=>({l:h,p:h.position.clone(),q:h.shadow.radius})),C=o.look?.dof,N=new T,Y=new T,I=new T,F=(h,b)=>{let L=1,$=0;for(h++;h;)L/=b,$+=L*(h%b),h=h/b|0;return $};window.__lens=v>8,l.shadowMap.autoUpdate=!0;for(let h=0;h<v;h++){x.i=h,window.__ns=F(h,11),f.position.copy(g),f.updateProjectionMatrix();let b=f.projectionMatrix.elements,L=o.w*c,$=o.h*c;if(b[8]+=(F(h,2)-.5)*2/L,b[9]+=(F(h,3)-.5)*2/$,C&&C.a>0){let A=C.a*C.f/b[5]*1.9,O=Math.sqrt(F(h,5))*A,de=F(h,7)*6.2832,J=Math.cos(de)*O,V=Math.sin(de)*O;f.matrixWorld.extractBasis(N,Y,I),f.position.addScaledVector(N,J).addScaledVector(Y,V),b[8]-=b[0]*J/C.f,b[9]-=b[5]*V/C.f}f.projectionMatrixInverse.copy(f.projectionMatrix).invert(),f.updateMatrixWorld();for(let{l:A,p:O,q:de}of M){I.copy(O).sub(A.target.position);let J=I.length();N.set(0,1,0).cross(I).normalize(),Y.crossVectors(I,N).normalize();let V=F(h,13)*6.2832,me=Math.sqrt(F(h,17))*Math.tan(A.userData.ang)*J;A.position.copy(O).addScaledVector(N,Math.cos(V)*me).addScaledVector(Y,Math.sin(V)*me),A.shadow.radius=2}p.render()}f.position.copy(g),f.updateProjectionMatrix(),f.updateMatrixWorld();for(let{l:h,p:b,q:L}of M)h.position.copy(b),h.shadow.radius=L}function q(x){let v=n.getBoundingClientRect(),f=Math.max(1,Math.round(v.width)),g=Math.max(1,Math.round(v.height));window.__cap&&o.w&&!x||!x&&f===o.w&&g===o.h||(o.w=f,o.h=g,o.look&&!window.__cap&&(c=Math.min(devicePixelRatio||1,Math.max(.6,Math.sqrt((ue?9e5:Math.max(19e5,Math.min(f*g,32e5)))/(f*g))*Q))),l.setPixelRatio(c),l.setSize(f,g,!1),p&&(p.setPixelRatio(c),p.setSize(f,g)),o.onSize.forEach(M=>M(f,g)))}o.size=q,new ResizeObserver(()=>{q(),o.running||X(performance.now(),!0)}).observe(n),new IntersectionObserver(([x])=>{o.visible=x.isIntersecting,o.visible&&he()},{rootMargin:"120px"}).observe(n),document.addEventListener("visibilitychange",()=>{document.hidden||he()});let K=0,k=0,fe=0;function he(){!o.running&&o.visible&&o.frame&&(o.running=!0,K=0,requestAnimationFrame(X))}function X(x,v){if(!o.frame){o.running=!1;return}let f=K?x-K:16;K=x;let g=Math.min(f,50)/1e3;if(o.t+=g,o.frame(g,o.t),o.draw&&o.draw(),f<1e3&&++fe>12){let M=Math.min(f,45);k=k?k*.92+M*.08:M,k>21&&fe>40&&(fe=0,k=0,o.look&&Q<.75&&o.look.q>0?o.look.q--:(o.look?Q>.5:c>.8)&&(Q*=.84,o.look||(c=Math.max(.8,c*.8)),q(!0)))}v!==!0&&(o.visible&&!document.hidden?requestAnimationFrame(X):o.running=!1)}return o.go=x=>{if(o.frame=x,q(!0),window.__cap&&!n.closest(".pano")){n.classList.add("ready"),window.__step=v=>{o.t+=v,x(v,o.t),o.draw&&o.draw()},window.__s=o,(window.__scenes??={})[Object.keys(n.dataset)[0]]={s:o,step:window.__step},window.__step(.001);return}he(),o.running||X(performance.now(),!0),n.classList.add("ready")},o}function qt(n){let e=null,t=()=>{if(window.__p!==void 0)return window.__p;let a=n.getBoundingClientRect();return ce(-a.top/Math.max(1,a.height-innerHeight))};return a=>{let i=t();return e=e===null||Qe||window.__p!==void 0?i:e+(i-e)*(1-Math.exp(-a*9)),e}}function kt(n){return e=>{if(e<=n[0][0])return n[0][1];for(let t=1;t<n.length;t++)if(e<=n[t][0]){let[a,i]=n[t-1],[r,s]=n[t],u=Ke(a,r,e);return Array.isArray(i)?i.map((l,c)=>Oe(l,s[c],u)):Oe(i,s,u)}return n[n.length-1][1]}}function Nt(n){let e=[...n.querySelectorAll("[data-beat]")].map(t=>({el:t,r:t.dataset.beat.split(",").map(Number)}));return t=>{for(let{el:a,r:[i,r]}of e){let u=i<=0?1:ce((t-i)/.035),l=r>=1?1:ce((r-t)/.035),c=Math.min(u,l),d=1-c*c*(3-2*c);a.style.opacity=1-d,a.style.transform=`translate3d(0,${d*(u<1?48:-48)}px,0)`,a.style.visibility=c<.01?"hidden":"visible",a.inert=c<.5}}}export{rt as a,Qe as b,ue as c,At as d,ce as e,Oe as f,Ke as g,Dt as h,Ut as i,qt as j,kt as k,Nt as l};
