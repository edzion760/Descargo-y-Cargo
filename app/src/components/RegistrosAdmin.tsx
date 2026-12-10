import { useEffect, useState } from 'react';
import { BellRing, Loader2, MessageCircle } from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';

interface Datos {
  transportadores: number;
  publicadores: number;
  conAvisos: number;
  porDia: { fecha: string; transportadores: number; publicadores: number }[];
  cargasPorEstado: Partial<Record<'DISPONIBLE' | 'ASIGNADA' | 'CANCELADA', number>>;
  recientes: { tipo: string; fecha: string; avisos: boolean; nombre: string; ciudad: string; telefono: string }[];
}

const ALTO_GRAFICO = 120; // px
const fechaCorta = (iso: string, opciones: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', ...opciones });
// "2026-12-09" es un día calendario: se lee como mediodía UTC para no correrlo de día.
const dia = (fecha: string) => fechaCorta(`${fecha}T12:00:00Z`, { day: 'numeric', month: 'short' });
const soloDigitos = (tel: string) => tel.replace(/\D/g, '').replace(/^(?!57)(\d{10})$/, '57$1');

// Pestaña "Registros" de /admin: cuántos usuarios hay y cómo crecen.
export default function RegistrosAdmin() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Datos>('/api/admin/registros')
      .then(setDatos)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los registros'));
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
      </p>
    );

  const maximo = Math.max(1, ...datos.porDia.map((d) => d.transportadores + d.publicadores));
  const nuevos30 = datos.porDia.reduce((s, d) => s + d.transportadores + d.publicadores, 0);
  const c = datos.cargasPorEstado;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950">Registros</h1>
        <p className="mt-1 text-sm text-zinc-600">Usuarios de la plataforma, sin cuentas eliminadas ni de demostración.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cifra valor={datos.transportadores} etiqueta="transportadores" />
        <Cifra valor={datos.publicadores} etiqueta="publicadores" />
        <Cifra valor={`${datos.conAvisos} de ${datos.transportadores}`} etiqueta="transportadores con avisos activos" />
        <Cifra valor={nuevos30} etiqueta="registros en 30 días" />
      </div>

      <section className="rounded-2xl bg-white p-4 shadow-suave">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-zinc-950">Registros nuevos por día</h2>
          <div className="flex gap-4 text-xs text-zinc-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> Transportadores</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-zinc-800" /> Publicadores</span>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex items-end gap-0.5 sm:gap-1" style={{ height: ALTO_GRAFICO }}>
            {datos.porDia.map((d) => {
              const total = d.transportadores + d.publicadores;
              return (
                <div
                  key={d.fecha}
                  title={`${dia(d.fecha)}: ${d.transportadores} transportadores, ${d.publicadores} publicadores`}
                  className="flex flex-1 flex-col justify-end"
                  style={{ height: '100%' }}
                >
                  {total > 0 && <span className="mb-0.5 text-center text-[10px] font-semibold tabular-nums text-zinc-600">{total}</span>}
                  <div className="rounded-t-sm bg-zinc-800" style={{ height: (d.publicadores / maximo) * (ALTO_GRAFICO - 16) }} />
                  <div className="bg-orange-500" style={{ height: (d.transportadores / maximo) * (ALTO_GRAFICO - 16) }} />
                  <div className="h-px bg-zinc-200" />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
            <span>{dia(datos.porDia[0].fecha)}</span>
            <span>Hoy</span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-suave">
        <h2 className="font-semibold text-zinc-950">Cargas publicadas</h2>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          <Estado valor={c.DISPONIBLE ?? 0} etiqueta="Disponibles" color="text-emerald-700" />
          <Estado valor={c.ASIGNADA ?? 0} etiqueta="Asignadas" color="text-sky-700" />
          <Estado valor={c.CANCELADA ?? 0} etiqueta="Canceladas" color="text-zinc-500" />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-suave">
        <h2 className="font-semibold text-zinc-950">Últimos registros</h2>
        <p className="text-xs text-zinc-500">Para darles la bienvenida por WhatsApp.</p>
        <ul className="mt-3 divide-y divide-zinc-100">
          {datos.recientes.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-950">
                  {r.nombre}{' '}
                  <span className="font-normal text-zinc-500">
                    · {r.tipo === 'TRANSPORTADOR' ? 'Transportador' : 'Publicador'} · {r.ciudad}
                  </span>
                </p>
                <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                  {fechaCorta(r.fecha, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  {r.avisos && (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <BellRing className="h-3 w-3" /> avisos activos
                    </span>
                  )}
                </p>
              </div>
              {r.telefono && (
                <a
                  href={`https://wa.me/${soloDigitos(r.telefono)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Escribir por WhatsApp a ${r.nombre}`}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Cifra({ valor, etiqueta }: { valor: number | string; etiqueta: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-suave">
      <p className="text-2xl font-extrabold tabular-nums text-zinc-950">{valor}</p>
      <p className="text-xs text-zinc-500">{etiqueta}</p>
    </div>
  );
}

function Estado({ valor, etiqueta, color }: { valor: number; etiqueta: string; color: string }) {
  return (
    <div>
      <p className={`text-2xl font-extrabold tabular-nums ${color}`}>{valor}</p>
      <p className="text-xs text-zinc-500">{etiqueta}</p>
    </div>
  );
}
