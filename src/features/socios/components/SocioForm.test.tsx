import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { z } from 'zod';
import { SocioForm } from './SocioForm';

/**
 * Se mockeo `socioFormSchema` con un esquema equivalente:
 *   - nombre, apellido, dni: obligatorios
 *   - email: formato válido, obligatorio
 *   - fechaNacimiento, telefono: opcionales
 */
vi.mock('../schemas', () => {
  const socioFormSchema = z.object({
    nombre: z.string().min(1, 'El nombre es obligatorio'),
    apellido: z.string().min(1, 'El apellido es obligatorio'),
    dni: z.string().min(1, 'El DNI es obligatorio'),
    fechaNacimiento: z.string().optional(),
    email: z.string().min(1, 'El email es obligatorio').email('El formato de email no es válido'),
    telefono: z.string().optional(),
    genero: z.string().optional(),
    categoriaId: z.number().int().optional(),
    confirmarEmail: z.string().optional(),
  });
  // DT-54: el formulario arma el schema según el email original.
  return { socioFormSchema, crearSocioFormSchema: () => socioFormSchema };
});

vi.mock('../hooks/useCategorias', () => ({
  useCategorias: () => ({
    data: [
      { id: 1, nombre: 'Activo' },
      { id: 2, nombre: 'Premium' },
    ],
    isLoading: false,
  }),
}));

// Mock de los componentes de UI para inputs y mensajes de error sin depender de su implementación interna.
vi.mock('@/components/ui', async () => ({
  // DT-40: el selector de fecha real (dd/mm/aaaa) para probar lo que ve el usuario.
  DateInput: (await vi.importActual<typeof import('@/components/ui/DateInput')>('@/components/ui/DateInput')).DateInput,
  Input: ({ id, label, error, ...props }: { id: string; label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} {...props} />
      {error && <p role="alert">{error}</p>}
    </div>
  ),
  Select: ({ id, children, ...props }: { id: string; children?: ReactNode } & React.InputHTMLAttributes<HTMLSelectElement>) => (
    <select id={id} {...props}>{children}</select>
  ),
  Button: ({ children, ...props }: { children?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  ModalActions: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

const navigateMock = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

const datosValidos = {
  nombre: 'Juan',
  apellido: 'Pérez',
  dni: '30111222',
  fechaNacimiento: '1990-01-01',
  email: 'juan.perez@example.com',
  telefono: '351 123 4567',
  genero: 'MASCULINO' as const,
};

async function completarFormulario(
  user: ReturnType<typeof userEvent.setup>,
  overrides: Partial<typeof datosValidos> = {},
) {
  const datos = { ...datosValidos, ...overrides };

  await user.type(screen.getByLabelText('Nombre *'), datos.nombre);
  await user.type(screen.getByLabelText('Apellido *'), datos.apellido);
  await user.type(screen.getByLabelText('DNI *'), datos.dni);
  if (datos.fechaNacimiento) {
    // Se escribe como lo ve el usuario (dd/mm/aaaa); el formulario recibe ISO.
    await user.type(screen.getByLabelText('Fecha de nacimiento *'), datos.fechaNacimiento.split('-').reverse().join('/'));
  }
  await user.type(screen.getByLabelText('Email *'), datos.email);
  if (datos.telefono) {
    await user.type(screen.getByLabelText('Teléfono *'), datos.telefono);
  }
  if (datos.genero) {
    await user.selectOptions(screen.getByLabelText('Género *'), datos.genero);
  }
}

describe('SocioForm', () => {
  beforeEach(() => {
    navigateMock.mockClear();
  });

  describe('TC-026: registrar un nuevo socio con datos válidos', () => {
    it('muestra la categoría y la incluye en el submit', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn().mockResolvedValue(undefined);

      render(<SocioForm onSubmit={onSubmit} submitLabel="Guardar" />);

      expect(screen.getByLabelText('Categoría de socio *')).toBeInTheDocument();

      await completarFormulario(user);
      await user.selectOptions(screen.getByLabelText('Categoría de socio *'), '2');
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: 'Juan',
          apellido: 'Pérez',
          dni: '30111222',
          email: 'juan.perez@example.com',
          categoriaId: 2,
        }),
      );
      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });
  });

  describe('TC-027: DNI duplicado (feedback en el formulario)', () => {
    it('muestra el mensaje de error del servidor y no navega', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn().mockRejectedValue(
        Object.assign(new Error('DNI duplicado'), { status: 409 }),
      );

      render(<SocioForm onSubmit={onSubmit} submitLabel="Guardar" />);

      await completarFormulario(user);
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(
        await screen.findByText('Ya existe un socio registrado con ese DNI.'),
      ).toBeInTheDocument();
      expect(navigateMock).not.toHaveBeenCalled();
    });
  });

  describe('TC-028: campos obligatorios vacíos', () => {
    it('no permite guardar y muestra error cuando el nombre está vacío', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();

      render(<SocioForm onSubmit={onSubmit} submitLabel="Guardar" />);

      // Dejamos "Nombre *" vacío a propósito y completamos el resto
      await user.type(screen.getByLabelText('Apellido *'), datosValidos.apellido);
      await user.type(screen.getByLabelText('DNI *'), datosValidos.dni);
      await user.type(screen.getByLabelText('Email *'), datosValidos.email);
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('TC-029: formato de correo electrónico inválido', () => {
    it('rechaza el email con formato inválido y no llama a onSubmit', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();

      render(<SocioForm onSubmit={onSubmit} submitLabel="Guardar" />);

      await completarFormulario(user, { email: 'socio@invalido' });
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(await screen.findByText('El formato de email no es válido')).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('TC-032: confirmación de registro exitoso', () => {
    it('con datos válidos, resuelve onSubmit sin mostrar error de servidor', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn().mockResolvedValue(undefined);

      render(<SocioForm onSubmit={onSubmit} submitLabel="Guardar" />);

      await completarFormulario(user);
      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('DT-54: el email se escribe dos veces', () => {
    it('en el alta muestra «Repetí el email» desde el principio', () => {
      render(<SocioForm onSubmit={vi.fn()} submitLabel="Crear socio" />);

      expect(screen.getByLabelText('Repetí el email *')).toBeInTheDocument();
    });

    it('en la edición no lo pide mientras el email no cambie', () => {
      render(
        <SocioForm
          onSubmit={vi.fn()}
          submitLabel="Guardar cambios"
          defaultValues={{ ...datosValidos, email: 'juan@club.local', categoriaId: 1 }}
        />,
      );

      expect(screen.queryByLabelText('Repetí el email *')).not.toBeInTheDocument();
    });
  });
});
