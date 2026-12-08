import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PortalButton,
  PortalFieldInput,
  PortalFieldSelect,
} from '@/features/portal-socio/components/PortalUI';
import { authApi } from '../api/auth.api';
import { registerSchema, type RegisterFormValues } from '../schemas/register.schema';
import { GENERO_PERSONA_LABELS, type GeneroPersona } from '../types';

interface RegisterFormProps {
  onSuccess: () => void;
}

const OPCIONES_GENERO = [
  { value: '', label: 'Seleccioná una opción' },
  ...(Object.keys(GENERO_PERSONA_LABELS) as GeneroPersona[]).map((genero) => ({
    value: genero,
    label: GENERO_PERSONA_LABELS[genero],
  })),
];

/**
 * Formulario de registro público (US-38). No inicia sesión: al crear la cuenta
 * el usuario es redirigido al login. DT-54: antes de ingresar tiene que
 * verificar su email con el enlace que le enviamos.
 */
export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fechaNacimiento: '' },
  });

  const fechaNacimiento = watch('fechaNacimiento') ?? '';
  const genero = watch('genero') ?? '';

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null);
    try {
      await authApi.register(values);
      onSuccess();
    } catch (error) {
      setErrorServidor(error instanceof Error ? error.message : 'No se pudo crear la cuenta');
    }
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
        <PortalFieldInput
          id="nombre"
          type="text"
          label="Nombre"
          autoComplete="given-name"
          error={errors.nombre?.message}
          {...register('nombre')}
        />
        <PortalFieldInput
          id="apellido"
          type="text"
          label="Apellido"
          autoComplete="family-name"
          error={errors.apellido?.message}
          {...register('apellido')}
        />
        <PortalFieldInput
          id="email"
          type="email"
          label="Email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <PortalFieldInput
          id="confirmarEmail"
          type="email"
          label="Repetí el email"
          autoComplete="off"
          error={errors.confirmarEmail?.message}
          {...register('confirmarEmail')}
        />
        <PortalFieldInput
          id="password"
          type="password"
          label="Contraseña"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <PortalFieldInput
          id="confirmarPassword"
          type="password"
          label="CONFIRMAR CONTRASEÑA"
          autoComplete="new-password"
          error={errors.confirmarPassword?.message}
          {...register('confirmarPassword')}
        />
        <PortalFieldInput
          id="fechaNacimiento"
          type="date"
          label="Fecha de nacimiento"
          min="1900-01-01"
          max={new Date().toISOString().slice(0, 10)}
          value={fechaNacimiento}
          onChange={(e) => setValue('fechaNacimiento', e.target.value, { shouldValidate: true })}
          error={errors.fechaNacimiento?.message}
        />
        <PortalFieldSelect
          id="genero"
          label="GENERO"
          value={genero}
          options={OPCIONES_GENERO}
          onChange={(e) =>
            setValue('genero', e.target.value as RegisterFormValues['genero'], {
              shouldValidate: true,
            })
          }
          error={errors.genero?.message}
        />
      </div>

      {errorServidor && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] px-3 py-2 text-sm text-[var(--portal-danger-text)]"
        >
          {errorServidor}
        </p>
      )}

      <PortalButton type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
      </PortalButton>
    </form>
  );
}
