import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CreditCard,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { CLUB } from '@/config/club';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useMisEntradas } from '@/features/entradas/hooks/useEntradas';
import { formatFechaEvento, formatPrecio, getEstadoVisual } from '@/features/eventos/helpers';
import { useEventos } from '@/features/eventos/hooks/useEventos';
import { useMisCuotas } from '@/features/pagos/hooks/useMisCuotas';
import { useMisCuotasDeportivas } from '@/features/pagos/hooks/useMisCuotasDeportivas';
import { useMisReservas } from '@/features/reservas/hooks/useReservas';
import { ETIQUETA_ESTADO_RESERVA, type EstadoReserva } from '@/features/reservas/types';
import { ROUTES } from '@/routes/paths';
import { formatearDni } from '@/lib/utils/dni';
import {
  PortalBrandLogo,
  PortalButton,
  PortalSurface,
  PortalTag,
} from '../components/PortalUI';

const ESTADOS_RESERVA_ACTIVA = new Set<EstadoReserva>([
  'CONFIRMADA',
  'PENDIENTE_APROBACION',
  'APROBADA_PENDIENTE_PAGO',
]);

const moneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

function formatearFecha(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatearPeriodo(periodo: string) {
  const [anioStr, mesStr] = periodo.split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  if (!anio || !mes) return periodo;
  const texto = new Date(anio, mes - 1, 1).toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Inicio exclusivo del Portal de Socios y Participantes.
 * Layout de dos columnas con el Carnet Digital como pieza central, Agenda del club
 * y banda de tarjetas accionables alimentadas por datos reales.
 */
export function PortalInicioPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const hoy = new Date();
  const desde = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  const persona = usuario?.persona ?? null;
  const membresiaActiva = persona?.membresias?.find((m) => m.activo);
  const esOFueSocio = Boolean(persona?.membresias && persona.membresias.length > 0);
  const participa = Boolean(persona?.tieneInscripciones);

  const { data: eventosData } = useEventos({
    pagina: 1,
    porPagina: 2,
    ordenar: 'fecha',
    fechaDesde: desde,
  });
  const { data: resumenCuotas } = useMisCuotas({ enabled: esOFueSocio });
  const { data: cuotasDeportivas } = useMisCuotasDeportivas({
    enabled: esOFueSocio || participa,
  });
  const { data: reservasData } = useMisReservas();
  const { data: entradasData } = useMisEntradas({
    vigencia: 'PROXIMAS',
    pagina: 1,
    porPagina: 5,
  });

  if (!usuario) return null;

  const nombre = usuario.nombre ?? persona?.nombre ?? '';
  const apellido = usuario.apellido ?? persona?.apellido ?? '';
  const nombreMostrado =
    apellido && nombre ? `${apellido}, ${nombre}` : nombre || usuario.email;

  const proximoEvento = eventosData?.items?.[0] ?? null;
  const precioEventoNum = proximoEvento
    ? typeof proximoEvento.precio === 'string'
      ? parseFloat(proximoEvento.precio)
      : proximoEvento.precio
    : 0;
  const descuentoSocio = proximoEvento?.descuentoSocio ?? 0;
  const tieneDescuentoSocio =
    !Number.isNaN(precioEventoNum) && precioEventoNum > 0 && descuentoSocio > 0;
  const precioSocioCalculado = Math.max(0, precioEventoNum * (1 - descuentoSocio / 100));

  // Próxima cuota pendiente (social o deportiva ordenada por período más antiguo)
  const cuotasPendientesTotales = [
    ...(resumenCuotas?.cuotasPendientes ?? []).map((c) => ({
      tipo: 'SOCIAL' as const,
      periodo: c.periodo,
      monto: c.monto,
      concepto: `Cuota social · ${c.categoriaNombre}`,
    })),
    ...(cuotasDeportivas?.cuotasPendientes ?? [])
      .filter((c) => c.monto != null)
      .map((c) => ({
        tipo: 'DEPORTIVA' as const,
        periodo: c.periodo,
        monto: c.monto ?? 0,
        concepto: c.disciplinaNombre,
      })),
  ].sort((a, b) => a.periodo.localeCompare(b.periodo));

  const proximaCuota = cuotasPendientesTotales[0] ?? null;
  const rutaProximaCuota = (() => {
    if (!esOFueSocio && !participa) return ROUTES.hacermeSocio;
    if (proximaCuota?.tipo === 'DEPORTIVA') return ROUTES.miCuotaDeportiva;
    if (!esOFueSocio && participa) return ROUTES.miCuotaDeportiva;
    return ROUTES.miCuotaSocial;
  })();

  // Reservas activas
  const reservasActivas = (reservasData ?? [])
    .filter((r) => ESTADOS_RESERVA_ACTIVA.has(r.estado))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const proximaReserva = reservasActivas[0] ?? null;

  // Entradas vigentes
  const totalEntradas = entradasData?.total ?? entradasData?.items?.length ?? 0;
  const proximaEntrada = entradasData?.items?.[0] ?? null;

  // Etiqueta útil para la Agenda (reemplaza el badge genérico "Disponible")
  const etiquetaCupoAgenda = (() => {
    if (!proximoEvento) return null;
    if (proximoEvento.entradasDisponibles != null) {
      if (proximoEvento.entradasDisponibles <= 0) return 'Agotado';
      return proximoEvento.entradasDisponibles === 1
        ? 'Queda 1 lugar'
        : `Quedan ${proximoEvento.entradasDisponibles} lugares`;
    }
    const visual = getEstadoVisual(proximoEvento);
    if (visual.key === 'DISPONIBLE') return null;
    return visual.label;
  })();

  return (
    <div className="space-y-8">
      {/* Banda superior de dos columnas: Carnet Digital (7/12) + Agenda del Club (5/12) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pieza central: Carnet Digital */}
        <PortalSurface
          variant="pass"
          className="portal-pass-card relative flex flex-col justify-between [background:var(--portal-surface-pass)] p-6 shadow-[0_24px_48px_-28px_rgba(10,26,79,0.55)] sm:p-8 lg:col-span-7"
        >
          <div>
            {/* Línea superior discreta: escudo + carnet + badge sobrio de membresía */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <PortalBrandLogo size={40} />
                <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
                  Carnet Digital · {CLUB.nombreCorto}
                </span>
              </div>

              {membresiaActiva ? (
                <PortalTag tone="membership" dot>
                  Membresía Activa
                </PortalTag>
              ) : (
                <PortalTag tone="neutral">Sumate al club</PortalTag>
              )}
            </div>

            {/* Identidad principal + Espacio QR */}
            <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[30px]">
                  {nombreMostrado}
                </h1>
                <p className="mt-1 text-sm font-medium text-[var(--portal-text-secondary)]">
                  {membresiaActiva
                    ? `Socio · ${membresiaActiva.categoria?.nombre ?? 'Activo'}`
                    : 'Participante'}
                </p>

                <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--portal-border-subtle)] pt-5 sm:grid-cols-3">
                  <div>
                    <dt className="text-[11px] font-medium tracking-[0.04em] text-[var(--portal-text-secondary)]">
                      Documento
                    </dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                      {persona?.dni ? `DNI ${formatearDni(persona.dni)}` : 'Sin registrar'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium tracking-[0.04em] text-[var(--portal-text-secondary)]">
                      {membresiaActiva ? 'Socio desde' : 'Estado'}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-white tabular-nums">
                      {membresiaActiva ? formatearFecha(membresiaActiva.fechaAlta) : 'Sin membresía'}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[11px] font-medium tracking-[0.04em] text-[var(--portal-text-secondary)]">
                      Identidad
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[var(--portal-text-primary)]">
                      <ShieldCheck size={14} className="shrink-0 text-[var(--portal-text-secondary)]" aria-hidden="true" />
                      <span className="truncate">Verificada</span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/*
               * Placeholder de QR de acceso al club:
               * Cuando exista el endpoint de credencial (ej. GET /socios/mi-carnet-qr),
               * reemplazar este bloque por `<PortalQRCode value={carnetQrToken} size={88} />`.
               */}
              <div
                aria-label="Código QR de acceso del carnet (próximamente)"
                className="flex shrink-0 items-center gap-3 rounded-[var(--radius-control)] bg-white/[0.04] p-3 sm:w-[124px] sm:flex-col sm:text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-control)] bg-white/[0.08] text-[var(--portal-text-secondary)] sm:h-[76px] sm:w-[76px]">
                  <QrCode size={34} strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[var(--portal-text-primary)]">QR de acceso</p>
                  <p className="text-[11px] text-[var(--portal-text-muted)]">Próximamente</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {membresiaActiva ? (
              <PortalButton
                variant="primary"
                className="min-w-[175px]"
                onClick={() => navigate(ROUTES.miCuotaSocial)}
              >
                <CreditCard size={15} />
                VER MIS CUOTAS
              </PortalButton>
            ) : (
              <PortalButton
                variant="primary"
                className="min-w-[190px]"
                onClick={() => navigate(ROUTES.hacermeSocio)}
              >
                <UserPlus size={15} />
                QUIERO HACERME SOCIO
              </PortalButton>
            )}

            <PortalButton variant="ghost" onClick={() => navigate(ROUTES.eventos)}>
              <CalendarDays size={15} />
              Explorar eventos
            </PortalButton>
          </div>
        </PortalSurface>

        {/* Columna derecha: Agenda del club (sin caja de sesión duplicada) */}
        <PortalSurface className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--portal-text-secondary)]">
                Agenda del club
              </h2>
              {etiquetaCupoAgenda && (
                <PortalTag tone="neutral">{etiquetaCupoAgenda}</PortalTag>
              )}
            </div>

            {proximoEvento ? (
              <div className="mt-5">
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                  {proximoEvento.nombre}
                </h3>

                <div className="mt-3 space-y-2 text-[13px] text-[var(--portal-text-secondary)]">
                  <p className="flex items-center gap-2 tabular-nums">
                    <CalendarDays size={14} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden="true" />
                    <span>{formatFechaEvento(proximoEvento.fechaEvento)}</span>
                  </p>
                  {proximoEvento.lugarAcreditacion && (
                    <p className="flex items-center gap-2">
                      <MapPin size={14} className="shrink-0 text-[var(--portal-text-muted)]" aria-hidden="true" />
                      <span className="truncate">{proximoEvento.lugarAcreditacion}</span>
                    </p>
                  )}
                </div>

                {/* Precio claro: original tachado + precio socio destacado + tag % OFF */}
                <div className="mt-5 border-t border-[var(--portal-border-subtle)] pt-4">
                  {tieneDescuentoSocio ? (
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-xs text-[var(--portal-text-muted)] line-through tabular-nums">
                        {formatPrecio(proximoEvento.precio)}
                      </span>
                      <span className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                        {descuentoSocio === 100
                          ? 'Gratis'
                          : formatPrecio(precioSocioCalculado)}
                      </span>
                      <span className="rounded-[var(--radius-tag)] bg-[var(--portal-neutral-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--portal-text-secondary)]">
                        {descuentoSocio}% OFF socios
                      </span>
                    </div>
                  ) : (
                    <span className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                      {formatPrecio(proximoEvento.precio)}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                  Torneos, peñas y actividades
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--portal-text-secondary)]">
                  Consultá las próximas fechas del club y adquirí tus pases digitales con beneficios
                  exclusivos para socios.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-2">
            <button
              type="button"
              onClick={() => navigate(ROUTES.eventos)}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] text-[13px] font-medium text-[var(--portal-text-secondary)] transition-colors hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
            >
              <span>Ver calendario completo</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </PortalSurface>
      </div>

      {/* Tarjetas accionables con estado real de la cuenta */}
      <section aria-labelledby="portal-resumen-titulo" className="space-y-3.5">
        <h2
          id="portal-resumen-titulo"
          className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--portal-text-secondary)]"
        >
          Tu actividad en el club
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Próxima cuota a vencer */}
          <button
            type="button"
            onClick={() => navigate(rutaProximaCuota)}
            className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] p-5 text-left shadow-[var(--portal-card-shadow)] transition-colors duration-150 hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
                Próxima cuota
              </span>
              <CreditCard size={15} className="text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]" aria-hidden="true" />
            </div>

            <div className="mt-3">
              {esOFueSocio || participa ? (
                proximaCuota ? (
                  <>
                    <p className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                      {moneda.format(proximaCuota.monto)}
                    </p>
                    <p className="mt-1 truncate text-xs text-[var(--portal-text-secondary)]">
                      {formatearPeriodo(proximaCuota.periodo)} ·{' '}
                      {cuotasPendientesTotales.length === 1
                        ? '1 pendiente'
                        : `${cuotasPendientesTotales.length} pendientes`}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-semibold text-[var(--portal-text-primary)]">Al día</p>
                    <p className="mt-1 text-xs text-[var(--portal-text-secondary)]">
                      Sin cuotas pendientes
                    </p>
                  </>
                )
              ) : (
                <>
                  <p className="text-lg font-semibold text-[var(--portal-text-primary)]">Sin membresía</p>
                  <p className="mt-1 text-xs text-[var(--portal-text-secondary)]">
                    Asociate para gestionar cuotas
                  </p>
                </>
              )}
            </div>
          </button>

          {/* 2. Próximo evento */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.eventos)}
            className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] p-5 text-left shadow-[var(--portal-card-shadow)] transition-colors duration-150 hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
                Próximo evento
              </span>
              <CalendarDays size={15} className="text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]" aria-hidden="true" />
            </div>

            <div className="mt-3">
              {proximoEvento ? (
                <>
                  <p className="truncate text-base font-semibold text-[var(--portal-text-primary)]">
                    {proximoEvento.nombre}
                  </p>
                  <p className="mt-1 truncate text-xs text-[var(--portal-text-secondary)] tabular-nums">
                    {formatFechaEvento(proximoEvento.fechaEvento)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-[var(--portal-text-primary)]">Sin eventos</p>
                  <p className="mt-1 text-xs text-[var(--portal-text-secondary)]">
                    Ver cartelera del club
                  </p>
                </>
              )}
            </div>
          </button>

          {/* 3. Reservas activas */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.misReservas)}
            className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] p-5 text-left shadow-[var(--portal-card-shadow)] transition-colors duration-150 hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
                Reservas activas
              </span>
              <CalendarClock size={15} className="text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]" aria-hidden="true" />
            </div>

            <div className="mt-3">
              {proximaReserva ? (
                <>
                  <p className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                    {reservasActivas.length}{' '}
                    <span className="text-sm font-medium text-[var(--portal-text-secondary)]">
                      {reservasActivas.length === 1 ? 'activa' : 'activas'}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-xs text-[var(--portal-text-secondary)]">
                    {proximaReserva.espacio.nombre} ·{' '}
                    {ETIQUETA_ESTADO_RESERVA[proximaReserva.estado]}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-[var(--portal-text-primary)]">Sin reservas</p>
                  <p className="mt-1 text-xs text-[var(--portal-text-secondary)]">
                    Solicitá un espacio del club
                  </p>
                </>
              )}
            </div>
          </button>

          {/* 4. Entradas disponibles */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.misEntradas)}
            className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] p-5 text-left shadow-[var(--portal-card-shadow)] transition-colors duration-150 hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
                Entradas disponibles
              </span>
              <Ticket size={15} className="text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]" aria-hidden="true" />
            </div>

            <div className="mt-3">
              {totalEntradas > 0 ? (
                <>
                  <p className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                    {totalEntradas}{' '}
                    <span className="text-sm font-medium text-[var(--portal-text-secondary)]">
                      {totalEntradas === 1 ? 'vigente' : 'vigentes'}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-xs text-[var(--portal-text-secondary)]">
                    {proximaEntrada?.evento?.nombre ?? 'Listas para presentar QR'}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-[var(--portal-text-primary)]">Sin entradas</p>
                  <p className="mt-1 text-xs text-[var(--portal-text-secondary)]">
                    Tus pases QR aparecerán acá
                  </p>
                </>
              )}
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
