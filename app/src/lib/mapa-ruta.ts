import colombia from '@/data/colombia.geo.json';

// Cálculos del mapa de ruta de cada carga (components/MapaRuta.tsx): encuadra
// el origen y el destino en un lienzo de 400×300 y proyecta el contorno de
// Colombia en ese mismo encuadre. Proyección plana (lon→x, lat→y): en las
// latitudes de Colombia (−4° a 13°) la deformación no se nota.

export interface Punto {
  lat: number;
  lon: number;
}

export const ANCHO = 400;
export const ALTO = 300;
const MARGEN = 1.9; // la ruta ocupa ~la mitad del lienzo
const SPAN_MINIMO = 3.2; // grados: un acarreo corto igual muestra la región

export function encuadre(origen: Punto, destino: Punto) {
  const ancho = Math.max(
    Math.abs(origen.lon - destino.lon) * MARGEN,
    Math.abs(origen.lat - destino.lat) * MARGEN * (ANCHO / ALTO),
    SPAN_MINIMO
  );
  const alto = (ancho * ALTO) / ANCHO;
  const oeste = (origen.lon + destino.lon) / 2 - ancho / 2;
  const norte = (origen.lat + destino.lat) / 2 + alto / 2;
  return (p: Punto): [number, number] => [((p.lon - oeste) / ancho) * ANCHO, ((norte - p.lat) / alto) * ALTO];
}

export function contornoColombia(proyectar: (p: Punto) => [number, number]) {
  const anillo = (colombia as { coordinates: number[][][] }).coordinates[0];
  return (
    anillo
      .map(([lon, lat], i) => {
        const [x, y] = proyectar({ lat, lon });
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join('') + 'Z'
  );
}

// Curva suave de origen a destino, arqueada hacia arriba como en los mapas
// de rutas aéreas: el punto de control se corre a un lado de la recta.
export function curvaRuta([x0, y0]: [number, number], [x1, y1]: [number, number]) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const largo = Math.hypot(dx, dy) || 1;
  let nx = -dy / largo;
  let ny = dx / largo;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const curva = largo * 0.22;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${(mx + nx * curva).toFixed(1)} ${(my + ny * curva).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

// Estilo de una etiqueta de ciudad: centrada sobre el punto, arriba o abajo
// según se prefiera, pero se voltea si chocaría con las etiquetas de las
// esquinas ("Destacada" y compartir arriba, el tipo de publicación abajo).
export function etiqueta([x, y]: [number, number], prefiere: 'arriba' | 'abajo') {
  const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const topPct = (y / ALTO) * 100;
  let lado = prefiere;
  if (lado === 'arriba' && topPct < 30) lado = 'abajo';
  if (lado === 'abajo' && topPct > 70) lado = 'arriba';
  return {
    left: `${limitar((x / ANCHO) * 100, 17, 83)}%`,
    top: `${limitar(topPct, 4, 96)}%`,
    transform: lado === 'arriba' ? 'translate(-50%, calc(-100% - 10px))' : 'translate(-50%, 10px)',
  };
}
