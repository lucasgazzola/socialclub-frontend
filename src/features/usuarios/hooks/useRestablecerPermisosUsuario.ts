import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usuariosApi } from '../api/usuarios.api';
import type { UsuarioDetalle } from '../types';
import { usuariosKeys } from './users.keys';

export function useRestablecerPermisosUsuario(usuarioId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => usuariosApi.restablecerPermisos(usuarioId),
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
      toast.success('Permisos restablecidos a los valores del rol.');
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'No se pudieron restablecer los permisos.');
    },
  });
}
