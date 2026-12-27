// Turns content/site.json into the HTML of the site. The build uses it to write every page, and
// the local editor uses the same code, so what you edit is exactly what visitors get.
// With `edit` on, every text carries data-e="path.in.the.json".
export const PAGES = ['home', 'work', 'about', 'blog', 'interests', 'contact'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (h) => (/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(h ?? '') ? esc(h) : '#');
const out = (h) => (/^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : '');
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function render(d, edit = false) {
  const e = (path) => (edit ? ` data-e="${path}"` : ''), t = (tag, text, path, attr = '') => (text || edit ? `<${tag}${attr}${e(path)}>${esc(text)}</${tag}>` : '');
  const project = (id) => d.projects.findIndex((p) => p.id === id), post = (id) => d.posts.findIndex((p) => p.slug === id);
  const open = (href, label, cls = 'open') => `<a class="${cls}" href="${href}" data-open>${label}</a>`;

  const card = (c, at) => {
    const h = c.page ? 'h1' : 'h2', head = () => t(h, c.title, `${at}.title`, c.page ? ' class="page"' : ''), text = () => t('p', c.text, `${at}.text`);
    switch (c.type) {
      case 'hero': return `<div class="card l">${t('h1', c.title, `${at}.title`)}<p class="ident" aria-hidden="true"><span id="ident">${esc(d.profile.identities[0])}</span></p>${text()}<div class="btns">${c.buttons.map((b, i) => `<a class="btn${b.main ? ' go' : ''}" href="/${b.go === 'home' ? '' : b.go}" data-p="${b.go}"${e(`${at}.buttons.${i}.label`)}>${esc(b.label)}</a>`).join('')}</div></div>`;
      case 'stats': return `<div class="card"><ul class="facts">${c.items.map((s, i) => `<li>${t('b', s.value, `${at}.items.${i}.value`)}${t('span', s.label, `${at}.items.${i}.label`)}</li>`).join('')}</ul></div>`;
      case 'project': { const i = project(c.ref), p = d.projects[i]; if (!p) return ''; const a = `projects.${i}`; return `<article class="card tap"><h2><a href="/work/${p.id}" data-open${e(`${a}.title`)}>${esc(p.title)}</a></h2>${t('p', p.card, `${a}.card`)}${p.big ? `<p class="big">${t('b', p.big[0], `${a}.big.0`)}${t('span', p.big[1], `${a}.big.1`)}</p>` : ''}</article>`; }
      case 'post': { const i = post(c.ref), p = d.posts[i]; if (!p) return ''; return `<article class="card tap${c.wide ? '' : ' sm'}"><h2><a href="/blog/${p.slug}" data-open${e(`posts.${i}.title`)}>${esc(p.title)}</a></h2><p>${[p.status, `${p.minutes} minutes`, p.topic].filter(Boolean).map(esc).join(', ')}</p></article>`; }
      case 'about': return `<div class="card l sm"><h1 class="page"${e(`${at}.title`)}>${esc(c.title)}</h1>${text()}<div class="btns">${open('/about/me', 'Read more', 'btn go')}<a class="btn" href="${safe(d.profile.resume)}" download>Download CV</a></div></div>`;
      case 'photos': return `<button class="card photo" id="photo" aria-label="Show the next photo"><img src="${safe(d.profile.photos[0])}" alt="${esc(d.profile.name)}" width="300" height="320" decoding="async"></button>`;
      case 'path': return `<div class="card l sm">${head()}<ul class="rows">${d.education.map((x, i) => `<li>${open(`/about/${slug(x.degree)}`, `<b${e(`education.${i}.degree`)}>${esc(x.degree)}</b>`)}<span>${esc([x.school.split(' · ')[0], x.years + (x.flag ? ` (${x.flag.toLowerCase()})` : '')].join(', '))}</span></li>`).join('')}${d.experience.map((x, i) => `<li>${open(`/about/${slug(x.role)}`, `<b${e(`experience.${i}.role`)}>${esc(x.role)}</b>`)}<span>${esc(`${x.place.split(',')[0]}, ${x.years}`)}</span></li>`).join('')}</ul></div>`;
      case 'skills': return `<div class="card">${head()}<ul class="skills">${d.skills.map((s, i) => `<li>${open(`/about/${slug(s.title)}`, `<b${e(`skills.${i}.title`)}>${esc(s.title)}</b>`)}<span>${esc(s.items.slice(0, 4).join(', '))}</span></li>`).join('')}</ul></div>`;
      case 'interests': return `<div class="card l sm"><ul class="worlds">${d.interests.slice(c.from, c.to).map((x, i) => `<li${e(`interests.${c.from + i}.title`)}>${esc(x.title)}</li>`).join('')}</ul></div>`;
      case 'contact': return `<div class="card l sm"><h1 class="page"${e(`${at}.title`)}>${esc(c.title)}</h1>${text()}<p class="mail"><a href="mailto:${esc(d.profile.email)}">${esc(d.profile.email)}</a></p><div class="btns"><button class="btn go say">Write a message</button><button class="btn copy" data-copy="${esc(d.profile.email)}">Copy email</button></div></div>`;
      case 'time': return `<div class="card l sm">${head()}${text()}<p class="now">Dhaka time <b class="clock"></b></p></div>`;
      case 'hello': return `<div class="card l sm">${head()}${text()}<div class="btns"><button class="btn go say">Write a message</button><a class="btn" href="/" data-p="home">Fly home</a></div><ul class="links">${d.profile.links.map((l) => `<li><a href="${safe(l.href)}"${out(l.href)}>${esc(l.label)}</a></li>`).join('')}</ul></div>`;
      default: return `<div class="card l sm">${head()}${text()}</div>`;
    }
  };

  const paras = (list, path) => list.map((x, i) => t('p', x, `${path}.${i}`)).join('');
  const kv = (list, path) => (list?.length ? `<ul class="facts">${list.map(([v, l], i) => `<li>${t('b', v, `${path}.${i}.0`)}${t('span', l, `${path}.${i}.1`)}</li>`).join('')}</ul>` : '');
  const cover = (src, alt) => (src ? `<img class="cover" src="${safe(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : '');
  const file = (path, title, html, text = '') => ({ path, title, html, text });
  const sec = (h, body) => (body ? `<section><h3>${h}</h3>${body}</section>` : '');

  const files = [
    ...d.projects.map((p, i) => { const a = `projects.${i}`; return file(`work/${p.id}`, p.title, `${cover(p.cover, p.title)}${t('h2', p.title, `${a}.title`)}${t('p', p.sub, `${a}.sub`, ' class="lead"')}<p class="meta">${[p.role, p.year, p.chip].filter(Boolean).map(esc).join(', ')}</p>${p.links?.length ? `<div class="btns">${p.links.map((l, j) => `<a class="btn${j ? '' : ' go'}" href="${safe(l.href)}"${out(l.href)}>${esc(l.label)}</a>`).join('')}</div>` : ''}${kv(p.kv, `${a}.kv`)}${sec('The problem', t('p', p.problem, `${a}.problem`))}${sec('Approach', t('p', p.approach, `${a}.approach`))}${sec('Detail', `<ul class="dots">${(p.bullets ?? []).map((b, j) => t('li', b, `${a}.bullets.${j}`)).join('')}</ul>`)}${sec('Built with', t('p', p.stack, `${a}.stack`))}`, p.sub); }),
    ...d.posts.map((p, i) => file(`blog/${p.slug}`, p.title, `${cover(p.cover, p.title)}${t('h2', p.title, `posts.${i}.title`)}<p class="meta">${[p.status, `${p.minutes} minutes`, p.topic].filter(Boolean).map(esc).join(', ')}</p>${p.body?.length ? paras(p.body, `posts.${i}.body`) : t('p', p.excerpt, `posts.${i}.excerpt`)}`, p.excerpt)),
    file('about/me', `About ${d.profile.name}`, `<h2>${esc(d.profile.name)}</h2><p class="lead">${d.profile.identities.map(esc).join(', ')}</p>${paras(d.about, 'about')}<div class="btns"><a class="btn go" href="/contact" data-p="contact">Work with me</a><a class="btn" href="${safe(d.profile.resume)}" download>Download CV</a></div>`),
    ...d.education.map((x, i) => file(`about/${slug(x.degree)}`, x.degree, `${cover(x.certificate, `${x.degree} certificate`)}${t('h2', x.degree, `education.${i}.degree`)}${t('p', x.school, `education.${i}.school`, ' class="lead"')}<p class="meta">${[x.years, x.flag, x.result].filter(Boolean).map(esc).join(', ')}</p>${t('p', x.description, `education.${i}.description`)}${t('p', x.note, `education.${i}.note`)}`)),
    ...d.experience.map((x, i) => file(`about/${slug(x.role)}`, x.role, `${t('h2', x.role, `experience.${i}.role`)}${t('p', x.place, `experience.${i}.place`, ' class="lead"')}${t('p', x.years, `experience.${i}.years`, ' class="meta"')}${t('p', x.text, `experience.${i}.text`)}`)),
    ...d.skills.map((x, i) => file(`about/${slug(x.title)}`, x.title, `${t('h2', x.title, `skills.${i}.title`)}<ul class="dots">${x.items.map((y, j) => t('li', y, `skills.${i}.items.${j}`)).join('')}</ul>${sec('Where I used it', `<ul class="dots">${x.usedIn.map((y) => { const p = d.projects.find((q) => y.startsWith(q.title) || q.title.endsWith(y)); return `<li>${p ? open(`/work/${p.id}`, esc(y), '') : esc(y)}</li>`; }).join('')}</ul>`)}`)),
  ];

  const stops = d.stops.map((s, i) => ` <section class="stop ${s.layout}" data-page="${s.page}" aria-label="${esc(s.label)}">${s.cards.map((c, j) => card(c, `stops.${i}.cards.${j}`)).join('')}</section>`).join('\n');
  const nav = PAGES.map((p) => `<a href="/${p === 'home' ? '' : p}" data-p="${p}">${p[0].toUpperCase()}${p.slice(1)}</a>`).join('');
  return { stops, nav, files };
}

// every address of the site, with the title and description search engines see
export function routes(d) {
  const { meta } = d, name = meta.title, short = (s) => (s.length > 155 ? `${s.slice(0, 152).replace(/\s+\S*$/, '')}...` : s);
  return [
    ...PAGES.map((p) => ({ path: p === 'home' ? '' : p, title: meta.titles[p] ? `${meta.titles[p]} | ${name}` : name, text: p === 'home' ? meta.description : short(d.stops.find((s) => s.page === p)?.cards.map((c) => c.text ?? d.projects.find((x) => x.id === c.ref)?.card).filter(Boolean).join(' ') || meta.description) })),
    ...render(d).files.map((f) => ({ path: f.path, title: `${f.title} | ${name}`, text: short(f.text || `${f.title}. ${meta.description}`), html: f.html })),
  ];
}
export function headTags(d, r) {
  const u = `${d.meta.url}/${r.path}`; return `<title>${esc(r.title)}</title>\n<meta name="description" content="${esc(r.text)}">\n${r.lost ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${u}">`}\n<meta property="og:type" content="website">\n<meta property="og:title" content="${esc(r.title)}">\n<meta property="og:description" content="${esc(r.text)}">\n<meta property="og:url" content="${u}">\n<meta property="og:image" content="${d.meta.url}/og.jpg">\n<meta name="twitter:card" content="summary_large_image">`;
}
