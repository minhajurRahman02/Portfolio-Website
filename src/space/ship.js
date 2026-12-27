// The ring ship and the old probe. One surface shader with real cast shadows from the sun.
import * as THREE from 'three';
import { u, V3, OVER } from './bodies.js';

const VS = `attribute vec4 color;varying vec2 vUv;varying vec4 vC;varying vec3 vW,vN,oP,oN;void main(){vUv=uv;vC=color;oP=(modelMatrix*vec4(position,1.)).xyz;oP=position;oN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `varying vec2 vUv;varying vec4 vC;varying vec3 vW,vN,oP,oN;uniform sampler2D hull,shad;uniform mat4 shM;uniform vec3 sun,sunC,fillD,fillC,backD,backC;uniform float win,texS,shT;
float vis(vec3 p,vec3 n){vec4 q=shM*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;float o=0.;for(int i=0;i<9;i++){vec2 d=vec2(float(i%3)-1.,float(i/3)-1.);float z=texture2D(shad,s.xy+d*shT).r;o+=step(s.z-.0022,z);}return o/9.;}
float D(float a,float h){float x=h*h*(a*a-1.)+1.;return a*a/(3.1416*x*x);}
vec3 env(vec3 r,float g){vec3 c=vec3(.004,.005,.007);c+=fillC*smoothstep(-.25,.75,dot(r,fillD))*1.3+backC*smoothstep(-.1,.9,dot(r,backD))*1.3;return c;}
vec3 lit(vec3 L,vec3 C,vec3 N,vec3 V,vec3 a,vec3 F0,float rg,float metal){float nl=dot(N,L);if(nl<=0.)return vec3(0.);vec3 H=normalize(L+V);float nv=max(dot(N,V),.05),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float al=rg*rg;float k=(rg+1.)*(rg+1.)/8.;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);return C*nl*(a*(1.-metal)/1.25+F*D(al,nh)*G);}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<-.15)N=-N;vec3 alb=vC.rgb*vC.rgb;float g=vC.a,ao=vUv.x;
 vec3 w=pow(abs(oN),vec3(6.));w/=w.x+w.y+w.z;vec3 t=texture2D(hull,oP.yz*texS).rgb*w.x+texture2D(hull,oP.xz*texS).rgb*w.y+texture2D(hull,oP.xy*texS).rgb*w.z;
 if(vUv.y>.5){gl_FragColor=vec4(vec3(1.,.62,.30)*win,1.);return;}
 float metal=smoothstep(.43,.5,g);alb*=(.70+t.r*.60)*(1.-.55*t.g)*(.78+.44*t.b);float rg=clamp(mix(.62,.34,metal)+(t.b-.5)*.35+(t.r-.5)*.12,.2,.9);vec3 F0=mix(vec3(.04),alb*1.5,metal);
 float s=vis(vW+N*.0,N);vec3 c=lit(sun,sunC*s,N,V,alb,F0,rg,metal)*mix(1.,ao,.35);
 float a2=ao*ao;c+=(alb*(1.-metal*.7))*a2*(fillC*(dot(N,fillD)*.5+.5)*max(dot(N,fillD)*.6+.4,0.)+backC*max(dot(N,backD),0.)+vec3(.0025));
 vec3 F=F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-max(dot(N,V),0.),5.);c+=env(reflect(-V,N),rg)*F*a2;
 gl_FragColor=vec4(c,1.);}`;
const DEPTHF = 'void main(){gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.);}';

export class Ship {
  constructor(parts, hull, size, sm = 1024) {
    this.group = new THREE.Group(); this.span = size;
    this.shadow = new THREE.WebGLRenderTarget(sm, sm, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.un = { hull: u(hull), shad: u(this.shadow.texture), shM: u(new THREE.Matrix4()), sun: u(V3(1, 0, 0)), sunC: u(V3(5, 4.8, 4.4)), fillD: u(V3(0, -1, 0)), fillC: u(V3(0.05, 0.08, 0.14)), backD: u(V3(0, 0, 1)), backC: u(V3()), win: u(5), texS: u(1.6), shT: u(1 / sm) };
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.un, side: THREE.DoubleSide }); this.dep = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: DEPTHF, side: THREE.DoubleSide });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.parts = parts.map((m) => { const g = new THREE.Group(); m.material = this.mat; g.add(m); this.group.add(g); return g; });
  }
  shade(r) {
    const c = this.cam, s = this.span * this.group.scale.x, p = this.group.getWorldPosition(V3()); c.left = c.bottom = -s; c.right = c.top = s; c.near = 0; c.far = s * 4; c.position.copy(p).addScaledVector(this.un.sun.value, s * 2); c.up.set(0.2, 1, 0.1); c.lookAt(p); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.un.shM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const t = r.getRenderTarget(), set = (m) => this.group.traverse((o) => { if (o.isMesh && !o.userData.fx) o.material = m; }), fx = []; this.group.traverse((o) => { if (o.userData.fx && o.visible) { fx.push(o); o.visible = false; } });
    r.setClearColor(0xffffff, 1); set(this.dep); r.setRenderTarget(this.shadow); r.render(this.group, c); set(this.mat); fx.forEach((o) => { o.visible = true; }); r.setClearColor(0, 0); r.setRenderTarget(t);
  }
}
