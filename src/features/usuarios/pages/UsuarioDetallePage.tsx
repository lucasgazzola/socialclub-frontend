import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  History,
  Mail,
  MailWarning,
  Pencil,
  UserCheck,
  UserMinus,
  UserRound,
} from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, Spinner } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { tienePermiso } from '@/features/auth/utils/permisos';
import { formatearDni } from '@/lib/utils/dni';
import { cn } from '@/lib/utils/cn';
import { ROUTES } from '@/routes/paths';
import { PermisosPanel } from '../components/PermisosPanel';
import { useActivateUsuario } from '../hooks/useActivateUsuario';
import { useActualizarPermisosUsuario } from '../hooks/useActualizarPermisosUsuario';
import { useDeactivateUsuario } from '../hooks/useDeactivateUsuario';
import { useReenviarVerificacion } from '../hooks/useReenviarVerificacion';
import { useRestablecerPermisosUsuario } from '../hooks/useRestablecerPermisosUsuario';
import { useUpdateUsuario } from '../hooks/useUpdateUsuario';
import { useUsuario } from '../hooks/useUsuario';
import {
  disciplinasIdsParaApi,
  type UsuarioCreateFormValues,
  type UsuarioEditFormValues,
} from '../schemas/usuario.schema';
import type { PermisoUsuario, UpdateUsuarioDto } from '../types';
import { UsuarioFormModal } from './components/UsuarioFormModal';

function iniciales(nombre: string, apellido: string): string {
  return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase() || 'U';
}

function formatearFechaLarga(iso?: string | null): string {
  if (!iso) return '—';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatearFechaHora(iso?: string | null): string {
  if (!iso) return '—';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatearTiempoRelativo(iso?: string | null): string {
  if (!iso) return 'Nunca ingresó';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  const diffSeg = Math.max(0, Math.floor((Date.now() - fecha.getTime()) / 1000));
  if (diffSeg < 60) return 'Hace instantes';
  const diffMin = Math.floor(diffSeg / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHoras = Math.floor(diffMin / 60);
  if (diffHoras < 24) return `Hace ${diffHoras} ${diffHoras === 1 ? 'hora' : 'horas'}`;
  const diffDias = Math.floor(diffHoras / 24);
  if (diffDias < 30) return `Hace ${diffDias} ${diffDias === 1 ? 'día' : 'días'}`;
  return formatearFechaLarga(iso);
}

function claseBadgeRol(rol: string): string {
  switch (rol) {
    case 'ADMIN':
      return 'bg-brand-600 text-white';
    case 'COLABORADOR':
      return 'bg-sky-100 text-sky-800';
    case 'DELEGADO':
      return 'bg-violet-100 text-violet-800';
    case 'SOCIO':
      return 'bg-emerald-100 text-emerald-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export function UsuarioDetallePage() {
  const { id } = useParams<{ id: string }>();
  const usuarioId = Number(id);
  const { usuario: usuarioActual } = useAuth();

  const puedeGestionar = tienePermiso(usuarioActual, 'usuarios:gestionar', ['ADMIN']);

  const { data: usuario, isLoading, isError, error } = useUsuario(usuarioId);
  const updateUsuario = useUpdateUsuario();
  const deactivateUsuario = useDeactivateUsuario();
  const activateUsuario = useActivateUsuario();
  const reenviarVerificacion = useReenviarVerificacion();
  const actualizarPermisos = useActualizarPermisosUsuario(usuarioId);
  const restablecerPermisos = useRestablecerPermisosUsuario(usuarioId);

  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [confirmarEstado, setConfirmarEstado] = useState(false);
  const [codigoPendiente, setCodigoPendiente] = useState<string | null>(null);

  if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-rose-500" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">Identificador inválido</h2>
        <p className="mt-1 text-sm text-slate-500">
          El usuario solicitado no corresponde a una cuenta válida.
        </p>
        <div className="mt-4">
          <Link to={ROUTES.usuarios}>
            <Button variant="outline">Volver al listado de usuarios</Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (isError || !usuario) {
    const mensaje = error instanceof Error ? error.message : 'No se pudo cargar el usuario.';
    return (
      <Card className="p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-rose-500" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">Usuario no disponible</h2>
        <p className="mt-1 text-sm text-slate-500">{mensaje}</p>
        <div className="mt-4">
          <Link to={ROUTES.usuarios}>
            <Button variant="outline">Volver al listado de usuarios</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.trim();
  const roles = usuario.roles.map((r) => r.rol.nombre);
  const pendienteVerificacion = usuario.emailVerificado === false;
  const cambioEstadoEnCurso = deactivateUsuario.isPending || activateUsuario.isPending;

  async function handleGuardarEdicion(
    values: UsuarioCreateFormValues | UsuarioEditFormValues,
  ) {
    const emailCambio = values.email.trim().toLowerCase() !== usuario!.email.trim().toLowerCase();
    const payload: UpdateUsuarioDto = {
      nombre: values.nombre.trim(),
      apellido: values.apellido.trim(),
      dni: values.dni.trim(),
      email: values.email.trim(),
      ...(emailCambio ? { confirmarEmail: values.confirmarEmail?.trim() } : {}),
      roles: values.roles,
      disciplinasIds: disciplinasIdsParaApi(values),
    };
    await updateUsuario.mutateAsync({ id: usuario!.id, payload });
    setModalEditarAbierto(false);
  }

  function handleConfirmarCambioEstado() {
    if (usuario!.activo) {
      deactivateUsuario.mutate(usuario!.id, {
        onSuccess: () => setConfirmarEstado(false),
      });
    } else {
      activateUsuario.mutate(usuario!.id, {
        onSuccess: () => setConfirmarEstado(false),
      });
    }
  }

  function handleTogglePermiso(permiso: PermisoUsuario) {
    setCodigoPendiente(permiso.codigo);
    actualizarPermisos.mutate(
      { cambios: [{ codigo: permiso.codigo, concedido: !permiso.concedido }] },
      { onSettled: () => setCodigoPendiente(null) },
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabecera principal (ESTANDARES_UI_UX.md) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{nombreCompleto}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{usuario.email}</p>
        </div>

        {puedeGestionar && (
          <div className="flex flex-wrap items-center gap-2.5">
            {pendienteVerificacion && usuario.activo && (
              <Button
                type="button"
                variant="outline"
                disabled={reenviarVerificacion.isPending}
                onClick={() => reenviarVerificacion.mutate(usuario.id)}
              >
                <MailWarning size={15} />
                Reenviar enlace
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => setModalEditarAbierto(true)}
            >
              <Pencil size={15} />
              Editar
            </Button>

            <Button
              type="button"
              variant={usuario.activo ? 'danger' : 'primary'}
              disabled={cambioEstadoEnCurso}
              onClick={() => setConfirmarEstado(true)}
            >
              {usuario.activo ? <UserMinus size={15} /> : <UserCheck size={15} />}
              {usuario.activo ? 'Desactivar' : 'Reactivar'}
            </Button>
          </div>
        )}
      </div>

      {/* Grilla de 3 tarjetas: Perfil · Detalles de la cuenta · Permisos */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Tarjeta 1: Perfil */}
        <Card className="min-w-0 p-6 lg:col-span-3">
          <div className="flex items-center gap-2 text-slate-900">
            <UserRound size={17} className="text-slate-500 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight">Perfil</h2>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">Información del perfil del usuario</p>

          <div className="mt-5 flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className={cn(
                'flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold',
                usuario.activo
                  ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100'
                  : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200',
              )}
            >
              {iniciales(usuario.nombre, usuario.apellido)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{nombreCompleto}</p>
              <p className="truncate text-xs text-slate-500">{usuario.email}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {roles.length === 0 ? (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    Sin rol
                  </span>
                ) : (
                  roles.map((rol) => (
                    <span
                      key={rol}
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide',
                        claseBadgeRol(rol),
                      )}
                    >
                      {rol}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-sm">
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="text-slate-500">DNI</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatearDni(usuario.dni, 'Sin dato')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="text-slate-500">Teléfono</dt>
              <dd className="font-medium text-slate-900">{usuario.telefono || 'Sin dato'}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 py-3">
              <dt className="shrink-0 text-slate-500">Membresía</dt>
              <dd className="min-w-0 max-w-full text-right font-medium text-slate-900">
                {usuario.membresiaActiva ? (
                  <Badge
                    variant="success"
                    className="max-w-full"
                    title={`Socio · ${usuario.membresiaActiva.categoria}`}
                  >
                    <span className="truncate">
                      Socio · {usuario.membresiaActiva.categoria}
                    </span>
                  </Badge>
                ) : (
                  <span className="text-slate-400">No es socio</span>
                )}
              </dd>
            </div>
            {usuario.disciplinas && usuario.disciplinas.length > 0 && (
              <div className="py-3">
                <dt className="text-slate-500">Disciplinas a cargo</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {usuario.disciplinas.map((d) => (
                    <span
                      key={d.id}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {d.nombre}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        {/* Tarjeta 2: Detalles de la cuenta */}
        <Card className="p-6 lg:col-span-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Mail size={17} className="text-slate-500 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-tight">Detalles de la cuenta</h2>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">Estado y actividad de acceso</p>

          <dl className="mt-5 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between gap-3 py-3.5 first:pt-0">
              <dt className="text-slate-500">Estado</dt>
              <dd>
                <Badge variant={usuario.activo ? 'success' : 'danger'}>
                  {usuario.activo ? 'Activo' : 'Inactivo'}
                </Badge>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-slate-500">Verificación de email</dt>
              <dd>
                <Badge variant={pendienteVerificacion ? 'warning' : 'success'}>
                  {pendienteVerificacion ? 'Pendiente' : 'Verificado'}
                </Badge>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-slate-500">Fecha de alta</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatearFechaLarga(usuario.creadoEn)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5">
              <dt className="text-slate-500">Último acceso</dt>
              <dd
                className="font-semibold text-slate-900"
                title={usuario.ultimoLogin ? formatearFechaHora(usuario.ultimoLogin) : undefined}
              >
                {formatearTiempoRelativo(usuario.ultimoLogin)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3.5 last:pb-0">
              <dt className="text-slate-500">Última actualización</dt>
              <dd className="font-medium text-slate-700 tabular-nums">
                {formatearFechaLarga(usuario.actualizadoEn)}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Tarjeta 3: Permisos granulares */}
        <div className="lg:col-span-5">
          <PermisosPanel
            permisos={usuario.permisos}
            resumen={usuario.resumenPermisos}
            puedeGestionar={puedeGestionar}
            codigoPendiente={codigoPendiente}
            restableciendo={restablecerPermisos.isPending}
            onTogglePermiso={handleTogglePermiso}
            onRestablecer={() => restablecerPermisos.mutate()}
          />
        </div>
      </div>

      {/* Actividad reciente inalterable (últimos 5 eventos de auditoría) */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <History size={17} className="text-slate-500 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Actividad reciente</h2>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Últimos registros de auditoría vinculados a esta cuenta
            </p>
          </div>
          {usuario.actividadReciente.length > 0 && (
            <span className="text-xs font-medium text-slate-400">
              Mostrando últimos {usuario.actividadReciente.length}
            </span>
          )}
        </div>

        {usuario.actividadReciente.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Todavía no hay movimientos auditados registrados para esta cuenta.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {usuario.actividadReciente.map((evento) => (
              <li
                key={evento.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <Badge variant="secondary">{evento.accion}</Badge>
                  <span className="truncate text-slate-700">
                    {evento.detalle || 'Operación registrada sobre la cuenta'}
                  </span>
                  {evento.responsable && (
                    <span className="text-xs text-slate-400">
                      por {evento.responsable.nombre} {evento.responsable.apellido}
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {formatearFechaHora(evento.fechaHora)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Modal de edición reutilizado */}
      <UsuarioFormModal
        open={modalEditarAbierto}
        modo="editar"
        usuario={usuario}
        onClose={() => setModalEditarAbierto(false)}
        onSubmit={handleGuardarEdicion}
      />

      {/* Confirmación de desactivación / reactivación (sin window.confirm) */}
      <ConfirmDialog
        open={confirmarEstado}
        onCancel={() => setConfirmarEstado(false)}
        onConfirm={handleConfirmarCambioEstado}
        title={usuario.activo ? '¿Desactivar usuario?' : '¿Reactivar usuario?'}
        description={
          usuario.activo
            ? `${nombreCompleto} perderá el acceso al sistema de inmediato. Podrás volver a reactivarlo cuando lo necesites.`
            : `${nombreCompleto} volverá a tener acceso al sistema con sus roles y permisos configurados.`
        }
        confirmLabel={usuario.activo ? 'Desactivar' : 'Reactivar'}
        variant={usuario.activo ? 'danger' : 'success'}
        loading={cambioEstadoEnCurso}
      />
    </div>
  );
}
