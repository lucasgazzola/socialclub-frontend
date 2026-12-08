import { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  MapPin,
  Maximize2,
  Search,
  Ticket,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMisEntradas } from '@/features/entradas/hooks/useEntradas';
import {
  descargarEntradaPdf,
  descargarQR,
  descargarTodasEntradasPdf,
} from '@/features/entradas/utils/descargarEntradaPdf';
import { QrPantallaCompleta } from '@/features/entradas/components/QrPantallaCompleta';
import {
  SELLO_ESTADO,
  agruparPorEvento,
  claveEstadoEntrada,
  detalleEstadoEntrada,
  formatearFechaHora,
  type ClaveEstadoEntrada,
  type GrupoDeEntradas,
} from '@/features/entradas/utils/estadoEntrada';
import { ROUTES } from '@/routes/paths';
import { cn } from '@/lib/utils/cn';
import { PortalQRCode } from '../components/PortalQRCode';
import {
  PortalButton,
  PortalEmptyState,
  PortalSegmentedSwitch,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

type Pestania = 'PROXIMAS' | 'HISTORIAL';
/** Próximas trae hasta 50 (máximo de la API) para agrupar bien por evento. */
const POR_PAGINA: Record<Pestania, number> = { PROXIMAS: 50, HISTORIAL: 10 };

const TAG_ESTADO: Record<ClaveEstadoEntrada, { tono: 'active' | 'neutral' | 'pending' | 'danger'; label: string }> = {
  VALIDA: { tono: 'active', label: 'Válida' },
  USADA: { tono: 'neutral', label: 'Usada' },
  VENCIDA: { tono: 'pending', label: 'Vencida' },
  CANCELADA: { tono: 'danger', label: 'Cancelada' },
};

/**
 * US-52 · DT-57 · TASK-60 — Entradas del portal con diseño de ticket. Próximas
 * (las que sirven) e Historial (usadas y vencidas, también de eventos terminados
 * o cancelados), agrupadas por evento y con el QR a pantalla completa para la puerta.
 */
export function PortalEntradasPage() {
  const navigate = useNavigate();
  const [pestania, setPestania] = useState<Pestania>('PROXIMAS');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim());
      setPagina(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [busqueda]);

  const filtro = busquedaAplicada ? { search: busquedaAplicada } : {};
  const proximas = useMisEntradas({
    vigencia: 'PROXIMAS',
    ...filtro,
    ...(pestania === 'PROXIMAS' ? { page: pagina, limit: POR_PAGINA.PROXIMAS } : { page: 1, limit: 1 }),
  });
  const historial = useMisEntradas({
    vigencia: 'HISTORIAL',
    ...filtro,
    ...(pestania === 'HISTORIAL' ? { page: pagina, limit: POR_PAGINA.HISTORIAL } : { page: 1, limit: 1 }),
  });
  const activa = pestania === 'PROXIMAS' ? proximas : historial;
  const grupos = agruparPorEvento(activa.data?.items ?? []);
  const totalPaginas = activa.data?.totalPaginas ?? 1;

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title="Mis entradas"
        summary="Mostrá el QR en la puerta o descargalo. Las usadas y vencidas quedan en el historial."
        actions={
          <PortalButton variant="secondary" size="sm" onClick={() => navigate(ROUTES.eventos)}>
            Comprar entradas
          </PortalButton>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PortalSegmentedSwitch<Pestania>
          ariaLabel="Vigencia de las entradas"
          value={pestania}
          onChange={(nueva) => {
            setPestania(nueva);
            setPagina(1);
          }}
          tabs={[
            { value: 'PROXIMAS', label: 'Próximas', count: proximas.data?.total },
            { value: 'HISTORIAL', label: 'Historial', count: historial.data?.total },
          ]}
        />
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Buscar por evento</span>
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--portal-text-muted)]"
            aria-hidden
          />
          <input
            data-testid="buscar-entradas-input"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por evento…"
            className="h-10 w-full rounded-[var(--radius-control)] border border-[var(--portal-border-input)] bg-[var(--portal-input-bg)] pl-9 pr-3 text-sm text-[var(--portal-text-primary)] placeholder:text-[var(--portal-text-muted)] focus:border-white/35 focus:outline-none focus:ring-2 focus:ring-white/10"
          />
        </label>
      </div>

      {activa.isLoading ? (
        <div className="flex h-48 items-center justify-center" aria-busy="true" aria-label="Cargando entradas">
          <PortalSpinner />
        </div>
      ) : activa.isError ? (
        <PortalSurface
          className="bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]"
          role="alert"
        >
          No se pudieron cargar tus entradas. Intentá recargar la página.
        </PortalSurface>
      ) : grupos.length ? (
        <div className="space-y-4">
          {grupos.map((grupo) => (
            <TicketEvento key={`${pestania}-${grupo.eventoId}`} grupo={grupo} />
          ))}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-end gap-2 text-xs text-[var(--portal-text-muted)]">
              <PortalButton variant="ghost" size="sm" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>
                <ChevronLeft size={14} /> Anterior
              </PortalButton>
              <span className="tabular-nums">
                Página {pagina} de {totalPaginas}
              </span>
              <PortalButton
                variant="ghost"
                size="sm"
                disabled={pagina >= totalPaginas}
                onClick={() => setPagina((p) => p + 1)}
              >
                Siguiente <ChevronRight size={14} />
              </PortalButton>
            </div>
          )}
        </div>
      ) : busquedaAplicada ? (
        <PortalEmptyState icon={<Search size={20} />} title="Sin resultados" description="No encontramos entradas para esa búsqueda." />
      ) : pestania === 'PROXIMAS' ? (
        <PortalEmptyState
          icon={<Ticket size={20} />}
          title="No tenés entradas para próximos eventos"
          description="Cuando compres una entrada va a aparecer acá, lista para mostrar en la puerta."
          action={
            <PortalButton variant="primary" size="sm" onClick={() => navigate(ROUTES.eventos)}>
              Ver eventos
            </PortalButton>
          }
        />
      ) : (
        <PortalEmptyState
          icon={<Ticket size={20} />}
          title="Tu historial está vacío"
          description="Acá vas a ver las entradas que ya usaste y las de eventos que terminaron."
        />
      )}
    </div>
  );
}

/** Ticket de un evento: todas sus entradas en un carrusel de QR. */
function TicketEvento({ grupo }: { grupo: GrupoDeEntradas }) {
  const [indice, setIndice] = useState(0);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const entrada = grupo.entradas[Math.min(indice, grupo.entradas.length - 1)];
  const estado = claveEstadoEntrada(entrada);
  const vigente = estado === 'VALIDA';
  const vigentes = grupo.entradas.filter((e) => claveEstadoEntrada(e) === 'VALIDA');
  const cantidad = grupo.entradas.length;
  const nombre = grupo.evento?.nombre ?? 'Evento';
  const tag = TAG_ESTADO[estado];

  return (
    <PortalSurface
      data-testid={`entradas-evento-${grupo.eventoId}`}
      aria-label={`Entradas para ${nombre}`}
      role="article"
      className={cn(
        'relative grid grid-cols-1 overflow-hidden sm:grid-cols-[1fr_212px]',
        !vigente && 'opacity-80',
      )}
    >
      <div className="flex flex-col justify-center gap-4 p-4 sm:p-5">
        <div>
          <span data-testid={`entrada-badge-${entrada.id}`}>
            <PortalTag tone={tag.tono} dot>
              {tag.label}
            </PortalTag>
          </span>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2
              className={cn(
                'text-lg font-semibold tracking-[-0.02em]',
                vigente
                  ? 'text-[var(--portal-text-primary)]'
                  : 'text-[var(--portal-text-secondary)]',
              )}
            >
              {nombre}
            </h2>
            {cantidad > 1 && (
              <span className="text-xs font-normal text-[var(--portal-text-muted)] tabular-nums">
                {cantidad} entradas
              </span>
            )}
          </div>

          <dl className="mt-2 space-y-1 text-xs text-[var(--portal-text-secondary)]">
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Fecha</dt>
              <CalendarDays size={13} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden />
              <dd className="capitalize tabular-nums">{formatearFechaHora(grupo.evento?.fechaEvento)}</dd>
            </div>
            {grupo.evento?.lugarAcreditacion && (
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Lugar</dt>
                <MapPin size={13} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden />
                <dd>{grupo.evento.lugarAcreditacion}</dd>
              </div>
            )}
          </dl>

          {!vigente && (
            <p className="mt-2.5 text-xs text-[var(--portal-text-muted)]">
              {detalleEstadoEntrada(entrada)}
            </p>
          )}
        </div>

        {vigente && (
          <div className="flex flex-wrap gap-2">
            <PortalButton variant="primary" size="sm" onClick={() => setPantallaCompleta(true)}>
              <Maximize2 size={14} /> Mostrar en la puerta
            </PortalButton>
            <PortalButton
              variant="secondary"
              size="sm"
              onClick={() => (vigentes.length > 1 ? descargarTodasEntradasPdf(vigentes) : descargarEntradaPdf(entrada))}
            >
              <FileText size={14} /> {vigentes.length > 1 ? 'PDF con todas' : 'PDF'}
            </PortalButton>
            <PortalButton variant="secondary" size="sm" onClick={() => descargarQR(entrada)} aria-label="Descargar el QR como imagen">
              <Download size={14} /> QR
            </PortalButton>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center justify-center gap-2 border-t border-dashed border-[var(--portal-border-subtle)] bg-[var(--portal-surface-0)]/60 p-4 sm:border-l sm:border-t-0 sm:p-5">
        <div className="relative">
          <div className={cn('rounded-[2px] bg-white p-2', !vigente && 'opacity-35 grayscale')}>
            <PortalQRCode value={entrada.token} size={132} />
          </div>
          {estado !== 'VALIDA' && (
            <span
              aria-hidden
              className={cn(
                'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 border-[3px] bg-[var(--portal-surface-0)]/90 px-3 py-1 text-sm font-black tracking-[0.2em]',
                estado === 'USADA' && 'border-white/40 text-[var(--portal-text-secondary)]',
                estado === 'VENCIDA' && 'border-amber-400 text-[var(--portal-warning-text)]',
                estado === 'CANCELADA' && 'border-rose-400 text-[var(--portal-danger-text)]',
              )}
            >
              {SELLO_ESTADO[estado]}
            </span>
          )}
        </div>
        <p className="break-all text-center font-mono text-[10px] leading-tight text-[var(--portal-text-muted)]">
          {entrada.token}
        </p>
        {cantidad > 1 && (
          <div className="flex items-center gap-3 text-xs text-[var(--portal-text-secondary)]">
            <button
              type="button"
              aria-label="Entrada anterior"
              disabled={indice === 0}
              onClick={() => setIndice((i) => Math.max(i - 1, 0))}
              className="rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] p-1.5 transition-colors hover:border-[var(--portal-border-hover)] disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <span aria-live="polite" className="tabular-nums">
              {indice + 1} de {cantidad}
            </span>
            <button
              type="button"
              aria-label="Entrada siguiente"
              disabled={indice === cantidad - 1}
              onClick={() => setIndice((i) => Math.min(i + 1, cantidad - 1))}
              className="rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] p-1.5 transition-colors hover:border-[var(--portal-border-hover)] disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      {pantallaCompleta && (
        <QrPantallaCompleta
          entradas={vigentes}
          indiceInicial={Math.max(0, vigentes.findIndex((e) => e.id === entrada.id))}
          onCerrar={() => setPantallaCompleta(false)}
        />
      )}
    </PortalSurface>
  );
}
