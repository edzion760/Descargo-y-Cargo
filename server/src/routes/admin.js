import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { telefonoSchema } from './prospectos.js';
import { enviarCartaExpositor } from '../email.js';
import { csv, enviarCsv } from '../csv.js';
import { organizarDictado } from '../dictado.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

// Contactos tomados del QR del stand de un expositor. Él publicó sus datos
// para que lo contacten, así que el seguimiento directo (llamada, WhatsApp,
// una carta individual con enlace de baja) es legítimo; pero no marcó una
// autorización como en /effix, así que NO entran a campañas masivas (ver
// scripts/enviar-campana-prospectos.js).
export const FUENTE_QR = 'QR expositor';

// Contactos de ferias: los del formulario (con consentimientoEn) y los
// escaneados en stands. No incluye la base 2023.
async function leads() {
  const filas = await prisma.prospecto.findMany({
    where: { OR: [{ consentimientoEn: { not: null } }, { fuente: { endsWith: FUENTE_QR } }] },
    select: {
      id: true,
      nombre: true,
      telefonos: true,
      email: true,
      ciudad: true,
      fuente: true,
      notas: true,
      consentimientoEn: true,
      createdAt: true,
      contactadoEn: true,
      noContactar: true,
    },
  });
  return filas
    .map(({ createdAt, consentimientoEn, ...f }) => ({ ...f, autorizoCampanas: !!consentimientoEn, fecha: consentimientoEn ?? createdAt }))
    .sort((a, b) => b.fecha - a.fecha);
}

const leadQrSchema = z
  .object({
    empresa: z.string().trim().min(2, 'Escribe el nombre de la empresa').max(120),
    contacto: z.string().trim().max(80).optional().default(''),
    cargo: z.string().trim().max(80).optional().default(''),
    telefono: z.union([telefonoSchema, z.literal('')]).optional().default(''),
    email: z.union([z.string().trim().email('Correo inválido').max(120), z.literal('')]).optional().default(''),
    web: z.string().trim().max(300).optional().default(''),
    ciudad: z.string().trim().max(80).optional().default(''),
    notas: z.string().trim().max(1000).optional().default(''),
    evento: z.string().trim().max(60).optional().default('Effix 2026'),
    enviarCarta: z.boolean().optional().default(false),
  })
  .refine((d) => d.telefono || d.email, { message: 'Hace falta al menos un teléfono o un correo' });

// Dictado por voz en la feria -> campos del formulario (no guarda nada; el
// admin revisa y guarda con POST /leads).
adminRouter.post('/leads/dictado', async (req, res) => {
  const parsed = z.object({ texto: z.string().trim().min(3, 'No se escuchó nada').max(4000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  res.json(await organizarDictado(parsed.data.texto));
});

adminRouter.post('/leads', async (req, res) => {
  const parsed = leadQrSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const d = parsed.data;
  const notas = [
    d.contacto && `Contacto: ${d.contacto}${d.cargo ? ` (${d.cargo})` : ''}`,
    d.web && `Web: ${d.web}`,
    d.notas,
  ]
    .filter(Boolean)
    .join(' · ');
  const prospecto = await prisma.prospecto.create({
    data: {
      nombre: d.empresa,
      tipoInteres: 'PUBLICADOR',
      fuente: `${d.evento} · ${FUENTE_QR}`,
      telefonos: d.telefono,
      email: d.email || null,
      ciudad: d.ciudad || null,
      notas,
    },
  });
  // "Guardar y enviar" en un solo paso desde el escáner. Si el correo falla,
  // el contacto igual queda guardado y la carta se puede reenviar después.
  const cartaEnviada = d.enviarCarta && d.email ? await enviarCarta(prospecto, d.contacto) : false;
  res.status(201).json({ id: prospecto.id, cartaEnviada });
});

async function enviarCarta(p, contacto) {
  const evento = p.fuente.split(' · ')[0];
  const enviado = await enviarCartaExpositor(p.email, { empresa: p.nombre ?? 'su empresa', contacto, evento, id: p.id });
  if (enviado) await prisma.prospecto.update({ where: { id: p.id }, data: { contactadoEn: new Date() } });
  return enviado;
}

// Carta de invitación individual: una sola por contacto (contactadoEn) y
// nunca a quien pidió no ser contactado. Se marca solo si Resend la aceptó.
adminRouter.post('/leads/:id/carta', async (req, res) => {
  const p = await prisma.prospecto.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!p) return res.status(404).json({ error: 'Contacto no encontrado' });
  if (!p.email) return res.status(400).json({ error: 'Este contacto no tiene correo' });
  if (p.noContactar) return res.status(409).json({ error: 'Pidió no ser contactado' });
  if (p.contactadoEn) return res.status(409).json({ error: 'Ya se le envió la carta' });

  const contacto = p.notas?.match(/^Contacto: ([^(·]+)/)?.[1].trim() ?? '';
  if (!(await enviarCarta(p, contacto))) return res.status(502).json({ error: 'No se pudo enviar el correo. Intenta más tarde.' });
  res.json({ contactadoEn: new Date() });
});

adminRouter.get('/leads', async (_req, res) => {
  res.json(await leads());
});

export function aCsv(filas) {
  return csv(
    ['Fecha (UTC)', 'Empresa', 'Celular', 'Correo', 'Ciudad', 'Detalle', 'Fuente', 'Autorizó campañas'],
    filas.map((f) => [f.fecha, f.nombre, f.telefonos, f.email, f.ciudad, f.notas, f.fuente, f.autorizoCampanas ? 'Sí' : 'No'])
  );
}

adminRouter.get('/leads.csv', async (_req, res) => {
  enviarCsv(res, `contactos-${new Date().toISOString().slice(0, 10)}.csv`, aCsv(await leads()));
});

// Día calendario en Colombia (UTC−5, sin horario de verano) de una fecha.
const diaBogota = (fecha) => new Date(fecha.getTime() - 5 * 3600_000).toISOString().slice(0, 10);

// Registros nuevos por día de los últimos `dias` días, incluido hoy, con 0
// en los días sin registros (el gráfico necesita todos los días).
export function registrosPorDia(usuarios, ahora = new Date(), dias = 30) {
  const filas = new Map();
  for (let i = dias - 1; i >= 0; i--) {
    filas.set(diaBogota(new Date(ahora.getTime() - i * 86400_000)), { transportadores: 0, publicadores: 0 });
  }
  for (const u of usuarios) {
    const fila = filas.get(diaBogota(u.createdAt));
    if (fila) fila[u.tipo === 'TRANSPORTADOR' ? 'transportadores' : 'publicadores']++;
  }
  return [...filas].map(([fecha, n]) => ({ fecha, ...n }));
}

// Pestaña "Registros" del panel: cuántos usuarios hay y cómo crecen. Sin
// cuentas eliminadas, demo ni las de REGISTROS_EXCLUIR_IDS (pruebas y
// conocidos; la lista vive en el .env, no en el repo). El teléfono solo va
// en los registros recientes, para darles la bienvenida por WhatsApp.
adminRouter.get('/registros', async (_req, res) => {
  const ahora = new Date();
  const excluidos = (process.env.REGISTROS_EXCLUIR_IDS ?? '').split(',').map(Number).filter(Boolean);
  const reales = { eliminadoEn: null, id: { notIn: excluidos }, NOT: { email: { contains: '-demo@' } } };
  const usuarios = await prisma.usuario.findMany({
    where: reales,
    select: {
      tipo: true,
      createdAt: true,
      suscripciones: { select: { id: true }, take: 1 },
      transportador: { select: { nombre: true, ciudad: true, telefono: true } },
      publicador: { select: { nombre: true, ciudad: true, telefono: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const cargas = await prisma.carga.groupBy({ by: ['estado'], where: { ejemplo: false }, _count: true });

  const transportadores = usuarios.filter((u) => u.tipo === 'TRANSPORTADOR');
  res.json({
    transportadores: transportadores.length,
    publicadores: usuarios.filter((u) => u.tipo === 'PUBLICADOR').length,
    conAvisos: transportadores.filter((u) => u.suscripciones.length > 0).length,
    porDia: registrosPorDia(usuarios, ahora),
    cargasPorEstado: Object.fromEntries(cargas.map((c) => [c.estado, c._count])),
    recientes: usuarios.slice(0, 10).map((u) => ({
      tipo: u.tipo,
      fecha: u.createdAt,
      avisos: u.suscripciones.length > 0,
      ...(u.transportador ?? u.publicador ?? { nombre: '—', ciudad: '', telefono: '' }),
    })),
  });
});
