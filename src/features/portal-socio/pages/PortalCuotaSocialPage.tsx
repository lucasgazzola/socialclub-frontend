import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, CheckCircle2, CreditCard, History } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMisCuotas } from '@/features/pagos/hooks/useMisCuotas';
import { useIniciarPagoCuotas } from '@/features/pagos/hooks/useIniciarPagoCuotas';
import { useHistorialPagos } from '@/features/pagos/hooks/useHistorialPagos';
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

/**
 * Gestión exclusiva de la cuota social de membresía (períodos pendientes, pago online e historial).
 */
export function PortalCuotaSocialPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const esOFueSocio = Boolean(
    usuario?.persona?.membresias && usuario.persona.membresias.length > 0,
  );
  const participa = Boolean(usuario?.persona?.tieneInscripciones);

  const { data: resumen, isLoading: isLoadingCuotas, isError, error } = useMisCuotas({
    enabled: esOFueSocio,
  });
  const { data: historial, isLoading: isLoadingHistorial } = useHistorialPagos({
    enabled: esOFueSocio,
  });
  const iniciarPago = useIniciarPagoCuotas();

  const [selectedPeriodos, setSelectedPeriodos] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'pendientes' | 'historial'>('pendientes');

  if (!esOFueSocio && participa) {
    return <Navigate to={ROUTES.miCuotaDeportiva} replace />;
  }

  if (!esOFueSocio) {
    return <Navigate to={ROUTES.miClub} replace />;
  }

  if (isLoadingCuotas) {
    return (
      <div className="flex h-56 items-center justify-center">
        <PortalSpinner />
      </div>
    );
  }

  if (isError) {
    return (
      <PortalSurface className="border-rose-500/30 bg-[var(--portal-danger-bg)] p-5 text-[var(--portal-danger-text)]">
        <h2 className="text-sm font-semibold">No pudimos cargar tu cuota social</h2>
        <p className="mt-1 text-xs text-[var(--portal-danger-text)]/90">
          {error instanceof Error
            ? error.message
            : 'No se pudo obtener el estado de tus cuotas. Verificá tu membresía activa.'}
        </p>
      </PortalSurface>
    );
  }

  const cuotasPendientes = resumen?.cuotasPendientes ?? [];
  const allSelected =
    cuotasPendientes.length > 0 && selectedPeriodos.length === cuotasPendientes.length;

  const togglePeriodo = (periodo: string) => {
    setSelectedPeriodos((prev) =>
      prev.includes(periodo) ? prev.filter((p) => p !== periodo) : [...prev, periodo],
    );
  };

  const selectedCuotasObjects = cuotasPendientes.filter((c) =>
    selectedPeriodos.includes(c.periodo),
  );
  const totalSeleccionado = selectedCuotasObjects.reduce((sum, c) => sum + c.monto, 0);

  const handleConfirmPago = async () => {
    if (selectedPeriodos.length === 0) return;
    try {
      const orden = await iniciarPago.mutateAsync(selectedPeriodos);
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

  const estadoFinanciero = resumen?.estadoFinanciero ?? 'AL_DIA';

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title="Cuota social"
        summary={`Categoría ${resumen?.categoria ?? 'Socio'} · Estado de períodos y comprobantes`}
        actions={
          <PortalTag
            tone={
              estadoFinanciero === 'AL_DIA'
                ? 'active'
                : estadoFinanciero === 'MOROSO'
                  ? 'danger'
                  : 'pending'
            }
            dot
          >
            {estadoFinanciero === 'AL_DIA'
              ? 'Al día'
              : estadoFinanciero === 'MOROSO'
                ? `Moroso (${cuotasPendientes.length})`
                : `${cuotasPendientes.length} pendiente(s)`}
          </PortalTag>
        }
      />

      <PortalCuotasResumenBand
        totalAdeudado={resumen?.totalAdeudado ?? 0}
        subtituloSaldo={
          <>
            Plan de membresía:{' '}
            <span className="font-medium text-[var(--portal-text-primary)]">{resumen?.categoria ?? '—'}</span>
          </>
        }
        porPagar={cuotasPendientes.length}
        porPagarUnidad="períodos"
        terceraColumna={{
          label: 'Abonados',
          valor: historial?.length ?? 0,
          unidad: 'comprobantes',
        }}
      />

      <PortalSegmentedSwitch<'pendientes' | 'historial'>
        ariaLabel="Secciones de cuota social"
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: 'pendientes', label: 'Cuotas pendientes', count: cuotasPendientes.length },
          { value: 'historial', label: 'Historial de pagos', count: historial?.length ?? 0 },
        ]}
      />

      {activeTab === 'pendientes' ? (
        cuotasPendientes.length === 0 ? (
          <PortalEmptyState
            icon={<CheckCircle2 size={20} />}
            title="No tenés cuotas sociales pendientes"
            description="Estás al día con la cuota social. Tu membresía y acceso están habilitados."
          />
        ) : (
          <div className="space-y-3">
            <PortalSurface className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
              <button
                type="button"
                onClick={() =>
                  setSelectedPeriodos(allSelected ? [] : cuotasPendientes.map((c) => c.periodo))
                }
                className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)] cursor-pointer"
              >
                <span
                  className={cn(
                    'flex h-4 w-4 items-center justify-center rounded-[2px] border transition-colors',
                    allSelected
                      ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)] text-white'
                      : 'border-[var(--portal-border-hover)] bg-transparent',
                  )}
                >
                  {allSelected && <Check size={11} strokeWidth={3} />}
                </span>
                <span>{allSelected ? 'Deseleccionar todas' : 'Seleccionar todas las cuotas'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-[var(--portal-text-secondary)]">
                  Seleccionadas:{' '}
                  <strong className="font-semibold text-[var(--portal-text-primary)] tabular-nums">
                    ${totalSeleccionado.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </strong>
                </span>
                <PortalButton
                  variant="primary"
                  size="sm"
                  disabled={selectedPeriodos.length === 0 || iniciarPago.isPending}
                  onClick={() => setIsModalOpen(true)}
                >
                  <CreditCard size={14} />
                  Pagar seleccionadas ({selectedPeriodos.length})
                </PortalButton>
              </div>
            </PortalSurface>

            <PortalSurface className="divide-y divide-[var(--portal-border-subtle)] overflow-hidden">
              {cuotasPendientes.map((cuota) => {
                const selected = selectedPeriodos.includes(cuota.periodo);
                return (
                  <button
                    key={cuota.periodo}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePeriodo(cuota.periodo)}
                    className={cn(
                      'flex w-full flex-wrap items-center justify-between gap-4 border-l-2 px-4 py-3.5 text-left transition-colors cursor-pointer',
                      selected
                        ? 'border-l-[var(--portal-accent)] bg-[var(--portal-accent-soft)]'
                        : 'border-l-transparent hover:bg-[var(--portal-hover-bg)]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border transition-colors',
                          selected
                            ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)] text-white'
                            : 'border-[var(--portal-border-hover)] bg-transparent',
                        )}
                      >
                        {selected && <Check size={11} strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                          Período {cuota.periodo}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--portal-text-secondary)]">
                          {cuota.categoriaNombre}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <PortalTag tone="pending">Pendiente</PortalTag>
                      <span className="min-w-[92px] text-right text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                        ${cuota.monto.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </button>
                );
              })}
            </PortalSurface>
          </div>
        )
      ) : isLoadingHistorial ? (
        <div className="flex h-44 items-center justify-center">
          <PortalSpinner />
        </div>
      ) : !historial || historial.length === 0 ? (
        <PortalEmptyState
          icon={<History size={20} />}
          title="Sin pagos registrados"
          description="Cuando abones una cuota social online o en secretaría, verás el comprobante en esta lista."
        />
      ) : (
        <PortalSurface className="divide-y divide-[var(--portal-border-subtle)] overflow-hidden">
          {historial.map((pago) => (
            <div
              key={pago.id}
              className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 hover:bg-[var(--portal-hover-bg)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-xs font-semibold text-[var(--portal-text-primary)] tabular-nums">
                  {pago.periodo.slice(5)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white tabular-nums">
                    Cuota {pago.periodo}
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
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        titulo={`Cuotas seleccionadas (${selectedPeriodos.length})`}
        detalle={selectedPeriodos.join(' · ')}
        total={totalSeleccionado}
        onConfirmar={() => void handleConfirmPago()}
        isLoading={iniciarPago.isPending}
      />
    </div>
  );
}
