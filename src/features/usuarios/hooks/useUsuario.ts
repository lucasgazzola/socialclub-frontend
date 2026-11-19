import { useQuery } from '@tanstack/react-query';
import { usuariosApi } from '../api/usuarios.api';
import { usuariosKeys } from './users.keys';

export function useUsuario(id: number, enabled = true) {
  return useQuery({
    queryKey: usuariosKeys.detail(id),
    queryFn: () => usuariosApi.getById(id),
    enabled: enabled && Number.isInteger(id) && id > 0,
  });
}
