import paginas from '@/data/paginasSeo.json';

// Rutas de carga con página propia para Google (/cargas/origen-destino).
// Para sumar una, se agrega a data/paginasSeo.json; el servidor (server/src/seo.js)
// lee el mismo archivo para el título, la descripción y el sitemap.
type Ruta = { titulo: string; descripcion: string; origen: string; destino: string };
export const RUTAS = Object.entries(paginas).flatMap(([url, p]) => ('origen' in p ? [{ url, ...(p as Ruta) }] : []));
