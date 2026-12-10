import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import logoPng from '@/assets/Logo SocialClub 2.png';
import {
  PortalBrandLogo,
  PortalSurface,
} from '@/features/portal-socio/components/PortalUI';
import { PortalThemeToggle } from '@/features/portal-socio/components/PortalThemeToggle';
import { CLUB } from '@/config/club';
import { ROUTES } from '@/routes/paths';

/**
 * TASK-60 — Marco de las pantallas de acceso (ingresar y registrarse): la
 * marca del club sobre la superficie del portal (claro/oscuro) y un enlace para volver al sitio.
 */
export function MarcoAcceso({
  subtitulo,
  ancho = 'sm',
  children,
}: {
  subtitulo: string;
  ancho?: 'sm' | 'lg';
  children: ReactNode;
}) {
  return (
    <div className="portal-auth relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--portal-surface-0)] px-4 py-12 text-[var(--portal-text-primary)] transition-colors duration-200 sm:py-10">
      <div aria-hidden className="auth-ambient-glow" />
      <div aria-hidden className="auth-watermark">
        <img
          src={logoPng}
          alt=""
          className="h-full w-full object-contain"
          loading="eager"
        />
      </div>
      <Link
        to={ROUTES.inicio}
        className="absolute left-4 top-4 inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)]/85 px-3.5 text-sm font-medium text-[var(--portal-text-secondary)] backdrop-blur-sm transition-colors hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] sm:left-6 sm:top-6"
      >
        <ArrowLeft size={16} aria-hidden /> Volver al sitio
      </Link>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <PortalThemeToggle />
      </div>
      <PortalSurface
        className={`w-full border-[var(--portal-border-subtle)] shadow-[var(--portal-card-shadow)] ${
          ancho === 'lg' ? 'max-w-xl p-6 sm:p-7' : 'max-w-sm p-8'
        }`}
      >
        <div className={ancho === 'lg' ? 'mb-5 flex flex-col items-center text-center' : 'mb-6 flex flex-col items-center text-center'}>
          <PortalBrandLogo size={ancho === 'lg' ? 46 : 52} />
          <h1 className="mt-2.5 text-xl font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
            {CLUB.nombreCorto}
          </h1>
          <p className="mt-1 text-sm text-[var(--portal-text-secondary)]">{subtitulo}</p>
        </div>
        {children}
      </PortalSurface>
    </div>
  );
}
