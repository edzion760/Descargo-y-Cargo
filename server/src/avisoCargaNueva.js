import { prisma } from './db.js';
import { ubicarCiudad } from './clima.js';
import { distanciaHaversineKm, enviarPush } from './push.js';

// Al publicarse una carga se avisa por notificación a los transportadores a
// quienes les sirve: los de una ciudad cerca del origen (salen de ahí) o
// cerca del destino (viaje de regreso a casa), y los que andan cerca del
// origen ahora mismo. Solo a quien activó los avisos en el celular.
export const RADIO_CARGA_KM = 80;
const UBICACION_RECIENTE_MS = 24 * 3600_000;

const cerca = (a, b) => a != null && b != null && distanciaHaversineKm(a, b) <= RADIO_CARGA_KM;

export function leSirve({ casa, ahora }, { origen, destino }) {
  return cerca(casa, origen) || cerca(casa, destino) || cerca(ahora, origen);
}

export async function avisarCargaNueva(carga, ahora = new Date()) {
  if (carga.ejemplo) return;
  const ruta = { origen: await ubicarCiudad(carga.origen), destino: await ubicarCiudad(carga.destino) };
  if (!ruta.origen && !ruta.destino) return;

  const transportadores = await prisma.transportador.findMany({
    where: { usuario: { eliminadoEn: null, suscripciones: { some: {} } } },
    select: {
      ciudad: true,
      usuario: { select: { ultimaLat: true, ultimaLon: true, ultimaUbicacionEn: true, suscripciones: true } },
    },
  });

  // El precio no va en el aviso: se ve dentro, con la sesión iniciada.
  const fecha = carga.fechaCarga.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const aviso = {
    titulo: `Carga nueva: ${carga.origen} → ${carga.destino}`,
    cuerpo: `${carga.toneladas} t · ${carga.vehiculoRequerido} · cargue ${fecha}. Entre para ver el flete y el contacto.`,
    url: `/?carga=${carga.id}`,
  };

  for (const { ciudad, usuario: u } of transportadores) {
    const reciente = u.ultimaUbicacionEn && ahora - u.ultimaUbicacionEn < UBICACION_RECIENTE_MS;
    const posicion = { casa: await ubicarCiudad(ciudad), ahora: reciente ? { lat: u.ultimaLat, lon: u.ultimaLon } : null };
    if (!leSirve(posicion, ruta)) continue;
    for (const sub of u.suscripciones) await enviarPush(sub, aviso);
  }
}
