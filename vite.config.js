import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { render, routes, headTags } from './src/render.js';

const read = () => JSON.parse(readFileSync(new URL('./content/site.json', import.meta.url), 'utf8'));
const LOST = { path: '404', title: 'Adrift', text: 'There is no page at this address.', lost: true };

function fill(html, data, route) {
  const { stops, nav } = render(data);
  const parts = { head: headTags(data, route), nav, stops, file: route.html ? `<article id="files" class="scroll">${route.html}</article>` : '' };
  return html.replace(/<!--(head|nav|stops|file)-->/g, (_, k) => parts[k]);
}

// Every address becomes its own finished HTML file, so search engines and link previews see real text.
function pages() {
  return {
    name: 'pages', enforce: 'post',
    configureServer(server) {
      server.watcher.add('content');
      server.middlewares.use(async (req, res, next) => {
        const path = decodeURI(req.url.split('?')[0]).replace(/^\/|\/$/g, '');
        if (!req.headers.accept?.includes('text/html') || /\.\w+$|^(@|src\/|node_modules\/)/.test(path)) return next();
        try {
          const data = read(), route = routes(data).find((r) => r.path === path) ?? LOST;
          const html = await server.transformIndexHtml('/index.html', readFileSync('index.html', 'utf8'));
          res.statusCode = route.lost ? 404 : 200; res.setHeader('Content-Type', 'text/html'); res.end(fill(html, data, route));
        } catch (e) { next(e); }
      });
    },
    generateBundle(_, bundle) {
      const data = read(), html = bundle['index.html'].source, all = routes(data), emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      for (const r of [...all, LOST]) if (r.path) emit(`${r.path}.html`, fill(html, data, r));
      bundle['index.html'].source = fill(html, data, all[0]);
      emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((r) => `<url><loc>${data.meta.url}/${r.path}</loc></url>`).join('\n')}\n</urlset>\n`);
      emit('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${data.meta.url}/sitemap.xml\n`);
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [pages()],
  build: { target: 'es2022', chunkSizeWarningLimit: 800, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
