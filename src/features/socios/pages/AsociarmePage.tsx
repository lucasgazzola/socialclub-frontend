import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BadgeCheck, Check, CreditCard, LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { CLUB } from '@/config/club';
import { authApi } from '@/features/auth/api/auth.api';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useClubPublico } from '@/features/club/hooks/useClubPublico';
import type { PlanSocio } from '@/features/club/types';
import { useMisCuotas } from '@/features/pagos/hooks/useMisCuotas';
import { useIniciarPagoCuotas } from '@/features/pagos/hooks/useIniciarPagoCuotas';
import { irAPagar } from '@/features/pasarela/hooks/usePasarela';
import {
  PortalBrandLogo,
  PortalButton,
  PortalFieldInput,
  PortalSpinner,
  PortalSurface,
} from '@/features/portal-socio/components/PortalUI';
import { PortalThemeToggle } from '@/features/portal-socio/components/PortalThemeToggle';
import { usePortalTheme } from '@/features/portal-socio/hooks/usePortalTheme';
import { formatearDni } from '@/lib/utils/dni';
import { recordarVolverA } from '@/lib/utils/volverA';
import { ROUTES } from '@/routes/paths';
import { cn } from '@/lib/utils/cn';
import { useRegistrarmeSocio } from '../hooks/useRegistrarmeSocio';
import { useReactivarmeSocio } from '../hooks/useReactivarmeSocio';

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const PASOS = ['Plan', 'Cuenta', 'Datos', 'Primera cuota'] as const;

function nombrePeriodo(periodo: string) {
  const [anio, mes] = periodo.split('-').map(Number);
  const nombreMes = new Date(anio, mes - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
  return `${nombreMes} de ${anio}`;
}

/**
 * TASK-60 · US-09 — Alta de socio desde la landing: elegir plan → crear cuenta
 * o ingresar → confirmar datos → pagar la primera cuota con Mercado Pago (o
 * dejarla para después). La membresía queda activa al confirmar los datos,
 * como en US-09; el pago lo acredita la pasarela (ADR 0003). Usa el lenguaje
 * visual del portal de socios para que el paso de la landing a Mi club sea continuo.
 */
export function AsociarmePage() {
  const { usuario, refrescar } = useAuth();
  usePortalTheme();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: club, isLoading: cargandoClub } = useClubPublico();
  const registrarme = useRegistrarmeSocio();
  const reactivarme = useReactivarmeSocio();
  const [recienAsociado, setRecienAsociado] = useState(false);

  const membresias = usuario?.persona?.membresias ?? [];
  const activa = membresias.find((m) => m.activo);
  const exSocio = membresias.length > 0 && !activa;
  const planId = Number(params.get('plan')) || null;
  const plan = club?.planes.find((p) => p.categoriaId === planId) ?? null;
  const pasoActual = recienAsociado || activa ? 3 : !plan ? 0 : !usuario ? 1 : 2;

  const alConfirmarDatos = async (dni: string) => {
    if (!plan) return;
    await registrarme.mutateAsync({ dni, categoriaId: plan.categoriaId });
    // Re-firma el JWT con el rol SOCIO y refresca el perfil (igual que US-09).
    await authApi.refresh();
    await refrescar();
    setRecienAsociado(true);
    toast.success(`¡Bienvenido a ${CLUB.nombreCorto}! Ya sos socio.`);
  };

  const alReactivar = async () => {
    await reactivarme.mutateAsync();
    setRecienAsociado(true);
  };

  const irAIngresar = (destino: string) => {
    const volver = `${ROUTES.hacermeSocio}?plan=${planId}`;
    recordarVolverA(volver);
    navigate(destino, { state: { from: volver } });
  };

  return (
    <div className="portal-socio relative min-h-screen bg-[var(--portal-surface-0)] text-[var(--portal-text-primary)] transition-colors duration-200">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <Link
          to={ROUTES.inicio}
          className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)]/85 px-3.5 text-sm font-medium text-[var(--portal-text-secondary)] backdrop-blur-sm transition-colors hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)]"
        >
          <ArrowLeft size={16} aria-hidden /> Volver al sitio
        </Link>
        <PortalThemeToggle />
      </div>
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <header className="flex flex-col items-center text-center">
          <PortalBrandLogo size={48} className="mb-3" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--portal-text-secondary)]">
            Hacete socio
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-[var(--portal-text-primary)] sm:text-4xl">
            Sumate a {CLUB.nombreCorto}
          </h1>
        </header>

        <Pasos actual={pasoActual} />

        {activa && !recienAsociado ? (
          <TarjetaYaSocio />
        ) : pasoActual === 3 ? (
          <PasoPrimeraCuota />
        ) : (
          <div className="space-y-5">
            <PortalSurface className="p-6 sm:p-7" aria-labelledby="titulo-plan" role="region">
              <h2 id="titulo-plan" className="text-base font-semibold text-[var(--portal-text-primary)]">
                1. Elegí tu plan
              </h2>
              {cargandoClub ? (
                <div className="flex justify-center py-8">
                  <PortalSpinner />
                </div>
              ) : (
                <div role="radiogroup" aria-label="Plan de socio" className="mt-5 grid gap-3 sm:grid-cols-2">
                  {club?.planes.map((p) => (
                    <OpcionPlan
                      key={p.categoriaId}
                      plan={p}
                      elegido={p.categoriaId === planId}
                      onElegir={(id) => setParams({ plan: String(id) }, { replace: true })}
                    />
                  ))}
                </div>
              )}
            </PortalSurface>

            {plan && !usuario && (
              <PortalSurface className="p-6 sm:p-7" aria-labelledby="titulo-cuenta" role="region">
                <h2 id="titulo-cuenta" className="text-base font-semibold text-[var(--portal-text-primary)]">
                  2. Tu cuenta
                </h2>
                <p className="mt-1 text-sm text-[var(--portal-text-secondary)]">
                  Para asociarte necesitás una cuenta. Si la creás ahora, te mandamos un email para verificarla y
                  después volvés acá a terminar.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <PortalButton onClick={() => irAIngresar(ROUTES.register)}>
                    <UserPlus size={16} aria-hidden /> Crear mi cuenta
                  </PortalButton>
                  <PortalButton variant="secondary" onClick={() => irAIngresar(ROUTES.login)}>
                    <LogIn size={16} aria-hidden /> Ya tengo cuenta
                  </PortalButton>
                </div>
              </PortalSurface>
            )}

            {plan && usuario && (
              <PortalSurface className="p-6 sm:p-7" aria-labelledby="titulo-datos" role="region">
                <h2 id="titulo-datos" className="text-base font-semibold text-[var(--portal-text-primary)]">
                  {exSocio ? '2. Reactivá tu membresía' : '2. Confirmá tus datos'}
                </h2>
                {exSocio ? (
                  <div className="mt-3 space-y-4">
                    <p className="text-sm text-[var(--portal-text-secondary)]">
                      Ya fuiste socio del club. Reactivá tu membresía y recuperá tus beneficios sin cargar todo de nuevo.
                    </p>
                    <PortalButton onClick={() => void alReactivar()} disabled={reactivarme.isPending}>
                      {reactivarme.isPending ? 'Reactivando…' : 'Reactivar mi membresía'}
                    </PortalButton>
                  </div>
                ) : (
                  <FormularioDatos
                    nombre={[usuario.nombre, usuario.apellido].filter(Boolean).join(' ')}
                    email={usuario.email}
                    dniActual={usuario.persona?.dni ?? null}
                    plan={plan}
                    onConfirmar={alConfirmarDatos}
                  />
                )}
              </PortalSurface>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

/** Datos del alta: lo de la cuenta en solo lectura y el DNI si todavía no lo cargó. */
function FormularioDatos({
  nombre,
  email,
  dniActual,
  plan,
  onConfirmar,
}: {
  nombre: string;
  email: string;
  dniActual: string | null;
  plan: PlanSocio;
  onConfirmar: (dni: string) => Promise<void>;
}) {
  const [dni, setDni] = useState(dniActual ?? '');
  const [error, setError] = useState<string | null>(null);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);
    const limpio = dni.replace(/\D/g, '');
    if (!/^\d{6,8}$/.test(limpio)) {
      setError('El DNI debe tener entre 6 y 8 dígitos, solo números.');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await onConfirmar(limpio);
    } catch (err) {
      setErrorServidor(err instanceof Error ? err.message : 'No se pudo completar el alta. Intentá nuevamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="mt-5 space-y-4" onSubmit={(e) => void enviar(e)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <PortalFieldInput id="nombre" label="Nombre y apellido" value={nombre} readOnly />
        <PortalFieldInput id="email" label="Email" value={email} readOnly />
        {dniActual ? (
          <PortalFieldInput id="dni-readonly" label="DNI" value={formatearDni(dniActual)} readOnly />
        ) : (
          <PortalFieldInput
            id="dni"
            label="DNI"
            inputMode="numeric"
            placeholder="Ej: 12345678"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            error={error ?? undefined}
          />
        )}
        <PortalFieldInput
          id="plan"
          label="Plan"
          value={`${plan.nombre}${plan.cuotaMensual != null ? ` · ${moneda.format(plan.cuotaMensual)} / mes` : ''}`}
          readOnly
        />
      </div>
      {errorServidor && (
        <p role="alert" className="rounded-[2px] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {errorServidor}
        </p>
      )}
      <PortalButton type="submit" disabled={enviando}>
        {enviando ? 'Registrando…' : 'Confirmar y asociarme'}
      </PortalButton>
    </form>
  );
}

function Pasos({ actual }: { actual: number }) {
  return (
    <ol className="mx-auto my-8 flex max-w-xl items-center justify-between gap-2" aria-label="Pasos para asociarte">
      {PASOS.map((paso, i) => {
        const hecho = i < actual;
        const enCurso = i === actual;
        return (
          <li key={paso} className="flex flex-1 items-center gap-2" aria-current={enCurso ? 'step' : undefined}>
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-tag)] border text-xs font-bold',
                hecho &&
                  'border-emerald-500/35 bg-[var(--portal-success-bg)] text-[var(--portal-success-text)]',
                enCurso &&
                  'border-transparent bg-[var(--portal-accent)] text-white shadow-[0_8px_24px_-8px_rgba(10,26,79,0.55)]',
                !hecho &&
                  !enCurso &&
                  'border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] text-[var(--portal-text-muted)]',
              )}
            >
              {hecho ? <Check size={15} aria-hidden /> : i + 1}
            </span>
            <span
              className={cn(
                'hidden text-xs font-semibold sm:inline',
                enCurso ? 'text-[var(--portal-text-primary)]' : 'text-[var(--portal-text-muted)]',
              )}
            >
              {paso}
            </span>
            {i < PASOS.length - 1 && <span className="h-px flex-1 bg-[var(--portal-border-subtle)]" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

function OpcionPlan({ plan, elegido, onElegir }: { plan: PlanSocio; elegido: boolean; onElegir: (id: number) => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={elegido}
      onClick={() => onElegir(plan.categoriaId)}
      className={cn(
        'flex items-start justify-between gap-3 rounded-[3px] border p-4 text-left transition-colors cursor-pointer',
        elegido
          ? 'border-[var(--portal-accent)] bg-[var(--portal-accent-soft)]'
          : 'border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] hover:border-[var(--portal-border-hover)]',
      )}
    >
      <span>
        <span className="block font-semibold text-[var(--portal-text-primary)]">{plan.nombre}</span>
        {plan.descripcion && (
          <span className="block text-xs text-[var(--portal-text-secondary)]">{plan.descripcion}</span>
        )}
        <span className="mt-2 block text-lg font-semibold text-[var(--portal-text-primary)] tabular-nums">
          {plan.cuotaMensual != null ? `${moneda.format(plan.cuotaMensual)} / mes` : 'Cuota a confirmar'}
        </span>
      </span>
      <span
        className={cn(
          'mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
          elegido
            ? 'border-[var(--portal-accent)] bg-[var(--portal-accent)] text-white'
            : 'border-[var(--portal-border-input)]',
        )}
        aria-hidden
      >
        {elegido && <Check size={12} />}
      </span>
    </button>
  );
}

function TarjetaYaSocio() {
  return (
    <PortalSurface className="mx-auto max-w-lg p-8 text-center">
      <BadgeCheck size={40} className="mx-auto text-[var(--portal-success-text)]" aria-hidden />
      <h2 className="mt-4 text-xl font-semibold text-[var(--portal-text-primary)]">Ya sos socio del club</h2>
      <p className="mt-2 text-sm text-[var(--portal-text-secondary)]">
        Tu membresía está activa. Podés ver y pagar tus cuotas desde Mi club.
      </p>
      <Link
        to={ROUTES.misCuotas}
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-transparent bg-[var(--portal-accent)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--portal-accent-hover)]"
      >
        Ver mis cuotas <ArrowRight size={16} aria-hidden />
      </Link>
    </PortalSurface>
  );
}

/** Último paso: la primera cuota pendiente, para pagarla ya o más tarde. */
function PasoPrimeraCuota() {
  const { data: resumen, isLoading } = useMisCuotas({ enabled: true });
  const iniciarPago = useIniciarPagoCuotas();
  const navigate = useNavigate();
  const primera = resumen?.cuotasPendientes[0];

  const pagar = async () => {
    if (!primera) return;
    try {
      const orden = await iniciarPago.mutateAsync([primera.periodo]);
      if (orden.urlPago) irAPagar(orden.urlPago);
      else navigate(`${ROUTES.resultadoPago}?referencia=${encodeURIComponent(orden.referencia)}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo iniciar el pago. Intentá nuevamente.');
    }
  };

  return (
    <PortalSurface className="mx-auto max-w-lg p-8 text-center" aria-labelledby="titulo-cuota" role="region">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-control)] border border-emerald-500/30 bg-[var(--portal-success-bg)] text-[var(--portal-success-text)]">
        <BadgeCheck size={28} aria-hidden />
      </span>
      <h2 id="titulo-cuota" className="mt-4 text-xl font-semibold text-[var(--portal-text-primary)]">
        ¡Ya sos socio!
      </h2>
      {isLoading ? (
        <div className="flex justify-center py-6">
          <PortalSpinner />
        </div>
      ) : primera ? (
        <>
          <p className="mt-2 text-sm text-[var(--portal-text-secondary)]">Para completar el alta, pagá tu primera cuota.</p>
          <div className="mt-6 rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] p-5">
            <p className="text-sm text-[var(--portal-text-secondary)]">Cuota de {nombrePeriodo(primera.periodo)}</p>
            <p className="mt-1 text-3xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
              {moneda.format(primera.monto)}
            </p>
          </div>
          <PortalButton className="mt-6 w-full" onClick={() => void pagar()} disabled={iniciarPago.isPending}>
            <CreditCard size={16} aria-hidden />
            {iniciarPago.isPending ? 'Abriendo Mercado Pago…' : 'Pagar con Mercado Pago'}
          </PortalButton>
          <Link
            to={ROUTES.miClub}
            className="mt-3 inline-block text-sm font-medium text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)]"
          >
            Pagar más tarde
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-[var(--portal-text-secondary)]">No tenés cuotas pendientes. ¡Bienvenido!</p>
          <Link
            to={ROUTES.miClub}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-transparent bg-[var(--portal-accent)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--portal-accent-hover)]"
          >
            Ir a Mi club <ArrowRight size={16} aria-hidden />
          </Link>
        </>
      )}
    </PortalSurface>
  );
}
