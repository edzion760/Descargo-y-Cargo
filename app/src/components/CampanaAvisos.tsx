import { useEffect, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { toast } from 'sonner';
import { estadoAvisos, sincronizarSuscripcion } from '@/lib/push';
import { useAcciones } from '@/lib/use-acciones';
import { useAuth } from '@/lib/use-auth';

// Campana del encabezado, como la de YouTube: siempre a la vista para que el
// transportador active los avisos de carga nueva sin buscar dónde. Sin
// sesión invita a registrarse; a los publicadores no se les muestra.
export default function CampanaAvisos() {
  const { tipo } = useAuth();
  const { registrarse, activarAvisos } = useAcciones();
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    if (tipo !== 'TRANSPORTADOR' || estadoAvisos() !== 'activos') return;
    let vigente = true;
    sincronizarSuscripcion()
      .then(() => vigente && setActiva(true))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [tipo]);

  useEffect(() => {
    const alActivar = () => setActiva(true);
    window.addEventListener('avisos:activados', alActivar);
    return () => window.removeEventListener('avisos:activados', alActivar);
  }, []);

  if (tipo === 'PUBLICADOR') return null;

  function alTocar() {
    if (!tipo) return registrarse();
    if (activa) return toast.success('Tus avisos están activos', { description: 'Te avisamos cuando haya carga para ti.' });
    activarAvisos();
  }

  const etiqueta = activa ? 'Avisos de carga activos' : 'Activar avisos de carga';
  return (
    <button
      type="button"
      onClick={alTocar}
      aria-label={etiqueta}
      title={etiqueta}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white transition-shadow hover:shadow-flotante focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
    >
      {activa ? (
        <BellRing className="h-5 w-5 fill-orange-500 text-orange-600" />
      ) : (
        <>
          <Bell className="h-5 w-5 text-zinc-700" />
          <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-white" />
        </>
      )}
    </button>
  );
}
