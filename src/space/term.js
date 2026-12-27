import site from '../../content/site.json';

// The computer inside the old console: a text screen, a small file system, tools, two games and one mystery.
// It draws brightness only. The picture tube gives it colour, glow and faults.
const B = (s) => `\u0001${s}\u0000`, D = (s) => `\u0002${s}\u0000`, I = (s) => `\u0003${s}\u0000`, strip = (s) => s.replace(/[\u0000-\u0003]/g, ''), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pad = (s, n) => s + ' '.repeat(Math.max(0, n - strip(s).length));
const W = 1024, H = 768, MX = 46, MY = 40;

// what the scanner sees at each stop. Real places carry real numbers.
const SCAN = [
  ['EARTH, NIGHT SIDE', 'planet', ['Below you: Dhaka, 23.81 N 90.41 E', 'Radius 6,371 km. Gravity 9.81 m/s2', 'One of the largest cities on Earth is under those lights.']],
  ['THE RING SHIP', 'vessel', ['Registry: none on file', 'The ring turns to make gravity for the crew.', 'Hull scan: 1 heartbeat. It is yours.']],
  ['THE MOON', 'moon', ['Radius 1,737 km. Gravity 1.62 m/s2', 'Moves 3.8 cm further from Earth every year.', 'Last human footprints so far: December 1972.']],
  ['WORMHOLE', 'anomaly', ['A shortcut between two places far apart.', 'Allowed by the equations. Never seen in nature.', 'Length through the middle: shorter than it should be.']],
  ['RINGED GIANT', 'planet, uncharted', ['Rings of ice and rock, 60 metres thick', 'Hydrogen and helium all the way down', 'Listening posts here answer to RoktoNet.']],
  ['INSIDE THE RINGS', 'ice field', ['Most pieces are smaller than a football.', 'Relative speed between neighbours: a slow walk']],
  ['NIGHT SIDE OF THE GIANT', 'storm', ['Lightning stronger than anything on Earth', 'The flashes light the clouds from below.']],
  ['ICE MOON', 'moon', ['Modelled on Enceladus. Radius 252 km', 'Jets of water ice leave from cracks near the pole.', 'There is a warm ocean under the ice.']],
  ['COMET', 'comet', ['The blue tail is gas. The pale tail is dust.', 'Both point away from the star, not backwards.', 'Type COMET to call another one.']],
  ['VOLCANIC MOON', 'moon', ['Modelled on Io. Radius 1,822 km', 'More than 400 active volcanoes', 'Do not land on anything orange.']],
  ['ASTEROID FIELD', 'debris', ['A probe is drifting in here.', 'Its beacon blinks twice, then waits.', 'It sends one word again and again. Try DECODE.']],
  ['ECLIPSE', 'alignment', ['A planet is standing exactly in front of its star.', 'The red ring is every sunset on that world at once.']],
  ['THE STAR', 'star, type K', ['Surface about 4,900 K, cooler than our Sun', 'Dark spots are cooler still, but would outshine the Moon.', 'Look at it only through this screen.']],
  ['LINE OF MOONS', 'moons', ['Europa, Ganymede, Callisto, Iapetus, Titan', 'Ganymede is bigger than the planet Mercury.', 'Titan has rain, rivers and seas. None of it is water.']],
  ['OCEAN WORLD', 'planet, uncharted', ['No land. The sea is about 90 km deep.', 'Meteors tonight. Make a wish.']],
  ['EVENT HORIZON AHEAD', 'black hole', ['No light has come back from inside.', 'The bright band is gas, seen bent around the hole.']],
  ['CLOSE ORBIT', 'black hole', ['The far side of the disk is visible over the top.', 'Light had to bend around the hole to reach you.']],
  ['THE EDGE', 'black hole', ['One hour here is about 77 minutes in Dhaka.', 'Past the edge there is no signal back. Say hello first.']],
];
const PAGES = ['home', 'work', 'about', 'blog', 'interests', 'contact'];
// The files on the machine are written from the same content as the rest of the site.
const plain = (s) => s.replace(/ ?[—–] ?/g, ', ').replace(/→/g, 'to').replace(/−/g, '-').replace(/ · /g, ', ').replace(/[^\x01-\x7e]/g, ' ').replace(/ {2,}/g, ' ');
const FILES = {
  'about.txt': [plain(site.meta.description), plain(site.about[0])],
  'skills.txt': site.skills.map((s) => plain(`${s.title}: ${s.items.join(', ')}`)),
  'education.txt': site.education.flatMap((e) => [plain(e.degree), `  ${plain(e.school)}, ${plain(e.years)}`]),
  'experience.txt': site.experience.flatMap((e) => [plain(e.role), `  ${plain(e.place)}, ${plain(e.years)}`]),
  ...Object.fromEntries(site.projects.map((p) => [`${p.id}.txt`, [B(plain(p.title)), plain(p.card), ...(p.kv ?? []).map(([v, l]) => plain(`${v} ${l}`)), D(plain(p.stack))]])),
  'readme.old': ['This console was pulled from a decommissioned weather satellite.', 'Known faults: the picture jumps. Hitting the case helps (HIT).', 'If the red button is lit, leave it alone.'],
};
const LOGS = [
  ['01', 'Somebody left the tea on again. Still warm. Nobody has been aboard for nine years.'],
  ['02', 'The probe in the asteroid field keeps repeating itself. I wrote the word down: KEYHOLE.'],
  ['03', 'Landed by hand today. The computer clapped. I did not know it could do that.'],
  ['04', 'Found a station at 90.41 on the dial. It plays the same three notes, then waits for an answer.'],
  ['05', 'Pressed the button. Nothing happened. That worries me more.'],
  ['06', 'The worm on deck three has eaten twelve lights. We are calling it a crew member.'],
];
const MSG = 'THE DOOR IS WHERE THE LIGHT CANNOT LEAVE', HELP = {
  Explore: [['scan', 'read what is outside'], ['fly <page>', 'fly through a wormhole'], ['map', 'open the star map'], ['comet', 'call a comet'], ['drift', 'clear the sky'], ['time', 'clocks, here and in Dhaka']],
  Portfolio: [['projects', 'what I am building'], ['ls, cat <file>', 'read the files'], ['whoami', 'who runs this'], ['hire', 'the short way']],
  Machine: [['status', 'ship systems'], ['color, bright', 'the picture tube'], ['degauss, hit', 'fix the picture'], ['lights, sound', 'the cabin'], ['clear, history, reboot', '']],
  Signals: [['tune', 'turn the radio dial'], ['decode', 'work on the message'], ['log', 'pages you have found']],
  Games: [['lander', 'land on the Moon'], ['worm', 'eat the lights']],
};

export class Term {
  constructor(host) {
    this.h = host; this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.g = this.cv.getContext('2d'); this.lines = []; this.queue = []; this.input = ''; this.caret = 0; this.hist = []; this.hi = 0; this.t = 0; this.off = 0; this.dirty = 12; this.app = null; this.on = false; this.warm = 0; this.alarm = 0; this.tilt = 0; this.freq = 97.2; this.sig = 0; this.next = 26; this.found = new Set(); this.steps = [];
    try { (JSON.parse(localStorage.getItem('space-logs') || '[]')).forEach((x) => this.found.add(x)); } catch {}
    this.size(64);
  }
  size(cols) { this.cols = cols; this.cw = (W - MX * 2) / cols; this.fs = this.cw / 0.4; this.lh = this.fs * 0.80; this.rows = Math.floor((H - MY * 2) / this.lh); this.font = `${this.fs}px VT323, monospace`; this.dirty = 12; }
  // ---------- output ----------
  wrap(s) { const o = []; let line = '', n = 0, at = ''; const ind = (strip(s).match(/^ */) || [''])[0].length; for (const w of s.split(/( )/)) { const l = strip(w).length; if (n + l > this.cols && n > ind) { o.push(line + (at ? '\u0000' : '')); line = ' '.repeat(ind) + at; n = ind; if (w === ' ') continue; } line += w; n += l; for (const ch of w) if (ch < '\u0004') at = ch === '\u0000' ? '' : ch; } o.push(line); return o; }
  say(...a) { for (const s of a.flat()) for (const l of this.wrap(String(s))) this.queue.push(l); this.h.read?.(a.flat().map((x) => strip(String(x))).join('. ')); }
  flush() { while (this.queue.length) this.lines.push({ s: this.queue.shift(), n: 1e9 }); this.trim(); }
  trim() { if (this.lines.length > 400) this.lines.splice(0, this.lines.length - 400); this.off = 0; this.dirty = 12; }
  later(s, f) { this.steps.push({ t: this.t + s, f }); }
  unlock(n) { if (this.found.has(n)) return; this.found.add(n); try { localStorage.setItem('space-logs', JSON.stringify([...this.found])); } catch {} this.h.beep('found'); this.later(0.7, () => this.say('', I(` LOG PAGE ${LOGS[n][0]} FOUND `) + D(`  ${this.found.size} of ${LOGS.length}. Type LOG to read it.`))); }
  // ---------- power ----------
  boot() {
    if (this.on) return; this.on = true; this.warm = 0; this.lines = []; this.queue = []; this.app = null; this.input = ''; this.steps = []; this.h.beep('power'); this.busy = true; const o = (s, x) => this.later(s, () => { this.say(x); this.h.beep('tick'); });
    o(1.0, B('MR-07 ORBITAL CONSOLE')); o(1.15, D('Monitor ROM, revision 4')); o(1.4, ''); o(1.6, 'Memory ........ 640 K ok'); o(1.95, 'Star tracker .. ok'); o(2.2, 'Gyros ......... ok'); o(2.45, 'Radio ......... ok, 1 unknown station'); o(2.8, 'Tea ........... warm'); o(3.1, ''); this.later(3.2, () => { this.busy = false; this.say(`Welcome aboard. Type ${B('help')} to begin.`, ''); });
  }
  skip() { if (!this.busy) return; for (const s of this.steps) s.f(); this.steps = []; this.warm = Math.max(this.warm, 1.6); this.flush(); }
  // ---------- typing ----------
  key(k, e) {
    if (!this.on) return; if (this.busy) { this.skip(); if (this.busy || k.length > 1 || k === ' ') return; } if (this.app) { this.app.key?.(k); if (k === 'Escape' || (k === 'q' && this.app)) this.quit(); this.dirty = 12; return; } this.dirty = 12; this.off = k === 'PageUp' ? clamp(this.off + 6, 0, Math.max(0, this.lines.length - this.rows + 2)) : k === 'PageDown' ? Math.max(0, this.off - 6) : 0; if (k.startsWith('Page')) return;
    if (k === 'Enter') { const c = this.input; this.input = ''; this.caret = 0; this.run(c); } else if (k === 'Backspace') { if (this.caret) { this.input = this.input.slice(0, this.caret - 1) + this.input.slice(this.caret); this.caret--; } } else if (k === 'ArrowLeft') this.caret = Math.max(0, this.caret - 1); else if (k === 'ArrowRight') this.caret = Math.min(this.input.length, this.caret + 1);
    else if (k === 'ArrowUp' || k === 'ArrowDown') { if (this.hist.length) { this.hi = clamp(this.hi + (k === 'ArrowUp' ? -1 : 1), 0, this.hist.length); this.input = this.hist[this.hi] ?? ''; this.caret = this.input.length; } } else if (k === 'Tab') this.complete(); else if (k.length === 1 && !(e?.ctrlKey || e?.metaKey)) { if (this.input.length < this.cols * 2) { this.input = this.input.slice(0, this.caret) + k + this.input.slice(this.caret); this.caret++; } } else if (k === 'l' && e?.ctrlKey) this.lines = [];
  }
  complete() { const p = this.input.split(' '), w = p.at(-1).toLowerCase(); if (!w) return; const pool = p.length === 1 ? Object.keys(this.cmds()) : p[0] === 'cat' ? Object.keys(FILES) : ['fly', 'open', 'go'].includes(p[0]) ? PAGES : p[0] === 'color' ? ['amber', 'green', 'ice', 'red'] : []; const m = pool.filter((x) => x.startsWith(w)); if (m.length === 1) { p[p.length - 1] = m[0]; this.input = p.join(' ') + ' '; } else if (m.length) this.say(D(m.join('  '))); this.caret = this.input.length; }
  run(raw) {
    this.flush(); const c = raw.trim(); this.lines.push({ s: D('> ') + B(raw.replace(/[\u0000-\u0003]/g, '')), n: 1e9 }); this.trim(); this.h.beep('enter'); if (!c) return; this.hist.push(c); this.hi = this.hist.length; const [n, ...a] = c.split(/\s+/), f = Object.hasOwn(this.cmds(), n.toLowerCase()) ? this.cmds()[n.toLowerCase()] : null;
    if (f) f(a.join(' '), a); else { this.h.beep('no'); const near = Object.keys(this.cmds()).find((x) => x.startsWith(n.toLowerCase().slice(0, 3))); this.say(`Unknown command: ${n.slice(0, 24)}`, D(near ? `Did you mean ${near}?` : 'Type help for the list.')); } this.say('');
  }
  cmds() {
    return this._c ??= {
      help: (a) => { const w = this.cols > 46 ? 24 : 15; for (const [t, r] of Object.entries(HELP)) { if (a && !t.toLowerCase().startsWith(a.toLowerCase())) continue; if (a) { this.say(I(` ${t.toUpperCase()} `)); for (const [k, v] of r) this.say(`  ${B(pad(k, w))}${D(v)}`); } else { const l = r.flatMap(([k]) => k.split(', ')).map((k) => B(k.split(' ')[0])).join('  '); if (w > 20) this.say(`${D(pad(t, 11))}${l}`); else this.say(D(t), `  ${l}`); } } this.say('', D(a ? 'Tab completes. Arrow up repeats.' : 'Try help games to see what each one does.')); },
      whoami: () => this.say(B(plain(site.profile.name)), plain(site.meta.description)),
      ls: () => this.say(Object.keys(FILES).map((x) => pad(x, 16)).join('')), dir: () => this.cmds().ls(),
      cat: (a) => { const f = a.toLowerCase().replace(/^\.\//, ''), k = Object.hasOwn(FILES, f) ? f : Object.hasOwn(FILES, `${f}.txt`) ? `${f}.txt` : null; if (k) this.say(FILES[k]); else { this.h.beep('no'); this.say(a ? `No file called ${a.slice(0, 30)}.` : 'Which file?', D('Type ls to see them.')); } }, type: (a) => this.cmds().cat(a), read: (a) => this.cmds().cat(a),
      projects: () => { for (const p of site.projects) this.say(B(plain(p.title)), D(`  cat ${p.id}`)); },
      fly: (a) => { const p = PAGES.find((x) => a && x.startsWith(a.toLowerCase())); if (!p) return this.say('Where to?', D(PAGES.join('  '))); if (this.h.page() === p) return this.say(`You are already at ${p}.`); this.say(`Course set for ${B(p)}. Hold on to the tea.`); this.h.fly(p, () => this.say(`Arrived. ${D('Type scan to look around.')}`, '')); }, open: (a) => this.cmds().fly(a), go: (a) => this.cmds().fly(a), cd: (a) => this.cmds().fly(a),
      map: () => { this.say('Opening the star map.'); this.later(0.5, () => this.h.map()); },
      scan: () => { const s = SCAN[this.h.stop()]; this.h.beep('scan'); this.say(D('Scanning ...')); this.later(0.8, () => { this.say(`${I(` ${s[0]} `)} ${D(s[1])}`, ...s[2], ''); }); },
      status: () => { const bar = (n) => `[${'#'.repeat(Math.round(n * 12))}${'.'.repeat(12 - Math.round(n * 12))}]`, j = (v) => clamp(v + (Math.random() - 0.5) * 0.06, 0, 1); for (const [n, v, s] of [['Reactor', 0.82, 'steady'], ['Oxygen', 0.94, 'good'], ['Hull', 0.61, 'rust is structural'], ['Fuel', 0.47, 'enough'], ['Signal', 0.33 + this.sig * 0.5, this.sig ? 'someone is calling' : 'quiet']]) this.say(`${pad(n, 9)}${bar(j(v))} ${D(s)}`); this.say(D(`Position: ${SCAN[this.h.stop()][0].toLowerCase()}`)); },
      time: () => { const z = (o) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', ...o }).format(new Date()); this.say(`Dhaka      ${B(z({ timeZone: 'Asia/Dhaka' }))}`, `Your clock ${z({})}`, D('Near the black hole, one hour is about 77 minutes in Dhaka.')); }, date: () => this.cmds().time(),
      comet: () => { this.h.comet(); this.h.beep('scan'); this.say('Comet called. Look out of the window.'); },
      drift: () => { this.say('Clearing the sky.'); this.later(0.5, () => this.h.sky()); }, sky: () => this.cmds().drift(),
      color: (a) => { const n = { amber: 0, green: 1, ice: 2, red: 3 }[a.toLowerCase()]; if (n === undefined && a) return this.say('Tubes in stock: amber, green, ice, red.'); this.say(`Phosphor: ${this.h.colour(n)}`); }, theme: (a) => this.cmds().color(a),
      bright: () => this.say(`Brightness: ${this.h.bright()} of 3`), degauss: () => { this.h.degauss(); this.say('Coil discharged.'); },
      hit: () => { this.h.hit(); this.say(this.tilt > 0 ? 'That fixed it.' : 'Ow.'); this.tilt = 0; }, kick: () => this.cmds().hit(),
      lights: () => this.say(this.h.lights() ? 'Cabin lights on.' : 'Cabin lights off. The rust looks better this way.'), flashlight: () => this.cmds().lights(), sound: () => this.say(`Sound ${this.h.sound() ? 'on' : 'off'}.`),
      tune: () => this.start(radio(this)), radio: () => this.cmds().tune(), lander: () => this.start(lander(this)), worm: () => this.start(worm(this)), snake: () => this.cmds().worm(), play: () => this.say('lander', 'worm'), games: () => this.cmds().play(),
      decode: (a) => {
        const k = parseInt(a, 10), shift = 7, enc = MSG.replace(/[A-Z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 65 + shift) % 26 + 65)); if (a.toUpperCase() === 'KEYHOLE') { this.say('The probe goes quiet, as if someone finally picked up.'); return this.unlock(1); }
        if (Number.isNaN(k)) return this.say('Intercepted text:', B(enc), D('Every letter was moved the same number of steps.'), D('Try decode 1, decode 2 and so on.')); const out = enc.replace(/[A-Z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 65 - (k % 26) + 52) % 26 + 65)); this.say(`Moved back ${k}:`, B(out)); if (out === MSG) { this.sig = 0; this.say(D('That reads like directions. The black hole is on the contact page.')); this.unlock(0); this.h.beep('found'); }
      },
      log: () => { if (!this.found.size) return this.say('The log is empty.', D('Pages turn up when you do things aboard: land, listen, decode, touch what you should not.')); LOGS.forEach(([n, s], i) => this.say(this.found.has(i) ? `${B(`Page ${n}`)}  ${s}` : D(`Page ${n}  missing`))); if (this.found.size === LOGS.length) this.say('', I(' CREW MEMBER '), 'You found every page. This console is yours now.'); },
      answer: () => { this.h.beep('three'); this.say(Math.abs(this.freq - 90.41) < 0.03 ? 'Three notes go out. Three come back.' : 'Three notes go out. Nobody is on this frequency.'); if (Math.abs(this.freq - 90.41) < 0.03) this.unlock(3); },
      kill: () => { this.say(this.sig ? 'Channel closed.' : 'Nothing to kill. That is a good thing.'); this.sig = 0; }, sudo: (a) => (/^hire/.test(a) ? this.cmds().hire() : this.say('You are already the most important person aboard.')),
      hire: () => { this.say('Password: ********', B('Access granted.')); this.later(1, () => this.cmds().fly(this.h.page() === 'contact' ? 'home' : 'contact')); }, neofetch: () => this.say('      .-""-.      ' + B('visitor@mr07'), '    /  .--.  \\    Machine  MR-07 orbital console', '   |  (    )  |   Tube     ' + this.h.colour(-1), '    \\  `--`  /    Memory   640 K', '      `-..-`      Uptime   since 1979'),
      echo: (a) => this.say(a || ' '), history: () => this.hist.slice(-12).forEach((x, i) => this.say(D(`${i + 1}  `) + x)), clear: () => { this.lines = []; this.queue = []; }, cls: () => this.cmds().clear(), reboot: () => { this.on = false; this.boot(); }, exit: () => { this.say('Standing up.'); this.later(0.4, () => this.h.leave()); }, quit: () => this.cmds().exit(), logout: () => this.cmds().exit(),
      tea: () => this.say('Still warm. Do not ask how.'), button: () => this.press(), rm: () => this.say('Nice try. The files are welded on.'), 'self-destruct': () => this.press(),
    };
  }
  press() { if (this.alarm > 0) return; this.alarm = 11; this.quit(); this.h.beep('alarm'); this.say('', I(' YOU PRESSED IT ')); for (let i = 10; i > 0; i -= i > 3 ? 3 : 1) this.later(10 - i + 0.6, () => { this.say(`${i} ...`); this.h.beep('alarm'); }); this.later(10.6, () => { this.alarm = 0; this.h.hit(); this.say('0', '', 'Coffee machine started.', D('The label is only there because the machine is loud.'), ''); this.unlock(4); }); }
  start(app) { this.flush(); this.app = app; this.dirty = 12; } quit() { if (!this.app) return; const a = this.app; this.app = null; if (a.end) this.say(a.end(), ''); this.dirty = 12; }
  // ---------- each frame ----------
  tick(dt) {
    if (!this.on) return false; this.t += dt; this.warm += dt; for (const s of this.steps.filter((x) => x.t <= this.t)) { this.steps.splice(this.steps.indexOf(s), 1); s.f(); } if (this.alarm > 0) this.alarm = Math.max(0, this.alarm - dt * 0.98);
    if (!this.busy) { this.next -= dt; if (this.next < 0) { this.next = 70 + Math.random() * 60; if (Math.random() < 0.55 && !this.sig && !this.found.has(0)) { this.sig = 1; this.h.beep('signal'); this.say('', I(' INCOMING SIGNAL ') + D('  type decode, or kill to close the channel'), ''); } else { this.tilt = 1; this.h.beep('buzz'); } } }
    let cps = 900 * dt; while (cps > 0 && (this.queue.length || (this.lines.at(-1)?.n ?? 1e9) < 1e8)) { let l = this.lines.at(-1); if (!l || l.n >= 1e8) { if (!this.queue.length) break; l = { s: this.queue.shift(), n: 0 }; this.lines.push(l); this.trim(); } const len = strip(l.s).length, k = Math.min(cps, len - l.n); l.n += k; cps -= Math.max(k, 4); if (l.n >= len) l.n = 1e9; this.dirty = 12; }
    if (this.app) { this.app.tick?.(dt); this.dirty = 12; } const bl = Math.floor(this.t * 2.2) % 2; if (bl !== this.bl) { this.bl = bl; this.dirty = Math.max(this.dirty, 8); } if (this.dirty <= 0) return false; this.dirty--; this.draw(); return true;
  }
  row(s, y, n = 1e9) {
    const { g } = this; let x = MX, a = 0.80, inv = false, seg = ''; g.letterSpacing = '0.02px'; const put = () => { if (!seg) return; const w = seg.length * this.cw; if (inv) { g.fillStyle = 'rgba(255,255,255,.86)'; g.fillRect(x - 2, y - this.fs * 0.60, w + 2, this.lh * 0.92); g.fillStyle = '#000'; } else g.fillStyle = `rgba(255,255,255,${a})`; g.fillText(seg, x, y); x += w; seg = ''; };
    for (const c of s) { if (c < '\u0004') { put(); a = c === '\u0001' ? 1 : c === '\u0002' ? 0.46 : 0.80; inv = c === '\u0003'; continue; } if (n-- <= 0) break; seg += c; } put();
  }
  draw() {
    const { g } = this; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, W, H); g.font = this.font; g.textBaseline = 'alphabetic'; const y0 = MY + this.fs * 0.66; if (this.app) { this.app.draw(g, this); return; }
    const inp = this.wrap(`${'> '}${this.input} `), rows = this.rows - (this.busy ? 0 : inp.length), end = this.lines.length - this.off, st = Math.max(0, end - rows); let y = y0; for (let i = st; i < end; i++) { this.row(this.lines[i].s, y, this.lines[i].n); y += this.lh; } if (this.busy || this.off) { if (this.off) this.row(I(' PG- to go down '), MY + this.fs * 0.66 + (this.rows - 1) * this.lh); return; }
    inp.forEach((l, i) => this.row(i ? l : D('> ') + B(l.slice(2)), y + i * this.lh)); if (this.bl) { let c = this.caret + 2, r = 0; while (r < inp.length - 1 && c >= inp[r].length + 1) { c -= inp[r].length + 1; r++; } g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(MX + c * this.cw, y + r * this.lh - this.fs * 0.56, this.cw * 0.9, this.fs * 0.62); }
  }
}

// ---------- games and tools ----------
const mid = (g, s, y, a = 0.9) => { const w = g.measureText(s).width, k = Math.min(1, (W - 130) / w); g.save(); g.translate(W / 2, y); g.scale(k, k); g.textAlign = 'center'; g.fillStyle = `rgba(255,255,255,${a})`; g.fillText(s, 0, 0); g.restore(); };
function radio(T) {
  const st = [[88.0, 'static, and under it more static'], [90.41, 'three notes, then silence. Leave the dial here and type ANSWER'], [94.7, 'a weather report for a planet with no weather'], [101.3, 'someone reading long lists of blood groups'], [104.2, 'an organ, very far away'], [107.1, 'your own voice, two seconds late']]; const hold = {};
  const near = () => st.reduce((a, b) => (Math.abs(b[0] - T.freq) < Math.abs(a[0] - T.freq) ? b : a));
  return { key(k) { const s = k === 'ArrowLeft' ? -0.1 : k === 'ArrowRight' ? 0.1 : k === 'ArrowDown' ? -0.01 : k === 'ArrowUp' ? 0.01 : 0; if (s) { T.freq = clamp(Math.round((T.freq + s) * 100) / 100, 87.5, 108); T.h.beep('dial'); } if (k === 'Enter') T.quit(); }, tick() {}, end: () => `Dial left at ${T.freq.toFixed(2)}.`,
    draw(g, t) { mid(g, 'RADIO', 90); g.font = `${t.fs * 2.6}px VT323, monospace`; mid(g, T.freq.toFixed(2), 230, 1); g.font = t.font; const n = near(), d = Math.abs(n[0] - T.freq), k = Math.exp(-d * d * 60); g.fillStyle = 'rgba(255,255,255,.7)'; for (let f = 87; f <= 108.01; f += 0.5) { const x = 90 + (f - 87) / 21 * (W - 180); g.fillRect(x, 300, 3, f % 1 ? 14 : 26); } g.fillStyle = '#fff'; g.fillRect(90 + (T.freq - 87) / 21 * (W - 180) - 2, 284, 6, 64);
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 200; i++) { const x = 90 + i / 200 * (W - 180), v = Math.sin(i * 0.16 + t.t * 9) * Math.sin(i * 0.031 + t.t * 2) * k + (Math.random() - 0.5) * (1.1 - k); g[i ? 'lineTo' : 'moveTo'](x, 460 + v * 58); } g.stroke(); const words = d < 0.03 ? n[1] : d < 0.35 ? 'something is close' : 'static'; const l = t.wrap(words); l.forEach((s, i) => mid(g, s, 590 + i * t.lh, d < 0.03 ? 1 : 0.6)); mid(g, 'left and right: coarse   up and down: fine   Esc: back', H - 50, 0.5); } };
}
function lander(T) {
  const N = 40, gy = []; let s = Math.floor(Math.random() * 1e6) + 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const px = 8 + Math.floor(rnd() * 24); for (let i = 0; i <= N; i++) gy.push(640 - 90 * rnd() - 40 * Math.sin(i * 0.5 + rnd())); for (let i = px; i <= px + 3; i++) gy[i] = 648; const S = { x: 150, y: 110, vx: 38, vy: 0, a: 0, f: 100, st: 0, th: 0 }, down = {}; const stars = Array.from({ length: 60 }, () => [rnd() * W, 60 + rnd() * 420]);
  const ground = (x) => { const q = clamp(x / W * N, 0, N - 0.001), i = Math.floor(q); return gy[i] + (gy[i + 1] - gy[i]) * (q - i); };
  return { key(k) { if (S.st) { if (k === 'Enter' || k === ' ') T.start(lander(T)); return; } down[k] = T.t + 0.16; if (k === 'ArrowLeft' || k === 'a') S.a = Math.max(-1.2, S.a - 0.12); if (k === 'ArrowRight' || k === 'd') S.a = Math.min(1.2, S.a + 0.12); }, end: () => 'Back to the console.',
    tick(dt) { if (S.st) return; dt = Math.min(dt, 0.05); const h = T.h.held?.() ?? {}, on = ((down.ArrowUp ?? 0) > T.t || (down[' '] ?? 0) > T.t || (down.w ?? 0) > T.t || h.ArrowUp || h[' '] || h.w) && S.f > 0; if (h.ArrowLeft) S.a = Math.max(-1.2, S.a - dt * 1.6); if (h.ArrowRight) S.a = Math.min(1.2, S.a + dt * 1.6); S.th = on ? 1 : 0; S.vy += 16.2 * dt; if (on) { S.vx += Math.sin(S.a) * 46 * dt; S.vy -= Math.cos(S.a) * 46 * dt; S.f = Math.max(0, S.f - dt * 9); T.h.beep('thrust'); } S.x += S.vx * dt; S.y += S.vy * dt; if (S.x < 10 || S.x > W - 10) { S.vx *= -0.5; S.x = clamp(S.x, 10, W - 10); }
      if (S.y + 16 >= ground(S.x)) { const p = S.x / W * N; S.ok = p > px && p < px + 3 && Math.abs(S.vy) < 26 && Math.abs(S.vx) < 16 && Math.abs(S.a) < 0.3; S.st = 1; S.y = ground(S.x) - 16; T.h.beep(S.ok ? 'found' : 'crash'); if (S.ok) T.unlock(2); else T.h.hit(); } },
    draw(g, t) { g.fillStyle = 'rgba(255,255,255,.5)'; stars.forEach(([x, y]) => g.fillRect(x, y, 3, 3)); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); gy.forEach((y, i) => g[i ? 'lineTo' : 'moveTo'](i / N * W, y)); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(px / N * W, 648); g.lineTo((px + 3) / N * W, 648); g.stroke(); g.lineWidth = 3; g.save(); g.translate(S.x, S.y); g.rotate(S.a); if (!S.st || S.ok) { g.beginPath(); g.moveTo(-9, 2); g.lineTo(-9, -9); g.lineTo(-4, -15); g.lineTo(4, -15); g.lineTo(9, -9); g.lineTo(9, 2); g.closePath(); g.moveTo(-8, 2); g.lineTo(-14, 16); g.moveTo(8, 2); g.lineTo(14, 16); g.stroke(); if (S.th) { g.beginPath(); g.moveTo(-5, 4); g.lineTo(0, 18 + Math.random() * 18); g.lineTo(5, 4); g.stroke(); } } else for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 10 + (i % 5) * 9; g.fillRect(Math.cos(a) * r, -Math.abs(Math.sin(a)) * r, 5, 5); } g.restore();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(`FUEL ${String(Math.ceil(S.f)).padStart(3)}  DOWN ${String(Math.round(S.vy / 2)).padStart(3)}  SIDE ${String(Math.round(S.vx / 2)).padStart(3)}`, MX, 74); if (S.st) { mid(g, S.ok ? 'LANDED' : 'THE MOON WINS', 330, 1); mid(g, 'Enter: again   Esc: back', 330 + t.lh, 0.6); } else mid(g, 'arrows turn, up or space burns, Esc leaves', H - 34, 0.45); } };
}
function worm(T) {
  const C = 32, R = 20, cs = 27, ox = (W - C * cs) / 2, oy = 104; let b = [[8, 10], [7, 10], [6, 10]], d = [1, 0], q = [], f, ac = 0, dead = false; const put = () => { do f = [Math.floor(Math.random() * C), Math.floor(Math.random() * R)]; while (b.some((p) => p[0] === f[0] && p[1] === f[1])); }; put();
  return { key(k) { if (dead) { if (k === 'Enter' || k === ' ') T.start(worm(T)); return; } const n = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[k]; if (n) { const l = q.at(-1) ?? d; if (n[0] !== -l[0] || n[1] !== -l[1]) q.push(n); } }, end: () => `The worm ate ${b.length - 3} lights.`,
    tick(dt) { if (dead) return; ac += dt; const sp = Math.max(0.06, 0.14 - b.length * 0.002); while (ac > sp) { ac -= sp; d = q.shift() ?? d; const h = [(b[0][0] + d[0] + C) % C, (b[0][1] + d[1] + R) % R]; if (b.some((p) => p[0] === h[0] && p[1] === h[1])) { dead = true; T.h.beep('crash'); return; } b.unshift(h); if (h[0] === f[0] && h[1] === f[1]) { T.h.beep('tick'); if (b.length - 3 >= 12) T.unlock(5); put(); } else b.pop(); } },
    draw(g, t) { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(`WORM  ${b.length - 3} LIGHTS`, MX, 78); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(ox - 4, oy - 4, C * cs + 8, R * cs + 8); b.forEach((p, i) => { g.fillStyle = `rgba(255,255,255,${i ? 0.75 : 1})`; g.fillRect(ox + p[0] * cs + 2, oy + p[1] * cs + 2, cs - 4, cs - 4); }); if (Math.floor(t.t * 5) % 3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ox + (f[0] + 0.5) * cs, oy + (f[1] + 0.5) * cs, 9, 0, 7); g.fill(); } if (dead) { mid(g, 'IT ATE ITSELF', 340, 1); mid(g, 'Enter: again   Esc: back', 340 + t.lh, 0.6); } else mid(g, 'arrows steer, Esc leaves', H - 24, 0.45); } };
}
