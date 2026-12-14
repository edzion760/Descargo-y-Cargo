import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { authRouter } from './routes/auth.js';
import { cargasRouter } from './routes/cargas.js';
import { membresiasRouter } from './routes/membresias.js';
import { webhooksRouter } from './routes/webhooks.js';
import { geoRouter } from './routes/geo.js';
import { noticiasRouter } from './routes/noticias.js';
import { pushRouter } from './routes/push.js';
import { rndcRouter } from './routes/rndc.js';
import { prospectosRouter } from './routes/prospectos.js';
import { adminRouter } from './routes/admin.js';
import { viajesRouter } from './routes/viajes.js';
import { climaRouter } from './routes/clima.js';
import { revisarClimaEnRutas } from './alertasClima.js';
import { avisarCargasSinInteres } from './avisoSinInteres.js';
import { recordarCargasDisponibles } from './recordatorioCarga.js';
import { PAGINAS_SEO, htmlConMeta, sitemapXml } from './seo.js';

const app = express();

// Detrás del Cloudflare Tunnel: sin esto, req.ip sería siempre la IP local
// del túnel y el rate-limit trataría a todos los usuarios como uno solo.
app.set('trust proxy', 1);

// CSP y COEP por defecto de helmet pueden bloquear las tiles del mapa
// (tile.openstreetmap.org, cross-origin) -- se desactivan por ahora en vez
// de arriesgar romper el mapa en silencio; el resto de cabeceras de
// helmet (X-Frame-Options, HSTS, etc.) sí quedan activas.
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
// credentials:true + origin explícito (nunca '*') -- la sesión ahora vive en
// una cookie httpOnly, y el navegador solo la envía en cross-origin si el
// servidor confirma un origen exacto. En local (sin CORS_ORIGIN) se refleja
// el origen de la petición para no romper el dev server de Vite.
app.use(cors({ origin: process.env.CORS_ORIGIN ?? true, credentials: true }));
app.use(cookieParser());
// rawBody: necesario para verificar la firma del webhook de Resend, que se
// calcula sobre los bytes exactos recibidos (no sobre el JSON re-serializado).
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf.toString('utf8'); } }));

// Cloudflare ya entrega la IP real del cliente en este header (más
// confiable detrás del túnel que fiarse solo de X-Forwarded-For).
// ipKeyGenerator agrupa IPv6 por subred /56: cada cliente IPv6 tiene miles de
// direcciones, y contarlas una por una permitiría saltarse el límite rotándolas.
const ipReal = (req) => ipKeyGenerator(req.headers['cf-connecting-ip'] || req.ip);

const limiteGeneral = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  keyGenerator: ipReal,
  standardHeaders: true,
  legacyHeaders: false,
});
// Más estricto en login/registro: es el objetivo típico de fuerza bruta.
const limiteAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: ipReal,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' },
});

// Formulario público de contactos (ferias). Más holgado que limiteAuth: en
// una feria se llenan muchos formularios desde un mismo celular o wifi.
const limiteLeads = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  keyGenerator: ipReal,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados registros seguidos. Espera unos minutos.' },
});

app.use('/api', limiteGeneral);
app.use('/api/prospectos/lead', limiteLeads);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth/login', limiteAuth);
app.use('/api/auth/register', limiteAuth);
app.use('/api/auth/olvide-password', limiteAuth);
app.use('/api/auth/restablecer-password', limiteAuth);
app.use('/api/auth', authRouter);
app.use('/api/cargas', cargasRouter);
app.use('/api/admin', adminRouter);
app.use('/api/viajes', viajesRouter);
app.use('/api/clima', climaRouter);
app.use('/api/membresias', membresiasRouter);
app.use('/api/webhooks', webhooksRouter);
app.use('/api/geo', geoRouter);
app.use('/api/noticias', noticiasRouter);
app.use('/api/push', pushRouter);
app.use('/api/rndc', rndcRouter);
app.use('/api/prospectos', prospectosRouter);

// Sirve el build de app/ (npm run build en app/) para que un solo proceso/puerto
// exponga frontend + API — así un único Cloudflare Tunnel cubre todo.
const dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(dirname, '../../app/dist');
if (fs.existsSync(distDir)) {
  // index.html cambia de contenido en cada deploy (apunta a un bundle con hash
  // distinto) pero mantiene el mismo nombre — nunca debe cachearse, o el
  // navegador (o Cloudflare) puede seguir sirviendo una versión vieja del
  // sitio después de un cambio. Los archivos bajo /assets sí tienen hash en
  // el nombre, así que esos sí pueden cachearse para siempre sin riesgo.
  // Digital Asset Links de la app Android (TWA): Android lo consulta para
  // confirmar que la app y el dominio son del mismo dueño y abrirla sin la
  // barra del navegador. express.static ignora las carpetas con punto, así
  // que se sirve explícitamente.
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/json').sendFile(path.join(distDir, '.well-known', 'assetlinks.json'), { dotfiles: 'allow' });
  });
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        // Imágenes de los correos (/email): los clientes de correo las cargan
        // desde otro origen, y el CORP same-origin de helmet las bloquearía.
        // Tampoco llevan hash en el nombre, así que caché corto.
        if (filePath.includes(`${path.sep}email${path.sep}`)) {
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          return;
        }
        // Solo /assets lleva hash en el nombre (cambia con cada build) y puede
        // cachearse para siempre. El resto (páginas legales, íconos, sw.js)
        // conserva su nombre al cambiar: caché corto para que las
        // actualizaciones lleguen.
        const cache = filePath.endsWith('index.html')
          ? 'no-cache'
          : filePath.includes(`${path.sep}assets${path.sep}`)
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600';
        res.setHeader('Cache-Control', cache);
      },
    })
  );
  // Solo estas rutas existen en react-router (App.tsx) -- cualquier otra
  // ruta debe devolver 404 real en vez de servir index.html con 200
  // (soft-404: confunde a Google y a herramientas de enlaces rotos).
  const RUTAS_SPA = new Set(['/', '/restablecer', '/effix', '/constancia', '/admin', '/viajes']);
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/xml').send(sitemapXml());
  });
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    // Páginas para Google (seo.js): el mismo index.html con su título y descripción.
    if (PAGINAS_SEO[req.path]) {
      res.setHeader('Cache-Control', 'no-cache');
      return res.type('html').send(htmlConMeta(fs.readFileSync(path.join(distDir, 'index.html'), 'utf8'), req.path));
    }
    if (!RUTAS_SPA.has(req.path)) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const port = process.env.PORT ?? 4000;
app.listen(port, () => console.log(`API de Descargo & Cargo escuchando en http://localhost:${port}`));

// Clima en la ruta de los viajes de hoy y mañana, cada hora (el IDEAM publica
// a diario y MET Norway actualiza cada hora). Solo si hay llaves push.
// ponytail: setInterval en el mismo proceso; con varias instancias del
// servidor habría que moverlo a un cron único.
// Cargas con 48 h sin interesados: aviso por correo al publicador, cada hora.
const revisarSinInteres = () => avisarCargasSinInteres().catch((err) => console.error('avisarCargasSinInteres:', err.message));
setTimeout(revisarSinInteres, 2 * 60_000);
setInterval(revisarSinInteres, 60 * 60_000);

// "¿Tu carga sigue disponible?" cada 3 días al publicador, revisado cada hora.
const recordar = () => recordarCargasDisponibles().catch((err) => console.error('recordarCargasDisponibles:', err.message));
setTimeout(recordar, 3 * 60_000);
setInterval(recordar, 60 * 60_000);

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  const revisar = () => revisarClimaEnRutas().catch((err) => console.error('revisarClimaEnRutas:', err.message));
  setTimeout(revisar, 60_000);
  setInterval(revisar, 60 * 60_000);
}
