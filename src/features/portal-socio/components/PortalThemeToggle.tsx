import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { usePortalTheme } from '../hooks/usePortalTheme';

interface PortalThemeToggleProps {
  /** Muestra etiqueta de texto junto al ícono (útil en sidebar o barras amplias). */
  conEtiqueta?: boolean;
  className?: string;
}

/**
 * Botón sobrio para alternar entre modo claro y oscuro en Login, Asociarse y Portal de Socios.
 */
export function PortalThemeToggle({ conEtiqueta = false, className }: PortalThemeToggleProps) {
  const { esClaro, alternarTema } = usePortalTheme();
  const label = esClaro ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro';

  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-1)] text-sm font-medium text-[var(--portal-text-secondary)] transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)]',
        conEtiqueta ? 'h-9 px-3' : 'h-9 w-9',
        className,
      )}
    >
      {esClaro ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
      {conEtiqueta && <span>{esClaro ? 'Modo oscuro' : 'Modo claro'}</span>}
    </button>
  );
}
