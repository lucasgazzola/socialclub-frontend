import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Dumbbell,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  User,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ROUTES, cruzaZonas } from '@/routes/paths';
import { CLUB } from '@/config/club';
import { cn } from '@/lib/utils/cn';
import { PortalBrandLogo } from './PortalUI';
import { PortalThemeToggle } from './PortalThemeToggle';
import { usePortalTheme } from '../hooks/usePortalTheme';

interface AsideNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  soloSinMembresia?: boolean;
  end?: boolean;
}

interface AsideSubItem {
  to: string;
  label: string;
  end?: boolean;
}

const LINKS_ANTES_DE_RESERVAS: AsideNavItem[] = [
  { to: ROUTES.hacermeSocio, label: 'Hacerme socio', icon: UserPlus, soloSinMembresia: true },
  { to: ROUTES.eventos, label: 'Eventos', icon: CalendarDays },
  { to: ROUTES.misEntradas, label: 'Mis entradas', icon: Ticket },
];

const MIS_RESERVAS_SUBITEMS: AsideSubItem[] = [
  { to: ROUTES.misReservas, label: 'Mis solicitudes', end: true },
  { to: ROUTES.solicitarReserva, label: 'Reservar espacio', end: true },
];

const LINKS_DESPUES_DE_RESERVAS: AsideNavItem[] = [
  { to: ROUTES.solicitarInscripcion, label: 'Disciplinas', icon: Dumbbell },
  { to: ROUTES.miDocumentacion, label: 'Documentación', icon: FileText },
];

const MI_CUENTA_SUBITEMS: AsideSubItem[] = [
  { to: ROUTES.perfil, label: 'Editar mis datos', end: true },
  { to: ROUTES.cambiarContrasena, label: 'Cambiar contraseña' },
];

const ID_GRUPO_CUOTAS = 'mis-cuotas';
const ID_GRUPO_RESERVAS = 'mis-reservas';
const ID_GRUPO_CUENTA = 'mi-cuenta';

const NAV_ITEM_BASE =
  'group relative flex w-full items-center justify-between transition-[background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/75';
const NAV_HOVER_INACTIVE =
  'text-[var(--portal-text-secondary)] hover:bg-[var(--nav-hover-bg)] hover:text-[var(--nav-hover-text)]';

interface NavGroupProps {
  id: string;
  label: string;
  icon: LucideIcon;
  subitems: AsideSubItem[];
  abierto: boolean;
  contieneRutaActiva: boolean;
  panelId: string;
  mobile?: boolean;
  onToggle: (id: string) => void;
  onNavigate?: () => void;
}

/**
 * Grupo expandible genérico del sidebar (patrón River ID).
 * La barra lateral roja aparece SOLO cuando la ruta actual pertenece a un subítem,
 * nunca por expandir manualmente el grupo.
 */
function NavGroup({
  id,
  label,
  icon: Icon,
  subitems,
  abierto,
  contieneRutaActiva,
  panelId,
  mobile = false,
  onToggle,
  onNavigate,
}: NavGroupProps) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className={cn(
          NAV_ITEM_BASE,
          mobile
            ? 'min-h-[50px] px-1 py-3.5 text-left text-[15px] font-medium cursor-pointer'
            : 'px-2.5 py-3 text-left text-[13.5px] font-medium cursor-pointer',
          contieneRutaActiva
            ? 'text-[var(--portal-text-primary)] hover:bg-[var(--nav-hover-bg)]'
            : NAV_HOVER_INACTIVE,
        )}
      >
        {contieneRutaActiva && (
          <span
            aria-hidden="true"
            data-nav-bar="true"
            className="absolute inset-y-1.5 left-0 w-0.5 bg-[var(--nav-active-bar)]"
          />
        )}
        <span className="flex items-center gap-3">
          <Icon
            size={mobile ? 17 : 15}
            className={cn(
              'shrink-0 transition-colors',
              contieneRutaActiva
                ? 'text-[var(--portal-text-primary)]'
                : 'text-[var(--portal-text-muted)] group-hover:text-[var(--nav-hover-text)]',
            )}
          />
          <span>{label}</span>
        </span>
        <ChevronRight
          size={mobile ? 16 : 14}
          className={cn(
            'shrink-0 text-[var(--portal-text-muted)] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-[var(--portal-text-primary)]',
            abierto && 'rotate-90 text-[var(--portal-text-primary)]',
          )}
          aria-hidden="true"
        />
      </button>

      {abierto && (
        <ul id={panelId} className="pb-1.5">
          {subitems.map((sub) => (
            <li key={sub.to}>
              <NavLink
                to={sub.to}
                end={sub.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    NAV_ITEM_BASE,
                    mobile
                      ? 'min-h-[44px] py-2.5 pl-[34px] pr-1 text-[14px] font-medium'
                      : 'py-2 pl-[37px] pr-2.5 text-[13px] font-medium',
                    isActive
                      ? 'text-[var(--nav-active-text)] hover:bg-[var(--nav-hover-bg)]'
                      : NAV_HOVER_INACTIVE,
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{sub.label}</span>
                    <ChevronRight
                      size={mobile ? 16 : 14}
                      className={cn(
                        'shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5',
                        isActive
                          ? 'text-[var(--nav-active-text)]'
                          : 'text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]',
                      )}
                    />
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Shell exclusivo del Portal de Socios y Participantes (patrón River ID):
 * sidebar con identidad estática, navegación unificada, grupos expandibles
 * («Mis cuotas» y «Mi cuenta») y «Cerrar sesión» siempre visible al final.
 */
export function PortalSocioLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [drawerMontado, setDrawerMontado] = useState(false);

  // Selector temporal por query param (?tono=base|a|b) para comparar paletas en vivo
  const tonoParam = new URLSearchParams(location.search).get('tono');
  const tono: 'base' | 'a' | 'b' = tonoParam === 'a' || tonoParam === 'b' ? tonoParam : 'base';

  const rutaEnMisCuotas = location.pathname.startsWith(ROUTES.misCuotas);
  const rutaEnMisReservas = location.pathname.startsWith(ROUTES.misReservas);
  const rutaEnMiCuenta = MI_CUENTA_SUBITEMS.some((sub) =>
    sub.end
      ? location.pathname === sub.to
      : location.pathname.startsWith(sub.to),
  );

  // Solo un grupo expandible abierto a la vez; arranca abierto el que contiene la ruta activa.
  const [grupoAbierto, setGrupoAbierto] = useState<string | null>(() => {
    if (rutaEnMisCuotas) return ID_GRUPO_CUOTAS;
    if (rutaEnMisReservas) return ID_GRUPO_RESERVAS;
    if (rutaEnMiCuenta) return ID_GRUPO_CUENTA;
    return null;
  });

  useEffect(() => {
    if (rutaEnMisCuotas) {
      setGrupoAbierto(ID_GRUPO_CUOTAS);
    } else if (rutaEnMisReservas) {
      setGrupoAbierto(ID_GRUPO_RESERVAS);
    } else if (rutaEnMiCuenta) {
      setGrupoAbierto(ID_GRUPO_CUENTA);
    }
  }, [rutaEnMisCuotas, rutaEnMisReservas, rutaEnMiCuenta]);

  useEffect(() => {
    if (drawerAbierto) {
      setDrawerMontado(true);
      return;
    }
    if (!drawerMontado) return;
    const timer = window.setTimeout(() => setDrawerMontado(false), 400);
    return () => window.clearTimeout(timer);
  }, [drawerAbierto, drawerMontado]);

  useEffect(() => {
    if (!drawerAbierto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerAbierto(false);
    };
    const alRedimensionar = () => {
      if (window.innerWidth >= 1024) setDrawerAbierto(false);
    };

    window.addEventListener('keydown', alTecla);
    window.addEventListener('resize', alRedimensionar);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', alTecla);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, [drawerAbierto]);

  const { esClaro } = usePortalTheme();

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevScheme = html.style.colorScheme;

    const fondoBaseTono = esClaro
      ? '#ffffff'
      : tono === 'a'
        ? '#0c0d10'
        : tono === 'b'
          ? '#0b0b0e'
          : '#09090B';
    html.style.backgroundColor = fondoBaseTono;
    body.style.backgroundColor = fondoBaseTono;
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    html.style.colorScheme = esClaro ? 'light' : 'dark';

    return () => {
      html.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      html.style.colorScheme = prevScheme;
    };
  }, [tono, esClaro]);

  const tieneMembresia = Boolean(usuario?.persona?.membresias?.some((m) => m.activo));
  const membresiaActiva = usuario?.persona?.membresias?.find((m) => m.activo);
  const esOFueSocio = Boolean(
    usuario?.persona?.membresias && usuario.persona.membresias.length > 0,
  );
  const tieneCuotas = esOFueSocio || Boolean(usuario?.persona?.tieneInscripciones);

  // DT-62: quien participa sin membresía social ve solo «Cuota deportiva».
  const cuotasSubitems: AsideSubItem[] = [
    ...(esOFueSocio
      ? [{ to: ROUTES.miCuotaSocial, label: 'Cuota social', end: true }]
      : []),
    { to: ROUTES.miCuotaDeportiva, label: 'Cuota deportiva', end: true },
  ];

  const linksAntesDeReservas = LINKS_ANTES_DE_RESERVAS.filter(
    (item) => !item.soloSinMembresia || !tieneMembresia,
  );
  const linksDespuesDeReservas = LINKS_DESPUES_DE_RESERVAS.filter(
    (item) => !item.soloSinMembresia || !tieneMembresia,
  );

  const nombreCompleto = usuario
    ? `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.trim() || usuario.email
    : 'Invitado';

  const iniciales =
    `${usuario?.nombre?.[0] ?? ''}${usuario?.apellido?.[0] ?? ''}`.toUpperCase() || 'SC';

  const etiquetaRol = tieneMembresia
    ? `Socio${membresiaActiva?.categoria?.nombre ? ` · ${membresiaActiva.categoria.nombre}` : ''}`
    : usuario?.roles?.includes('SOCIO')
      ? 'Socio'
      : 'Participante';

  async function handleLogout() {
    setDrawerAbierto(false);
    // TASK-60: primero a la landing, así el login no «recuerda» la página del usuario que salió.
    navigate(ROUTES.inicio, { replace: true });
    await logout();
  }

  function toggleGrupo(id: string) {
    setGrupoAbierto((prev) => (prev === id ? null : id));
  }

  function renderPrimerNivelLink(
    { to, label, icon: Icon, end }: AsideNavItem,
    mobile: boolean,
    onNavigate?: () => void,
  ) {
    return (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            NAV_ITEM_BASE,
            mobile
              ? 'min-h-[50px] px-1 py-3.5 text-[15px] font-medium'
              : 'px-2.5 py-3 text-[13.5px] font-medium',
            isActive
              ? 'text-[var(--nav-active-text)] hover:bg-[var(--nav-hover-bg)]'
              : NAV_HOVER_INACTIVE,
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                data-nav-bar="true"
                className="absolute inset-y-1.5 left-0 w-0.5 bg-[var(--nav-active-bar)]"
              />
            )}
            <span className="flex items-center gap-3">
              <Icon
                size={mobile ? 17 : 15}
                className={cn(
                  'shrink-0 transition-colors',
                  isActive
                    ? 'text-[var(--nav-active-text)]'
                    : 'text-[var(--portal-text-muted)] group-hover:text-[var(--nav-hover-text)]',
                )}
              />
              <span>{label}</span>
            </span>
            <ChevronRight
              size={mobile ? 16 : 14}
              className={cn(
                'shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5',
                isActive
                  ? 'text-[var(--nav-active-text)]'
                  : 'text-[var(--portal-text-muted)] group-hover:text-[var(--portal-text-primary)]',
              )}
            />
          </>
        )}
      </NavLink>
    );
  }

  function renderAsideContent(scope: 'desktop' | 'mobile', onNavigate?: () => void) {
    const mobile = scope === 'mobile';
    return (
      <div className="flex flex-col">
        {/* Bloque de identidad estático: nombre + tipo de socio + avatar decorativo */}
        <div
          className={cn(
            'flex items-center justify-between gap-3',
            mobile ? 'px-1 pb-6 pt-2' : 'px-1 pb-6',
          )}
        >
          <div className="min-w-0">
            <p
              className={cn(
                'truncate font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]',
                mobile ? 'text-[18px]' : 'text-[16px]',
              )}
            >
              {nombreCompleto}
            </p>
            <p
              className={cn(
                'mt-0.5 truncate font-medium text-[var(--portal-text-secondary)]',
                mobile ? 'text-[13px]' : 'text-xs',
              )}
            >
              {etiquetaRol}
            </p>
          </div>

          <div
            aria-hidden="true"
            className={cn(
              'flex shrink-0 select-none items-center justify-center rounded-full border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] font-semibold text-[var(--portal-text-primary)]',
              mobile ? 'h-12 w-12 text-sm' : 'h-10 w-10 text-xs',
            )}
          >
            {iniciales}
          </div>
        </div>

        {/* Navegación principal + grupos expandibles + Cerrar sesión */}
        <nav
          aria-label="Menú del portal de socio"
          className="divide-y divide-[var(--portal-border-subtle)] border-b border-[var(--portal-border-subtle)]"
        >
          {renderPrimerNivelLink(
            { to: ROUTES.miClub, label: 'Inicio', icon: User, end: true },
            mobile,
            onNavigate,
          )}

          {tieneCuotas && (
            <NavGroup
              id={ID_GRUPO_CUOTAS}
              label="Mis cuotas"
              icon={CreditCard}
              subitems={cuotasSubitems}
              abierto={grupoAbierto === ID_GRUPO_CUOTAS}
              contieneRutaActiva={rutaEnMisCuotas}
              panelId={`portal-submenu-${ID_GRUPO_CUOTAS}-${scope}`}
              mobile={mobile}
              onToggle={toggleGrupo}
              onNavigate={onNavigate}
            />
          )}

          {linksAntesDeReservas.map((item) => renderPrimerNivelLink(item, mobile, onNavigate))}

          <NavGroup
            id={ID_GRUPO_RESERVAS}
            label="Mis reservas"
            icon={CalendarClock}
            subitems={MIS_RESERVAS_SUBITEMS}
            abierto={grupoAbierto === ID_GRUPO_RESERVAS}
            contieneRutaActiva={rutaEnMisReservas}
            panelId={`portal-submenu-${ID_GRUPO_RESERVAS}-${scope}`}
            mobile={mobile}
            onToggle={toggleGrupo}
            onNavigate={onNavigate}
          />

          {linksDespuesDeReservas.map((item) => renderPrimerNivelLink(item, mobile, onNavigate))}

          <NavGroup
            id={ID_GRUPO_CUENTA}
            label="Mi cuenta"
            icon={UserCog}
            subitems={MI_CUENTA_SUBITEMS}
            abierto={grupoAbierto === ID_GRUPO_CUENTA}
            contieneRutaActiva={rutaEnMiCuenta}
            panelId={`portal-submenu-${ID_GRUPO_CUENTA}-${scope}`}
            mobile={mobile}
            onToggle={toggleGrupo}
            onNavigate={onNavigate}
          />

          {cruzaZonas(usuario?.roles) &&
            renderPrimerNivelLink(
              { to: ROUTES.dashboard, label: 'Panel de gestión', icon: LayoutDashboard },
              mobile,
              onNavigate,
            )}
        </nav>

        {/* Cerrar sesión siempre visible al final, en neutro */}
        <div className={cn(mobile ? 'mt-1' : 'mt-2 pt-1')}>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={cn(
              NAV_ITEM_BASE,
              mobile
                ? 'min-h-[50px] px-1 py-3.5 text-[15px] font-medium cursor-pointer'
                : 'rounded-[var(--radius-control)] px-2.5 py-2.5 text-[13.5px] font-medium cursor-pointer',
              NAV_HOVER_INACTIVE,
            )}
          >
            <span className="flex items-center gap-3">
              <LogOut
                size={mobile ? 17 : 15}
                className="shrink-0 text-[var(--portal-text-muted)] transition-colors group-hover:text-[var(--nav-hover-text)]"
              />
              <span>Cerrar sesión</span>
            </span>
            {mobile && (
              <ChevronRight
                size={16}
                className="shrink-0 text-[var(--portal-text-muted)] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:text-[var(--portal-text-primary)]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-tono={tono}
      className="portal-socio min-h-screen bg-[var(--portal-surface-0)] text-[var(--portal-text-primary)] transition-colors duration-200 flex flex-col"
    >
      {/* Móvil (<lg): fluye con el scroll como River ID (desaparece al bajar). Desktop (lg+): sticky intacto. */}
      <header className="relative z-40 h-16 border-b border-[var(--portal-border-subtle)] bg-[var(--portal-surface-0)] lg:sticky lg:top-0 lg:bg-[var(--portal-surface-0)]/95 lg:backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <NavLink
            to={ROUTES.miClub}
            className="flex items-center gap-3 rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)]"
          >
            <PortalBrandLogo size={38} />
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
              {CLUB.nombreCorto}
            </span>
          </NavLink>

          <div className="flex items-center gap-2 lg:hidden">
            <PortalThemeToggle />
            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              aria-label="Abrir menú"
              aria-expanded={drawerAbierto}
              className="-mr-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-[var(--portal-text-primary)] transition-colors hover:bg-[var(--portal-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
            >
              <Menu size={22} />
            </button>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <span className="text-xs font-medium text-[var(--portal-text-muted)]">
              Portal del Socio
            </span>
            <PortalThemeToggle />
          </div>
        </div>
      </header>

      {/* Menú móvil a pantalla completa: marca fija arriba y solo el menú baja desde debajo */}
      {drawerMontado && (
        <div
          role={drawerAbierto ? 'dialog' : undefined}
          aria-modal={drawerAbierto ? 'true' : undefined}
          aria-hidden={!drawerAbierto || undefined}
          aria-label="Menú del portal de socio"
          className={cn(
            'fixed inset-0 z-50 flex flex-col lg:hidden',
            !drawerAbierto && 'pointer-events-none',
          )}
        >
          {/* Cabecera fija en su lugar (la marca no se mueve al bajar/subir el menú) */}
          <div className="relative z-20 flex h-16 shrink-0 items-center justify-between border-b border-[var(--portal-border-subtle)] bg-[var(--portal-surface-0)] px-4 sm:px-6">
            <NavLink
              to={ROUTES.miClub}
              onClick={() => setDrawerAbierto(false)}
              className="flex items-center gap-3 rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)]"
            >
              <PortalBrandLogo size={38} />
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                {CLUB.nombreCorto}
              </span>
            </NavLink>
            <button
              type="button"
              onClick={() => setDrawerAbierto(false)}
              aria-label="Cerrar menú"
              className="-mr-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-[var(--portal-text-primary)] transition-colors hover:bg-[var(--portal-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
            >
              <X size={22} />
            </button>
          </div>

          {/* Contenedor debajo de la cabecera: recorta la salida y desliza solo el panel */}
          <div className="relative z-10 flex-1 overflow-hidden">
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 bg-black/50 backdrop-blur-[2px]',
                drawerAbierto ? 'portal-mobile-backdrop-enter' : 'portal-mobile-backdrop-exit',
              )}
            />

            <div
              className={cn(
                'relative flex h-full w-full flex-col overflow-y-auto border-b border-[var(--portal-border-subtle)] bg-[var(--portal-surface-0)] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-2 shadow-2xl',
                drawerAbierto ? 'portal-mobile-sheet-enter' : 'portal-mobile-sheet-exit',
              )}
            >
              <div
                className={cn(drawerAbierto && 'portal-mobile-item-enter')}
                style={drawerAbierto ? { animationDelay: '110ms' } : undefined}
              >
                {renderAsideContent('mobile', () => setDrawerAbierto(false))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cuerpo principal: Aside a la izquierda + Contenido del Portal */}
      <div className="mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8 lg:py-10">
        <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start">
          {renderAsideContent('desktop')}
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Pie mínimo oscuro de la marca del club */}
      <footer className="bg-[var(--portal-surface-0)]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[var(--portal-text-muted)] sm:px-6 lg:px-8">
          <span className="font-medium text-[var(--portal-text-secondary)]">Club Digital</span>
          <span className="tabular-nums">© {new Date().getFullYear()} {CLUB.nombre} · Plataforma SocialClub</span>
        </div>
      </footer>
    </div>
  );
}
