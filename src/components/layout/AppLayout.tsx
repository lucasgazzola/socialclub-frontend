import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CalendarCheck2,
  ChartColumn,
  BarChart3,
  Coins,
  CreditCard,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  User,
  Users,
  UserRound,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Dumbbell,
  Building2,
  Timer,
  Bell,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Breadcrumbs, ClubLogo } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { RolNombre } from '@/features/auth/types';
import { tieneAcceso } from '@/features/auth/utils/permisos';
import { NotificacionesBell } from '@/features/documentacion/components/NotificacionesBell';
import {
  useAlertasDocumentacion,
  usePendientesRevision,
} from '@/features/documentacion/hooks/useDocumentacion';
import { ROUTES, cruzaZonas } from '@/routes/paths';
import { cn } from '@/lib/utils/cn';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: RolNombre[];
  /** Decisión 0011: permiso efectivo que habilita este ítem en el menú lateral. */
  permiso?: string;
  /** Si está activo, el ítem solo se muestra cuando el usuario NO tiene membresía activa. */
  soloSinMembresia?: boolean;
  /** Roles para los que el ítem no se muestra. */
  ocultarParaRoles?: RolNombre[];
  /** Si está activo, el ítem solo se muestra si el usuario es o fue socio (tiene o tuvo membresías). */
  soloSocioOExSocio?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'Principal',
    items: [
      { to: ROUTES.dashboard, label: 'Inicio', icon: LayoutDashboard },
      {
        to: ROUTES.dashboardGestion,
        label: 'Dashboard',
        icon: BarChart3,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'dashboard:ver',
      },
      {
        to: ROUTES.notificaciones,
        label: 'Notificaciones',
        icon: Bell,
        roles: ['ADMIN', 'DELEGADO'],
        permiso: 'documentacion:revisar',
      },
    ],
  },
  {
    title: 'Gestión Social',
    items: [
      {
        to: ROUTES.socios,
        label: 'Socios',
        icon: Users,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'socios:ver',
      },
      {
        to: ROUTES.participantes,
        label: 'Participantes',
        icon: UserRound,
        roles: ['ADMIN', 'COLABORADOR', 'DELEGADO'],
        permiso: 'inscripciones:ver',
      },
      {
        to: ROUTES.solicitudesInscripcion,
        label: 'Solicitudes de inscripción',
        icon: ClipboardList,
        roles: ['ADMIN', 'DELEGADO'],
        permiso: 'inscripciones:gestionar',
      },
      {
        to: ROUTES.disciplinas,
        label: 'Disciplinas',
        icon: Dumbbell,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'disciplinas:ver',
      },
    ],
  },
  {
    title: 'Operaciones',
    items: [
      { to: ROUTES.eventosAdmin, label: 'Eventos', icon: CalendarDays },
      {
        to: ROUTES.validarAcceso,
        label: 'Validar QR',
        icon: QrCode,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'entradas:validar',
      },
      {
        to: ROUTES.solicitudesReserva,
        label: 'Solicitudes de reserva',
        icon: CalendarCheck2,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'reservas:gestionar',
      },
      {
        to: ROUTES.espacios,
        label: 'Espacios físicos',
        icon: Building2,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'espacios:gestionar',
      },
      {
        to: ROUTES.cuotas,
        label: 'Cuotas',
        icon: Coins,
        roles: ['ADMIN'],
        permiso: 'cuotas:configurar',
      },
      {
        to: ROUTES.cobrarCuotaDeportiva,
        label: 'Cobrar cuota deportiva',
        icon: CreditCard,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'cuotas:cobrar',
      },
      {
        to: ROUTES.historialCuotaDeportiva,
        label: 'Historial deportivo',
        icon: ClipboardList,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'cuotas:cobrar',
      },
      {
        to: ROUTES.morososCuotaSocial,
        label: 'Morosos cuota social',
        icon: Coins,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'cuotas:cobrar',
      },
      {
        to: ROUTES.morososCuotaDeportiva,
        label: 'Morosos cuota deportiva',
        icon: Coins,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'cuotas:cobrar',
      },
      {
        to: ROUTES.estadoFinanciero,
        label: 'Estado financiero',
        icon: ChartColumn,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'reportes:ver',
      },
      {
        to: ROUTES.reporteAsistencia,
        label: 'Asistencia a eventos',
        icon: BarChart3,
        roles: ['ADMIN', 'COLABORADOR'],
        permiso: 'reportes:ver',
      },
    ],
  },
  {
    title: 'Administración',
    items: [
      {
        to: ROUTES.usuarios,
        label: 'Usuarios',
        icon: ShieldCheck,
        roles: ['ADMIN'],
        permiso: 'usuarios:ver',
      },
      {
        to: ROUTES.auditoria,
        label: 'Auditoría',
        icon: ClipboardList,
        roles: ['ADMIN'],
        permiso: 'auditoria:ver',
      },
      {
        to: ROUTES.tareas,
        label: 'Tareas automáticas',
        icon: Timer,
        roles: ['ADMIN'],
        permiso: 'tareas:ejecutar',
      },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  [ROUTES.dashboard]: 'Panel de Inicio',
  [ROUTES.dashboardGestion]: 'Dashboard de Gestión',
  [ROUTES.notificaciones]: 'Notificaciones',
  [ROUTES.solicitudesReserva]: 'Solicitudes de Reserva',
  [ROUTES.espacios]: 'Espacios Físicos',
  [ROUTES.socios]: 'Socios del Club',
  [ROUTES.eventosAdmin]: 'Eventos y Actividades',
  [ROUTES.validarAcceso]: 'Control de Acceso QR',
  [ROUTES.usuarios]: 'Usuarios',
  [ROUTES.cuotas]: 'Configuración de Cuotas',
  [ROUTES.cobrarCuotaDeportiva]: 'Cobro de Cuota Deportiva',
  [ROUTES.historialCuotaDeportiva]: 'Historial de Cuotas Deportivas',
  [ROUTES.morososCuotaSocial]: 'Morosos de Cuota Social',
  [ROUTES.morososCuotaDeportiva]: 'Morosos de Cuota Deportiva',
  [ROUTES.estadoFinanciero]: 'Estado Financiero',
  [ROUTES.reporteAsistencia]: 'Reporte de Asistencia a Eventos',
  [ROUTES.disciplinas]: 'Gestión de Disciplinas',
  [ROUTES.auditoria]: 'Auditoría de Operaciones',
  [ROUTES.tareas]: 'Tareas Automáticas',
  [ROUTES.participantes]: 'Participantes de Disciplinas',
  [ROUTES.solicitudesInscripcion]: 'Solicitudes de Inscripción',
};

/**
 * Estructura visual de las páginas autenticadas:
 * Inspirado en Apex Dashboard (shadcn/ui + Tailwind v4).
 */
export function AppLayout() {
  const { usuario, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const veNotificaciones =
    usuario?.roles.some((r) => r === 'ADMIN' || r === 'DELEGADO') ?? false;
  const { data: alertasDoc = [] } = useAlertasDocumentacion(veNotificaciones);
  const { data: pendientesRevision = [] } = usePendientesRevision(veNotificaciones);
  const totalNotificaciones = pendientesRevision.length + alertasDoc.length;

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const [colapsado, setColapsado] = useState(() => {
    try {
      return localStorage.getItem('sc-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleColapso = () => {
    setColapsado((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sc-sidebar-collapsed', String(next));
      } catch {
        // ignorar
      }
      return next;
    });
  };

  const [seccionesAbiertas, setSeccionesAbiertas] = useState<Record<string, boolean>>(() => {
    try {
      const guardado = localStorage.getItem('sc-sidebar-sections');
      if (guardado) {
        return JSON.parse(guardado) as Record<string, boolean>;
      }
    } catch {
      // fallback
    }
    return {
      Principal: true,
      'Gestión Social': true,
      Operaciones: true,
      Administración: true,
    };
  });

  const toggleSeccion = (titulo: string) => {
    setSeccionesAbiertas((prev) => {
      const next = {
        ...prev,
        [titulo]: prev[titulo] === false ? true : false,
      };
      try {
        localStorage.setItem('sc-sidebar-sections', JSON.stringify(next));
      } catch {
        // ignorar
      }
      return next;
    });
  };

  const tieneMembresia = usuario?.persona?.membresias?.some((m) => m.activo);
  const esOFueSocio = Boolean(
    usuario?.persona?.membresias && usuario.persona.membresias.length > 0,
  );

  // Filtrar secciones y sus ítems visibles según permisos efectivos (o roles de respaldo) y membresía
  const seccionesVisibles = navSections
    .map((seccion) => ({
      ...seccion,
      items: seccion.items.filter(
        (item) =>
          (!item.soloSinMembresia || !tieneMembresia) &&
          !item.ocultarParaRoles?.some((rol) => usuario?.roles.includes(rol)) &&
          (!item.soloSocioOExSocio || esOFueSocio) &&
          ((!item.roles && !item.permiso) ||
            tieneAcceso(usuario, {
              permisos: item.permiso ? [item.permiso] : undefined,
              rolesRespaldo: item.roles,
            })),
      ),
    }))
    .filter((seccion) => seccion.items.length > 0);

  const iniciales =
    `${usuario?.nombre?.[0] ?? ''}${usuario?.apellido?.[0] ?? ''}`.toUpperCase() || 'SC';

  const rolPrincipal = usuario?.roles?.[0] ?? 'USUARIO';

  const tituloActual =
    ROUTE_TITLES[location.pathname] ??
    (/^\/admin\/usuarios\/\d+$/.test(location.pathname) ? 'Detalle de Usuario' : undefined) ??
    seccionesVisibles
      .flatMap((s) => s.items)
      .find((i) => i.to === location.pathname)?.label ??
    'SocialClub';

  const sidebarColapsado = colapsado && !mobileOpen;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50/70">
      {/* Backdrop mobile para cerrar el drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar estilo Apex Dashboard adaptado a SocialClub */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between border-r border-sidebar-border bg-sidebar-bg text-slate-300 transition-all duration-300 ease-in-out md:relative md:z-40 md:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          colapsado ? 'md:w-[70px]' : 'md:w-[260px]',
        )}
      >
        {/* Botón flotante para colapsar/expandir en el borde derecho del sidebar (solo desktop) */}
        <button
          type="button"
          onClick={toggleColapso}
          title={colapsado ? 'Expandir menú' : 'Contraer menú'}
          className="hidden md:flex absolute -right-3 top-5 z-50 h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-sidebar-bg text-slate-400 shadow-md hover:border-brand-500/50 hover:bg-sidebar-surface hover:text-white transition-all focus:outline-none"
        >
          {colapsado ? (
            <ChevronRight size={13} strokeWidth={2.5} />
          ) : (
            <ChevronLeft size={13} strokeWidth={2.5} />
          )}
        </button>

        {/* Cabecera del Sidebar con el Escudo Oficial */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-sidebar-border transition-all',
            sidebarColapsado ? 'justify-center px-0' : 'justify-between px-4',
          )}
        >
          <div className={cn('flex items-center min-w-0', sidebarColapsado ? 'justify-center' : 'gap-3')}>
            <ClubLogo size={sidebarColapsado ? 34 : 38} />
            {!sidebarColapsado && (
              <div className="flex flex-col min-w-0">
                <span className="truncate text-sm font-bold tracking-tight text-white">
                  SocialClub
                </span>
                <span className="truncate text-[10px] font-semibold uppercase tracking-widest text-brand-300/90">
                  Panel de gestión
                </span>
              </div>
            )}
          </div>
          {!sidebarColapsado && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar menú"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-sidebar-border/60 hover:text-white md:hidden"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Menú navegable con secciones */}
        <nav
          className={cn(
            'scrollbar-fade flex-1 overflow-y-auto py-4 transition-all',
            sidebarColapsado ? 'px-2 space-y-4' : 'px-3 space-y-5',
          )}
        >
          {seccionesVisibles.map((seccion, sIndex) => {
            const estaAbierta = seccionesAbiertas[seccion.title] !== false;

            return (
              <div key={seccion.title} className="space-y-1">
                {sidebarColapsado ? (
                  sIndex > 0 && <div className="my-2 mx-auto w-6 border-t border-sidebar-border" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSeccion(seccion.title)}
                    className="group flex w-full items-center justify-between px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400/70 hover:text-white transition-colors focus:outline-none select-none bg-transparent cursor-pointer"
                  >
                    <span className="transition-colors group-hover:text-white">{seccion.title}</span>
                    <ChevronDown
                      size={11}
                      strokeWidth={2}
                      className={cn(
                        'text-slate-500 transition-all duration-200 group-hover:text-white',
                        !estaAbierta && '-rotate-90',
                      )}
                    />
                  </button>
                )}

                {(!sidebarColapsado && !estaAbierta) ? null : (
                  <div className="space-y-0.5">
                    {seccion.items.map(({ to, label, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        end={to === ROUTES.dashboard || to === ROUTES.cuotas}
                        onClick={() => setMobileOpen(false)}
                        title={sidebarColapsado ? label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex items-center border transition-colors duration-75 select-none',
                            sidebarColapsado
                              ? cn(
                                'mx-auto h-10 w-10 justify-center rounded-xl',
                                isActive
                                  ? 'bg-brand-900/40 text-brand-400 border-brand-500/40'
                                  : 'bg-transparent text-slate-300/80 border-transparent hover:bg-sidebar-border/50 hover:text-white',
                              )
                              : cn(
                                'gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                                isActive
                                  ? 'bg-brand-900/40 text-brand-300 border-brand-500/30'
                                  : 'bg-transparent text-slate-300/80 border-transparent hover:bg-sidebar-border/50 hover:text-white',
                              ),
                          )
                        }
                      >
                        <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                        {!sidebarColapsado && <span className="truncate flex-1">{label}</span>}
                        {!sidebarColapsado && to === ROUTES.notificaciones && totalNotificaciones > 0 && (
                          <span className="ml-auto rounded-full bg-brand-500/20 px-2 py-0.5 text-[11px] font-semibold leading-none text-brand-300 ring-1 ring-inset ring-brand-400/30">
                            {totalNotificaciones > 99 ? '99+' : totalNotificaciones}
                          </span>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Pie de Usuario */}
        <div className="border-t border-sidebar-border p-3">
          {sidebarColapsado ? (
            <div className="flex flex-col items-center gap-2">
              <div
                title={usuario ? `${usuario.nombre} ${usuario.apellido} (${rolPrincipal})` : 'Invitado'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-brand-600 to-brand-800 text-xs font-bold text-white shadow-xs ring-1 ring-white/10"
              >
                {iniciales}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-sidebar-surface/80 border border-sidebar-border p-2 transition-all">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-brand-600 to-brand-800 text-xs font-bold text-white shadow-xs ring-1 ring-white/10">
                  {iniciales}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="truncate text-xs font-semibold text-white">
                    {usuario ? `${usuario.nombre} ${usuario.apellido}` : 'Invitado'}
                  </span>
                  <span className="truncate text-[10px] font-medium text-brand-300/90">
                    {usuario ? rolPrincipal : 'Público'}
                  </span>
                </div>
              </div>

              {usuario ? (
                <button
                  type="button"
                  onClick={() => {
                    // TASK-60: a la landing antes de salir (el login no recuerda la ruta anterior).
                    navigate(ROUTES.inicio, { replace: true });
                    void logout();
                  }}
                  title="Cerrar sesión"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-sidebar-border hover:text-rose-400 transition-colors"
                >
                  <LogOut size={16} strokeWidth={1.8} />
                </button>
              ) : (
                <NavLink
                  to={ROUTES.login}
                  title="Iniciar sesión"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-sidebar-border hover:text-blue-400 transition-colors"
                >
                  <User size={16} strokeWidth={1.8} />
                </NavLink>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Contenedor Principal: Top Header + Contenido de Ruta */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Header Bar estilo Apex */}
        <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/90 px-4 sm:px-6 md:px-8 backdrop-blur-xs shadow-[0_1px_2px_0_rgba(0,0,0,0.02)]">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 md:hidden"
            >
              <Menu size={18} />
            </button>
            <h1 className="truncate text-base sm:text-lg font-semibold text-slate-900 tracking-tight">
              {tituloActual}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {veNotificaciones && (
              <NotificacionesBell pendientes={pendientesRevision} alertas={alertasDoc} />
            )}

            {cruzaZonas(usuario?.roles) && (
              <NavLink
                to={ROUTES.miClub}
                className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-brand-200 bg-brand-50 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-2xs transition-colors hover:bg-brand-100"
              >
                <UserRound size={14} aria-hidden />
                <span className="hidden sm:inline">Mi club</span>
              </NavLink>
            )}

            {cruzaZonas(usuario?.roles) && <div className="hidden sm:block h-4 w-px bg-slate-200" />}

            <span className="rounded-md border border-slate-200 bg-white px-2 sm:px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs">
              {usuario ? rolPrincipal : 'Invitado'}
            </span>
          </div>
        </header>

        {/* Contenido principal */}
        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 md:px-8 md:py-6">
          <Breadcrumbs className="mb-1.5" />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
