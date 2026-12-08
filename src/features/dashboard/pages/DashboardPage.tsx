import {
  ArrowRight,
  ScrollText,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { RolNombre } from '@/features/auth/types';
import { tieneAcceso } from '@/features/auth/utils/permisos';
import { ROUTES } from '@/routes/paths';

interface ModuloInicio {
  titulo: string;
  descripcion: string;
  icon: typeof Users;
  ruta: string;
  tag: string;
  permiso: string;
  roles: RolNombre[];
}

const modulos: ModuloInicio[] = [
  {
    titulo: 'Socios',
    descripcion: 'Alta, edición, baja y consulta de socios del club.',
    icon: Users,
    ruta: ROUTES.socios,
    tag: 'Padrón activo',
    permiso: 'socios:ver',
    roles: ['ADMIN', 'COLABORADOR'],
  },
  {
    titulo: 'Usuarios',
    descripcion: 'Gestión de usuarios administrativos y sus roles.',
    icon: ShieldCheck,
    ruta: ROUTES.usuarios,
    tag: 'Seguridad & Roles',
    permiso: 'usuarios:ver',
    roles: ['ADMIN'],
  },
  {
    titulo: 'Auditoría',
    descripcion: 'Registro inalterable de todas las operaciones del sistema.',
    icon: ScrollText,
    ruta: ROUTES.auditoria,
    tag: 'Trazabilidad',
    permiso: 'auditoria:ver',
    roles: ['ADMIN'],
  },
  {
    titulo: 'Participantes',
    descripcion: 'Inscripciones de participantes a una o varias disciplinas y su documentación.',
    icon: UserPlus,
    ruta: ROUTES.participantes,
    tag: 'Disciplinas 2026',
    permiso: 'inscripciones:ver',
    roles: ['ADMIN', 'COLABORADOR', 'DELEGADO'],
  },
];

/**
 * Inicio del panel de gestión según el rol del usuario:
 * - ADMIN/COLABORADOR: panel de administración (ADMIN ve además las alertas de documentación).
 * - DELEGADO: alertas de documentación (US-26) y acceso a participantes.
 * - Socios y participantes (TASK-60): su inicio es Mi club.
 */
export function DashboardPage() {
  const { usuario } = useAuth();

  if (usuario?.roles.some((rol) => rol === 'ADMIN' || rol === 'COLABORADOR')) {
    return <PanelAdministracion />;
  }

  if (usuario?.roles.includes('DELEGADO')) {
    return <PanelDelegado />;
  }

  // TASK-60: el inicio de socios y participantes es Mi club.
  return <Navigate to={ROUTES.miClub} replace />;
}

function PanelAdministracion() {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const modulosVisibles = modulos.filter((modulo) =>
    tieneAcceso(usuario, {
      permisos: [modulo.permiso],
      rolesRespaldo: modulo.roles,
    }),
  );

  return (
    <div className="space-y-8">
      {/* Header institucional */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-600/15 mb-2">
            <Sparkles className="size-3" /> SocialClub · Panel de Gestión
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hola, {usuario?.nombre ?? usuario?.email}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Bienvenido al panel central de SocialClub. Consultá el estado de la gestión y accedé a los módulos principales.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.perfil)}>
            <User size={15} />
            Mi cuenta
          </Button>
        </div>
      </div>

      {/* Grid de módulos con estilo Apex */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Módulos del Sistema
          </h2>
          <span className="text-xs text-slate-400">
            {modulosVisibles.length}{' '}
            {modulosVisibles.length === 1 ? 'módulo disponible' : 'módulos disponibles'}
          </span>
        </div>

        {modulosVisibles.length === 0 ? (
          <Card className="p-6 text-sm text-slate-500">
            No tenés módulos principales habilitados para tu cuenta. Usá el menú lateral para acceder a tus secciones disponibles.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modulosVisibles.map(({ titulo, descripcion, icon: Icon, ruta, tag }) => (
            <Card
              key={titulo}
              onClick={() => ruta && navigate(ruta)}
              className="group relative cursor-pointer overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="mb-3 inline-flex rounded-xl bg-brand-50 p-2.5 text-brand-700 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Icon size={20} />
                </div>
                <Badge variant="outline" className="text-[11px] font-normal">
                  {tag}
                </Badge>
              </div>

              <h3 className="font-semibold text-slate-900 transition-colors group-hover:text-brand-600">
                {titulo}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 line-clamp-2">
                {descripcion}
              </p>

              <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-brand-700 opacity-80 group-hover:opacity-100">
                <span>Acceder</span>
                <ArrowRight className="size-3 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </Card>
          ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** US-26: Inicio del delegado, con las alertas de documentación al iniciar sesión. */
function PanelDelegado() {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-600/15 mb-2">
            <Sparkles className="size-3" /> SocialClub · Delegado
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hola, {usuario?.nombre ?? usuario?.email}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Revisá la documentación de los participantes antes de que se bloquee su inscripción.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.participantes)}>
          <UserPlus size={15} />
          Ver participantes
        </Button>
      </div>
    </div>
  );
}
