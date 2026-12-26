// Satin black lab bench that reflects whatever stands on it, with its lights and backdrop.
import * as THREE from 'three';
import { area, workshop } from './lux.js';

export function makeBench(s, lab, cam, room, size = .7) {
  const r = s.r;
  const key = new THREE.DirectionalLight(0xffecd6, 3.6); key.position.set(-.5, 1.1, .5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0003; key.shadow.normalBias = .0012; Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .1, far: 3 }); area(key, 3.4); s.areas = [key]; lab.add(key); const back = new THREE.DirectionalLight(0x9db8ff, 1.4); back.position.set(.6, .5, -1); lab.add(back);
  // Satin black bench: the robots are drawn upside down into a texture, and the bench samples it with a blur
  const ms = new THREE.Scene(), mr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), mres = new THREE.Vector2(1, 1), ml = [key, back].map(l => { const c = new THREE.DirectionalLight(l.color, l.intensity); c.position.copy(l.position).setY(-l.position.y); ms.add(c); return c; }); s.onSize.push((w, h) => { const d = r.getPixelRatio(); mres.set(w * d, h * d); mr.setSize(w * d >> 1, h * d >> 1); });
  const top = new THREE.ShaderMaterial({ transparent: true, uniforms: { o: { value: 1 }, M: { value: mr.texture }, res: { value: mres } }, vertexShader: `varying vec2 v;varying vec3 e;void main(){v=position.xz;vec4 m=modelViewMatrix*vec4(position,1.);e=m.xyz;gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform float o;uniform sampler2D M;uniform vec2 res;varying vec2 v;varying vec3 e;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float d=length(v),sm=vn(v*5.)*.6+vn(v*17.)*.4,sc=smoothstep(.93,1.,vn(vec2(v.x*3.+v.y*40.,v.y*4.-v.x*46.))),gr=vn(v*900.)*.5+vn(v*430.)*.5;vec2 uv=gl_FragCoord.xy/res;float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;vec3 R=vec3(0.);float b=(.0055+.007*sm)/max(.45,-e.z);for(int i=0;i<14;i++){float k=sqrt((float(i)+.5)/14.),a=float(i)*2.39996+ph;R+=min(texture2D(M,uv+vec2(cos(a)*res.y/res.x*.6,sin(a)*1.5)*k*b).rgb,6.);}R/=14.;
    float f=.055+.7*pow(1.-abs(normalize(e).y),3.2);vec3 c=vec3(.0105,.0112,.013)*(.75+.5*gr)*(.85+.3*sm);c+=R*f*(1.-.35*sm)*1.1;float lamp=exp(-dot(v-vec2(-.34,-.3),v-vec2(-.34,-.3))*2.6);c+=vec3(1.,.86,.7)*lamp*(.028+.03*sc+.012*sm);c+=vec3(.5,.66,1.)*.012*exp(-dot(v-vec2(.5,-.55),v-vec2(.5,-.55))*3.);c=mix(c,vec3(.017,.0135,.012),smoothstep(.7,2.6,d));gl_FragColor=vec4(c,o*smoothstep(4.6,1.4,d));}` }); const table = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), top); table.renderOrder = 1; lab.add(table);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(2, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .5 })); sh.position.y = .0004; sh.receiveShadow = true; sh.renderOrder = 2; lab.add(sh);
  const backdrop = workshop(12); backdrop.material.uniforms.o = top.uniforms.o; backdrop.renderOrder = -3; lab.add(backdrop);
  const mirror = new THREE.Group(); mirror.scale.y = -1; ms.add(mirror); ms.environment = room;
  const B = { key, back, top, table, sh, backdrop, mirror, due: true };
  const draw0 = s.draw; s.draw = () => { if (B.due) { ms.environmentIntensity = lab.environmentIntensity; const a = r.getClearAlpha(); r.setRenderTarget(mr); r.setClearColor(0, 0); r.clear(); r.render(ms, cam); r.setRenderTarget(null); r.setClearColor(0, a); } draw0(); };
  return B;
}
