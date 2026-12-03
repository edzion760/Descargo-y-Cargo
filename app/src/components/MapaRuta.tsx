import { useMemo } from 'react';
import { ALTO, ANCHO, contornoColombia, curvaRuta, encuadre, etiqueta, type Punto } from '@/lib/mapa-ruta';

// Portada de la tarjeta de una carga: Colombia de noche con la ruta real de
// origen a destino en cian brillante y un punto que la recorre. Es SVG puro
// (no Leaflet): en un listado con muchas cargas, un mapa interactivo por
// tarjeta sería pesado; este pesa unos KB y se dibuja al instante.
const sinMovimiento =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function MapaRuta({
  id,
  origen,
  destino,
  ruta,
}: {
  id: number;
  origen: string;
  destino: string;
  ruta: { origen: Punto; destino: Punto };
}) {
  const dibujo = useMemo(() => {
    const proyectar = encuadre(ruta.origen, ruta.destino);
    const a = proyectar(ruta.origen);
    const b = proyectar(ruta.destino);
    return { pais: contornoColombia(proyectar), curva: curvaRuta(a, b), a, b };
  }, [ruta]);
  const { pais, curva, a, b } = dibujo;
  const brillo = `brillo-${id}`;

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#050b17]">
      <svg
        aria-hidden
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
      >
        <defs>
          <radialGradient id={`fondo-${id}`} cx="50%" cy="40%" r="75%">
            <stop offset="0%" stopColor="#0f2540" />
            <stop offset="100%" stopColor="#050b17" />
          </radialGradient>
          <pattern id={`puntos-${id}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="#94a3b8" fillOpacity="0.12" />
          </pattern>
          <filter id={brillo} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        <rect width={ANCHO} height={ALTO} fill={`url(#fondo-${id})`} />
        <rect width={ANCHO} height={ALTO} fill={`url(#puntos-${id})`} />
        <path d={pais} fill="#17345a" fillOpacity="0.95" stroke="#22d3ee" strokeOpacity="0.6" strokeWidth="1.2" />

        {/* Ruta: halo difuso + línea + trazos que avanzan hacia el destino */}
        <path d={curva} fill="none" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="9" strokeLinecap="round" filter={`url(#${brillo})`} />
        <path d={curva} fill="none" stroke="#67e8f9" strokeWidth="2.5" strokeLinecap="round" />
        <path d={curva} fill="none" stroke="#ecfeff" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="5 11">
          {!sinMovimiento && <animate attributeName="stroke-dashoffset" from="32" to="0" dur="1.2s" repeatCount="indefinite" />}
        </path>
        {!sinMovimiento && (
          <circle r="4.5" fill="#ffffff" filter={`url(#${brillo})`}>
            <animateMotion dur="4.5s" repeatCount="indefinite" path={curva} />
          </circle>
        )}

        {/* Origen: anillo blanco. Destino: pin ámbar que late. */}
        <circle cx={a[0]} cy={a[1]} r="6.5" fill="#050b17" stroke="#ffffff" strokeWidth="3" />
        {!sinMovimiento && (
          <circle cx={b[0]} cy={b[1]} r="8" fill="none" stroke="#fbbf24" strokeWidth="2">
            <animate attributeName="r" from="8" to="20" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" from="0.8" to="0" dur="1.8s" repeatCount="indefinite" />
          </circle>
        )}
        <circle cx={b[0]} cy={b[1]} r="8" fill="#fbbf24" stroke="#050b17" strokeWidth="2.5" />
      </svg>

      <span
        className="absolute max-w-[46%] truncate rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-zinc-950 shadow-suave"
        style={etiqueta(a, 'abajo')}
      >
        {origen}
      </span>
      <span
        className="absolute max-w-[46%] truncate rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-zinc-950 shadow-suave"
        style={etiqueta(b, 'arriba')}
      >
        {destino}
      </span>
    </div>
  );
}
