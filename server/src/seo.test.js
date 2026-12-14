import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlConMeta, sitemapXml } from './seo.js';

const html = `<title>Viejo</title>
    <meta
      name="description"
      content="vieja"
    />
    <meta property="og:title" content="Viejo" />
    <meta property="og:description" content="vieja" />`;

test('htmlConMeta pone título, descripción y canónica de la página', () => {
  const r = htmlConMeta(html, '/cargas/cali-san-gil');
  assert.match(r, /<title>Carga Cali – San Gil · Descargo &amp; Cargo<\/title>/);
  assert.match(r, /<link rel="canonical" href="https:\/\/descargoycargo.com\/cargas\/cali-san-gil" \/>/);
  assert.match(r, /content="Cargas de Cali a San Gil/);
  assert.match(r, /og:title" content="Carga Cali/);
  assert.doesNotMatch(r, /vieja/);
});

test('htmlConMeta no toca otras rutas', () => {
  assert.equal(htmlConMeta(html, '/'), html);
});

test('sitemap incluye la portada y las páginas', () => {
  const x = sitemapXml();
  assert.match(x, /<loc>https:\/\/descargoycargo.com\/<\/loc>/);
  assert.match(x, /<loc>https:\/\/descargoycargo.com\/calculadora-sicetac<\/loc>/);
  assert.match(x, /<loc>https:\/\/descargoycargo.com\/cargas\/cali-san-gil<\/loc>/);
});
