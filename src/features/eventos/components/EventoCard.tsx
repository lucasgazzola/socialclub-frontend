import { Link } from 'react-router-dom';
import { Calendar, Clock, Ticket, MapPin, Pencil, Info } from 'lucide-react';
import { Button, Badge } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import { ROUTES } from '@/routes/paths';
import faviconBlanco from '@/assets/favicon-blanco.png';
import type { Evento } from '../types';
import {
  formatFechaEvento,
  formatPrecio,
  formatPrecioSocio,
  getEstadoVisual,
  ventaAbierta,
} from '../helpers';

interface Props {
  evento: Evento;
  /** Callback para ver el detalle completo del evento */
  onVerDetalle?: (evento: Evento) => void;
  /** Callback para editar el evento. Si no se pasa, el botón no se renderiza. */
  onEditar?: (evento: Evento) => void;
}

export function EventoCard({ evento, onVerDetalle, onEditar }: Props) {
  const estadoVisual = getEstadoVisual(evento);
  const esBorrador = evento.estado === 'BORRADOR';
  const badgeLabel = esBorrador ? 'Borrador' : estadoVisual.label;
  const badgeClass = esBorrador
    ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20'
    : estadoVisual.badgeClass;

  const estaEnPeriodoVenta = ventaAbierta(evento);
  const estaHabilitadoComprar = estaEnPeriodoVenta;
  const precioSocioTexto = formatPrecioSocio(evento.precio, evento.descuentoSocio);

  // La imagen temporal en estado local se pierde al recargar la página (comportamiento esperado).
  const tieneImagenTemp = Boolean(evento.tempImageUrl);
  const esDefaultImage =
    !tieneImagenTemp &&
    (!evento.imageUrl || evento.imageUrl.includes('favicon-blanco.png'));

  const imageSrc = tieneImagenTemp
    ? (evento.tempImageUrl as string)
    : esDefaultImage
      ? faviconBlanco
      : evento.imageUrl;

  const precioTexto = formatPrecio(evento.precio);
  const fechaInicioTexto = formatFechaEvento(evento.fechaEvento);
  const fechaFinTexto = evento.fechaFin ? formatFechaEvento(evento.fechaFin) : null;

  return (
    <article
      data-testid={`evento-card-${evento.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:border-slate-300 hover:shadow-sm sm:flex-row"
    >
      {/* ─── Portada fija y proporcional (sin estirar la tarjeta según el alto natural de la imagen) ─── */}
      <div
        className={cn(
          'relative w-full shrink-0 overflow-hidden border-b border-slate-100 sm:w-44 sm:min-h-[168px] sm:border-r sm:border-b-0',
          esDefaultImage
            ? 'flex h-36 items-center justify-center bg-slate-900 p-6 sm:h-auto'
            : 'aspect-16/9 bg-slate-100 sm:aspect-auto',
        )}
      >
        <img
          src={imageSrc}
          alt={evento.nombre}
          loading="lazy"
          className={
            esDefaultImage
              ? 'max-h-16 max-w-16 object-contain opacity-90'
              : 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] sm:absolute sm:inset-0'
          }
        />
      </div>

      {/* ─── Contenido derecho ─── */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:px-5 sm:py-4">
        {/* Cabecera: Título + Estado, metadatos de fecha/lugar y descripción */}
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            <h3
              data-testid={`evento-titulo-${evento.id}`}
              className="min-w-0 text-base font-semibold leading-snug tracking-tight text-slate-900"
            >
              {evento.nombre}
            </h3>
            <Badge className={cn('shrink-0', badgeClass)}>{badgeLabel}</Badge>
          </div>

          {/* Fecha de inicio, fin y lugar agrupados semánticamente */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            {fechaInicioTexto && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Calendar size={13.5} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span>{fechaInicioTexto}</span>
              </span>
            )}

            {fechaFinTexto && (
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13.5} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span>Fin: {fechaFinTexto}</span>
              </span>
            )}

            {evento.lugarAcreditacion && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13.5} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span>{evento.lugarAcreditacion}</span>
              </span>
            )}
          </div>

          {/* Descripción con clamp de 2 líneas */}
          {evento.descripcion && (
            <p className="pt-0.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {evento.descripcion}
            </p>
          )}
        </div>

        {/* ─── Pie estructurado: Precios a la izquierda · Acciones alineadas a la derecha ─── */}
        <div className="mt-auto flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {evento.requiereEntrada ? (
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums',
                  estadoVisual.opacidadChipEntradasReducida && 'opacity-60',
                )}
              >
                <Ticket size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-slate-900">{precioTexto}</strong>
                  {estaEnPeriodoVenta &&
                    evento.entradasDisponibles !== null &&
                    evento.entradasDisponibles !== undefined && (
                      <span className="text-slate-500"> · {evento.entradasDisponibles} disp.</span>
                    )}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <Ticket size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
                <strong className="font-semibold text-slate-900">Gratis</strong>
              </span>
            )}

            {precioSocioTexto && (
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset tabular-nums">
                {precioSocioTexto}
              </span>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:ml-auto">
            {onVerDetalle && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onVerDetalle(evento)}
                aria-label={`Ver detalle de ${evento.nombre}`}
                data-testid={`evento-detalle-${evento.id}`}
                className="gap-1.5 px-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Info size={14} aria-hidden="true" />
                Ver detalle
              </Button>
            )}

            {onEditar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEditar(evento)}
                aria-label={`Editar evento ${evento.nombre}`}
                data-testid={`evento-editar-${evento.id}`}
                className="gap-1.5 px-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Pencil size={14} aria-hidden="true" />
                Editar
              </Button>
            )}

            {estaHabilitadoComprar && (
              <Link
                to={ROUTES.comprarEntradas(evento.id)}
                data-testid={`evento-comprar-${evento.id}`}
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] transition-all select-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.99]"
              >
                <Ticket size={14} aria-hidden="true" className="text-slate-500" />
                Comprar entradas
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

