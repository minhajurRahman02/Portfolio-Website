// Planets, moons, rings, rocks, comets, star, plumes, meteors and dust.
import { STORM } from './storm.js';
import * as THREE from 'three';

export const u = (value) => ({ value }), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const mat = (v, f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: un, ...o });

const VERT = `varying vec2 vUv;varying vec3 vN,vW,oP;
#ifdef DISP
uniform sampler2D map;uniform float disp;
#endif
void main(){vUv=uv;vec3 p=position;oP=normalize(position);
#ifdef DISP
 p*=1.+(DISP(textureLod(map,uv,1.))-.5)*disp;
#endif
 vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const GROUND = `uniform sampler2D ground;
// cratered ground at two sizes, read along three axes of the body so there is no seam at the poles
// An axis that adds less than 3% is skipped, so most pixels read one or two pictures instead of three.
vec4 ply(vec3 p,vec3 w,vec3 o){vec4 r=vec4(0.);
 if(w.x>.03){vec3 a=texture2D(ground,p.yz+o.x).rgb*2.-1.;r+=w.x*vec4(0.,a);}
 if(w.y>.03){vec3 a=texture2D(ground,p.xz+o.y).rgb*2.-1.;r+=w.y*vec4(a.x,0.,a.yz);}
 if(w.z>.03){vec3 a=texture2D(ground,p.xy+o.z).rgb*2.-1.;r+=w.z*vec4(a.xy,0.,a.z);}return r;}
vec3 relief(vec3 p,vec3 n,float s,float k1,float k2,out float h){vec3 w=n*n;w*=w*abs(n);w/=w.x+w.y+w.z;
 vec4 a=ply(p*s,w,vec3(0.,.61,.13)),b=ply(p*s*5.3,w,vec3(.37,.81,.13));h=a.w*.62+b.w*.38;return a.xyz*k1+b.xyz*k2;}
vec3 lin(vec3 c){return c*c*(.8+.2*c);}`;

const ROCKY = `uniform mat4 modelMatrix;varying vec2 vUv;varying vec3 vN,vW,oP;uniform sampler2D map,nz;uniform vec3 sun,sunC,fillD,fillC,tint,air;uniform float bump,ds,d1,d2,sat,lift,time,lava;${GROUND}
#ifndef HGT
#define HGT(t) dot(t.rgb,vec3(.333))
#endif
void main(){vec3 n=normalize(oP),E=normalize(vec3(n.z,0.,-n.x)),No=cross(n,E);
 vec4 t=texture2D(map,vUv);vec2 e=vec2(1.5/2048.,1.5/1024.);float t0=HGT(t),gx=(HGT(texture2D(map,vUv+vec2(e.x,0.)))-t0)*2.,gy=(HGT(texture2D(map,vUv+vec2(0.,e.y)))-t0)*2.;
 float h;vec3 rl=relief(oP,n,ds,d1,d2,h);vec3 nb=n-(E*gx/max(sqrt(1.-min(n.y*n.y,1.)),.2)+No*gy)*bump+rl;
 vec3 N=normalize(vN),B=normalize(mat3(modelMatrix)*nb),V=normalize(cameraPosition-vW);
 #ifdef GREY
 vec3 a=vec3(1.,.965,.92)*lin(t.rrr);
 #else
 vec3 a=lin(t.rgb);a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,sat);
 #endif
 a=a*tint*(1.+h*.35)+lift;float mu=dot(N,sun),mb=max(dot(B,sun),0.),mv=max(dot(B,V),.0);
 float l=mb/(mb+mv+.05)*1.9*smoothstep(-.035,.09,mu+(mb-max(mu,0.))*.18);
 vec3 c=a*sunC*l+a*fillC*max(dot(B,fillD)*.5+.5,0.)*max(dot(B,fillD)*.8+.2,0.);
 float f=1.-max(dot(N,V),0.);c+=air*f*f*f*(smoothstep(-.2,.35,mu)*1.4+.02);
 #ifdef LAVA
 {float lum=dot(t.rgb,vec3(.333));vec3 w=texture2D(nz,vUv*vec2(24.,12.)).rgb;float hot=smoothstep(.30,.12,lum+(w.r-.5)*.16);float veins=smoothstep(.055,.0,abs(texture2D(nz,vUv*vec2(9.,4.5)+(w.rg-.5)*.05).g-.52))*smoothstep(.52,.72,texture2D(nz,vUv*vec2(5.,2.5)+.3).b);
  float p=.75+.25*sin(time*.6+w.b*20.);float g=(hot*1.6+veins*.55*smoothstep(.36,.62,w.g))*p*lava;c+=mix(vec3(1.,.13,.015),vec3(1.,.62,.22),clamp(g*.75,0.,1.))*g*g*2.2*(1.-.6*smoothstep(0.,.4,mu));}
 #endif
 gl_FragColor=vec4(c,1.);}`;

const ATM = `uniform vec3 aDay,aDusk;vec3 atm(float mu){vec3 c=mix(vec3(.010,.022,.062),aDusk*.62,smoothstep(-.15,-.03,mu));c=mix(c,aDay*1.15,smoothstep(-.045,.09,mu));return c*smoothstep(-.24,.08,mu);}`;
const EARTH = `uniform mat4 modelMatrix;varying vec2 vUv;varying vec3 vN,vW,oP;uniform sampler2D day,mask,topo,nz;uniform vec3 sun,sunC;uniform float time;${ATM}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),E=normalize(cross(modelMatrix[1].xyz,N)),No=cross(N,E);float mu=dot(N,sun);
 #ifdef OCEAN
 float water=1.,mb=mu;vec3 alb=vec3(.0086,.0293,.0465);
 #else
 vec3 alb=texture2D(day,vUv).rgb;alb*=alb*(.8+.2*alb);vec3 mk=texture2D(mask,vUv).rgb;float water=smoothstep(.4,.7,mk.b);alb=mix(vec3(dot(alb,vec3(.3,.6,.1))),alb,.86);
 vec2 e=vec2(1./2048.,1./1024.);float h=texture2D(topo,vUv).r;vec2 g=vec2(texture2D(topo,vUv+vec2(e.x,0.)).r-h,texture2D(topo,vUv+vec2(0.,e.y)).r-h);float mb=dot(normalize(N-(E*g.x+No*g.y)*2.2*(1.-water)),sun);
 #endif

 vec2 cu=vUv+vec2(time*.00006,0.);vec3 n1=texture2D(nz,vUv*vec2(26.,13.)+time*.0004).rgb,n2=texture2D(nz,vUv*vec2(110.,55.)).rgb;
 float cl0=texture2D(mask,cu+(n1.rg-.5)*.0022).g;float cloud=clamp(cl0*(1.+(n1.b-.5)*1.5)+(n2.g-.5)*.55*smoothstep(.05,.5,cl0)*(1.-cl0*.5),0.,1.);
 vec2 so=vec2(dot(sun,E),dot(sun,No))*.0016/max(mu,.18);float shd=texture2D(mask,cu+so*vec2(.5,1.)).g;
 vec3 sunc=mix(vec3(1.,.46,.22),vec3(1.,.96,.90),smoothstep(-.03,.15,mu))*sunC;float dl=smoothstep(-.06,.05,mu)*max(mb*.94+.06,0.);
 vec3 c=alb*1.25*sunc*dl*3.*(1.-.62*shd*(1.-cloud));
 float nh=max(dot(N,normalize(sun+V)),0.),sp=exp2((nh-1.)*346.)*2.4+exp2((nh-1.)*52.)*.18;c+=water*sunc*sp*smoothstep(-.02,.12,mu)*(1.-cloud)*3.;
 vec3 cc=vec3(.92)*sunc*(smoothstep(-.10,.16,mu)*(.22+max(mu,0.)))*2.7*(.72+.5*n1.b);c=mix(c,cc,cloud*.94);
 float nt=smoothstep(.04,-.12,mu);
 #ifndef OCEAN
 if(nt>0.){float li=mk.r;vec3 lamp=mix(vec3(1.,.46,.15),vec3(1.,.78,.50),smoothstep(.2,.8,li));
 c+=nt*lamp*(pow(li,1.25)*(.55+1.35*smoothstep(.40,.66,n2.r))*8.)*smoothstep(.02,.10,li)*(1.-cloud*.8);}
 #endif
 // storms far away, deep in the night side
 if(nt>0.){vec2 sc=floor(vUv*vec2(90.,45.));float fl=fract(sin(dot(sc,vec2(12.99,78.23)))*43758.5);float tt=time*.33+fl*40.;float on=step(.955,fract(sin(floor(tt)*91.7+fl*431.)*4375.5));float fk=on*exp(-fract(tt)*9.)*(.6+.4*sin(fract(tt)*90.));vec2 q=fract(vUv*vec2(90.,45.))-.5;c+=nt*cloud*fk*exp(-dot(q,q)*16.)*vec3(.62,.72,1.)*2.4*step(.35,cl0);}
 c+=nt*(alb*vec3(.35,.5,.9)*.06+cloud*vec3(.5,.62,1.)*.022+vec3(.0006,.0011,.0024));
 float f=1.-max(dot(N,V),0.);float f3=f*f*f,air=.05+.85*f3*(.8+.2*f);c=c*(1.-.5*f3)+atm(mu+.03)*sunC*air*1.45;
 gl_FragColor=vec4(c,1.);}`;
const AIR = `varying vec3 vN,vW;uniform vec3 sun,sunC,ctr;uniform float R,thick,glow,rim;${ATM}
void main(){vec3 d=normalize(vW-cameraPosition),o=cameraPosition-ctr;float b=-dot(o,d);vec3 p=o+d*b;float h=length(p)/R-1.;if(b<0.||h<-.004)discard;vec3 n=normalize(p);float mu=dot(n,sun);float hh=max(h,0.)/thick;
 float a=exp(-hh/.0085)*1.5+exp(-hh/.018)*.20;vec3 c=atm(mu+.05)*sunC*a*1.9;float fw=max(dot(d,sun),0.);c*=1.+3.*pow(fw,24.);c+=aDusk*sunC*rim*exp(-hh/.0075)*(pow(fw,60.)*3.+pow(fw,8.)*.35);
 float gl=exp(-pow((h/thick-.017)/.0028,2.));c+=vec3(.10,.30,.12)*gl*glow*smoothstep(.1,-.2,mu);
 gl_FragColor=vec4(c,0.);}`;

const GIANT = `varying vec2 vUv;varying vec3 vN,vW;uniform sampler2D map,ring,nz;uniform vec3 sun,sunC,ctr,up;uniform float time,R,fl;
#ifdef SS
${STORM}
#endif
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);vec3 w=texture2D(nz,vUv*vec2(30.,15.)+time*.0006).rgb;vec2 q=vUv+vec2(time*.0009,0.)+(w.rg-.5)*.0009;vec3 c=texture2D(map,q).rgb;c*=c*(.8+.2*c);vec3 c0=c;c*=1.+(texture2D(nz,q*vec2(60.,46.)).g-.5)*.18;
 // cloud bands stand higher where they are pale: light them as relief
 vec3 E=cross(up,N);float el=length(E);vec3 Ns=N;if(el>.12&&dot(N,sun)>-.45){E/=el;vec3 S=cross(N,E);const vec3 Y3=vec3(.35,.5,.15);const vec2 e=vec2(.0011,.0022);float h0=dot(c0,Y3)+(w.b-.5)*.10;
#ifdef LITE
 vec3 w1=w,w2=w;
#else
 vec3 w1=texture2D(nz,(vUv+vec2(e.x,0.))*vec2(30.,15.)+time*.0006).rgb,w2=texture2D(nz,(vUv+vec2(0.,e.y))*vec2(30.,15.)+time*.0006).rgb;
#endif
vec3 c1=texture2D(map,q+vec2(e.x,0.)).rgb,c2=texture2D(map,q+vec2(0.,e.y)).rgb;c1*=c1*(.8+.2*c1);c2*=c2*(.8+.2*c2);float hx=dot(c1,Y3)+(w1.b-.5)*.10-h0,hy=dot(c2,Y3)+(w2.b-.5)*.10-h0;Ns=normalize(N-(E*hx+S*hy)*.34*smoothstep(.12,.4,el));}
 float mu=dot(Ns,sun);float m0=dot(N,sun);mu=mix(mu,m0,smoothstep(.0,-.25,m0));
 vec3 r=vW-ctr;float k=-dot(r,up)/dot(sun,up);float sh=1.;if(k>0.){float x=(length(r+sun*k)/R-1.11)/1.22;if(x>0.&&x<1.)sh=1.-texture2D(ring,vec2(x,.5)).a*.88;}
 float l=smoothstep(-.03,.18,mu)*pow(max(mu,0.),.85);vec3 warm=mix(vec3(1.,.50,.24),vec3(1.),smoothstep(0.,.38,mu));float f=1.-max(dot(N,V),0.);
 vec3 o=pow(c,vec3(1.22))*sunC*warm*l*sh*1.55;o*=1.-.45*f*f*f;o+=vec3(.9,.68,.45)*sunC*(.10*pow(f,4.)*smoothstep(-.12,.3,mu)+.55*pow(f,7.)*smoothstep(-.35,.1,mu)*max(dot(-V,sun),0.));
 float nt=smoothstep(.02,-.14,m0);
 float sm=0.;
 #ifdef SS
 vec3 sc=vec3(0.);if(m0<.12)sc=storm(N,V,sm);sm*=smoothstep(.10,-.10,m0);
 #endif
 // lightning under the clouds of the night side
 if(nt>0.&&sm<.98&&fl>.5)for(int i=0;i<2;i++){vec2 g=i==0?vec2(34.,17.):vec2(58.,29.);vec2 ce=floor(vUv*g);float id=fract(sin(dot(ce,vec2(127.1,311.7))+float(i)*7.)*43758.5);float t=time*(.21+.12*id)+id*50.;float on=step(.93,fract(sin(floor(t)*78.2+id*917.)*4375.5));float ft=fract(t);float fk=on*(exp(-ft*16.)+.8*exp(-abs(ft-.16)*40.)+.5*exp(-abs(ft-.24)*60.));
  if(fk>.002){vec2 pc=fract(vUv*g)-.5-(vec2(id,fract(id*17.))-.5)*.35;pc.x*=1.;float dd=length(pc+(w.rg-.5)*.32);float cl=.35+1.3*smoothstep(.3,.8,texture2D(nz,vUv*vec2(70.,40.)).r);o+=(1.-sm)*nt*fk*vec3(.58,.68,1.)*(exp(-dd*dd*40.)*3.8+exp(-dd*dd*220.)*9.)*cl*smoothstep(.5,.3,max(abs(pc.x),abs(pc.y)));}}
 o+=c*vec3(.60,.66,.85)*.060*nt*(.35+.6*w.g+1.1*max(dot(Ns-N,normalize(up+V*.4))*2.2,0.));
 #ifdef SS
 o=mix(o,sc,sm);
 #endif
gl_FragColor=vec4(o,1.);}`;
const RING = `varying vec2 vUv;varying vec3 vN,vW;uniform sampler2D ring,nz;uniform vec3 sun,sunC,ctr,up;uniform float R,time;
void main(){vec3 r=vW-ctr;float q=length(r)/R;float x=(q-1.11)/1.22;if(x<0.||x>1.)discard;vec4 t=texture2D(ring,vec2(x,.5));t.rgb*=t.rgb*(.8+.2*t.rgb)*vec3(.92,.90,.90);vec3 E=cameraPosition-vW;float dc=length(E);vec3 V=E/dc;
 float near=smoothstep(10.,1.5,dc);float gr=0.;if(near>0.)gr=(texture2D(nz,r.xz*.67).r+texture2D(nz,r.xz*2.9).g+texture2D(nz,vec2(q*31.,.3)).b*1.3-1.65)*near;
 t.a=clamp(t.a*(1.+gr*.7),0.,1.);t.rgb*=1.+gr*.6;t.a*=mix(1.,smoothstep(.15,1.6,dc),step(dc,2.));
 float b=dot(r,sun);float d=length(r-sun*b);float sh=b<0.?smoothstep(R*.977,R*1.01,d):1.;float sd=dot(V,up)*dot(sun,up)>0.?1.:0.;
 float ph=max(dot(-V,sun),0.);float lit=mix(.30*(1.-t.a)*2.2,1.,sd)*(1.+2.6*pow(ph,7.)*(1.-sd*.4));
 vec3 c=t.rgb*sunC*lit*sh*.95+t.rgb*.0015;gl_FragColor=vec4(c,t.a*mix(.92,1.,t.a));}`;

const STAR = `varying vec3 vN,vW,oP;uniform sampler2D nz;uniform float time,power;
vec3 tri(vec3 p){vec3 w=p*p;w*=w;w/=w.x+w.y+w.z;vec3 o=vec3(0.);float k=0.;if(w.x>.05){o+=texture2D(nz,p.yz).rgb*w.x;k+=w.x;}if(w.y>.05){o+=texture2D(nz,p.xz).rgb*w.y;k+=w.y;}if(w.z>.05){o+=texture2D(nz,p.xy).rgb*w.z;k+=w.z;}return o/k;}
const mat3 R1=mat3(.36,.48,-.8,-.8,.60,0.,.48,.64,.60);
void main(){vec3 n=normalize(oP);vec3 w0=tri(n*.63+3.1)-.5;vec3 a=tri(R1*n*1.37+w0*.35+time*.0010);vec3 q=n+(a-.5)*.05;vec3 b=tri(R1*q*3.7-time*.0024)-.5;q+=b*.014;vec3 c=tri(R1*(R1*q)*8.9+time*.0042)-.5;q+=c*.006;vec3 d=tri(R1*q*21.7-time*.006)-.5;vec3 e=tri(q*47.3+time*.008)-.5;
 float big=smoothstep(.28,.72,a.r*.6+(b.g+.5)*.4);float g=.5+b.r*.26+c.g*.40+d.b*.80+e.r*.80;float cell=smoothstep(.22,.80,g);float spot=smoothstep(.70,.80,a.b+b.b*.30+d.r*.06)*.85;float fil=pow(max(1.-abs(c.b+b.r*.5)*7.,0.),2.)*smoothstep(.45,.62,a.g);
 float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);float ld=.26+.74*pow(mu,.62);float T=(.30+.52*cell+.26*big)*(1.-spot*.82)*ld+fil*.16;
 vec3 col=mix(vec3(.55,.045,.004),vec3(1.,.24,.03),smoothstep(.12,.48,T));col=mix(col,vec3(1.,.60,.20),smoothstep(.45,.85,T));col=mix(col,vec3(1.,.86,.58),smoothstep(.82,1.18,T));
 gl_FragColor=vec4(col*(T*T*1.7+.03)*power,1.);}`;
const CORONA = `varying vec2 vUv;uniform sampler2D nz;uniform float time,power,k;
void main(){vec2 p=(vUv-.5)*2.*k;float r=length(p);if(r<.96||r>k)discard;float h=max(r-1.,0.);float a=atan(p.y,p.x)/6.2831853;
 float n=texture2D(nz,vec2(a*2.,h*.20-time*.0020)).r*.5+texture2D(nz,vec2(a*7.,h*.35-time*.0045)).g*.3+texture2D(nz,vec2(a*19.,h*.9-time*.009)).b*.2;
 float st=pow(smoothstep(.22,.78,n),1.5);float cor=(exp(-h*6.5)*.55+exp(-h*2.0)*.10*(.4+1.4*st))*smoothstep(k,k*.45,r);
 // arches and flames standing on the edge
 vec3 fl=vec3(0.);if(h<.46){vec2 q=vec2(a*13.,h*2.6);vec2 wv=vec2(texture2D(nz,q*.31+vec2(0.,-time*.004)).r,texture2D(nz,q*.31+.5+time*.002).g)-.5;float m=smoothstep(.56,.80,texture2D(nz,vec2(a*3.,.17+time*.0006)).r+.10*texture2D(nz,vec2(a*11.,.6)).g);
 float loop=smoothstep(.075,.0,abs(texture2D(nz,q*.42+wv*.9).b-.50-h*.35));float top=.035+.42*m;float pr=(loop*1.7+.22)*smoothstep(top,top*.15,h)*(.10+1.5*m)*smoothstep(-.02,.012,r-1.);
 fl=mix(vec3(1.,.16,.02),vec3(1.,.55,.2),loop*exp(-h*7.))*pr*1.25;}
 vec3 c=vec3(1.,.42,.14)*cor+fl;gl_FragColor=vec4(c*power,0.);}`;

// ---------- rocks ----------
export function rock(detail, seed, craters = 14, rough = 1) {
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 9; i++) rnd();
  const g0 = new THREE.IcosahedronGeometry(1, detail), p = g0.attributes.position, map = new Map(), pos = [], idx = [];
  const waves = Array.from({ length: 26 }, (_, i) => { const f = 0.9 + i * 0.42; return [V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(f * 2.1), rnd() * 6.28, 0.20 / (1 + i * 0.62) * rough]; });
  const cr = Array.from({ length: craters }, () => [V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 0.10 + 0.42 * rnd() ** 2.2]), st = V3(0.72 + rnd() * 0.5, 0.62 + rnd() * 0.35, 0.8 + rnd() * 0.5), v = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = `${Math.round(v.x * 5e3)},${Math.round(v.y * 5e3)},${Math.round(v.z * 5e3)}`; let j = map.get(k);
    if (j === undefined) {
      v.normalize(); let h = 1; for (const [d, a, m] of waves) h += Math.sin(v.dot(d) + a + 0.7 * Math.sin(v.y * d.x + a)) * m; const r0 = (Math.abs(((v.x * 1.7 + v.y * 2.3 + v.z) % 1)) - 0.5) * 0.02; h += r0;
      for (const [c, r] of cr) { const d = v.distanceTo(c) / r; if (d < 1.5) h += r * (d < 1 ? (d * d - 1) * 0.34 : 0) + r * 0.10 * Math.exp(-(((d - 1) / 0.2) ** 2)); }
      v.multiplyScalar(h).multiply(st); j = pos.length / 3; map.set(k, j); pos.push(v.x, v.y, v.z);
    }
    idx.push(j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g0.dispose(); return g;
}
const ROCKV = `attribute vec4 iPos,iAx;attribute float iPh;varying vec3 vN,vW,oP;varying vec4 vI;uniform float time,near,far,size;varying vec4 q0;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){float a=(time*iAx.w+iPh)*.5;vec4 q=vec4(iAx.xyz*sin(a),cos(a));vec3 c=(modelMatrix*vec4(iPos.xyz,1.)).xyz;float d=distance(c,cameraPosition);float s=iPos.w*size*smoothstep(far,far*.6,d)*smoothstep(near*.5,near,d);
 oP=position;q0=q;vN=qr(q,normal);vec3 w=c+qr(q,position)*s;vW=w;vI=vec4(iPh,s,d,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const ROCKF = `varying vec3 vN,vW,oP;varying vec4 vI,q0;uniform vec3 sun,sunC,fillD,fillC,tint,pC;uniform float ice,pR,ds;${GROUND}
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 n0=normalize(qr(vec4(-q0.xyz,q0.w),normalize(vN)));float h=0.;vec3 rl=vec3(0.);if(vI.y>vI.z*.006)rl=relief(oP+vI.x,n0,ds,.75,.55,h)*smoothstep(.006,.014,vI.y/vI.z);vec3 N=normalize(qr(q0,normalize(n0+rl)));vec3 V=normalize(cameraPosition-vW);
 float m=dot(N,sun),mb=max(m,0.),mv=max(dot(N,V),0.);float l=mb/(mb+mv+.06)*1.9*smoothstep(-.12,.14,dot(normalize(vN),sun));vec3 a=tint*(.72+.5*fract(vI.x*3.7))*(1.+h*.6);
 float sh=1.;if(pR>0.){vec3 r=vW-pC;float b=dot(r,sun);if(b<0.)sh=smoothstep(pR*.97,pR*1.01,length(r-sun*b));}
 vec3 c=a*sunC*l*sh;c+=ice*a*sunC*sh*(pow(max(dot(-V,sun),0.),5.)*.9+.18*max(-m,0.))*(1.-mv*.6);c+=a*fillC*(max(dot(N,fillD),0.)*.8+.2);gl_FragColor=vec4(c,1.);}`;
// A field of rocks is cut into cells. Cells out of view or too far away are never sent to the graphics chip.
export function rocks(geom, list, un, o = {}) {
  const field = new THREE.Group(), far = o.far ?? 1e5, cells = []; field.material = mat(ROCKV, ROCKF, { near: u(o.near ?? 0.001), far: u(far), size: u(1), tint: u(V3(...(o.tint ?? [0.12, 0.11, 0.10]))), ice: u(o.ice ?? 0), pC: u(o.pC ?? V3()), pR: u(o.pR ?? 0), ds: u(o.ds ?? 0.23), fillD: u(o.fillD ?? V3(0, 1, 0)), fillC: u(V3(...(o.fillC ?? [0, 0, 0]))), ...un });
  const cut = (a, n) => { if (a.length <= n) { cells.push(a); return; } let ax = 0, w = -1; for (let k = 0; k < 3; k++) { let lo = 1e9, hi = -1e9; for (const r of a) { lo = Math.min(lo, r.p[k]); hi = Math.max(hi, r.p[k]); } if (hi - lo > w) { w = hi - lo; ax = k; } } a.sort((x, y) => x.p[ax] - y.p[ax]); const m = a.length >> 1; cut(a.slice(0, m), n); cut(a.slice(m), n); }; cut([...list], Math.max(24, Math.ceil(list.length / 20)));
  field.cells = cells.map((a) => {
    const g = new THREE.InstancedBufferGeometry(), n = a.length, P = new Float32Array(n * 4), A = new Float32Array(n * 4), H = new Float32Array(n), c = V3(); let R = 0; g.index = geom.index; g.setAttribute('position', geom.attributes.position); g.setAttribute('normal', geom.attributes.normal);
    a.forEach((r, i) => { P.set([...r.p, r.s], i * 4); A.set([...(r.ax ?? V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().toArray()), r.w ?? (Math.random() - 0.5) * 0.3], i * 4); H[i] = r.ph ?? Math.random() * 10; c.x += r.p[0] / n; c.y += r.p[1] / n; c.z += r.p[2] / n; }); for (const r of a) R = Math.max(R, Math.hypot(r.p[0] - c.x, r.p[1] - c.y, r.p[2] - c.z) + r.s * 1.9);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iAx', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iPh', new THREE.InstancedBufferAttribute(H, 1)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(c, R);
    const m = new THREE.Mesh(g, field.material); field.add(m); return { m, c, R };
  });
  field.near = (p) => { for (const k of field.cells) k.m.visible = p.distanceTo(k.c) - k.R < far; }; return field;
}

// ---------- soft shapes that always face the camera ----------
// a tail is a ribbon along dir with length len; it opens from w0 to w1 and can bend towards curve
const TAILV = `uniform vec3 pos,dir,curve;uniform float len,w0,w1,bend;varying vec2 q;varying float vW;void main(){float t=position.y;float e=t*t*(.35+.65*t);vec3 c=pos+dir*len*t+curve*len*bend*e;vec3 tg=normalize(dir+curve*bend*(.7*t+1.95*t*t));vec3 s=normalize(cross(tg,cameraPosition-c));float w=mix(w0,w1,pow(t,.8));vec4 v=viewMatrix*vec4(c+s*w*position.x,1.);q=vec2(position.x,t);vW=w;gl_Position=projectionMatrix*v;}`;
const TAILF = `varying vec2 q;uniform sampler2D nz;uniform vec3 col;uniform float time,k,rays,seed,flow;
void main(){float x=q.x,t=q.y;float n=texture2D(nz,vec2(x*.5*rays+seed,t*.32-time*flow)).r*.55+texture2D(nz,vec2(x*1.6*rays+seed*2.,t*.16-time*flow*1.5)).g*.45;float s=mix(1.,.35+1.25*smoothstep(.18,.86,n),min(1.,rays*.42)*smoothstep(0.,.25,t));
 float c=exp(-x*x*5.5)*(1.-x*x)*(1.-x*x);float a=c*s*pow(1.-t,2.1)*(1./(1.+t*6.))*smoothstep(0.,.012,t);gl_FragColor=vec4(col*a*k,0.);}`;
const ribbon = (() => { const g = new THREE.BufferGeometry(), n = 28, m = 6, p = [], i = []; for (let a = 0; a <= n; a++) for (let b = 0; b <= m; b++) p.push(b / m * 2 - 1, a / n, 0); for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const q = a * (m + 1) + b; i.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; })();
export function tail(nz, time, o) { const m = new THREE.Mesh(ribbon, mat(TAILV, TAILF, { nz, time, pos: u(V3()), dir: u(V3(0, 1, 0)), curve: u(V3(1, 0, 0)), len: u(1), w0: u(0.1), w1: u(1), bend: u(0), col: u(V3(1, 1, 1)), k: u(1), rays: u(1), seed: u(0), flow: u(0.02) }, { ...ADD, side: THREE.DoubleSide })); m.frustumCulled = false; for (const [k, v] of Object.entries(o)) m.material.uniforms[k].value = v; return m; }
const GLOWV = `uniform vec3 pos;uniform float size;varying vec2 q;void main(){q=position.xy;vec4 c=viewMatrix*vec4(pos,1.);c.xy+=position.xy*size;gl_Position=projectionMatrix*c;}`;
const GLOWF = `varying vec2 q;uniform vec3 col,hot;uniform float k;void main(){float r=length(q);if(r>1.)discard;float e=(1.-r)*(1.-r);gl_FragColor=vec4((col*(.045/(r+.045)-.043)*e+hot*exp(-r*r*380.)*2.)*k,0.);}`;
const quad = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; })();
export function glow(o) { const m = new THREE.Mesh(quad, mat(GLOWV, GLOWF, { pos: u(V3()), size: u(1), col: u(V3(1, 1, 1)), hot: u(V3(1, 1, 1)), k: u(1) }, ADD)); m.frustumCulled = false; for (const [k, v] of Object.entries(o)) m.material.uniforms[k].value = v; return m; }

// plume: gas thrown up from a moon; fan 0 gives narrow jets, 1 gives an umbrella
const PLUMEV = `uniform vec3 pos,dir;uniform float h,w;varying vec2 q;void main(){vec3 s=normalize(cross(dir,cameraPosition-pos));q=vec2(position.x,position.y*.5+.5);vec3 p=pos+dir*(q.y*h)+s*(position.x*w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const PLUMEF = `varying vec2 q;uniform sampler2D nz;uniform vec3 col;uniform float time,k,fan,seed;
void main(){float y=q.y,x=q.x;float wd=mix(.07+.62*pow(y,.85),.12+.85*pow(max(1.-pow(y-.55,2.)*2.4,0.),.5),fan);float e=x/wd;float n=texture2D(nz,vec2(e*.17+seed,y*.34-time*.028)).r*.6+texture2D(nz,vec2(e*.55+seed,y*.6-time*.05)).g*.4;
 float a=exp(-e*e*3.2)*(.30+1.35*smoothstep(.3,.75,n))*smoothstep(1.,.25,y+.18*abs(e))*mix(1./(.12+y*3.2),.55+.9*smoothstep(.5,.95,sqrt(e*e+pow((y-.1)*1.15,2.))),fan)*smoothstep(0.,.03,y);gl_FragColor=vec4(col*a*k,0.);}`;
export function plume(nz, time, o) { const m = new THREE.Mesh(quad, mat(PLUMEV, PLUMEF, { nz, time, pos: u(V3()), dir: u(V3(0, 1, 0)), h: u(1), w: u(0.6), col: u(V3(1, 1, 1)), k: u(1), fan: u(0), seed: u(0) }, { ...ADD, side: THREE.DoubleSide })); m.frustumCulled = false; for (const [k, v] of Object.entries(o)) m.material.uniforms[k].value = v; return m; }

// meteors burning along the top of the air around a planet
const METV = `attribute vec4 iA,iB;uniform float time,R;uniform vec3 ctr;varying vec2 q;varying float vL;void main(){float T=iB.x;float c=(time+iB.y)/T;float n=floor(c),f=fract(c)*T/iB.z;float al=step(f,1.);vec3 a=normalize(iA.xyz+.35*(fract(sin(vec3(n*12.9,n*78.2,n*37.7)+iB.y)*43758.5)-.5));vec3 d=normalize(cross(a,vec3(.35,.9,.25)));float sp=iA.w;
 float h=mix(.050,.012,f);vec3 hd=normalize(a+d*sp*f)*(R*(1.+h));vec3 tl=normalize(a+d*sp*(f-.24*min(1.,f*4.)))*(R*(1.+h+.010*min(1.,f*4.)));vec3 p=ctr+mix(hd,tl,position.y);vec3 s=normalize(cross(hd-tl+1e-5,cameraPosition-p));float dist=distance(p,cameraPosition);p+=s*position.x*dist*.0024;q=position.xy;vL=al*smoothstep(0.,.15,f)*smoothstep(1.,.55,f)*iB.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const METF = `varying vec2 q;varying float vL;void main(){float a=exp(-q.x*q.x*5.)*pow(1.-q.y,2.6);vec3 c=mix(vec3(1.,.55,.25),vec3(.80,.95,1.),pow(1.-q.y,3.));gl_FragColor=vec4(c*a*vL*5.,0.);}`;
export function meteors(dirs, R, ctr, time) { const g = new THREE.InstancedBufferGeometry(); g.index = ribbon.index; g.setAttribute('position', ribbon.attributes.position); const n = dirs.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4); dirs.forEach((d, i) => { A.set([d.x, d.y, d.z, 0.10 + 0.14 * Math.random()], i * 4); B.set([3.2 + Math.random() * 6, Math.random() * 50, 0.9 + Math.random() * 0.9, 0.35 + Math.random() ** 2 * 1.1], i * 4); }); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, mat(METV, METF, { time, R: u(R), ctr: u(ctr) }, { ...ADD, side: THREE.DoubleSide })); m.frustumCulled = false; return m; }

// fine dust close to the camera: it streaks with real camera speed, which makes the flight readable
const DUSTV = `attribute vec4 iP;uniform vec3 off,vel;uniform float unit,asp,pxh,k;varying vec2 q;varying float vA;
void main(){vec3 w=mod(iP.xyz-off,1.)-.5;float fd=smoothstep(.5,.34,length(w))*smoothstep(.02,.07,length(w));mat3 V=mat3(viewMatrix);vec3 a=V*(w*unit),b=V*(w*unit-vel);vec4 A=projectionMatrix*vec4(a,1.),B=projectionMatrix*vec4(b,1.);float ok=step(.004*unit,-a.z)*step(.004*unit,-b.z);vec2 sa=A.xy/A.w,sb=B.xy/B.w;vec2 d=(sb-sa)*vec2(asp,1.);float l=length(d);vec2 t=l>1e-6?d/l:vec2(1.,0.);vec2 n=vec2(-t.y,t.x);float r=pxh*(.7+1.1*iP.w);
 vec2 p=mix(sa,sb,position.x*.5+.5)*vec2(asp,1.)+t*position.x*r+n*position.y*r;q=position.xy;vA=k*fd*ok*(.25+.75*iP.w)*min(1.,2.2*r/(l+2.2*r)*1.6+.05);gl_Position=vec4(p/vec2(asp,1.),clamp(A.z/A.w,-1.,1.),1.);if(ok<.5)gl_Position=vec4(2.,2.,2.,1.);}`;
export function dust(n) { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const P = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) P[i] = Math.random(); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, mat(DUSTV, 'varying vec2 q;varying float vA;uniform vec3 col;void main(){gl_FragColor=vec4(col*vA*exp(-dot(q,q)*2.6),0.);}', { off: u(V3()), vel: u(V3()), unit: u(1), asp: u(1), pxh: u(0.002), k: u(1), col: u(V3(0.7, 0.78, 0.9)) }, ADD)); m.frustumCulled = false; m.renderOrder = 20; return m; }

// ---------- ready made bodies ----------
export const sphere = (a, b) => new THREE.SphereGeometry(1, a, b);
export const rocky = (geo, un, o = {}) => new THREE.Mesh(geo, mat(VERT, ROCKY, { bump: u(3), ds: u(2.2), d1: u(0.5), d2: u(0.35), sat: u(0.6), lift: u(0), tint: u(V3(1, 1, 1)), air: u(V3()), lava: u(0), disp: u(0), sunC: u(V3(2.4, 2.3, 2.15)), fillD: u(V3(0, 1, 0)), fillC: u(V3()), ...un }, { defines: { ...(un.lava ? { LAVA: 1 } : {}), ...(o.grey ? { GREY: 1, 'HGT(t)': 't.g', 'DISP(t)': 't.g' } : {}), ...(o.disp ? { 'DISP(t)': o.disp } : {}) } }));
export const airU = (o = {}) => ({ aDay: u(V3(...(o.day ?? [0.22, 0.50, 1]))), aDusk: u(V3(...(o.dusk ?? [1, 0.42, 0.13]))) });
export const water = (geo, un) => new THREE.Mesh(geo, mat(VERT, `${un.ocean ? '#define OCEAN\n' : ''}${EARTH}`, { sunC: u(V3(1, 1, 1)), ...un }));
export const airShell = (un) => new THREE.Mesh(sphere(96, 64), mat(VERT, AIR, { thick: u(1), glow: u(0.085), rim: u(0), sunC: u(V3(1, 1, 1)), ...un }, { ...ADD, side: THREE.BackSide }));
export const giant = (geo, un, SS = 0, lite = false) => new THREE.Mesh(geo, mat(VERT, GIANT, { ...un, fl: u(1) }, { defines: { ...(SS ? { SS } : {}), ...(lite ? { LITE: 1 } : {}) } }));
export const ringDisk = (un, R) => new THREE.Mesh(new THREE.RingGeometry(R * 1.11, R * 2.33, 256, 24), mat(VERT, RING, un, { ...OVER, side: THREE.DoubleSide }));
export const star = (un) => new THREE.Mesh(sphere(128, 80), mat(VERT, STAR, un));
export const corona = (un) => { const m = new THREE.Mesh(quad, mat('uniform vec3 pos;uniform float size;varying vec2 vUv;void main(){vUv=uv;vec3 f=normalize(pos-cameraPosition),r=normalize(cross(f,vec3(0.,1.,0.))),p=cross(r,f);gl_Position=projectionMatrix*viewMatrix*vec4(pos+(r*position.x+p*position.y)*size,1.);}', CORONA, un, ADD)); m.frustumCulled = false; return m; };

// The glare of a star that is in view. It is drawn at the very front of space, so rocks never cut it, but the cockpit does.
export const flare = (o) => { const g = glow(o); g.material.vertexShader = GLOWV.replace(/}\s*$/, 'gl_Position.z=-gl_Position.w;}'); g.renderOrder = 15; return g; };
