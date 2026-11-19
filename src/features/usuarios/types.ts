export interface Rol {
  id: number;
  nombre: string;
  descripcion?: string | null;
}

export type OrigenPermiso = 'ROL' | 'CONCEDIDO' | 'DENEGADO' | 'NINGUNO';

export interface PermisoCatalogo {
  id: number;
  codigo: string;
  nombre: string;
  modulo: string;
  descripcion: string | null;
  orden: number;
}

export interface PermisoUsuario {
  codigo: string;
  nombre: string;
  modulo: string;
  descripcion: string | null;
  concedido: boolean;
  origen: OrigenPermiso;
  heredadoDeRoles: string[];
}

export interface ResumenPermisos {
  total: number;
  concedidos: number;
  personalizados: number;
}

export interface PermisosUsuarioRespuesta {
  permisos: PermisoUsuario[];
  resumenPermisos: ResumenPermisos;
}

export interface MembresiaActivaResumen {
  id: number;
  categoria: string;
  fechaAlta: string;
}

export interface ResponsableAuditoriaResumen {
  id: number;
  email: string;
  nombre: string;
  apellido: string;
}

export interface ActividadAuditoriaResumen {
  id: number;
  accion: string;
  detalle: string | null;
  fechaHora: string;
  responsable: ResponsableAuditoriaResumen | null;
}

export interface Usuario {
  id: number;
  dni?: string | null;
  email: string;
  nombre: string;
  apellido: string;
  activo: boolean;
  /** DT-54: false mientras la persona no use el enlace del email (no puede iniciar sesión). */
  emailVerificado?: boolean;
  emailVerificadoEn?: string | null;
  ultimoLogin?: string | null;
  creadoEn: string;
  actualizadoEn?: string;
  roles: { rol: Rol }[];
  /** DT-42: disciplinas a cargo (solo delegados). */
  disciplinas?: { id: number; nombre: string }[];
}

/** Decisión 0011: respuesta enriquecida de GET /usuarios/:id para la vista de detalle. */
export interface UsuarioDetalle extends Usuario {
  telefono?: string | null;
  membresiaActiva?: MembresiaActivaResumen | null;
  permisos: PermisoUsuario[];
  resumenPermisos: ResumenPermisos;
  actividadReciente: ActividadAuditoriaResumen[];
}

export interface CambioPermisoDto {
  codigo: string;
  concedido: boolean;
}

export interface ActualizarPermisosUsuarioDto {
  cambios: CambioPermisoDto[];
}

export interface CreateUsuarioDto {
  dni: string;
  email: string;
  /** DT-54: el email escrito por segunda vez. */
  confirmarEmail: string;
  nombre: string;
  apellido: string;
  roles: string[];
  /** DT-42: disciplinas a cargo; solo para el rol DELEGADO. */
  disciplinasIds?: number[];
}

export interface UpdateUsuarioDto {
  dni?: string;
  email?: string;
  /** DT-54: solo si cambia el email. */
  confirmarEmail?: string;
  nombre?: string;
  apellido?: string;
  roles?: string[];
  disciplinasIds?: number[];
  activo?: boolean;
}

export type CriterioOrden = 'nombre' | 'dni' | 'email' | 'roles' | 'estado' | 'fecha';
export type SentidoOrden = 'asc' | 'desc';

export interface GetUsuariosParams {
  busqueda?: string;
  rolId?: number;
  estado?: 'todos' | 'activos' | 'inactivos';
  pagina?: number;
  porPagina?: number;
  ordenarPor?: CriterioOrden;
  orden?: SentidoOrden;
}
