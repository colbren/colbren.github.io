// Satin black lab bench that reflects whatever stands on it, with its lights and backdrop.
import * as THREE from 'three';
import { area } from './lux.js';
import { dome, terrain, chain } from './photo.js';

// photo: the HDR room behind. floor: a scanned surface.
export function makeBench(s, lab, cam, room, size = .7, { photo, turn = 0, floor }) {
  const r = s.r;
  const key = new THREE.DirectionalLight(0xffecd6, 3.6); key.position.set(-.5, 1.1, .5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0003; key.shadow.normalBias = .0012; Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .1, far: 3 }); area(key, 3.4); s.areas = [key]; lab.add(key); const back = new THREE.DirectionalLight(0x9db8ff, 1.4); back.position.set(.6, .5, -1); lab.add(back);
  // Satin black bench: the robots are drawn upside down into a texture, and the bench samples it with a blur
  const ms = new THREE.Scene(), mr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }), mres = new THREE.Vector2(1, 1), ml = [key, back].map(l => { const c = new THREE.DirectionalLight(l.color, l.intensity); c.position.copy(l.position).setY(-l.position.y); ms.add(c); return c; }); s.onSize.push((w, h) => { const d = s.ratio; mres.set(w * d, h * d); mr.setSize(w * d >> 1, h * d >> 1); });
  const fade = { value: 1 }, top = { uniforms: { o: fade } }, m = terrain(new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, color: 0x4b4e54 }), { a: floor, b: floor, sa: .8, sb: .55, bump: .5, mix: 'smoothstep(.4,.6,fbz(p*1.3))', tint: 'float wear=fbz(p*2.2)*.6+fbz(p*9.)*.4;gc=mix(vec3(dot(gc,vec3(.33))),gc,.2);gc=pow(gc*2.2,vec3(1.7))*.95*mix(.7,1.15,wear);float scr=smoothstep(.93,1.,vnz(vec2(p.x*3.+p.y*60.,p.y*4.-p.x*66.)))*fbz(p*3.);gc+=scr*.12;gn.z=clamp(gn.z*mix(.42,.95,wear)-scr*.2,.05,1.);' });
  // polish: the mirrored robots, blurred by how worn the floor is at that spot
  chain(m, 'polish', q => { Object.assign(q.uniforms, { o: fade, M: { value: mr.texture }, res: { value: mres } }); q.fragmentShader = 'uniform float o;uniform sampler2D M;uniform vec2 res;\n' + q.fragmentShader.replace('#include <opaque_fragment>', `{vec2 uv=gl_FragCoord.xy/res;float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;vec3 R=vec3(0.),V=normalize(vViewPosition);float b=(.004+.02*gn.z)/max(.45,length(vViewPosition));vec2 w=(normal-normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)).xy*.03;for(int i=0;i<14;i++){float k=sqrt((float(i)+.5)/14.),a=float(i)*2.39996+ph;R+=min(texture2D(M,uv+w+vec2(cos(a)*res.y/res.x*.6,sin(a)*1.6)*k*b).rgb,6.);}R/=14.;float nv=abs(dot(normal,V));outgoingLight+=R*(.09+.65*pow(1.-nv,3.))*(1.15-gn.z*.55);diffuseColor.a=o*smoothstep(4.6,2.,length(vGw.xz));}\n#include <opaque_fragment>`); });
  const table = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), m); table.receiveShadow = true; table.renderOrder = 1; lab.add(table); const sh = { material: {} };
  const backdrop = dome(photo, { R: 12, turn, gain: .44, blur: .04, fade, grade: 'c=c/(1.+c*.8);c=mix(vec3(dot(c,vec3(.33))),c,.75);c*=vec3(.95,.98,1.04)*mix(.4,1.,smoothstep(-.3,.1,n.y));' }); backdrop.renderOrder = -3; lab.add(backdrop);
  const mirror = new THREE.Group(); mirror.scale.y = -1; ms.add(mirror); ms.environment = room;
  const B = { key, back, top, table, sh, backdrop, mirror, due: true };
  const draw0 = s.draw; s.draw = () => { if (B.due) { ms.environmentIntensity = lab.environmentIntensity; const a = r.getClearAlpha(); r.setRenderTarget(mr); r.setClearColor(0, 0); r.clear(); r.render(ms, cam); r.setRenderTarget(null); r.setClearColor(0, a); } draw0(); };
  return B;
}
