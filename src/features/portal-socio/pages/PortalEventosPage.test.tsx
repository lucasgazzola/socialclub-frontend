import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { ROUTES } from '@/routes/paths';
import { PortalEventosPage } from './PortalEventosPage';

let mockUsuario: Record<string, unknown> | null = null;
vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ usuario: mockUsuario }),
}));

const mockUseEventos = vi.fn();
vi.mock('@/features/eventos/hooks/useEventos', () => ({
  useEventos: (params?: unknown) => mockUseEventos(params),
}));

const FUTURO = '2026-12-20T21:00:00Z';

const baseEvento = {
  id: 1,
  nombre: 'Peña de socios',
  descripcion: 'Encuentro de socios con cena, música en vivo y sorteos toda la noche en el salón.',
  requiereEntrada: true,
  capacidadMaxima: 100,
  entradasDisponibles: 80,
  precio: 8000,
  descuentoSocio: 20,
  estado: 'PUBLICADO',
  fechaEvento: FUTURO,
  lugarAcreditacion: 'Salón social',
  imageUrl: '',
};

describe('PortalEventosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsuario = {
      id: 2,
      persona: { membresias: [{ id: 10, activo: true }] },
    };
  });

  it('card no muestra precio ni botón Detalle, conserva imagen y ofrece CTA Comprar hacia la vista completa del evento', () => {
    mockUseEventos.mockReturnValue({
      data: {
        items: [baseEvento],
        total: 1,
        pagina: 1,
        porPagina: 6,
        totalPaginas: 1,
      },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalEventosPage />);

    const card = screen.getByTestId('evento-card-1');
    expect(within(card).queryByText('Disponible')).not.toBeInTheDocument();
    expect(within(card).queryByText(/6\.400/)).not.toBeInTheDocument();
    expect(within(card).queryByText(/8\.000/)).not.toBeInTheDocument();
    expect(within(card).queryByText(/20% OFF/i)).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: /Detalle/i })).not.toBeInTheDocument();

    expect(within(card).getByText('Peña de socios')).toBeInTheDocument();
    expect(within(card).getByText('Salón social')).toBeInTheDocument();

    // En móvil ocupa el 100% del ancho y en desktop mantiene la card acotada (md:max-w-[306px])
    expect(card).toHaveClass('w-full', 'md:max-w-[306px]');
    const shieldImg = within(card).getByAltText(/Escudo/);
    expect(shieldImg).toBeInTheDocument();
    expect(shieldImg.closest('.aspect-square')).toHaveClass('aspect-square', 'w-full');

    const cardLink = within(card).getByRole('link', { name: 'Peña de socios' });
    expect(cardLink).toHaveAttribute('href', ROUTES.comprarEntradas(1));
    expect(cardLink).toHaveClass('after:absolute', 'after:inset-0');

    const linkComprar = within(card).getByRole('link', { name: 'Comprar' });
    expect(linkComprar).toHaveAttribute('href', ROUTES.comprarEntradas(1));
  });

  it('eventos sin venta de entradas no muestran precio ni CTA Comprar y conservan portada propia', () => {
    mockUsuario = {
      id: 3,
      persona: { membresias: [] },
    };
    mockUseEventos.mockReturnValue({
      data: {
        items: [
          baseEvento,
          {
            ...baseEvento,
            id: 2,
            nombre: 'Torneo libre',
            precio: 0,
            descuentoSocio: 0,
            requiereEntrada: false,
            imageUrl: 'https://cdn.example/torneo.jpg',
          },
        ],
        total: 2,
        pagina: 1,
        porPagina: 6,
        totalPaginas: 1,
      },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalEventosPage />);

    const cardPago = screen.getByTestId('evento-card-1');
    expect(within(cardPago).queryByText(/8\.000/)).not.toBeInTheDocument();
    expect(within(cardPago).queryByText(/Socios:/i)).not.toBeInTheDocument();
    expect(within(cardPago).getByRole('link', { name: 'Comprar' })).toBeInTheDocument();

    const cardGratis = screen.getByTestId('evento-card-2');
    expect(within(cardGratis).queryByText('Gratis')).not.toBeInTheDocument();
    expect(within(cardGratis).queryByRole('link')).not.toBeInTheDocument();
    expect(within(cardGratis).queryByTestId('banda-cerrada-2')).not.toBeInTheDocument();
    const btnGratis = within(cardGratis).getByRole('button', { name: 'Comprar' });
    expect(btnGratis).toBeDisabled();
    expect(btnGratis).toHaveClass('bg-[var(--portal-surface-2)]');
    const eventImg = within(cardGratis).getByAltText('Torneo libre');
    expect(eventImg).toBeInTheDocument();
    expect(eventImg.parentElement).toHaveClass('aspect-square', 'w-full');
  });

  it('eventos sin inscripción abierta muestran cinta central, bloquean click en card y deshabilitan el botón con color neutro', () => {
    const pasado = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    mockUseEventos.mockReturnValue({
      data: {
        items: [
          { ...baseEvento, id: 10, nombre: 'Últimos cupos', entradasDisponibles: 5, capacidadMaxima: 100 },
          { ...baseEvento, id: 11, nombre: 'Sin cupos', entradasDisponibles: 0, capacidadMaxima: 100 },
          { ...baseEvento, id: 12, nombre: 'Cerrado', estado: 'FINALIZADO', entradasDisponibles: null },
          { ...baseEvento, id: 13, nombre: 'Cierre de venta', finVenta: pasado, entradasDisponibles: 20 },
        ],
        total: 4,
        pagina: 1,
        porPagina: 6,
        totalPaginas: 1,
      },
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PortalEventosPage />);

    expect(within(screen.getByTestId('evento-card-10')).getByText('Últimos 5 lugares')).toBeInTheDocument();
    expect(within(screen.getByTestId('evento-card-10')).getByRole('link', { name: 'Comprar' })).toHaveClass(
      'bg-[var(--portal-accent)]',
    );

    const cardAgotado = screen.getByTestId('evento-card-11');
    expect(within(cardAgotado).getByTestId('banda-cerrada-11')).toHaveTextContent('Entradas agotadas');
    expect(within(cardAgotado).queryByRole('link')).not.toBeInTheDocument();
    const btnAgotado = within(cardAgotado).getByRole('button', { name: 'Comprar' });
    expect(btnAgotado).toBeDisabled();
    expect(btnAgotado).toHaveAttribute('aria-disabled', 'true');
    expect(btnAgotado).toHaveClass('bg-[var(--portal-surface-2)]', 'text-[var(--portal-text-muted)]');
    expect(btnAgotado).not.toHaveClass('bg-[var(--portal-accent)]');

    expect(within(screen.getByTestId('evento-card-12')).getByTestId('banda-cerrada-12')).toHaveTextContent(
      'Finalizado',
    );
    expect(within(screen.getByTestId('evento-card-12')).queryByRole('link')).not.toBeInTheDocument();
    expect(within(screen.getByTestId('evento-card-13')).getByTestId('banda-cerrada-13')).toHaveTextContent(
      'Inscripción cerrada',
    );
    expect(within(screen.getByTestId('evento-card-13')).queryByRole('link')).not.toBeInTheDocument();
  });

  it('usa paginación incremental con botón Cargar más acumulando resultados sin botones Anterior/Siguiente', async () => {
    const user = userEvent.setup();
    const pagina1 = {
      items: [{ ...baseEvento, id: 1, nombre: 'Evento página 1' }],
      total: 2,
      pagina: 1,
      porPagina: 6,
      totalPaginas: 2,
    };
    const pagina2 = {
      items: [{ ...baseEvento, id: 2, nombre: 'Evento página 2' }],
      total: 2,
      pagina: 2,
      porPagina: 6,
      totalPaginas: 2,
    };

    mockUseEventos.mockImplementation((params?: { pagina?: number }) => ({
      data: params?.pagina === 2 ? pagina2 : pagina1,
      isLoading: false,
      isFetching: false,
      isError: false,
    }));

    renderWithProviders(<PortalEventosPage />);

    expect(screen.getByText('Evento página 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Siguiente/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Anterior/i })).not.toBeInTheDocument();

    const btnCargarMas = screen.getByRole('button', { name: /Cargar más/i });
    await user.click(btnCargarMas);

    expect(screen.getByText('Evento página 1')).toBeInTheDocument();
    expect(screen.getByText('Evento página 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cargar más/i })).not.toBeInTheDocument();
  });
});
