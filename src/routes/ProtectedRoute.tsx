import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { FullScreenLoader } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { RolNombre } from '@/features/auth/types';
import { tieneAcceso } from '@/features/auth/utils/permisos';
import { ROUTES, esDeGestion } from './paths';

interface ProtectedRouteProps {
  /** Si se indica, además de estar autenticado el usuario debe tener uno de estos roles. */
  rolesPermitidos?: RolNombre[];
  /** Decisión 0011: si el backend expone permisos efectivos, autoriza por permiso real. */
  permisosRequeridos?: string[];
  /**
   * TASK-60: el panel es solo para la gestión del club. Quien no tiene un rol de
   * gestión va a Mi club en lugar de ver «sin permisos».
   */
  soloGestion?: boolean;
}

/**
 * Guarda de rutas: exige sesión activa y, opcionalmente, roles o permisos efectivos (RNF06).
 * Mientras se verifica la sesión muestra un loader para evitar parpadeos.
 * Sin sesión manda al login recordando la ruta pedida, para volver después.
 */
export function ProtectedRoute({
  rolesPermitidos,
  permisosRequeridos,
  soloGestion = false,
}: ProtectedRouteProps) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) {
    return <FullScreenLoader label="Verificando sesión…" />;
  }

  if (!usuario) {
    return (
      <Navigate
        to={ROUTES.login}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (soloGestion && !esDeGestion(usuario.roles)) {
    return <Navigate to={ROUTES.miClub} replace />;
  }

  if (
    (rolesPermitidos || permisosRequeridos) &&
    !tieneAcceso(usuario, {
      permisos: permisosRequeridos,
      rolesRespaldo: rolesPermitidos,
    })
  ) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-slate-500">
        No tenés permisos para acceder a esta sección.
      </div>
    );
  }

  return <Outlet />;
}
