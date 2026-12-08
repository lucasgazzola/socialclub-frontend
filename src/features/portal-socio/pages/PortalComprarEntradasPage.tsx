import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Info, MapPin, Minus, Plus, Ticket, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useEvento } from '@/features/eventos/hooks/useEventos';
import { formatFechaEvento, getEstadoVisual, ventaAbierta } from '@/features/eventos/helpers';
import { useIniciarCompraEntradas } from '@/features/entradas/hooks/useEntradas';
import { irAPagar } from '@/features/pasarela/hooks/usePasarela';
import { ROUTES } from '@/routes/paths';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  aplicaDescuentoSocio,
  precioUnitarioEntrada,
  totalCompraEntradas,
} from '@/features/entradas/utils/precioEntrada';
import { PortalConfirmarPagoModal } from '../components/PortalModals';
import {
  PortalButton,
  PortalEventoVisual,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';

export function PortalComprarEntradasPage() {
  const { eventoId } = useParams<{ eventoId: string }>();
  const id = Number(eventoId);
  const { data: evento, isLoading, isError, error } = useEvento(id);
  const comprar = useIniciarCompraEntradas();
  const navigate = useNavigate();

  const [cantidad, setCantidad] = useState(1);
  const [modalAbierto, setModalAbierto] = useState(false);

  const { usuario } = useAuth();
  const precioLista = Number(evento?.precio ?? 0);
  // H02: al socio se le muestra el mismo precio que cobra la pasarela.
  const descuento = aplicaDescuentoSocio(usuario) ? (evento?.descuentoSocio ?? 0) : 0;
  const precio = precioUnitarioEntrada(precioLista, descuento);
  const total = totalCompraEntradas(precio, cantidad);
  const tieneTope = evento?.entradasDisponibles != null;
  const maxCantidad = evento?.entradasDisponibles ?? 10;
  const ventaHabilitada = Boolean(evento && ventaAbierta(evento));

  const estadoVisual = evento ? getEstadoVisual(evento) : null;
  const fechaInicioTexto = evento ? formatFechaEvento(evento.fechaEvento) : null;
  const fechaFinTexto = evento?.fechaFin ? formatFechaEvento(evento.fechaFin) : null;
  const inicioVentaTexto = evento?.inicioVenta ? formatFechaEvento(evento.inicioVenta) : null;
  const finVentaTexto = evento?.finVenta ? formatFechaEvento(evento.finVenta) : null;

  async function confirmarPago() {
    try {
      const orden = await comprar.mutateAsync({ eventoId: id, cantidad });
      if (orden.urlPago) {
        irAPagar(orden.urlPago);
      } else {
        navigate(`${ROUTES.resultadoPago}?referencia=${encodeURIComponent(orden.referencia)}`);
      }
    } catch (errorDesconocido) {
      toast.error(
        errorDesconocido instanceof Error ? errorDesconocido.message : 'No se pudo iniciar la compra.',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={ROUTES.eventos}
          className="inline-flex items-center gap-1.5 rounded-[2px] text-xs font-medium text-[var(--portal-text-secondary)] transition-colors hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Volver a eventos
        </Link>

        <PortalTitleBar
          title={isLoading ? 'Cargando evento…' : (evento?.nombre ?? 'Detalle del evento')}
          actions={
            estadoVisual ? (
              <PortalTag
                tone={
                  ventaHabilitada
                    ? 'active'
                    : estadoVisual.key === 'AGOTADO' || estadoVisual.key === 'CANCELADO'
                      ? 'danger'
                      : 'neutral'
                }
                dot={ventaHabilitada}
              >
                {estadoVisual.label}
              </PortalTag>
            ) : undefined
          }
        />
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <PortalSpinner />
        </div>
      ) : isError ? (
        <PortalSurface className="bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]">
          {error instanceof Error ? error.message : 'No se pudo cargar el evento.'}
        </PortalSurface>
      ) : evento && estadoVisual ? (
        <>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Columna izquierda: información completa del evento */}
            <div className="space-y-5 lg:col-span-7">
              <PortalSurface className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Calendar
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--portal-text-muted)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                      Fecha y hora
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--portal-text-primary)] tabular-nums">
                      {fechaInicioTexto}
                    </p>
                    {fechaFinTexto && (
                      <p className="mt-0.5 text-xs text-[var(--portal-text-secondary)] tabular-nums">
                        Fin: {fechaFinTexto}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--portal-text-muted)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                      Ubicación
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--portal-text-primary)]">
                      {evento.lugarAcreditacion || 'Sede del club'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--portal-text-muted)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                      Disponibilidad
                    </p>
                    {!evento.requiereEntrada ? (
                      <p className="mt-1 text-sm font-medium text-[var(--portal-text-secondary)]">
                        Acceso libre sin límite
                      </p>
                    ) : ventaHabilitada ? (
                      <p className="mt-1 text-sm font-medium text-[var(--portal-text-primary)] tabular-nums">
                        {tieneTope
                          ? `${evento.entradasDisponibles} disponibles`
                          : 'Disponibilidad abierta'}
                        {evento.capacidadMaxima ? ` (cap. ${evento.capacidadMaxima})` : ''}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-[var(--portal-text-muted)]">
                        {estadoVisual.label}
                      </p>
                    )}
                  </div>
                </div>

                {evento.requiereEntrada && (inicioVentaTexto || finVentaTexto) && (
                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--portal-text-muted)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                        Ventana de venta
                      </p>
                      <div className="mt-1 space-y-0.5 text-xs text-[var(--portal-text-secondary)] tabular-nums">
                        {inicioVentaTexto && <p>Inicio: {inicioVentaTexto}</p>}
                        {finVentaTexto && <p>Cierre: {finVentaTexto}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </PortalSurface>

              <PortalSurface className="space-y-3 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--portal-text-primary)]">
                  <Info size={15} className="text-[var(--portal-text-muted)]" aria-hidden="true" />
                  <span>Acerca de {evento.nombre}</span>
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--portal-text-secondary)]">
                  {evento.descripcion || 'Sin descripción detallada disponible para esta actividad.'}
                </p>
              </PortalSurface>
            </div>

            {/* Columna derecha: portada + selector y compra de entradas */}
            <div className="lg:sticky lg:top-24 lg:col-span-5">
              <PortalSurface className="overflow-hidden">
                <PortalEventoVisual
                  nombre={evento.nombre}
                  imageUrl={evento.imageUrl}
                  tempImageUrl={evento.tempImageUrl}
                  logoSize={64}
                  className="aspect-square w-full border-b border-[var(--portal-border-subtle)]"
                />

                <div className="space-y-4 p-5">
                  <h2 className="text-sm font-semibold text-[var(--portal-text-primary)]">
                    {evento.requiereEntrada ? 'Seleccioná tus entradas' : 'Acceso libre'}
                  </h2>

                  {evento.requiereEntrada ? (
                    <>
                      <div className="grid grid-cols-2 gap-4 border-y border-[var(--portal-border-subtle)] py-3.5">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                            Precio unitario
                          </span>
                          <p
                            className="mt-1 text-lg font-semibold text-[var(--portal-text-primary)] tabular-nums"
                            data-testid="precio-unitario"
                          >
                            ${precio.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                          </p>
                          {descuento > 0 && (
                            <p
                              className="mt-0.5 text-[11px] font-medium text-[var(--portal-success-text)] tabular-nums"
                              data-testid="descuento-socio"
                            >
                              <span className="text-[var(--portal-text-muted)] line-through">
                                ${precioLista.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                              </span>{' '}
                              · {descuento}% socio
                            </p>
                          )}
                        </div>

                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                            Disponibles
                          </span>
                          <p className="mt-1 text-base font-semibold text-[var(--portal-text-primary)] tabular-nums">
                            {tieneTope ? maxCantidad : 'Sin tope'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-end justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="block text-xs font-medium text-[var(--portal-text-secondary)]">
                            Cantidad
                          </span>
                          <div
                            role="group"
                            aria-label="Cantidad de entradas"
                            className="inline-flex items-center gap-2"
                          >
                            <button
                              type="button"
                              aria-label="Restar una entrada"
                              disabled={!ventaHabilitada || cantidad <= 1}
                              onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-input)] bg-[var(--portal-input-bg)] text-[var(--portal-text-primary)] transition-[border-color,background-color,transform] duration-150 hover:border-[var(--portal-accent)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--portal-border-input)] cursor-pointer"
                            >
                              <Minus size={15} aria-hidden="true" />
                            </button>

                            <span
                              data-testid="cantidad-entradas"
                              aria-live="polite"
                              className="min-w-[2rem] text-center text-base font-semibold text-[var(--portal-text-primary)] tabular-nums"
                            >
                              {cantidad}
                            </span>

                            <button
                              type="button"
                              aria-label="Sumar una entrada"
                              disabled={
                                !ventaHabilitada || (tieneTope && cantidad >= maxCantidad)
                              }
                              onClick={() =>
                                setCantidad((c) =>
                                  tieneTope ? Math.min(maxCantidad, c + 1) : c + 1,
                                )
                              }
                              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-input)] bg-[var(--portal-input-bg)] text-[var(--portal-text-primary)] transition-[border-color,background-color,transform] duration-150 hover:border-[var(--portal-accent)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--portal-border-input)] cursor-pointer"
                            >
                              <Plus size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                            Total
                          </span>
                          <p className="mt-0.5 text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                            ${total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>

                      <PortalButton
                        variant="primary"
                        className="w-full"
                        onClick={() => setModalAbierto(true)}
                        disabled={!ventaHabilitada || (tieneTope && maxCantidad < 1)}
                      >
                        <Ticket size={15} />
                        Comprar entradas
                      </PortalButton>

                      {!ventaHabilitada && (
                        <p className="text-xs text-[var(--portal-warning-text)]">
                          La venta no está habilitada para este evento.
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs leading-relaxed text-[var(--portal-text-secondary)]">
                      Este evento es de acceso libre y no requiere compra previa de entradas.
                    </p>
                  )}
                </div>
              </PortalSurface>
            </div>
          </div>

          <PortalConfirmarPagoModal
            open={modalAbierto}
            onClose={() => setModalAbierto(false)}
            titulo={`${cantidad} entrada(s)`}
            detalle={evento.nombre}
            total={total}
            onConfirmar={() => void confirmarPago()}
            isLoading={comprar.isPending}
          />
        </>
      ) : null}
    </div>
  );
}
