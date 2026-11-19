export const URL_GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=com.descargoycargo.app';

// Botón propio (no la insignia oficial de Google, que no se puede alterar ni
// alojar sin su archivo): fondo negro como las insignias de las tiendas.
export default function BotonGooglePlay({ className = '' }: { className?: string }) {
  return (
    <a
      href={URL_GOOGLE_PLAY}
      target="_blank"
      rel="noopener"
      className={`inline-flex items-center gap-2.5 rounded-xl bg-zinc-950 px-4 py-2 text-white transition-colors hover:bg-zinc-800 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden>
        <path d="M5 3.5v17l14-8.5z" fill="currentColor" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] uppercase tracking-wider text-zinc-300">Descárgala en</span>
        <span className="block text-base font-semibold">Google Play</span>
      </span>
    </a>
  );
}
