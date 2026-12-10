import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/test-utils';
import { ROUTES } from '@/routes/paths';
import { PortalSocioLayout } from './PortalSocioLayout';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockLogout = vi.fn().mockResolvedValue(undefined);
let mockUsuario: Record<string, unknown> | null = null;

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    usuario: mockUsuario,
    logout: mockLogout,
  }),
}));

describe('PortalSocioLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsuario = {
      id: 2,
      nombre: 'Lucía',
      apellido: 'Vázquez',
      email: 'lucia.vazquez@club.local',
      roles: ['SOCIO'],
      persona: {
        id: 2,
        dni: '38111222',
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
  });

  it('muestra la identidad del socio y los enlaces/grupos del aside', () => {
    renderWithProviders(<PortalSocioLayout />);

    expect(screen.getByText('Lucía Vázquez')).toBeInTheDocument();
    expect(screen.getByText('Socio · Cuota General')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Menú del portal de socio/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Inicio$/i })).toHaveAttribute('href', ROUTES.miClub);
    expect(screen.getByRole('button', { name: /Mis cuotas/i })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: /Eventos/i })).toHaveAttribute('href', ROUTES.eventos);
    expect(screen.getByRole('link', { name: /Disciplinas/i })).toHaveAttribute('href', ROUTES.solicitarInscripcion);
    expect(screen.queryByRole('link', { name: /Hacerme socio/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Panel de gestión/i })).not.toBeInTheDocument();
  });

  it('0008 · muestra el panel solo si además tiene un rol de gestión', () => {
    mockUsuario = {
      ...(mockUsuario as object),
      roles: ['DELEGADO', 'SOCIO'],
    };
    const dual = renderWithProviders(<PortalSocioLayout />);
    expect(screen.getByRole('link', { name: /Panel de gestión/i })).toHaveAttribute('href', ROUTES.dashboard);
    dual.unmount();

    mockUsuario = { ...(mockUsuario as object), roles: ['ADMIN'] };
    renderWithProviders(<PortalSocioLayout />);
    expect(screen.queryByRole('link', { name: /Panel de gestión/i })).not.toBeInTheDocument();
  });

  it('DT-62 · muestra «Mis cuotas» solo con «Cuota deportiva» a quien participa sin ser socio', async () => {
    const user = userEvent.setup();
    const sinMembresia = { id: 3, dni: '45111222', membresias: [] };
    mockUsuario = { ...(mockUsuario as object), roles: [], persona: { ...sinMembresia, tieneInscripciones: true } };
    const participante = renderWithProviders(<PortalSocioLayout />);

    await user.click(screen.getByRole('button', { name: /Mis cuotas/i }));
    expect(screen.queryByRole('link', { name: /Cuota social/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cuota deportiva/i })).toHaveAttribute('href', ROUTES.miCuotaDeportiva);
    participante.unmount();

    mockUsuario = { ...(mockUsuario as object), persona: { ...sinMembresia, tieneInscripciones: false } };
    renderWithProviders(<PortalSocioLayout />);
    expect(screen.queryByRole('button', { name: /Mis cuotas/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hacerme socio/i })).toHaveAttribute('href', ROUTES.hacermeSocio);
  });

  it('estando en Mis entradas, al desplegar "Mi cuenta" queda una sola barra roja y sin fondo rojizo', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<PortalSocioLayout />, {
      ruta: ROUTES.misEntradas,
    });

    // El avatar es solo decorativo (sin botón ni menú desplegable)
    expect(screen.queryByRole('button', { name: /Menú de perfil/i })).not.toBeInTheDocument();

    const linkEntradas = screen.getByRole('link', { name: /Mis entradas/i });
    expect(linkEntradas).toHaveAttribute('aria-current', 'page');
    expect(linkEntradas).toHaveClass('text-[var(--nav-active-text)]');
    expect(linkEntradas).not.toHaveClass('bg-[var(--portal-accent-soft)]');
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);
    expect(linkEntradas.querySelector('[data-nav-bar="true"]')).toBeInTheDocument();

    // Grupo "Mi cuenta" inicia colapsado y al expandirlo NO agrega una segunda barra roja
    const btnCuenta = screen.getByRole('button', { name: /Mi cuenta/i });
    expect(btnCuenta).toHaveAttribute('aria-expanded', 'false');

    await user.click(btnCuenta);
    expect(btnCuenta).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuenta).not.toHaveClass('text-white');
    expect(btnCuenta.querySelector('[data-nav-bar="true"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);

    // Los ítems inactivos usan hover neutro sin rojo ni barra
    const linkEventos = screen.getByRole('link', { name: /Eventos/i });
    expect(linkEventos).toHaveClass('hover:bg-[var(--nav-hover-bg)]');
    expect(linkEventos).not.toHaveClass('text-[var(--nav-active-text)]');

    // Cerrar sesión está siempre visible al final del sidebar
    await user.click(screen.getByRole('button', { name: /Cerrar sesión/i }));

    expect(mockLogout).toHaveBeenCalledTimes(1);
    // TASK-60: al salir se vuelve a la landing (el login no recuerda la ruta anterior).
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.inicio, { replace: true });
  });

  it('estando en "Editar mis datos", muestra la barra solo en "Mi cuenta" (blanco), grupo abierto y subítem en rojo', () => {
    const { container } = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.perfil });

    const btnCuenta = screen.getByRole('button', { name: /Mi cuenta/i });
    expect(btnCuenta).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuenta).toHaveClass('text-[var(--portal-text-primary)]');
    expect(btnCuenta.querySelector('[data-nav-bar="true"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);

    const linkEditar = screen.getByRole('link', { name: /Editar mis datos/i });
    const linkPass = screen.getByRole('link', { name: /Cambiar contraseña/i });
    expect(linkEditar).toHaveAttribute('aria-current', 'page');
    expect(linkEditar).toHaveClass('text-[var(--nav-active-text)]');
    expect(linkEditar.querySelector('[data-nav-bar="true"]')).not.toBeInTheDocument();
    expect(linkEditar).not.toHaveClass('bg-[var(--portal-accent-soft)]');
    expect(linkPass).not.toHaveAttribute('aria-current', 'page');
    expect(linkPass).not.toHaveClass('text-[var(--nav-active-text)]');
  });

  it('en Cuota social, marca Mis cuotas (blanco + barra), expande sus subítems y marca Cuota social en rojo', () => {
    const { container } = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.miCuotaSocial });

    const btnCuotas = screen.getByRole('button', { name: /Mis cuotas/i });
    const btnCuenta = screen.getByRole('button', { name: /Mi cuenta/i });

    expect(btnCuotas).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuotas).toHaveClass('text-[var(--portal-text-primary)]');
    expect(btnCuotas.querySelector('[data-nav-bar="true"]')).toBeInTheDocument();
    expect(btnCuenta).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);

    const linkSocial = screen.getByRole('link', { name: /Cuota social/i });
    const linkDeportiva = screen.getByRole('link', { name: /Cuota deportiva/i });
    expect(linkSocial).toHaveAttribute('aria-current', 'page');
    expect(linkSocial).toHaveClass('text-[var(--nav-active-text)]');
    expect(linkDeportiva).not.toHaveAttribute('aria-current', 'page');
  });

  it('en Cuota deportiva, marca Cuota deportiva en rojo y colapsa Mi cuenta', () => {
    const { container } = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.miCuotaDeportiva });

    const btnCuotas = screen.getByRole('button', { name: /Mis cuotas/i });
    expect(btnCuotas).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuotas.querySelector('[data-nav-bar="true"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);

    const linkDeportiva = screen.getByRole('link', { name: /Cuota deportiva/i });
    expect(linkDeportiva).toHaveAttribute('aria-current', 'page');
    expect(linkDeportiva).toHaveClass('text-[var(--nav-active-text)]');
  });

  it('en Mis entradas, desplegar Mis cuotas mantiene una sola barra roja en Mis entradas', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.misEntradas });

    const btnCuotas = screen.getByRole('button', { name: /Mis cuotas/i });
    await user.click(btnCuotas);

    expect(btnCuotas).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuotas.querySelector('[data-nav-bar="true"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);
    expect(
      screen.getByRole('link', { name: /Mis entradas/i }).querySelector('[data-nav-bar="true"]'),
    ).toBeInTheDocument();
  });

  it('abriendo Mi cuenta desde Cuota social colapsa Mis cuotas conservando su barra y abre Mi cuenta sin barra', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.miCuotaSocial });

    const btnCuotas = screen.getByRole('button', { name: /Mis cuotas/i });
    const btnCuenta = screen.getByRole('button', { name: /Mi cuenta/i });

    expect(btnCuotas).toHaveAttribute('aria-expanded', 'true');
    await user.click(btnCuenta);

    expect(btnCuotas).toHaveAttribute('aria-expanded', 'false');
    expect(btnCuotas.querySelector('[data-nav-bar="true"]')).toBeInTheDocument();
    expect(btnCuenta).toHaveAttribute('aria-expanded', 'true');
    expect(btnCuenta.querySelector('[data-nav-bar="true"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);
  });

  it('renderiza el footer sin border-t y sin clases slate en el shell', () => {
    const { container } = renderWithProviders(<PortalSocioLayout />);
    const footer = container.querySelector('footer');
    expect(footer).toBeInTheDocument();
    expect(footer).not.toHaveClass('border-t');
  });

  it('aplica data-tono según ?tono=base|a|b (por defecto base)', () => {
    const def = renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.miClub });
    expect(def.container.querySelector('.portal-socio')).toHaveAttribute('data-tono', 'base');
    def.unmount();

    const varA = renderWithProviders(<PortalSocioLayout />, { ruta: `${ROUTES.miClub}?tono=a` });
    expect(varA.container.querySelector('.portal-socio')).toHaveAttribute('data-tono', 'a');
    varA.unmount();

    const varB = renderWithProviders(<PortalSocioLayout />, { ruta: `${ROUTES.miClub}?tono=b` });
    expect(varB.container.querySelector('.portal-socio')).toHaveAttribute('data-tono', 'b');
    varB.unmount();

    const invalido = renderWithProviders(<PortalSocioLayout />, { ruta: `${ROUTES.miClub}?tono=x` });
    expect(invalido.container.querySelector('.portal-socio')).toHaveAttribute('data-tono', 'base');
  });

  it('abre el menú móvil a pantalla completa (patrón River ID), bloquea el scroll y cierra con Escape', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PortalSocioLayout />, { ruta: ROUTES.miClub });

    await user.click(screen.getByRole('button', { name: /Abrir menú/i }));

    const menuMovil = screen.getByRole('dialog', { name: /Menú del portal de socio/i });
    expect(menuMovil).toHaveClass('fixed', 'inset-0');
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('button', { name: /Cerrar menú/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /Menú del portal de socio/i })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('muestra "Mis reservas" como grupo desplegable con "Mis solicitudes" y "Reservar espacio"', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<PortalSocioLayout />, {
      ruta: ROUTES.solicitarReserva,
    });

    const btnReservas = screen.getByRole('button', { name: /Mis reservas/i });
    expect(btnReservas).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelectorAll('[data-nav-bar="true"]')).toHaveLength(1);

    const linkSolicitudes = screen.getByRole('link', { name: /Mis solicitudes/i });
    const linkReservar = screen.getByRole('link', { name: /Reservar espacio/i });
    expect(linkSolicitudes).toHaveAttribute('href', ROUTES.misReservas);
    expect(linkReservar).toHaveAttribute('href', ROUTES.solicitarReserva);
    expect(linkReservar).toHaveAttribute('aria-current', 'page');
    expect(linkSolicitudes).not.toHaveAttribute('aria-current', 'page');

    await user.click(btnReservas);
    expect(btnReservas).toHaveAttribute('aria-expanded', 'false');
  });
});
