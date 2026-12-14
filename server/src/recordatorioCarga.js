import { prisma } from './db.js';
import { enviarRecordatorioCarga } from './email.js';
import { enviarPush } from './push.js';

// Una carga sigue disponible mientras el publicador no la quite, aunque ya
// haya pasado la fecha de cargue. Para que el listado no se llene de viajes
// que ya salieron, se le pregunta "¿sigue disponible?" cada pocos días.
export const DIAS_RECORDATORIO = 3;

// Toca recordar si pasaron 3 días desde la publicación (o el último
// recordatorio), o si ya pasó la fecha de cargue y no se le ha preguntado desde entonces.
export function tocaRecordatorio({ createdAt, recordatorioEn, fechaCarga }, ahora = new Date()) {
  const desde = recordatorioEn ?? createdAt;
  if (ahora - desde >= DIAS_RECORDATORIO * 24 * 3600_000) return true;
  return fechaCarga < ahora && desde < fechaCarga;
}

export async function recordarCargasDisponibles(ahora = new Date()) {
  // ponytail: filtra en memoria; con miles de cargas activas, pasar la regla a la consulta.
  const cargas = await prisma.carga.findMany({
    where: { estado: 'DISPONIBLE', ejemplo: false },
    include: { publicador: { include: { usuario: { include: { suscripciones: true } } } } },
  });
  const pendientes = cargas.filter((c) => tocaRecordatorio(c, ahora));

  for (const c of pendientes) {
    // Se marca antes de enviar: si el proceso se reinicia, no se repite.
    const { count } = await prisma.carga.updateMany({
      where: { id: c.id, recordatorioEn: c.recordatorioEn },
      data: { recordatorioEn: ahora },
    });
    const usuario = c.publicador.usuario;
    if (count !== 1 || usuario.eliminadoEn) continue;
    const datos = { nombre: c.publicador.nombre, origen: c.origen, destino: c.destino };
    await enviarRecordatorioCarga(usuario.email, datos).catch((err) => console.error('Recordatorio de carga:', err.message));
    for (const sub of usuario.suscripciones) {
      await enviarPush(sub, {
        titulo: `¿Tu carga ${c.origen} → ${c.destino} sigue disponible?`,
        cuerpo: 'Si ya la despachaste, desactívala con un toque para que los transportadores no pierdan el viaje.',
        url: '/?mis_cargas',
      });
    }
  }
  return pendientes.length;
}
