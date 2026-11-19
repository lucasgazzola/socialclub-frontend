import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usuariosApi } from '../api/usuarios.api';
import type { ActualizarPermisosUsuarioDto, UsuarioDetalle } from '../types';
import { usuariosKeys } from './users.keys';

export function useActualizarPermisosUsuario(usuarioId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ActualizarPermisosUsuarioDto) =>
      usuariosApi.actualizarPermisos(usuarioId, payload),
    onSuccess: (respuesta) => {
      queryClient.setQueryData<UsuarioDetalle>(usuariosKeys.detail(usuarioId), (prev) =>
        prev
          ? {
              ...prev,
              permisos: respuesta.permisos,
              resumenPermisos: respuesta.resumenPermisos,
            }
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey: usuariosKeys.detail(usuarioId) });
      toast.success('Permisos actualizados correctamente.');
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : 'No se pudieron actualizar los permisos del usuario.',
      );
    },
  });
}
