import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { usuariosApi } from '../api/usuarios.api';
import type { UsuarioDetalle } from '../types';
import { UsuarioDetallePage } from './UsuarioDetallePage';

vi.mock('../api/usuarios.api', () => ({
  usuariosApi: {
    getById: vi.fn(),
    update: vi.fn(),
    deactivate: vi.fn(),
    activate: vi.fn(),
    reenviarVerificacion: vi.fn(),
    actualizarPermisos: vi.fn(),
    restablecerPermisos: vi.fn(),
  },
}));

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    usuario: {
      id: 1,
      email: 'admin@socialclub.local',
      nombre: 'Admin',
      apellido: 'Principal',
      roles: ['ADMIN'],
      permisos: ['usuarios:ver', 'usuarios:gestionar'],
    },
  }),
}));

vi.mock('@/features/disciplinas/hooks/useDisciplinas', () => ({
  useDisciplinas: () => ({ data: [], isLoading: false }),
}));

const USUARIO_DETALLE_MOCK: UsuarioDetalle = {
  id: 5,
  nombre: 'Franco',
  apellido: 'Bustos',
  email: 'franco.bustos@socialclub.local',
  dni: '32444555',
  telefono: '3534112233',
  activo: true,
  emailVerificado: true,
  emailVerificadoEn: '2026-01-10T15:00:00.000Z',
  creadoEn: '2026-01-10T15:00:00.000Z',
  actualizadoEn: '2026-11-18T10:00:00.000Z',
  ultimoLogin: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  roles: [{ rol: { id: 2, nombre: 'COLABORADOR', descripcion: 'Secretaría' } }],
  disciplinas: [],
  membresiaActiva: {
    id: 14,
    categoria: 'Cuota General',
    fechaAlta: '2026-01-10T15:00:00.000Z',
  },
  permisos: [
    {
      codigo: 'socios:ver',
      nombre: 'Ver socios',
      modulo: 'Socios',
      descripcion: 'Consultar padrón de socios',
      concedido: true,
      origen: 'ROL',
      heredadoDeRoles: ['COLABORADOR'],
    },
    {
      codigo: 'auditoria:ver',
      nombre: 'Ver auditoría',
      modulo: 'Sistema',
      descripcion: 'Consultar log inalterable',
      concedido: false,
      origen: 'NINGUNO',
      heredadoDeRoles: [],
    },
    {
      codigo: 'reportes:ver',
      nombre: 'Ver reportes',
      modulo: 'Reportes',
      descripcion: 'Consultar reportes financieros',
      concedido: false,
      origen: 'DENEGADO',
      heredadoDeRoles: ['COLABORADOR'],
    },
  ],
  resumenPermisos: { total: 3, concedidos: 1, personalizados: 1 },
  actividadReciente: [
    {
      id: 99,
      accion: 'EDITAR',
      detalle: 'Permisos actualizados: -reportes:ver',
      fechaHora: '2026-11-18T14:30:00.000Z',
      responsable: {
        id: 1,
        email: 'admin@socialclub.local',
        nombre: 'Admin',
        apellido: 'Principal',
      },
    },
  ],
};

function renderDetalle(ruta = '/admin/usuarios/5') {
  return renderWithProviders(
    <Routes>
      <Route path="/admin/usuarios/:id" element={<UsuarioDetallePage />} />
      <Route path="/admin/usuarios" element={<div>Listado de usuarios</div>} />
    </Routes>,
    { ruta },
  );
}

describe('UsuarioDetallePage (Decisión 0011)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usuariosApi.getById).mockResolvedValue(USUARIO_DETALLE_MOCK);
  });

  it('renderiza las 3 tarjetas (Perfil, Detalles de la cuenta y Permisos) y la actividad reciente', async () => {
    renderDetalle();

    expect(await screen.findByRole('heading', { name: 'Franco Bustos' })).toBeInTheDocument();
    expect(screen.getAllByText('franco.bustos@socialclub.local').length).toBeGreaterThan(0);
    expect(screen.getByText('32.444.555')).toBeInTheDocument();
    expect(screen.getByText('3534112233')).toBeInTheDocument();
    expect(screen.getByText(/Socio · Cuota General/i)).toBeInTheDocument();
    expect(screen.getByText(/Hace 2 horas/i)).toBeInTheDocument();

    expect(screen.getByText('1/3')).toBeInTheDocument();
    expect(screen.getByText(/1 personalizado/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver socios' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Ver auditoría' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Permisos actualizados: -reportes:ver')).toBeInTheDocument();
  });

  it('permite alternar un permiso y llama a PATCH /usuarios/:id/permisos', async () => {
    const user = userEvent.setup();
    vi.mocked(usuariosApi.actualizarPermisos).mockResolvedValueOnce({
      permisos: USUARIO_DETALLE_MOCK.permisos.map((p) =>
        p.codigo === 'auditoria:ver' ? { ...p, concedido: true, origen: 'CONCEDIDO' } : p,
      ),
      resumenPermisos: { total: 3, concedidos: 2, personalizados: 2 },
    });

    renderDetalle();

    const btnAuditoria = await screen.findByRole('button', { name: 'Ver auditoría' });
    await user.click(btnAuditoria);

    await waitFor(() => {
      expect(usuariosApi.actualizarPermisos).toHaveBeenCalledWith(5, {
        cambios: [{ codigo: 'auditoria:ver', concedido: true }],
      });
    });
  });

  it('permite restablecer permisos al rol previa confirmación en ConfirmDialog', async () => {
    const user = userEvent.setup();
    vi.mocked(usuariosApi.restablecerPermisos).mockResolvedValueOnce({
      permisos: USUARIO_DETALLE_MOCK.permisos.map((p) => ({ ...p, origen: 'ROL', concedido: true })),
      resumenPermisos: { total: 3, concedidos: 3, personalizados: 0 },
    });

    renderDetalle();

    const btnReset = await screen.findByRole('button', { name: /Restablecer a rol/i });
    await user.click(btnReset);

    const btnConfirmar = await screen.findByRole('button', { name: /^Restablecer$/i });
    await user.click(btnConfirmar);

    await waitFor(() => {
      expect(usuariosApi.restablecerPermisos).toHaveBeenCalledWith(5);
    });
  });

  it('abre ConfirmDialog y ejecuta deactivate al confirmar Desactivar', async () => {
    const user = userEvent.setup();
    vi.mocked(usuariosApi.deactivate).mockResolvedValueOnce({
      ...USUARIO_DETALLE_MOCK,
      activo: false,
    });

    renderDetalle();

    const btnDesactivar = await screen.findByRole('button', { name: /^Desactivar$/i });
    await user.click(btnDesactivar);

    const botonesDesactivar = await screen.findAllByRole('button', { name: /^Desactivar$/i });
    await user.click(botonesDesactivar[botonesDesactivar.length - 1]);

    await waitFor(() => {
      expect(vi.mocked(usuariosApi.deactivate).mock.calls[0]?.[0]).toBe(5);
    });
  });

  it('muestra estado de error con enlace de regreso si el usuario no existe', async () => {
    vi.mocked(usuariosApi.getById).mockRejectedValueOnce(new Error('Usuario no encontrado'));

    renderDetalle('/admin/usuarios/999');

    expect(await screen.findByText('Usuario no disponible')).toBeInTheDocument();
    expect(screen.getByText('Usuario no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver al listado de usuarios/i })).toHaveAttribute(
      'href',
      '/admin/usuarios',
    );
  });
});
