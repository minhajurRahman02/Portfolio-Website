// Star map: the six pages as six worlds on one route. It is drawn straight onto the finished picture,
// so each world is a flat card with a sphere worked out inside it, and its edge stays smooth.
import * as THREE from 'three';
import { clamp, lerp, smooth, smoother } from './util.js';

const u = (value) => ({ value }), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const OVER = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
const QV = 'uniform vec2 c,sz;uniform float ext;varying vec2 p;void main(){p=position.xy*ext;gl_Position=vec4(c+position.xy*sz*ext,0.,1.);}';
const HEAD = `varying vec2 p;uniform sampler2D map,ring,nz;uniform float px,a,t,near;
vec3 turn(vec3 n,float r,float s){float c=cos(r),d=sin(r);n.xy=mat2(c,d,-d,c)*n.xy;c=cos(s);d=sin(s);n.xz=mat2(c,d,-d,c)*n.xz;return n;}
vec3 tex(vec3 n){return texture2D(map,vec2(atan(n.z,n.x)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.14159265+.5),-.4).rgb;}
const vec3 L=vec3(-.62,.52,.42);void put(vec3 c,float k){gl_FragColor=vec4(c,k)*a;}\n`;
const KIND = {
  earth: `void main(){float r=length(p),k=smoothstep(1.+px,1.-px,r);vec3 l=normalize(L);vec3 n=vec3(p,sqrt(max(1.-r*r,0.)));float mu=dot(n,l);vec3 o=pow(tex(turn(n,.41,t*.10-1.75)),vec3(.85))*(smoothstep(-.12,.7,mu)*1.25+.02);float f=1.-n.z;o+=vec3(.25,.52,1.)*pow(f,2.4)*smoothstep(-.3,.5,mu)*.95;
   float h=max(r-1.,0.);float g=exp(-h*11.)*(.12+.88*smoothstep(-.5,.8,dot(normalize(p),l.xy)))*.75;put(mix(vec3(.22,.48,1.)*g,o,k),max(k,g*.6));}`,
  giant: `float rg(vec2 q,out vec3 c){float x=(length(q)-1.2)/1.1;c=vec3(0.);if(x<0.||x>1.)return 0.;vec4 s=texture2D(ring,vec2(x,.5));c=s.rgb*1.05;return s.a*smoothstep(0.,.03,x)*smoothstep(1.,.97,x);}
   void main(){float r=length(p),k=smoothstep(1.+px,1.-px,r);vec3 l=normalize(L);vec3 n=vec3(p,sqrt(max(1.-r*r,0.)));float mu=dot(n,l);vec3 o=pow(tex(turn(n,-.30,t*.07)),vec3(.95))*(smoothstep(-.10,.75,mu)*1.25+.015);
   vec2 q=mat2(.955,-.296,.296,.955)*p;q.y/=.30;vec3 rc;float ra=rg(q,rc);float hid=q.y>0.?k:0.;vec2 s=q+vec2(1.1,-1.6)*.55;float sh=smoothstep(1.02,.92,length(vec2(s.x,s.y*.30)))*step(0.,q.y+.4);rc*=1.-.75*sh;ra*=1.-hid;
   o*=1.-.35*smoothstep(.12,.0,abs(q.y*.30+.10))*k;put(mix(o*k,rc*ra,ra),max(k,ra));}`,
  ice: `void main(){float r=length(p),k=smoothstep(1.+px,1.-px,r);vec3 l=normalize(L);vec3 n=vec3(p,sqrt(max(1.-r*r,0.)));vec3 m=turn(n,.2,t*.08+1.);vec3 c=tex(m);float g=dot(c,vec3(.333));float e=dot(tex(normalize(m+turn(l,.2,t*.08+1.)*.012)),vec3(.333))-g;float mu=dot(n,l)-e*2.;put(mix(vec3(g),c,.15)*vec3(.92,1.,1.1)*(smoothstep(-.05,.8,mu)*1.45+.02)*k,k);}`,
  eclipse: `void main(){float r=length(p),k=smoothstep(1.+px,1.-px,r);float an=dot(normalize(p),normalize(vec2(-.86,-.42)));float s=pow(max(an*.5+.5,0.),7.);float h=max(r-1.,0.);vec3 rim=mix(vec3(1.,.34,.08),vec3(1.,.93,.82),s)*(exp(-h*34.)*(.25+2.2*s)+exp(-h*6.)*s*.55)*(1.-k);float d=length(p-vec2(-.93,-.45));vec3 st=vec3(1.,.72,.42)*(exp(-d*d*90.)*2.+exp(-d*5.)*.55)*(1.-k);vec3 c=rim+st;put(c+vec3(.006,.007,.012)*k,clamp(max(k,max(c.r,c.b)),0.,1.));}`,
  star: `void main(){float r=length(p),k=smoothstep(1.+px,1.-px,r);vec3 n=vec3(p,sqrt(max(1.-r*r,0.)));vec3 m=turn(n,.2,t*.05);vec2 q=vec2(atan(m.z,m.x)/6.2831853,m.y*.42);float g=texture2D(nz,q*vec2(3.,3.)+t*.002).r*.35+texture2D(nz,q*vec2(9.,9.)-t*.003).g*.4+texture2D(nz,q*vec2(22.,22.)).b*.35;float T=smoothstep(.25,.85,g)*.75+.42;T*=.45+.55*pow(n.z,.6);vec3 o=mix(vec3(.75,.13,.01),vec3(1.,.62,.20),smoothstep(.2,.7,T));o=mix(o,vec3(1.,.93,.74),smoothstep(.65,1.15,T));
   float h=max(r-1.,0.);vec3 gl=vec3(1.,.46,.15)*(exp(-h*5.)*.62+exp(-h*17.)*.4)*smoothstep(2.4,1.2,r);put(mix(gl,o,k),max(k,gl.r));}`,
  hole: `vec3 fire(float x){return mix(mix(vec3(1.,.94,.82),vec3(1.,.66,.34),smoothstep(0.,.45,x)),vec3(.62,.24,.07),smoothstep(.4,1.,x));}
   void main(){vec2 q=mat2(.978,.208,-.208,.978)*p;float r=length(q);float sh=smoothstep(1.+px,1.-px,r);vec3 c=vec3(0.);float al=sh;
   float an=atan(q.y,q.x);float up=smoothstep(-.35,.45,q.y/max(r,.01));float w=mix(.22,.95,up);float x=(r-1.05)/w;float n=texture2D(nz,vec2(an*.16-t*.01,r*.9)).g;float ha=smoothstep(0.,.12,x)*smoothstep(1.,.35,x)*(.65+.6*n)*(1.-sh);c=fire(clamp(x,0.,1.))*ha;al=max(al,ha);
   vec2 d=vec2(q.x,q.y/.19);float e=length(d);float y=(e-1.25)/1.95;float n2=texture2D(nz,vec2(atan(d.y,d.x)*.16-t*.012,e*.55)).r;float b=smoothstep(0.,.10,y)*pow(max(1.-y,0.),.8)*(.55+.8*n2);if(q.y>0.)b*=1.-smoothstep(1.25,1.0,r);b=clamp(b,0.,1.);c=mix(c,fire(clamp(y,0.,1.))*(1.05-.35*y),b);al=max(al,b);
   float ph=smoothstep(.030+px,.0,abs(r-1.02));c+=vec3(1.,.86,.66)*ph*.75*(1.-b);put(c*al,al);}`,
};
const EXT = { earth: 1.6, giant: 2.4, ice: 1.1, eclipse: 2.6, star: 2.4, hole: 3.4 };
const PV = `attribute vec4 q;uniform float t,a,sc,at;varying vec4 col;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float k=q.x;vec3 c;float s=q.y;float al;
 if(k<.5){c=mix(vec3(1.,.80,.60),vec3(.70,.82,1.),q.z);al=.15+.75*q.w*q.w;s*=.8+.25*sin(t*.7+q.z*60.);}else if(k<1.5){float pass=smoothstep(.01,-.01,q.z-at);c=mix(vec3(.62,.72,.90),vec3(1.,.81,.60),pass);al=mix(.42,1.,pass);float w=fract(q.z*1.3-t*.05);al+=.5*exp(-w*w*160.);}else{c=vec3(.55,.68,.90);al=.17;}
 col=vec4(c,clamp(al,0.,1.)*a);gl_PointSize=max(s*sc/-v.z,1.2*step(.5,s)+.8);}`;
const PF = 'varying vec4 col;void main(){vec2 p=gl_PointCoord*2.-1.;float m=smoothstep(1.,.35,length(p));gl_FragColor=vec4(col.rgb*col.a*m,col.a*m);}';
const HV = 'uniform vec2 c,sz;varying vec2 p;void main(){p=position.xy;gl_Position=vec4(c+position.xy*sz,0.,1.);}';
const HF = 'varying vec2 p;uniform float a,t;void main(){float r=length(p);float w=fract(t*.45);float dot0=smoothstep(.17,.11,r);float ring=smoothstep(.05,.0,abs(r-.20-.75*w))*(1.-w)*(1.-w);float g=exp(-r*7.)*.6*smoothstep(1.,.6,r);vec3 c=vec3(1.,.90,.74)*(dot0+ring*.8)+vec3(1.,.70,.40)*g;float al=max(dot0,max(ring*.7,g*.4));gl_FragColor=vec4(c,al)*a;}';

const W = [['home', 'earth', 0.30], ['work', 'giant', 0.255], ['about', 'ice', 0.20], ['blog', 'eclipse', 0.25], ['interests', 'star', 0.32], ['contact', 'hole', 0.185]];
const WIDE = [[-2.62, -0.16, 0.45], [-1.56, 0.44, -0.35], [-0.50, -0.34, 0.35], [0.52, 0.40, -0.45], [1.58, -0.26, 0.10], [2.62, 0.30, -0.30]], TALL = [[-0.46, 2.36, 0.15], [0.42, 1.46, -0.2], [-0.50, 0.50, 0.25], [0.46, -0.42, -0.2], [-0.42, -1.40, 0.15], [0.36, -2.36, -0.1]];

export class StarMap {
  constructor(engine, tx, labels) {
    this.e = engine; this.labels = labels; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(36, 1, 0.05, 60); this.k = 0; this.a = 0; this.open = false; this.focus = 0; this.t = 0; this.time = u(0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.quad = g;
    const maps = { earth: tx.day, giant: tx.giant, ice: tx.ice };
    this.nodes = W.map(([page, kind, R], i) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: HEAD + KIND[kind], uniforms: { c: u(new THREE.Vector2()), sz: u(new THREE.Vector2()), ext: u(EXT[kind]), map: u(maps[kind] ?? null), ring: u(tx.ring), nz: u(tx.nz), px: u(0.02), a: u(0), t: this.time, near: u(0) }, ...OVER })); m.frustumCulled = false; this.scene.add(m); return { page, kind, R, m, p: V3(), i, hot: 0 }; });
    this.pm = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { t: this.time, a: u(0), sc: u(1), at: u(0) }, ...OVER }); this.here = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: HV, fragmentShader: HF, uniforms: { c: u(new THREE.Vector2()), sz: u(new THREE.Vector2()), a: u(0), t: this.time }, ...OVER })); this.here.frustumCulled = false; this.here.renderOrder = 50; this.scene.add(this.here);
  }
  build(tall) {
    this.tall = tall; const P = tall ? TALL : WIDE; this.nodes.forEach((n, i) => n.p.fromArray(P[i])); this.curve = new THREE.CatmullRomCurve3(P.map((p) => V3(...p)), false, 'centripetal');
    let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const pos = [], q = []; const add = (p, k, z, c, d) => { pos.push(p.x, p.y, p.z); q.push(k, z, c, d); };
    for (let i = 0; i < 520; i++) add(V3((rnd() - 0.5) * 15, (rnd() - 0.5) * 11, -0.6 - rnd() * 9), 0, 0.010 + 0.026 * rnd() ** 5, rnd(), rnd());
    for (let i = 0; i <= 150; i++) { const f = i / 150 * 5; if (this.nodes.some((n) => this.curve.getPoint(f / 5).distanceTo(n.p) < n.R * 1.16 + 0.03)) continue; add(this.curve.getPoint(f / 5), 1, 0.026, f, 0); }
    // a faint chart plane under the route gives the map its depth
    const c = tall ? V3(0, 0, -0.5) : V3(0, -0.15, -0.3); for (let r = 0.8; r < 4.8; r += 0.8) for (let i = 0; i < r * 62; i++) { const an = i / (r * 62) * 6.2832; add(tall ? V3(Math.cos(an) * r * 0.85, Math.sin(an) * r, -0.8).add(c) : V3(Math.cos(an) * r, -0.62 + Math.sin(an) * r * 0.10, Math.sin(an) * r * 0.7).add(c), 2, 0.012, 0, 0); }
    this.pts?.geometry.dispose(); if (this.pts) this.scene.remove(this.pts); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); this.pts = new THREE.Points(g, this.pm); this.pts.frustumCulled = false; this.pts.renderOrder = -5; this.scene.add(this.pts);
  }
  get live() { return this.open || this.a > 0.004; }
  // at: how far along the route the visitor is, 0 to 5
  update(dt, at, px, py) {
    const e = this.e, asp = e.w / e.h, tall = asp < 0.85; if (this.tall !== tall) this.build(tall); const mw = tall ? '' : `${Math.round(Math.min(190, e.w / 6.7))}px`; if (mw !== this.mw) { this.mw = mw; this.labels.forEach((el) => { el.style.width = mw; el.classList.toggle('thin', !tall && e.w < 760); }); } this.t += e.still ? 0 : dt; this.time.value = this.t;
    const v = this.open ? 1 / 1.5 : 1 / 0.9; this.k = clamp(this.k + (this.open ? dt : -dt) * v); if (e.still) this.k = this.open ? 1 : Math.max(0, this.k); this.a = e.still ? clamp(this.a + (this.open ? dt : -dt) * 4) : this.open ? smooth(0, 0.45, this.k) : smooth(0.05, 0.75, this.k);
    const z = e.still ? 1 : smoother(0, 1, this.k), c = this.cam, f = this.nodes[this.focus], tan = Math.tan(c.fov * Math.PI / 360), D = tall ? Math.max(3.12 / tan, 1.18 / (tan * asp)) : Math.max(3.62 / (tan * asp), 1.34 / tan);
    const sway = e.still ? 0 : 1, ox = (px * 0.28 + Math.sin(this.t * 0.17) * 0.10) * sway, oy = (-py * 0.18 + Math.sin(this.t * 0.13 + 1) * 0.06) * sway; c.aspect = asp; c.near = 0.02; c.position.set(lerp(f.p.x, ox * 1.6, z), lerp(f.p.y, oy * 1.6 + (tall ? 0 : 0.10), z), lerp(f.p.z + f.R * 4.2, D, z)); c.lookAt(lerp(f.p.x, 0, z), lerp(f.p.y, tall ? 0.02 : 0.02, z), lerp(f.p.z, 0, z)); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const q = V3(), sorted = [...this.nodes].sort((a, b) => a.p.z - b.p.z), s1 = e.h / 2 / tan;
    sorted.forEach((n, i) => { n.m.renderOrder = i; }); this.nodes.forEach((n) => {
      q.copy(n.p).applyMatrix4(c.matrixWorldInverse); const d = -q.z; n.hot += ((n.on ? 1 : 0) - n.hot) * (1 - Math.exp(-dt * 8)); const rp = d > 0.05 ? n.R * (1 + 0.10 * n.hot) * s1 / d : 0; q.copy(n.p).project(c); const U = n.m.material.uniforms; U.c.value.set(q.x, q.y); U.sz.value.set(rp * 2 / e.w, rp * 2 / e.h); U.px.value = 0.9 / Math.max(rp * Math.min(devicePixelRatio || 1, 2), 1); U.a.value = this.a * (this.open || n.i === this.focus ? 1 : smooth(0.4, 1, this.k)); n.m.visible = rp > 0.5;
      const x = (q.x * 0.5 + 0.5) * e.w, y = (0.5 - q.y * 0.5) * e.h, el = this.labels[n.i]; const la = smooth(0.72, 1, this.k) * (this.open ? 1 : 0); el.style.opacity = e.still ? this.a : la; const w = el.offsetWidth, h = el.offsetHeight; let lx = x - w / 2, ly = y - rp - 8;
      if (tall) { const right = n.p.x < 0; lx = right ? x - rp - 6 : x + rp + 6 - w; ly = y - h / 2; el.style.setProperty('--pad', `${rp * (n.kind === 'giant' ? 2.0 : n.kind === 'hole' ? 2.2 : 1) + rp + 18}px`); el.dataset.side = right ? 'r' : 'l'; } else { el.style.setProperty('--pad', `${rp * 2 + 22}px`); el.dataset.side = 'b'; }
      lx = clamp(lx, 6, Math.max(6, e.w - w - 6)); el.style.transform = `translate3d(${Math.round(lx)}px,${Math.round(ly)}px,0)`;
    });
    this.pm.uniforms.a.value = this.a; this.pm.uniforms.sc.value = s1 * Math.min(devicePixelRatio || 1, 2); this.pm.uniforms.at.value = at;
    this.curve.getPoint(clamp(at / 5), q); const near = this.nodes[Math.round(clamp(at, 0, 5))]; let hp = q.clone(); if (hp.distanceTo(near.p) < near.R * 1.2) { const up = this.curve.getTangent(clamp(at / 5)); const nn = V3(-up.y, up.x, 0).normalize(); if (nn.y < 0) nn.negate(); if (tall) nn.set(near.p.x < 0 ? -1 : 1, 0.25, 0).normalize(); hp = near.p.clone().addScaledVector(nn, near.R * (near.kind === 'hole' ? 2.1 : 1.35) + 0.04); } hp.project(c); const H = this.here.material.uniforms; H.c.value.set(hp.x, hp.y); H.sz.value.set(56 / e.w, 56 / e.h); H.a.value = this.a * smooth(0.6, 1, e.still ? 1 : this.k);
  }
  draw(r) { if (this.a < 0.004) return; const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(this.scene, this.cam); r.autoClear = ac; }
}
