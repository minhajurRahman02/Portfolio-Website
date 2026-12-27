// The great storm on the night side of the giant. Its cloud tops are painted into a small height
// map that keeps turning, and the planet reads that map as real relief, lit from inside by lightning.
import * as THREE from 'three';

const u = (value) => ({ value }), FULL = 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
export const REACH = 0.86, BOLTS = 5;

const MAP = `varying vec2 v;uniform sampler2D nz;uniform float time;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void main(){vec2 p=v*${REACH};float r=length(p);float lr=log(r+.035);float om=.030/(.05+r*r*1.3+r*.12);float H=0.,D=0.;
 // two copies of the weather wind up and fade into each other, so the storm can turn forever
 for(int i=0;i<2;i++){float ph=fract(time*.021+float(i)*.5),k=1.-abs(ph*2.-1.);float o=float(i)*.37;vec2 q=rot(p,om*(ph-.5)*9.+time*.030);
  vec2 s=rot(q,lr*1.55);vec3 a=textureLod(nz,s*.55+o,0.).rgb;vec2 w=(a.rg-.5);vec3 b=textureLod(nz,s*1.5+w*.26+o,0.).rgb;vec3 c=textureLod(nz,s*4.1+w*.5+(b.gb-.5)*.16+o,0.).rgb;vec3 e=textureLod(nz,q*10.5+(b.rg-.5)*.5+(c.rg-.5)*.2+o,1.).rgb;
  float an=atan(q.y,q.x);float arm=.5+.5*cos(an*2.+lr*5.2+w.x*3.4);
  float puff=1.-abs(c.r*2.-1.);float cell=1.-abs(e.g*2.-1.);
  float h=.20+.46*arm*smoothstep(.70,.16,r)*(.45+1.1*b.r)+(b.g-.5)*.66+(puff-.6)*.30+(cell-.6)*.10;
  H+=h*k;D+=(.5*c.b+.5*e.r)*k;}
 float eye=smoothstep(.020,.082,r);float wall=exp(-pow((r-.105)/.050,2.));H=H*(.30+.70*smoothstep(.05,.18,r))+wall*.42;H*=eye;H=mix(H,.30+(D-.5)*.35,smoothstep(.62,.86,r));
 gl_FragColor=vec4(1.-exp(-max(H,0.)*1.15),D,0.,1.);}`;

// added to the giant's own surface
export const STORM = `uniform sampler2D stm;uniform vec3 stC,stX,stY,stS;uniform vec4 bolt[${BOLTS}];uniform float stk;
float sh(vec2 p){return texture2D(stm,p*${(0.5 / REACH).toFixed(4)}+.5).r;}
vec3 storm(vec3 N,vec3 V,out float m){float z=dot(N,stC);m=0.;if(z<.6||stk<.002)return vec3(0.);vec2 p=vec2(dot(N,stX),dot(N,stY))/z;float r=length(p);m=smoothstep(.80,.50,r)*stk;if(m<.002)return vec3(0.);
 vec3 L=vec3(dot(V,stX),dot(V,stY),max(dot(V,N),.16));vec2 st=-L.xy/L.z*.105*m/float(SS);float lay=1.,h=sh(p),hp=h;
 for(int i=0;i<SS;i++){if(h>=lay)break;p+=st;lay-=1./float(SS);hp=h;h=sh(p);}
 {float a=h-lay,b=lay+1./float(SS)-hp;p-=st*clamp(a/max(a+b,1e-4),0.,1.);h=sh(p);}
 float e=.0062;float hx=sh(p+vec2(e,0.)),hy=sh(p+vec2(0.,e));vec3 n=normalize(vec3((h-hx)*.060/e,(h-hy)*.060/e,1.));float d=texture2D(stm,p*${(0.5 / REACH).toFixed(4)}+.5).g;
 float cav=smoothstep(.02,.62,h);vec3 alb=mix(vec3(.30,.33,.42),vec3(1.,.93,.86),smoothstep(.0,.85,h+(d-.5)*.35));
 // faint light from the rings and from the far edge of day, so the shape can be read between flashes
 vec3 c=alb*(vec3(.056,.068,.096)*(.22+.78*cav)*(.42+max(dot(n,normalize(vec3(-.35,.62,.55)))*.8+.2,0.)*1.05)+vec3(.085,.052,.032)*pow(max(dot(n,stS),0.),1.6)*cav);
 for(int i=0;i<${BOLTS};i++){vec4 b=bolt[i];if(b.w<.004||fl<.5)continue;vec3 q=vec3(b.xy-p,(b.z-h)*.105);float l2=dot(q.xy,q.xy);if(l2>.16)continue;float l1=sqrt(l2);
  float thin=exp(-max(h-b.z,0.)*3.4);                                            // tall cloud between the flash and the eye
  float in_=exp(-l1*15.)*1.5+exp(-l1*42.)*3.6;vec3 dir=vec3(b.xy-p,.030+(b.z-h)*.07);float g=max(dot(n,normalize(dir)),0.)*.0060/(l2+.0045);
  c+=alb*b.w*(vec3(.46,.56,1.)*in_*thin*(.55+.9*d)+vec3(.62,.72,1.)*g*2.1);
  if(l1<.085){float s=b.x*31.+b.y*17.;vec2 k=mat2(cos(s),sin(s),-sin(s),cos(s))*(p-b.xy);vec2 wv=texture2D(nz,k*1.9+s).rg-.5;vec2 w2=texture2D(nz,k*7.+s*.7).gb-.5;float y=k.y+wv.x*.085+w2.x*.016,y2=k.y-k.x*.75+wv.y*.075+w2.y*.018;float f=.00055/(abs(y)+.00055)+.6*step(0.,k.x)*.00045/(abs(y2)+.00045);c+=b.w*vec3(.80,.86,1.)*f*smoothstep(.085,.02,l1)*smoothstep(.95,.35,h)*4.2;}}
 return c;}
`;

export class Storm {
  constructor(sky, nz, phone, C, sun) {
    this.sky = sky; this.n = 0; this.every = phone ? 3 : 2; const s = phone ? 512 : 1024; this.rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.mat = new THREE.ShaderMaterial({ uniforms: { nz, time: u(0) }, vertexShader: FULL, fragmentShader: MAP, depthTest: false, depthWrite: false });
    const X = new THREE.Vector3(0, 1, 0).cross(C).normalize(), Y = C.clone().cross(X); this.un = { stm: u(this.rt.texture), stC: u(C), stX: u(X), stY: u(Y), stS: u(new THREE.Vector3(sun.dot(X), sun.dot(Y), 0.30).normalize()), bolt: u(Array.from({ length: BOLTS }, () => new THREE.Vector4())), stk: u(1) };
    this.b = Array.from({ length: BOLTS }, () => ({ t: 9, a: 0, T: 1 })); this.wait = 0.3; this.left = 0; this.i = 0; this.at = [0, 0];
  }
  strike(x, y, a) { const b = this.b[this.i], v = this.un.bolt.value[this.i]; this.i = (this.i + 1) % BOLTS; b.t = 0; b.a = a; b.T = 0.22 + 0.26 * Math.random(); b.w = Math.random() * 6; v.x = x; v.y = y; v.z = 0.10 + 0.35 * Math.random(); }
  // Flashes stay soft and few (never more than about two a second), and one often wakes its neighbour.
  update(dt, still, far = false) {
    if (still) { [[0.17, 0.10], [-0.24, 0.16], [0.05, -0.30]].forEach(([x, y], i) => this.un.bolt.value[i].set(x, y, 0.2, 0.5)); this.paint(); return; }
    this.mat.uniforms.time.value += dt; if ((this.wait -= dt) < 0) { const R = Math.random; if (this.left > 0) { this.left--; const [x, y] = this.at; this.at = [x + (R() - 0.5) * 0.22, y + (R() - 0.5) * 0.22]; } else { const a = R() * 6.283, r = 0.10 + 0.40 * R(); this.at = [Math.cos(a) * r, Math.sin(a) * r]; this.left = R() < 0.6 ? 1 + (R() * 2 | 0) : 0; } this.strike(...this.at, 0.55 + 0.65 * R()); this.wait = this.left ? 0.45 + 0.35 * R() : 0.6 + 1.1 * R(); }
    this.b.forEach((b, i) => { b.t += dt; const x = b.t; this.un.bolt.value[i].w = x > 2 ? 0 : b.a * Math.min(1, x / 0.045) * (Math.exp(-Math.max(0, x - 0.05) / b.T) * (0.86 + 0.14 * Math.cos(x * 38 + b.w)) + 0.12 * Math.exp(-x * 2)); });
    if (this.n++ % (far ? 10 : this.every) === 0) this.paint();
  }
  paint() { this.sky.lens(this.mat, this.rt); }
  dispose() { this.rt.dispose(); this.mat.dispose(); }
}
