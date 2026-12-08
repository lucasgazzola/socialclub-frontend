import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, Navigate } from 'react-router-dom';
import { renderWithProviders } from '@/test/test-utils';
import { ROUTES } from '@/routes/paths';
import { PortalCuotaSocialPage } from './PortalCuotaSocialPage';

const mockMisCuotas = vi.fn();
const mockIniciarPago = vi.fn();

const socio = { id: 1, persona: { id: 10, membresias: [{ id: 1, activo: true }] } };
let mockUsuario: Record<string, unknown> = socio;

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ usuario: mockUsuario }),
}));
vi.mock('@/features/pagos/hooks/useMisCuotas', () => ({
  useMisCuotas: (opciones?: { enabled?: boolean }) => mockMisCuotas(opciones),
}));
vi.mock('@/features/pagos/hooks/useIniciarPagoCuotas', () => ({
  useIniciarPagoCuotas: () => ({ mutateAsync: mockIniciarPago, isPending: false }),
}));
vi.mock('@/features/pagos/hooks/useHistorialPagos', () => ({
  useHistorialPagos: () => ({ data: [], isLoading: false }),
}));
vi.mock('@/features/pasarela/hooks/usePasarela', () => ({ irAPagar: vi.fn() }));

describe('PortalCuotaSocialPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsuario = socio;
    mockMisCuotas.mockReturnValue({
      data: {
        cuotasPendientes: [],
        estadoFinanciero: 'AL_DIA',
        totalAdeudado: 0,
        categoria: 'General',
      },
      isLoading: false,
      isError: false,
    });
  });

  it('muestra estado vacío propio cuando no hay cuotas sociales pendientes', () => {
    renderWithProviders(<PortalCuotaSocialPage />);

    expect(screen.getByRole('heading', { name: 'Cuota social' })).toBeInTheDocument();
    expect(screen.getByText('No tenés cuotas sociales pendientes')).toBeInTheDocument();
  });

  it('permite seleccionar cuotas sociales pendientes e iniciar pago', async () => {
    const user = userEvent.setup();
    mockMisCuotas.mockReturnValue({
      data: {
        cuotasPendientes: [
          { periodo: '2026-11', monto: 8500, categoriaNombre: 'General' },
        ],
        estadoFinanciero: 'MOROSO',
        totalAdeudado: 8500,
        categoria: 'General',
      },
      isLoading: false,
      isError: false,
    });
    mockIniciarPago.mockResolvedValue({ referencia: 'S-1', urlPago: 'https://pago' });

    renderWithProviders(<PortalCuotaSocialPage />);

    await user.click(screen.getByRole('button', { name: /Período 2026-11/ }));
    await user.click(screen.getByRole('button', { name: /Pagar seleccionadas \(1\)/ }));
    await user.click(await screen.findByRole('button', { name: /Ir a pagar/ }));

    expect(mockIniciarPago).toHaveBeenCalledWith(['2026-11']);
  });

  it('redirige la ruta vieja /mi-club/cuotas hacia /mi-club/cuotas/social', () => {
    renderWithProviders(
      <Routes>
        <Route path="/mi-club/cuotas" element={<Navigate to={ROUTES.miCuotaSocial} replace />} />
        <Route path="/mi-club/cuotas/social" element={<PortalCuotaSocialPage />} />
      </Routes>,
      { ruta: ROUTES.misCuotas },
    );

    expect(screen.getByRole('heading', { name: 'Cuota social' })).toBeInTheDocument();
  });

  it('redirige a cuota deportiva si es participante sin membresía social', () => {
    mockUsuario = {
      id: 5,
      persona: { id: 30, membresias: [], tieneInscripciones: true },
    };

    renderWithProviders(
      <Routes>
        <Route path="/mi-club/cuotas/social" element={<PortalCuotaSocialPage />} />
        <Route path="/mi-club/cuotas/deportiva" element={<div>Vista deportiva</div>} />
      </Routes>,
      { ruta: ROUTES.miCuotaSocial },
    );

    expect(screen.getByText('Vista deportiva')).toBeInTheDocument();
    expect(mockMisCuotas).toHaveBeenCalledWith({ enabled: false });
  });
});
