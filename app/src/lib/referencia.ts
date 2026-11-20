import { MULTIPLICADORES_TIPO_CARGA } from '@/data/mock';

// Misma fórmula que el servidor (server/src/routes/cargas.js, pisoLegal).
export function referenciaSiceTac(tarifaPorTon: number, toneladas: number, tipoCargaId: string) {
  const factor = MULTIPLICADORES_TIPO_CARGA.find((t) => t.id === tipoCargaId)?.factor ?? 1;
  return Math.round(tarifaPorTon * toneladas * factor);
}

// Compara la oferta del publicador con la referencia SICE-TAC de la ruta.
// Solo informa: nunca bloquea. "Nivelada" = dentro de ±5% de la referencia.
export function compararConReferencia(precio: number, referencia: number) {
  const diferencia = (precio - referencia) / referencia;
  if (diferencia < -0.05) return { estado: 'debajo' as const, porcentaje: Math.round(-diferencia * 100) };
  if (diferencia > 0.05) return { estado: 'encima' as const, porcentaje: Math.round(diferencia * 100) };
  return { estado: 'nivelada' as const, porcentaje: 0 };
}
