import { apiClient } from '@/lib/api/client';
import type { Paginated } from '@/types/api';
import type {
  Usuario,
  UsuarioDetalle,
  CreateUsuarioDto,
  UpdateUsuarioDto,
  GetUsuariosParams,
  PermisoCatalogo,
  ActualizarPermisosUsuarioDto,
  PermisosUsuarioRespuesta,
} from '../types';

export const usuariosApi = {
  async create(payload: CreateUsuarioDto): Promise<Usuario> {
    const { data } = await apiClient.post<Usuario>('/usuarios', payload);
    return data;
  },

  async list(params?: GetUsuariosParams): Promise<Paginated<Usuario>> {
    const { data } = await apiClient.get<Paginated<Usuario>>('/usuarios', {
      params: {
        ordenarPor: params?.ordenarPor,
        orden: params?.orden,
        busqueda: params?.busqueda?.trim() || undefined,
        rolId: params?.rolId || undefined,
        estado: params?.estado && params.estado !== 'todos' ? params.estado : undefined,
        pagina: params?.pagina,
        porPagina: params?.porPagina,
      },
    });
    return data;
  },

  async getById(id: number): Promise<UsuarioDetalle> {
    const { data } = await apiClient.get<UsuarioDetalle>(`/usuarios/${id}`);
    return data;
  },

  async update(id: number, payload: UpdateUsuarioDto): Promise<Usuario> {
    const { data } = await apiClient.patch<Usuario>(`/usuarios/${id}`, payload);
    return data;
  },

  async deactivate(id: number): Promise<Usuario> {
    const { data } = await apiClient.delete<Usuario>(`/usuarios/${id}`);
    return data;
  },

  async activate(id: number): Promise<Usuario> {
    const { data } = await apiClient.patch<Usuario>(`/usuarios/${id}/activar`);
    return data;
  },

  /** DT-54: manda un enlace nuevo a un usuario que todavía no verificó su email. */
  async reenviarVerificacion(id: number): Promise<{ mensaje: string }> {
    const { data } = await apiClient.post<{ mensaje: string }>(
      `/usuarios/${id}/reenviar-verificacion`,
    );
    return data;
  },

  /** Decisión 0011: catálogo canónico de permisos del sistema. */
  async listarCatalogoPermisos(): Promise<PermisoCatalogo[]> {
    const { data } = await apiClient.get<PermisoCatalogo[]>('/usuarios/permisos/catalogo');
    return data;
  },

  /** Decisión 0011: actualiza overrides de permisos efectivos de un usuario. */
  async actualizarPermisos(
    id: number,
    payload: ActualizarPermisosUsuarioDto,
  ): Promise<PermisosUsuarioRespuesta> {
    const { data } = await apiClient.patch<PermisosUsuarioRespuesta>(
      `/usuarios/${id}/permisos`,
      payload,
    );
    return data;
  },

  /** Decisión 0011: elimina overrides personalizados y vuelve a los permisos del rol. */
  async restablecerPermisos(id: number): Promise<PermisosUsuarioRespuesta> {
    const { data } = await apiClient.delete<PermisosUsuarioRespuesta>(`/usuarios/${id}/permisos`);
    return data;
  },
};
