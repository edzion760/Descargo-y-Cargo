import { formatCOP } from '@/data/mock';
import { compararConReferencia } from '@/lib/referencia';

// Recuadro que le dice al publicador si su oferta está por debajo, nivelada
// o por encima de la referencia SICE-TAC. Solo informa: nunca bloquea.

const ESTILO = {
  debajo: 'bg-amber-50 text-amber-900',
  nivelada: 'bg-emerald-50 text-emerald-800',
  encima: 'bg-emerald-50 text-emerald-800',
};

export default function IndicadorReferencia({ precio, referencia }: { precio: number; referencia: number }) {
  if (!referencia) return null;
  const r = precio > 0 ? compararConReferencia(precio, referencia) : null;
  return (
    <div className={`rounded-xl px-3.5 py-2.5 text-sm ${r ? ESTILO[r.estado] : 'bg-zinc-100 text-zinc-700'}`}>
      <p>
        Referencia SICE-TAC de esta ruta: <strong>{formatCOP(referencia)}</strong>
      </p>
      {r?.estado === 'debajo' && (
        <p className="mt-0.5 text-xs">
          Tu oferta está {r.porcentaje}% por debajo. Puedes publicarla igual, pero es probable que los transportadores
          no la tomen o te pidan más.
        </p>
      )}
      {r?.estado === 'nivelada' && <p className="mt-0.5 text-xs">Tu oferta está nivelada con la referencia.</p>}
      {r?.estado === 'encima' && (
        <p className="mt-0.5 text-xs">Tu oferta está {r.porcentaje}% por encima: suele conseguir camión más rápido.</p>
      )}
    </div>
  );
}
