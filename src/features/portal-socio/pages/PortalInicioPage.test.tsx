import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { ROUTES } from '@/routes/paths';
import { PortalInicioPage } from './PortalInicioPage';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

let mockUsuario: Record<string, unknown> | null = null;
vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    usuario: mockUsuario,
  }),
}));

const mockEventos = vi.fn();
vi.mock('@/features/eventos/hooks/useEventos', () => ({
  useEventos: () => mockEventos(),
}));

const mockMisCuotas = vi.fn();
vi.mock('@/features/pagos/hooks/useMisCuotas', () => ({
  useMisCuotas: () => mockMisCuotas(),
}));

const mockMisCuotasDeportivas = vi.fn();
vi.mock('@/features/pagos/hooks/useMisCuotasDeportivas', () => ({
  useMisCuotasDeportivas: () => mockMisCuotasDeportivas(),
}));

const mockMisReservas = vi.fn();
vi.mock('@/features/reservas/hooks/useReservas', () => ({
  useMisReservas: () => mockMisReservas(),
}));

const mockMisEntradas = vi.fn();
vi.mock('@/features/entradas/hooks/useEntradas', () => ({
  useMisEntradas: () => mockMisEntradas(),
}));

describe('PortalInicioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEventos.mockReturnValue({ data: { items: [] } });
    mockMisCuotas.mockReturnValue({ data: { cuotasPendientes: [] } });
    mockMisCuotasDeportivas.mockReturnValue({ data: { cuotasPendientes: [] } });
    mockMisReservas.mockReturnValue({ data: [] });
    mockMisEntradas.mockReturnValue({ data: { items: [], total: 0 } });
  });

  it('muestra el carnet digital, la agenda con precio socio claro y las 4 tarjetas accionables', async () => {
    const user = userEvent.setup();
    mockUsuario = {
      id: 2,
      nombre: 'Lucía',
      apellido: 'Vázquez',
      email: 'lucia@club.com',
      roles: ['SOCIO'],
      persona: {
        dni: '38111222',
        telefono: '3534000111',
        membresias: [
          {
            id: 10,
            activo: true,
            categoria: { nombre: 'Cuota General' },
            fechaAlta: '2026-01-15T00:00:00Z',
          },
        ],
      },
    };

    mockEventos.mockReturnValue({
      data: {
        items: [
          {
            id: 5,
            nombre: 'Peña de socios',
            fechaEvento: '2026-11-28T14:00:00Z',
            lugarAcreditacion: 'Salón social',
            precio: 8000,
            descuentoSocio: 20,
            entradasDisponibles: 14,
            requiereEntrada: true,
            estado: 'PUBLICADO',
          },
        ],
      },
    });
    mockMisCuotas.mockReturnValue({
      data: {
        cuotasPendientes: [
          { periodo: '2026-11', monto: 12000, categoriaNombre: 'Cuota General' },
        ],
      },
    });
    mockMisReservas.mockReturnValue({
      data: [
        {
          id: 9,
          estado: 'CONFIRMADA',
          espacio: { id: 1, nombre: 'Cancha 1', modalidad: 'POR_HORA' },
          inicio: '2026-11-29T18:00:00Z',
        },
      ],
    });
    mockMisEntradas.mockReturnValue({
      data: {
        total: 2,
        items: [{ id: 1, evento: { nombre: 'Peña de socios' } }],
      },
    });

    renderWithProviders(<PortalInicioPage />);

    expect(screen.getByText('Membresía Activa')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vázquez, Lucía' })).toBeInTheDocument();
    expect(screen.getByText('DNI 38.111.222')).toBeInTheDocument();
    expect(screen.getByText('QR de acceso')).toBeInTheDocument();

    // Agenda del club con precio claro y lugares disponibles
    expect(screen.getByText('Quedan 14 lugares')).toBeInTheDocument();
    expect(screen.getByText('20% OFF socios')).toBeInTheDocument();
    expect(screen.getByText(/6\.400/)).toBeInTheDocument();

    // Tarjetas accionables con datos reales
    expect(screen.getByText('Próxima cuota')).toBeInTheDocument();
    expect(screen.getByText(/12\.000/)).toBeInTheDocument();
    expect(screen.getByText('Reservas activas')).toBeInTheDocument();
    expect(screen.getByText(/Cancha 1/)).toBeInTheDocument();
    expect(screen.getByText('Entradas disponibles')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /VER MIS CUOTAS/i }));
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.miCuotaSocial);

    await user.click(screen.getByRole('button', { name: /Próxima cuota/i }));
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.miCuotaSocial);

    await user.click(screen.getByRole('button', { name: /Reservas activas/i }));
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.misReservas);
  });

  it('muestra estado de participante y CTA para hacerse socio cuando no posee membresía', async () => {
    const user = userEvent.setup();
    mockUsuario = {
      id: 9,
      nombre: 'Juan',
      apellido: 'Pérez',
      email: 'juan@club.com',
      roles: ['USUARIO'],
      persona: null,
    };

    renderWithProviders(<PortalInicioPage />);

    expect(screen.getByText('Sumate al club')).toBeInTheDocument();
    expect(screen.getByText('Participante')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /QUIERO HACERME SOCIO/i }));
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.hacermeSocio);
  });
});
