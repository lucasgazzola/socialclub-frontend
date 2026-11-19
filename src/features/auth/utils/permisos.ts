import type { RolNombre, UsuarioAutenticado } from '../types';

/**
 * Verifica si el usuario autenticado posee al menos uno de los permisos requeridos.
 *
 * - Si `/auth/me` devolvió `permisos` efectivos (Decisión 0011), esa lista es la
 *   fuente de verdad (incluye overrides `PERMITIR` y `DENEGAR`).
 * - Si `permisos` aún no está presente (por ejemplo, mocks históricos o sesión recién
 *   hidratada desde `/auth/login`), recurre al respaldo por `rolesRespaldo`.
 */
export function tieneAcceso(
  usuario: Pick<UsuarioAutenticado, 'roles' | 'permisos'> | null | undefined,
  opciones: {
    permisos?: readonly string[];
    rolesRespaldo?: readonly RolNombre[];
  },
): boolean {
  if (!usuario) return false;

  const { permisos, rolesRespaldo } = opciones;

  if (permisos && permisos.length > 0 && Array.isArray(usuario.permisos)) {
    return permisos.some((codigo) => usuario.permisos!.includes(codigo));
  }

  if (rolesRespaldo && rolesRespaldo.length > 0) {
    return rolesRespaldo.some((rol) => usuario.roles.includes(rol));
  }

  return true;
}

export function tienePermiso(
  usuario: Pick<UsuarioAutenticado, 'roles' | 'permisos'> | null | undefined,
  codigo: string,
  rolesRespaldo?: readonly RolNombre[],
): boolean {
  return tieneAcceso(usuario, { permisos: [codigo], rolesRespaldo });
}
