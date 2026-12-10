import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui';
import {
  FORMATOS_IMAGEN_ESPACIO_ACEPTADOS,
  MAX_MB_IMAGEN_ESPACIO,
  resolverImagenEspacioUrl,
} from '../utils/imagenEspacio';

interface EspacioImagenFieldProps {
  /** URL actual (remota, `/espacios/...` o `blob:...` de vista previa local). */
  imagenUrl?: string | null;
  nombreEspacio?: string;
  cargando?: boolean;
  deshabilitado?: boolean;
  onSeleccionarArchivo: (archivo: File) => void;
  onQuitarImagen?: () => void;
}

const TIPOS_VALIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Selector de imagen de portada para espacios físicos (alta y edición).
 * Muestra vista previa 16:10, valida formato (JPG/PNG/WebP) y tamaño (máx. 5 MB).
 */
export function EspacioImagenField({
  imagenUrl,
  nombreEspacio,
  cargando = false,
  deshabilitado = false,
  onSeleccionarArchivo,
  onQuitarImagen,
}: EspacioImagenFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const srcResuelto = resolverImagenEspacioUrl(imagenUrl);

  const handleCambioArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;

    if (!TIPOS_VALIDOS.has(archivo.type)) {
      setErrorLocal('Formato no permitido. Usá JPG, PNG o WebP.');
      return;
    }

    if (archivo.size > MAX_MB_IMAGEN_ESPACIO * 1024 * 1024) {
      setErrorLocal(`La imagen supera el máximo de ${MAX_MB_IMAGEN_ESPACIO} MB.`);
      return;
    }

    setErrorLocal(null);
    onSeleccionarArchivo(archivo);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="text-xs font-semibold text-slate-700">
          Imagen de portada <span className="font-normal text-slate-400">(opcional)</span>
        </span>
        <span className="text-[11px] text-slate-400">
          JPG, PNG o WebP · máx. {MAX_MB_IMAGEN_ESPACIO} MB
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={FORMATOS_IMAGEN_ESPACIO_ACEPTADOS}
        aria-label="Seleccionar imagen de portada"
        className="hidden"
        disabled={deshabilitado || cargando}
        onChange={handleCambioArchivo}
      />

      {srcResuelto ? (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-100">
              <img
                src={srcResuelto}
                alt={nombreEspacio ? `Portada de ${nombreEspacio}` : 'Vista previa del espacio'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-sm font-medium text-slate-800">
                {nombreEspacio || 'Imagen cargada'}
              </p>
              <p className="text-xs text-slate-500">
                Visible en catálogo y portal de socios
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={deshabilitado || cargando}
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={14} aria-hidden="true" />
              {cargando ? 'Subiendo…' : 'Cambiar'}
            </Button>
            {onQuitarImagen && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deshabilitado || cargando}
                onClick={onQuitarImagen}
                aria-label="Quitar imagen de portada"
              >
                <Trash2 size={14} aria-hidden="true" />
                Quitar
              </Button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={deshabilitado || cargando}
          onClick={() => inputRef.current?.click()}
          className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3.5 text-left transition-colors hover:border-slate-400 hover:bg-slate-100/70 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-xs ring-1 ring-slate-200">
            <ImagePlus size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-700">
              {cargando ? 'Subiendo imagen…' : 'Subir imagen de portada'}
            </p>
            <p className="text-xs text-slate-500">
              Se mostrará en las tarjetas del catálogo y del portal de socios
            </p>
          </div>
        </button>
      )}

      {errorLocal && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {errorLocal}
        </p>
      )}
    </div>
  );
}
