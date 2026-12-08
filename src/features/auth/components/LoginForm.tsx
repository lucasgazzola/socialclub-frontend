import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PortalButton, PortalFieldInput } from '@/features/portal-socio/components/PortalUI';
import { useAuth } from '../hooks/useAuth';
import { loginSchema, type LoginFormValues } from '../schemas/login.schema';

interface LoginFormProps {
  onSuccess: () => void;
}

/** Formulario de login: validación con zod + react-hook-form. */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const { login } = useAuth();
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null);
    try {
      await login(values);
      onSuccess();
    } catch (error) {
      setErrorServidor(error instanceof Error ? error.message : 'No se pudo iniciar sesión');
    }
  });

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      <PortalFieldInput
        id="email"
        type="email"
        label="Email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <PortalFieldInput
        id="password"
        type="password"
        label="Contraseña"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />

      {errorServidor && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] px-3 py-2 text-sm text-[var(--portal-danger-text)]"
        >
          {errorServidor}
        </p>
      )}

      <PortalButton type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Ingresando…' : 'Ingresar'}
      </PortalButton>
    </form>
  );
}
