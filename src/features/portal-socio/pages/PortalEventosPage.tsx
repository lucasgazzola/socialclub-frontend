import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { FiltrarEventosParams } from '@/features/eventos/api/eventos.api';
import {
  formatFechaEvento,
  getEstadoVisual,
  ventaAbierta,
  type EstadoVisualConfig,
} from '@/features/eventos/helpers';
import { useEventos } from '@/features/eventos/hooks/useEventos';
import type { EstadoEventoBackend, Evento } from '@/features/eventos/types';
import { ROUTES } from '@/routes/paths';
import {
  PortalButton,
  PortalEmptyState,
  PortalEventoVisual,
  PortalFieldInput,
  PortalFieldSelect,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

const POR_PAGINA = 6;
const UMBRAL_CUPO_BAJO_POR_DEFECTO = 10;

interface BadgeEvento {
  label: string;
  tone: 'active' | 'pending' | 'danger' | 'neutral';
  dot?: boolean;
}

function obtenerBandaCerrada(estadoVisual: EstadoVisualConfig): string | null {
  switch (estadoVisual.key) {
    case 'VENTA_CERRADA':
      return 'Inscripción cerrada';
    case 'AGOTADO':
      return 'Entradas agotadas';
    case 'FINALIZADO':
      return 'Finalizado';
    case 'CANCELADO':
      return 'Cancelado';
    case 'VENTA_PROXIMA':
      return 'Venta próxima';
    default:
      return null;
  }
}

function obtenerBadgeEvento(
  evento: Evento,
  estadoVisual: EstadoVisualConfig,
): BadgeEvento | null {
  if (estadoVisual.key === 'EN_CURSO') {
    return { label: 'En curso', tone: 'active', dot: true };
  }

  // Solo muestra aviso de cupo si la venta sigue abierta y el restante es bajo
  if (
    ventaAbierta(evento) &&
    evento.requiereEntrada &&
    evento.entradasDisponibles != null &&
    evento.entradasDisponibles > 0
  ) {
    const umbralBajo =
      evento.capacidadMaxima != null && evento.capacidadMaxima > 0
        ? Math.min(UMBRAL_CUPO_BAJO_POR_DEFECTO, Math.max(1, Math.floor(evento.capacidadMaxima * 0.2)))
        : UMBRAL_CUPO_BAJO_POR_DEFECTO;

    if (evento.entradasDisponibles <= umbralBajo) {
      return {
        label:
          evento.entradasDisponibles === 1
            ? 'Último lugar'
            : `Últimos ${evento.entradasDisponibles} lugares`,
        tone: 'pending',
      };
    }
  }

  return null;
}

/**
 * Catálogo de eventos exclusivo del Portal de Socios y Participantes.
 */
export function PortalEventosPage() {
  const [pagina, setPagina] = useState(1);
  const [search, setSearch] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [ordenar, setOrdenar] = useState<FiltrarEventosParams['ordenar']>('fecha');
  const [estado, setEstado] = useState<EstadoEventoBackend | ''>('');
  const [filtrosMovilAbiertos, setFiltrosMovilAbiertos] = useState(false);
  const [acumulados, setAcumulados] = useState<{
    clave: string;
    ultimaPagina: number;
    items: Evento[];
  }>({
    clave: '',
    ultimaPagina: 0,
    items: [],
  });

  const claveFiltros = `${search}|${fechaDesde}|${fechaHasta}|${ordenar ?? ''}|${estado}`;

  const params: FiltrarEventosParams = {
    pagina,
    porPagina: POR_PAGINA,
    ...(search ? { search } : {}),
    ...(fechaDesde ? { fechaDesde } : {}),
    ...(fechaHasta ? { fechaHasta } : {}),
    ...(ordenar ? { ordenar } : {}),
    ...(estado ? { estado } : {}),
  };

  const { data: paginado, isLoading, isFetching, isError } = useEventos(params);
  const totalPaginas = paginado?.totalPaginas ?? 1;
  const total = paginado?.total ?? 0;

  useEffect(() => {
    if (!paginado?.items) return;
    setAcumulados((prev) => {
      if (pagina === 1 || prev.clave !== claveFiltros) {
        const mismos =
          prev.clave === claveFiltros &&
          prev.ultimaPagina === 1 &&
          prev.items.length === paginado.items.length &&
          prev.items.every((item, i) => item.id === paginado.items[i]?.id);
        if (mismos) return prev;
        return { clave: claveFiltros, ultimaPagina: 1, items: paginado.items };
      }
      const existentes = new Set(prev.items.map((e) => e.id));
      const nuevos = paginado.items.filter((e) => !existentes.has(e.id));
      if (nuevos.length === 0 && prev.ultimaPagina === pagina) return prev;
      return { clave: claveFiltros, ultimaPagina: pagina, items: [...prev.items, ...nuevos] };
    });
  }, [paginado, pagina, claveFiltros]);

  const eventos =
    acumulados.clave === claveFiltros && acumulados.items.length > 0
      ? acumulados.items
      : (paginado?.items ?? []);
  const cargandoInicial = isLoading && pagina === 1;
  const cargandoMas = Boolean(isFetching) && pagina > 1;
  const hayMas = pagina < totalPaginas && eventos.length < total;

  const cantidadFiltrosAvanzados =
    (fechaDesde ? 1 : 0) +
    (fechaHasta ? 1 : 0) +
    (estado ? 1 : 0) +
    (ordenar !== 'fecha' ? 1 : 0);

  const tieneFiltrosActivos = Boolean(search || cantidadFiltrosAvanzados > 0);

  function limpiarFiltros() {
    setSearch('');
    setFechaDesde('');
    setFechaHasta('');
    setOrdenar('fecha');
    setEstado('');
    setPagina(1);
  }

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title="Eventos del club"
        summary="Los próximos aparecen primero. Podés acotar por estado o por fecha."
      />

      <PortalSurface className="p-3.5 sm:p-4">
        {/* Móvil (<sm): buscador + botón Filtros en una sola línea para que el primer evento se vea arriba del pliegue */}
        <div className="space-y-3 sm:hidden">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-3 text-[var(--portal-text-muted)]"
                aria-hidden="true"
              />
              <PortalFieldInput
                id="buscar-evento-movil"
                value={search}
                placeholder="Buscar evento o sede…"
                className="pl-9"
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPagina(1);
                }}
              />
            </div>

            <PortalButton
              type="button"
              variant="secondary"
              aria-expanded={filtrosMovilAbiertos}
              aria-controls="filtros-eventos-movil"
              onClick={() => setFiltrosMovilAbiertos((prev) => !prev)}
              className="shrink-0 gap-1.5 px-3"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Filtros</span>
              {cantidadFiltrosAvanzados > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--portal-accent)] px-1 text-[10px] font-semibold text-white tabular-nums">
                  {cantidadFiltrosAvanzados}
                </span>
              )}
            </PortalButton>
          </div>

          {filtrosMovilAbiertos && (
            <div
              id="filtros-eventos-movil"
              className="portal-accordion-panel space-y-3 border-t border-[var(--portal-border-subtle)] pt-3"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <PortalFieldInput
                  id="evento-desde-movil"
                  type="date"
                  label="Desde"
                  value={fechaDesde}
                  onChange={(e) => {
                    setFechaDesde(e.target.value);
                    setPagina(1);
                  }}
                />
                <PortalFieldInput
                  id="evento-hasta-movil"
                  type="date"
                  label="Hasta"
                  value={fechaHasta}
                  onChange={(e) => {
                    setFechaHasta(e.target.value);
                    setPagina(1);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <PortalFieldSelect
                  id="estado-evento-movil"
                  label="Estado"
                  value={estado}
                  onChange={(e) => {
                    setEstado(e.target.value as EstadoEventoBackend | '');
                    setPagina(1);
                  }}
                  options={[
                    { value: '', label: 'Todos' },
                    { value: 'PUBLICADO', label: 'Publicados' },
                    { value: 'FINALIZADO', label: 'Finalizados' },
                    { value: 'CANCELADO', label: 'Cancelados' },
                  ]}
                />
                <PortalFieldSelect
                  id="ordenar-evento-movil"
                  label="Ordenar"
                  value={ordenar}
                  onChange={(e) => {
                    setOrdenar(e.target.value as FiltrarEventosParams['ordenar']);
                    setPagina(1);
                  }}
                  options={[
                    { value: 'fecha', label: 'Más próximos' },
                    { value: 'nombre', label: 'Alfabético (A-Z)' },
                    { value: 'precio', label: 'Menor precio' },
                  ]}
                />
              </div>

              {tieneFiltrosActivos && (
                <div className="flex justify-end">
                  <PortalButton variant="ghost" size="sm" onClick={limpiarFiltros}>
                    Limpiar filtros
                  </PortalButton>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tablet y Desktop (sm+): barra completa en grilla */}
        <div className="hidden grid-cols-2 gap-3 sm:grid lg:grid-cols-5">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-3 text-[var(--portal-text-muted)]"
              aria-hidden="true"
            />
            <PortalFieldInput
              id="buscar-evento"
              value={search}
              placeholder="Buscar evento o sede…"
              className="pl-9"
              onChange={(e) => {
                setSearch(e.target.value);
                setPagina(1);
              }}
            />
          </div>

          <PortalFieldInput
            id="evento-desde"
            type="date"
            aria-label="Desde fecha"
            value={fechaDesde}
            onChange={(e) => {
              setFechaDesde(e.target.value);
              setPagina(1);
            }}
          />

          <PortalFieldInput
            id="evento-hasta"
            type="date"
            aria-label="Hasta fecha"
            value={fechaHasta}
            onChange={(e) => {
              setFechaHasta(e.target.value);
              setPagina(1);
            }}
          />

          <PortalFieldSelect
            id="estado-evento"
            aria-label="Filtrar por estado del evento"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value as EstadoEventoBackend | '');
              setPagina(1);
            }}
            options={[
              { value: '', label: 'Todos los estados' },
              { value: 'PUBLICADO', label: 'Publicados' },
              { value: 'FINALIZADO', label: 'Finalizados' },
              { value: 'CANCELADO', label: 'Cancelados' },
            ]}
          />

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <PortalFieldSelect
                id="ordenar-evento"
                aria-label="Ordenar eventos"
                value={ordenar}
                onChange={(e) => {
                  setOrdenar(e.target.value as FiltrarEventosParams['ordenar']);
                  setPagina(1);
                }}
                options={[
                  { value: 'fecha', label: 'Más próximos' },
                  { value: 'nombre', label: 'Alfabético (A-Z)' },
                  { value: 'precio', label: 'Menor precio' },
                ]}
              />
            </div>
            {tieneFiltrosActivos && (
              <PortalButton variant="ghost" size="sm" onClick={limpiarFiltros}>
                Limpiar
              </PortalButton>
            )}
          </div>
        </div>
      </PortalSurface>

      {cargandoInicial ? (
        <div className="flex h-48 items-center justify-center">
          <PortalSpinner />
        </div>
      ) : isError ? (
        <PortalSurface className="bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]">
          No se pudo cargar el calendario de eventos.
        </PortalSurface>
      ) : eventos.length === 0 ? (
        <PortalEmptyState
          icon={<CalendarPlus size={20} />}
          title="No encontramos eventos"
          description={
            tieneFiltrosActivos
              ? 'Probá ampliando el rango de fechas o limpiando los filtros de búsqueda.'
              : 'Todavía no hay eventos publicados en el calendario.'
          }
          action={
            tieneFiltrosActivos ? (
              <PortalButton variant="secondary" size="sm" onClick={limpiarFiltros}>
                Restablecer filtros
              </PortalButton>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {eventos.map((evento) => {
              const estadoVisual = getEstadoVisual(evento);
              const badge = obtenerBadgeEvento(evento, estadoVisual);
              const bandaCerrada = obtenerBandaCerrada(estadoVisual);
              const habilitadoComprar = ventaAbierta(evento);

              return (
                <PortalSurface
                  key={evento.id}
                  data-testid={`evento-card-${evento.id}`}
                  className={`group relative flex w-full flex-col justify-between overflow-hidden hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] md:max-w-[306px] ${
                    habilitadoComprar ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div className="flex flex-1 flex-col">
                    <div className="relative">
                      <PortalEventoVisual
                        nombre={evento.nombre}
                        imageUrl={evento.imageUrl}
                        tempImageUrl={evento.tempImageUrl}
                        logoSize={54}
                        className="aspect-square w-full border-b border-[var(--portal-border-subtle)]"
                      />
                      {bandaCerrada && (
                        <div
                          data-testid={`banda-cerrada-${evento.id}`}
                          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-y border-[var(--portal-border-subtle)] bg-[var(--portal-surface-0)]/80 px-3 py-2 text-center backdrop-blur-[2px]"
                        >
                          <span className="text-sm font-semibold tracking-[-0.01em] text-[var(--portal-text-primary)]">
                            {bandaCerrada}
                          </span>
                        </div>
                      )}
                      {badge && (
                        <div className="absolute top-3 right-3">
                          <PortalTag
                            tone={badge.tone}
                            dot={badge.dot}
                            className="backdrop-blur-md"
                          >
                            {badge.label}
                          </PortalTag>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                          {habilitadoComprar ? (
                            <Link
                              to={ROUTES.comprarEntradas(evento.id)}
                              className="after:absolute after:inset-0 focus:outline-none focus-visible:underline"
                            >
                              {evento.nombre}
                            </Link>
                          ) : (
                            <span>{evento.nombre}</span>
                          )}
                        </h2>

                        {evento.lugarAcreditacion && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--portal-text-secondary)]">
                            <MapPin size={13} className="shrink-0 text-[var(--portal-text-muted)]" />
                            <span className="truncate">{evento.lugarAcreditacion}</span>
                          </div>
                        )}

                        {evento.descripcion && (
                          <p className="mt-2.5 line-clamp-2 min-h-[2.45rem] overflow-hidden text-ellipsis text-xs leading-relaxed text-[var(--portal-text-muted)]">
                            {evento.descripcion}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--portal-border-subtle)] pt-3.5">
                        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[var(--portal-text-secondary)] tabular-nums">
                          <Calendar size={13} className="shrink-0 text-[var(--portal-text-muted)]" />
                          <span className="truncate">{formatFechaEvento(evento.fechaEvento)}</span>
                        </div>

                        <div className="relative z-10 flex shrink-0 items-center">
                          {habilitadoComprar ? (
                            <Link
                              to={ROUTES.comprarEntradas(evento.id)}
                              className="inline-flex h-9 items-center justify-center rounded-[var(--radius-control)] border border-white/10 bg-[var(--portal-accent)] px-4 text-xs font-medium text-white transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[var(--portal-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 active:scale-[0.97] sm:h-8 sm:px-3.5"
                            >
                              Comprar
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled
                              aria-disabled="true"
                              className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] px-4 text-xs font-medium text-[var(--portal-text-muted)] opacity-75 sm:h-8 sm:px-3.5"
                            >
                              Comprar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </PortalSurface>
              );
            })}
          </div>

          {(hayMas || cargandoMas) && (
            <div className="flex flex-col items-center gap-3 pt-4">
              <PortalButton
                variant="primary"
                className="min-w-[168px]"
                disabled={cargandoMas}
                onClick={() => setPagina((p) => p + 1)}
              >
                Cargar más
              </PortalButton>
              {cargandoMas && (
                <PortalSpinner className="h-7 w-7 border-[3px] border-transparent border-t-[var(--portal-accent-text)] border-r-[var(--portal-accent-text)]" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
