// The whole journey: eighteen stops on one flight path. Side A holds Earth, the Moon and the wormhole.
// Side B holds everything after it, and ends at the black hole.
import * as THREE from 'three';
import { SIZES } from './sizes.js';
import { Storm } from './storm.js';
import { Sky } from './sky.js';
import { Ship } from './ship.js';
import { clamp, lerp, smooth, smoother, Flight, Glide, facing, Track } from './util.js';
import { u, V3, sphere, rocky, water, airShell, airU, giant, ringDisk, star, corona, rock, rocks, tail, glow, plume, meteors, dust, flare } from './bodies.js';

const mix = (a, b, t) => a.clone().lerp(b, t), dirTo = (a, b) => b.clone().sub(a).normalize(), rep = { wrapS: THREE.RepeatWrapping }, all = { wrap: THREE.RepeatWrapping };
const geo = (lat, lon) => { const p = lat * Math.PI / 180, l = lon * Math.PI / 180; return V3(Math.cos(p) * Math.cos(l), Math.sin(p), -Math.cos(p) * Math.sin(l)); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export const PASS = 3.38;                                            // where the flight crosses from side A to side B
const OPEN = [3.08, 3.80];                                           // the wormhole is live between these

// ---------- places ----------
const D = geo(23.8, 90.4), NO = V3(0, 1, 0).addScaledVector(D, -D.y).normalize(), EA = V3().crossVectors(NO, D).normalize();
const on = (n, e, r) => { const a = n * Math.PI / 180, b = e * Math.PI / 180; return D.clone().multiplyScalar(Math.cos(b)).addScaledVector(EA, Math.sin(b)).multiplyScalar(Math.cos(a)).addScaledVector(NO, Math.sin(a)).normalize().multiplyScalar(r); };
const SUN = D.clone().multiplyScalar(-0.27).addScaledVector(EA, 0.84).addScaledVector(NO, 0.50).normalize();
const mb = on(-72, -10, 1), fM = mb.clone().negate(), upM = D.clone().addScaledVector(EA, 0.50); upM.addScaledVector(mb, -upM.dot(mb)).normalize();
const rM = V3().crossVectors(fM, upM), P2 = mb.clone().multiplyScalar(17), MOON = P2.clone().addScaledVector(fM, 0.34).addScaledVector(upM, -0.625), MR = 0.55;
const dW = fM.clone().multiplyScalar(0.58).addScaledVector(rM, -0.78).addScaledVector(upM, 0.24).normalize(), W = P2.clone().addScaledVector(dW, 16), RO = 1.4, LN = 5.0, OUT = -12;                // OUT: where the far mouth stands
export const ROLL = 0.62, roll = (s) => 2 * ROLL * (smoother(2.9, PASS + 0.36, s) - (s < PASS ? 0 : 1));

const G = V3(-6, 0.4, -66), GR = 6, gSun = V3(0.93, 0.30, 0.05).normalize(), rU = V3(0.30, 0.90, 0.34).normalize();
const X1 = V3(9, 0.6, 31).addScaledVector(rU, -V3(9, 0.6, 31).dot(rU)).normalize(), Y1 = V3().crossVectors(rU, X1), onRing = (a, r, h) => G.clone().addScaledVector(X1, Math.cos(a * Math.PI / 180) * r).addScaledVector(Y1, Math.sin(a * Math.PI / 180) * r).addScaledVector(rU, h);
const ICE = G.clone().add(V3(-2, -7, -40)), COMET = V3(-16, -6, -188), cT = V3(-0.90, 0.16, 0.36).normalize(), IO = V3(9, -5, -290), IR = 1.3, G2 = V3(-27, 9, -400), STAR = V3(70, 16, -1060), SR = 17;
const EP = V3(30, 6, -760), ER = 9, lE = dirTo(EP, STAR), eS = V3(-0.86, -0.30, 0); eS.addScaledVector(lE, -eS.dot(lE)).normalize();
const OP = V3(0, -27, -1420), OR = 26, HOLE = V3(40, 22, -1830), dn = V3(0.16, 1, 0.055).normalize(), H = (x, y, z) => V3(x, y, z).add(HOLE), CP = H(-15, 10.5, 60);
const C13 = V3(21, 7.5, -1148), f13 = dirTo(C13, V3(-4, 5.4, -1184)), r13 = V3().crossVectors(f13, V3(0, 1, 0)).normalize(), u13 = V3().crossVectors(r13, f13), line = (d, x, y) => C13.clone().addScaledVector(f13, d).addScaledVector(r13, x).addScaledVector(u13, y);
const MOONS = [['europa', line(19, 7.6, -1.2), 3.3, [0.95, 0.88, 0.80], 0.9], ['ganymede', line(29, 2.4, 1.5), 2.5, [0.62, 0.56, 0.50], 1.0], ['callisto', line(42, -4.2, 4.0), 3.0, [1.25, 1.12, 1.0], 1.0], ['iapetus', line(58, -13.5, 7.6), 3.2, [0.85, 0.80, 0.74], 0.6], ['titan', line(84, -29, 13), 5.6, [0.55, 0.36, 0.16], 0.8]], mSun = r13.clone().multiplyScalar(0.90).addScaledVector(f13, -0.20).addScaledVector(u13, 0.34).normalize(), oSun = V3(0.86, -0.045, 0.34).normalize();

// ---------- flight ----------
const Y = V3(0, 1, 0), Q = (s, p, t, up, f, un, c = [0, 0]) => ({ s, p, q: facing(p, t, up), f, u: un, c });
const at = (o, x, y, z) => o.clone().add(V3(x, y, z));
const e0 = on(-20, -1, 1.40), wm = (l) => W.clone().addScaledVector(dW, -l), wl = (l) => W.clone().addScaledVector(dW, -l + 10);
const nite = (deg) => { const a = deg * Math.PI / 180, z = V3(0.05, 0, 1); z.addScaledVector(gSun, -z.dot(gSun)).normalize(); return gSun.clone().multiplyScalar(-Math.cos(a)).addScaledVector(z, Math.sin(a)); };
const STC = nite(30).normalize();
export const flightA = new Flight([
  Q(-0.4, on(-17, 0, 1.33), on(17, 3, 1.02), D, 40, 0.16), Q(0, e0, on(15, 3, 1.03), on(-20, -1, 1), 40, 0.2), Q(0.32, on(-24, -2, 1.56), on(12, 3, 1.02), on(-24, -2, 1), 40, 0.25),
  Q(0.82, on(-37, -6, 2.02), on(6, 4, 0.92), on(-34, -6, 1), 40, 0.35), Q(1.22, on(-42, -9, 2.30), on(4, 2, 0.86), on(-36, -9, 1), 40, 0.4),
  Q(1.86, P2.clone().addScaledVector(rM, 0.05).addScaledVector(upM, 0.02), mb.clone().multiplyScalar(0.0).addScaledVector(upM, -0.9), upM, 38, 0.35), Q(2.16, P2.clone().addScaledVector(rM, -0.16).addScaledVector(upM, 0.05), V3().addScaledVector(rM, -1.4).addScaledVector(upM, -0.9), upM, 38, 0.4),
  Q(2.72, wm(9.4), wl(9.4), upM, 40, 1.4), Q(OPEN[0], wm(6.4), wl(6.4), upM, 42, 1.4), Q(PASS, wm(0), wl(0), upM, 60, 1.4), Q(OPEN[1], wm(-14), wl(-14), upM, 44, 1.4),
]);
const zz = (l) => [V3(0, 0, l + OUT), V3(0, 0, l + OUT - 10), Y];
export const flightB = new Flight([
  Q(OPEN[0], ...zz(6.4), 42, 1.4), Q(PASS, ...zz(0), 60, 1.4), Q(OPEN[1], ...zz(-14), 44, 1.4),
  Q(3.95, at(G, 9.6, 0.4, 32), at(G, 3.4, -2.4, 0), Y, 39, 5), Q(4.22, at(G, 8.4, 0.9, 28.6), at(G, 2.8, -2.0, 0), Y, 39, 5),
  Q(4.78, onRing(14, 12.3, 0.30), onRing(66, 8.4, 0.75), rU, 46, 0.8, [0, 0]), Q(5.22, onRing(4, 11.7, 0.16), onRing(50, 7.4, 0.70), rU, 46, 0.8, [0, 0]), Q(5.50, onRing(-22, 12.4, -0.9), onRing(-20, 0, 0.6), rU, 43, 1.4),
  Q(5.82, G.clone().addScaledVector(nite(24), 11.0), at(G, 1.7, 0.4, 2.9), Y, 41, 2.2), Q(6.22, G.clone().addScaledVector(nite(37), 10.2), at(G, 2.0, 0.6, 3.4), Y, 41, 2.2),
  Q(6.52, at(ICE, 1.2, 3.4, 21), at(ICE, 2.6, 2.6, 0), Y, 41, 1.6), Q(6.82, at(ICE, -2.9, -0.35, 3.1), at(ICE, -0.80, 0.18, -0.72), V3(0.08, 1, 0.1), 38, 0.7, [-0.18, 0]), Q(7.20, at(ICE, -1.7, -0.55, 2.65), at(ICE, -0.86, 0.10, -0.60), V3(0.05, 1, 0.08), 38, 0.7, [-0.18, 0]),
  Q(7.50, V3(-13, -4.2, -142), at(COMET, -9, 2.4, 0), Y, 40, 1.6), Q(7.82, at(COMET, -5.2, 1.9, 9.6), at(COMET, -2.9, 0.55, 0), Y, 40, 1.4, [-0.2, 0]), Q(8.22, at(COMET, -2.5, 0.75, 4.2), at(COMET, -1.45, 0.22, 0), Y, 40, 1.0, [-0.2, 0]),
  Q(8.80, at(IO, -3.0, 0.5, 4.1), at(IO, -0.95, -0.45, 0), V3(0.05, 1, 0), 40, 1.0, [-0.12, 0]), Q(9.22, at(IO, -2.9, 0.95, 2.6), at(IO, -0.85, -0.25, -0.2), Y, 40, 1.0, [-0.12, 0]),
  Q(9.80, V3(34, -2.4, -462), V3(37, 1.5, -560), Y, 42, 2.4), Q(10.24, V3(33, -1.4, -477), V3(36, 2.0, -575), Y, 42, 2.4),
  Q(10.80, EP.clone().addScaledVector(lE, -46).addScaledVector(eS, 2.0), at(EP, -4.5, -2.5, 0), Y, 40, 6), Q(11.24, EP.clone().addScaledVector(lE, -41).addScaledVector(eS, 9.6), at(EP, -5.0, -2.5, 0), Y, 40, 6),
  Q(11.80, at(STAR, -33, -4, 27), at(STAR, -11, -4.5, -6), V3(-0.12, 1, 0), 44, 6), Q(12.24, at(STAR, -37, 0, 12), at(STAR, -14, -3.5, -14), V3(-0.12, 1, 0), 44, 6),
  Q(12.80, C13, V3(-4, 5.4, -1184), Y, 42, 4), Q(13.24, line(6.5, -4.2, 1.8), line(48, -9, 4.4), Y, 42, 4),
  Q(13.80, V3(2, 3.4, -1407), V3(3, -1.9, -1430), Y, 42, 2.4), Q(14.24, V3(4, 2.4, -1414), V3(5.4, -1.8, -1437), Y, 42, 2.4),
  Q(14.80, H(-13, 13, 96), H(-3, 1, 0), Y, 38, 4, [0, 0]), Q(15.20, H(-11, 10.6, 74), H(-2.5, 1, 0), Y, 38, 4),
  Q(15.82, H(-7, 7.2, 46), H(1.5, 0.2, 0), V3(-0.04, 1, 0), 40, 3), Q(16.20, H(-4.5, 5.6, 35), H(1.0, 0, 0), V3(-0.06, 1, 0), 40, 3),
  Q(16.86, H(0.6, 3.5, 21.5), H(-3.6, -0.9, 0), V3(-0.10, 1, 0), 42, 2.4, [-0.10, 0]), Q(17.4, H(3.0, 2.9, 18.2), H(-3.6, -0.7, 0), V3(-0.12, 1, 0), 42, 2.4, [-0.13, 0]),
]);
export const glideA = new Glide(flightA), glideB = new Glide(flightB);
const T = {
  expo: new Track([[0, 1.10], [1.5, 1.10], [2, 1.15], [3, 1.15], [4, 1.05], [5, 1.0], [6, 1.35], [6.6, 1.2], [7, 1.1], [8, 1.1], [9, 1.05], [10, 1.1], [11, 1.05], [11.7, 0.62], [12.3, 0.62], [13, 0.95], [14, 1.15], [15, 1.1], [17, 1.0]]),
  bloom: new Track([[0, 0.09], [3, 0.10], [4, 0.09], [10, 0.12], [11, 0.16], [12, 0.14], [13, 0.09], [15, 0.14], [17, 0.15]]),
  sunA: new Track([[0, 1], [1.3, 1], [2, 0.9]]), sunB: new Track([[6.4, 1], [9.2, 1], [9.7, 0]]),
};

export class Journey {
  constructor(engine, loader) {
    this.e = engine; this.L = loader; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, 0.01, 5000); const r = engine.r; r.setClearColor(0, 0);
    this.sky = new Sky(r, this.scene, this.camera, engine.mobile); this.time = this.sky.time; this.out = { p: V3(), q: new THREE.Quaternion(), f: 40, u: 1, yaw: 0, pitch: 0 }; this.ready = new Set(); this.waits = {}; this.sets = []; this.drift = 0; this.rate = 1; this.last = V3(); this.off = V3(); this.fl = null; this.worm = 0; this.free = this.lx = this.ly = 0; this.cab = null; this.raw = new THREE.Quaternion(); this.rawF = 40;
    this.look = { bloom: 0.1, expo: 1.1, vig: 0.42, grain: 0.022, drops: 0, tint: [0.010, 0.014, 0.022], tintA: 0.26, comp: 2.8, frost: 0.3, ca: 0, gain: [1.0, 0.985, 0.955], lift: [0, 0, 0] };
    const cs = engine.mobile ? 512 : 1024, cube = () => new THREE.WebGLCubeRenderTarget(cs, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cubes = [cube(), cube()];
    this.cc = new THREE.PerspectiveCamera(-90, 1, 0.01, 5000); this.faces = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]].map((f) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V3(), V3(f[0], f[1], f[2]), V3(f[3], f[4], f[5]))));
    const a = {}, b = {}; glideA.at(PASS, Object.assign(a, { p: V3(), q: new THREE.Quaternion() })); glideB.at(PASS, Object.assign(b, { p: V3(), q: new THREE.Quaternion() }));
    this.K = b.q.clone().multiply(a.q.clone().invert()); this.Km = this.m3(this.K); this.Ki = this.m3(this.K.clone().invert());
  }
  m3(q) { return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); }
  add(o, a, b, home = false) { this.scene.add(o); o.visible = false; this.sets.push({ o, a, b, home }); return o; }

  // ---------- loading ----------
  async load(name, on) {
    if (this.waits[name]) return this.waits[name];
    return (this.waits[name] = (async () => {
      const g = this.L.group(on), L = this.L, tx = this.tx ??= {}, t = (k, f, size, o) => L.tex(`t/${f}`, size, g, o).then((x) => { tx[k] = x; });
      const S = SIZES;
      if (name === 'home') { const [,, , , , , , , ring, body] = await Promise.all([t('sky', 'sky.jpg', S['sky.jpg'], rep), t('nz', 'noise.png', S['noise.png'], all), t('day', 'day.jpg', S['day.jpg'], { ...rep, aniso: 8 }), t('mask', 'mask.jpg', S['mask.jpg'], { ...rep, aniso: 8 }), t('topo', 'topo.jpg', S['topo.jpg'], rep), t('moon', 'moon.jpg', S['moon.jpg'], { ...rep, aniso: 8 }), t('ground', 'ground.jpg', S['ground.jpg'], { ...all, aniso: 8 }), t('hull', 'hull.png', S['hull.png'], { ...all, aniso: 8 }), L.mesh('t/ring.mesh.json', S['ring.mesh.json'], g), L.mesh('t/body.mesh.json', S['body.mesh.json'], g)]); this.meshes = [ring, body]; this.makeHome(); }
      if (name === 'giant') { const [,,,, probe] = await Promise.all([t('giant', 'giant.jpg', S['giant.jpg'], { ...rep, aniso: 8 }), t('ring', 'ring.png', S['ring.png'], { aniso: 8 }), t('ice', 'ice.jpg', S['ice.jpg'], rep), t('io', 'io.jpg', S['io.jpg'], rep), L.mesh('t/probe.mesh.json', S['probe.mesh.json'], g), this.load('home')]); this.probeMesh = probe; this.makeGiant(); }
      if (name === 'far') { await Promise.all([...MOONS.map(([k]) => t(k, `${k}.jpg`, S[`${k}.jpg`], rep)), this.load('giant')]); this.makeFar(); }
      this.fresh = true; this.ready.add(name); this.worm = 0; for (const x of Object.values(tx)) if (!x.userData.up) { x.userData.up = 1; this.e.r.initTexture(x); if (!this.sync) await new Promise((r) => setTimeout(r, 30)); }
    })());
  }

  // Draw every new object once, off screen and tiny. The graphics driver finishes its programs, buffers and
  // pictures here, behind the loader or between frames, and not in the middle of the flight.
  async warm(slow) {
    const { scene, sky, camera } = this, r = this.e.r, t = this.tiny ??= this.e.rt(32, 32, this.e.main.samples, true), rest = () => (slow ? new Promise((k) => requestAnimationFrame(k)) : 0), left = this.sets.filter((x) => !x.warm), sk = sky.mesh.material;
    await r.compileAsync(scene, camera).catch(() => {});
    const draw = (prep) => { const vis = scene.children.map((o) => o.visible), m = sky.mesh.material; for (const o of scene.children) o.visible = false; const on = prep() ?? [], cull = on.map((o) => o.frustumCulled); for (const o of on) { o.frustumCulled = false; for (let p = o; p && p !== scene; p = p.parent) p.visible = true; } r.setRenderTarget(t); r.clear(); r.render(scene, camera); r.setRenderTarget(null); on.forEach((o, i) => { o.frustumCulled = cull[i]; }); scene.children.forEach((o, i) => { o.visible = vis[i]; }); sky.mesh.material = m; };
    for (const x of left) { x.warm = 1; await rest(); draw(() => { const l = []; x.o.traverse((o) => { if (o.isMesh) l.push(o); }); return l; }); }
    if (!this.skies) this.skies = new Set(); for (const k of ['plain', 'portal', ...(this.ready.has('giant') ? ['hole'] : [])]) if (!this.skies.has(k)) { this.skies.add(k); await rest(); draw(() => { sky.mesh.material = sky[k]; return [sky.mesh]; }); }
    if (this.ready.has('giant') && !this.lut) { this.lut = 1; await rest(); this.hole(at(HOLE, -7, 7.2, 46)); sky.setPlain(); }
    sky.mesh.material = sk;
  }

  makeHome() {
    const { tx, time } = this, nz = u(tx.nz), ground = u(tx.ground), hi = !this.e.mobile; this.sky.base.milky.value = tx.sky; this.sky.nz.value = tx.nz;
    this.air = airU(); const sun = u(SUN); this.earth = new THREE.Group(); this.eM = water(sphere(hi ? 256 : 160, hi ? 160 : 96), { day: u(tx.day), mask: u(tx.mask), topo: u(tx.topo), nz, sun, time, ...this.air }); this.earth.add(this.eM, airShell({ sun, ctr: u(V3()), R: u(1), ...this.air })); this.earth.children[1].scale.setScalar(1.12); this.add(this.earth, -1, 2.62, true);
    this.moon = rocky(sphere(hi ? 512 : 256, hi ? 256 : 128), { map: u(tx.moon), ground, nz, time, sun, tint: u(V3(0.62, 0.62, 0.62)), bump: u(2.4), ds: u(2.6), d1: u(0.42), d2: u(0.34), disp: u(0.022), sunC: u(V3(3.0, 2.9, 2.7)), fillD: u(fM.clone()), fillC: u(V3(0.006, 0.009, 0.014)) }, { grey: true }); this.moon.scale.setScalar(MR); this.moon.position.copy(MOON); this.moon.quaternion.setFromUnitVectors(V3(0, 0, 1), upM).multiply(new THREE.Quaternion().setFromAxisAngle(Y, 2.2)); this.moonQ = this.moon.quaternion.clone(); this.add(this.moon, 1.3, 2.95, true);
    this.ship = new Ship(this.meshes, tx.hull, 2.6, hi ? 1024 : 512); this.add(this.ship.group, -1, 99); this.engineGlow = [0, 1, 2].map(() => { const g = glow({ col: V3(0.25, 0.45, 1), hot: V3(0.6, 0.8, 1.2), k: 1.2 }); g.userData.fx = 1; this.add(g, -1, 99); return g; });
    this.dust = dust(hi ? 900 : 420); this.scene.add(this.dust);
    // comets crossing far behind the scene, a different one every half minute or so
    this.flyers = [0, 1, 2].map((i) => { const ion = tail(tx.nz && nz, time, { col: V3(0.35, 0.60, 1), rays: 1.6, k: 0.30, seed: i * 3.1, flow: 0.03 }), dt = tail(nz, time, { col: V3(1, 0.86, 0.68), rays: 0.7, k: 0.34, bend: 0.20, seed: i * 1.7, flow: 0.012 }), hd = glow({ col: V3(0.75, 0.95, 1), hot: V3(1.6, 1.7, 1.8) }); const g = new THREE.Group(); g.add(dt, ion, hd); this.scene.add(g); return { g, ion, dt, hd, T: 26 + i * 9, o: i * 11.3 }; });
  }

  makeGiant() {
    const { tx, time } = this, nz = u(tx.nz), ground = u(tx.ground), hi = !this.e.mobile, sun = u(gSun), sunC = u(V3(1, 0.96, 0.90));
    const q = new THREE.Quaternion().setFromUnitVectors(Y, rU), gu = { sun, sunC, ctr: u(G), up: u(rU), ring: u(tx.ring), nz, time, R: u(GR) }; this.storm = new Storm(this.sky, nz, !hi, STC, gSun); this.gM = giant(sphere(hi ? 192 : 128, hi ? 120 : 80), { ...gu, map: u(tx.giant), ...this.storm.un }, hi ? 14 : 5, !hi); this.gM.scale.set(GR, GR * 0.93, GR); this.gM.quaternion.copy(q); this.gM.position.copy(G);
    const rd = ringDisk(gu, GR); rd.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -Math.PI / 2)); rd.position.copy(G); rd.renderOrder = 3; this.add(this.gM, 3.4, 8.2); this.add(rd, 3.4, 8.2);
    // ice in the rings, only near the flight path; it melts into the flat ring with distance
    const chunk = (n, s0, s1, spread, hh) => Array.from({ length: n }, () => { const a = 62 - rnd() * 92, r = 11.7 + (rnd() - 0.5) * spread; const y = (rnd() + rnd() + rnd() - 1.5) * hh, p = onRing(a, r, n < 1000 ? Math.abs(y) : y);   return { p: p.toArray(), s: s0 * (s1 / s0) ** (rnd() ** 2.2), w: (rnd() - 0.5) * 0.5, ph: rnd() * 10 }; });
    const ru = { sun, sunC: u(V3(1.5, 1.44, 1.34)), time, ground }, ro = { tint: [0.40, 0.365, 0.325], ice: 1.0, pC: G, pR: GR, fillD: V3().copy(rU).negate(), fillC: [0.02, 0.016, 0.012] };
    const g = [rock(1, 3, 3), rock(2, 5, 6), rock(7, 9, 14)]; const N = hi ? [5200, 1500, 130] : [1800, 600, 60];
    this.ice = [rocks(g[0], chunk(N[0], 0.004, 0.012, 6, 0.16), ru, { ...ro, near: 0.02, far: 6 }), rocks(g[1], chunk(N[1], 0.009, 0.030, 5, 0.15), ru, { ...ro, near: 0.05, far: 9 }), rocks(g[2], chunk(N[2], 0.03, 0.105, 5, 0.18), ru, { ...ro, near: 0.16, far: 16 })]; this.ice.forEach((m) => this.add(m, 4.3, 6.1));
    // ice moon with geysers
    this.iceM = rocky(sphere(hi ? 256 : 160, hi ? 160 : 96), { map: u(tx.ice), ground, nz, time, sun, tint: u(V3(1.25, 1.30, 1.36)), sat: u(0.12), bump: u(0.8), ds: u(2.0), d1: u(0.10), d2: u(0.16), disp: u(0.010), sunC: u(V3(2.6, 2.5, 2.35)), fillD: u(V3(0.1, 0.15, 1).normalize()), fillC: u(V3(0.085, 0.078, 0.074)) }, { disp: 'dot(t.rgb,vec3(.333))' }); this.iceM.position.copy(ICE); this.iceM.rotation.set(0.3, 1.2, 0.35); this.add(this.iceM, 5.3, 8.3);
    const vS = dirTo(at(ICE, -2.3, -0.45, 2.88), ICE), side = V3().crossVectors(vS, Y).normalize(), top = V3().crossVectors(side, vS), pl = [[-24, 0.66, 0.30, 0.85], [-14, 1.05, 0.38, 1.15], [-7, 0.60, 0.22, 0.75], [2, 0.92, 0.34, 1.0], [-34, 0.42, 0.2, 0.6], [10, 0.50, 0.22, 0.55]];
    this.jets = pl.map(([a, h, w, k], i) => { const r = a * Math.PI / 180, d = side.clone().multiplyScalar(Math.sin(r)).addScaledVector(top, Math.cos(r)).addScaledVector(vS, 0.10).normalize(); return this.add(plume(nz, time, { pos: at(ICE, 0, 0, 0).addScaledVector(d, 0.988), dir: d.clone().addScaledVector(side, (i % 3 - 1) * 0.10).normalize(), h, w, k: k * 0.9, seed: i * 0.77, col: V3(0.78, 0.88, 1.0) }), 5.6, 8.2); });
    // the comet
    const nu = rock(hi ? 34 : 18, 21, 26, 1.25); this.nucleus = rocks(nu, [{ p: COMET.toArray(), s: 0.40, ax: V3(0.3, 0.9, 0.2).normalize().toArray(), w: 0.055, ph: 1.2 }], { sun, sunC: u(V3(3.2, 3.0, 2.7)), time, ground }, { tint: [0.050, 0.045, 0.040], ds: 0.62, fillD: cT.clone(), fillC: [0.05, 0.07, 0.09] }); this.add(this.nucleus, 6.7, 9.2);
    const cv = V3(0.35, 0.90, 0.1).normalize(), c0 = COMET.clone(); this.add(glow({ pos: c0, size: 3.6, col: V3(0.30, 0.46, 0.50), hot: V3(), k: 0.20 }), 6.4, 9.2);
    [[{ len: 46, w0: 0.55, w1: 8.5, bend: 0.18, col: V3(1, 0.84, 0.64), rays: 1.3, k: 0.15, flow: 0.006, seed: 0.2 }], [{ len: 40, w0: 0.45, w1: 3.6, bend: 0.05, col: V3(0.95, 0.80, 0.66), rays: 2.2, k: 0.12, flow: 0.010, seed: 1.4 }], [{ len: 62, w0: 0.40, w1: 2.0, col: V3(0.30, 0.55, 1), rays: 2.6, k: 0.22, flow: 0.030, seed: 2.9 }], [{ len: 9, w0: 0.42, w1: 1.5, bend: 0.1, col: V3(0.75, 0.90, 1), rays: 2.0, k: 0.17, flow: 0.040, seed: 4.4 }]].forEach(([o]) => this.add(tail(nz, time, { pos: c0, dir: cT, curve: cv, ...o }), 6.4, 9.4));
    [[0.95, 0.25, 0.1, 0.9], [0.8, -0.5, 0.4, 0.7], [0.75, 0.62, -0.2, 0.6]].forEach(([x, y, z, k], i) => this.add(plume(nz, time, { pos: c0.clone().addScaledVector(V3(x, y, z).normalize(), 0.30), dir: V3(x, y, z).normalize(), h: 1.7, w: 0.62, k: 0.42 * k, seed: i, col: V3(0.85, 0.92, 1) }), 7, 9));
    const gr = Array.from({ length: hi ? 420 : 160 }, () => { const t = rnd() ** 1.5, p = c0.clone().addScaledVector(cT, t * 9).add(V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.9 + t * 5)); return { p: p.toArray(), s: 0.004 + 0.016 * rnd() ** 3, w: rnd() }; }); this.add(rocks(g[0], gr, { ...ru }, { tint: [0.30, 0.28, 0.26], ice: 0.8, near: 0.05, far: 14 }), 7.2, 9);
    // volcanic moon in front of a second giant
    this.ioM = rocky(sphere(hi ? 256 : 160, hi ? 160 : 96), { map: u(tx.io), ground, nz, time, sun, tint: u(V3(0.86, 0.74, 0.62)), sat: u(0.62), bump: u(1.6), ds: u(1.7), d1: u(0.13), d2: u(0.16), lava: u(1.5), sunC: u(V3(2.5, 2.35, 2.1)), fillD: u(V3(-0.5, 0.2, -0.8).normalize()), fillC: u(V3(0.030, 0.024, 0.018)), air: u(V3(0.02, 0.022, 0.03)) }); this.ioM.scale.setScalar(IR); this.ioM.position.copy(IO); this.ioM.rotation.set(0.1, 2.5, -0.1); this.add(this.ioM, 7.7, 10.2);
    [[-0.55, 0.80, 0.10, 0.62, 0.66, 1, 1.0], [-0.93, 0.10, 0.25, 0.40, 0.42, 1, 0.7], [0.25, 0.95, -0.10, 0.34, 0.3, 0.4, 0.7]].forEach(([x, y, z, h, w, fan, k], i) => { const d = V3(x, y, z).normalize(); this.add(plume(nz, time, { pos: IO.clone().addScaledVector(d, IR * 0.995), dir: d, h, w, fan, k: 0.32 * k, seed: 3 + i, col: V3(0.80, 0.82, 1.0) }), 8, 10); });
    const g2 = { sun, sunC: u(V3(0.80, 0.77, 0.74)), ctr: u(G2), up: u(V3(0.1, 1, 0.1).normalize()), ring: u(this.sky.noCube && this.black()), nz, time, R: u(GR * 0.0001) }; this.g2M = giant(this.gM.geometry, { ...g2, map: u(tx.giant) }, 0, !hi); this.g2M.scale.set(18, 17, 18); this.g2M.position.copy(G2); this.g2M.rotation.set(0.15, 2, 0.32); this.add(this.g2M, 7.0, 10.6);
    // asteroid field, lit by the star ahead
    const sS = V3(0.80, 0.42, -0.36).normalize(), au = { sun: u(sS), sunC: u(V3(3.6, 3.0, 2.4)), time, ground }, ao = { tint: [0.085, 0.076, 0.068], fillD: V3(-0.3, 0.5, 0.8).normalize(), fillC: [0.22, 0.27, 0.36], near: 0.2 };
    const scatter = (n, s0, s1, pow, w, keep) => { const o = []; while (o.length < n) { const z = -432 - rnd() * 150, p = V3(33.5 + (rnd() - 0.5) * w, 0 + (rnd() - 0.5) * w * 0.55, z), s = s0 * (s1 / s0) ** (rnd() ** pow), c = V3(33.6, -1.6, z), d = p.distanceTo(c); if (d < s * 1.5 + keep) continue; if (p.distanceTo(V3(33.9, -0.9, -484)) < s * 1.4 + 1.3) continue; o.push({ p: p.toArray(), s, w: (rnd() - 0.5) * 0.16 / (0.3 + s), ph: rnd() * 10 }); } return o; };
    this.add(rocks(g[1], scatter(hi ? 900 : 320, 0.05, 0.5, 2, 90, 0.7), au, ao), 9.2, 11.2); this.add(rocks(rock(9, 31, 16), scatter(hi ? 120 : 50, 0.4, 2.6, 2.2, 80, 1.3), au, { ...ao, ds: 0.33 }), 9.2, 11.2); this.add(rocks(rock(hi ? 30 : 16, 44, 26), scatter(9, 2.2, 6.5, 1.4, 70, 3.2), au, { ...ao, ds: 0.5 }), 9.2, 11.2); this.add(rocks(rock(hi ? 34 : 18, 58, 30, 1.1), [{ p: [28.6, -4.6, -489], s: 2.4, w: 0.02, ph: 2 }, { p: [41.5, 3.6, -496], s: 3.0, w: -0.016, ph: 5 }], au, { ...ao, ds: 0.6 }), 9.2, 11.2);
    this.probe = new Ship([this.probeMesh], tx.hull, 2.7, hi ? 1024 : 512); const pu = this.probe.un; pu.sun.value.copy(sS); pu.sunC.value.set(5.5, 4.4, 3.3); pu.fillD.value.set(-0.3, 0.4, 0.86).normalize(); pu.fillC.value.set(0.14, 0.18, 0.25); pu.win.value = 0; pu.texS.value = 2.2; this.probe.group.scale.setScalar(0.62); this.probe.group.position.set(33.9, -0.9, -484); this.add(this.probe.group, 9.4, 10.9); this.beacon = this.add(glow({ size: 0.55, col: V3(1, 0.12, 0.05), hot: V3(2, 0.6, 0.4), k: 1 }), 9.4, 10.9);
    this.makeStar();
  }
  black() { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; }

  makeStar() {
    const { tx, time } = this, nz = u(tx.nz); this.star = star({ nz, time, power: u(1) }); this.star.scale.setScalar(SR); this.star.position.copy(STAR); this.add(this.star, 6.9, 14.6); this.cor = corona({ nz, time, pos: u(STAR), size: u(SR * 3), k: u(3), power: u(1) }); this.add(this.cor, 6.9, 14.6); this.fl1 = this.add(flare({ pos: STAR, col: V3(1, 0.60, 0.30), hot: V3(1, 0.8, 0.6), k: 0 }), 6.9, 11.95);
    const sun = u(dirTo(EP, STAR)), a = airU({ day: [0.55, 0.62, 0.85], dusk: [1, 0.36, 0.10] }); this.ep = new THREE.Group(); const e = water(sphere(160, 100), { day: u(tx.day), mask: u(tx.mask), topo: u(tx.topo), nz, sun, time, ocean: u(1), sunC: u(V3(1.2, 0.9, 0.65)), ...a }); const s = airShell({ sun, sunC: u(V3(1.6, 1.15, 0.8)), ctr: u(EP), R: u(ER), thick: u(0.75), rim: u(1.5), glow: u(0), ...a }); s.scale.setScalar(1.12); this.ep.add(e, s); this.epAir = s.material.uniforms; this.ep.position.copy(EP); this.ep.scale.setScalar(ER); this.ep.rotation.z = 0.3; this.add(this.ep, 9.0, 12.1);
  }

  makeFar() {
    const { tx, time } = this, nz = u(tx.nz), ground = u(tx.ground), hi = !this.e.mobile, geoM = sphere(hi ? 192 : 128, hi ? 120 : 80);
    this.moons = MOONS.map(([k, p, R, tint, sat], i) => { const sun = u(mSun), haze = k === 'titan', m = rocky(geoM, { map: u(tx[k]), ground, nz, time, sun, tint: u(V3(...tint)), sat: u(sat), bump: u(haze ? 0 : k === 'callisto' ? 1.2 : 2.0), ds: u(1.9), d1: u(haze ? 0 : k === 'europa' ? 0.05 : 0.17), d2: u(haze ? 0 : 0.14), lift: u(haze ? 0.05 : 0), sunC: u(V3(2.5, 2.15, 1.8)), fillC: u(V3(0.010, 0.012, 0.016)), fillD: u(V3(-0.6, 0.3, -0.7).normalize()), air: u(haze ? V3(0.55, 0.30, 0.10) : V3()) }); m.scale.setScalar(R); m.position.copy(p); m.rotation.set(0.12 * i - 0.2, i * 1.7 + 0.6, 0.1); m.userData.w = 0.010 + 0.004 * i; this.add(m, 11.7, 14.5); if (haze) { const s = airShell({ sun, sunC: u(V3(1.5, 1.2, 0.9)), ctr: u(p), R: u(R), thick: u(2.6), rim: u(0.3), glow: u(0), ...airU({ day: [0.85, 0.52, 0.22], dusk: [0.95, 0.35, 0.10] }) }); s.position.copy(p); s.scale.setScalar(R * 1.18); this.add(s, 11.7, 14.5); } return m; });
    // ocean world and its meteors
    const sun = u(oSun), a = airU({ day: [0.24, 0.52, 1], dusk: [1, 0.44, 0.16] }); this.op = new THREE.Group(); const w = water(sphere(hi ? 256 : 160, hi ? 160 : 100), { day: u(tx.day), mask: u(tx.mask), topo: u(tx.topo), nz, sun, time, ocean: u(1), sunC: u(V3(1.1, 0.95, 0.80)), ...a }), s = airShell({ sun, sunC: u(V3(1.2, 1.0, 0.85)), ctr: u(OP), R: u(OR), thick: u(0.8), glow: u(0.16), ...a }); s.scale.setScalar(1.12); this.op.add(w, s); this.op.position.copy(OP); this.op.scale.setScalar(OR); this.op.rotation.set(-0.9, 0.4, 0.5); this.opQ = this.op.quaternion.clone(); this.add(this.op, 12.2, 15.3);
    const far = Array.from({ length: hi ? 26 : 14 }, () => { const an = (rnd() - 0.5) * 1.1, dn2 = 0.16 + rnd() * 0.42; return V3(Math.sin(an) * 0.9, 1, -Math.tan(dn2) * 1.1).normalize(); }); this.met = this.add(meteors(far, OR, OP, time), 13.3, 14.75);
    // small world that orbits the black hole
    const cs = dirTo(CP, HOLE), ca = airU({ day: [0.62, 0.60, 0.62], dusk: [1, 0.52, 0.22] }); this.cp = new THREE.Group(); const cw = water(sphere(128, 80), { day: u(tx.day), mask: u(tx.mask), topo: u(tx.topo), nz, sun: u(cs), time, ocean: u(1), sunC: u(V3(0.85, 0.60, 0.36)), ...ca }), cr = airShell({ sun: u(cs), sunC: u(V3(0.9, 0.62, 0.36)), ctr: u(CP), R: u(2.0), thick: u(1), glow: u(0), rim: u(0.3), ...ca }); cr.scale.setScalar(1.12); this.cp.add(cw, cr); this.cp.position.copy(CP); this.cp.scale.setScalar(2.0); this.add(this.cp, 14.4, 16.3);
    const deb = Array.from({ length: hi ? 90 : 50 }, () => { const an = rnd() * 6.283, r = 15.5 + rnd() * 16; const x = V3(1, 0, 0).addScaledVector(dn, -dn.x).normalize(), z = V3().crossVectors(dn, x); return { p: HOLE.clone().addScaledVector(x, Math.cos(an) * r).addScaledVector(z, Math.sin(an) * r).addScaledVector(dn, (rnd() + rnd() - 1) * 0.9).toArray(), s: 0.010 + 0.05 * rnd() ** 4, w: rnd() - 0.5 }; }); this.deb = rocks(rock(3, 77, 5), deb, { sun: u(V3(0, 0, -1)), sunC: u(V3(1.5, 1.0, 0.55)), time, ground }, { tint: [0.42, 0.36, 0.30], near: 0.8 }); this.add(this.deb, 15.4, 99);
  }

  // ---------- one moment of the journey ----------
  side(s) { const home = s < PASS; return { m: (home ? this.sky.home : this.sky.away).m, sun: home ? SUN : gSun, sunC: V3(1, 0.93, 0.84), sunP: V3(home ? T.sunA.at(s) : T.sunB.at(s), 0.0062, 0), cube: 0 }; }
  pose(s, out) { const o = (s < PASS ? glideA : glideB).at(s, out); if (s > 2.9 && s < 3.76) o.q.multiply(QT.setFromAxisAngle(ZA, roll(s))); return o; }

  // put every object where it belongs at scroll position s
  stage(s, cam) {
    const t = this.time.value, home = s < PASS; for (const x of this.sets) x.o.visible = s > x.a && s < x.b && (x.home ? home : x.a === -1 || !home); for (const x of this.sets) if (x.o.visible) x.o.near?.(cam);
    if (this.earth) { this.earth.rotation.y = 0.055 * Math.sin(t * 0.0042); this.moon.quaternion.copy(this.moonQ).multiply(QT.setFromAxisAngle(Y, t * 0.0009)); this.placeShip(s, t); }
    if (this.gM) { this.iceM.rotation.y = 1.2 + t * 0.006; this.ioM.rotation.y = 2.5 + t * 0.010; this.probe.group.rotation.set(0.5 + t * 0.031, 0.7 + t * 0.052, 0.35); const b = t % 2.4; this.beacon.material.uniforms.k.value = (Math.exp(-b * 7) + Math.exp(-Math.abs(b - 0.32) * 14)) * 0.9; this.beacon.material.uniforms.pos.value.set(2.46, 0, 0).applyMatrix4(this.mm(this.probe.group)); this.ep.children[0].rotation.y = t * 0.004; const d = cam.distanceTo(STAR); this.star.material.uniforms.power.value = lerp(1.0, 12, smooth(60, 300, d)); this.cor.material.uniforms.power.value = lerp(1.0, 2.6, smooth(60, 300, d));
      const v1 = dirTo(cam, STAR), sep = Math.acos(clamp(v1.dot(dirTo(cam, EP)), -1, 1)), ra = Math.asin(ER / Math.max(cam.distanceTo(EP), ER)), rs = Math.asin(Math.min(1, SR / d)), front = cam.distanceTo(EP) < d ? smooth(ra - rs, ra + rs, sep) : 1; const F = this.fl1.material.uniforms; F.size.value = d * 0.55; F.k.value = front * 1.1 * smooth(45, 160, d); }
    if (this.moons) { this.moons.forEach((m, i) => { m.rotation.y = i * 1.7 + 0.6 + t * m.userData.w; }); this.op.quaternion.copy(this.opQ); this.op.children[0].rotation.y = t * 0.0022; this.cp.children[0].rotation.y = t * 0.02; }
  }
  mm(o) { o.updateMatrix(); return o.matrix; }
  placeShip(s, t) {
    const S = this.ship, g = S.group, un = S.un, vis = (s > 0.05 && s < 2.4) || (s > 14.6); g.visible = vis; this.engineGlow.forEach((x) => { x.visible = vis; }); if (!vis) return; S.parts[0].rotation.x = t * 0.11;
    if (s < 5) {
      const a = on(-29.5, -4.2 + Math.sin(t * 0.02) * 0.05, 1.80), f = dirTo(on(-37, -6, 2.02), on(6, 4, 0.92)), up = on(-34, -6, 1), rt = V3().crossVectors(f, up).normalize(); a.copy(on(-37, -6, 2.02)).addScaledVector(f, 0.62).addScaledVector(rt, 0.10).addScaledVector(up, 0.075 + 0.003 * Math.sin(t * 0.08)); g.position.copy(a); g.scale.setScalar(0.070);
      const ax = rt.clone().multiplyScalar(0.80).addScaledVector(f, -0.52).addScaledVector(up, 0.20).normalize(); g.quaternion.setFromUnitVectors(V3(1, 0, 0), ax).multiply(QT.setFromAxisAngle(V3(1, 0, 0), 0.4)); un.sun.value.copy(SUN); un.sunC.value.set(8.5, 7.7, 6.7); un.fillD.value.copy(up).negate().addScaledVector(rt, 0.8).normalize(); un.fillC.value.set(0.16, 0.23, 0.38); un.backD.value.copy(f).negate(); un.backC.value.set(0.004, 0.005, 0.008);
    } else {
      g.position.copy(H(-3.1, 4.55 + 0.05 * Math.sin(t * 0.07), 29.5)); g.scale.setScalar(0.62); const ax = V3(0.72, -0.10, -0.69).normalize(); g.quaternion.setFromUnitVectors(V3(1, 0, 0), ax).multiply(QT.setFromAxisAngle(V3(1, 0, 0), 0.9)); un.sun.value.copy(dirTo(g.position, H(6, 0.5, 3))); un.sunC.value.set(13, 8.8, 5.2); un.fillD.value.set(0.2, -0.8, -0.5).normalize(); un.fillC.value.set(0.60, 0.36, 0.19); un.backD.value.set(-0.3, 0.6, 0.74).normalize(); un.backC.value.set(0.050, 0.060, 0.085);
    }
    g.updateMatrixWorld(); this.engineGlow.forEach((x, k) => { const a = k * 2 * Math.PI / 3; x.material.uniforms.pos.value.set(-3.56, -0.135 * Math.sin(a), 0.135 * Math.cos(a)).applyMatrix4(g.matrixWorld); x.material.uniforms.size.value = g.scale.x * 0.55; x.material.uniforms.k.value = 0.5 + 0.06 * Math.sin(t * 9 + k * 2); });
  }

  nearest(p) { let d = 2; const c = (o, R) => { d = Math.min(d, Math.max(p.distanceTo(o) - R, 0.004)); }; if (this.homeSide) { c(V3(), 1.0); c(MOON, MR * 1.012); d = Math.min(d, p.distanceTo(this.ship?.group.position ?? W) * 0.4); } else { c(G, GR); c(ICE, 1.02); c(COMET, 0.6); c(IO, IR * 1.02); c(G2, 18); c(EP, ER * 1.02); c(STAR, SR); c(OP, OR); for (const m of MOONS) c(m[1], m[2]); c(CP, 2.05); if (p.z < -430 && p.z > -590) d = Math.min(d, 0.4); if (p.z < -36 && p.z > -110) d = Math.min(d, 0.06); if (p.z < -1740) d = Math.min(d, 0.5); } return d; }

  // the same moment seen in all directions, stored for a wormhole to show
  capture(cube, i, s, pos) {
    const flash = (v) => { for (const m of [this.gM, this.g2M]) if (m) m.material.uniforms.fl.value = v; }; flash(0);   // a stored picture must not hold a frozen flash
    const { r } = this.e, c = this.cc, sky = this.sky, b = sky.base, keep = [b.ip.value, b.cw.value, b.A.value, b.px.value, b.cubeA.value, b.cubeB.value, sky.mesh.material, sky.mesh.visible]; this.homeSide = s < PASS; c.position.copy(pos); c.quaternion.copy(this.faces[i]); c.near = clamp(this.nearest(pos) * 0.4, 0.002, 1); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.stage(s, pos); this.dust.visible = false; this.flyers.forEach((f) => { f.g.visible = false; });
    b.cubeA.value = b.cubeB.value = sky.noCube.texture; b.ip.value = c.projectionMatrixInverse; b.cw.value = c.matrixWorld; b.px.value = 2 / cube.width; const sd = this.side(s); b.A.value = sd; const hole = s > 14.2 && this.ready.has('far'); sky.mesh.visible = hole; if (hole) this.hole(pos);
    if (this.ship.group.visible) this.ship.shade(r); if (this.probe?.group.visible) this.probe.shade(r); const gm = cube.texture.generateMipmaps; cube.texture.generateMipmaps = i === 5; r.setRenderTarget(cube, i); r.clear(); r.render(this.scene, c); cube.texture.generateMipmaps = gm; r.setRenderTarget(null);
    [b.ip.value, b.cw.value, b.A.value, b.px.value, b.cubeA.value, b.cubeB.value, sky.mesh.material, sky.mesh.visible] = keep; this.dust.visible = true; flash(1);
  }
  hole(pos) { const h = this.sky.hole.uniforms; h.dn.value.copy(dn); h.dx.value.copy(V3(1, 0, 0).addScaledVector(dn, -dn.x).normalize()); this.sky.hole.defines.STEPS = this.e.mobile || !this.e.high ? 4 : 6; if (this.steps !== this.sky.hole.defines.STEPS) { this.steps = this.sky.hole.defines.STEPS; this.sky.hole.needsUpdate = true; } this.sky.setHole(pos.clone().sub(HOLE)); }

  // ---------- menu flight ----------
  fly(s1) { this.fl = { s1, s0: null, n: 0, p: 0 }; }

  camAt(s, aspect, px, py, out = this.out) {
    const c = this.camera, o = this.pose(s, out), t = this.drift, tall = clamp((1.35 - aspect) / 0.9), k = o.u; c.position.copy(o.p); c.quaternion.copy(o.q);
    // weightless float, and a small answer to the pointer
    c.quaternion.multiply(QT.setFromEuler(new THREE.Euler((Math.sin(t * 0.13) * 0.005 + Math.sin(t * 0.071 + 1) * 0.006) - py * 0.018, (Math.sin(t * 0.093 + 2) * 0.007) - px * 0.030, Math.sin(t * 0.057) * 0.012, 'YXZ'))); VX.set(1, 0, 0).applyQuaternion(c.quaternion); VY.set(0, 1, 0).applyQuaternion(c.quaternion); c.position.addScaledVector(VX, k * (0.020 * Math.sin(t * 0.11) + px * 0.045)).addScaledVector(VY, k * (0.016 * Math.sin(t * 0.083 + 1) - py * 0.025));
    c.fov = o.f + tall * 17; c.aspect = aspect; if (this.free > 0) { c.rotateY(-this.lx * this.free); c.rotateX(-this.ly * this.free); } if (tall) { c.rotateY(tall * o.yaw); c.rotateX(-tall * (0.10 + o.pitch)); } this.raw.copy(c.quaternion); this.rawF = c.fov; this.seat(); return o;
  }

  // inside the cabin the head turns, not the ship: the view outside follows the same turn
  seat() { const c = this.camera, b = this.cab; if (b) { c.quaternion.multiply(b.q); c.fov = lerp(c.fov, b.fov, b.k); if (b.off) { const v = b.off; c.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); this.offs = 1; return; } } if (this.offs) { this.offs = 0; c.clearViewOffset(); } }
  comet() { const f = this.flyers?.[0]; if (f) f.o += (Math.ceil((this.time.value + f.o) / f.T) + 0.06) * f.T - (this.time.value + f.o); }

  // returns the scroll position actually shown
  update(dt, t, s, px, py, aspect) {
    if (this.epAir) { const k = smooth(0.10, 0.34, ER / this.camera.position.distanceTo(EP)); this.epAir.rim.value = 1.5 * k; this.epAir.sunC.value.set(1.6, 1.15, 0.8).multiplyScalar(0.08 + 0.92 * k); }   // seen from far away the ring of sunsets is too thin to draw, so it fades in on the approach
    const { camera: c, sky } = this, b = sky.base, dst = this.fl; this.time.value += dt; this.rate += ((dst ? 0 : 1) - this.rate) * (1 - Math.exp(-dt * (dst ? 9 : 1.2))); this.drift += dt * this.rate; let done = false;
    b.A.value = this.side(s); this.homeSide = s < PASS; const o = this.camAt(s, aspect, px, py); const near = this.nearest(c.position); c.near = clamp(near * 0.35, 0.0015, 1.5); c.updateProjectionMatrix(); c.updateMatrixWorld();
    let shown = s, live = true;
    if (dst) {
      if (dst.n < 12) { if (dst.s0 === null) { dst.s0 = s; dst.pos = c.position.clone(); dst.q = this.raw.clone(); dst.f0 = this.rawF; } }
      else { dst.p = Math.min(1, dst.p + dt / 3.3); live = false; done = dst.p >= 1; }
    }
    if (live) this.stage(s, c.position); else { for (const x of this.sets) x.o.visible = false; }
    // sky
    if (!live) {
      b.boost.value = 1; const p = dst.p, l = p < 0.68 ? 9 * (1 - (p / 0.68) ** 1.9) : -25 * (p - 0.68), ro = 1.5 * smoother(0.02, 0.50, p) * (1 - smoother(0.70, 0.985, p)), ln = 4.6 * ro / 1.5; b.A.value = dst.A; b.B.value = dst.B; b.cubeA.value = this.cubes[0].texture; b.cubeB.value = this.cubes[1].texture; const ax = VX.set(0, 0, -1).applyQuaternion(dst.q); c.quaternion.copy(dst.q); c.rotateZ(0.55 * Math.sin(Math.PI * smoother(0.18, 0.98, p)) ** 2); c.fov = lerp(dst.f0, dst.f1, smoother(0.1, 0.95, p)) + 15 * smoother(0.2, 0.62, p) * (1 - smoother(0.70, 0.99, p)); this.seat(); c.updateProjectionMatrix(); c.updateMatrixWorld(); const P = sky.portal.uniforms; P.rest.value = smooth(0.84, 0.98, p); P.toA.value.identity(); P.toB.value.copy(dst.K); P.glow.value = smooth(0.25, 0.55, p) * (1 - smooth(0.70, 0.88, p)); if (ro > 0.004 || l < 0) sky.setPortal(l, Math.max(ro, 0.0008), Math.max(ln, 0.0008), ax); else { b.A.value = dst.A; sky.setPlain(); }
    } else if (s > 2.2 && s < OPEN[1]) {
      const l = s < PASS ? W.clone().sub(c.position).dot(dW) : c.position.z - OUT, ax = s < PASS ? W.clone().sub(c.position).normalize() : V3(0, 0, -1), shut = 1 - smoother(PASS + 0.24, OPEN[1] - 0.01, s); if (this.worm < 6 && this.ready.has('giant')) while (this.worm < 6 && (s > OPEN[0] - 0.2 || this.sync)) this.bakeWorm();
      const A = this.side(0), B = this.side(OPEN[1]); A.sunP.x = T.sunA.at(2); B.cube = this.worm >= 6 ? 1 : 0; b.A.value = A; b.B.value = B; b.cubeB.value = this.cubes[1].texture; b.cubeA.value = sky.noCube.texture; const P = sky.portal.uniforms; P.rest.value = 0; if (s < PASS) { P.toA.value.identity(); P.toB.value.copy(this.Km); } else { P.toB.value.identity(); P.toA.value.copy(this.Ki); } b.boost.value = 1 + 3.2 * (1 - smooth(3.0, OPEN[1] - 0.05, s)); P.glow.value = smooth(3.04, 3.24, s) * (1 - smooth(3.52, 3.72, s)); P.rush.value = this.look.rush * 12;
      sky.setPortal(Math.abs(l) < 1e-3 ? 1e-3 : (s < PASS ? Math.max(l, W.distanceTo(c.position) * 0.999) : l), RO * Math.max(shut, 0.0006), Math.max(lerp(0.30, LN, smooth(OPEN[0], 3.30, s)) * shut, 0.0006), ax); if (s >= PASS) for (const x of this.sets) x.o.visible = false;
    } else { b.cubeA.value = b.cubeB.value = sky.noCube.texture; if (s > 14.2 && this.ready.has('far')) this.hole(c.position); else sky.setPlain(); }
    this.near = near; for (const k of ['expo', 'bloom']) this.look[k] = !live ? lerp(T[k].at(dst.s0), T[k].at(dst.s1), smooth(0.35, 0.65, dst.p)) : T[k].at(s);
    this.hurry(dt, s, live, dst); if (this.dust) this.moveDust(dt, o.u, aspect, live, dst); if (this.flyers) this.moveFlyers(s, live);
    if (this.deb) this.deb.material.uniforms.sun.value.copy(dirTo(c.position, HOLE)).addScaledVector(Y, 1.4).normalize();
    if (done) { shown = dst.s1; this.fl = null; this.worm = 0; this.last.set(1e9, 0, 0); }
    return { shown, done, flying: !!dst };
  }
  // how hard the passage pulls: streaks at the edge of the picture and a light shudder, only while moving through
  hurry(dt, s, live, dst) {
    const L = this.look, x = dst && !live ? dst.p * 3.3 : s; let v = dt > 0 ? Math.abs(x - (this.px0 ?? x)) / dt : 0; this.px0 = x; if (v > 6) v = 0; const inside = dst && !live ? smooth(0.22, 0.55, dst.p) * (1 - smooth(0.72, 0.95, dst.p)) : smooth(3.08, 3.24, s) * (1 - smooth(3.54, 3.76, s)), want = this.e.still ? 0 : inside * (0.012 + 0.085 * Math.min(1, v * (dst && !live ? 0.9 : 3.2)));
    L.rush = (L.rush ?? 0) + (want - (L.rush ?? 0)) * (1 - Math.exp(-dt * 6)); if (inside < 0.001 && L.rush < 0.003) L.rush = 0; L.bloom += inside * 0.09; const t = this.time.value, k = L.rush * 0.055; if (k > 1e-5) { const c = this.camera; c.rotateX(k * (Math.sin(t * 17.3) + 0.6 * Math.sin(t * 29.1 + 1))); c.rotateY(k * (Math.sin(t * 14.9 + 2) + 0.6 * Math.sin(t * 25.7))); c.updateMatrixWorld(); }
  }
  bakeWorm() { const p = this.pose(OPEN[1], { p: V3(), q: new THREE.Quaternion() }).p; this.capture(this.cubes[1], this.worm, OPEN[1] + 0.001, p); this.worm++; }

  moveDust(dt, unit, aspect, live, dst) {
    const c = this.camera, m = this.dust.material.uniforms; VX.copy(c.position).sub(this.last); this.last.copy(c.position); const jump = VX.length() > unit * 30; if (jump) VX.set(0, 0, 0); let v = VX.clone().divideScalar(unit * 3); if (!live) v = V3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(dt * 0.9 * Math.sin(Math.PI * dst.p)); this.off.add(v); for (const k of ['x', 'y', 'z']) this.off[k] -= Math.floor(this.off[k]); m.off.value.copy(this.off); m.unit.value = unit * 3; const per = dt > 0 ? Math.min(1, 0.022 / dt) : 0; m.vel.value.copy(v).multiplyScalar(unit * 3 * per * -1); m.asp.value = aspect; m.pxh.value = 2.0 / this.e.main.height; const sp = dt > 0 ? v.length() / dt : 0; m.k.value = (0.05 + 0.24 * clamp(sp * 1.3)); this.dust.visible = true;
  }
  moveFlyers(s, live) {
    const t = this.time.value, cp = this.camera.position, home = s < PASS, sun = home ? SUN : s < 9.5 ? gSun : dirTo(cp, STAR); this.flyers.forEach((f, i) => {
      const c = (t + f.o) / f.T, n = Math.floor(c), x = c - n, show = live && !(s > 2.6 && s < 3.8) && s < 14.3 && x < 0.62; f.g.visible = show; if (!show) return; const h = (k) => { const q = Math.sin(n * 127.1 + i * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); }; const R = home ? 60 : s < 9.6 ? 150 : 240, k = x / 0.62;
      VX.set(1, 0, 0).applyQuaternion(this.out.q); VY.set(0, 1, 0).applyQuaternion(this.out.q); const fw = V3(0, 0, -1).applyQuaternion(this.out.q), a0 = h(1) < 0.5 ? -1 : 1, dir = fw.addScaledVector(VX, a0 * lerp(-0.75, 0.75, k)).addScaledVector(VY, 0.10 + 0.32 * h(2) + a0 * (h(3) - 0.5) * 0.5 * k).normalize(), p = cp.clone().addScaledVector(dir, R), away = sun.clone().negate(), al = Math.sin(Math.PI * k) ** 0.8 * (0.55 + 0.45 * h(5)); away.addScaledVector(dir, 0.15).normalize();
      const L = R * (0.16 + 0.16 * h(4)); for (const [m, len, w, kk] of [[f.ion, 1.25, 0.035, 0.30], [f.dt, 1, 0.12, 0.34]]) { const q = m.material.uniforms; q.pos.value.copy(p); q.dir.value.copy(away); q.curve.value.copy(VX).multiplyScalar(-a0); q.len.value = L * len; q.w0.value = R * 0.0022; q.w1.value = L * w; q.k.value = kk * al; } const g = f.hd.material.uniforms; g.pos.value.copy(p); g.size.value = R * 0.022; g.k.value = al * 0.8;
    });
  }

  // work that must happen before the main picture is drawn
  before(r) {
    const b = this.sky.base, f = this.fl; b.ip.value = this.camera.projectionMatrixInverse; b.cw.value = this.camera.matrixWorld; b.px.value = 2 * Math.tan(this.camera.fov * Math.PI / 360) / this.e.main.height; const live = !f || f.n < 12;
    if (this.storm && live && this.gM.visible && !this.homeSide) this.storm.update(Math.min(0.05, Math.max(0, this.time.value - (this.stT ?? 0))), this.e.still, this.camera.position.distanceTo(G) > 18); this.stT = this.time.value;
    if (live && this.ship && (!this.e.mobile || (this.odd = !this.odd))) { if (this.ship.group.visible) this.ship.shade(r); if (this.probe?.group.visible) this.probe.shade(r); }
  }
  // after the picture: prepare the next wormhole a little at a time
  after(s) {
    const f = this.fl; if (f && f.n < 12) {
      if (f.n === 6 && !f.B) { const o = this.pose(f.s1, { p: V3(), q: new THREE.Quaternion() }); const kq = this.camera.quaternion.clone(), kp = this.camera.position.clone(), kf = this.camera.fov; this.camAt(f.s1, this.camera.aspect, 0, 0, o); f.pos1 = this.camera.position.clone(); f.f1 = this.rawF; f.K = this.m3(this.raw.clone().multiply(f.q.clone().invert())); this.camera.quaternion.copy(kq); this.camera.position.copy(kp); this.camera.fov = kf; f.A = this.side(f.s0); f.B = this.side(f.s1); f.A.cube = f.B.cube = 1; }
      f.n < 6 ? this.capture(this.cubes[0], f.n, f.s0, f.pos) : this.capture(this.cubes[1], f.n - 6, f.s1, f.pos1); f.n++; return;
    }
    if (!f && this.worm < 6 && s > 1.7 && s < 4.4 && this.ready.has('giant')) this.bakeWorm();
  }
}
const ZA = V3(0, 0, 1), QT = new THREE.Quaternion(), VX = V3(), VY = V3();
