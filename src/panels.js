// The two glass panels over the scene: a detail page (project, post, education, skill) and the contact form.
// Their glass is drawn by the engine like every other card. `rects(dt)` gives it the shape to draw.
import { clamp } from './space/util.js';

const $ = (s, r = document) => r.querySelector(s), html = document.documentElement;

export class Panels {
  constructor(site, files, { still, change }) {
    this.files = new Map(files.map((f) => [f.path, f])); this.still = still; this.change = change; this.list = [$('#file'), $('#say')].map((el) => ({ el, a: 0, on: false, rect: null })); this.path = null;
    for (const p of this.list) {
      p.el.addEventListener('cancel', (e) => { e.preventDefault(); this.close(p); });
      $('.shut', p.el).addEventListener('click', () => this.close(p));
      p.el.addEventListener('click', (e) => { if (e.target === p.el && !this.inside(p, e)) this.close(p); });
      new ResizeObserver(() => this.measure(p)).observe(p.el);
    }
    this.form();
  }
  get open() { return this.list.some((p) => p.on); }
  inside(p, e) { const r = p.el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
  measure(p) { if (!p.el.open) return; const b = p.el.getBoundingClientRect(); p.rect = { x: b.left, y: b.top, w: b.width, h: b.height, r: 26, a: p.a }; }
  resize() { this.list.forEach((p) => this.measure(p)); }

  show(path) {
    const f = this.files.get(path), p = this.list[0]; if (!f) return false; this.path = path; p.el.setAttribute('aria-label', f.title); const s = $('.scroll', p.el); s.innerHTML = f.html; this.raise(p); s.scrollTop = 0; s.focus({ preventScroll: true }); return true;
  }
  write() { this.opened = performance.now(); this.raise(this.list[1]); $('#f-name').focus({ preventScroll: true }); }
  raise(p) { p.on = true; if (!p.el.open) p.el.showModal(); p.el.classList.remove('out'); html.classList.add('reading'); this.measure(p); if (html.classList.contains('flat')) p.el.style.opacity = 1; }
  // `quiet` is for when the address already changed (the back button)
  close(p = this.list.find((q) => q.on), quiet = false) {
    if (!p?.on) return; p.on = false; p.el.close(); if (!this.open) html.classList.remove('reading'); if (p === this.list[0]) { this.path = null; if (!quiet) this.change(); }
  }
  rects(dt) {
    const out = []; for (const p of this.list) {
      const to = p.on ? 1 : 0; p.a = this.still() ? to : clamp(p.a + (to - p.a) * (1 - Math.exp(-dt * (to ? 7 : 12)))); if (Math.abs(p.a - to) < 0.004) p.a = to; if (p.on) p.el.style.opacity = p.a; if (p.rect && p.a > 0.004) { p.rect.a = p.a; out.push(p.rect); }
    } return out;
  }

  form() {
    const form = $('#say form'), out = $('#sent'), send = $('[type=submit]', form), F = [['name', 'e-name', (v) => (v.length < 2 ? 'Please write your name.' : '')], ['email', 'e-mail', (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'This address looks incomplete. It should look like name@example.com.')], ['message', 'e-msg', (v) => (v.length < 6 ? 'Please write a few words.' : '')]];
    const check = ([n, id, bad]) => { const i = form.elements[n], m = bad(i.value.trim()); $(`#${id}`).textContent = m; if (m) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); return !m; };
    for (const f of F) form.elements[f[0]].addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) check(f); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (send.disabled) return; const bad = F.filter((f) => !check(f)); if (bad.length) { form.elements[bad[0][0]].focus(); return; }
      send.disabled = true; send.textContent = 'Sending'; out.textContent = '';
      try {
        const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), took: Math.round(performance.now() - this.opened) }) }), j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status < 500 && j.error ? `${j.error}.` : 'The message could not be sent. Please try again, or use the email address instead.');
        form.reset(); out.textContent = 'Your message is on its way. Thank you.';
      } catch (err) { out.textContent = err instanceof TypeError ? 'No connection. Your message is still here, so try again in a moment.' : err.message; }
      send.disabled = false; send.textContent = 'Send message';
    });
  }
}
