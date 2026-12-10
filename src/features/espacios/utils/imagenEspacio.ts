import { env } from '@/config/env';

/**
 * Resuelve la URL de la imagen de portada de un espacio físico:
 * - Si empieza con `/api/` (imagen subida al backend), la antepone con el origen del API.
 * - Si es una ruta pública del frontend (`/espacios/...`) o URL externa (`http(s)://`), la devuelve tal cual.
 */
export function resolverImagenEspacioUrl(imagenUrl?: string | null): string | null {
  const limpia = imagenUrl?.trim();
  if (!limpia) return null;
  if (limpia.startsWith('http://') || limpia.startsWith('https://') || limpia.startsWith('blob:')) {
    return limpia;
  }
  if (limpia.startsWith('/api/')) {
    const origenApi = env.apiUrl.replace(/\/api\/v\d+\/?$/, '');
    return `${origenApi}${limpia}`;
  }
  return limpia;
}

export const FORMATOS_IMAGEN_ESPACIO_ACEPTADOS = 'image/jpeg,image/png,image/webp';
export const MAX_MB_IMAGEN_ESPACIO = 5;
