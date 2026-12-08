import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MailWarning } from 'lucide-react';
import {
  PortalButton,
  PortalFieldInput,
  PortalSpinner,
} from '@/features/portal-socio/components/PortalUI';
import { ROUTES } from '@/routes/paths';
import { authApi } from '../api/auth.api';
import { MarcoAcceso } from '../components/MarcoAcceso';
import {
  elegirContrasenaSchema,
  type ElegirContrasenaFormValues,
} from '../schemas/register.schema';
import type { ConsultaVerificacion } from '../types';

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'invalido'; mensaje: string }
  | { tipo: 'listo'; datos: ConsultaVerificacion }
  | { tipo: 'verificado'; mensaje: string };

const mensajeDe = (error: unknown, porDefecto: string) =>
  error instanceof Error ? error.message : porDefecto;

/**
 * DT-54 — Pantalla del enlace que llega por email. Si la cuenta la creó el
 * club, la persona elige acá su contraseña; si se registró sola, solo
 * confirma su email. En los dos casos el email queda verificado.
 */
export function VerificarEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ElegirContrasenaFormValues>({ resolver: zodResolver(elegirContrasenaSchema) });

  useEffect(() => {
    if (!token) {
      setEstado({ tipo: 'invalido', mensaje: 'El enlace no es válido' });
      return;
    }
    let vigente = true;
    authApi
      .consultarVerificacion(token)
      .then((datos) => vigente && setEstado({ tipo: 'listo', datos }))
      .catch(
        (error: unknown) =>
          vigente &&
          setEstado({ tipo: 'invalido', mensaje: mensajeDe(error, 'El enlace no es válido') }),
      );
    return () => {
      vigente = false;
    };
  }, [token]);

  async function verificar(valores?: ElegirContrasenaFormValues) {
    setErrorServidor(null);
    try {
      const { mensaje } = await authApi.verificarEmail({ token, ...valores });
      setEstado({ tipo: 'verificado', mensaje });
    } catch (error) {
      setErrorServidor(mensajeDe(error, 'No se pudo verificar el email'));
    }
  }

  const irAlLogin = (
    <Link
      to={ROUTES.login}
      state={{ desdeVerificacion: true }}
      className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-[var(--radius-control)] border border-white/10 bg-[var(--portal-accent)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--portal-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--portal-surface-0)]"
    >
      Ir a iniciar sesión
    </Link>
  );

  return (
    <MarcoAcceso subtitulo="Verificación de email">
      {estado.tipo === 'cargando' && (
        <div className="flex justify-center py-6">
          <PortalSpinner />
        </div>
      )}

      {estado.tipo === 'invalido' && (
        <div role="alert" className="text-center">
          <MailWarning
            className="mx-auto text-[var(--portal-warning-text)]"
            size={32}
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-[var(--portal-text-primary)]">{estado.mensaje}</p>
          {irAlLogin}
        </div>
      )}

      {estado.tipo === 'verificado' && (
        <div role="status" className="text-center">
          <CheckCircle2
            className="mx-auto text-[var(--portal-success-text)]"
            size={32}
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-[var(--portal-text-primary)]">{estado.mensaje}</p>
          {irAlLogin}
        </div>
      )}

      {estado.tipo === 'listo' && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--portal-text-secondary)]">
            Hola,{' '}
            <span className="font-medium text-[var(--portal-text-primary)]">
              {estado.datos.nombre}
            </span>
            .{' '}
            {estado.datos.requiereContrasena
              ? 'Elegí tu contraseña para activar tu cuenta.'
              : 'Confirmá tu email para poder iniciar sesión.'}
          </p>
          <p className="rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] px-3 py-2 text-sm text-[var(--portal-text-primary)]">
            {estado.datos.email}
          </p>

          {estado.datos.requiereContrasena ? (
            <form className="space-y-4" onSubmit={handleSubmit(verificar)} noValidate>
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
                label="Repetí la contraseña"
                autoComplete="new-password"
                error={errors.confirmarPassword?.message}
                {...register('confirmarPassword')}
              />
              <p className="text-xs text-[var(--portal-text-muted)]">
                Mínimo 8 caracteres, con mayúscula, minúscula, número y un carácter especial.
              </p>
              {errorServidor && (
                <p
                  role="alert"
                  className="rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] px-3 py-2 text-sm text-[var(--portal-danger-text)]"
                >
                  {errorServidor}
                </p>
              )}
              <PortalButton type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando…' : 'Activar mi cuenta'}
              </PortalButton>
            </form>
          ) : (
            <>
              {errorServidor && (
                <p
                  role="alert"
                  className="rounded-[var(--radius-control)] border border-rose-500/30 bg-[var(--portal-danger-bg)] px-3 py-2 text-sm text-[var(--portal-danger-text)]"
                >
                  {errorServidor}
                </p>
              )}
              <PortalButton className="w-full" onClick={() => void verificar()}>
                Verificar mi email
              </PortalButton>
            </>
          )}
        </div>
      )}
    </MarcoAcceso>
  );
}
