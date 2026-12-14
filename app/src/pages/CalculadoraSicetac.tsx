import AccionesProvider from '@/components/AccionesProvider';
import Navbar from '@/sections/Navbar';
import Calculadora from '@/sections/Calculadora';
import Footer from '@/sections/Footer';

// /calculadora-sicetac: la calculadora en su propia URL para que Google la
// encuentre. El servidor le pone título y descripción propios
// (server/src/seo.js, con los datos de data/paginasSeo.json).
export default function CalculadoraSicetac() {
  return (
    <AccionesProvider>
      <div className="min-h-screen bg-white text-zinc-950">
        <Navbar />
        <main>
          <section className="mx-auto max-w-7xl px-4 pb-4 pt-12 sm:px-6 sm:pt-16">
            <p className="text-sm font-semibold text-orange-600">Gratis, sin registrarte</p>
            <h1 className="mt-2 max-w-3xl text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
              Calculadora SICE-TAC
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-zinc-600">
              Calcula la referencia SICE-TAC de cualquier ruta de carga en Colombia con la distancia real por
              carretera, el peso y el tipo de mercancía. Es una guía para negociar: el flete lo acuerdan quien despacha
              y el transportador.
            </p>
          </section>
          <Calculadora consulta={null} />
        </main>
        <Footer />
      </div>
    </AccionesProvider>
  );
}
