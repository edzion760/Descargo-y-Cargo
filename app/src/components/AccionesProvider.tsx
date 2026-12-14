import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import ActivarAvisosDialog, { type MotivoAvisos } from '@/components/ActivarAvisosDialog';
import AuthDialog from '@/components/AuthDialog';
import { estadoAvisos } from '@/lib/push';
import MisCargasDialog from '@/components/MisCargasDialog';
import MisContactosDialog from '@/components/MisContactosDialog';
import PublicarCargaDialog from '@/components/PublicarCargaDialog';
import TerminosDialog from '@/components/TerminosDialog';
import { AccionesContext } from '@/lib/acciones-context';
import type { Tipo } from '@/lib/auth-context';
import { useAuth } from '@/lib/use-auth';

export default function AccionesProvider({ children }: { children: ReactNode }) {
  const { tipo, cargando } = useAuth();
  const [auth, setAuth] = useState<{ abierto: boolean; tab: 'login' | 'registro'; tipo: Tipo }>({
    abierto: false,
    tab: 'registro',
    tipo: 'PUBLICADOR',
  });
  const [publicarAbierto, setPublicarAbierto] = useState(false);
  const [contactosAbierto, setContactosAbierto] = useState(false);
  // El botón del correo "Pago confirmado" llega con ?mis_contactos. Si no hay
  // sesión (otro dispositivo), se pide ingresar y se abre al quedar logueado
  // como transportador.
  const [contactosPendiente, setContactosPendiente] = useState(() =>
    new URLSearchParams(window.location.search).has('mis_contactos')
  );
  const verContactos = contactosAbierto || (contactosPendiente && tipo === 'TRANSPORTADOR');
  const loginPedido = useRef(false);
  // Enlace de invitación para publicadores (?publicar): abre el formulario;
  // sin sesión, primero el registro de publicador.
  const [publicarPendiente, setPublicarPendiente] = useState(() =>
    new URLSearchParams(window.location.search).has('publicar')
  );
  const registroPedido = useRef(false);


  function abrirAuth(tab: 'login' | 'registro', tipoCuenta: Tipo) {
    setAuth({ abierto: true, tab, tipo: tipoCuenta });
  }

  // Reacciona a la sesión restaurada o recién creada (evento externo); el ref
  // evita reabrir el registro en bucle.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!publicarPendiente || cargando) return;
    if (tipo === 'PUBLICADOR') {
      window.history.replaceState({}, '', window.location.pathname);
      setPublicarPendiente(false);
      setPublicarAbierto(true);
    } else if (tipo === 'TRANSPORTADOR') {
      window.history.replaceState({}, '', window.location.pathname);
      setPublicarPendiente(false);
      toast.info('Tu cuenta es de transportador', {
        description: 'Para publicar carga, ingresa con una cuenta de publicador.',
      });
    } else if (!registroPedido.current) {
      registroPedido.current = true;
      abrirAuth('registro', 'PUBLICADOR');
    }
  }, [publicarPendiente, tipo, cargando]);
  // Enlace de invitación para transportadores (?transportador): sin sesión
  // abre el registro de transportador; con sesión solo limpia la URL.
  const [transportadorPendiente, setTransportadorPendiente] = useState(() =>
    new URLSearchParams(window.location.search).has('transportador')
  );
  useEffect(() => {
    if (!transportadorPendiente || cargando) return;
    window.history.replaceState({}, '', window.location.pathname);
    setTransportadorPendiente(false);
    if (!tipo) abrirAuth('registro', 'TRANSPORTADOR');
  }, [transportadorPendiente, tipo, cargando]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function misContactos() {
    if (tipo === 'TRANSPORTADOR') return setContactosAbierto(true);
    loginPedido.current = false;
    setContactosPendiente(true);
  }

  // Espera a que la sesión se restaure antes de decidir. El login se abre
  // una sola vez: si lo cierra sin ingresar no se le reabre en bucle.
  useEffect(() => {
    if (!contactosPendiente || cargando) return;
    window.history.replaceState({}, '', window.location.pathname);
    if (tipo === 'PUBLICADOR') {
      toast.info('Tu cuenta es de publicador', {
        description: 'Ingresa con la cuenta de transportador con la que pagaste.',
      });
    } else if (!tipo && !loginPedido.current) {
      loginPedido.current = true;
      // Reacciona a un evento externo (terminó de restaurarse la sesión) y
      // corre una sola vez por el ref: no hay renders en cascada.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      abrirAuth('login', 'TRANSPORTADOR');
    }
  }, [contactosPendiente, tipo, cargando]);

  const [avisos, setAvisos] = useState<{ abierto: boolean; motivo: MotivoAvisos }>({ abierto: false, motivo: 'manual' });

  // Enlace directo para activar los avisos (?avisos), para mandarlo por
  // WhatsApp: con sesión abre la ventana; sin sesión, primero el ingreso.
  const [avisosPendiente, setAvisosPendiente] = useState(() => new URLSearchParams(window.location.search).has('avisos'));
  const ingresoAvisosPedido = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect -- reacciona a la sesión restaurada; el ref evita el bucle */
  useEffect(() => {
    if (!avisosPendiente || cargando) return;
    if (tipo) {
      window.history.replaceState({}, '', window.location.pathname);
      setAvisosPendiente(false);
      setAvisos({ abierto: true, motivo: 'manual' });
    } else if (!ingresoAvisosPedido.current) {
      ingresoAvisosPedido.current = true;
      abrirAuth('login', 'TRANSPORTADOR');
    }
  }, [avisosPendiente, tipo, cargando]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Mis cargas del publicador. El recordatorio "¿sigue disponible?" llega con
  // ?mis_cargas: sin sesión, primero el ingreso.
  const [misCargasAbierto, setMisCargasAbierto] = useState(false);
  const [misCargasPendiente, setMisCargasPendiente] = useState(() =>
    new URLSearchParams(window.location.search).has('mis_cargas')
  );
  const ingresoMisCargasPedido = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect -- reacciona a la sesión restaurada; el ref evita el bucle */
  useEffect(() => {
    if (!misCargasPendiente || cargando) return;
    if (tipo) {
      window.history.replaceState({}, '', window.location.pathname);
      setMisCargasPendiente(false);
      if (tipo === 'PUBLICADOR') setMisCargasAbierto(true);
      else toast.info('Tu cuenta es de transportador', { description: 'Ingresa con la cuenta con la que publicaste la carga.' });
    } else if (!ingresoMisCargasPedido.current) {
      ingresoMisCargasPedido.current = true;
      abrirAuth('login', 'PUBLICADOR');
    }
  }, [misCargasPendiente, tipo, cargando]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function ofrecerAvisos(motivo: 'registro' | 'viaje') {
    if (!['disponibles', 'ios-instalar'].includes(estadoAvisos())) return;
    const clave = `avisos:ofrecido-${motivo}`;
    try {
      if (localStorage.getItem(clave)) return;
      localStorage.setItem(clave, '1');
    } catch {
      // Sin almacenamiento (modo privado): se ofrece igual, sin recordarlo.
    }
    setAvisos({ abierto: true, motivo });
  }

  // AuthDialog avisa cuando se crea una cuenta; a un transportador nuevo se le
  // ofrecen los avisos apenas se cierra el registro.
  useEffect(() => {
    const alCrearCuenta = (e: Event) => {
      if ((e as CustomEvent<Tipo>).detail === 'TRANSPORTADOR') setTimeout(() => ofrecerAvisos('registro'), 400);
    };
    window.addEventListener('cuenta:creada', alCrearCuenta);
    return () => window.removeEventListener('cuenta:creada', alCrearCuenta);
  }, []);

  function publicar() {
    if (!tipo) return abrirAuth('registro', 'PUBLICADOR');
    if (tipo === 'TRANSPORTADOR') {
      toast.info('Tu cuenta es de transportador', {
        description: 'Para publicar carga, ingresa con una cuenta de publicador.',
      });
      return;
    }
    setPublicarAbierto(true);
  }

  function soyTransportador() {
    if (tipo) {
      document.querySelector('#cargas')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    abrirAuth('registro', 'TRANSPORTADOR');
  }

  return (
    <AccionesContext.Provider
      value={{
        publicar,
        soyTransportador,
        ingresar: () => abrirAuth('login', 'TRANSPORTADOR'),
        registrarse: () => abrirAuth('registro', 'TRANSPORTADOR'),
        misContactos,
        misCargas: () => setMisCargasAbierto(true),
        activarAvisos: () => setAvisos({ abierto: true, motivo: 'manual' }),
        ofrecerAvisos,
      }}
    >
      {children}
      {/* key: el formulario de registro usa defaultValue (no controlado), así
          que se remonta al cambiar de pestaña/tipo para tomar el valor nuevo. */}
      <AuthDialog
        key={auth.tab + auth.tipo}
        open={auth.abierto}
        onOpenChange={(abierto) => setAuth((a) => ({ ...a, abierto }))}
        defaultTab={auth.tab}
        defaultTipo={auth.tipo}
      />
      <PublicarCargaDialog
        open={publicarAbierto}
        onOpenChange={setPublicarAbierto}
        onPublicada={() => window.dispatchEvent(new Event('cargas:publicada'))}
      />
      <TerminosDialog />
      <ActivarAvisosDialog
        open={avisos.abierto}
        onOpenChange={(abierto) => setAvisos((a) => ({ ...a, abierto }))}
        motivo={avisos.motivo}
      />
      <MisCargasDialog open={misCargasAbierto} onOpenChange={setMisCargasAbierto} />
      <MisContactosDialog
        open={verContactos}
        onOpenChange={(abierto) => {
          setContactosAbierto(abierto);
          if (!abierto) setContactosPendiente(false);
        }}
      />
    </AccionesContext.Provider>
  );
}
