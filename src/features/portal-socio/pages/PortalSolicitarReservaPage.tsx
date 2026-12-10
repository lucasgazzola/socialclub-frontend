import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Layers,
  Lock,
  MapPin,
  Search,
  Send,
  Users,
} from 'lucide-react';
import {
  HORAS_FIN,
  HORAS_INICIO,
  hoyClubIso,
  instanteClubDesdeIso,
} from '@/features/reservas/components/CalendarioDisponibilidad';
import {
  useDisponibilidadEspacio,
  useEspaciosParaReserva,
  usePresupuestoReserva,
  useSolicitarReserva,
} from '@/features/reservas/hooks/useReservas';
import {
  formatearPesos,
  type EspacioParaReserva,
  type IntervaloOcupado,
  type Reserva,
} from '@/features/reservas/types';
import { isoADisplay } from '@/lib/utils/fecha';
import { cn } from '@/lib/utils/cn';
import { ROUTES } from '@/routes/paths';
import { resolverImagenEspacioUrl } from '@/features/espacios/utils/imagenEspacio';
import {
  PortalButton,
  PortalEmptyState,
  PortalFieldInput,
  PortalFieldSelect,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function rangoMesIso(mes: Date): { desde: string; hasta: string } {
  const anio = mes.getFullYear();
  const m = mes.getMonth();
  const ultimoDia = new Date(anio, m + 1, 0).getDate();
  const mm = String(m + 1).padStart(2, '0');
  return {
    desde: `${anio}-${mm}-01`,
    hasta: `${anio}-${mm}-${String(ultimoDia).padStart(2, '0')}`,
  };
}

function mananaIso(): string {
  const [a, m, d] = hoyClubIso().split('-').map(Number);
  const next = new Date(Date.UTC(a, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

type FiltroModalidad = 'TODOS' | 'POR_HORA' | 'DIA_COMPLETO';

interface GrupoEspacioCatalogo {
  espacio: EspacioParaReserva;
  subespacios: EspacioParaReserva[];
}

/**
 * Agrupa espacios principales con sus subespacios activos para el catálogo.
 * Si un subespacio está activo pero su padre no aparece en la lista, se muestra como card propia.
 */
function agruparEspaciosCatalogo(espacios: EspacioParaReserva[]): GrupoEspacioCatalogo[] {
  const porId = new Map<number, EspacioParaReserva>();
  for (const e of espacios) porId.set(e.id, e);

  const hijosPorPadre = new Map<number, EspacioParaReserva[]>();
  const huerfanos: EspacioParaReserva[] = [];

  for (const e of espacios) {
    if (e.espacioPadreId != null) {
      if (porId.has(e.espacioPadreId)) {
        const lista = hijosPorPadre.get(e.espacioPadreId) ?? [];
        lista.push(e);
        hijosPorPadre.set(e.espacioPadreId, lista);
      } else {
        huerfanos.push(e);
      }
    }
  }

  const grupos: GrupoEspacioCatalogo[] = [];
  for (const e of espacios) {
    if (e.espacioPadreId === null) {
      grupos.push({
        espacio: e,
        subespacios: hijosPorPadre.get(e.id) ?? [],
      });
    }
  }
  for (const h of huerfanos) {
    grupos.push({ espacio: h, subespacios: [] });
  }
  return grupos;
}

function coincideBusquedaEspacio(e: EspacioParaReserva, q: string): boolean {
  if (!q) return true;
  const texto = [
    e.nombre,
    e.ubicacion ?? '',
    e.descripcion ?? '',
    e.tipo,
    e.espacioPadre?.nombre ?? '',
    ...e.disciplinas.map((d) => d.nombre),
  ]
    .join(' ')
    .toLowerCase();
  return texto.includes(q);
}

/**
 * US-59 — Catálogo de espacios (con soporte jerárquico de subespacios) + solicitud de reserva
 * 100% nativa del Portal de Socios (modo claro y oscuro).
 */
export function PortalSolicitarReservaPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const espacioIdParam = Number(searchParams.get('espacioId') || 0);

  const {
    data: espacios = [],
    isLoading: cargandoEspacios,
    error: errorEspacios,
  } = useEspaciosParaReserva();

  const [espacioId, setEspacioId] = useState<number | null>(() =>
    espacioIdParam > 0 ? espacioIdParam : null,
  );
  const [busqueda, setBusqueda] = useState('');
  const [filtroModalidad, setFiltroModalidad] = useState<FiltroModalidad>('TODOS');
  const [mesActual, setMesActual] = useState<Date>(() => {
    const [a, m] = hoyClubIso().split('-').map(Number);
    return new Date(a, m - 1, 1);
  });
  const [fecha, setFecha] = useState<string>('');
  const [horaInicio, setHoraInicio] = useState<string>('18:00');
  const [horaFin, setHoraFin] = useState<string>('20:00');
  const [reservaCreada, setReservaCreada] = useState<Reserva | null>(null);

  // Sincroniza deep-link (?espacioId=X) cuando cambia la URL o cargan los espacios
  useEffect(() => {
    if (espacios.length === 0) return;
    if (espacioIdParam > 0) {
      const existe = espacios.some((e) => e.id === espacioIdParam);
      if (existe) {
        setEspacioId(espacioIdParam);
      }
    } else if (espacioId !== null && !espacios.some((e) => e.id === espacioId)) {
      setEspacioId(null);
    }
  }, [espacios, espacioIdParam, espacioId]);

  const espacioSeleccionado = useMemo(
    () => (espacioId !== null ? (espacios.find((e) => e.id === espacioId) ?? null) : null),
    [espacios, espacioId],
  );

  const gruposCatalogo = useMemo(() => agruparEspaciosCatalogo(espacios), [espacios]);

  const tieneAmbasModalidades = useMemo(() => {
    const mods = new Set(espacios.map((e) => e.modalidad));
    return mods.has('POR_HORA') && mods.has('DIA_COMPLETO');
  }, [espacios]);

  const gruposFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return gruposCatalogo
      .map(({ espacio, subespacios }) => {
        const padreCoincideModalidad =
          filtroModalidad === 'TODOS' || espacio.modalidad === filtroModalidad;
        const padreCoincideTexto = coincideBusquedaEspacio(espacio, q);

        const subsFiltrados = subespacios.filter((sub) => {
          const modOk = filtroModalidad === 'TODOS' || sub.modalidad === filtroModalidad;
          if (!modOk) return false;
          // Si la búsqueda coincide con el padre, mantenemos todos sus subespacios visibles
          return padreCoincideTexto || coincideBusquedaEspacio(sub, q);
        });

        const mostrarPadre =
          (padreCoincideModalidad && padreCoincideTexto) || subsFiltrados.length > 0;
        if (!mostrarPadre) return null;

        return {
          espacio,
          subespacios: subsFiltrados,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [gruposCatalogo, busqueda, filtroModalidad]);

  // Familia del espacio seleccionado (padre + todos sus subespacios activos) para cambio rápido en el Paso 2
  const familiaSeleccionada = useMemo(() => {
    if (!espacioSeleccionado) return null;
    const padreId = espacioSeleccionado.espacioPadreId ?? espacioSeleccionado.id;
    const padre = espacios.find((e) => e.id === padreId) ?? null;
    const hijos = espacios.filter((e) => e.espacioPadreId === padreId);
    if (hijos.length === 0) return null;
    return {
      nombrePadre: padre?.nombre ?? espacioSeleccionado.espacioPadre?.nombre ?? espacioSeleccionado.nombre,
      padre,
      hijos,
    };
  }, [espacioSeleccionado, espacios]);

  useEffect(() => {
    if (!espacioSeleccionado) return;
    if (espacioSeleccionado.modalidad === 'DIA_COMPLETO' && fecha && fecha <= hoyClubIso()) {
      setFecha(mananaIso());
    }
  }, [espacioSeleccionado, fecha]);

  const { desde, hasta } = useMemo(() => rangoMesIso(mesActual), [mesActual]);

  const { data: disponibilidad, isFetching: cargandoDisponibilidad } = useDisponibilidadEspacio(
    espacioSeleccionado?.id ?? null,
    desde,
    hasta,
  );

  const presupuestoInput = useMemo(() => {
    if (!espacioSeleccionado || !fecha) return null;
    if (espacioSeleccionado.modalidad === 'POR_HORA') {
      if (!horaInicio || !horaFin || horaFin <= horaInicio) return null;
      return {
        espacioId: espacioSeleccionado.id,
        fecha,
        horaInicio,
        horaFin,
      };
    }
    return {
      espacioId: espacioSeleccionado.id,
      fecha,
    };
  }, [espacioSeleccionado, fecha, horaInicio, horaFin]);

  const {
    data: presupuesto,
    isFetching: cargandoPresupuesto,
    error: errorPresupuesto,
  } = usePresupuestoReserva(presupuestoInput);

  const solicitarMutation = useSolicitarReserva();

  const handleSeleccionarEspacio = (id: number) => {
    setEspacioId(id);
    setFecha('');
    setReservaCreada(null);
    solicitarMutation.reset();
    setSearchParams({ espacioId: String(id) }, { replace: true });
  };

  const handleVolverAlCatalogo = () => {
    setEspacioId(null);
    setFecha('');
    setReservaCreada(null);
    solicitarMutation.reset();
    setSearchParams({}, { replace: true });
  };

  const handleEnviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!espacioSeleccionado || !fecha || !presupuesto?.disponible) return;
    const res = await solicitarMutation.mutateAsync({
      espacioId: espacioSeleccionado.id,
      fecha,
      ...(espacioSeleccionado.modalidad === 'POR_HORA' ? { horaInicio, horaFin } : {}),
    });
    setReservaCreada(res.reserva);
  };

  if (reservaCreada) {
    return (
      <div className="max-w-2xl space-y-6">
        <PortalTitleBar
          title="Solicitud de reserva enviada"
          summary="Tu pedido quedó registrado y pasará a evaluación administrativa."
        />

        <PortalSurface className="space-y-5 p-6">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--portal-success-bg)] text-[var(--portal-success-text)]">
              <CheckCircle2 size={20} />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--portal-text-primary)]">Solicitud registrada</h2>
                <PortalTag tone="pending" dot>
                  Pendiente de aprobación
                </PortalTag>
              </div>
              <p className="text-xs leading-relaxed text-[var(--portal-text-secondary)]">
                Te avisaremos cuando la administración evalúe el turno. No tenés que abonar nada
                hasta que sea aprobada.
              </p>
            </div>
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] bg-[var(--portal-input-bg)] p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--portal-text-muted)]">
              Código de seguimiento
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-[var(--portal-text-primary)] tabular-nums">
              {reservaCreada.codigo}
            </p>

            <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--portal-border-subtle)] pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--portal-text-muted)]">Espacio</dt>
                <dd className="mt-0.5 font-medium text-[var(--portal-text-primary)]">{reservaCreada.espacio.nombre}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--portal-text-muted)]">Turno</dt>
                <dd className="mt-0.5 font-medium text-[var(--portal-text-primary)] tabular-nums">
                  {reservaCreada.turno}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--portal-text-muted)]">Presupuesto total</dt>
                <dd className="mt-0.5 font-medium text-[var(--portal-text-primary)] tabular-nums">
                  {formatearPesos(reservaCreada.montoTotal)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--portal-text-muted)]">
                  Seña requerida tras aprobación
                </dt>
                <dd className="mt-0.5 font-medium text-[var(--portal-text-primary)] tabular-nums">
                  {formatearPesos(reservaCreada.montoSena)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--portal-border-subtle)] pt-4">
            <PortalButton variant="primary" onClick={() => navigate(ROUTES.misReservas)}>
              Ir a Mis solicitudes
            </PortalButton>
            <PortalButton
              variant="secondary"
              onClick={handleVolverAlCatalogo}
            >
              Hacer otra solicitud
            </PortalButton>
          </div>
        </PortalSurface>
      </div>
    );
  }

  // Título estable de la pantalla de detalle: si pertenece a una familia, siempre muestra el espacio principal
  const tituloDetalle = familiaSeleccionada
    ? familiaSeleccionada.nombrePadre
    : espacioSeleccionado?.espacioPadre?.nombre ?? espacioSeleccionado?.nombre ?? 'Reservar espacio';

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title={espacioSeleccionado ? tituloDetalle : 'Reservar espacio'}
        summary={
          espacioSeleccionado
            ? familiaSeleccionada
              ? 'Elegí el sector o el espacio completo, consultá su calendario y revisá el presupuesto antes de solicitar.'
              : 'Elegí fecha, consultá la disponibilidad y revisá el presupuesto y la seña antes de enviar tu solicitud.'
            : 'Elegí el espacio que querés reservar para consultar fechas disponibles y tarifas.'
        }
        actions={
          espacioSeleccionado ? (
            <PortalButton variant="secondary" size="sm" onClick={handleVolverAlCatalogo}>
              <ArrowLeft size={14} />
              Cambiar espacio
            </PortalButton>
          ) : undefined
        }
      />

      {cargandoEspacios && (
        <div className="flex h-48 items-center justify-center">
          <PortalSpinner />
        </div>
      )}

      {errorEspacios && (
        <PortalSurface className="border-rose-500/30 bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]">
          No se pudieron cargar los espacios disponibles. Intentá nuevamente.
        </PortalSurface>
      )}

      {!cargandoEspacios && !errorEspacios && espacios.length === 0 && (
        <PortalEmptyState
          icon={<Building2 size={20} />}
          title="Sin espacios disponibles"
          description="No hay espacios habilitados para reservas en este momento."
        />
      )}

      {/* PASO 1: Catálogo visual de espacios con agrupación de subespacios */}
      {!cargandoEspacios && !errorEspacios && espacios.length > 0 && !espacioSeleccionado && (
        <div className="space-y-5">
          {(gruposCatalogo.length > 1 || tieneAmbasModalidades) && (
            <PortalSurface className="p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-3 text-[var(--portal-text-muted)]"
                    aria-hidden="true"
                  />
                  <PortalFieldInput
                    id="buscar-espacio-catalogo"
                    value={busqueda}
                    placeholder="Buscar espacio, sector o ubicación…"
                    className="pl-9"
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>

                {tieneAmbasModalidades && (
                  <div
                    role="group"
                    aria-label="Filtrar por modalidad"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {(
                      [
                        { value: 'TODOS', label: 'Todos' },
                        { value: 'POR_HORA', label: 'Por hora' },
                        { value: 'DIA_COMPLETO', label: 'Día completo' },
                      ] as const
                    ).map((opt) => {
                      const activo = filtroModalidad === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={activo}
                          onClick={() => setFiltroModalidad(opt.value)}
                          className={cn(
                            'inline-flex h-9 items-center rounded-[var(--radius-control)] border px-3 text-xs font-medium transition-colors cursor-pointer sm:h-8',
                            activo
                              ? 'border-transparent bg-[var(--portal-accent)] text-white'
                              : 'border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] text-[var(--portal-text-secondary)] hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-primary)]',
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </PortalSurface>
          )}

          {gruposFiltrados.length === 0 ? (
            <PortalEmptyState
              icon={<Building2 size={20} />}
              title="No encontramos espacios con ese filtro"
              description="Probá limpiando la búsqueda o cambiando la modalidad."
              action={
                <PortalButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setBusqueda('');
                    setFiltroModalidad('TODOS');
                  }}
                >
                  Limpiar filtros
                </PortalButton>
              }
            />
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {gruposFiltrados.map(({ espacio, subespacios }) => (
                <EspacioCatalogoCard
                  key={espacio.id}
                  espacio={espacio}
                  subespacios={subespacios}
                  onSeleccionar={handleSeleccionarEspacio}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* PASO 2: Disponibilidad, horarios y presupuesto del espacio seleccionado */}
      {espacioSeleccionado && (
        <form onSubmit={handleEnviar} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            {/* 1. Selector de subespacios (si es divisible) o ficha compacta (si es espacio simple) */}
            <PortalSurface className="overflow-hidden">
              {(() => {
                const imagenDetalle = resolverImagenEspacioUrl(
                  espacioSeleccionado.imagenUrl ?? familiaSeleccionada?.padre?.imagenUrl,
                );
                if (!imagenDetalle) return null;
                return (
                  <div className="relative h-44 w-full overflow-hidden border-b border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] sm:h-52">
                    <img
                      src={imagenDetalle}
                      alt={espacioSeleccionado.nombre}
                      className="h-full w-full object-cover"
                    />
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent"
                      aria-hidden="true"
                    />
                  </div>
                );
              })()}
              <div className="space-y-4 p-5">
              {familiaSeleccionada ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-xs font-medium text-[var(--portal-text-secondary)]">
                      <Layers size={13} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                      <span>Elegí qué querés reservar</span>
                    </h2>
                    <span className="text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                      {formatearPesos(espacioSeleccionado.precio)}{' '}
                      <span className="text-xs font-normal text-[var(--portal-text-muted)]">
                        {espacioSeleccionado.modalidad === 'POR_HORA' ? '/ hora' : '/ día'}
                      </span>
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label={`Sectores de ${familiaSeleccionada.nombrePadre}`}
                    className="flex flex-wrap gap-2"
                  >
                    {familiaSeleccionada.padre && (
                      <button
                        type="button"
                        aria-pressed={espacioSeleccionado.id === familiaSeleccionada.padre.id}
                        onClick={() => handleSeleccionarEspacio(familiaSeleccionada.padre!.id)}
                        className={cn(
                          'inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                          espacioSeleccionado.id === familiaSeleccionada.padre.id
                            ? 'border-transparent bg-[var(--portal-accent)] text-white'
                            : 'border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)]',
                        )}
                      >
                        <span>Espacio completo</span>
                        <span className="opacity-75 tabular-nums">
                          · {formatearPesos(familiaSeleccionada.padre.precio)}
                        </span>
                      </button>
                    )}
                    {familiaSeleccionada.hijos.map((sub) => {
                      const activo = espacioSeleccionado.id === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          aria-pressed={activo}
                          onClick={() => handleSeleccionarEspacio(sub.id)}
                          className={cn(
                            'inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                            activo
                              ? 'border-transparent bg-[var(--portal-accent)] text-white'
                              : 'border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)]',
                          )}
                        >
                          <span>{sub.nombre}</span>
                          <span className="opacity-75 tabular-nums">· {formatearPesos(sub.precio)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--portal-border-subtle)] pt-3 text-xs text-[var(--portal-text-secondary)]">
                    <PortalTag tone="neutral">
                      {espacioSeleccionado.modalidad === 'POR_HORA' ? 'Por hora' : 'Día completo'}
                    </PortalTag>
                    {espacioSeleccionado.descuentoSocio > 0 && (
                      <PortalTag tone="active">
                        {espacioSeleccionado.descuentoSocio}% OFF socios al día
                      </PortalTag>
                    )}
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Users size={13} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                      Capacidad: {espacioSeleccionado.capacidadMaxima} personas
                    </span>
                    {espacioSeleccionado.ubicacion && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={13} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                        {espacioSeleccionado.ubicacion}
                      </span>
                    )}
                  </div>

                  {espacioSeleccionado.descripcion && (
                    <p className="text-xs leading-relaxed text-[var(--portal-text-muted)]">
                      {espacioSeleccionado.descripcion}
                    </p>
                  )}

                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--portal-text-muted)]">
                    <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {espacioSeleccionado.espacioPadreId === null
                        ? 'Al reservar el espacio completo se bloquean automáticamente sus subespacios en ese turno.'
                        : 'Si el espacio completo ya está reservado en ese turno, este sector figurará ocupado.'}
                    </span>
                  </p>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--portal-text-secondary)]">
                      <PortalTag tone="neutral">
                        {espacioSeleccionado.modalidad === 'POR_HORA' ? 'Por hora' : 'Día completo'}
                      </PortalTag>
                      {espacioSeleccionado.descuentoSocio > 0 && (
                        <PortalTag tone="active">
                          {espacioSeleccionado.descuentoSocio}% OFF socios al día
                        </PortalTag>
                      )}
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users size={13} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                        Capacidad: {espacioSeleccionado.capacidadMaxima} personas
                      </span>
                      {espacioSeleccionado.ubicacion && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={13} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                          {espacioSeleccionado.ubicacion}
                        </span>
                      )}
                    </div>

                    <div className="whitespace-nowrap text-right tabular-nums">
                      <span className="text-base font-semibold text-[var(--portal-text-primary)]">
                        {formatearPesos(espacioSeleccionado.precio)}
                      </span>{' '}
                      <span className="text-xs text-[var(--portal-text-muted)]">
                        {espacioSeleccionado.modalidad === 'POR_HORA' ? '/ hora' : '/ día'}
                      </span>
                    </div>
                  </div>

                  {espacioSeleccionado.descripcion && (
                    <p className="text-xs leading-relaxed text-[var(--portal-text-muted)]">
                      {espacioSeleccionado.descripcion}
                    </p>
                  )}
                </>
              )}
              </div>
            </PortalSurface>

            {/* 2. Calendario y horarios */}
            <PortalSurface className="space-y-5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-medium text-[var(--portal-text-secondary)]">
                  Seleccioná fecha
                  {espacioSeleccionado.modalidad === 'POR_HORA' ? ' y horario' : ''}
                </h2>
                {espacioSeleccionado.modalidad === 'DIA_COMPLETO' && (
                  <span className="text-[11px] text-[var(--portal-text-muted)]">
                    Disponible a partir de mañana
                  </span>
                )}
              </div>

              <PortalCalendarioDisponibilidad
                modalidad={espacioSeleccionado.modalidad}
                mesActual={mesActual}
                onCambiarMes={setMesActual}
                ocupados={disponibilidad?.ocupados ?? []}
                cargando={cargandoDisponibilidad}
                fechaSeleccionada={fecha}
                onSeleccionarFecha={(f) => {
                  setFecha(f);
                  solicitarMutation.reset();
                }}
                horaInicio={horaInicio}
                horaFin={horaFin}
                onCambiarHorario={(ini, fin) => {
                  setHoraInicio(ini);
                  setHoraFin(fin);
                  solicitarMutation.reset();
                }}
              />
            </PortalSurface>
          </div>

          {/* Panel derecho: Resumen y presupuesto */}
          <aside className="lg:col-span-5 xl:col-span-4">
            <PortalSurface className="p-5 lg:sticky lg:top-24">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--portal-text-primary)]">
                <CalendarCheck
                  size={16}
                  className="shrink-0 text-[var(--portal-text-muted)]"
                  aria-hidden="true"
                />
                Resumen y presupuesto
              </h2>
              {familiaSeleccionada && (
                <p className="mt-1 text-xs text-[var(--portal-text-muted)]">
                  {espacioSeleccionado.espacioPadreId === null
                    ? 'Espacio completo'
                    : espacioSeleccionado.nombre}
                </p>
              )}

              {!fecha && (
                <p className="mt-3 text-xs leading-relaxed text-[var(--portal-text-secondary)]">
                  Seleccioná una fecha en el calendario para ver la disponibilidad y el presupuesto
                  estimado.
                </p>
              )}

              {fecha && cargandoPresupuesto && (
                <div className="mt-6 flex items-center gap-2.5 text-xs text-[var(--portal-text-secondary)]">
                  <PortalSpinner className="h-4 w-4" />
                  <span>Calculando presupuesto…</span>
                </div>
              )}

              {fecha && errorPresupuesto && (
                <div className="mt-4 rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] p-3 text-xs text-[var(--portal-danger-text)]">
                  {(errorPresupuesto as { response?: { data?: { message?: string } } })?.response
                    ?.data?.message ?? 'No se pudo calcular el presupuesto para ese turno.'}
                </div>
              )}

              {presupuesto && !cargandoPresupuesto && (
                <div className="mt-4 space-y-4">
                  <div
                    className={cn(
                      'flex items-start gap-2 rounded-[var(--radius-control)] p-3 text-xs font-medium',
                      presupuesto.disponible
                        ? 'bg-[var(--portal-success-bg)] text-[var(--portal-success-text)]'
                        : 'bg-[var(--portal-danger-bg)] text-[var(--portal-danger-text)]',
                    )}
                  >
                    {presupuesto.disponible ? (
                      <>
                        <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                        <span>Espacio disponible para el turno seleccionado.</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={15} className="mt-0.5 shrink-0" />
                        <span>
                          No disponible: {presupuesto.conflictos[0]?.detalle ?? 'Horario ocupado'}
                        </span>
                      </>
                    )}
                  </div>

                  <dl className="space-y-2.5 border-t border-[var(--portal-border-subtle)] pt-3.5 text-xs">
                    <div className="flex items-center justify-between text-[var(--portal-text-secondary)]">
                      <dt>Fecha</dt>
                      <dd className="font-medium text-[var(--portal-text-primary)] tabular-nums">{isoADisplay(fecha)}</dd>
                    </div>
                    <div className="flex items-center justify-between text-[var(--portal-text-secondary)]">
                      <dt>Modalidad</dt>
                      <dd className="font-medium text-[var(--portal-text-primary)] tabular-nums">
                        {presupuesto.modalidad === 'POR_HORA'
                          ? `${presupuesto.cantidad} ${presupuesto.cantidad === 1 ? 'hora' : 'horas'} (${horaInicio}–${horaFin})`
                          : 'Día completo'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-[var(--portal-text-secondary)]">
                      <dt>Tarifa regular</dt>
                      <dd className="tabular-nums">{formatearPesos(presupuesto.montoRegular)}</dd>
                    </div>
                    {presupuesto.aplicaTarifaSocio && presupuesto.descuentoAplicado > 0 && (
                      <div className="flex items-center justify-between text-[var(--portal-success-text)]">
                        <dt>Descuento socio al día</dt>
                        <dd className="font-medium tabular-nums">
                          -{formatearPesos(presupuesto.descuentoAplicado)}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-[var(--portal-border-subtle)] pt-2.5 text-sm font-semibold text-[var(--portal-text-primary)]">
                      <dt>Total estimado</dt>
                      <dd className="text-base tabular-nums">
                        {formatearPesos(presupuesto.montoTotal)}
                      </dd>
                    </div>
                  </dl>

                  {presupuesto.esSocio && !presupuesto.alDia && (
                    <div className="flex items-start gap-2 rounded-[var(--radius-control)] bg-[var(--portal-warning-bg)] p-3 text-xs text-[var(--portal-warning-text)]">
                      <Info size={14} className="mt-0.5 shrink-0" />
                      <span>
                        Tenés {presupuesto.cuotasAdeudadas}{' '}
                        {presupuesto.cuotasAdeudadas === 1
                          ? 'cuota pendiente'
                          : 'cuotas pendientes'}
                        . El descuento de socio aplica solo estando al día.
                      </span>
                    </div>
                  )}

                  <div className="rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] p-3 text-xs">
                    <p className="font-semibold text-[var(--portal-text-primary)] tabular-nums">
                      Seña obligatoria: {formatearPesos(presupuesto.montoSena)}
                    </p>
                    <p className="mt-1 leading-relaxed text-[var(--portal-text-muted)]">
                      No abonás nada ahora. Si se acepta tu solicitud, tendrás que pagar esta seña
                      para confirmar.
                    </p>
                  </div>

                  {solicitarMutation.error && (
                    <div className="rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] p-3 text-xs text-[var(--portal-danger-text)]">
                      {(solicitarMutation.error as { response?: { data?: { message?: string } } })
                        ?.response?.data?.message ?? 'No se pudo enviar la solicitud.'}
                    </div>
                  )}

                  <PortalButton
                    type="submit"
                    variant="primary"
                    className="w-full"
                    disabled={!presupuesto.disponible || solicitarMutation.isPending}
                  >
                    <Send size={15} />
                    {solicitarMutation.isPending ? 'Enviando solicitud…' : 'Solicitar reserva'}
                  </PortalButton>
                </div>
              )}
            </PortalSurface>
          </aside>
        </form>
      )}
    </div>
  );
}

function PortalCalendarioDisponibilidad({
  modalidad,
  mesActual,
  onCambiarMes,
  ocupados,
  cargando = false,
  fechaSeleccionada,
  onSeleccionarFecha,
  horaInicio,
  horaFin,
  onCambiarHorario,
}: {
  modalidad: 'POR_HORA' | 'DIA_COMPLETO';
  mesActual: Date;
  onCambiarMes: (nuevoMes: Date) => void;
  ocupados: IntervaloOcupado[];
  cargando?: boolean;
  fechaSeleccionada: string;
  onSeleccionarFecha: (fecha: string) => void;
  horaInicio: string;
  horaFin: string;
  onCambiarHorario: (horaInicio: string, horaFin: string) => void;
}) {
  const anio = mesActual.getFullYear();
  const mes = mesActual.getMonth();
  const hoyIso = hoyClubIso();
  const ahoraMs = Date.now();

  const primerDiaSemana = (new Date(anio, mes, 1).getDay() + 6) % 7; // 0 = Lun
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();

  const intervalosMs = ocupados.map((o) => ({
    ...o,
    inicioMs: new Date(o.inicio).getTime(),
    finMs: new Date(o.fin).getTime(),
  }));

  const conflictoEnRango = (inicioMs: number, finMs: number) =>
    intervalosMs.find((i) => i.inicioMs < finMs && inicioMs < i.finMs);

  const estadoDia = (fechaIso: string) => {
    const esPasado = modalidad === 'DIA_COMPLETO' ? fechaIso <= hoyIso : fechaIso < hoyIso;
    if (esPasado) {
      return {
        deshabilitado: true,
        ocupadoTotal: false,
        parcial: false,
        motivo: 'Fecha no disponible',
      };
    }

    const diaInicioMs = instanteClubDesdeIso(fechaIso, '00:00').getTime();
    const diaFinMs = instanteClubDesdeIso(fechaIso, '24:00').getTime();
    const conflictosDia = intervalosMs.filter((i) => i.inicioMs < diaFinMs && diaInicioMs < i.finMs);

    if (modalidad === 'DIA_COMPLETO') {
      const ocupado = conflictosDia.length > 0;
      return {
        deshabilitado: ocupado,
        ocupadoTotal: ocupado,
        parcial: false,
        motivo: ocupado ? conflictosDia[0].detalle : '',
      };
    }

    let bloquesLibres = 0;
    for (let i = 0; i < HORAS_INICIO.length; i++) {
      const sInicio = instanteClubDesdeIso(fechaIso, HORAS_INICIO[i]).getTime();
      const sFin = instanteClubDesdeIso(fechaIso, HORAS_FIN[i]).getTime();
      const yaPaso = sInicio <= ahoraMs;
      if (!yaPaso && !conflictoEnRango(sInicio, sFin)) {
        bloquesLibres++;
      }
    }

    return {
      deshabilitado: bloquesLibres === 0,
      ocupadoTotal: bloquesLibres === 0 && conflictosDia.length > 0,
      parcial: bloquesLibres > 0 && conflictosDia.length > 0,
      motivo: conflictosDia[0]?.detalle ?? '',
    };
  };

  // Grilla fija de 6 semanas (42 celdas) para evitar saltos de dimensión entre meses
  const celdas: (number | null)[] = Array.from({ length: 42 }, (_, idx) => {
    const numDia = idx - primerDiaSemana + 1;
    return numDia >= 1 && numDia <= diasEnMes ? numDia : null;
  });

  const bloquesDiaSeleccionado =
    modalidad === 'POR_HORA' && fechaSeleccionada
      ? HORAS_INICIO.map((hIni, idx) => {
          const hFin = HORAS_FIN[idx];
          const sInicio = instanteClubDesdeIso(fechaSeleccionada, hIni).getTime();
          const sFin = instanteClubDesdeIso(fechaSeleccionada, hFin).getTime();
          const conflicto = conflictoEnRango(sInicio, sFin);
          const yaPaso = sInicio <= ahoraMs;
          return {
            hIni,
            hFin,
            ocupado: Boolean(conflicto) || yaPaso,
            detalle: conflicto?.detalle ?? (yaPaso ? 'Horario pasado' : ''),
          };
        })
      : [];

  const handleClickBloque = (hIni: string, hFin: string) => {
    if (!horaInicio || !horaFin || hIni < horaInicio || hFin <= horaFin) {
      onCambiarHorario(hIni, hFin);
      return;
    }
    const idxIni = HORAS_INICIO.indexOf(horaInicio);
    const idxFin = HORAS_FIN.indexOf(hFin);
    const hayBloqueOcupadoEnMedio = bloquesDiaSeleccionado
      .slice(idxIni, idxFin + 1)
      .some((b) => b.ocupado);
    if (hayBloqueOcupadoEnMedio) {
      onCambiarHorario(hIni, hFin);
    } else {
      onCambiarHorario(horaInicio, hFin);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onCambiarMes(new Date(anio, mes - 1, 1))}
            aria-label="Mes anterior"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] transition-colors hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>

          <div className="text-sm font-semibold tracking-tight text-[var(--portal-text-primary)] tabular-nums">
            {MESES[mes]} {anio}
            {cargando && (
              <span className="ml-2 text-xs font-normal text-[var(--portal-text-muted)]">
                Actualizando…
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onCambiarMes(new Date(anio, mes + 1, 1))}
            aria-label="Mes siguiente"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] transition-colors hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--portal-text-muted)]">
          {DIAS_SEMANA.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {celdas.map((dia, idx) => {
            if (dia === null) {
              return <div key={`vacio-${idx}`} className="h-10" aria-hidden="true" />;
            }

            const fechaIso = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
            const { deshabilitado, ocupadoTotal, parcial, motivo } = estadoDia(fechaIso);
            const seleccionado = fechaSeleccionada === fechaIso;
            const esHoy = fechaIso === hoyIso;

            return (
              <button
                key={fechaIso}
                type="button"
                disabled={deshabilitado}
                title={motivo || undefined}
                aria-pressed={seleccionado}
                aria-label={`Día ${fechaIso}${deshabilitado ? ' no disponible' : ''}`}
                onClick={() => onSeleccionarFecha(fechaIso)}
                className={cn(
                  'relative flex h-10 flex-col items-center justify-center rounded-[var(--radius-control)] text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                  seleccionado
                    ? 'border border-white/15 bg-[var(--portal-accent)] font-semibold text-white'
                    : deshabilitado
                      ? 'cursor-not-allowed border border-transparent bg-white/[0.01] text-[var(--portal-text-muted)]/35 line-through'
                      : cn(
                          'cursor-pointer border border-[var(--portal-border-subtle)] bg-[var(--portal-input-bg)] font-medium text-[var(--portal-text-primary)] hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)]',
                          esHoy && 'border-[var(--portal-border-hover)]',
                        ),
                )}
              >
                <span>{dia}</span>
                {parcial && !seleccionado && (
                  <span
                    className="absolute bottom-1 h-1 w-1 rounded-full bg-amber-400"
                    aria-hidden="true"
                  />
                )}
                {ocupadoTotal && <span className="sr-only">Ocupado</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--portal-border-subtle)] pt-3 text-[11px] text-[var(--portal-text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--portal-border-input)] bg-[var(--portal-input-bg)]" />
            Disponible
          </span>
          {modalidad === 'POR_HORA' && (
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Con horarios ocupados
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-white/[0.06]" />
            No disponible
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--portal-accent)]" />
            Seleccionado
          </span>
        </div>
      </div>

      {modalidad === 'POR_HORA' && fechaSeleccionada && (
        <div className="space-y-3.5 border-t border-[var(--portal-border-subtle)] pt-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xs font-semibold text-[var(--portal-text-primary)] tabular-nums">
              <Clock size={14} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
              Horarios para el {isoADisplay(fechaSeleccionada)}
            </h3>

            <div className="grid grid-cols-2 gap-2.5 sm:w-64">
              <PortalFieldSelect
                id="hora-inicio-select"
                label="Desde"
                aria-label="Hora de inicio"
                value={horaInicio}
                options={HORAS_INICIO.map((h) => ({ value: h, label: h }))}
                onChange={(e) => {
                  const nuevaIni = e.target.value;
                  const idxIni = HORAS_INICIO.indexOf(nuevaIni);
                  const finValida =
                    horaFin > nuevaIni ? horaFin : (HORAS_FIN[idxIni] ?? '24:00');
                  onCambiarHorario(nuevaIni, finValida);
                }}
              />
              <PortalFieldSelect
                id="hora-fin-select"
                label="Hasta"
                aria-label="Hora de fin"
                value={horaFin}
                options={HORAS_FIN.filter((h) => h > horaInicio).map((h) => ({
                  value: h,
                  label: h,
                }))}
                onChange={(e) => onCambiarHorario(horaInicio, e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-6">
            {bloquesDiaSeleccionado.map((b) => {
              const enRango = !b.ocupado && b.hIni >= horaInicio && b.hFin <= horaFin;
              return (
                <button
                  key={b.hIni}
                  type="button"
                  disabled={b.ocupado}
                  title={b.detalle || `${b.hIni} a ${b.hFin}`}
                  onClick={() => handleClickBloque(b.hIni, b.hFin)}
                  className={cn(
                    'flex h-9 items-center justify-center gap-1 rounded-[var(--radius-control)] border px-2 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                    b.ocupado
                      ? 'cursor-not-allowed border-transparent bg-white/[0.015] text-[var(--portal-text-muted)]/35 line-through'
                      : enRango
                        ? 'cursor-pointer border-white/15 bg-[var(--portal-accent)] font-semibold text-white'
                        : 'cursor-pointer border-[var(--portal-border-subtle)] bg-[var(--portal-input-bg)] text-[var(--portal-text-secondary)] hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-primary)]',
                  )}
                >
                  {b.ocupado && <Lock size={11} className="shrink-0" aria-hidden="true" />}
                  <span>
                    {b.hIni}–{b.hFin}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[var(--portal-text-muted)]">
            Hacé clic en un bloque libre para iniciar y en otro posterior para extender el turno.
          </p>
        </div>
      )}
    </div>
  );
}

interface EspacioCatalogoCardProps {
  espacio: EspacioParaReserva;
  subespacios: EspacioParaReserva[];
  onSeleccionar: (id: number) => void;
}

/**
 * Tarjeta de espacio del catálogo del Portal de Socios.
 * Si el espacio es divisible, agrupa sus subespacios activos como accesos directos
 * dentro de la misma card para evitar duplicación visual en el catálogo.
 */
function EspacioCatalogoCard({
  espacio,
  subespacios,
  onSeleccionar,
}: EspacioCatalogoCardProps) {
  const tieneSubespacios = subespacios.length > 0;
  const preciosDisponibles = tieneSubespacios
    ? [espacio.precio, ...subespacios.map((s) => s.precio)]
    : [espacio.precio];
  const precioMinimo = Math.min(...preciosDisponibles);
  const muestraDesde = tieneSubespacios && precioMinimo < espacio.precio;
  const unidadPrecio = espacio.modalidad === 'POR_HORA' ? '/ hora' : '/ día';
  const imagenSrc = resolverImagenEspacioUrl(espacio.imagenUrl);

  return (
    <PortalSurface
      data-testid={`espacio-card-${espacio.id}`}
      className="group flex h-full flex-col justify-between overflow-hidden transition-colors duration-150 hover:border-[var(--portal-border-hover)]"
    >
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)]">
          {imagenSrc ? (
            <>
              <img
                src={imagenSrc}
                alt={espacio.nombre}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03]"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent"
                aria-hidden="true"
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--portal-text-muted)]/60">
              <Building2 size={28} aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="space-y-3 p-5 pb-0">
          {/* 1. Título a ancho completo (sin badge a la derecha que lo parta en 2 líneas) */}
          <div className="min-w-0 space-y-1">
            {espacio.espacioPadre && (
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--portal-text-muted)]">
                <Layers size={11} aria-hidden="true" />
                <span className="truncate">En {espacio.espacioPadre.nombre}</span>
              </p>
            )}
            <h2
              title={espacio.nombre}
              className="truncate text-[16px] font-semibold leading-snug tracking-[-0.015em] text-[var(--portal-text-primary)]"
            >
              {espacio.nombre}
            </h2>
          </div>

          {/* 2. Fila de badges siempre presente (modalidad + opcionales): mantiene misma altura en toda la fila */}
          <div className="flex min-h-[22px] flex-wrap items-center gap-1.5">
            <PortalTag tone="neutral">
              {espacio.modalidad === 'POR_HORA' ? 'Por hora' : 'Día completo'}
            </PortalTag>
            {espacio.descuentoSocio > 0 && (
              <PortalTag tone="active">{espacio.descuentoSocio}% OFF socios</PortalTag>
            )}
            {tieneSubespacios && (
              <PortalTag tone="membership">
                <Layers size={11} className="mr-1 shrink-0" aria-hidden="true" />
                {subespacios.length} {subespacios.length === 1 ? 'sector' : 'sectores'} o completo
              </PortalTag>
            )}
          </div>

          {/* 3. Metadata alineada al mismo nivel en todas las cards */}
          <div className="space-y-1 text-xs text-[var(--portal-text-secondary)]">
            <p className="flex items-center gap-1.5 tabular-nums">
              <Users size={13} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden="true" />
              <span>Hasta {espacio.capacidadMaxima} personas</span>
            </p>
            {espacio.ubicacion && (
              <p className="flex items-center gap-1.5">
                <MapPin size={13} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden="true" />
                <span className="truncate">{espacio.ubicacion}</span>
              </p>
            )}
          </div>

          {/* 4. Descripción */}
          {espacio.descripcion && (
            <p className="line-clamp-2 text-xs leading-relaxed text-[var(--portal-text-muted)]">
              {espacio.descripcion}
            </p>
          )}
        </div>
      </div>

      {/* Pie estrictamente uniforme (1 sola línea): todas las líneas divisoras quedan al mismo nivel */}
      <div className="mx-5 mt-5 flex items-center justify-between gap-3 border-t border-[var(--portal-border-subtle)] pb-5 pt-3.5">
        <div className="flex min-w-0 items-baseline gap-1 whitespace-nowrap tabular-nums">
          {muestraDesde && (
            <span className="text-[11px] font-medium text-[var(--portal-text-muted)]">Desde</span>
          )}
          <span className="text-[17px] font-semibold tracking-tight text-[var(--portal-text-primary)]">
            {formatearPesos(precioMinimo)}
          </span>
          <span className="text-[11px] text-[var(--portal-text-muted)]">{unidadPrecio}</span>
        </div>

        <PortalButton
          variant="primary"
          size="sm"
          className="h-9 shrink-0 px-4 sm:h-8 sm:px-3.5"
          onClick={() => onSeleccionar(espacio.id)}
        >
          Reservar
        </PortalButton>
      </div>
    </PortalSurface>
  );
}
