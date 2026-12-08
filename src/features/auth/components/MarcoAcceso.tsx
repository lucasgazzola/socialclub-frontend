import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  PortalBrandLogo,
  PortalSurface,
} from '@/features/portal-socio/components/PortalUI';
import { CLUB } from '@/config/club';
import { ROUTES } from '@/routes/paths';

/**
 * TASK-60 — Marco de las pantallas de acceso (ingresar y registrarse): la
 * marca del club sobre el fondo oscuro del portal y un enlace para volver al sitio.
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
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--brand-ink)] px-4 py-12 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none fixed -bottom-24 -right-20 -z-10 select-none sm:-bottom-16 sm:-right-12"
      >
        <PortalBrandLogo size={500} className="opacity-[0.09]" />
      </div>
      <Link
        to={ROUTES.inicio}
        className="absolute left-4 top-4 inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-white/10 bg-transparent px-3.5 text-sm font-medium text-white/85 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:left-6 sm:top-6"
      >
        <ArrowLeft size={16} aria-hidden /> Volver al sitio
      </Link>
      <PortalSurface
        className={`portal-auth w-full border-white/10 shadow-2xl shadow-black/50 ${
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
