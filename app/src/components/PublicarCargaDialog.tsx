import { useState, type FormEvent } from 'react';
import { Calculator, Loader2, Share2 } from 'lucide-react';
import RutaInputs from '@/components/RutaInputs';
import IndicadorReferencia from '@/components/IndicadorReferencia';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MULTIPLICADORES_TIPO_CARGA, CONFIGURACIONES_VEHICULO, esAcarreo } from '@/data/mock';
import { referenciaSiceTac } from '@/lib/referencia';
import { apiFetch, ApiError } from '@/lib/api';
import { compartirCargaWhatsApp } from '@/lib/compartir';

type CargaParaCompartir = Parameters<typeof compartirCargaWhatsApp>[0];
import { useAuth } from '@/lib/use-auth';

export default function PublicarCargaDialog({
  open,
  onOpenChange,
  onPublicada,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPublicada: () => void;
}) {
  const { autenticado } = useAuth();
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [tipoCarga, setTipoCarga] = useState<string>('normal');
  const [toneladas, setToneladas] = useState(20);
  // El publicador pone el precio que quiera: se negocia por teléfono con el
  // transportador. La calculadora SICE-TAC es opcional (botón junto al precio)
  // y solo informa si la oferta está por debajo, nivelada o por encima.
  const [tipoPublicacion, setTipoPublicacion] = useState('NACIONAL');
  const [precio, setPrecio] = useState('');
  const [tarifaPorTon, setTarifaPorTon] = useState<number | null>(null);
  const [calculando, setCalculando] = useState(false);
  const referencia =
    tarifaPorTon != null && !esAcarreo(tipoPublicacion) ? referenciaSiceTac(tarifaPorTon, toneladas, tipoCarga) : 0;

  async function calcularReferencia() {
    setCalculando(true);
    setError(null);
    try {
      const ruta = await apiFetch<{ tarifaPorTon: number }>(
        `/api/geo/ruta?origen=${encodeURIComponent(origen.trim())}&destino=${encodeURIComponent(destino.trim())}`
      );
      setTarifaPorTon(ruta.tarifaPorTon);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos calcular la ruta. Revisa las ciudades.');
    } finally {
      setCalculando(false);
    }
  }
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [publicada, setPublicada] = useState<CargaParaCompartir | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!autenticado) return;
    setError(null);

    const form = new FormData(e.currentTarget);

    setCargando(true);
    try {
      const creada = await apiFetch<CargaParaCompartir>('/api/cargas', {
        method: 'POST',
        body: {
          titulo: String(form.get('titulo')),
          tipoCarga: MULTIPLICADORES_TIPO_CARGA.find((t) => t.id === tipoCarga)?.label ?? tipoCarga,
          origen: origen.trim(),
          destino: destino.trim(),
          toneladas,
          precio: Number(precio),
          fechaCarga: String(form.get('fechaCarga')),
          tipoPublicacion,
          vehiculoRequerido: String(form.get('vehiculoRequerido')),
        },
      });
      setPublicada(creada);
      onPublicada();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo publicar la carga');
    } finally {
      setCargando(false);
    }
  }

  function cerrar(open: boolean) {
    if (!open) {
      setPublicada(null);
      setOrigen('');
      setDestino('');
      setPrecio('');
      setTarifaPorTon(null);
    }
    onOpenChange(open);
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent className="sm:max-w-lg">
        {publicada ? (
          <div className="py-6 text-center">
            <p className="text-2xl font-extrabold tracking-tight text-zinc-950">¡Carga publicada!</p>
            <p className="mt-2 text-sm text-zinc-600">
              Ya aparece en el marketplace. Los transportadores te van a llamar para negociar el flete.
            </p>
            <p className="mt-4 text-sm text-zinc-600">
              ¿Tienes transportadores que ya te han cargado? Mándales el enlace de esta carga.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                className="h-12 gap-2 rounded-xl bg-emerald-600 px-6 font-semibold hover:bg-emerald-500"
                onClick={() => compartirCargaWhatsApp(publicada)}
              >
                <Share2 className="h-4 w-4" /> Enviar por WhatsApp
              </Button>
              <Button variant="outline" className="h-12 rounded-xl px-8 font-semibold" onClick={() => cerrar(false)}>
                Listo
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold tracking-tight text-zinc-950">Publicar carga</DialogTitle>
              <DialogDescription className="text-zinc-500">
                Gratis. Pon el flete que ofreces y negócialo directo con el transportador.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="carga-titulo" className="text-zinc-700">Título</Label>
                <Input id="carga-titulo" name="titulo" required placeholder="Ej. Café pergamino en sacos" />
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium text-zinc-700">Ruta</span>
                <RutaInputs
                  idPrefijo="carga"
                  origen={origen}
                  destino={destino}
                  onOrigen={(v) => { setOrigen(v); setTarifaPorTon(null); }}
                  onDestino={(v) => { setDestino(v); setTarifaPorTon(null); }}
                  requerido
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="carga-tipo" className="text-zinc-700">Tipo de carga</Label>
                  <Select value={tipoCarga} onValueChange={setTipoCarga}>
                    <SelectTrigger id="carga-tipo" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MULTIPLICADORES_TIPO_CARGA.map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="carga-toneladas" className="text-zinc-700">Toneladas</Label>
                  <Input
                    id="carga-toneladas"
                    type="number"
                    min={1}
                    max={34}
                    value={toneladas}
                    onChange={(e) => setToneladas(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="carga-tipo-publicacion" className="text-zinc-700">Tipo de publicación</Label>
                  <Select value={tipoPublicacion} onValueChange={setTipoPublicacion}>
                    <SelectTrigger id="carga-tipo-publicacion" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NACIONAL">Nacional</SelectItem>
                      <SelectItem value="URBANA">Urbana</SelectItem>
                      <SelectItem value="BARBACHA">Barbacha</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="carga-fecha" className="text-zinc-700">Fecha de carga</Label>
                  <Input id="carga-fecha" name="fechaCarga" type="date" required />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="carga-vehiculo" className="text-zinc-700">Vehículo requerido</Label>
                <Select name="vehiculoRequerido" defaultValue={CONFIGURACIONES_VEHICULO[0].label} required>
                  <SelectTrigger id="carga-vehiculo" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIGURACIONES_VEHICULO.map((v) => (
                      <SelectItem key={v.codigo} value={v.label}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <Label htmlFor="carga-precio" className="text-zinc-700">Flete que ofreces (COP)</Label>
                  <span className="text-xs font-medium text-zinc-500">Negociable con el transportador</span>
                </div>
                <Input
                  id="carga-precio"
                  type="number"
                  min={1}
                  required
                  placeholder="Ej. 2500000"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                />
                {!esAcarreo(tipoPublicacion) &&
                  (referencia ? (
                    <IndicadorReferencia precio={Number(precio)} referencia={referencia} />
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={calcularReferencia}
                      disabled={calculando || !origen.trim() || !destino.trim()}
                      className="w-full gap-2 rounded-xl border-zinc-300"
                    >
                      {calculando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
                      {calculando ? 'Calculando…' : 'Calculadora SICE-TAC: ¿mi oferta está bien?'}
                    </Button>
                  ))}
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <Button type="submit" disabled={cargando} className="h-12 w-full rounded-xl text-[15px] font-semibold">
                {cargando ? 'Publicando…' : 'Publicar carga gratis'}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
