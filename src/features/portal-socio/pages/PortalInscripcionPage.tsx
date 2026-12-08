import { useState } from 'react';
import { CalendarClock, Dumbbell, FileText, Upload, Users } from 'lucide-react';
import {
  useCatalogoInscripcion,
  useMisSolicitudesInscripcion,
  useCancelarSolicitudInscripcion,
  useSubirDocumentacionSolicitud,
} from '@/features/inscripcion/hooks/useSolicitarInscripcion';
import type {
  DisciplinaCatalogo,
  EstadoSolicitudInscripcion,
  SolicitudInscripcion,
} from '@/features/inscripcion/types';
import { PortalSolicitarInscripcionModal } from '../components/PortalModals';
import { SubirDocumentacionSolicitudModal } from '@/features/inscripcion/components/SubirDocumentacionSolicitudModal';
import {
  PortalButton,
  PortalModal,
  PortalEmptyState,
  PortalSegmentedSwitch,
  PortalSpinner,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from '../components/PortalUI';
import { useLocation } from 'react-router-dom';
import { ROUTES } from '@/routes/paths';

type TabView = 'catalogo' | 'solicitudes';

const ESTADO_SOLICITUD_TONE: Record<
  EstadoSolicitudInscripcion,
  { label: string; tone: 'active' | 'pending' | 'danger' | 'neutral' }
> = {
  PENDIENTE: { label: 'Pendiente', tone: 'pending' },
  PENDIENTE_DOCUMENTACION: { label: 'Falta documentación', tone: 'pending' },
  APROBADA: { label: 'Aprobada', tone: 'active' },
  RECHAZADA: { label: 'Rechazada', tone: 'danger' },
  CANCELADA: { label: 'Cancelada', tone: 'neutral' },
};

/**
 * Disciplinas e inscripción propias del portal de socios: tarjetas afiladas + lista de postulaciones sin tabla admin.
 */
export function PortalInscripcionPage() {
  const { pathname } = useLocation();
  // TASK-60: /mi-club/disciplinas/solicitudes abre directo en «Mis solicitudes».
  const [tabActual, setTabActual] = useState<TabView>(
    pathname === ROUTES.misSolicitudesInscripcion ? 'solicitudes' : 'catalogo',
  );
  const [disciplinaSeleccionada, setDisciplinaSeleccionada] =
    useState<DisciplinaCatalogo | null>(null);
  const [solicitudACancelar, setSolicitudACancelar] = useState<number | null>(null);
  const [solicitudDocumentacion, setSolicitudDocumentacion] =
    useState<SolicitudInscripcion | null>(null);

  const {
    data: catalogo,
    isLoading: cargandoCatalogo,
    error: errorCatalogo,
  } = useCatalogoInscripcion();
  const { data: solicitudes = [], isLoading: cargandoSolicitudes } =
    useMisSolicitudesInscripcion();
  const { cancelar, isPending: cancelando } = useCancelarSolicitudInscripcion();
  const { subir } = useSubirDocumentacionSolicitud();

  const disciplinas = catalogo?.items ?? [];

  return (
    <div className="space-y-6" data-testid="pagina-solicitar-inscripcion">
      <PortalTitleBar
        title="Disciplinas e inscripción"
        summary="Explorá actividades vigentes, revisá beneficios para socios y gestioná tus postulaciones."
      />

      <div data-testid="tabs-solicitud-inscripcion">
        <PortalSegmentedSwitch<TabView>
          ariaLabel="Vistas de inscripción"
          value={tabActual}
          onChange={setTabActual}
          tabs={[
            { value: 'catalogo', label: 'Catálogo de disciplinas', count: disciplinas.length },
            { value: 'solicitudes', label: 'Mis solicitudes', count: solicitudes.length },
          ]}
        />
      </div>

      {tabActual === 'catalogo' ? (
        cargandoCatalogo ? (
          <div className="flex h-48 items-center justify-center" data-testid="spinner-catalogo">
            <PortalSpinner />
          </div>
        ) : errorCatalogo ? (
          <PortalSurface className="bg-[var(--portal-danger-bg)] p-5 text-sm text-[var(--portal-danger-text)]">
            {errorCatalogo.message || 'No se pudo cargar el catálogo de disciplinas.'}
          </PortalSurface>
        ) : disciplinas.length === 0 ? (
          <PortalEmptyState
            testId="sin-disciplinas-activas"
            icon={<Dumbbell size={20} />}
            title="No hay disciplinas activas disponibles"
            description="Pronto se habilitarán nuevas actividades deportivas para postularte."
          />
        ) : (
          <div
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
            data-testid="catalogo-disciplinas-grid"
          >
            {disciplinas.map((d) => {
              const puedeSolicitar = !d.inscripto && !d.solicitudPendiente;

              return (
                <PortalSurface
                  key={d.id}
                  className="group relative flex flex-col justify-between overflow-hidden p-5 hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)]"
                >
                  <div className="flex flex-1 flex-col" data-testid={`tarjeta-disciplina-${d.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                        {d.nombre}
                      </h2>
                      {d.inscripto ? (
                        <PortalTag tone="active" dot>
                          Inscripto
                        </PortalTag>
                      ) : d.solicitudPendiente ? (
                        <PortalTag tone="pending" dot>
                          Pendiente
                        </PortalTag>
                      ) : null}
                    </div>

                    {d.descripcion && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--portal-text-secondary)]">
                        {d.descripcion}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="border-y border-[var(--portal-border-subtle)] py-3">
                        <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--portal-text-muted)]">
                          Arancel mensual
                        </span>
                        <div className="mt-0.5 flex items-baseline gap-1">
                          <span className="text-xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
                            ${d.arancelMensual.toLocaleString('es-AR')}
                          </span>
                          <span className="text-xs text-[var(--portal-text-muted)]">/ mes</span>
                        </div>
                        {d.descuentoSocioPorcentaje > 0 && catalogo?.esSocio && (
                          <p className="mt-1 text-[11px] font-medium text-[var(--portal-success-text)]">
                            Incluye {d.descuentoSocioPorcentaje}% descuento socio
                          </p>
                        )}
                      </div>

                      <div className="mt-3.5 space-y-2 text-xs text-[var(--portal-text-secondary)]">
                        <div className="flex items-center gap-2">
                          <Users size={14} className="shrink-0 text-[var(--portal-text-muted)]" />
                          <span>
                            {d.categorias.length > 0
                              ? `${d.categorias.length} ${d.categorias.length === 1 ? 'categoría activa' : 'categorías activas'}`
                              : 'Sin categorías divididas'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="shrink-0 text-[var(--portal-text-muted)]" />
                          <span>
                            {d.documentosObligatorios.length > 0
                              ? `${d.documentosObligatorios.length} ${d.documentosObligatorios.length === 1 ? 'requisito documental' : 'requisitos documentales'}`
                              : 'Sin documentación obligatoria'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[var(--portal-border-subtle)] pt-4">
                    <PortalButton
                      variant={puedeSolicitar ? 'primary' : 'secondary'}
                      size="sm"
                      className="w-full"
                      disabled={!puedeSolicitar}
                      onClick={() => setDisciplinaSeleccionada(d)}
                      data-testid={`btn-postularse-${d.id}`}
                    >
                      {d.inscripto
                        ? 'Ya estás inscripto'
                        : d.solicitudPendiente
                          ? 'Solicitud en revisión'
                          : 'Postularme'}
                    </PortalButton>
                  </div>
                </PortalSurface>
              );
            })}
          </div>
        )
      ) : cargandoSolicitudes ? (
        <div className="flex h-48 items-center justify-center" data-testid="spinner-solicitudes">
          <PortalSpinner />
        </div>
      ) : solicitudes.length === 0 ? (
        <PortalEmptyState
          testId="sin-solicitudes"
          icon={<CalendarClock size={20} />}
          title="Todavía no enviaste solicitudes"
          description="Explorá las disciplinas activas del club para postularte desde tu cuenta."
          action={
            <PortalButton variant="primary" size="sm" onClick={() => setTabActual('catalogo')}>
              Ver catálogo
            </PortalButton>
          }
        />
      ) : (
        /* Feed cronológico de postulaciones (sin <table> administrativa) */
        <PortalSurface
          className="divide-y divide-[var(--portal-border-subtle)] overflow-hidden"
          data-testid="tabla-mis-solicitudes"
        >
          {solicitudes.map((s) => {
            const fecha = new Date(s.fechaSolicitud).toLocaleDateString('es-AR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const meta = ESTADO_SOLICITUD_TONE[s.estado] ?? {
              label: s.estado,
              tone: 'neutral' as const,
            };

            return (
              <div
                key={s.id}
                data-testid={`fila-solicitud-${s.id}`}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:px-5"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--portal-text-primary)]">
                      {s.disciplina.nombre}
                    </span>
                    <span className="text-xs text-[var(--portal-text-muted)]">
                      · {s.categoriaDisciplina?.nombre ?? 'General'}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[var(--portal-text-muted)] tabular-nums">
                    {fecha}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <PortalTag tone={meta.tone} dot>
                    {meta.label}
                  </PortalTag>
                  {s.motivoRechazo ? (
                    <span className="text-xs font-medium text-[var(--portal-danger-text)]">
                      {s.motivoRechazo}
                    </span>
                  ) : s.estado === 'PENDIENTE' ? (
                    <span className="text-xs text-[var(--portal-text-muted)]">
                      En revisión por secretaría
                    </span>
                  ) : null}
                  {['PENDIENTE', 'PENDIENTE_DOCUMENTACION', 'APROBADA'].includes(s.estado) && (
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      {['PENDIENTE', 'PENDIENTE_DOCUMENTACION'].includes(s.estado) && (
                        <PortalButton
                          size="sm"
                          variant="secondary"
                          onClick={() => setSolicitudDocumentacion(s)}
                          data-testid={`btn-documentacion-solicitud-${s.id}`}
                        >
                          <Upload size={14} aria-hidden="true" />
                          Documentación
                        </PortalButton>
                      )}
                      <PortalButton
                        size="sm"
                        variant="danger"
                        onClick={() => setSolicitudACancelar(s.id)}
                        disabled={cancelando}
                        data-testid={`btn-cancelar-solicitud-${s.id}`}
                      >
                        Cancelar
                      </PortalButton>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </PortalSurface>
      )}

      {disciplinaSeleccionada && (
        <PortalSolicitarInscripcionModal
          disciplina={disciplinaSeleccionada}
          open={Boolean(disciplinaSeleccionada)}
          onClose={() => setDisciplinaSeleccionada(null)}
          esSocio={catalogo?.esSocio}
        />
      )}

      <PortalModal
        open={solicitudACancelar !== null}
        onClose={cancelando ? () => {} : () => setSolicitudACancelar(null)}
        title="¿Cancelar solicitud de inscripción?"
        description="Si la solicitud ya está aprobada, también se dará de baja la inscripción vigente."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--portal-text-secondary)]" data-testid="modal-confirmar-cancelacion">
            Esta acción no se puede deshacer.
          </p>
          <div className="flex justify-end gap-2">
            <PortalButton
              variant="secondary"
              size="sm"
              onClick={() => setSolicitudACancelar(null)}
              disabled={cancelando}
            >
              Volver
            </PortalButton>
            <PortalButton
              variant="danger"
              size="sm"
              onClick={() => {
                if (solicitudACancelar === null) return;
                void cancelar(solicitudACancelar).then(() => setSolicitudACancelar(null));
              }}
              disabled={cancelando}
              data-testid="confirmar-cancelacion-solicitud"
            >
              {cancelando ? 'Cancelando…' : 'Sí, cancelar'}
            </PortalButton>
          </div>
        </div>
      </PortalModal>

      <SubirDocumentacionSolicitudModal
        solicitud={solicitudDocumentacion}
        onClose={() => setSolicitudDocumentacion(null)}
        onSubmit={(solicitudId, payload, archivo) => subir({ solicitudId, payload, archivo })}
        documentos={
          solicitudDocumentacion
            ? (() => {
                const disciplina = disciplinas.find(
                  (item) => item.id === solicitudDocumentacion.disciplinaId,
                );
                const categoria = disciplina?.categorias.find(
                  (item) => item.id === solicitudDocumentacion.categoriaDisciplinaId,
                );
                return categoria?.documentosObligatorios ?? disciplina?.documentosObligatorios ?? [];
              })()
            : []
        }
      />
    </div>
  );
}
