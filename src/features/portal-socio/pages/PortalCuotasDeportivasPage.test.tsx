import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { ROUTES } from '@/routes/paths';
import { PortalCuotasDeportivasPage } from './PortalCuotasDeportivasPage';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockDeportivas = vi.fn();
const mockHistorialDeportivo = vi.fn();
const mockIniciarDeportivo = vi.fn();

const socio = { id: 1, persona: { id: 10, membresias: [{ id: 1, activo: true }] } };
let mockUsuario: Record<string, unknown> = socio;

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ usuario: mockUsuario }),
}));
vi.mock('@/features/pagos/hooks/useMisCuotasDeportivas', () => ({
  useMisCuotasDeportivas: (opciones?: { enabled?: boolean }) => mockDeportivas(opciones),
  useIniciarPagoDeportivo: () => ({ mutateAsync: mockIniciarDeportivo, isPending: false }),
}));
vi.mock('@/features/pagos/hooks/useMiHistorialDeportivo', () => ({
  useMiHistorialDeportivo: (opciones?: { enabled?: boolean }) => mockHistorialDeportivo(opciones),
}));
vi.mock('@/features/pasarela/hooks/usePasarela', () => ({ irAPagar: vi.fn() }));

const cuotaFutbol = {
  disciplinaId: 3,
  disciplinaNombre: 'Fútbol',
  categoriaNombre: 'Primera',
  periodo: '2026-10',
  monto: 12000,
};

describe('PortalCuotasDeportivasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsuario = socio;
    mockHistorialDeportivo.mockReturnValue({ data: { pagos: [] }, isLoading: false });
  });

  it('muestra estado vacío con link a Disciplinas cuando no tiene inscripciones', async () => {
    const user = userEvent.setup();
    mockDeportivas.mockReturnValue({
      data: { cuotasPendientes: [] },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    expect(screen.getByRole('heading', { name: 'Cuota deportiva' })).toBeInTheDocument();
    expect(screen.getByText('Al día')).toBeInTheDocument();
    expect(screen.getByText('Sin deuda')).toBeInTheDocument();
    expect(screen.getByText('No tenés cuotas deportivas pendientes')).toBeInTheDocument();
    expect(screen.getByText('Todavía no estás inscripto en ninguna disciplina')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ir a Disciplinas/i }));
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.solicitarInscripcion);
  });

  it('muestra estado vacío al día sin CTA cuando ya tiene inscripciones', () => {
    mockUsuario = {
      id: 5,
      persona: { id: 30, membresias: [], tieneInscripciones: true },
    };
    mockDeportivas.mockReturnValue({
      data: { cuotasPendientes: [] },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    expect(screen.getByText('No tenés cuotas deportivas pendientes')).toBeInTheDocument();
    expect(screen.getByText('Estás al día con tus disciplinas deportivas.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ir a Disciplinas/i })).not.toBeInTheDocument();
  });

  it('con una sola disciplina inicia expandida, oculta Seleccionar todas y Barra de pago sin selección, y permite pagar', async () => {
    const user = userEvent.setup();
    mockUsuario = {
      id: 5,
      persona: { id: 30, membresias: [], tieneInscripciones: true },
    };
    mockDeportivas.mockReturnValue({
      data: { cuotasPendientes: [cuotaFutbol] },
      isLoading: false,
      isError: false,
    });
    mockIniciarDeportivo.mockResolvedValue({ referencia: 'R-2', urlPago: 'https://pago' });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    expect(mockDeportivas).toHaveBeenCalledWith({ enabled: true });
    expect(screen.queryByText(/cuota social/i)).not.toBeInTheDocument();
    expect(screen.getByText('1 pendiente')).toBeInTheDocument();
    expect(screen.getByText('1 disciplina con deuda')).toBeInTheDocument();

    // Con una sola disciplina: toggle inicia expandido, no hay "Seleccionar todas" ni "Expandir todo", ni barra de pago sin selección
    const toggleBtn = screen.getByRole('button', { name: /Fútbol · Primera/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Octubre 2026')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Seleccionar todas las cuotas deportivas/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Expandir todo|Colapsar todo/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('barra-pago-deportiva')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pagar$/i })).not.toBeInTheDocument();

    // Al seleccionar la cuota aparece la barra sticky con aria-live="polite" y flujo de pago
    await user.click(screen.getByRole('button', { name: /Octubre 2026/ }));

    const barraPago = screen.getByTestId('barra-pago-deportiva');
    expect(barraPago.parentElement).toHaveAttribute('aria-live', 'polite');
    expect(barraPago).toHaveTextContent(/1 cuota seleccionada · \$12\.000,00/);

    await user.click(screen.getByRole('button', { name: /^Pagar$/i }));
    await user.click(await screen.findByRole('button', { name: /Ir a pagar/ }));

    expect(mockIniciarDeportivo).toHaveBeenCalledWith([{ disciplinaId: 3, periodo: '2026-10' }]);
  });

  it('con 2+ disciplinas inician colapsadas, expande con aria-expanded/aria-controls, soporta checkbox indeterminado, selección persistente al colapsar y Ver las N restantes', async () => {
    const user = userEvent.setup();
    const natacion = Array.from({ length: 8 }, (_, idx) => ({
      disciplinaId: 1,
      disciplinaNombre: 'Natación',
      categoriaNombre: 'Adultos / Libre',
      periodo: `2026-0${8 - idx}`,
      monto: 10000,
    }));
    const basquet = [
      {
        disciplinaId: 2,
        disciplinaNombre: 'Básquet',
        categoriaNombre: 'Mayores',
        periodo: '2026-09',
        monto: 8400,
      },
      {
        disciplinaId: 2,
        disciplinaNombre: 'Básquet',
        categoriaNombre: 'Mayores',
        periodo: '2026-10',
        monto: 8400,
      },
    ];

    mockDeportivas.mockReturnValue({
      data: { cuotasPendientes: [...natacion, ...basquet] },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    expect(screen.getByText('10 pendientes')).toBeInTheDocument();
    expect(screen.getByText('2 disciplinas con deuda')).toBeInTheDocument();
    expect(screen.queryByTestId('barra-pago-deportiva')).not.toBeInTheDocument();

    // Con 2+ disciplinas todas inician colapsadas y muestran conteo de cuotas en encabezado
    const toggleNatacion = screen.getByRole('button', { name: /Natación · Adultos \/ Libre/i });
    const toggleBasquet = screen.getByRole('button', { name: /Básquet · Mayores/i });
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'false');
    expect(toggleBasquet).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('8 cuotas')).toBeInTheDocument();
    expect(screen.getByText('2 cuotas')).toBeInTheDocument();
    expect(screen.queryByText('Enero 2026')).not.toBeInTheDocument();
    expect(screen.queryByText('Septiembre 2026')).not.toBeInTheDocument();

    // El checkbox del encabezado es un control separado (no anidado dentro del button) con su label
    const checkNatacion = screen.getByRole('checkbox', {
      name: /Seleccionar todas las cuotas de Natación · Adultos \/ Libre/i,
    }) as HTMLInputElement;
    const checkBasquet = screen.getByRole('checkbox', {
      name: /Seleccionar todas las cuotas de Básquet · Mayores/i,
    }) as HTMLInputElement;
    expect(toggleNatacion.contains(checkNatacion)).toBe(false);
    expect(toggleNatacion.getAttribute('aria-controls')).toBeTruthy();

    // Abrir Natación: muestra las primeras 6 y el botón Ver las 2 restantes
    await user.click(toggleNatacion);
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Enero 2026')).toBeInTheDocument();
    expect(screen.getByText('Junio 2026')).toBeInTheDocument();
    expect(screen.queryByText('Julio 2026')).not.toBeInTheDocument();

    // Selección parcial en Natación -> checkbox indeterminado y texto "1 de 8 seleccionadas"
    await user.click(screen.getByRole('button', { name: /Enero 2026/ }));
    expect(checkNatacion.indeterminate).toBe(true);
    expect(checkNatacion).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByText('1 de 8 seleccionadas')).toBeInTheDocument();

    // Colapsar Natación mantiene la selección parcial y el total en la barra sticky
    await user.click(toggleNatacion);
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Enero 2026')).not.toBeInTheDocument();
    expect(screen.getByText('1 de 8 seleccionadas')).toBeInTheDocument();
    expect(checkNatacion.indeterminate).toBe(true);
    expect(screen.getByTestId('barra-pago-deportiva')).toHaveTextContent(
      /1 cuota seleccionada · \$10\.000,00/,
    );

    // Seleccionar grupo completo vía checkbox de Natación (incluye las ocultas)
    await user.click(checkNatacion);
    expect(checkNatacion.checked).toBe(true);
    expect(checkNatacion.indeterminate).toBe(false);
    expect(screen.getByTestId('barra-pago-deportiva')).toHaveTextContent(
      /8 cuotas seleccionadas · \$80\.000,00/,
    );

    // Barra superior "Seleccionar todas las cuotas deportivas" incluye todas
    await user.click(screen.getByRole('button', { name: /Seleccionar todas las cuotas deportivas/ }));
    expect(checkBasquet.checked).toBe(true);
    expect(screen.getByTestId('barra-pago-deportiva')).toHaveTextContent(/10 cuotas seleccionadas/);

    await user.click(screen.getByRole('button', { name: /Deseleccionar todas/ }));
    expect(screen.queryByTestId('barra-pago-deportiva')).not.toBeInTheDocument();

    // Expandir todo / Colapsar todo y "Ver las 2 restantes"
    await user.click(screen.getByRole('button', { name: /Expandir todo/i }));
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'true');
    expect(toggleBasquet).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Colapsar todo/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ver las 2 restantes/ }));
    expect(screen.getByText('Julio 2026')).toBeInTheDocument();
    expect(screen.getByText('Agosto 2026')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Colapsar todo/i }));
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'false');
    expect(toggleBasquet).toHaveAttribute('aria-expanded', 'false');
  });

  it('si llega con parámetro de disciplina concreta expande solo esa aunque haya 2+', () => {
    mockDeportivas.mockReturnValue({
      data: {
        cuotasPendientes: [
          {
            disciplinaId: 1,
            disciplinaNombre: 'Natación',
            categoriaNombre: 'Adultos / Libre',
            periodo: '2026-08',
            monto: 10000,
          },
          {
            disciplinaId: 2,
            disciplinaNombre: 'Básquet',
            categoriaNombre: 'Mayores',
            periodo: '2026-09',
            monto: 8400,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />, {
      ruta: `${ROUTES.miCuotaDeportiva}?disciplina=2`,
    });

    expect(screen.getByRole('button', { name: /Natación · Adultos \/ Libre/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: /Básquet · Mayores/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.queryByText('Agosto 2026')).not.toBeInTheDocument();
    expect(screen.getByText('Septiembre 2026')).toBeInTheDocument();
  });

  it('teclado Tab recorre checkbox y toggle, y Enter/Espacio abren y cierran el acordeón', async () => {
    const user = userEvent.setup();
    mockDeportivas.mockReturnValue({
      data: {
        cuotasPendientes: [
          {
            disciplinaId: 1,
            disciplinaNombre: 'Natación',
            categoriaNombre: 'Adultos / Libre',
            periodo: '2026-08',
            monto: 10000,
          },
          {
            disciplinaId: 2,
            disciplinaNombre: 'Básquet',
            categoriaNombre: 'Mayores',
            periodo: '2026-09',
            monto: 8400,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    const checkNatacion = screen.getByRole('checkbox', {
      name: /Seleccionar todas las cuotas de Natación · Adultos \/ Libre/i,
    });
    const toggleNatacion = screen.getByRole('button', { name: /Natación · Adultos \/ Libre/i });

    checkNatacion.focus();
    expect(checkNatacion).toHaveFocus();
    await user.tab();
    expect(toggleNatacion).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Agosto 2026')).toBeInTheDocument();

    await user.keyboard(' ');
    expect(toggleNatacion).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Agosto 2026')).not.toBeInTheDocument();
  });

  it('muestra el historial de cuotas deportivas abonadas al cambiar a la pestaña Historial de pagos', async () => {
    const user = userEvent.setup();
    mockDeportivas.mockReturnValue({
      data: { cuotasPendientes: [] },
      isLoading: false,
      isError: false,
    });
    mockHistorialDeportivo.mockReturnValue({
      data: {
        pagos: [
          {
            id: 41,
            disciplinaId: 3,
            disciplinaNombre: 'Fútbol',
            periodo: '2026-09',
            monto: 12000,
            fechaPago: '2026-09-10T12:00:00Z',
            metodoPago: 'MERCADO_PAGO',
            registradoPor: null,
          },
        ],
      },
      isLoading: false,
    });

    renderWithProviders(<PortalCuotasDeportivasPage />);

    const tabHistorial = screen.getByRole('tab', { name: /Historial de pagos/i });
    expect(tabHistorial).toHaveTextContent('1');
    await user.click(tabHistorial);

    expect(screen.getByText('Fútbol · Septiembre 2026')).toBeInTheDocument();
    expect(screen.getByText('$12.000,00')).toBeInTheDocument();
  });
});
