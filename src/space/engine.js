// Shared renderer: one HDR scene pass, one blur chain, one final pass.
// The blur chain feeds both the bloom and the frosted glass, so any number of
// glass cards costs the same: there is no CSS backdrop-filter on the page.
import * as THREE from 'three';

export const MAX_CARDS = 9;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

const DOWN = `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(60.));return c;}
float w(vec3 c){return first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;}
void main(){vec3 a=s(vec2(-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.)),e=s(vec2(0.));
float wa=w(a),wb=w(b),wc=w(c),wd=w(d),we=w(e)*2.;
gl_FragColor=vec4((a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we),1.);}`;

const UP = `varying vec2 v;uniform sampler2D t,h;uniform vec2 px;uniform float k;
void main(){vec3 c=texture2D(t,v).rgb*4.;
c+=(texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb)*2.;
c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb;
gl_FragColor=vec4(mix(texture2D(h,v).rgb,c/16.,k),1.);}`;

// The screen is cut into rectangles: plain picture where there is no glass, glass where there is.
const VR = 'varying vec2 v;uniform vec4 rect;void main(){v=mix(rect.xy,rect.zw,uv);gl_Position=vec4(v*2.-1.,0.,1.);}';
const FINAL = `varying vec2 v;
uniform sampler2D scn,soft,wide;uniform vec2 res;uniform float time,bloom,expo,vig,grain,drops,fade,ca;
uniform vec4 card[${MAX_CARDS}];uniform vec4 cardB[${MAX_CARDS}];uniform int n;
uniform vec3 tint;uniform float tintA,frost,comp,rush;uniform vec2 light;uniform vec3 lift,gain;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 h23(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec3 scene(vec2 u){return texture2D(scn,u).rgb;}
// ACES (Hill fit)
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;
vec3 a=c*(c+.0245786)-.000090537;vec3 b=c*(.983729*c+.4329510)+.238081;c=a/b;
return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
// slow beads plus a few running drops; returns the surface slope
vec2 rain(vec2 p,float t){vec2 o=vec2(0.);
 {vec2 g=p/15.;vec2 i=floor(g);vec3 r=h23(i);vec2 c=fract(g)-.5-(r.xy-.5)*.6;float s=.12+.22*r.z*r.z;float l=length(c);
  float live=step(.45,fract(r.x*7.+t*.03));o+=c/max(l,.001)*smoothstep(s,s*.35,l)*smoothstep(0.,s,l)*live;}
 {vec2 g=p/vec2(46.,190.);float col=floor(g.x);float sp=h21(vec2(col,3.));g.y-=t*(.10+.22*sp)+sp*9.;vec2 i=vec2(col,floor(g.y));vec3 r=h23(i+7.);
  vec2 f=fract(g)-.5;float x=(r.x-.5)*.6+sin(p.y*.05+r.z*6.)*.05;vec2 c=vec2((f.x-x)*46.,(f.y-(r.y-.5)*.3)*190.);
  float l=length(c*vec2(1.,.8));float on=step(.4,r.z);o+=c/max(l,.001)*smoothstep(7.,2.5,l)*smoothstep(0.,4.,l)*on*1.3;
  float tr=smoothstep(3.2,0.,abs(c.x))*smoothstep(-70.,-6.,c.y*-1.)*step(0.,-c.y)*0.;o.x+=tr*sign(c.x);}
 return o;}
void main(){
 vec2 uv=v,p=vec2(v.x,1.-v.y)*res;
 vec2 q=uv-.5;float r2=dot(q,q);
 vec3 c;
 if(rush>.004){vec2 d=q*(.25+r2*2.2)*rush;float j=h21(p+fract(time)*37.)-.5;vec3 s=vec3(0.),ws=vec3(0.);for(int i=0;i<7;i++){float t=(float(i)+.5+j)/7.;vec3 k=max(vec3(.02),1.-abs(vec3(t)-vec3(.78,.5,.22))*2.1);s+=scene(uv-d*(t-.35))*k;ws+=k;}c=s/ws;}
 else if(ca>0.){vec2 d=q*r2*ca;c=vec3(scene(uv+d).r,scene(uv).g,scene(uv-d).b);}else c=scene(uv);
 vec3 sf=texture2D(soft,uv).rgb;
 c=mix(c,sf*.6+texture2D(wide,uv).rgb*.4,bloom);
 vec3 rim=vec3(0.);
 #ifdef GLASS
 for(int i=0;i<${MAX_CARDS};i++){ if(i>=n)break;
  vec4 k=card[i];vec4 kb=cardB[i];float a=kb.y;if(a<.004)continue;
  vec2 lp=p-k.xy;if(abs(lp.x)>k.z+90.||abs(lp.y)>k.w+110.)continue;
  float R=kb.x;float d=box(lp,k.zw,R);
  float sh=exp(-max(box(lp-vec2(0.,16.),k.zw,R),0.)/26.);
  c*=1.-.34*sh*a*smoothstep(-1.,1.,d);
  float m=smoothstep(.75,-.75,d);
  if(m>0.){
   float e=.75;vec2 nr=vec2(box(lp+vec2(e,0.),k.zw,R)-box(lp-vec2(e,0.),k.zw,R),box(lp+vec2(0.,e),k.zw,R)-box(lp-vec2(0.,e),k.zw,R));
   nr/=max(length(nr),1e-3);
   float bz=min(26.,min(k.z,k.w)*.6);float x=clamp(1.+d/bz,0.,1.);          // 0 inside, 1 at the edge
   float slope=x*x*x*x/ max(sqrt(1.-x*x*x*x*.96),.2);
   vec2 off=-nr*slope*9.;
   float clear=0.;
   if(drops>0.){vec2 dr=rain(p-k.xy+k.zw,time)*drops;off-=dr*17.;clear=clamp(length(dr)*1.3,0.,1.);}
   vec2 o=vec2(off.x,-off.y)/res;
   vec3 g;
   g.r=texture2D(soft,uv+o*1.14).r;g.g=texture2D(soft,uv+o).g;g.b=texture2D(soft,uv+o*.88).b;
   vec3 sharp=vec3(scene(uv+o*1.1).r,scene(uv+o).g,scene(uv+o*.9).b);
   float edge=smoothstep(.62,1.,x);
   g=mix(g,sharp,max(edge*.55,clear*.8)*(1.-frost*.5));
   float lum=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(lum),g,1.25);
   g=g/(1.+lum*comp);
   g=mix(g,tint,tintA*(1.-edge*.6)*(1.-clear*.3));
   vec2 L=normalize(light-p+vec2(.01));
   float sp=dot(nr,L),line=smoothstep(2.2,.2,abs(d+1.1));
   float hi=pow(max(sp,0.),3.)*1.1+pow(max(-sp,0.),5.)*.45+.13;
   vec3 lc=mix(vec3(1.),normalize(texture2D(wide,uv).rgb+.02)*1.5,.45);
   rim+=lc*line*hi*a*m*.75;
   rim+=lc*pow(x,6.)*max(sp,0.)*.10*a*m;
   float sheen=smoothstep(260.,0.,length(light-p))*.045;rim+=lc*sheen*a*m;
   rim+=(h21(floor(p*1.5))-.5)*.012*a*m*frost;
   c=mix(c,g,m*a);
  }
 }
 #endif
 c*=expo;c=c*gain+lift;
 c*=1.-vig*smoothstep(.08,.75,r2);
 c=aces(c);
 c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=rim*(1.-c*.55);
 c+=(h21(p+fract(time)*61.)-.5)*grain;
 gl_FragColor=vec4(c*fade,1.);
}`;

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.autoClear = true; r.info.autoReset = false;
    r.toneMapping = THREE.NoToneMapping;
    this.mobile = matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 900;
    this.auto = true;
    this.scale = this.mobile ? 0.9 : 1; this.high = true; this.floor = this.mobile ? 0.62 : 0.5;
    // Phones draw in tiles and copy finished tiles to memory. Say which data is not needed, so it is not copied.
    const gl = r.getContext(), blit = gl.blitFramebuffer.bind(gl);
    gl.blitFramebuffer = (...a) => { if (this.hold) return; if (!(a[8] & gl.DEPTH_BUFFER_BIT)) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); blit(...a); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); };
    this.small = this.mobile && !!r.getContext().getExtension('EXT_color_buffer_float');   // 4 bytes a pixel instead of 8: half the memory traffic on a phone
    this.cards = [];
    this.ms = 1 / 60; this.fps = 60; this.slow = 0; this.good = 0; this.ceil = 1; this.cool = 1.5;
    this.fade = 0; this.fadeTo = 1; this.time = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const mat = (fs, u, v = VS, defines = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: fs, uniforms: u, defines, depthTest: false, depthWrite: false, toneMapped: false });
    const u = (value) => ({ value });
    this.down = mat(DOWN, { t: u(null), px: u(new THREE.Vector2()), first: u(0) });
    this.up = mat(UP, { t: u(null), h: u(null), px: u(new THREE.Vector2()), k: u(0.6) });
    const fin = {
      rect: u(new THREE.Vector4(0, 0, 1, 1)),
      scn: u(null), soft: u(null), wide: u(null), res: u(new THREE.Vector2()), time: u(0), bloom: u(0.1), expo: u(1), vig: u(0.3),
      grain: u(0.02), drops: u(0), fade: u(1), ca: u(0), rush: u(0), n: u(0), tint: u(new THREE.Color()), tintA: u(0.3), frost: u(0.5), comp: u(0.1),
      light: u(new THREE.Vector2()), lift: u(new THREE.Vector3()), gain: u(new THREE.Vector3(1, 1, 1)),
      card: u(Array.from({ length: MAX_CARDS }, () => new THREE.Vector4())), cardB: u(Array.from({ length: MAX_CARDS }, () => new THREE.Vector4())),
    };
    this.final = mat(FINAL, fin, VR, { GLASS: 1 }); this.bare = mat(FINAL, fin, VR);
    this.resize();
  }

  rt(w, h, samples = 0, depth = false) {
    if (this.small) return new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples, depthBuffer: depth, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, resolveDepthBuffer: false });
    return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples, depthBuffer: depth, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, resolveDepthBuffer: false });
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    const dpr = this.dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.8 : 2);
    this.w = w; this.h = h;
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    this.final.uniforms.res.value.set(w, h);
    // the blur starts from a fixed small size, so its radius does not change with sharpness
    let bh = 360, bw = Math.max(8, Math.round(360 * w / h));
    if (bw > 720) { bh = Math.round(bh * 720 / bw); bw = 720; }
    if (this.bw !== bw || this.bh !== bh) {
      this.bw = bw; this.bh = bh; this.dn?.forEach((x) => x.dispose()); this.ups?.forEach((x) => x.dispose()); this.dn = []; this.ups = [];
      for (let i = 0; i < 6; i++) { const a = Math.max(2, bw >> i), b = Math.max(2, bh >> i); this.dn.push(this.rt(a, b)); if (i < 5) this.ups.push(this.rt(a, b)); }
    }
    this.alloc();
  }

  // Only the 3D picture changes size, in small steps. Text and glass edges stay at full sharpness.
  alloc() {
    const full = this.w * this.h * this.dpr * this.dpr, most = this.mobile ? (this.high ? 1.05e6 : 0.62e6) : (this.high ? 2.6e6 : 1.1e6);
    const k = this.dpr * Math.min(1, Math.sqrt(most / full)) * this.scale, W = Math.max(2, Math.round(this.w * k)), H = Math.max(2, Math.round(this.h * k)), n = this.high && !this.mobile ? 4 : 2;
    if (this.main && this.main.width === W && this.main.height === H && this.main.samples === n) return;
    this.main?.dispose(); this.main = this.rt(W, H, n, true); this.onAlloc?.(W, H);
  }

  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam); }

  setQuality(q) {
    this.auto = q === 'auto'; this.high = q !== 'low'; this.floor = q === 'high' ? 0.8 : this.mobile ? 0.62 : 0.5; this.scale = q === 'auto' && this.mobile ? 0.9 : 1; this.ceil = 1; this.slow = this.good = 0; this.cool = 1;
    this.alloc();
  }

  // Hold the frame rate by changing sharpness a little at a time. A level that was too slow is
  // remembered for a while, then tried again, because the next scene may be lighter.
  adapt(dt) {
    if (dt > 0.25) return;
    this.ms += (dt - this.ms) * 0.08; this.fps = 1 / Math.max(this.ms, 1e-3);   // average the time, not the rate, so one quick frame cannot hide slow ones
    this.cool -= dt; this.ceil = Math.min(1, this.ceil + dt * 0.004);
    if (this.cool > 0) return;
    if (this.fps < 54) { this.slow += dt; this.good = 0; } else { this.slow = 0; this.good += dt; }
    if (this.slow > 0.45 && this.scale > this.floor) { this.ceil = this.scale - 0.03; this.scale = Math.max(this.floor, this.scale * Math.max(0.86, Math.min(0.96, Math.sqrt(this.fps / 60)))); this.slow = 0; this.cool = 0.5; this.alloc(); }
    else if (this.good > 3 && this.scale < 1 && this.scale + 0.04 <= this.ceil) { this.scale = Math.min(1, this.scale + 0.04); this.good = 1.5; this.cool = 0.5; this.alloc(); }
  }

  // Rectangles for the last pass: rows that share the same cards, with plain picture beside the glass.
  bands(list) {
    const { w, h, dpr } = this, X = (v) => Math.min(1, Math.max(0, Math.round(v * dpr) / Math.round(w * dpr))), Y = (v) => Math.min(1, Math.max(0, Math.round(v * dpr) / Math.round(h * dpr)));
    const b = list.map((c) => ({ c, x0: X(c.x - 90), x1: X(c.x + c.w + 90), y0: Y(c.y - 110), y1: Y(c.y + c.h + 110) })), ys = [...new Set([0, 1, ...b.flatMap((q) => [q.y0, q.y1])])].sort((p, q) => p - q), out = [];
    for (let i = 0; i + 1 < ys.length; i++) { const on = b.filter((q) => q.y0 <= ys[i] && q.y1 >= ys[i + 1]), o = out[out.length - 1]; if (o && o.on.length === on.length && on.every((q, k) => q === o.on[k])) o.y1 = ys[i + 1]; else out.push({ y0: ys[i], y1: ys[i + 1], on }); }
    return out;
  }

  frame(world, dt) {
    const { r } = this; this.time += dt; r.info.reset();
    this.adapt(dt);
    this.fade += (this.fadeTo - this.fade) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.fade - this.fadeTo) < 0.004) this.fade = this.fadeTo;
    world.before?.(r, this);
    r.setRenderTarget(this.main); r.clear();
    // The cabin goes first and nearest. Everything it covers outside is then skipped.
    const cab = world.cab, gl = r.getContext();
    if (cab) { this.hold = true; gl.depthRange(0, 0.05); r.render(cab.scene, cab.cam); gl.depthRange(0.05, 1); this.hold = false; r.autoClear = false; }
    r.render(world.scene, world.camera); if (cab) { r.autoClear = true; gl.depthRange(0, 1); }
    let src = this.main;
    for (let i = 0; i < this.dn.length; i++) {
      this.down.uniforms.t.value = src.texture; this.down.uniforms.first.value = i ? 0 : 1;
      this.down.uniforms.px.value.set(1 / this.dn[i].width, 1 / this.dn[i].height).multiplyScalar(0.5);
      this.pass(this.down, this.dn[i]); src = this.dn[i];
    }
    for (let i = 4; i >= 0; i--) {
      const low = i === 4 ? this.dn[5] : this.ups[i + 1];
      this.up.uniforms.t.value = low.texture; this.up.uniforms.h.value = this.dn[i].texture;
      this.up.uniforms.k.value = i === 0 ? 0.93 : i === 1 ? 0.86 : i === 2 ? 0.62 : 0.6;
      this.up.uniforms.px.value.set(1 / low.width, 1 / low.height);
      this.pass(this.up, this.ups[i]);
    }
    const u = this.final.uniforms, g = world.look;
    u.scn.value = this.main.texture; u.soft.value = this.ups[0].texture; u.wide.value = this.ups[3].texture;
    u.time.value = this.time % 1000; u.fade.value = this.fade;
    for (const k of ['bloom', 'expo', 'vig', 'grain', 'drops', 'tintA', 'frost', 'ca', 'comp', 'rush']) u[k].value = g[k] ?? 0;
    u.tint.value.setRGB(...g.tint); u.lift.value.set(...(g.lift || [0, 0, 0])); u.gain.value.set(...(g.gain || [1, 1, 1]));
    const list = this.cards.filter((c) => c.a >= 0.004).slice(0, MAX_CARDS), draw = (m, x0, y0, x1, y1) => { if (x1 > x0 && y1 > y0) { u.rect.value.set(x0, 1 - y1, x1, 1 - y0); this.pass(m, null); } }; r.autoClear = false;
    for (const b of this.bands(list)) {
      if (!b.on.length) { draw(this.bare, 0, b.y0, 1, b.y1); continue; }
      b.on.forEach(({ c }, i) => { u.card.value[i].set(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, c.h / 2); u.cardB.value[i].set(Math.min(c.r, c.h / 2), c.a, 0, 0); }); u.n.value = b.on.length;
      let x0 = Math.min(...b.on.map((q) => q.x0)), x1 = Math.max(...b.on.map((q) => q.x1)); if (x0 < 0.05) x0 = 0; if (x1 > 0.95) x1 = 1;
      draw(this.bare, 0, b.y0, x0, b.y1); draw(this.final, x0, b.y0, x1, b.y1); draw(this.bare, x1, b.y0, 1, b.y1);
    }
    r.autoClear = true;
    this.over?.(r);
  }
}
