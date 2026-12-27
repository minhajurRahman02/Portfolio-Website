import site from '../content/site.json';
import { render, routes } from './render.js';
import { Panels } from './panels.js';
import { Engine } from './space/engine.js';
import { Loader, clamp, smooth } from './space/util.js';
import { Journey } from './space/journey.js';
import { StarMap } from './space/map.js';
import { Sound } from './space/sound.js';
import { Cabin } from './space/cabin.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement, load = $('#load'), msg = $('#msg'), bar = $('.bar');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const stops = $$('.stop').map((el) => ({ el, page: el.dataset.page, cards: $$('.card', el).map((c) => ({ el: c, x: 0, y: 0, w: 0, h: 0 })), on: null }));
const first = {}; stops.forEach((s, i) => { first[s.page] ??= i; });

// ---------- addresses: /work is a place on the flight, /work/roktonet is a panel over that place ----------
const TITLES = Object.fromEntries(routes(site).map((r) => [r.path, r.title])), here = () => location.pathname.replace(/^\/|\/$|\.html$/g, ''), pageOf = (path) => path.split('/')[0] || 'home', LOST = !(here() in TITLES);
const hist = (how, path) => { if (path === 'home') path = ''; try { history[how]({ in: how === 'pushState' }, '', `/${path}${location.search}`); } catch {} document.title = TITLES[path] ?? document.title; };
const panels = new Panels(site, render(site).files, { still: () => !engine || engine.still, change: () => { if (history.state?.in) history.back(); else hist('replaceState', page || 'home'); } });
function openFile(path) { if (flying || panels.path === path) return; if (ask) answer(false); clearSky(false); if (panels.show(path)) { if (here() !== path) hist(panels.path && here().includes('/') ? 'replaceState' : 'pushState', path); else document.title = TITLES[path]; } }
const END = stops.length - 1, GAP = 2.3;                                 // screens of scroll between two stops
$('#track').style.height = `calc(100vh + ${(END + 1.5) * GAP * 100}vh)`;  try { history.scrollRestoration = 'manual'; } catch {}
let LD, engine, world, raf = 0, last = 0, sc = 0, sv = 0, px = 0, py = 0, tx = 0, ty = 0, vh = 1, barRect, page = '', hide = 0, flying = false, map = null, ask = 0, askA = 0, askR = null, drift = 0, home0 = 0, dt0 = 0, fx = 0, fy = 0, idle = 0; const glass = [], sound = new Sound(), dlg = $('#map'), askEl = $('#ask'), hint = $('#hint');

// No 3D graphics, or the scenes did not arrive: the same content as a plain page.
function fail(text) {
  cancelAnimationFrame(raf); raf = 0; load.classList.add('off'); html.classList.add('noglass', 'flat'); const n = document.createElement('p'); n.className = 'note'; n.textContent = text; $('#stage').prepend(n); stops.forEach((s) => { s.el.style.cssText = ''; s.cards.forEach((c) => { c.el.style.cssText = ''; }); });
  if (here().includes('/')) openFile(here()); else if (first[here()]) stops[first[here()]].el.scrollIntoView();
}
try { engine = new Engine($('#gl')); } catch (e) { fail('This browser could not start 3D graphics. Everything is still here as a plain page.'); }

function layout() {
  vh = $('#stage').clientHeight; const R = parseFloat(getComputedStyle(stops[0].cards[0].el).borderRadius);
  for (const s of stops) for (const c of s.cards) { let e = c.el, x = 0, y = 0; while (e && e !== s.el) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } Object.assign(c, { x, y, w: c.el.offsetWidth, h: c.el.offsetHeight, r: R }); }
  const b = bar.getBoundingClientRect(); barRect = { x: b.left, y: b.top, w: b.width, h: b.height, r: 19, a: barRect?.a ?? 1 }; if (!askEl.hidden) { const q = askEl.getBoundingClientRect(); askR = { x: q.left, y: q.top, w: q.width, h: q.height, r: R, a: 0 }; } panels.resize();
}
const max = () => Math.max(1, html.scrollHeight - innerHeight), WIDE = 1.5, road = (s) => s + WIDE * smooth(3.04, 3.80, s), back = (x) => { let a = 0, b = END; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (road(m) < x) a = m; else b = m; } return (a + b) / 2; },   // the passage through the wormhole gets more scroll than its length
  target = () => back(clamp(scrollY / max()) * (END + WIDE)), jump = (s) => scrollTo({ top: road(s) / (END + WIDE) * max(), behavior: 'instant' });

// One value moves everything. The page scrolls natively, this value follows it as a critically damped
// spring, and both the cards and the camera are drawn from it. So they can never drift apart.
function follow(dt) {
  const t = target(); if (engine.still) { sc = t; sv = 0; return; } if (arrive > 0 && Math.abs(t - sc) > 0.4) arrive = 0; arrive = Math.max(0, arrive - dt); const w = arrive > 0 ? 2.4 : 4.8; let n = Math.max(1, Math.ceil(dt / 0.012)); const h = dt / n;
  while (n--) { const a = w * w * (t - sc) - 2 * w * sv; sv += a * h; sv = clamp(sv, -1.8, 1.8); sc += sv * h; } if (Math.abs(t - sc) < 1e-4 && Math.abs(sv) < 1e-4) { sc = t; sv = 0; }
}

function place(s, dt) {
  glass.length = 0; const ma = map?.a ?? 0; const shut = panels.rects(dt), pa = shut.reduce((m, q) => Math.max(m, q.a), 0); barRect.a = (1 - ma) * (1 - drift) * (1 - seatA) * (1 - pa); glass.push(barRect); if (ma > 0.004) glass.unshift({ x: -120, y: -120, w: engine.w + 240, h: engine.h + 240, r: 10, a: ma }); if (askA > 0.004 && askR) { askR.a = askA; askEl.style.opacity = askA; glass.push(askR); }
  stops.forEach((st, i) => {
    const d = i - s, on = Math.abs(d) < 0.7 && hide > 0.01; if (on !== st.on) { st.on = on; st.el.style.visibility = on ? 'visible' : 'hidden'; } if (!on) return;
    const y = Math.round(d * vh * 1.35 * 100) / 100, a = smooth(0.62, 0.32, Math.abs(d)) * hide, n = st.cards.length; st.el.style.transform = `translate3d(0,${y}px,0)`; 
    // cards of one stop spread out a little as they leave and close up as they arrive
    st.cards.forEach((c, j) => { const e = (n > 1 ? Math.round(d * vh * 0.11 * (d > 0 ? j : n - 1 - j) * 100) / 100 : 0) - (float ? Math.round(float * vh * (0.10 + 0.05 * Math.sin(floatT * 0.5 + i + j * 2.1) + 0.03 * j) * 100) / 100 : 0), g = float ? Math.round(float * 26 * Math.sin(floatT * 0.37 + i * 2 + j * 1.7) * 100) / 100 : 0; const q = c.y + y + e, b = a * (d < 0 ? smooth(8, 72, q) : d > 0 ? smooth(vh - 10 + c.h * 0.4, vh - 58, q + c.h) : 1); if (e !== c.e || g !== c.g) { c.e = e; c.g = g; c.el.style.transform = e || g ? `translate3d(${g}px,${e}px,0)` : ''; } if (b !== c.a) { c.a = b; c.el.style.opacity = b; } if (q < vh + 80 && q + c.h > -80) glass.push({ x: c.x + g, y: q, w: c.w, h: c.h, r: c.r, a: b }); });
  });
  glass.push(...shut); engine.cards = glass; const p = stops[Math.round(clamp(s, 0, END))].page; if (p !== page && !flying && !panels.open) { page = p; $$('a', bar).forEach((b) => (b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); if (!LOST || moved) { if (pageOf(here()) !== p || here().includes('/')) hist('replaceState', p); } if (innerWidth <= 760) layout(); }
}
const along = (s) => { let i = 0; const f = Object.values(first); while (i < 5 && s >= f[i + 1]) i++; return i === 5 ? 5 : i + clamp((s - f[i]) / (f[i + 1] - f[i])); };
const ease = (a, b, dt, k) => { const v = a + (b - a) * (1 - Math.exp(-dt * k)); return Math.abs(v - b) < 0.002 ? b : v; };

function step(dt) {
  if (test) dt = test.step(dt); const seated = cabin?.on ?? false; seatA = engine.still ? +seated : ease(seatA, +seated, dt, 5); if (cabin && (cabin.live || world.cab || cabin.after || cabin.landed)) cabin.update(engine.still ? 0.016 : dt, sc, engine.still ? 0 : px, engine.still ? 0 : py, engine.w / engine.h);
  const away = drifting && !flying; drift = engine.still ? +away : ease(drift, +away, dt, away ? 0.9 : 2.4); if (away) { dt0 += dt; sc = clamp(home0 + 0.8 * Math.sin(dt0 * 0.045) * drift, 0, END); sv = 0; } else if (!flying && !test) follow(dt); askA = ease(askA, ask, dt, 5); if (ask && Math.abs(sc - ask0) > 0.3) answer(false);
  world.free = drift; world.lx = ease(world.lx, fx, dt, 2.2); world.ly = ease(world.ly, fy, dt, 2.2); if (!drifting && !flying && !map?.open && !ask && !test && !cabin?.live && !panels.open && !engine.still && !window.__manual && (idle += dt) > 60) clearSky(true);
  const k = 1 - Math.exp(-dt * 2.2); px += ((flying ? 0 : tx) - px) * k; py += ((flying ? 0 : ty) - py) * k; const gone = panels.open || cabin?.live || flying || pick || map?.open || drifting || ask || askA > 0.3; hide = ease(hide, gone ? 0 : 1, dt, gone ? 9 : 4); if (map?.live) map.update(dt, along(sc), px, py); if (pick && (map.k < 0.42 || !map.live)) { const p = pick; pick = null; go(p); }
  float = ease(float, engine.still ? 0 : weightless, dt, 0.8); if (float) floatT += dt;
  sound.update(flying ? 1 : Math.abs(sv) * 0.7, clamp((sc - 13.5) / 3));
  const r = world.update(engine.still ? 0 : dt, 0, sc, engine.still ? 0 : px, engine.still ? 0 : py, engine.w / engine.h); if (r.done) { flying = false; sc = r.shown; sv = 0.22; arrive = 3; px = py = 0; world.update(0, 0, sc, px, py, engine.w / engine.h); }
  place(sc, dt); engine.final.uniforms.light.value.set((px * 0.5 + 0.5) * engine.w, (py * 0.5 + 0.5) * engine.h * 0.6); if (flying && world.fl?.n < 12) engine.cool = Math.max(engine.cool, 0.6); engine.frame(world, dt); world.after(sc);
}

// menu: fly there through a wormhole. With motion turned down, fade instead.
async function go(p, instant) {
  const s = first[p]; if (s === undefined || flying) return; $$('a', bar).forEach((b) => (b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); page = p; moved = true; if (here() !== (p === 'home' ? '' : p)) hist('pushState', p);
  if (Math.abs(sc - s) < 0.02) { jump(s); return; } const need = s > 11.4 ? 'far' : s > 3 ? 'giant' : 'home'; if (!world.ready.has(need)) { bar.setAttribute('aria-busy', 'true'); await world.load(need); bar.removeAttribute('aria-busy'); }
  if (instant || engine.still) { engine.fadeTo = 0; await new Promise((r) => setTimeout(r, instant ? 0 : 420)); jump(s); sc = s; sv = 0; engine.fadeTo = 1; return; }
  flying = true; world.fly(s - 0.3); jump(s); sound.rush();            // come out a little before the stop, then glide in on the real path
}

// star map
let weightless = 0, float = 0, floatT = 0, moved = false, pick = null, drifting = false, ask0 = 0;
async function openMap() {
  if (cabin?.live || flying || map?.open || panels.open) return; clearSky(false); if (ask) answer(false); if (!world.ready.has('giant')) { bar.setAttribute('aria-busy', 'true'); await world.load('giant'); bar.removeAttribute('aria-busy'); }
  if (!map) { map = new StarMap(engine, world.tx, $$('.node')); engine.over = (r) => map.draw(r); } map.focus = Math.round(along(sc)); map.open = true; pick = null; dlg.showModal(); html.classList.add('mapping'); $$('.node').forEach((b) => (b.dataset.p === page ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); $(`.node[data-p=${page}]`).focus({ preventScroll: true });
}
function closeMap(p) { if (!map?.open) return; map.open = false; if (p) map.focus = map.nodes.findIndex((n) => n.page === p); if (p && Math.abs(sc - first[p]) > 0.02) pick = p; dlg.close(); html.classList.remove('mapping'); }

// clear the sky: the cards leave, the camera drifts, the visitor looks around
function clearSky(on) {
  idle = 0; if (on === drifting || (on && panels.open) || (on && (flying || map?.open || ask))) return; drifting = on; fx = fy = 0; html.classList.toggle('drifting', on); if (on) { home0 = sc; dt0 = 0; hint.textContent = matchMedia('(pointer:coarse)').matches ? 'Drag to look around. Tap to come back.' : 'Move the mouse to look around. Click or press any key to come back.'; requestAnimationFrame(() => hint.classList.add('on')); setTimeout(() => hint.classList.remove('on'), 5200); } else hint.classList.remove('on');
}

// sound: asked once, then a switch
function setSound(on) { sound.set(on).catch(() => {}); $('#sv').textContent = on ? 'on' : 'off'; $('#snd').setAttribute('aria-pressed', on); }
function answer(on) { if (!ask) return; ask = 0; askEl.inert = true; setTimeout(() => { askEl.hidden = true; }, 700); if (LOST) return; try { localStorage.setItem('space-sound', on ? '1' : '0'); } catch {} if (on) setSound(true); }

// Speed test: the whole flight at a fixed pace, with the time of every frame written down per scene
let cabin = null, seatA = 0; const cab = () => (cabin ??= new Cabin(engine, LD, world, sound, { page: () => page, stop: () => Math.round(clamp(sc, 0, END)), map: openMap, sky: () => clearSky(true), fly: go, flying: () => flying, sound: () => { setSound(!sound.on); return sound.on; }, busy: (b) => (b ? bar.setAttribute('aria-busy', 'true') : bar.removeAttribute('aria-busy')) }));
function sit() { if (flying || panels.open || test || map?.open || !world.ready.has('home')) return; if (ask) answer(false); clearSky(false); cab().sit(); }
let test = null, raw = 0, arrive = 0; const spd = $('#spd'), NAMES = ['Earth', 'Ring ship', 'Moon', 'Wormhole', 'Ringed giant', 'Inside the rings', 'Lightning', 'Ice moon', 'Comet', 'Volcanic moon', 'Asteroids', 'Eclipse', 'The star', 'Line of moons', 'Meteors', 'Black hole, far', 'Black hole, ship', 'Black hole, close'];
class Speed {
  constructor() { this.t = -1; this.row = NAMES.map(() => ({ n: 0, t: 0, w: 0, k: 0 })); this.back = sc; }
  step(dt) {
    const hold = 0.8, go = 0.9, L = hold + go; this.t += dt; const x = Math.max(0, this.t) / L, i = Math.min(END, Math.floor(x)), q = (x - i) * L; if (i === END && q > hold) { this.end(); return dt; }
    sc = i + (i < END ? smooth(hold, L, q) : 0); sv = 0; if (this.t > 0.2) { const r = this.row[Math.round(sc)]; r.n++; r.t += raw; r.w = Math.max(r.w, raw); r.k += engine.main.width; } const m = `Speed test: scene ${Math.round(sc) + 1} of ${END + 1}. Tap to stop.`; if (hint.textContent !== m) hint.textContent = m; return dt;
  }
  end(stopped) {
    test = null; hint.classList.remove('on', 'top'); jump(this.back); sc = this.back; if (stopped) return; const g = engine.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), T = this.row.reduce((a, r) => [a[0] + r.n, a[1] + r.t], [0, 0]), f = (r) => Math.round(r.n / Math.max(r.t, 1e-3));
    const head = `${Math.round(T[0] / T[1])} fps on average`, info = `${e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'graphics chip hidden by the browser'}, screen ${innerWidth}×${innerHeight} at ${devicePixelRatio.toFixed(2)}, quality ${engine.q ?? 'auto'}`; $('#spdh').textContent = head; $('#spdi').textContent = info;
    $('#spdt').replaceChildren(...this.row.map((r, i) => { const tr = document.createElement('tr'); for (const v of [NAMES[i], f(r), `${Math.round(r.w * 1000)} ms`, Math.round(r.k / r.n)]) { const td = document.createElement(tr.children.length ? 'td' : 'th'); td.textContent = v; tr.append(td); } if (f(r) < 50) tr.className = 'low'; return tr; }));
    this.text = ''; spd.dataset.text = [`Speed test: ${head}`, info, ...this.row.map((r, i) => `${NAMES[i]}: ${f(r)} fps, longest frame ${Math.round(r.w * 1000)} ms, ${Math.round(r.k / r.n)} px wide`)].join('\n'); $('#spdc').textContent = 'Copy result'; spd.showModal();
  }
}
async function speed() { if (test || panels.open || cabin?.live || flying || map?.open) return; if (ask) answer(false); clearSky(false); if (!world.ready.has('far')) { $('#st').textContent = 'Loading'; await world.load('far'); $('#st').textContent = 'Speed test'; } test = new Speed(); hint.classList.add('top'); requestAnimationFrame(() => hint.classList.add('on')); }

let shown = 0;
function tick(now) {
  raf = requestAnimationFrame(tick); raw = Math.max(0.001, (now - last) / 1000 || 0.016);   // the first frame can carry a time from before the loop started
  const dt = Math.min(0.1, raw); last = now; step(dt);
  if ((shown += dt) > 0.5) { shown = 0; $('#fps').textContent = `${Math.round(engine.fps)} fps`; $('#res').textContent = `${engine.main.width}×${engine.main.height}`; }
}
const play = () => { if (!raf && world?.ready.has('home') && !document.hidden && !window.__manual) { last = performance.now(); raf = requestAnimationFrame(tick); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };

async function start() {
  engine.still = reduce.matches; reduce.addEventListener('change', () => { engine.still = reduce.matches; }); const L = LD = new Loader(engine.mobile); world = new Journey(engine, L); world.sync = !!window.__manual; const line = $('#load i');
  try {
    const want = here(), s = LOST ? 10 : first[pageOf(want)] ?? 0, need = s > 11.4 ? 'far' : s > 3 ? 'giant' : 'home'; await world.load('home', (p) => line.style.setProperty('--p', need === 'home' ? p : p * 0.6)); if (need !== 'home') await world.load(need, (p) => line.style.setProperty('--p', 0.6 + p * 0.4));
    await document.fonts?.ready; msg.textContent = 'Preparing the light'; layout(); jump(s); sc = s; await world.warm(false); engine.fade = 0; engine.cool = 3; step(0.016); load.classList.add('off'); let told = null; try { told = localStorage.getItem('space-sound'); } catch {} if (LOST) { const [h, t] = [$('#askt'), $('p', askEl)]; h.textContent = 'You drifted off the map'; t.textContent = 'There is no page at this address. Fly home, or pick a world on the map.'; const [a, b] = $$('button', askEl); a.textContent = 'Fly home'; a.dataset.s = 'home'; b.textContent = 'Open the star map'; b.dataset.s = 'map'; } if (LOST || (told === null && !window.__noask && !want.includes('/'))) { askEl.hidden = false; ask = 1; ask0 = sc; layout(); } else if (told === '1') { const go1 = () => { removeEventListener('pointerdown', go1); removeEventListener('keydown', go1); if (!sound.on) setSound(true); }; addEventListener('pointerdown', go1); addEventListener('keydown', go1); } play(); if (want.includes('/') && !LOST) openFile(want);
    if (window.__manual) await world.load('far'); else { await world.load('giant'); await world.warm(true); await world.load('far'); await world.warm(true); if (!engine.mobile && !navigator.connection?.saveData) setTimeout(() => cab().ready().catch(() => {}), 4000); } window.__ready = true;
  } catch (e) { console.error(e); if (!world.ready.has('home')) fail('The scenes did not load, so this is the plain version. Reload to try again.'); }
}

// ---------- things that work with and without 3D ----------
function extras() {
  if (new URLSearchParams(location.search).has('dev')) html.classList.add('dev');
  addEventListener('click', async (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const a = e.target.closest('a[href], button'); if (!a) return; const flat = html.classList.contains('flat');
    if (a.matches('[data-open]')) { e.preventDefault(); openFile(a.getAttribute('href').slice(1)); }
    else if (a.matches('a[data-p]')) { e.preventDefault(); const p = a.dataset.p; if (panels.open) { panels.close(undefined, true); } if (flat) { hist('pushState', p); stops[first[p]].el.scrollIntoView({ behavior: 'smooth' }); } else { if (ask) answer(false); clearSky(false); go(p); } }
    else if (a.matches('.say')) panels.write();
    else if (a.matches('.copy')) { try { await navigator.clipboard.writeText(a.dataset.copy); a.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('.mail a')); a.textContent = 'Selected, now copy'; } setTimeout(() => { a.textContent = 'Copy email'; }, 2400); }
  });
  // gravity switch: the Konami code on a keyboard, five quick taps on the name on a phone
  const code = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' '), name = $('.stop h1'); let at = 0, taps = [], tell = 0;
  const gravity = () => { if (html.classList.contains('flat')) return; weightless = weightless ? 0 : 1; hint.textContent = weightless ? 'Gravity is off. The same code switches it back on.' : 'Gravity is back.'; hint.classList.add('on'); clearTimeout(tell); tell = setTimeout(() => hint.classList.remove('on'), 4200); };
  addEventListener('keydown', (e) => { if (cabin?.on || e.target.matches?.('input,textarea')) return; const key = e.key.length === 1 ? e.key.toLowerCase() : e.key; at = key === code[at] ? at + 1 : key === code[0] ? (at === 2 ? 2 : 1) : 0; if (at === code.length) { at = 0; gravity(); } });
  name?.addEventListener('pointerup', () => { const t = performance.now(); taps = [...taps.filter((x) => t - x < 2000), t]; if (taps.length === 5) { taps = []; gravity(); } });
  // the card with photographs
  const pic = $('#photo'), img = pic && $('img', pic); let shot = 0; pic?.addEventListener('click', async () => { const n = new Image(); shot = (shot + 1) % site.profile.photos.length; n.src = site.profile.photos[shot]; try { await n.decode(); } catch { return; } await img.animate([{ opacity: 1 }, { opacity: 0 }], 160).finished; img.src = n.src; img.animate([{ opacity: 0 }, { opacity: 1 }], 260); });
  // the line under the name
  const id = $('#ident'), L = site.profile.identities; let k = 0; if (id && L.length > 1) setInterval(async () => { if (document.hidden || engine?.still || Math.abs(sc) > 0.6) return; k = (k + 1) % L.length; await id.animate([{ opacity: 1 }, { opacity: 0 }], 260).finished; id.textContent = L[k]; id.animate([{ opacity: 0 }, { opacity: 1 }], 380); }, 3200);
}

if (engine) {
   $('#mapb').addEventListener('click', openMap); $('#termb').addEventListener('click', sit); addEventListener('keydown', (e) => { if ((e.key === '`' || e.key === '~') && !cabin?.on && !document.querySelector('dialog[open]')) { e.preventDefault(); sit(); } }); $('#mapx').addEventListener('click', () => closeMap()); dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeMap(); }); dlg.addEventListener('close', () => closeMap()); $$('.node').forEach((b, i) => { b.addEventListener('click', () => closeMap(b.dataset.p)); for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(e, () => { if (map) map.nodes[i].on = v; }); });
  $('#snd').addEventListener('click', () => { if (ask) answer(false); setSound(!sound.on); }); $$('button', askEl).forEach((b) => b.addEventListener('click', () => { const v = b.dataset.s; if (v === 'home' || v === 'map') { ask = 0; askEl.inert = true; setTimeout(() => { askEl.hidden = true; }, 700); if (v === 'home') go('home'); else openMap(); } else answer(v === '1'); })); $('#st').addEventListener('click', (e) => { e.stopPropagation(); speed(); }); addEventListener('pointerdown', () => { if (test && test.t > 0) test.end(true); }); $('#spdx').addEventListener('click', () => spd.close());
  $('#spdc').addEventListener('click', async () => { const t = spd.dataset.text; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; spd.append(a); a.select(); document.execCommand('copy'); a.remove(); } $('#spdc').textContent = 'Copied'; }); $('#sky').addEventListener('click', (e) => { e.stopPropagation(); clearSky(true); });
  let grab = null; const busy = () => { idle = 0; }; for (const e of ['scroll', 'keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(e, busy, { passive: true }); addEventListener('keydown', () => { if (drifting) clearSky(false); }); addEventListener('wheel', () => { if (drifting) clearSky(false); }, { passive: true });
  $('#gl').addEventListener('pointerdown', (e) => { grab = { x: e.clientX, y: e.clientY, fx, fy, m: 0 }; }); addEventListener('pointermove', (e) => { if (!drifting) return; if (e.pointerType === 'mouse') { fx = (e.clientX / innerWidth * 2 - 1) * 1.25; fy = (e.clientY / innerHeight * 2 - 1) * 0.6; } else if (grab) { const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.m = Math.max(grab.m, Math.hypot(dx, dy)); fx = grab.fx - dx * 0.006; fy = clamp(grab.fy - dy * 0.005, -1.2, 1.2); } }, { passive: true }); addEventListener('pointerup', () => { if (drifting && dt0 > 0.4 && (!grab || grab.m < 9)) clearSky(false); grab = null; }); addEventListener('popstate', () => { const path = here(), p = pageOf(path); document.title = TITLES[path] ?? document.title; if (path.includes('/') && panels.show(path)) return; panels.close(undefined, true); if (first[p] !== undefined && p !== page) go(p); });
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { const c = $('#gl'); if (c.clientWidth === engine.w && c.clientHeight === engine.h) return; const s = sc; engine.resize(); layout(); if (!flying) jump(s); if (world?.ready.has('home') && !raf) step(0.016); }); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener('pointerdown', (e) => { const c = $('.cred'); if (c.open && !c.contains(e.target)) c.open = false; }); document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  stops.forEach((s, i) => s.el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { s.el.scrollTop = 0; $('#stage').scrollTop = 0; jump(i); } })); 
  const Q = ['auto', 'high', 'low']; $('#q').addEventListener('click', (e) => { const q = Q[(Q.indexOf(engine.q ?? 'auto') + 1) % 3]; engine.q = q; engine.setQuality(q); $('#qv').textContent = q; });
  $('#gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); msg.textContent = 'The graphics driver restarted. Reload the page to continue.'; load.classList.remove('off'); });
  const clock = () => { const t = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' }).format(new Date()); $$('.clock').forEach((c) => { c.textContent = t; }); }; clock(); setInterval(clock, 20000);
  window.__demo = { step, sit, get cabin() { return cabin; }, speed, get test() { return test; }, engine, get world() { return world; }, go, set(s) { jump(s); sc = s; sv = 0; }, get sc() { return sc; }, get flying() { return flying; }, openMap, closeMap, clearSky, answer, sound, get map() { return map; }, look(x, y) { fx = x; fy = y; } }; start();
}
extras();
