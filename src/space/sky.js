// The sky behind everything, and the two objects that bend it: a black hole and a wormhole.
// Both are spherically symmetric, so each light path depends on one angle only. The paths are
// solved into small lookup tables, and the full size picture reads them. Stars stay sharp.
import * as THREE from 'three';

const u = (value) => ({ value }), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const FULL = 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}';

const SKY = `
#define PI 3.14159265
uniform sampler2D st;
// w: width of one screen pixel at this direction. Squeezed sky is averaged, stretched sky keeps fine points.
vec3 stars(vec3 d,float w,float k){vec3 a=abs(d);vec2 q;int f;if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;f=d.x>0.?1:2;}else if(a.y>a.z){q=d.xz/a.y;f=d.y>0.?3:4;}else{q=d.xy/a.z;f=d.z>0.?5:6;}
 vec3 o=vec3(0.);for(int i=0;i<3;i++){float n=i==0?20.:i==1?56.:138.;vec2 c=floor(q*n);ivec2 ic=ivec2(c)+f*ivec2(37,59)+1024;vec4 r=texelFetch(st,ivec2(ic.x&255,(ic.y&255)+i*256),0);vec2 e=q-(c+.2+.6*r.xy)/n;float l=dot(e,e);
  float m=r.z*r.z*2.6,s=min(w*(.72+.34*m),.2/n);s*=s;if(l<s*7.)o+=mix(vec3(1.,.72,.48),vec3(.66,.80,1.),r.w)*m*exp(-l/s);}
 return o*3.4*k;}
struct Side{mat3 m;vec3 sun;vec3 sunC;vec3 sunP;float cube;};
uniform sampler2D milky,nz;uniform samplerCube cubeA,cubeB;uniform Side A,B;uniform float px,boost;
vec3 deep(vec3 d,float w,Side S){vec3 e=S.m*d;vec2 q=vec2(atan(e.x,-e.z)/6.2831853+.5,asin(clamp(e.y,-1.,1.))/PI+.5);
 vec3 m=textureLod(milky,q,clamp(log2(w*611.),0.,7.)).rgb;m*=m;float lu=dot(m,vec3(.3,.6,.1));vec3 hii=vec3(0.);
 // The picture ends at a tenth of a degree. Below that, dust threads, folds and faint star fields are added where there is cloud.
 if(lu>.004&&w<.012){float lo=log2(max(w,1e-5)*1304.);float bd=smoothstep(.004,.06,lu);vec2 g=q*vec2(16.,8.);vec3 a=textureLod(nz,g,max(lo,0.)).rgb;vec3 b=textureLod(nz,g*3.+(a.rg-.5)*.42,max(lo+1.6,0.)).rgb;vec3 k=textureLod(nz,g*9.+(b.gb-.5)*.55+(a.gb-.5)*.6,max(lo+3.2,0.)).rgb;
  float th=1.-abs(b.r*2.-1.),t2=1.-abs(k.g*2.-1.);float du=smoothstep(.50,.98,th*.62+t2*.38+(a.b-.5)*.75);float dim=1.-du*.60*bd;m*=dim;m*=1.22+((b.g-.5)*.8+(k.r-.5)*.34)*bd;m*=mix(vec3(1.),vec3(1.12,.97,.80),du*bd);
  hii=vec3(1.,.17,.24)*smoothstep(.56,.80,a.r*.55+b.b*.45)*smoothstep(.42,.75,k.b)*lu*.55*bd+vec3(.22,.42,1.)*smoothstep(.58,.80,a.g*.6+b.g*.4)*lu*.22*bd;}
 m=mix(vec3(dot(m,vec3(.3,.6,.1))),m,.62);m*=.6+1.1*dot(m,vec3(.4));m/=1.+.55*dot(m,vec3(.33));m+=hii;
 float r=px/max(w,1e-6);vec3 c=m*vec3(.92,.97,1.06)*.22+stars(e,w,min(1.,r*r)*(.62+min(dot(m,vec3(1.1)),1.6)));
 float s=dot(d,S.sun);if(S.sunP.x>0.&&s>.25){float a=acos(min(s,1.));c+=S.sunC*S.sunP.x*(smoothstep(S.sunP.y*1.06,S.sunP.y*.94,a)*260.+exp(-a/.012)*2.2+exp(-a/.07)*.16+exp(-a/.30)*.018);}return c;}
vec3 look(vec3 d,float w,float side){
 if(side<.5){vec3 c=deep(d,w,A);if(A.cube>.5){vec4 k=textureLod(cubeA,d,clamp(log2(w*620.),0.,7.));c=c*(1.-k.a)+k.rgb;}return c;}
 vec3 c=deep(d,w,B);if(B.cube>.5){vec4 k=textureLod(cubeB,d,clamp(log2(w*620.),0.,7.));c=c*(1.-k.a)+k.rgb;}return c*boost;}
varying vec2 v;uniform mat4 ip,cw;
vec3 ray(){vec4 p=ip*vec4(v,1.,1.);return normalize(mat3(cw)*(p.xyz/p.w));}
`;

const PLAIN = `${SKY} void main(){vec3 d=ray();gl_FragColor=vec4(look(d,px,0.),skyA);}`.replace('varying vec2 v;', 'uniform float skyA;varying vec2 v;');

// ---------- black hole (Schwarzschild, horizon radius = 1) ----------
const ANG = `uniform float ac,rc;float al(float y){float x=y*2.-1.;return x<0.?ac*(1.+x*x*x):ac+(3.14159265-ac)*x*x*x;}
float yo(float a){float x=a<ac?-pow(max(1.-a/ac,0.),1./3.):pow(max((a-ac)/(3.14159265-ac),0.),1./3.);return x*.5+.5;}`;
const PATHS = `varying vec2 v;${ANG}
void main(){float ph=(v.x*.5+.5)*9.42477796,a=al(v.y*.5+.5);float u=1./rc,b=rc*sin(a)/sqrt(1.-1./rc);float w=sqrt(max(1./(b*b)-u*u*(1.-u),0.));if(a>1.5707963)w=-w;
 float h=ph/float(N);for(int i=0;i<N;i++){if(u>1.05||u<0.)break;
  float k1=w,l1=1.5*u*u-u;float u2=u+k1*h*.5,k2=w+l1*h*.5,l2=1.5*u2*u2-u2;float u3=u+k2*h*.5,k3=w+l2*h*.5,l3=1.5*u3*u3-u3;float u4=u+k3*h,k4=w+l3*h,l4=1.5*u4*u4-u4;
  u+=(k1+2.*(k2+k3)+k4)*h/6.;w+=(l1+2.*(l2+l3)+l4)*h/6.;}
 gl_FragColor=vec4(clamp(u,-.4,1.6),0.,0.,1.);}`;
const BENDH = `varying vec2 v;${ANG}
void main(){float a=al(v.x*.5+.5);float u=1./rc,b=rc*sin(a)/sqrt(1.-1./rc);float w=sqrt(max(1./(b*b)-u*u*(1.-u),0.));if(a>1.5707963)w=-w;float h=.035,ph=0.,alive=0.;
 for(int i=0;i<420;i++){float u0=u;float k1=w,l1=1.5*u*u-u;float u2=u+k1*h*.5,k2=w+l1*h*.5,l2=1.5*u2*u2-u2;float u3=u+k2*h*.5,k3=w+l2*h*.5,l3=1.5*u3*u3-u3;float u4=u+k3*h,k4=w+l3*h,l4=1.5*u4*u4-u4;
  u+=(k1+2.*(k2+k3)+k4)*h/6.;w+=(l1+2.*(l2+l3)+l4)*h/6.;if(u>1.)break;if(u<0.){ph+=h*u0/(u0-u);alive=1.;break;}ph+=h;}
 gl_FragColor=vec4(alive>.5?ph-(3.14159265-a):0.,alive,0.,1.);}`;
// gas on slow orbits: long fibres, denser towards the middle. Columns are angles, rows are distances.
const RINGM = `const float R0=2.55,R1=13.5;varying vec2 v;uniform sampler2D nz;uniform float time;
void main(){vec2 q=v*.5+.5;float a=q.x,r=mix(R0*.9,R1*1.1,q.y);float om=pow(r,-1.5)*.62;float s=0.,big=0.;
 for(int i=0;i<2;i++){float ph=fract(time*.011+float(i)*.5);float k=1.-abs(ph*2.-1.);float an=a-om*(ph-.5)*6.;
  float n0=texture2D(nz,vec2(an*1.+.13,r*.17)).r;float n1=texture2D(nz,vec2(an*1.+.31,r*.36+n0*.05)).g;float n2=texture2D(nz,vec2(an*2.+.4,r*.92+n0*.10)).b;float n3=texture2D(nz,vec2(an*4.+.7,r*2.5+n0*.2),.4).r;
  big+=k*n0;s+=k*(n1*.34+n2*.38+n3*.28);}
 gl_FragColor=vec4(s,big,0.,1.);}`;
const HOLE = `${SKY}${ANG}uniform sampler2D paths,bend;uniform vec3 cp,dn,dx;uniform float time,gain;
float U(float ph,float y){return texture2D(paths,vec2(ph/9.42477796,y)).r;}
const float R0=2.55,R1=13.5;
uniform sampler2D ringm;uniform float tick;
vec3 dz;
vec2 erf2(vec2 x){vec2 a=abs(x),q=1.+a*(.278393+a*(.230389+a*(.000972+a*.078108)));q*=q;return sign(x)*(1.-1./(q*q));}
void disk(inout vec4 acc,float y,float ph,vec3 e1,vec3 e2,vec3 d,float img,float jit){
 float u=U(ph,y);if(u<=.02||u>=.98||acc.a>.985)return;
 vec3 T=-sin(ph)*e1+cos(ph)*e2;float r=1./u;if(r>R1*1.15)return;float sl=abs(dot(T,dn));float H=.030*r+.02;float dp=min(H/max(sl*r,1e-3)*1.6,.42);
 float dist=sqrt(max(rc*rc+r*r-2.*rc*r*cos(ph),.1));float fp=px*dist/max(sl,.10)*(img<.5?1.:18.);
 float ua=max(U(ph-dp,y),.04),ub=max(U(ph+dp,y),.04);float run=abs(1./ua-1./ub)/float(STEPS);fp=max(fp,min(run,1.2)*.45);float lod=log2(max(fp*22.,1.));
 // colour and brightness change slowly, once per crossing is enough
 float rm=clamp(r,R0,R1);vec3 vel=normalize(cross(dn,cos(ph)*e1+sin(ph)*e2));float be=clamp(sqrt(.5/max(rm-1.,.5)),0.,.6);float dop=sqrt(1.-be*be)/(1.+be*dot(d,vel));dop=mix(1.,dop,.42)*sqrt(max(1.-1./rm,.05))*1.24;float ds=2.*dp/float(STEPS)*sqrt(1.+sl*sl);
 float pa=ph-dp,za=dot((cos(pa)*e1+sin(pa)*e2),dn)/clamp(U(pa,y),.045,1.);
 for(int k=0;k<STEPS;k++){float pb=pa+2.*dp/float(STEPS),zb=dot((cos(pb)*e1+sin(pb)*e2),dn)/clamp(U(pb,y),.045,1.);float z0=za,z1=zb,p2=mix(pa,pb,jit);pa=pb;za=zb;
  float uu=U(p2,y);if(uu<=.02||uu>=.98)continue;float rr=1./uu;if(rr<R0*.9||rr>R1*1.1)continue;
  vec3 P=(cos(p2)*e1+sin(p2)*e2)*rr;vec2 g=textureLod(ringm,vec2(atan(dot(P,dz),dot(P,dx))/6.2831853,(rr-R0*.9)/(R1*1.1-R0*.9)),lod).rg;
  float x=(rr-R0)/(R1-R0);float ed=smoothstep(-.012,.075,x)*pow(max(1.-x,0.),1.15);float hh=H*(.55+.9*g.y);vec2 zz=vec2(z0,z1)*1.14/hh,ze=erf2(zz);float lay=abs(zz.y-zz.x)>1e-3?.8862*(ze.y-ze.x)/(zz.y-zz.x):exp(-zz.x*zz.x);
  float f0=g.x*.78+g.y*.24;float q=smoothstep(.36,.70,f0);float den=lay*ed*(q*sqrt(q)*2.1+.035+.22*smoothstep(.22,.0,x));
  float T1=pow(R0/rr,.62)*dop;vec3 col=mix(vec3(.62,.20,.06),vec3(1.,.50,.22),smoothstep(.28,.55,T1));col=mix(col,vec3(1.,.74,.48),smoothstep(.46,.76,T1));col=mix(col,vec3(1.,.90,.78),smoothstep(.72,1.05,T1));
  float I=T1*T1*sqrt(T1)*3.3*(.55+.9*smoothstep(.40,.70,f0))+.10;float al=1.-exp(-den*ds*rr*5.);acc.rgb+=(1.-acc.a)*al*col*I;acc.a+=(1.-acc.a)*al*.96;}}
void main(){dz=cross(dn,dx);vec3 d=ray();vec3 e1=normalize(cp);float c=dot(d,e1);vec3 q=d-e1*c;float s=length(q);vec3 e2=q/max(s,1e-6);float a=atan(s,-c);float y=yo(a);
 vec2 b=texture2D(bend,vec2(y,.5)).rg;float f=3.14159265-a+b.x;vec3 o=cos(f)*e1+sin(f)*e2;float w=max(length(fwidth(o))*.75,px*.25);
  float p0=atan(-dot(e1,dn),dot(e2,dn));if(p0<0.)p0+=PI;float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+tick);
 vec4 acc=vec4(0.);if(a<atan(R1*1.35/max(rc-R1*1.35,.01))||rc<R1*1.5){float ring=clamp(.05/(rc*px),0.,1.);for(int j=0;j<3;j++){float ph=p0+float(j)*PI;if(ph>7.6)break;vec4 b4=acc;disk(acc,y,ph,e1,e2,d,smoothstep(3.3,4.1,ph),jit);acc=mix(b4,acc,mix(1.,ring,smoothstep(3.9,4.6,ph)));}}
 vec3 col=acc.a<.985&&b.y>.5?look(o,w,0.)*smoothstep(.5,1.,b.y):vec3(0.);
 col=col*(1.-acc.a)+acc.rgb*gain;gl_FragColor=vec4(col,1.);}`;

// ---------- wormhole: two skies joined by a throat of radius ro and half length ln ----------
const THROAT = `varying vec2 v;uniform float lc,ro,ln,ac;
float al(float y){float x=y*2.-1.;return x<0.?ac*(1.+x*x*x):ac+(3.14159265-ac)*x*x*x;}
void main(){float a=al(v.x*.5+.5);float l=lc;float e=max(abs(l)-ln,0.);float r=sqrt(ro*ro+e*e);float b=r*sin(a),p=-cos(a),ph=0.;float far=ln+ro*70.+abs(lc);vec4 S=vec4(.78,.26,-.26,-.78)*ln,P=vec4(-1.);
 for(int i=0;i<520;i++){e=max(abs(l)-ln,0.);r=sqrt(ro*ro+e*e);if(abs(l)>far&&l*p>0.)break;float h=.05*r;if(e<=0.)h=.05*ro;float rp=e/r*sign(l),l0=l,p0=ph;p+=h*b*b*rp/(r*r*r)*.5;l+=h*p;float e2=max(abs(l)-ln,0.);float r2=sqrt(ro*ro+e2*e2);ph+=h*b*.5*(1./(r*r)+1./(r2*r2));p+=h*b*b*(e2/r2*sign(l))/(r2*r2*r2)*.5;
  vec4 k=(S-l0)/(abs(l-l0)<1e-7?1e-7:l-l0);P=mix(P,p0+(ph-p0)*k,step(0.,k)*step(k,vec4(.99999))*step(P,vec4(-.5)));}
 float side=l<0.?1.:0.;ph+=asin(clamp(b/r,0.,1.));gl_FragColor=v.y>0.?P:vec4(side>.5?ph-a:ph-(3.14159265-a),side,ph,1.);}`;
// The passage is filled with thin gas on four shells. Each shell sits at its own depth, so the gas streams past in layers.
const PORTAL = `${SKY}uniform sampler2D thr;uniform vec3 axis;uniform mat3 toA,toB;uniform float ac,glow,time,rest,rush;
float yo(float a){float x=a<ac?-pow(max(1.-a/ac,0.),1./3.):pow(max((a-ac)/(3.14159265-ac),0.),1./3.);return x*.5+.5;}
vec4 gas(vec2 e,float ph,float i){if(ph<.10||ph>9.)return vec4(0.);float o=i*.37+.11,tw=time*.013*(i-1.4)+i*1.9+ph*.22;vec2 p=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*e*ph;
 vec3 a=texture2D(nz,p*.17+o).rgb;vec2 w=a.rg-.5;vec3 b=texture2D(nz,p*.43+w*.34+o-time*.004).rgb;vec3 c=texture2D(nz,p*1.25+w*.5+(b.gb-.5)*.28+o).rgb;
 float th=1.-abs(b.r*2.-1.),t2=1.-abs(c.g*2.-1.);float body=smoothstep(.40,.78,a.b*.55+b.g*.45);float d=body*(.20+.8*pow(th,3.))*(.35+.95*pow(t2,2.))+.55*pow(th,14.)*pow(t2,2.)*smoothstep(.35,.6,a.r);
 d*=smoothstep(.12,.95,ph)*(1.-smoothstep(4.2,8.,ph));vec3 k=mix(vec3(.30,.46,.95),vec3(1.,.58,.28),smoothstep(.36,.66,a.g+(i-1.5)*.10));k=mix(k,vec3(1.,.95,.90),smoothstep(.45,1.1,d));return vec4(k*d*(1.+2.2*d),d);}
void main(){vec3 d=ray();float c=dot(d,axis);vec3 q=d-axis*c;float s=length(q);vec3 e2=q/max(s,1e-6);float a=atan(s,c);vec3 t=texture2D(thr,vec2(yo(a),.25)).rgb;float sd=step(.5,t.g);
 float f=sd>.5?t.r+a:t.r+3.14159265-a;vec3 o=(sd>.5?cos(f):-cos(f))*axis+sin(f)*e2;float w=mix(clamp(length(fwidth(o))*.85,px*.25,.6),px,rest);
 vec3 r=sd>.5?toB*o:toA*o;vec3 col=look(r,w,sd);float wd=t.b/3.14159265;
 // light that has gone round more than once is squeezed into lines too thin to draw: let it become a soft glow
 float far=smoothstep(1.35,2.5,wd);{vec2 eg=e2.xy*1.1+vec2(wd*.10,time*.003);float n=textureLod(nz,eg,2.).r*.6+textureLod(nz,eg*2.7+.3,2.).g*.4;col=mix(col,mix(vec3(.030,.044,.085),vec3(.085,.050,.026),smoothstep(.4,.62,textureLod(nz,eg*.6+.5,2.).b))*n*n*(.25+1.3*glow),far*.95);}
 if(glow>.003){vec4 P=texture2D(thr,vec2(yo(a),.75));vec3 ax=normalize(cross(axis,vec3(.3,.9,.2))),ay=cross(axis,ax);vec2 e=vec2(dot(e2,ax),dot(e2,ay));vec4 g=gas(e,P.x,0.)+gas(e,P.y,1.)+gas(e,P.z,2.)+gas(e,P.w,3.);col=col*exp(-g.a*1.5*glow)+g.rgb*glow*(.20+.14*rush)*(1.-.70*far);
  col+=vec3(.75,.84,1.)*glow*.007*exp(-a*a*14.)*(1.+2.*rush);}
 col+=vec3(.55,.70,1.)*(.012+glow*.05)*exp(-abs(a-ac)/max(.030*ac,.002));
 gl_FragColor=vec4(col,1.);}`;

const rot = (e) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...e)));
const side = (m) => ({ m, sun: V3(0, 1, 0), sunC: V3(1, 0.94, 0.86), sunP: V3(0, 0.005, 0), cube: 0 });

export class Sky {
  constructor(r, scene, camera, phone) {
    this.r = r; this.every = phone ? 2 : 1; this.n = 0; this.camera = camera;
    const ext = r.getContext(); this.float = ext.getExtension('EXT_color_buffer_float') && ext.getExtension('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType;
    const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: this.float, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.paths = phone ? rt(224, 288) : rt(320, 400); this.bend = rt(1024, 1); this.thr = rt(1024, 2);
    this.ringm = new THREE.WebGLRenderTarget(phone ? 512 : 1024, 256, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }); this.st = this.table();
    // two different orientations of the galaxy: one on each side of the wormhole
    this.home = side(rot([0.62, 0.5, 0.35])); this.away = side(rot([1.25, -1.9, 0.55]));
    this.noCube = new THREE.WebGLCubeRenderTarget(1);
    this.nz = u(null); const base = { milky: u(null), nz: this.nz, st: u(this.st), cubeA: u(this.noCube.texture), cubeB: u(this.noCube.texture), A: u(this.home), B: u(this.away), px: u(0.001), boost: u(1), ip: u(camera.projectionMatrixInverse), cw: u(camera.matrixWorld), skyA: u(1) }; this.base = base;
    const m = (fs, un = {}, def = {}) => new THREE.ShaderMaterial({ uniforms: { ...base, ...un }, vertexShader: FULL, fragmentShader: fs, defines: def, depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    const lut = (fs, un) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: FULL, fragmentShader: fs, depthTest: false, depthWrite: false });
    const hu = { ac: u(0.1), rc: u(27) }; this.time = u(0);
    this.plain = m(PLAIN); this.hole = m(HOLE, { ...hu, paths: u(this.paths.texture), bend: u(this.bend.texture), ringm: u(this.ringm.texture), cp: u(V3()), dn: u(V3(0, 1, 0)), dx: u(V3(1, 0, 0)), time: this.time, gain: u(1), tick: u(0) }, { STEPS: 4 });
    this.mRing = lut(RINGM, { nz: this.nz, time: this.time }); this.mPaths = lut(`#define N ${phone ? 48 : 72}\n${PATHS}`, hu); this.mBend = lut(BENDH, hu);
    const pu = { ac: u(0.1) }; this.mThr = lut(THROAT, { ...pu, lc: u(1), ro: u(1), ln: u(1) });
    this.portal = m(PORTAL, { ...pu, thr: u(this.thr.texture), axis: u(V3(0, 0, -1)), toA: u(new THREE.Matrix3()), toB: u(new THREE.Matrix3()), glow: u(1), rest: u(0), rush: u(0), time: this.time, nz: this.nz });
    this.mesh = new THREE.Mesh(TRI, this.plain); this.mesh.frustumCulled = false; this.mesh.renderOrder = 100; scene.add(this.mesh);
    this.qs = new THREE.Scene(); this.q = new THREE.Mesh(TRI, this.mPaths); this.q.frustumCulled = false; this.qs.add(this.q); this.qc = new THREE.Camera(); this.lastRc = 0;
  }
  // one star per cell: place, brightness and colour, for three sizes of cell
  table() { let q = 77; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, d = new Uint8Array(256 * 768 * 4), L = [[2.6, 46], [0.60, 30], [0.13, 13]]; for (let l = 0; l < 3; l++) for (let i = 0; i < 65536; i++) { const o = (l * 65536 + i) * 4, m = L[l][0] * rnd() ** L[l][1], c = Math.min(1, Math.max(0, (rnd() - 0.12) / 0.76)); d[o] = rnd() * 255; d[o + 1] = rnd() * 255; d[o + 2] = Math.min(255, Math.sqrt(m / 2.6) * 255 + 0.5); d[o + 3] = c * c * (3 - 2 * c) * 255; } const t = new THREE.DataTexture(d, 256, 768); t.needsUpdate = true; return t; }
  lens(mat, target) { const t = this.r.getRenderTarget(); this.q.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); this.r.setRenderTarget(t); }
  // rel: camera position relative to the hole
  setHole(rel) {
    const rc = rel.length(), h = this.hole.uniforms; h.cp.value.copy(rel);
    if (Math.abs(rc - this.lastRc) > rc * 4e-4) { this.lastRc = rc; h.rc.value = rc; h.ac.value = Math.asin(Math.min(1, 2.598076 * Math.sqrt(1 - 1 / rc) / rc)); this.lens(this.mPaths, this.paths); this.lens(this.mBend, this.bend); }
    if (this.ringT !== this.time.value && (this.n++ % this.every === 0 || Math.abs(this.ringT - this.time.value) > 0.1)) { this.ringT = this.time.value; this.lens(this.mRing, this.ringm); }
    h.tick.value = (h.tick.value + 0.618034) % 1;   // the fine noise that hides the steps changes every frame, so the eye averages it away
    this.mesh.material = this.hole;
  }
  // l: signed distance to the middle of the throat, positive on side A
  setPortal(l, ro, ln, axis) {
    const e = Math.max(Math.abs(l) - ln, 0), s = Math.asin(Math.min(1, ro / Math.hypot(ro, e))), t = this.mThr.uniforms;
    t.ac.value = l > 0 ? Math.max(s, 1e-4) : Math.PI - Math.max(s, 1e-4); t.lc.value = l; t.ro.value = ro; t.ln.value = ln; this.portal.uniforms.axis.value.copy(axis).normalize(); this.lens(this.mThr, this.thr); this.mesh.material = this.portal;
  }
  setPlain() { this.mesh.material = this.plain; }
  dispose() { for (const x of [this.paths, this.bend, this.thr, this.ringm, this.st, this.mRing, this.noCube, this.plain, this.hole, this.portal, this.mPaths, this.mBend, this.mThr]) x.dispose(); }
}
