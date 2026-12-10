import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlarmClock, CalendarClock, CalendarX2, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { irAPagar } from '@/features/pasarela/hooks/usePasarela';
import {
  useCancelarMiReserva,
  useMisReservas,
  usePagarSena,
} from '@/features/reservas/hooks/useReservas';
import { formatearPesos, type MiReserva } from '@/features/reservas/types';
import { ROUTES } from '@/routes/paths';
import {
  PortalButton,
  PortalConfirmModal,
  PortalEmptyState,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

const errorDe = (e: unknown) => (e instanceof Error ? e.message : 'No se pudo completar la acción.');

const ESTADO_RESERVA_TONE: Record<
  MiReserva['estado'],
  { label: string; tone: 'active' | 'pending' | 'danger' | 'info' | 'neutral' }
> = {
  PENDIENTE_APROBACION: { label: 'Pendiente', tone: 'pending' },
  APROBADA_PENDIENTE_PAGO: { label: 'Seña pendiente', tone: 'info' },
  CONFIRMADA: { label: 'Confirmada', tone: 'active' },
  RECHAZADA: { label: 'Rechazada', tone: 'danger' },
  CANCELADA_USUARIO: { label: 'Cancelada', tone: 'neutral' },
  CANCELADA_FALTA_PAGO: { label: 'Vencida', tone: 'danger' },
  CANCELADA_INSTITUCION: { label: 'Cancelada por el club', tone: 'neutral' },
};

/**
 * Reservas del socio/participante como feed cronológico de tickets (cero tabla administrativa).
 */
export function PortalReservasPage() {
  const navigate = useNavigate();
  const { data: reservas, isLoading, isError, error } = useMisReservas();
  const cancelar = useCancelarMiReserva();
  const pagarSena = usePagarSena();
  const [aCancelar, setACancelar] = useState<MiReserva | null>(null);

  const pagar = async (reserva: MiReserva) => {
    try {
      const orden = await pagarSena.mutateAsync(reserva.id);
      if (orden.urlPago) irAPagar(orden.urlPago);
      else navigate(`${ROUTES.resultadoPago}?referencia=${encodeURIComponent(orden.referencia)}`);
    } catch (e) {
      toast.error(errorDe(e));
    }
  };

  const confirmarCancelacion = async () => {
    if (!aCancelar) return;
    try {
      toast.success((await cancelar.mutateAsync(aCancelar.id)).mensaje);
      setACancelar(null);
    } catch (e) {
      toast.error(errorDe(e));
    }
  };

  const conSenaPendiente = reservas?.filter((r) => r.estado === 'APROBADA_PENDIENTE_PAGO') ?? [];

  return (
    <div className="space-y-6">
      <PortalTitleBar
        title="Mis reservas"
        summary="Seguí el estado de tus solicitudes de espacios del club y aboná señas pendientes."
        actions={
          // US-59: la solicitud usa la pantalla de reservas existente.
          <PortalButton variant="primary" size="sm" onClick={() => navigate(ROUTES.solicitarReserva)}>
            Solicitar reserva
          </PortalButton>
        }
      />

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <PortalSpinner />
        </div>
      ) : isError ? (
        <PortalSurface className="border-rose-500/30 bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]">
          {errorDe(error)}
        </PortalSurface>
      ) : !reservas?.length ? (
        <PortalEmptyState
          testId="sin-reservas"
          icon={<CalendarX2 size={20} />}
          title="Todavía no hiciste ninguna solicitud de reserva"
          description="Cuando solicites un espacio del club, podrás hacer el seguimiento y pagar tu seña aquí."
        />
      ) : (
        <div className="space-y-5">
          {conSenaPendiente.map((r) => (
            <PortalSurface
              key={r.id}
              data-testid={`sena-pendiente-${r.codigo}`}
              className="flex flex-wrap items-center justify-between gap-4 border-[var(--portal-border-hover)] bg-[var(--portal-accent-soft)] p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-accent-text)]">
                  <AlarmClock size={17} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--portal-text-primary)] tabular-nums">
                    Pagá la seña de {formatearPesos(r.montoSena)} antes del {r.limitePagoSenaTexto}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--portal-text-secondary)]">
                    Reserva <span className="font-mono">{r.codigo}</span> · {r.espacio.nombre} ·{' '}
                    {r.turno}
                  </p>
                  {r.instruccionesSena && (
                    <p className="mt-1 text-xs text-[var(--portal-text-muted)]">{r.instruccionesSena}</p>
                  )}
                </div>
              </div>
              {r.puedePagarSena && (
                <PortalButton
                  variant="primary"
                  size="sm"
                  onClick={() => void pagar(r)}
                  disabled={pagarSena.isPending}
                >
                  <CreditCard size={14} />
                  Pagar seña online
                </PortalButton>
              )}
            </PortalSurface>
          ))}

          {/* Lista de tickets de reserva (no tabla CRUD) */}
          <div className="space-y-3">
            {reservas.map((r) => {
              const meta = ESTADO_RESERVA_TONE[r.estado] ?? {
                label: r.estado,
                tone: 'neutral' as const,
              };
              return (
                <PortalSurface
                  key={r.id}
                  className="p-4 transition-colors hover:border-[var(--portal-border-hover)] sm:p-5"
                >
                  <div
                    data-testid={`mi-reserva-${r.codigo}`}
                    className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <CalendarClock
                        size={18}
                        className="mt-0.5 shrink-0 text-[var(--portal-text-muted)]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--portal-text-primary)]">
                            {r.espacio.nombre}
                          </h2>
                          <span className="font-mono text-xs text-[var(--portal-text-muted)] tabular-nums">
                            {r.codigo}
                          </span>
                          <PortalTag tone={meta.tone}>
                            {meta.label}
                          </PortalTag>
                        </div>

                        <p className="text-xs text-[var(--portal-text-secondary)] tabular-nums">{r.turno}</p>

                        {r.motivoRechazo && (
                          <p className="text-xs font-medium text-[var(--portal-danger-text)]">
                            Motivo: {r.motivoRechazo}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--portal-border-subtle)] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--portal-text-muted)]">
                          Monto total
                        </p>
                        <p className="text-base font-semibold text-[var(--portal-text-primary)] tabular-nums">
                          {formatearPesos(r.montoTotal)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {r.puedePagarSena && (
                          <PortalButton
                            variant="primary"
                            size="sm"
                            onClick={() => void pagar(r)}
                            disabled={pagarSena.isPending}
                          >
                            Pagar seña
                          </PortalButton>
                        )}
                        {r.puedeCancelar && (
                          <PortalButton
                            variant="danger"
                            size="sm"
                            onClick={() => setACancelar(r)}
                          >
                            Cancelar
                          </PortalButton>
                        )}
                      </div>
                    </div>
                  </div>
                </PortalSurface>
              );
            })}
          </div>
        </div>
      )}

      <PortalConfirmModal
        open={Boolean(aCancelar)}
        danger
        title="Cancelar reserva"
        description={
          aCancelar
            ? `¿Confirmás la cancelación de la reserva ${aCancelar.codigo} (${aCancelar.espacio.nombre} — ${aCancelar.turno})?`
            : ''
        }
        confirmLabel="Sí, cancelar reserva"
        onConfirm={() => void confirmarCancelacion()}
        onCancel={() => setACancelar(null)}
        loading={cancelar.isPending}
      />
    </div>
  );
}
