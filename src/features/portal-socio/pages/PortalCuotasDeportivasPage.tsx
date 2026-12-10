import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, ChevronDown, CreditCard, Dumbbell, History, Minus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMiHistorialDeportivo } from '@/features/pagos/hooks/useMiHistorialDeportivo';
import {
  useIniciarPagoDeportivo,
  useMisCuotasDeportivas,
} from '@/features/pagos/hooks/useMisCuotasDeportivas';
import type { CuotaDeportivaPendiente } from '@/features/pagos/types';
import { irAPagar } from '@/features/pasarela/hooks/usePasarela';
import { etiquetaMetodoPago } from '@/features/pasarela/types';
import { ROUTES } from '@/routes/paths';
import { cn } from '@/lib/utils/cn';
import { PortalConfirmarPagoModal } from '../components/PortalModals';
import {
  PortalButton,
  PortalCuotasResumenBand,
  PortalEmptyState,
  PortalSegmentedSwitch,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

const MESES_ES = [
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

const LIMITE_INICIAL_POR_DISCIPLINA = 6;

function formatearPeriodo(periodo: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(periodo.trim());
  if (!match) return periodo;
  const anio = match[1];
  const mes = Number(match[2]);
  if (mes < 1 || mes > 12) return periodo;
  return `${MESES_ES[mes - 1]} ${anio}`;
}

interface GrupoDisciplina {
  claveGrupo: string;
  disciplinaId: number;
  titulo: string;
  cuotas: CuotaDeportivaPendiente[];
  subtotal: number;
}

interface DisciplinaHeaderCheckboxProps {
  id: string;
  titulo: string;
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}

function DisciplinaHeaderCheckbox({
  id,
  titulo,
  checked,
  indeterminate,
  onChange,
}: DisciplinaHeaderCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <div className="relative flex h-4 w-4 shrink-0 items-center justify-center">
      <label htmlFor={id} className="sr-only">
        Seleccionar todas las cuotas de {titulo}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        checked={checked}
        aria-checked={indeterminate ? 'mixed' : checked}
        onChange={onChange}
        className={cn(
          'peer h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-[2px] border transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--portal-surface-2)]',
          checked || indeterminate
            ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)]'
            : 'border-[var(--portal-border-input)] bg-transparent hover:border-[var(--portal-border-hover)]',
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-white"
      >
        {indeterminate ? (
          <Minus size={11} strokeWidth={3} />
        ) : checked ? (
          <Check size={11} strokeWidth={3} />
        ) : null}
      </span>
    </div>
  );
}

/**
 * Gestión de cuotas deportivas con plantilla visual unificada a Cuota social,
 * acordeones accesibles por disciplina y barra sticky inferior para el pago.
 */
export function PortalCuotasDeportivasPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const baseId = useId();

  const rawDisciplinaParam =
    searchParams.get('disciplinaId') ??
    searchParams.get('disciplina') ??
    (location.state as { disciplinaId?: number | string } | null)?.disciplinaId;
  const parsedTargetId = rawDisciplinaParam != null ? Number(rawDisciplinaParam) : NaN;
  const targetDisciplinaId =
    Number.isFinite(parsedTargetId) && parsedTargetId > 0 ? parsedTargetId : null;

  const esOFueSocio = Boolean(
    usuario?.persona?.membresias && usuario.persona.membresias.length > 0,
  );
  const participa = Boolean(usuario?.persona?.tieneInscripciones);

  const {
    data: deportivas,
    isLoading: isLoadingDeportivas,
    isError,
    error,
  } = useMisCuotasDeportivas({
    enabled: esOFueSocio || participa,
  });
  const {
    data: historialDeportivo,
    isLoading: isLoadingHistorialDeportivo,
  } = useMiHistorialDeportivo({
    enabled: esOFueSocio || participa,
  });
  const iniciarPagoDeportivo = useIniciarPagoDeportivo();

  const [activeTab, setActiveTab] = useState<'pendientes' | 'historial'>('pendientes');
  const [selectedDeportivas, setSelectedDeportivas] = useState<string[]>([]);
  const [openOverrides, setOpenOverrides] = useState<Record<string, boolean>>({});
  const [showAllGrupos, setShowAllGrupos] = useState<Record<string, boolean>>({});
  const [isModalDeportivoOpen, setIsModalDeportivoOpen] = useState(false);

  const todasCrudas = deportivas?.cuotasPendientes ?? [];
  const historialPagos = useMemo(
    () =>
      [...(historialDeportivo?.pagos ?? [])].sort(
        (a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime(),
      ),
    [historialDeportivo?.pagos],
  );
  const cuotasDeportivas = useMemo(
    () =>
      todasCrudas
        .filter((cuota) => cuota.monto !== null)
        .sort((a, b) => a.periodo.localeCompare(b.periodo)),
    [todasCrudas],
  );

  const grupos = useMemo<GrupoDisciplina[]>(() => {
    const mapa = new Map<string, GrupoDisciplina>();
    for (const cuota of cuotasDeportivas) {
      const claveGrupo = `${cuota.disciplinaId}::${cuota.categoriaNombre ?? ''}`;
      const titulo = cuota.categoriaNombre
        ? `${cuota.disciplinaNombre} · ${cuota.categoriaNombre}`
        : cuota.disciplinaNombre;
      const existente = mapa.get(claveGrupo);
      if (existente) {
        existente.cuotas.push(cuota);
        existente.subtotal += cuota.monto ?? 0;
      } else {
        mapa.set(claveGrupo, {
          claveGrupo,
          disciplinaId: cuota.disciplinaId,
          titulo,
          cuotas: [cuota],
          subtotal: cuota.monto ?? 0,
        });
      }
    }
    return [...mapa.values()];
  }, [cuotasDeportivas]);

  const disciplinasActivasCount = useMemo(() => {
    const ids = new Set(
      todasCrudas
        .filter((cuota) => cuota.inscripcionActiva !== false)
        .map((cuota) => cuota.disciplinaId),
    );
    return ids.size;
  }, [todasCrudas]);

  if (!esOFueSocio && !participa) {
    return <Navigate to={ROUTES.miClub} replace />;
  }

  if (isLoadingDeportivas) {
    return (
      <div className="flex h-56 items-center justify-center">
        <PortalSpinner />
      </div>
    );
  }

  if (isError) {
    return (
      <PortalSurface className="bg-[var(--portal-danger-bg)] p-5 text-[var(--portal-danger-text)]">
        <h2 className="text-sm font-semibold">No pudimos cargar tus cuotas deportivas</h2>
        <p className="mt-1 text-xs">
          {error instanceof Error
            ? error.message
            : 'No se pudo obtener el estado de tus cuotas deportivas.'}
        </p>
      </PortalSurface>
    );
  }

  const claveDeportiva = (disciplinaId: number, periodo: string) => `${disciplinaId}:${periodo}`;
  const totalAdeudado = cuotasDeportivas.reduce((sum, cuota) => sum + (cuota.monto ?? 0), 0);

  const deportivasSeleccionadas = cuotasDeportivas.filter((cuota) =>
    selectedDeportivas.includes(claveDeportiva(cuota.disciplinaId, cuota.periodo)),
  );
  const totalDeportivo = deportivasSeleccionadas.reduce(
    (sum, cuota) => sum + (cuota.monto ?? 0),
    0,
  );
  const todasDeportivas =
    cuotasDeportivas.length > 0 && deportivasSeleccionadas.length === cuotasDeportivas.length;

  const toggleDeportiva = (disciplinaId: number, periodo: string) => {
    const clave = claveDeportiva(disciplinaId, periodo);
    setSelectedDeportivas((prev) =>
      prev.includes(clave) ? prev.filter((item) => item !== clave) : [...prev, clave],
    );
  };

  const toggleGrupo = (grupo: GrupoDisciplina) => {
    const clavesGrupo = grupo.cuotas.map((cuota) =>
      claveDeportiva(cuota.disciplinaId, cuota.periodo),
    );
    const todasDelGrupo = clavesGrupo.every((clave) => selectedDeportivas.includes(clave));
    setSelectedDeportivas((prev) => {
      if (todasDelGrupo) {
        return prev.filter((clave) => !clavesGrupo.includes(clave));
      }
      const next = new Set(prev);
      for (const clave of clavesGrupo) next.add(clave);
      return [...next];
    });
  };

  const handleConfirmPagoDeportivo = async () => {
    if (deportivasSeleccionadas.length === 0) return;
    try {
      const orden = await iniciarPagoDeportivo.mutateAsync(
        deportivasSeleccionadas.map((cuota) => ({
          disciplinaId: cuota.disciplinaId,
          periodo: cuota.periodo,
        })),
      );
      if (orden.urlPago) {
        irAPagar(orden.urlPago);
      } else {
        navigate(`${ROUTES.resultadoPago}?referencia=${encodeURIComponent(orden.referencia)}`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'No se pudo iniciar el pago. Intentá nuevamente.',
      );
    }
  };

  const isGrupoAbierto = (grupo: GrupoDisciplina) => {
    if (grupo.claveGrupo in openOverrides) {
      return openOverrides[grupo.claveGrupo];
    }
    if (grupos.length === 1) return true;
    if (targetDisciplinaId !== null && grupo.disciplinaId === targetDisciplinaId) {
      return true;
    }
    return false;
  };

  const todasAbiertas = grupos.length > 0 && grupos.every((grupo) => isGrupoAbierto(grupo));

  const toggleAcordeon = (grupo: GrupoDisciplina) => {
    const siguienteEstado = !isGrupoAbierto(grupo);
    setOpenOverrides((prev) => ({ ...prev, [grupo.claveGrupo]: siguienteEstado }));
  };

  const toggleTodasAcordeon = () => {
    const siguienteEstado = !todasAbiertas;
    const siguienteMapa: Record<string, boolean> = {};
    for (const grupo of grupos) {
      siguienteMapa[grupo.claveGrupo] = siguienteEstado;
    }
    setOpenOverrides(siguienteMapa);
  };

  const etiquetaEstadoHeader =
    cuotasDeportivas.length === 0
      ? 'Al día'
      : cuotasDeportivas.length === 1
        ? '1 pendiente'
        : `${cuotasDeportivas.length} pendientes`;

  const subtituloSaldo =
    grupos.length === 0
      ? 'Sin deuda'
      : `${grupos.length} ${grupos.length === 1 ? 'disciplina' : 'disciplinas'} con deuda`;

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title="Cuota deportiva"
        summary="Cuotas mensuales de tus disciplinas deportivas"
        actions={
          <PortalTag tone={cuotasDeportivas.length > 0 ? 'pending' : 'active'} dot>
            {etiquetaEstadoHeader}
          </PortalTag>
        }
      />

      <PortalCuotasResumenBand
        totalAdeudado={totalAdeudado}
        subtituloSaldo={subtituloSaldo}
        porPagar={cuotasDeportivas.length}
        porPagarUnidad={cuotasDeportivas.length === 1 ? 'cuota' : 'cuotas'}
        terceraColumna={{
          label: 'Disciplinas activas',
          valor: disciplinasActivasCount,
          unidad: disciplinasActivasCount === 1 ? 'disciplina' : 'disciplinas',
        }}
      />

      <PortalSegmentedSwitch<'pendientes' | 'historial'>
        ariaLabel="Secciones de cuota deportiva"
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: 'pendientes', label: 'Cuotas pendientes', count: cuotasDeportivas.length },
          { value: 'historial', label: 'Historial de pagos', count: historialPagos.length },
        ]}
      />

      {activeTab === 'pendientes' ? (
        cuotasDeportivas.length === 0 ? (
        <PortalEmptyState
          icon={<CheckCircle2 size={20} className="text-emerald-400" />}
          title="No tenés cuotas deportivas pendientes"
          description={
            participa
              ? 'Estás al día con tus disciplinas deportivas.'
              : 'Todavía no estás inscripto en ninguna disciplina'
          }
          action={
            !participa ? (
              <PortalButton
                variant="secondary"
                size="sm"
                onClick={() => navigate(ROUTES.solicitarInscripcion)}
              >
                <Dumbbell size={14} />
                Ir a Disciplinas
              </PortalButton>
            ) : undefined
          }
        />
      ) : (
        <div className={cn('space-y-3', deportivasSeleccionadas.length > 0 && 'pb-24 sm:pb-8')}>
          {grupos.length >= 2 && (
            <PortalSurface className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedDeportivas(
                    todasDeportivas
                      ? []
                      : cuotasDeportivas.map((cuota) =>
                          claveDeportiva(cuota.disciplinaId, cuota.periodo),
                        ),
                  )
                }
                className="inline-flex items-center gap-2.5 rounded-[2px] text-xs font-medium text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
              >
                <span
                  className={cn(
                    'flex h-4 w-4 items-center justify-center rounded-[2px] border transition-colors',
                    todasDeportivas
                      ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)] text-white'
                      : 'border-[var(--portal-border-input)] bg-transparent',
                  )}
                >
                  {todasDeportivas && <Check size={11} strokeWidth={3} />}
                </span>
                <span>
                  {todasDeportivas ? 'Deseleccionar todas' : 'Seleccionar todas las cuotas deportivas'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleTodasAcordeon}
                className="inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 text-xs font-medium text-[var(--portal-text-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75 cursor-pointer"
              >
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={cn(
                    'transition-transform duration-200 motion-reduce:transition-none',
                    todasAbiertas && 'rotate-180',
                  )}
                />
                {todasAbiertas ? 'Colapsar todo' : 'Expandir todo'}
              </button>
            </PortalSurface>
          )}

          {grupos.map((grupo, indiceGrupo) => {
            const clavesGrupo = grupo.cuotas.map((c) => claveDeportiva(c.disciplinaId, c.periodo));
            const seleccionadasEnGrupo = clavesGrupo.filter((clave) =>
              selectedDeportivas.includes(clave),
            ).length;
            const todasGrupo = seleccionadasEnGrupo === grupo.cuotas.length;
            const parcialGrupo =
              seleccionadasEnGrupo > 0 && seleccionadasEnGrupo < grupo.cuotas.length;

            const abierto = isGrupoAbierto(grupo);
            const mostrandoTodas = Boolean(showAllGrupos[grupo.claveGrupo]);
            const tieneOcultas = grupo.cuotas.length > LIMITE_INICIAL_POR_DISCIPLINA;
            const cuotasVisibles =
              tieneOcultas && !mostrandoTodas
                ? grupo.cuotas.slice(0, LIMITE_INICIAL_POR_DISCIPLINA)
                : grupo.cuotas;
            const restantesCount = grupo.cuotas.length - LIMITE_INICIAL_POR_DISCIPLINA;

            const checkboxId = `${baseId}-grupo-check-${indiceGrupo}`;
            const toggleId = `${baseId}-grupo-toggle-${indiceGrupo}`;
            const panelId = `${baseId}-grupo-panel-${indiceGrupo}`;

            return (
              <PortalSurface key={grupo.claveGrupo} className="overflow-hidden">
                <div
                  className={cn(
                    'flex items-center gap-3 bg-[var(--portal-surface-2)]/70 px-4 py-3 transition-colors hover:bg-[var(--portal-surface-2)]',
                    abierto && 'border-b border-[var(--portal-border-subtle)]',
                  )}
                >
                  <DisciplinaHeaderCheckbox
                    id={checkboxId}
                    titulo={grupo.titulo}
                    checked={todasGrupo}
                    indeterminate={parcialGrupo}
                    onChange={() => toggleGrupo(grupo)}
                  />

                  <button
                    type="button"
                    id={toggleId}
                    aria-expanded={abierto}
                    aria-controls={panelId}
                    onClick={() => toggleAcordeon(grupo)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-[2px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--portal-surface-2)] cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--portal-text-primary)]">
                        {grupo.titulo}
                      </span>
                      {parcialGrupo && (
                        <span className="mt-0.5 block text-xs font-normal text-[var(--portal-text-muted)] tabular-nums">
                          {seleccionadasEnGrupo} de {grupo.cuotas.length} seleccionadas
                        </span>
                      )}
                    </span>

                    <span className="flex shrink-0 items-center gap-3">
                      <span className="text-xs font-medium text-[var(--portal-text-secondary)] tabular-nums">
                        {grupo.cuotas.length} {grupo.cuotas.length === 1 ? 'cuota' : 'cuotas'}
                      </span>
                      <span className="text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                        ${grupo.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </span>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={cn(
                          'shrink-0 text-[var(--portal-text-secondary)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                          abierto && 'rotate-180',
                        )}
                      />
                    </span>
                  </button>
                </div>

                <div id={panelId} role="region" aria-labelledby={toggleId}>
                  {abierto && (
                    <div className="portal-accordion-panel motion-reduce:animate-none">
                      <div className="divide-y divide-[var(--portal-border-subtle)]">
                        {cuotasVisibles.map((cuota) => {
                          const clave = claveDeportiva(cuota.disciplinaId, cuota.periodo);
                          const selected = selectedDeportivas.includes(clave);
                          return (
                            <button
                              key={clave}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleDeportiva(cuota.disciplinaId, cuota.periodo)}
                              className={cn(
                                'flex w-full flex-wrap items-center justify-between gap-4 border-l-2 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/75 cursor-pointer',
                                selected
                                  ? 'border-l-[var(--portal-accent)] bg-[var(--portal-accent-soft)]'
                                  : 'border-l-transparent hover:bg-white/[0.03]',
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={cn(
                                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border transition-colors',
                                    selected
                                      ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)] text-white'
                                      : 'border-[var(--portal-border-input)] bg-transparent',
                                  )}
                                >
                                  {selected && <Check size={11} strokeWidth={3} />}
                                </span>
                                <span className="text-sm font-medium text-[var(--portal-text-primary)]">
                                  {formatearPeriodo(cuota.periodo)}
                                </span>
                              </div>

                              <span className="shrink-0 text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                                ${(cuota.monto ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {tieneOcultas && !mostrandoTodas && (
                        <div className="border-t border-[var(--portal-border-subtle)] px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setShowAllGrupos((prev) => ({ ...prev, [grupo.claveGrupo]: true }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-[2px] text-xs font-medium text-[var(--portal-text-secondary)] transition-colors hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/75 cursor-pointer"
                          >
                            <ChevronDown size={14} aria-hidden="true" />
                            Ver las {restantesCount} restantes
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </PortalSurface>
            );
          })}

          <div
            aria-live="polite"
            className={cn(
              deportivasSeleccionadas.length > 0
                ? 'sticky bottom-3 z-30 w-full pt-2 sm:bottom-4'
                : 'sr-only',
            )}
          >
            {deportivasSeleccionadas.length > 0 && (
              <PortalSurface
                data-testid="barra-pago-deportiva"
                className="flex w-full flex-col gap-3 border-[var(--portal-border-hover)] bg-[var(--portal-surface-1)]/95 px-4 py-3 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.85)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm font-medium text-[var(--portal-text-primary)] tabular-nums">
                  {deportivasSeleccionadas.length}{' '}
                  {deportivasSeleccionadas.length === 1
                    ? 'cuota seleccionada'
                    : 'cuotas seleccionadas'}{' '}
                  · ${totalDeportivo.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </span>
                <PortalButton
                  variant="primary"
                  size="sm"
                  disabled={iniciarPagoDeportivo.isPending}
                  onClick={() => setIsModalDeportivoOpen(true)}
                  className="w-full sm:w-auto"
                >
                  <CreditCard size={14} />
                  Pagar
                </PortalButton>
              </PortalSurface>
            )}
          </div>
        </div>
      )
      ) : isLoadingHistorialDeportivo ? (
        <div className="flex h-44 items-center justify-center">
          <PortalSpinner />
        </div>
      ) : historialPagos.length === 0 ? (
        <PortalEmptyState
          icon={<History size={20} />}
          title="Sin pagos registrados"
          description="Cuando abones una cuota deportiva online o en secretaría, verás el comprobante en esta lista."
        />
      ) : (
        <PortalSurface className="divide-y divide-[var(--portal-border-subtle)] overflow-hidden">
          {historialPagos.map((pago) => (
            <div
              key={pago.id}
              className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-xs font-semibold text-[var(--portal-text-primary)] tabular-nums">
                  {pago.periodo.slice(5)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                    {pago.disciplinaNombre} · {formatearPeriodo(pago.periodo)}
                  </p>
                  <p className="text-xs text-[var(--portal-text-secondary)] tabular-nums">
                    Abonada el {new Date(pago.fechaPago).toLocaleDateString('es-AR')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <PortalTag tone="neutral">{etiquetaMetodoPago(pago.metodoPago)}</PortalTag>
                <span className="min-w-[88px] text-right text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                  ${pago.monto.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ))}
        </PortalSurface>
      )}

      <PortalConfirmarPagoModal
        open={isModalDeportivoOpen}
        onClose={() => setIsModalDeportivoOpen(false)}
        titulo={`Cuotas deportivas (${deportivasSeleccionadas.length})`}
        detalle={deportivasSeleccionadas
          .map((cuota) => `${cuota.disciplinaNombre} ${formatearPeriodo(cuota.periodo)}`)
          .join(' · ')}
        total={totalDeportivo}
        onConfirmar={() => void handleConfirmPagoDeportivo()}
        isLoading={iniciarPagoDeportivo.isPending}
      />
    </div>
  );
}
