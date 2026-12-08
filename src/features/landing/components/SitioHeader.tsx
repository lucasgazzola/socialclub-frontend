import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, LayoutDashboard, Menu, User, X } from 'lucide-react';
import { ClubLogo } from '@/components/ui';
import { CLUB } from '@/config/club';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ROUTES, destinosDeSesion } from '@/routes/paths';
import { cn } from '@/lib/utils/cn';

const ENLACES = [
  { href: '#club', label: 'El club' },
  { href: '#disciplinas', label: 'Disciplinas' },
  { href: '#eventos', label: 'Eventos' },
  { href: '#planes', label: 'Planes' },
];

interface SitioHeaderProps {
  /** Sobre el hero oscuro de la landing o sobre fondo claro (alta de socio). */
  variante?: 'oscuro' | 'claro';
  /** Muestra los enlaces a las secciones de la landing. */
  conSecciones?: boolean;
}

/**
 * Encabezado del sitio público. Mantiene la estética oscura/navy sobre la landing
 * con escudo del club, navegación en mayúsculas y acceso directo a Mi club / Panel.
 */
export function SitioHeader({ variante = 'oscuro', conSecciones = true }: SitioHeaderProps) {
  const { usuario } = useAuth();
  const [conFondo, setConFondo] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [menuMontado, setMenuMontado] = useState(false);
  const oscuro = variante === 'oscuro';

  useEffect(() => {
    if (menuAbierto) {
      setMenuMontado(true);
      return;
    }
    if (!menuMontado) return;
    const timer = window.setTimeout(() => setMenuMontado(false), 400);
    return () => window.clearTimeout(timer);
  }, [menuAbierto, menuMontado]);

  useEffect(() => {
    const alScrollear = () => setConFondo(window.scrollY > 24);
    alScrollear();
    window.addEventListener('scroll', alScrollear, { passive: true });
    return () => window.removeEventListener('scroll', alScrollear);
  }, []);

  useEffect(() => {
    if (!menuAbierto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuAbierto(false);
    };
    const alRedimensionar = () => {
      if (window.innerWidth >= 1024) setMenuAbierto(false);
    };

    window.addEventListener('keydown', alTecla);
    window.addEventListener('resize', alRedimensionar);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', alTecla);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, [menuAbierto]);

  const destinos = usuario ? destinosDeSesion(usuario.roles) : [];

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          'relative z-50 transition-colors duration-300',
          oscuro
            ? conFondo || menuAbierto || menuMontado
              ? 'bg-[var(--brand-navy)]/95 shadow-lg shadow-black/10 backdrop-blur-md'
              : 'bg-transparent'
            : 'border-b border-slate-200/80 bg-white/95 backdrop-blur-md',
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {conSecciones && (
            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuAbierto}
              className={cn(
                'rounded-[var(--radius-control)] p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 lg:hidden',
                oscuro
                  ? 'text-white hover:bg-white/10 focus-visible:ring-white/60'
                  : 'text-slate-700 hover:bg-slate-100 focus-visible:ring-[var(--brand-primary)]',
              )}
            >
              {menuAbierto ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}

          <Link
            to={ROUTES.inicio}
            aria-label={CLUB.nombre}
            className="flex min-w-0 items-center gap-2.5 rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <ClubLogo size={40} />
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className={cn('truncate text-sm font-bold tracking-tight', oscuro ? 'text-white' : 'text-slate-900')}>
                {CLUB.nombreCorto}
              </span>
              <span className={cn('text-[10px] font-semibold uppercase tracking-[0.2em]', oscuro ? 'text-brand-200' : 'text-brand-600')}>
                Club Sportivo
              </span>
            </span>
          </Link>
        </div>

        {conSecciones && (
          <nav aria-label="Secciones" className="hidden items-center gap-7 lg:flex">
            {ENLACES.map((e) => (
              <a
                key={e.href}
                href={e.href}
                className={cn(
                  'rounded-[var(--radius-tag)] text-[13px] font-semibold uppercase tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2',
                  oscuro
                    ? 'text-white/80 hover:text-white focus-visible:ring-white/60'
                    : 'text-slate-800 hover:text-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]',
                )}
              >
                {e.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          {usuario ? (
            destinos.map((destino) => {
              const principal = destinos.length === 1 || destino.to === ROUTES.miClub;
              return (
                <Link
                  key={destino.to}
                  to={destino.to}
                  className={cn(
                    'inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                    principal
                      ? cn(
                          'px-4',
                          oscuro
                            ? 'bg-white text-[var(--brand-navy)] hover:bg-brand-50 focus-visible:ring-white/80'
                            : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2',
                        )
                      : cn(
                          'px-3.5',
                          oscuro
                            ? 'border border-white/10 bg-transparent text-white hover:border-white/25 hover:bg-white/[0.06] focus-visible:ring-white/60'
                            : 'border border-slate-200 text-slate-800 hover:bg-slate-50 hover:text-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]',
                        ),
                  )}
                >
                  {destino.to === ROUTES.dashboard ? (
                    <LayoutDashboard size={15} aria-hidden />
                  ) : (
                    <User size={15} aria-hidden />
                  )}
                  {destino.to === ROUTES.dashboard ? 'Panel' : 'Mi club'}
                </Link>
              );
            })
          ) : (
            <>
              <Link
                to={ROUTES.login}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                  oscuro
                    ? 'border border-white/10 bg-transparent text-white hover:border-white/25 hover:bg-white/[0.06] focus-visible:ring-white/60'
                    : 'border border-slate-200 text-slate-900 hover:bg-slate-50 hover:text-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]',
                )}
              >
                <User size={15} aria-hidden />
                Ingresar
              </Link>
              <Link
                to={ROUTES.hacermeSocio}
                className={cn(
                  'hidden h-10 items-center rounded-[var(--radius-control)] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 sm:inline-flex',
                  oscuro
                    ? 'bg-white text-[var(--brand-navy)] hover:bg-brand-50 focus-visible:ring-white/80'
                    : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2',
                )}
              >
                Asociate
              </Link>
            </>
          )}
        </div>
      </div>
      </div>

      {conSecciones && menuMontado && (
        <nav
          aria-label="Secciones"
          aria-hidden={!menuAbierto || undefined}
          className={cn(
            'fixed inset-x-0 top-[72px] bottom-0 z-40 flex flex-col overflow-y-auto border-t px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-5 shadow-2xl shadow-black/50 lg:hidden',
            menuAbierto
              ? 'sitio-mobile-nav-enter'
              : 'sitio-mobile-nav-exit pointer-events-none',
            oscuro
              ? 'border-white/10 bg-[var(--brand-navy)] text-white'
              : 'border-slate-200 bg-white text-slate-900',
          )}
        >
          <ul className="space-y-1">
            {ENLACES.map((e, idx) => (
              <li
                key={e.href}
                className={cn(menuAbierto && 'sitio-mobile-item-enter')}
                style={menuAbierto ? { animationDelay: `${80 + idx * 45}ms` } : undefined}
              >
                <a
                  href={e.href}
                  onClick={() => setMenuAbierto(false)}
                  className={cn(
                    'flex min-h-[52px] items-center justify-between rounded-[var(--radius-control)] px-2 text-[15px] font-semibold uppercase tracking-[0.06em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2',
                    oscuro
                      ? 'text-white/90 hover:bg-white/[0.06] hover:text-white active:bg-white/10 focus-visible:ring-white/60'
                      : 'text-slate-900 hover:bg-slate-50 hover:text-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]',
                  )}
                >
                  <span>{e.label}</span>
                  <ChevronRight
                    size={16}
                    className={oscuro ? 'text-white/35' : 'text-slate-400'}
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>

          <div
            className={cn(
              'mt-auto space-y-3 border-t pt-6',
              menuAbierto && 'sitio-mobile-item-enter',
              oscuro ? 'border-white/10' : 'border-slate-200',
            )}
            style={menuAbierto ? { animationDelay: '260ms' } : undefined}
          >
            {usuario ? (
              destinos.map((destino) => {
                const principal = destinos.length === 1 || destino.to === ROUTES.miClub;
                return (
                  <Link
                    key={destino.to}
                    to={destino.to}
                    onClick={() => setMenuAbierto(false)}
                    className={cn(
                      'flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] text-sm font-semibold transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2',
                      principal
                        ? oscuro
                          ? 'bg-white text-[var(--brand-navy)] hover:bg-brand-50 focus-visible:ring-white/80'
                          : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] focus-visible:ring-[var(--brand-primary)]'
                        : oscuro
                          ? 'border border-white/15 text-white hover:bg-white/[0.06] focus-visible:ring-white/60'
                          : 'border border-slate-200 text-slate-800 hover:bg-slate-50 focus-visible:ring-[var(--brand-primary)]',
                    )}
                  >
                    {destino.etiqueta}
                    {principal && <ArrowRight size={16} aria-hidden />}
                  </Link>
                );
              })
            ) : (
              <>
                <Link
                  to={ROUTES.hacermeSocio}
                  onClick={() => setMenuAbierto(false)}
                  className={cn(
                    'flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] text-sm font-semibold transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2',
                    oscuro
                      ? 'bg-white text-[var(--brand-navy)] hover:bg-brand-50 focus-visible:ring-white/80'
                      : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] focus-visible:ring-[var(--brand-primary)]',
                  )}
                >
                  Quiero ser socio
                  <ArrowRight size={16} aria-hidden />
                </Link>
                <Link
                  to={ROUTES.login}
                  onClick={() => setMenuAbierto(false)}
                  className={cn(
                    'flex h-11 items-center justify-center rounded-[var(--radius-control)] border text-sm font-medium transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2',
                    oscuro
                      ? 'border-white/15 bg-transparent text-white hover:border-white/30 hover:bg-white/[0.06] focus-visible:ring-white/60'
                      : 'border-slate-200 text-slate-800 hover:bg-slate-50 focus-visible:ring-[var(--brand-primary)]',
                  )}
                >
                  Ya soy socio, ingresar
                </Link>
              </>
            )}

            <p
              className={cn(
                'pt-2 text-center text-xs',
                oscuro ? 'text-brand-100/60' : 'text-slate-400',
              )}
            >
              {CLUB.nombre} · {CLUB.localidad}
            </p>
          </div>
        </nav>
      )}
    </header>
  );
}
