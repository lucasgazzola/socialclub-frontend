import { describe, it, expect } from 'vitest';
import { tieneAcceso, tienePermiso } from './permisos';

describe('utilidades de permisos efectivos (Decisión 0011)', () => {
  it('usa permisos efectivos cuando /auth/me los provee (overrides prevalecen sobre roles)', () => {
    const delegadoConReportes = {
      roles: ['DELEGADO' as const],
      permisos: ['disciplinas:ver', 'reportes:ver'],
    };

    expect(tienePermiso(delegadoConReportes, 'reportes:ver', ['ADMIN', 'COLABORADOR'])).toBe(true);
    expect(tienePermiso(delegadoConReportes, 'inscripciones:gestionar', ['ADMIN', 'DELEGADO'])).toBe(
      false,
    );
  });

  it('recurre a rolesRespaldo cuando permisos todavía no está cargado en el usuario', () => {
    const adminSinPermisos = { roles: ['ADMIN' as const] };
    const socioSinPermisos = { roles: ['SOCIO' as const] };

    expect(tieneAcceso(adminSinPermisos, { permisos: ['usuarios:ver'], rolesRespaldo: ['ADMIN'] })).toBe(
      true,
    );
    expect(tieneAcceso(socioSinPermisos, { permisos: ['usuarios:ver'], rolesRespaldo: ['ADMIN'] })).toBe(
      false,
    );
  });

  it('devuelve false cuando no hay usuario autenticado', () => {
    expect(tienePermiso(null, 'usuarios:ver', ['ADMIN'])).toBe(false);
  });
});
