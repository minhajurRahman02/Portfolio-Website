// Sitting down at the old computer: the way in and out, the keyboard on every kind of device,
// the buttons for touch screens, and the lines a screen reader hears.
import { Console } from './console.js';

const $ = (s) => document.querySelector(s);
const TIPS = ['help', 'scan', 'projects', 'fly work', 'tune', 'lander', 'worm', 'color', 'status', 'log'];

export class Cabin {
  constructor(engine, loader, world, sound, host) {
    this.e = engine; this.w = world; this.host = host; this.dlg = $('#term'); this.inp = $('#tin'); this.log = $('#tlog'); this.pad = $('#pad'); this.tips = $('#tips'); this.a = 0; this.on = false; this.after = null; this.prev = '  '; this.touch = matchMedia('(pointer:coarse)').matches;
    this.con = new Console(engine, loader, world, sound, { page: host.page, stop: host.stop, map: () => this.leave(host.map), sky: () => this.leave(host.sky), leave: () => this.leave(), comet: () => world.comet(), sound: host.sound, fly: (p, done) => { this.landed = done; host.fly(p); }, read: (s) => { if (!s.trim()) return; const p = document.createElement('p'); p.textContent = s; this.log.append(p); while (this.log.children.length > 30) this.log.firstChild.remove(); } });
    this.wire();
  }
  get live() { return this.on || this.con.live; }
  ready() { return (this.rd ??= (async () => { await this.con.load(); const r = this.e.r; for (const o of this.con.scene.children) for (const v of Object.values(o.material.uniforms)) if (v.value?.isTexture && !v.value.isRenderTargetTexture) { r.initTexture(v.value); await new Promise((k) => setTimeout(k, 20)); } await r.compileAsync(this.con.scene, this.con.cam).catch(() => {}); })()); }
  async sit() {
    if (this.on || this.coming) return; this.coming = true; this.host.busy(true); try { await this.ready(); } catch (e) { console.error(e); this.rd = null; this.con.wait = null; this.coming = false; this.host.busy(false); return; } this.coming = false; this.host.busy(false); if (this.host.flying() || document.querySelector('dialog[open]')) return; this.on = true;
    this.con.sit(true); this.dlg.showModal(); document.documentElement.classList.add('seated'); this.inp.value = this.prev = '  '; if (!this.touch) this.inp.focus({ preventScroll: true });
  }
  leave(then) { if (!this.on) return; this.on = false; this.after = then ?? null; this.con.sit(false); this.con.keyb = 0; this.inp.blur(); this.dlg.close(); document.documentElement.classList.remove('seated'); }

  key(k, e) { const T = this.con.term; if (k === 'Escape' && !T.app) { this.leave(); return; } this.con.hitKey(k); T.key(k, e); }
  wire() {
    const { dlg, inp, con } = this, T = con.term; this.tips.replaceChildren(...TIPS.map((t) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', () => { T.skip(); if (T.app) T.quit(); con.hitKey('Enter'); T.run(t); }); return b; }));
    dlg.addEventListener('cancel', (e) => e.preventDefault()); $('#tup').addEventListener('click', () => this.leave());
    dlg.addEventListener('keydown', (e) => {
      if (e.target.closest('button') && [' ', 'Enter', 'Tab'].includes(e.key)) return; if (e.key === 'Tab' && !T.input) return; if (['Unidentified', 'Process', 'Dead'].includes(e.key) || e.isComposing || e.keyCode === 229) return; if ((e.ctrlKey || e.metaKey) && e.key !== 'l') return;
      const k = e.key; if (k.length > 1 && !/^(Arrow|Page|Enter|Backspace|Tab|Escape|Shift|Control|CapsLock)/.test(k)) return; if (k !== 'Shift' && k !== 'Control' && k !== 'CapsLock') e.preventDefault(); else { con.hitKey(k); return; } con.held[k] = 1; this.key(k, e);
    });
    dlg.addEventListener('keyup', (e) => { delete con.held[e.key]; });
    // Phone keyboards do not report single keys, so compare the text before and after.
    inp.addEventListener('input', () => { const a = this.prev, b = inp.value; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; for (let n = a.length - i; n > 0; n--) this.key('Backspace'); for (const c of b.slice(i)) this.key(c === '\n' ? 'Enter' : c); this.prev = b; if (b.length < 2 || b.length > 160) inp.value = this.prev = '  '; });
    dlg.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const s = con.ready && con.k > 0.9 ? con.pick(e.clientX, e.clientY) : null; dlg.style.cursor = s ? 'pointer' : ''; dlg.title = s?.name ?? ''; });
    dlg.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || con.k < 0.9) return; const s = con.pick(e.clientX, e.clientY); if (s?.key) { e.preventDefault(); this.key(s.key); } else if (s) { e.preventDefault(); s.f(); } else if (this.touch && document.activeElement === inp && !con.over(e.clientX, e.clientY)) inp.blur(); else if (e.target !== inp) { e.preventDefault(); if (!this.touch || con.over(e.clientX, e.clientY)) inp.focus({ preventScroll: true }); } });
    dlg.addEventListener('wheel', (e) => { e.preventDefault(); if (!T.app) { T.off = Math.max(0, Math.min(Math.max(0, T.lines.length - T.rows + 2), T.off - Math.sign(e.deltaY) * 3)); T.dirty = 12; } }, { passive: false });
    let ty = null; dlg.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true }); dlg.addEventListener('touchmove', (e) => { if (e.target.closest('#tips')) return; e.preventDefault(); const y = e.touches[0].clientY; if (ty !== null && Math.abs(y - ty) > 16 && !T.app) { T.off = Math.max(0, Math.min(Math.max(0, T.lines.length - T.rows + 2), T.off + (y > ty ? 1 : -1))); T.dirty = 12; ty = y; } }, { passive: false });
    this.pad.querySelectorAll('button').forEach((b) => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); con.held[k] = 1; this.key(k); b.rep = setInterval(() => { if (/^Arrow/.test(k) && con.term.app) con.term.key(k); }, 130); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { delete con.held[k]; clearInterval(b.rep); }); });
    const vv = window.visualViewport; vv?.addEventListener('resize', () => { con.keyb = this.on && this.touch ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; this.dlg.style.setProperty('--kb', `${con.keyb}px`); });
  }

  // returns how much of the cards and bars should be hidden
  update(dt, s, px, py, aspect) {
    const f = this.w.fl, c = this.con; if (this.on || c.live) c.update(dt, s, f ? f.s1 : null, f?.p ?? 0, px, py, aspect); this.w.cab = c.live ? { q: c.q, fov: c.cam.fov, k: Math.min(1, c.k * 3), off: c.keyb > 2 ? c.cam.view : null, scene: c.scene, cam: c.cam } : null;
    if (this.landed && !f && !this.host.flying()) { const d = this.landed; this.landed = null; d(); } if (!this.on && !c.live && this.after) { const g = this.after; this.after = null; g(); }
    const game = !!c.term.app; if (game !== this.game) { this.game = game; this.pad.hidden = !game || !this.touch; this.tips.hidden = game; } if (c.ready && this.on) { const r = c.rect(); if (r !== this.r) { this.r = r; this.inp.style.cssText = r; } }
    return this.on ? 1 : 0;
  }
}
