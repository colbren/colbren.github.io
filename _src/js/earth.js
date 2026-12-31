import * as THREE from 'three';
import { weld } from './weld.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { texture, small } from './kit.js';
import { boardTex } from './surfaces.js';
import { wrap, scan } from './photo.js';

// ---------- Earth: day/night, drifting clouds with shadows, sun glint, and a ray-marched atmosphere ----------
export async function makeEarth({ hi = !small } = {}) {
  const T = '/assets/tex/';
  const [day, night, clouds, water] = await Promise.all([
    texture(T + (hi ? 'day-8k.webp' : 'day-4k.webp')), texture(T + 'night-4k.webp'),
    texture(T + 'clouds-4k.webp', { srgb: false }), texture(T + 'water-2k.webp', { srgb: false })]);
  for (const t of [day, night, clouds, water]) t.wrapS = THREE.RepeatWrapping;
  const sun = { value: new THREE.Vector3(1, 0, 0) }, drift = { value: 0 }, city = { value: 1 };
  const surface = new THREE.ShaderMaterial({
    uniforms: { day: { value: day }, night: { value: night }, clouds: { value: clouds }, water: { value: water }, sun, drift, city },
    vertexShader: `varying vec3 vN,vP;varying vec2 vUv;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `
      uniform sampler2D day,night,clouds,water;uniform vec3 sun;uniform float drift,city;varying vec3 vN,vP;varying vec2 vUv;
      void main(){
        vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
        vec3 E=normalize(cross(vec3(0,1,0),N)),U=cross(N,E);
        vec2 cu=vUv+vec2(drift,0.);
        float c=texture2D(clouds,cu).r;
        // break the cloud map up with finer copies of itself, so it holds up close
        float near=smoothstep(1.6,.35,distance(cameraPosition,vP)),f1=texture2D(clouds,cu*7.3+.31).r,f2=texture2D(clouds,cu*23.7+.13).r;
        c=clamp(c+(c*(1.-c)*4.)*((f1-.42)*.55+(f2-.42)*.4)*near,0.,1.);
        vec2 toSun=vec2(dot(sun,E),dot(sun,U));
        float mu=dot(N,sun);
        float sh=texture2D(clouds,cu+toSun*vec2(.0016,.0032)/max(mu,.25)).r;
        // cloud relief, so the tops catch a low sun
        vec2 px=vec2(1./4096.,1./2048.);
        float cx=texture2D(clouds,cu+vec2(px.x*1.5,0)).r-texture2D(clouds,cu-vec2(px.x*1.5,0)).r;
        float cy=texture2D(clouds,cu+vec2(0,px.y*1.5)).r-texture2D(clouds,cu-vec2(0,px.y*1.5)).r;
        vec2 fx=vec2(1./4096.,0.),fy=vec2(0.,1./2048.);cx+=(texture2D(clouds,(cu+fx*.2)*7.3+.31).r-texture2D(clouds,(cu-fx*.2)*7.3+.31).r)*.9*near;cy+=(texture2D(clouds,(cu+fy*.2)*7.3+.31).r-texture2D(clouds,(cu-fy*.2)*7.3+.31).r)*.9*near;
        vec3 CN=normalize(N-(E*cx+U*cy)*1.15);
        float lit=smoothstep(-.04,.32,mu)*max(mu,0.)*1.05+smoothstep(-.12,.1,mu)*.02;
        // sunlight reddens as it grazes the edge
        vec3 light=mix(vec3(1.,.42,.16),vec3(1.,.97,.92),smoothstep(-.02,.34,mu))*lit;
        vec3 d=texture2D(day,vUv).rgb; float l=dot(d,vec3(.3,.6,.1)); d=max(mix(vec3(l),d,1.06),0.); d=pow(d,vec3(1.3))*1.16;
        float w=1.-smoothstep(.35,.75,texture2D(water,vUv).r); w=max(w,0.);
        float sea=1.-texture2D(water,vUv).r; sea=smoothstep(.25,.6,sea);
        vec3 col=d*light*(1.-.62*sh*(1.-c));
        vec3 H=normalize(V+sun); float nh=max(dot(N,H),0.),fr=.06+.94*pow(1.-max(dot(V,H),0.),5.);float wv=.75+.5*texture2D(clouds,vUv*9.).r;float sp=pow(nh,260.*wv)*.62+pow(nh,46.)*.13+pow(nh,12.)*.018;
        col+=sp*sea*light*vec3(1.,.93,.8)*(1.-c)*(1.+6.*fr);
        // light scattered back out of the water
        col+=sea*vec3(.006,.02,.045)*lit*(1.-c);
        float cl=pow(max(dot(CN,sun),0.),.85)*.62+smoothstep(-.12,.1,mu)*.03;
        vec3 ccol=mix(vec3(1.,.5,.25),vec3(1.),smoothstep(-.02,.3,mu))*cl;
        col=mix(col,ccol,smoothstep(.04,.95,c)*.95);
        vec3 nt=texture2D(night,vUv).rgb; float nl=max(nt.r-nt.b*.55-.02,0.);
        col+=vec3(1.,.66,.32)*pow(nl,1.35)*7.*city*(1.-smoothstep(-.16,.05,mu))*(1.-.8*c);
        gl_FragColor=vec4(col,1.);
      }` });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), surface);
  const RA = 1.034;
  const air = new THREE.Mesh(new THREE.SphereGeometry(RA, 128, 96), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { sun },
    vertexShader: `varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `
      uniform vec3 sun;varying vec3 vP;const float RA=${RA};const float H=.0062;
      const vec3 BR=vec3(5.8,13.5,33.1)*4.4;const float BM=30.;
      vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e5,-1e5);h=sqrt(h);return vec2(-b-h,-b+h);}
      float od(vec3 p,vec3 d){vec2 h=hit(p,d,RA);float st=h.y/6.,s=0.;for(int i=0;i<6;i++){vec3 q=p+d*st*(float(i)+.5);s+=exp(-(length(q)-1.)/H)*st;}return s;}
      void main(){
        vec3 o=cameraPosition,d=normalize(vP-o);vec2 a=hit(o,d,RA),g=hit(o,d,1.);
        float t0=max(a.x,0.),t1=a.y;if(g.x>0.&&g.x<1e4)t1=min(t1,g.x);
        float st=(t1-t0)/14.,acc=0.;vec3 sumR=vec3(0.);float sumM=0.;vec3 sM=vec3(0.);
        for(int i=0;i<14;i++){vec3 p=o+d*(t0+st*(float(i)+.5));float h=exp(-(length(p)-1.)/H)*st;acc+=h;
          vec2 e=hit(p,sun,.9985);float shade=(e.x>0.&&e.x<1e4)?0.:1.;
          float sd=od(p,sun);vec3 at=exp(-(BR*(acc+sd)+BM*1.1*(acc+sd)*.25));sumR+=at*h*shade;sM+=at*h*shade;}
        float mu=dot(d,sun);float pr=.0597*(1.+mu*mu);float gg=.76;float pm=.1194*((1.-gg*gg)*(1.+mu*mu))/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));
        float down=(g.x>0.&&g.x<1e4)?max(0.,dot(-d,normalize(o+d*g.x))):0.;gl_FragColor=vec4((sumR*BR*pr+sM*BM*pm)*4.6*mix(1.,.3,smoothstep(.12,.75,down)),1.);
      }` }));
  air.renderOrder = 2;
  const group = new THREE.Group(); group.add(globe, air);
  return { group, globe, air, sun: sun.value, drift, city };
}

export async function makeStars() {
  const t = await texture('/assets/tex/stars-4k.webp'); t.mapping = THREE.EquirectangularReflectionMapping;
  const m = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, toneMapped: false, color: 0x8a8f9a }));
  // Crisp point stars on top of the soft Milky Way
  const n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - u * u), b = Math.pow(rnd(), 7) * 2.4 + .1, k = rnd(); p.set([q * Math.cos(a) * 38, u * 38, q * Math.sin(a) * 38], i * 3); c.set([b * (1 - .2 * k), b * .95, b * (.8 + .3 * k)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  const G = new THREE.Group(); G.add(m, pts); G.rotation.set(.5, 1.2, .3); G.traverse(o => { o.renderOrder = -5; o.frustumCulled = false; }); return G;
}

// ---------- CubeSat: a generic 3U spacecraft with deployed panels ----------
function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
// Triple-junction cells: clipped corners, silver grid fingers, busbars. Returns colour + roughness/metal maps.
function cells(cols, rows) {
  const W = 256 * cols, H = 152 * rows, pad = 7;
  const paint = mode => (g) => {
    g.fillStyle = mode ? '#00b400' : '#1a1c20'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const X = x * 256 + pad, Y = y * 152 + pad, w = 256 - 2 * pad, h = 152 - 2 * pad, k = 26;
      g.save(); g.beginPath(); g.moveTo(X + k, Y); g.lineTo(X + w - k, Y); g.lineTo(X + w, Y + k); g.lineTo(X + w, Y + h); g.lineTo(X, Y + h); g.lineTo(X, Y + k); g.closePath(); g.clip();
      if (mode) { g.fillStyle = '#003a30'; g.fillRect(X, Y, w, h); }
      else { const q = g.createLinearGradient(X, Y, X + w, Y + h), v = ((x * 7 + y * 13) % 5) * 1.6; q.addColorStop(0, `rgb(${13 + v},${16 + v},${29 + v * 1.5})`); q.addColorStop(1, `rgb(${8 + v},${9 + v},${17 + v * 1.4})`); g.fillStyle = q; g.fillRect(X, Y, w, h); }
      g.strokeStyle = mode ? '#0070d0' : 'rgba(178,188,208,.34)'; g.lineWidth = 1; for (let i = 6; i < w; i += 7) { g.beginPath(); g.moveTo(X + i, Y); g.lineTo(X + i, Y + h); g.stroke(); }
      g.fillStyle = mode ? '#0050f0' : 'rgba(205,212,224,.82)'; g.fillRect(X, Y + h * .5 - 2, w, 4); g.fillRect(X, Y + h - 6, w, 6);
      g.restore();
    }
  };
  // every cell is bonded at a very slightly different angle, so each one catches the light differently
  const tilt = g => { g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, W, H); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = rnd() * 9, b = rnd() * 9, q = g.createLinearGradient(x * 256, y * 152, x * 256 + 256, y * 152 + 152); q.addColorStop(0, `rgb(${128 + a - 2.5},${128 + b - 2.5},255)`); q.addColorStop(1, `rgb(${128 + a + 2.5},${128 + b + 2.5},255)`); g.fillStyle = q; g.fillRect(x * 256 + 7, y * 152 + 7, 242, 138); } };
  return { map: canvasTex(W, H, paint(0)), rm: canvasTex(W, H, paint(1), { srgb: false }), tilt: canvasTex(W, H, tilt, { srgb: false }) };
}
function foil() { // crinkled kapton: heightfield of random facets turned into a normal map
  const n = 256, h = new Float32Array(n * n); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) { const a = rnd() * 6.283, cx = rnd() * n, cy = rnd() * n, L = 14 + rnd() * 60, am = rnd() - .5, ca = Math.cos(a), sa = Math.sin(a); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let dx = x - cx, dy = y - cy; dx -= Math.round(dx / n) * n; dy -= Math.round(dy / n) * n; const u = dx * ca + dy * sa, v = -dx * sa + dy * ca; if (Math.abs(v) < L && Math.abs(u) < 11) h[y * n + x] += am * (1 - Math.abs(u) / 11) * (1 - Math.abs(v) / L) * 9; } }
  return canvasTex(n, n, g => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[i], dy = h[((y + 1) % n) * n + x] - h[i], l = Math.hypot(dx, dy, 1.1); im.data.set([128 - 127 * dx / l, 128 - 127 * dy / l, 128 + 127 * 1.1 / l, 255], i * 4); } g.putImageData(im, 0, 0); }, { srgb: false, repeat: [1.4, 1.4] });
}

export const satScans = () => Promise.all([scan('paint'), scan('concrete')]).then(([paint, concrete]) => ({ paint, concrete }));
export function makeCubeSat({ inside = false, scans = null } = {}) {
  const G = new THREE.Group(), M = THREE.MeshPhysicalMaterial;
  const alu = new M({ color: 0xc6cad0, metalness: 1, roughness: .32 }), dark = new M({ color: 0x16181b, metalness: .7, roughness: .42 });
  const gold = new M({ color: 0xffa53a, metalness: 1, roughness: .2, normalMap: foil(), normalScale: new THREE.Vector2(.9, .9) });
  const black = new M({ color: 0x0a0a0b, metalness: .2, roughness: .7 }), white = new M({ color: 0xe2e1dc, metalness: 0, roughness: .6 });
  if (scans) { // machined, anodised and handled: fine scratches, uneven sheen, dulled edges
    wrap(alu, scans.paint, { scale: .9, bump: .07, colour: 0, rough: .85, dirt: 'float sc=vnz(vec2(p.x*260.+p.z*260.,p.y*9.)),bl=fbz(p.xy*5.+p.z*7.);diffuseColor.rgb*=.74+.2*bl+.1*sc;dRough=.12*sc+.16*bl;' });
    wrap(dark, scans.paint, { scale: 1.4, bump: .15, colour: 0, rough: .9, dirt: 'diffuseColor.rgb*=.7+.8*fbz(p.xy*9.+p.z*5.);' }); wrap(white, scans.concrete, { scale: 1.1, bump: .12, colour: 0, dirt: 'diffuseColor.rgb*=.82+.22*fbz(p.xy*6.+p.z*6.);' });
  }
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, to = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const box = (w, h, d, r = .012) => new RoundedBoxGeometry(w, h, d, 3, r);
  // Bus: 1 x 3 x 1 units, foil core inside an anodised frame
  const door = new THREE.Group(), stack = new THREE.Group(), mods = [];
  if (!inside) add(box(.93, 2.94, .93, .02), gold); else { // hollow bus: foil walls, a hatch on the front and the avionics stack behind it
    add(box(.03, 2.94, .93, .01), gold, -.45); add(box(.03, 2.94, .93, .01), gold, .45); add(box(.93, 2.94, .03, .01), gold, 0, 0, -.45); add(box(.93, 1, .9, .02), gold, 0, .98, 0); add(box(.93, .04, .93, .01), gold, 0, -1.45, 0);
    door.position.set(-.4, -.5, .475); G.add(door); add(box(.8, 1.86, .02, .006), new M({ color: 0x8d9298, metalness: 1, roughness: .5 }), .4, 0, -.012, 0, 0, 0, door); for (const y of [-.7, 0, .7]) add(new THREE.CylinderGeometry(.022, .022, .16, 20), alu, 0, y, 0, 0, 0, 0, door);
    G.add(stack); const ic = new M({ color: 0x0f1012, roughness: .4, clearcoat: .35 }), tin = new M({ color: 0xbfc4ca, metalness: 1, roughness: .3 }), pin = new M({ color: 0xd9b25c, metalness: 1, roughness: .3 }), wire = c => new M({ color: c, roughness: .5 });
    const board = (cs, sd, to, y = 0) => { const t = boardTex(cs, sd), m = new M({ map: t.map, bumpMap: t.bump, bumpScale: 1.5, metalnessMap: t.metal, metalness: 1, roughness: .42, clearcoat: .7, clearcoatRoughness: .2 }), e = new M({ color: cs[0], roughness: .6 }); const g = new THREE.Mesh(new THREE.BoxGeometry(.76, .022, .76), [e, e, m, m, e, e]); g.position.y = y; to.add(g); add(box(.44, .07, .07, .004), ic, .05, y + .045, -.335, 0, 0, 0, to); for (let i = 0; i < 26; i++) for (const s of [0, 1]) add(new THREE.BoxGeometry(.007, .05, .007), pin, -.155 + i * .0165, y + .1, -.35 + s * .03, 0, 0, 0, to); for (const x of [-.34, .34]) for (const z of [-.34, .34]) add(new THREE.CylinderGeometry(.02, .02, .05, 6), pin, x, y + .035, z, 0, 0, 0, to); };
    const chip = (to, x, y, z, w, d, h = .028, m = ic) => { add(box(w, h, d, .003), m, x, y + h / 2, z, 0, 0, 0, to); if (m === ic) for (const s of [-1, 1]) for (let i = 0; i < d / .02 - 1; i++) add(new THREE.BoxGeometry(.022, .006, .007), tin, x + s * (w / 2 + .008), y + .005, z - d / 2 + .02 + i * .02, 0, 0, 0, to); }, scatter = (to, y, sd) => { let q = sd; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) add(new THREE.BoxGeometry(.022, .01, .013), R() < .5 ? wire(0xa9835a) : ic, (R() - .5) * .66, y + .005, (R() - .42) * .6, 0, R() < .5 ? 0 : 1.571, 0, to); };
    const green = ['#0b3d24', '#072c19', '#126038'], blk = ['#101317', '#090b0d', '#23282f'], mod = () => { const g = new THREE.Group(); stack.add(g); mods.push(g); return g; };
    // onboard computer
    { const g = mod(); board(green, 7, g); chip(g, -.1, .011, .06, .2, .2, .03, tin); chip(g, .17, .011, .1, .1, .16); chip(g, .17, .011, -.12, .1, .13); chip(g, -.24, .011, .2, .07, .09); scatter(g, .011, 31); add(box(.09, .035, .12, .004), tin, -.3, .03, -.08, 0, 0, 0, g); }
    // radio: two shielded cans and coax out
    { const g = mod(); board(blk, 11, g); add(box(.34, .085, .4, .008), tin, -.14, .055, .1, 0, 0, 0, g); add(box(.2, .065, .24, .008), tin, .2, .045, .14, 0, 0, 0, g); for (const z of [-.1, 0]) { const c = add(new THREE.CylinderGeometry(.026, .026, .1, 24), pin, .36, .045, z, 0, 0, 1.5708, g); c.castShadow = false; add(new THREE.CylinderGeometry(.034, .034, .03, 6), pin, .38, .045, z, 0, 0, 1.5708, g); } scatter(g, .011, 77); }
    // attitude control: three reaction wheels at right angles, with torque rods
    { const g = mod(); board(green, 19, g, -.14); const hub = (x, y, z, rx, rz) => { const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.set(rx, 0, rz); g.add(w); add(new THREE.CylinderGeometry(.135, .135, .1, 56), new M({ color: 0x24272c, metalness: .8, roughness: .38 }), 0, 0, 0, 0, 0, 0, w); add(new THREE.CylinderGeometry(.118, .118, .012, 56), alu, 0, .054, 0, 0, 0, 0, w); add(new THREE.TorusGeometry(.118, .007, 10, 56), pin, 0, .058, 0, 1.5708, 0, 0, w); add(new THREE.CylinderGeometry(.03, .03, .02, 24), tin, 0, .066, 0, 0, 0, 0, w); for (let i = 0; i < 6; i++) { const a = i * 1.0472; add(new THREE.CylinderGeometry(.013, .013, .016, 6), dark, Math.cos(a) * .078, .062, Math.sin(a) * .078, 0, 0, 0, w); } }; hub(-.2, -.06, .17, 0, 0); hub(.16, .02, .27, 1.5708, 0); hub(.3, .02, -.05, 0, -1.5708); const cu = new M({ color: 0xb7622d, metalness: 1, roughness: .34 }); add(new THREE.CylinderGeometry(.026, .026, .6, 28), cu, -.02, -.07, -.18, 0, 0, 1.5708, g); for (const x of [-.3, .27]) add(box(.03, .08, .08, .004), dark, x, -.07, -.18, 0, 0, 0, g); }
    // power: four cells in a tray over the charge board
    { const g = mod(); board(blk, 23, g, -.16); const wrap = new M({ color: 0x2b6cb0, roughness: .32, clearcoat: .6 }); for (let i = 0; i < 4; i++) { const z = -.24 + i * .165; add(new THREE.CylinderGeometry(.078, .078, .6, 40), wrap, 0, -.04, z, 0, 0, 1.5708, g); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.079, .079, .03, 40), tin, s * .305, -.04, z, 0, 0, 1.5708, g); add(new THREE.CylinderGeometry(.03, .03, .012, 24), tin, s * .325, -.04, z, 0, 0, 1.5708, g); } } for (const x of [-.22, .22]) add(box(.05, .15, .7, .01), dark, x, -.075, 0, 0, 0, 0, g); add(box(.62, .012, .05, .004), wire(0xc9962b), 0, .045, .006, 0, 0, 0, g); }
    // rods that hold the stack together
    for (const x of [-.34, .34]) for (const z of [-.34, .34]) { const o = add(new THREE.CylinderGeometry(.009, .009, 1, 10), alu, x, 0, z, 0, 0, 0, stack); o.userData.rod = 1; }
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(box(.085, 3.06, .085), alu, x * .468, 0, z * .468);
  for (const y of [-1.49, -.5, .5, 1.49]) for (const [x, z, w, d] of [[0, .474, .86, .05], [0, -.474, .86, .05], [.474, 0, .05, .86], [-.474, 0, .05, .86]]) add(box(w, .07, d), alu, x, y, z);
  const bolt = new THREE.CylinderGeometry(.013, .013, .012, 12); const bolts = new THREE.InstancedMesh(bolt, dark, 64); let k = 0; const mm = new THREE.Matrix4(), e = new THREE.Euler();
  for (const y of [-1.42, -.57, -.43, .43, .57, 1.42]) for (const s of [-1, 1]) for (const f of [0, 1, 2, 3]) { if (k >= 64) break; const a = f * Math.PI / 2; mm.makeRotationFromEuler(e.set(Math.PI / 2, 0, 0)); const p = new THREE.Vector3(s * .468, y, .515).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); const r = new THREE.Matrix4().makeRotationY(a); mm.premultiply(r); mm.setPosition(p); bolts.setMatrixAt(k++, mm); } bolts.count = k; G.add(bolts);
  // Body-mounted cells on the +z side
  const bc = cells(2, 5), solar = c => new M({ map: c.map, roughnessMap: c.rm, metalnessMap: c.rm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .05, clearcoatNormalMap: c.tilt, clearcoatNormalScale: new THREE.Vector2(1.6, 1.6), normalMap: c.tilt, normalScale: new THREE.Vector2(1.6, 1.6), iridescence: .18, iridescenceIOR: 1.5 });
  inside ? add(box(.8, 1.86, .025, .006), solar(bc), .4, 0, .015, 0, 0, 0, door) : add(box(.8, 1.86, .025, .006), solar(bc), 0, -.5, .49);
  // Payload telescope looking out of the +z upper unit
  add(box(.8, .84, .03, .01), dark, 0, 1, .485);
  add(new THREE.CylinderGeometry(.31, .31, .16, 64, 1, true), alu, 0, 1, .55, Math.PI / 2); add(new THREE.TorusGeometry(.31, .02, 16, 72), alu, 0, 1, .63);
  add(new THREE.CylinderGeometry(.285, .27, .14, 64, 1, true), new M({ color: 0x040404, roughness: .8, side: THREE.BackSide }), 0, 1, .56, Math.PI / 2);
  add(new THREE.SphereGeometry(.42, 48, 24, 0, 6.3, 0, .72), new M({ color: 0x0a0f1c, metalness: 0, roughness: .03, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420 }), 0, 1, .22, Math.PI / 2);
  // Star tracker, sun sensors, patch antenna, umbilical
  add(new THREE.CylinderGeometry(.085, .11, .2, 40), black, .505, 1.12, -.12, 0, 0, -Math.PI / 2); add(box(.03, .62, .62, .01), white, .492, .05, 0); add(box(.022, .4, .4, .006), new M({ color: 0xb98a3b, metalness: 1, roughness: .35 }), .512, .05, 0);
  add(box(.03, .3, .5, .01), dark, .49, -1, 0); for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(.016, .016, .03, 12), gold, .505, -1.07 + (i / 4 | 0) * .07, -.14 + (i % 4) * .09, 0, 0, Math.PI / 2);
  add(box(.1, .1, .04, .01), black, -.3, 1.36, .5); add(box(.1, .1, .04, .01), black, .3, .62, .5);
  // Deployed wings: three hinged panels a side
  const wing = cells(2, 6), wm = solar(wing), back = new M({ color: 0x8d7a52, metalness: .35, roughness: .5 }), wings = [];
  for (const s of [-1, 1]) {
    let par = new THREE.Group(); par.position.set(s * .5, 0, -.44); G.add(par); wings.push({ g: par, s, i: 0 });
    for (let i = 0; i < 3; i++) {
      const p = par; add(box(.94, 2.84, .03, .008), back, s * .5, 0, 0, 0, 0, 0, p); add(box(.9, 2.78, .012, .004), wm, s * .5, 0, .02, 0, 0, 0, p);
      for (const y of [-1.05, 0, 1.05]) add(new THREE.CylinderGeometry(.03, .03, .2, 20), alu, 0, y, 0, 0, 0, 0, p);
      if (i < 2) { const nx = new THREE.Group(); nx.position.set(s * 1, 0, 0); p.add(nx); wings.push({ g: nx, s, i: i + 1 }); par = nx; }
    }
  }
  // Tape-spring antennas
  const tape = new M({ color: 0xd9dade, metalness: 1, roughness: .25, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.y = -1.52; g.rotation.y = i * Math.PI / 2 + Math.PI / 4; G.add(g); const a = add(new THREE.CylinderGeometry(.03, .03, 1.7, 10, 1, true, 0, 2.2), tape, .72, -.34, 0, 0, 0, 1.12, g); a.scale.z = .5; }
  add(box(.96, .06, .96, .02), alu, 0, 1.5, 0); add(box(.96, .06, .96, .02), alu, 0, -1.5, 0); add(new THREE.CylinderGeometry(.2, .22, .05, 48), black, 0, 1.55, 0);
  const deploy = t => { for (const w of wings) w.g.rotation.y = w.i === 0 ? w.s * (1 - t) * Math.PI * .5 : -w.s * (1 - t) * Math.PI * (w.i % 2 ? 1 : -1) * .98; };
  // t = 0 shut, 1 with the hatch swung and the stack drawn out and spread
  const open = t => { if (!inside) return; const e = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, a = e(t / .5), b = e((t - .28) / .72); door.rotation.y = -a * 2.05; stack.visible = t > .001; stack.position.set(0, -.5 + b * .12, b * 1.15); mods.forEach((m, i) => { m.position.y = (1.5 - i) * (.4 + .3 * b); }); stack.children.forEach(o => { if (o.userData.rod) o.scale.y = 1.5 + 1.05 * b; }); };
  weld(G); open(0); deploy(1); return { group: G, deploy, open, mods };
}

// Lighting environment in orbit: black sky, blue Earthlight from below, a small hot sun for reflections.
export function orbitEnv(renderer, sunDir, earthDir) {
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { s: { value: sunDir }, e: { value: earthDir } },
    vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 s,e;varying vec3 d;void main(){vec3 n=normalize(d);float k=dot(n,e);vec3 c=vec3(.006,.008,.012);
      float day=smoothstep(-.35,.6,dot(n,s)+.35);c+=smoothstep(.12,.32,k)*mix(vec3(.02,.03,.055),vec3(.42,.5,.6),day)*(.75+.5*smoothstep(-.3,.3,sin(n.x*9.+sin(n.z*7.)*2.)));c+=smoothstep(.05,.16,k)*(1.-smoothstep(.16,.3,k))*vec3(.35,.55,.9)*day;
      c+=pow(max(dot(n,s),0.),900.)*vec3(60.,54.,45.);c+=pow(max(dot(n,s),0.),12.)*vec3(.5,.42,.3);gl_FragColor=vec4(c,1.);}` })));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, .01).texture; p.dispose(); return t;
}
