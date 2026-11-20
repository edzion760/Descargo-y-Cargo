import { useState } from 'react';
import { Share, SquarePlus, X } from 'lucide-react';
import { estadoAvisos } from '@/lib/push';

const CLAVE = 'instalar-iphone:cerrado';

// La mayoría de comerciantes usa iPhone y entra desde el celular. Apple no
// tiene "Instalar" automático: hay que enseñar el paso de Safari. Solo se
// muestra en iPhone/iPad con la web sin instalar, y si lo cierra no vuelve.
export default function InstalarIphone() {
  const [visible, setVisible] = useState(() => {
    if (estadoAvisos() !== 'ios-instalar') return false;
    try {
      return !localStorage.getItem(CLAVE);
    } catch {
      return true;
    }
  });

  if (!visible) return null;

  function cerrar() {
    setVisible(false);
    try {
      localStorage.setItem(CLAVE, '1');
    } catch {
      /* sin almacenamiento: se cierra solo por esta visita */
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Instalar en iPhone"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 rounded-2xl bg-zinc-950 p-4 pr-10 text-white shadow-elevada"
    >
      <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center text-zinc-400">
        <X className="h-5 w-5" />
      </button>
      <div className="flex items-start gap-3">
        <img src="/apple-touch-icon.png?v=2" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="text-sm">
          <p className="font-bold">Instala Descargo &amp; Cargo en tu iPhone</p>
          <p className="mt-1 flex flex-wrap items-center gap-1 text-zinc-300">
            Toca <Share className="h-4 w-4" /> <strong className="text-white">Compartir</strong> y luego
            <SquarePlus className="h-4 w-4" /> <strong className="text-white">Agregar a inicio</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
