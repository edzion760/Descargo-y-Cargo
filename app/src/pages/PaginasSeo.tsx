import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import AccionesProvider from '@/components/AccionesProvider';
import Navbar from '@/sections/Navbar';
import Marketplace from '@/sections/Marketplace';
import Calculadora from '@/sections/Calculadora';
import Footer from '@/sections/Footer';
import { RUTAS } from '@/lib/paginas-seo';

// Páginas pensadas para Google: cada una tiene su URL, y el servidor les pone
// título y descripción propios (ver lib/paginas-seo.ts).

function Pagina({ children }: { children: ReactNode }) {
  return (
    <AccionesProvider>
      <div className="min-h-screen bg-white text-zinc-950">
        <Navbar />
        <main>{children}</main>
        <Footer />
      </div>
    </AccionesProvider>
  );
}

function Encabezado({ antetitulo, titulo, children }: { antetitulo: string; titulo: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-4 pt-12 sm:px-6 sm:pt-16">
      <p className="text-sm font-semibold text-orange-600">{antetitulo}</p>
      <h1 className="mt-2 max-w-3xl text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">{titulo}</h1>
      <div className="mt-4 max-w-2xl space-y-3 text-[15px] leading-relaxed text-zinc-600">{children}</div>
    </section>
  );
}

export function PaginaCalculadora() {
  return (
    <Pagina>
      <Encabezado antetitulo="Gratis, sin registrarte" titulo="Calculadora SICE-TAC">
        <p>
          Calcula la referencia SICE-TAC de cualquier ruta de carga en Colombia con la distancia real por carretera,
          el peso y el tipo de mercancía. Es una guía para negociar: el flete lo acuerdan quien despacha y el
          transportador.
        </p>
      </Encabezado>
      <Calculadora consulta={null} />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-bold">Rutas con cargas publicadas</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {RUTAS.map((r) => (
            <li key={r.url}>
              <a href={r.url} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-50">
                Carga {r.origen} – {r.destino} <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Pagina>
  );
}

export function PaginaRuta() {
  const { ruta } = useParams();
  const r = RUTAS.find((x) => x.url === `/cargas/${ruta}`);
  if (!r) return <Navigate to="/" replace />;

  return (
    <Pagina>
      <Encabezado antetitulo="Rutas de carga" titulo={`Carga ${r.origen} – ${r.destino}`}>
        <p>
          Cargas de {r.origen} a {r.destino} para camión sencillo y turbo. El flete se negocia directo entre quien
          despacha y el transportador; abajo tienes la referencia SICE-TAC de la ruta como guía.
        </p>
        <p>Regístrate gratis para ver el flete y el contacto de cada carga, y te avisamos al celular cuando salga carga en esta ruta.</p>
      </Encabezado>
      <div className="mx-auto flex max-w-7xl flex-wrap gap-3 px-4 sm:px-6">
        <a href="/?transportador" className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-3 text-sm font-semibold text-white hover:bg-zinc-800">
          Soy transportador: registrarme gratis <ArrowRight className="h-4 w-4" />
        </a>
        <a href="/?publicar" className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-5 py-3 text-sm font-semibold hover:bg-zinc-50">
          Tengo carga: publicar gratis
        </a>
      </div>
      <Marketplace
        busqueda={{ origen: r.origen, destino: r.destino }}
        onLimpiarBusqueda={() => window.location.assign('/#cargas')}
      />
      <Calculadora consulta={{ origen: r.origen, destino: r.destino, n: 0 }} toneladasIniciales={8} />
    </Pagina>
  );
}
