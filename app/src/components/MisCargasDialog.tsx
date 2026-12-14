import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatCOP } from '@/data/mock';
import { apiFetch, ApiError } from '@/lib/api';

interface MiCarga {
  id: number;
  titulo: string;
  origen: string;
  destino: string;
  fechaCarga: string;
  precio: number;
  estado: 'DISPONIBLE' | 'PAUSADA';
}

// Mis cargas del publicador: desactivar / volver a activar con un toque.
// El recordatorio "¿sigue disponible?" (correo y push) abre esto con ?mis_cargas.
export default function MisCargasDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mis cargas</DialogTitle>
          <DialogDescription>
            Si ya despachaste una carga, aunque haya sido por fuera de Descargo &amp; Cargo, desactívala para que los
            transportadores no pierdan el viaje.
          </DialogDescription>
        </DialogHeader>
        {/* DialogContent se desmonta al cerrar, así que cada apertura pide la lista de nuevo. */}
        <Lista />
      </DialogContent>
    </Dialog>
  );
}

function Lista() {
  const [items, setItems] = useState<MiCarga[] | null>(null);
  const [error, setError] = useState(false);
  const [cambiando, setCambiando] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<MiCarga[]>('/api/cargas/mias')
      .then(setItems)
      .catch(() => setError(true));
  }, []);

  async function cambiar(c: MiCarga) {
    const activa = c.estado === 'PAUSADA';
    setCambiando(c.id);
    try {
      const { estado } = await apiFetch<{ estado: MiCarga['estado'] }>(`/api/cargas/${c.id}/estado`, {
        method: 'PATCH',
        body: { activa },
      });
      setItems((prev) => prev?.map((x) => (x.id === c.id ? { ...x, estado } : x)) ?? null);
      window.dispatchEvent(new Event('cargas:publicada'));
      toast.success(activa ? 'Carga activa otra vez' : 'Carga desactivada', {
        description: activa ? 'Ya aparece en el listado.' : 'Ya no aparece en el listado. La puedes volver a activar aquí.',
      });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'No se pudo cambiar la carga');
    } finally {
      setCambiando(null);
    }
  }

  if (error) return <p className="text-sm text-red-600">No pudimos cargar tus cargas. Inténtalo de nuevo.</p>;
  if (!items)
    return (
      <p className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
      </p>
    );
  if (items.length === 0) return <p className="text-sm text-zinc-600">No tienes cargas publicadas.</p>;

  return (
    <ul className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto">
      {items.map((c) => {
        const activa = c.estado === 'DISPONIBLE';
        return (
          <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-zinc-950">
                {c.origen} → {c.destino}
              </p>
              <p className="truncate text-sm text-zinc-500">
                {c.titulo} · {formatCOP(c.precio)}
              </p>
              <p className={`mt-1 text-xs font-semibold ${activa ? 'text-emerald-700' : 'text-zinc-500'}`}>
                {activa ? 'Activa: se ve en el listado' : 'Desactivada'}
              </p>
            </div>
            <Button
              size="sm"
              variant={activa ? 'outline' : 'default'}
              disabled={cambiando === c.id}
              onClick={() => cambiar(c)}
              className="shrink-0 rounded-lg"
            >
              {cambiando === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : activa ? 'Desactivar' : 'Volver a activar'}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
