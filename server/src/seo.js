import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Páginas con URL propia para Google. La lista vive en el front
// (app/src/data/paginasSeo.json) y aquí se usa para darle a cada una su
// título y descripción en el HTML inicial, y para armar el sitemap.
const dirname = path.dirname(fileURLToPath(import.meta.url));
export const PAGINAS_SEO = JSON.parse(
  fs.readFileSync(path.join(dirname, '../../app/src/data/paginasSeo.json'), 'utf8')
);

export const SITIO = 'https://descargoycargo.com';

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Cambia título, descripción y og:* del index.html del build, y agrega la URL canónica.
export function htmlConMeta(html, url) {
  const pagina = PAGINAS_SEO[url];
  if (!pagina) return html;
  const titulo = escapar(pagina.titulo);
  const descripcion = escapar(pagina.descripcion);
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${titulo}</title>\n    <link rel="canonical" href="${SITIO}${url}" />`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${descripcion}"`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, `$1${titulo}"`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${descripcion}"`);
}

export function sitemapXml() {
  const urls = ['/', ...Object.keys(PAGINAS_SEO)]
    .map((u) => `  <url><loc>${SITIO}${u}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
