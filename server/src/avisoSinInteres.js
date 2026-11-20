import { prisma } from './db.js';
import { enviarCargaSinInteres } from './email.js';

// Si una carga lleva 48 h publicada y ningún transportador ha pagado su
// contacto, se le escribe una vez al publicador: casi siempre es que la
// oferta quedó baja. Subirla le consigue camión y sube el desbloqueo (6%).
export const HORAS_SIN_INTERES = 48;

export async function avisarCargasSinInteres(ahora = new Date()) {
  const cargas = await prisma.carga.findMany({
    where: {
      estado: 'DISPONIBLE',
      ejemplo: false,
      avisoSinInteresEn: null,
      createdAt: { lte: new Date(ahora.getTime() - HORAS_SIN_INTERES * 3600_000) },
      // Si la fecha de cargue ya pasó, subir la oferta no sirve de nada.
      fechaCarga: { gte: new Date(ahora.getTime() - 24 * 3600_000) },
      pagosDesbloqueo: { none: { estado: 'VERIFICADO' } },
    },
    include: { publicador: { include: { usuario: true } } },
    take: 50,
  });

  for (const c of cargas) {
    // Se marca antes de enviar: si el proceso se reinicia, no se repite el correo.
    const { count } = await prisma.carga.updateMany({
      where: { id: c.id, avisoSinInteresEn: null },
      data: { avisoSinInteresEn: ahora },
    });
    if (count !== 1 || c.publicador.usuario.eliminadoEn) continue;
    await enviarCargaSinInteres(c.publicador.usuario.email, {
      nombre: c.publicador.nombre,
      id: c.id,
      titulo: c.titulo,
      origen: c.origen,
      destino: c.destino,
      precio: c.precio,
      referencia: c.tipoPublicacion === 'NACIONAL' ? c.pisoSiceTac : 0,
    });
  }
  return cargas.length;
}
