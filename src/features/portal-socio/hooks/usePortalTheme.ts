import { useCallback, useEffect, useState } from 'react';
import { CLUB, type TemaPortal } from '@/config/club';

const STORAGE_KEY = 'socialclub:portal-tema';
const EVENT_NAME = 'socialclub:portal-tema-change';

function leerTemaInicial(): TemaPortal {
  if (typeof window === 'undefined') return CLUB.temaPorDefecto;
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  } catch {
    // Modo privado o storage restringido: usar valor del club.
  }
  return CLUB.temaPorDefecto;
}

function aplicarAtributoTema(tema: TemaPortal) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.portalTema = tema;
  }
}

/**
 * Maneja el tema claro/oscuro compartido entre Login, Registro, Asociarse y Portal de Socios.
 * Respeta el default institucional (`CLUB.temaPorDefecto`) y persiste la elección del usuario.
 */
export function usePortalTheme() {
  const [tema, setTemaState] = useState<TemaPortal>(() => {
    const inicial = leerTemaInicial();
    aplicarAtributoTema(inicial);
    return inicial;
  });

  useEffect(() => {
    aplicarAtributoTema(tema);
  }, [tema]);

  useEffect(() => {
    const alCambiarInterno = (event: Event) => {
      const detalle = (event as CustomEvent<TemaPortal>).detail;
      if (detalle === 'claro' || detalle === 'oscuro') {
        setTemaState(detalle);
      }
    };
    const alCambiarStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && (event.newValue === 'claro' || event.newValue === 'oscuro')) {
        setTemaState(event.newValue);
      }
    };
    window.addEventListener(EVENT_NAME, alCambiarInterno);
    window.addEventListener('storage', alCambiarStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, alCambiarInterno);
      window.removeEventListener('storage', alCambiarStorage);
    };
  }, []);

  const setTema = useCallback((nuevo: TemaPortal) => {
    setTemaState(nuevo);
    aplicarAtributoTema(nuevo);
    try {
      window.localStorage.setItem(STORAGE_KEY, nuevo);
    } catch {
      // Ignorar si localStorage no está disponible.
    }
    window.dispatchEvent(new CustomEvent<TemaPortal>(EVENT_NAME, { detail: nuevo }));
  }, []);

  const alternarTema = useCallback(() => {
    setTema(tema === 'claro' ? 'oscuro' : 'claro');
  }, [tema, setTema]);

  return { tema, esClaro: tema === 'claro', setTema, alternarTema };
}
