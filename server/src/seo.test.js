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
  const r = htmlConMeta(html, '/calculadora-sicetac');
  assert.match(r, /<title>Calculadora SICE-TAC gratis · Descargo &amp; Cargo<\/title>/);
  assert.match(r, /<link rel="canonical" href="https:\/\/descargoycargo.com\/calculadora-sicetac" \/>/);
  assert.match(r, /content="Calcula gratis la referencia/);
  assert.match(r, /og:title" content="Calculadora SICE-TAC/);
  assert.doesNotMatch(r, /vieja/);
});

test('htmlConMeta no toca otras rutas', () => {
  assert.equal(htmlConMeta(html, '/'), html);
});

test('sitemap incluye la portada y la calculadora', () => {
  const x = sitemapXml();
  assert.match(x, /<loc>https:\/\/descargoycargo.com\/<\/loc>/);
  assert.match(x, /<loc>https:\/\/descargoycargo.com\/calculadora-sicetac<\/loc>/);
});
