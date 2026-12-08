import { useState } from 'react';
import {
  ArrowUpDown,
  CalendarPlus,
  CalendarSearch,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Button, DateInput, Input, Modal, Select } from '@/components/ui';
import { EventoForm, type EventoFormValues, type ActualizarEventoFormValues } from '../components/EventoForm';
import { EventoCard } from '../components/EventoCard';
import { EventoDetalleModal } from '../components/EventoDetalleModal';
import { useCrearEvento, useActualizarEvento, useEventos } from '../hooks/useEventos';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { FiltrarEventosParams } from '../api/eventos.api';
import type { EstadoEventoBackend, Evento } from '../types';

const POR_PAGINA = 5;

interface EventosPageProps {
  /**
   * TASK-60: «gestion» en el panel (alta y edición para ADMIN);
   * «socio» en Mi club, donde solo se exploran eventos y se compran entradas.
   */
  modo?: 'gestion' | 'socio';
}

export function EventosPage({ modo = 'gestion' }: EventosPageProps) {
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [eventoEditando, setEventoEditando] = useState<Evento | null>(null);
  const [eventoDetalle, setEventoDetalle] = useState<Evento | null>(null);
  const [pagina, setPagina] = useState(1);
  const [search, setSearch] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [ordenar, setOrdenar] = useState<FiltrarEventosParams['ordenar']>('fecha');
  const [estado, setEstado] = useState<EstadoEventoBackend | ''>('');

  const { usuario } = useAuth();
  const esAdmin = modo === 'gestion' && (usuario?.roles.includes('ADMIN') ?? false);

  const params: FiltrarEventosParams = {
    pagina,
    porPagina: POR_PAGINA,
    ...(search ? { search } : {}),
    ...(fechaDesde ? { fechaDesde } : {}),
    ...(fechaHasta ? { fechaHasta } : {}),
    ...(ordenar ? { ordenar } : {}),
    ...(estado ? { estado } : {}),
  };

  const { data: paginado, isLoading, isError } = useEventos(params);
  const crearEvento = useCrearEvento();
  const actualizarEvento = useActualizarEvento();

  const puedeCrearEvento = esAdmin;
  const totalPaginas = paginado?.totalPaginas ?? 1;
  const total = paginado?.total ?? 0;
  const eventos = paginado?.items ?? [];

  const tieneFiltrosActivos = Boolean(
    search || fechaDesde || fechaHasta || estado || ordenar !== 'fecha',
  );

  function limpiarFiltros() {
    setSearch('');
    setFechaDesde('');
    setFechaHasta('');
    setOrdenar('fecha');
    setEstado('');
    setPagina(1);
  }

  async function handleCrear(values: EventoFormValues) {
    const { tempPreviewUrl, imagenFile, ...rest } = values;
    await crearEvento.mutateAsync({ ...rest, tempPreviewUrl, imagenFile });
    setModalCrearAbierto(false);
    setPagina(1);
  }

  async function handleEditar(values: ActualizarEventoFormValues) {
    if (!eventoEditando) return;
    const { tempPreviewUrl, imagenFile, ...rest } = values;
    await actualizarEvento.mutateAsync({
      id: eventoEditando.id,
      payload: { ...rest, tempPreviewUrl, imagenFile },
    });
    setEventoEditando(null);
  }

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPagina(1);
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Eventos</h1>
          <p className="mt-1 text-sm text-slate-500">
            {modo === 'gestion'
              ? 'Los eventos que siguen en curso aparecen primero. Filtrá por estado o por fecha.'
              : 'Los próximos aparecen primero. Filtrá por estado o por fecha.'}
          </p>
        </div>
        {puedeCrearEvento && (
          <Button onClick={() => setModalCrearAbierto(true)} className="self-start shadow-xs sm:self-auto">
            <Plus size={16} aria-hidden="true" />
            Nuevo evento
          </Button>
        )}
      </header>

      {/* ─── Filtros ─── */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <form onSubmit={handleSearch} className="w-full xl:max-w-xs">
          <Input
            id="search-eventos"
            placeholder="Buscar por nombre o descripción..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPagina(1);
            }}
            leftIcon={<Search aria-hidden="true" />}
          />
        </form>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor="fecha-desde" className="text-xs font-medium whitespace-nowrap text-slate-500">
              Desde:
            </label>
            <DateInput
              id="fecha-desde"
              value={fechaDesde}
              max={fechaHasta || undefined}
              onChange={(iso) => {
                setFechaDesde(iso);
                setPagina(1);
              }}
              containerClassName="w-[138px]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="fecha-hasta" className="text-xs font-medium whitespace-nowrap text-slate-500">
              Hasta:
            </label>
            <DateInput
              id="fecha-hasta"
              value={fechaHasta}
              min={fechaDesde || undefined}
              onChange={(iso) => {
                setFechaHasta(iso);
                setPagina(1);
              }}
              containerClassName="w-[138px]"
            />
          </div>

          <Select
            id="estado-eventos"
            aria-label="Filtrar por estado del evento"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value as EstadoEventoBackend | '');
              setPagina(1);
            }}
            leftIcon={<Filter aria-hidden="true" />}
            className="w-full sm:w-44"
          >
            <option value="">Todos los estados</option>
            <option value="PUBLICADO">Publicados</option>
            {esAdmin && <option value="BORRADOR">Borradores</option>}
            <option value="FINALIZADO">Finalizados</option>
            <option value="CANCELADO">Cancelados</option>
          </Select>

          <Select
            id="ordenar-eventos"
            value={ordenar}
            onChange={(e) => {
              setOrdenar(e.target.value as FiltrarEventosParams['ordenar']);
              setPagina(1);
            }}
            leftIcon={<ArrowUpDown aria-hidden="true" />}
            className="w-full sm:w-48"
            aria-label="Ordenar eventos por"
          >
            <option value="fecha">Próximos primero</option>
            <option value="nombre">Por nombre</option>
            <option value="reciente">Más recientes</option>
          </Select>

          {tieneFiltrosActivos && (
            <Button
              variant="ghost"
              size="sm"
              onClick={limpiarFiltros}
              className="h-9.5 gap-1.5 px-2.5 text-xs text-slate-500 hover:text-slate-900"
            >
              <X size={14} aria-hidden="true" />
              Limpiar filtros
            </Button>
          )}
        </div>
      </div>

      {/* ─── Modal crear evento ─── */}
      <Modal
        open={modalCrearAbierto}
        title="Nuevo evento"
        description="Completá los datos para crear un nuevo evento."
        icon={<CalendarPlus />}
        size="lg"
        onClose={() => setModalCrearAbierto(false)}
      >
        <EventoForm
          modo="crear"
          onSubmit={handleCrear}
          submitLabel="Crear evento"
          onCancel={() => setModalCrearAbierto(false)}
        />
      </Modal>

      {/* ─── Modal editar evento (US-54) ─── */}
      <Modal
        open={eventoEditando !== null}
        title="Editar evento"
        description="Modificá los datos del evento. Los cambios en precio aplican solo a futuras compras."
        icon={<Pencil />}
        size="lg"
        onClose={() => setEventoEditando(null)}
      >
        {eventoEditando && (
          <EventoForm
            modo="editar"
            eventoInicial={eventoEditando}
            onSubmit={handleEditar}
            submitLabel="Guardar cambios"
            onCancel={() => setEventoEditando(null)}
          />
        )}
      </Modal>

      {/* ─── Modal detalle evento (US-53) ─── */}
      <EventoDetalleModal
        evento={eventoDetalle}
        open={eventoDetalle !== null}
        onClose={() => setEventoDetalle(null)}
      />

      {/* ─── Lista ─── */}
      {isLoading ? (
        <div className="space-y-3" data-testid="eventos-skeleton">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex animate-pulse flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs sm:flex-row"
            >
              <div className="h-36 w-full bg-slate-200 sm:h-[168px] sm:w-44 shrink-0" />
              <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:px-5 sm:py-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-1/3 rounded bg-slate-200" />
                    <div className="h-5 w-20 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-3.5 w-1/2 rounded bg-slate-200" />
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="h-6 w-32 rounded-md bg-slate-200" />
                  <div className="h-8 w-44 rounded-lg bg-slate-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          No se pudieron cargar los eventos. Intentalo de nuevo más tarde.
        </div>
      ) : eventos.length === 0 ? (
        <div
          data-testid="eventos-vacio"
          className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-10 text-center text-sm text-slate-500 shadow-2xs"
        >
          <CalendarSearch className="mx-auto text-slate-300" size={28} aria-hidden="true" />
          <p>No hay eventos disponibles en este momento.</p>
          {tieneFiltrosActivos && (
            <Button variant="secondary" size="sm" onClick={limpiarFiltros}>
              Limpiar filtros
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3" data-testid="eventos-lista">
          {eventos.map((evento) => (
            <EventoCard
              key={evento.id}
              evento={evento}
              onVerDetalle={setEventoDetalle}
              onEditar={esAdmin ? setEventoEditando : undefined}
            />
          ))}
        </div>
      )}

      {/* ─── Paginación ─── */}
      {!isLoading && !isError && totalPaginas > 1 && (
        <nav
          className="flex items-center justify-between border-t border-slate-200 pt-4"
          aria-label="Paginación de eventos"
          data-testid="paginacion-eventos"
        >
          <p className="text-sm text-slate-500">
            {total} evento{total !== 1 ? 's' : ''} · Página {pagina} de {totalPaginas}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              disabled={pagina <= 1}
              aria-label="Página anterior"
              data-testid="pagina-anterior"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              disabled={pagina >= totalPaginas}
              aria-label="Página siguiente"
              data-testid="pagina-siguiente"
            >
              Siguiente
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}

