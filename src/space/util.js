import * as THREE from 'three';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };

// Files are fetched in groups. Each group reports real progress, and pictures are sent to the
// graphics card one per frame so that loading never makes the flight stutter.
export class Loader {
  constructor(small) { this.small = small; this.cache = new Map(); }
  group(on) { return { total: 0, got: 0, on }; }
  async bytes(url, size, g) {
    g.total += size; const res = await fetch(`/space/${url}`); if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const parts = []; let n = 0; const rd = res.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; g.got += value.length; g.on?.(Math.min(1, g.got / g.total)); }
    g.got += size - n; return new Blob(parts);
  }
  async tex(url, size, g, o = {}) {
    const blob = await this.bytes(url, size, g); let img;
    const probe = await createImageBitmap(blob, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); img = probe;
    if (this.small && probe.width > 2048) { img = await createImageBitmap(probe, { resizeWidth: 2048, resizeHeight: Math.round(probe.height * 2048 / probe.width), resizeQuality: 'high' }); probe.close(); }
    const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = o.wrap ?? o.wrapS ?? THREE.ClampToEdgeWrapping; t.wrapT = o.wrap ?? THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(o.aniso ?? 4, this.small ? 4 : 16); t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
  }
  async mesh(url, size, g) {
    const text = atob(JSON.parse(await (await this.bytes(url, size, g)).text()).gz), raw = new Uint8Array(text.length); for (let i = 0; i < raw.length; i++) raw[i] = text.charCodeAt(i);
    const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    let o = 4 + hl; const geo = new THREE.BufferGeometry(), add = (name, T, per, item) => { geo.setAttribute(name, new THREE.BufferAttribute(new T(buf, o, h.n * per), per, true)); o += h.n * item; };
    add('position', Uint16Array, 4, 8); add('normal', Int8Array, 4, 4); add('uv', Uint16Array, 2, 4); add('color', Uint8Array, 4, 4); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, h.i), 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.9); geo.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)); const m = new THREE.Mesh(geo); m.scale.setScalar(h.scale); m.position.fromArray(h.min); return m;
  }
}

// Camera flight through keys {s,p,q,f,u,c}. Every value and its speed are continuous. Tangent speed is the
// harmonic mean of the two neighbouring speeds, so the camera eases in and out and never overshoots a key.
export class Flight {
  constructor(keys) {
    this.k = keys; const n = keys.length; for (let i = 1; i < n; i++) if (keys[i].q.dot(keys[i - 1].q) < 0) keys[i].q.set(-keys[i].q.x, -keys[i].q.y, -keys[i].q.z, -keys[i].q.w);
    this.v = keys.map((k) => [[k.p.x, k.p.y, k.p.z], [k.q.x, k.q.y, k.q.z, k.q.w], [k.f, Math.log(k.u), k.c[0], k.c[1]]]);
    this.t = keys.map((k, i) => this.v[i].map((a, j) => {
      if (!i || i === n - 1) return a.map(() => 0); const h0 = k.s - keys[i - 1].s, h1 = keys[i + 1].s - k.s, v0 = a.map((x, c) => (x - this.v[i - 1][j][c]) / h0), v1 = a.map((x, c) => (this.v[i + 1][j][c] - x) / h1);
      const l0 = Math.hypot(...v0), l1 = Math.hypot(...v1); if (l0 < 1e-9 || l1 < 1e-9) return a.map(() => 0); const m = v0.map((x, c) => (x * h1 + v1[c] * h0) / (h0 + h1)), lm = Math.hypot(...m) || 1, hm = 2 * l0 * l1 / (l0 + l1), cs = clamp(v0.reduce((q, x, c) => q + x * v1[c], 0) / (l0 * l1) * 0.5 + 0.5); return m.map((x) => x / lm * hm * cs);
    }));
  }
  at(s, out) {
    const K = this.k, n = K.length - 1; s = clamp(s, K[0].s, K[n].s); let i = 0; while (i < n - 1 && K[i + 1].s < s) i++; const h = K[i + 1].s - K[i].s, t = (s - K[i].s) / h, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = 3 * t2 - 2 * t3, d = (t3 - t2) * h, V = this.v, T = this.t, g = (j, x) => a * V[i][j][x] + b * T[i][j][x] + c * V[i + 1][j][x] + d * T[i + 1][j][x];
    out.p.set(g(0, 0), g(0, 1), g(0, 2)); out.q.set(g(1, 0), g(1, 1), g(1, 2), g(1, 3)).normalize(); out.f = g(2, 0); out.u = Math.exp(g(2, 1)); out.yaw = g(2, 2); out.pitch = g(2, 3); return out;
  }
}
// The same flight with its corners rounded: every value is averaged over a short stretch of the path.
// Acceleration becomes continuous too, so the camera never seems to be pushed. Straight parts stay straight.
export class Glide {
  constructor(f, reach = 0.27, h = 0.01) {
    const K = f.k, a = this.a = K[0].s, n = this.n = Math.round((K[K.length - 1].s - a) / h), o = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, w = Math.round(reach / 3 / h); this.h = h; let D = [], last = null;
    for (let i = 0; i <= n; i++) { f.at(a + i * h, o); const q = o.q; if (last && q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last = q.clone(); D.push([o.p.x, o.p.y, o.p.z, q.x, q.y, q.z, q.w, o.f, Math.log(o.u), o.yaw, o.pitch]); }
    const C = D[0].length, at = (d, i, c) => (i < 0 ? 2 * d[0][c] - d[-i][c] : i > n ? 2 * d[n][c] - d[2 * n - i][c] : d[i][c]);
    for (let k = 0; k < 3; k++) { const E = D.map(() => new Float64Array(C)); for (let c = 0; c < C; c++) { let sum = 0; for (let i = -w; i <= w; i++) sum += at(D, i, c); for (let i = 0; i <= n; i++) { E[i][c] = sum / (2 * w + 1); sum += at(D, i + w + 1, c) - at(D, i - w, c); } } D = E; } this.d = D;
  }
  at(s, out) {
    const x = clamp((s - this.a) / this.h, 0, this.n), i = Math.min(this.n - 1, Math.floor(x)), t = x - i, D = this.d, p0 = D[Math.max(0, i - 1)], p1 = D[i], p2 = D[i + 1], p3 = D[Math.min(this.n, i + 2)], g = (c) => p1[c] + 0.5 * t * (p2[c] - p0[c] + t * (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c] + t * (3 * (p1[c] - p2[c]) + p3[c] - p0[c])));
    out.p.set(g(0), g(1), g(2)); out.q.set(g(3), g(4), g(5), g(6)).normalize(); out.f = g(7); out.u = Math.exp(g(8)); out.yaw = g(9); out.pitch = g(10); return out;
  }
}
const M4 = new THREE.Matrix4();
export const facing = (p, target, up) => new THREE.Quaternion().setFromRotationMatrix(M4.lookAt(p, target, up));
export class Track { // eased values along the flight: [[s, value], …]
  constructor(k) { this.k = k; } at(s) { const k = this.k; if (s <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (s < k[i][0]) { const t = smooth(k[i - 1][0], k[i][0], s); return lerp(k[i - 1][1], k[i][1], t); } return k[k.length - 1][1]; }
}
