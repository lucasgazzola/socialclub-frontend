import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import logoPng from '@/assets/Logo SocialClub 2.png';
import { CLUB } from '@/config/club';
import { cn } from '@/lib/utils/cn';

/**
 * Escudo / marca propia dentro del Portal de Socios (cero dependencia de @/components/ui).
 */
export function PortalBrandLogo({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        'relative flex shrink-0 select-none items-center justify-center',
        className,
      )}
    >
      <img
        src={logoPng}
        alt={`Escudo ${CLUB.nombre}`}
        className="h-full w-full object-contain drop-shadow-sm"
        loading="eager"
      />
    </div>
  );
}

/**
 * Indicador de carga propio del Portal de Socios.
 */
export function PortalSpinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Cargando"
      className={cn(
        'inline-block h-6 w-6 animate-spin rounded-full border-2 border-[var(--portal-border-subtle)] border-t-[var(--portal-accent-text)] motion-reduce:animate-none',
        className,
      )}
    />
  );
}

/**
 * Cabecera limpia de vista del Portal de Socios separada únicamente por espacio.
 */
export function PortalTitleBar({
  title,
  summary,
  actions,
}: {
  title: string;
  summary?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 pb-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--portal-text-primary)] sm:text-[26px]">
          {title}
        </h1>
        {summary && (
          <p className="mt-1 text-sm text-[var(--portal-text-secondary)]">{summary}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

interface PortalSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'pass' | 'muted';
}

/**
 * Superficie oscura definida por jerarquía de elevación y bordes blancos neutros sutiles (sin degradados ni bordes de color).
 */
export function PortalSurface({
  children,
  className,
  variant = 'default',
  ...props
}: PortalSurfaceProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] border border-[var(--portal-border-subtle)] shadow-[var(--portal-card-shadow)] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
        variant === 'muted' ? 'bg-[var(--portal-surface-2)]' : 'bg-[var(--portal-surface-1)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface PortalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export function PortalButton({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: PortalButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium select-none cursor-pointer',
        'transition-[transform,background-color,border-color,color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
        'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--portal-surface-0)]',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
        variant === 'primary' &&
          'border border-transparent bg-[var(--portal-accent)] text-white hover:bg-[var(--portal-accent-hover)]',
        variant === 'secondary' &&
          'border border-[var(--portal-border-input)] bg-transparent text-[var(--portal-text-primary)] hover:border-[var(--portal-border-hover)] hover:bg-[var(--portal-hover-bg)]',
        variant === 'ghost' &&
          'border border-transparent bg-transparent text-[var(--portal-text-secondary)] hover:bg-[var(--portal-hover-bg)] hover:text-[var(--portal-text-primary)]',
        variant === 'danger' &&
          'border border-rose-500/35 bg-[var(--portal-danger-bg)] text-[var(--portal-danger-text)] hover:border-rose-500/50 hover:bg-rose-600 hover:text-white',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Pestañas subrayadas minimalistas sin caja contenedora ni acento rojo.
 * Mantiene `role="tablist"`, `aria-selected` y navegación con teclado (flechas, Inicio/Fin).
 */
export function PortalSegmentedSwitch<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = tabs[nextIndex];
      onChange(targetTab.value);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-6 border-b border-[var(--portal-border-subtle)]"
    >
      {tabs.map((tab, index) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 pb-3 pt-1 text-sm font-medium cursor-pointer',
              'transition-[color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:rounded-[2px]',
              active
                ? 'border-[var(--portal-text-primary)] text-[var(--portal-text-primary)]'
                : 'border-transparent text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)]',
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="text-xs font-normal text-[var(--portal-text-muted)] tabular-nums">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type TagTone = 'active' | 'pending' | 'danger' | 'info' | 'membership' | 'neutral';

export function PortalTag({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: TagTone;
  /** @deprecated Los tags del portal ya no renderizan puntito decorativo. */
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const toneClasses: Record<TagTone, string> = {
    active: 'bg-[var(--portal-success-bg)] text-[var(--portal-success-text)] ring-1 ring-inset ring-emerald-500/20',
    pending: 'bg-[var(--portal-warning-bg)] text-[var(--portal-warning-text)] ring-1 ring-inset ring-amber-400/20',
    danger: 'bg-[var(--portal-danger-bg)] text-[var(--portal-danger-text)] ring-1 ring-inset ring-rose-500/25',
    info: 'bg-[var(--portal-info-bg)] text-[var(--portal-info-text)] ring-1 ring-inset ring-[var(--portal-border-subtle)]',
    membership: 'bg-[var(--portal-membership-bg)] text-[var(--portal-membership-text)] ring-1 ring-inset ring-[var(--portal-accent-text)]/25',
    neutral: 'bg-[var(--portal-neutral-bg)] text-[var(--portal-neutral-text)] ring-1 ring-inset ring-[var(--portal-border-subtle)]',
  };

  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-[var(--radius-tag)] px-2 text-[11px] font-medium leading-none tracking-[0.01em] whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

interface PortalInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

const MESES_CALENDARIO = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DIAS_SEMANA_CORTO = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${String(monthZeroBased + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoDate(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatDisplayDate(iso?: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month + 1).padStart(2, '0')}/${parsed.year}`;
}

function normalizeDateInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const arMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (arMatch) return `${arMatch[3]}-${arMatch[2]}-${arMatch[1]}`;
  return trimmed;
}

function hoyLocalIso(): string {
  const ahora = new Date();
  return toIsoDate(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

function isFechaEnRango(iso: string, min?: string, max?: string): boolean {
  if (min && iso < min) return false;
  if (max && iso > max) return false;
  return true;
}

function PortalDateField({
  id,
  label,
  error,
  hint,
  className,
  readOnly,
  disabled,
  value,
  defaultValue,
  onChange,
  name,
  min,
  max,
  placeholder,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}: PortalInputProps & { 'data-testid'?: string }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const dialogId = `${inputId}-calendario`;

  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(
    defaultValue !== undefined ? String(defaultValue) : '',
  );
  const currentIso = String(isControlled ? (value ?? '') : uncontrolledValue);
  const bloqueado = Boolean(disabled || readOnly);

  const [open, setOpen] = useState(false);
  const [{ viewYear, viewMonth }, setView] = useState(() => {
    const base = parseIsoDate(currentIso) ?? parseIsoDate(hoyLocalIso())!;
    return { viewYear: base.year, viewMonth: base.month };
  });

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        event.stopImmediatePropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape, true);
    };
  }, [open]);

  const minStr = min ? String(min) : undefined;
  const maxStr = max ? String(max) : undefined;
  const hoyIso = hoyLocalIso();

  const emitChange = (nextIso: string) => {
    if (!isControlled) {
      setUncontrolledValue(nextIso);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextIso, name: name ?? '' },
        currentTarget: { value: nextIso, name: name ?? '' },
      } as ChangeEvent<HTMLInputElement>;
      onChange(syntheticEvent);
    }
  };

  const openCalendar = () => {
    if (bloqueado) return;
    const base =
      parseIsoDate(currentIso) ?? parseIsoDate(minStr) ?? parseIsoDate(hoyIso)!;
    setView({ viewYear: base.year, viewMonth: base.month });
    setOpen(true);
  };

  const cambiarMes = (delta: number) => {
    setView((prev) => {
      const d = new Date(prev.viewYear, prev.viewMonth + delta, 1);
      return { viewYear: d.getFullYear(), viewMonth: d.getMonth() };
    });
  };

  const primerDiaSemana = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  // Grilla fija de 6 semanas (42 celdas) como el calendario nativo para que no cambie de alto al cambiar de mes
  const totalCeldas = 42;

  const celdas = Array.from({ length: totalCeldas }, (_, idx) => {
    const fecha = new Date(viewYear, viewMonth, idx - primerDiaSemana + 1);
    const year = fecha.getFullYear();
    const month = fecha.getMonth();
    const day = fecha.getDate();
    return {
      iso: toIsoDate(year, month, day),
      year,
      month,
      day,
      enMesActual: month === viewMonth && year === viewYear,
    };
  });

  return (
    <div className="space-y-1.5" ref={containerRef}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[var(--portal-text-secondary)]">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          name={name}
          type="text"
          readOnly
          disabled={disabled}
          aria-label={ariaLabel}
          data-testid={dataTestId}
          aria-haspopup={bloqueado ? undefined : 'dialog'}
          aria-expanded={bloqueado ? undefined : open}
          aria-controls={bloqueado ? undefined : dialogId}
          placeholder={placeholder ?? 'dd/mm/aaaa'}
          value={formatDisplayDate(currentIso)}
          onClick={() => {
            if (bloqueado) return;
            if (open) setOpen(false);
            else openCalendar();
          }}
          onKeyDown={(e) => {
            if (bloqueado) return;
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
              e.preventDefault();
              if (open) setOpen(false);
              else openCalendar();
            } else if ((e.key === 'Backspace' || e.key === 'Delete') && currentIso) {
              e.preventDefault();
              emitChange('');
            }
          }}
          onChange={(e) => {
            if (disabled) return;
            emitChange(normalizeDateInput(e.target.value));
          }}
          className={cn(
            'block h-10 w-full rounded-[var(--radius-control)] border bg-[var(--portal-input-bg)] pl-3 pr-9 text-sm tabular-nums text-[var(--portal-text-primary)] placeholder:text-[var(--portal-text-muted)]',
            'transition-[border-color,background-color,box-shadow] duration-150',
            'focus:outline-none focus:border-[var(--portal-accent)] focus:ring-2 focus:ring-[var(--portal-ring-focus)]',
            bloqueado
              ? 'cursor-not-allowed border-[var(--portal-border-subtle)] bg-[var(--portal-input-disabled-bg)] text-[var(--portal-text-muted)]'
              : error
                ? 'cursor-pointer border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
                : 'cursor-pointer border-[var(--portal-border-input)]',
            className,
          )}
        />
        <Calendar
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--portal-text-muted)]"
        />

        {open && !bloqueado && (
          <div
            id={dialogId}
            role="dialog"
            aria-label="Calendario"
            className="absolute left-0 top-[calc(100%+6px)] z-50 w-[272px] max-w-[calc(100vw-2rem)] rounded-[var(--radius-card)] border border-[var(--portal-border-hover)] bg-[var(--portal-surface-1)] p-3.5 text-[var(--portal-text-primary)] shadow-[0_18px_42px_-12px_rgba(0,0,0,0.88)]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => cambiarMes(-1)}
                className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] transition-colors hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)] cursor-pointer"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="text-xs font-semibold tracking-tight text-[var(--portal-text-primary)] tabular-nums">
                {MESES_CALENDARIO[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => cambiarMes(1)}
                className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] transition-colors hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)] cursor-pointer"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--portal-text-muted)]">
              {DIAS_SEMANA_CORTO.map((dia) => (
                <div key={dia} className="py-1">
                  {dia}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {celdas.map((celda) => {
                const seleccionado = currentIso === celda.iso;
                const esHoy = hoyIso === celda.iso;
                const habilitado = isFechaEnRango(celda.iso, minStr, maxStr);

                return (
                  <button
                    key={celda.iso}
                    type="button"
                    disabled={!habilitado}
                    aria-pressed={seleccionado}
                    aria-label={`${celda.day} de ${MESES_CALENDARIO[celda.month]} de ${celda.year}`}
                    onClick={() => {
                      emitChange(celda.iso);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex h-8 w-full items-center justify-center rounded-[var(--radius-control)] text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
                      seleccionado
                        ? 'border border-white/15 bg-[var(--portal-accent)] font-semibold text-white'
                        : !habilitado
                          ? 'cursor-not-allowed text-[var(--portal-text-muted)]/35 line-through'
                          : celda.enMesActual
                            ? cn(
                                'cursor-pointer font-medium text-[var(--portal-text-primary)] hover:bg-[var(--portal-surface-2)]',
                                esHoy && 'border border-[var(--portal-border-hover)]',
                              )
                            : 'cursor-pointer text-[var(--portal-text-muted)]/45 hover:bg-[var(--portal-surface-2)] hover:text-[var(--portal-text-secondary)]',
                    )}
                  >
                    {celda.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[var(--portal-border-subtle)] pt-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  emitChange('');
                  setOpen(false);
                }}
                className="rounded-[var(--radius-tag)] px-1.5 py-0.5 font-medium text-[var(--portal-text-secondary)] transition-colors hover:text-[var(--portal-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] cursor-pointer"
              >
                Limpiar
              </button>
              <button
                type="button"
                disabled={!isFechaEnRango(hoyIso, minStr, maxStr)}
                onClick={() => {
                  emitChange(hoyIso);
                  setOpen(false);
                }}
                className="rounded-[var(--radius-tag)] px-1.5 py-0.5 font-medium text-[var(--portal-accent-text)] transition-colors hover:text-[var(--portal-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-ring-focus)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                Hoy
              </button>
            </div>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-[var(--portal-danger-text)]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[var(--portal-text-muted)]">{hint}</p>}
    </div>
  );
}

export function PortalFieldInput({
  id,
  label,
  error,
  hint,
  className,
  readOnly,
  disabled,
  type,
  ...props
}: PortalInputProps) {
  if (type === 'date') {
    return (
      <PortalDateField
        id={id}
        label={label}
        error={error}
        hint={hint}
        className={className}
        readOnly={readOnly}
        disabled={disabled}
        {...props}
      />
    );
  }

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[var(--portal-text-secondary)]">
          {label}
        </label>
      )}
      <input
        id={id}
        type={type}
        readOnly={readOnly}
        disabled={disabled}
        className={cn(
          'block h-10 w-full rounded-[var(--radius-control)] border bg-[var(--portal-input-bg)] px-3 text-sm text-[var(--portal-text-primary)] placeholder:text-[var(--portal-text-muted)]',
          'transition-[border-color,background-color,box-shadow] duration-150',
          'focus:outline-none focus:border-[var(--portal-accent)] focus:ring-2 focus:ring-[var(--portal-ring-focus)]',
          disabled || readOnly
            ? 'cursor-not-allowed border-[var(--portal-border-subtle)] bg-[var(--portal-input-disabled-bg)] text-[var(--portal-text-muted)]'
            : error
              ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-[var(--portal-border-input)]',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-[var(--portal-danger-text)]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[var(--portal-text-muted)]">{hint}</p>}
    </div>
  );
}

interface PortalSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string | number; label: string }[];
  'data-testid'?: string;
}

export function PortalFieldSelect({
  id,
  label,
  error,
  hint,
  options,
  className,
  disabled,
  value,
  defaultValue,
  onChange,
  name,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}: PortalSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? `portal-select-${generatedId}`;
  const labelId = `${triggerId}-label`;
  const listboxId = `${triggerId}-listbox`;

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(
    String(defaultValue ?? options[0]?.value ?? ''),
  );
  const currentValue = isControlled ? String(value ?? '') : internalValue;

  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => String(opt.value) === currentValue),
  );
  const [highlightedIndex, setHighlightedIndex] = useState<number>(selectedIndex);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const selectedOption = options[selectedIndex] ?? options[0];

  const selectOption = (opt: { value: string | number; label: string }) => {
    const nextValue = String(opt.value);
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextValue, name: name ?? '' },
        currentTarget: { value: nextValue, name: name ?? '' },
      } as unknown as ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleToggle = () => {
    if (disabled || options.length === 0) return;
    setOpen((prev) => {
      if (!prev) {
        setHighlightedIndex(selectedIndex);
      }
      return !prev;
    });
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled || options.length === 0) return;

    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        setHighlightedIndex(selectedIndex);
        setOpen(true);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation?.();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % options.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      setHighlightedIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      setHighlightedIndex(options.length - 1);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const target = options[highlightedIndex];
      if (target) selectOption(target);
    }
  };

  return (
    <div className="space-y-1.5" ref={containerRef}>
      {label && (
        <label
          id={labelId}
          htmlFor={triggerId}
          className="block text-xs font-medium text-[var(--portal-text-secondary)]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? ariaLabel : undefined}
          aria-activedescendant={open ? `${listboxId}-opt-${highlightedIndex}` : undefined}
          data-testid={dataTestId}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center justify-between rounded-[var(--radius-control)] border bg-[var(--portal-input-bg)] pl-3 pr-9 text-left text-sm text-[var(--portal-text-primary)]',
            'transition-[border-color,background-color,box-shadow] duration-150',
            'focus:outline-none focus:border-[var(--portal-accent)] focus:ring-2 focus:ring-[var(--portal-ring-focus)]',
            disabled &&
              'cursor-not-allowed border-[var(--portal-border-subtle)] bg-[var(--portal-input-disabled-bg)] text-[var(--portal-text-muted)]',
            error
              ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-[var(--portal-border-input)]',
            className,
          )}
        >
          <span className="truncate">{selectedOption?.label ?? ''}</span>
        </button>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--portal-text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />

        {open && (
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={label ? labelId : undefined}
            aria-label={!label ? ariaLabel : undefined}
            className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-60 overflow-y-auto rounded-[var(--radius-card)] border border-[var(--portal-border-hover)] bg-[var(--portal-surface-1)] py-1 shadow-[0_16px_36px_-10px_rgba(0,0,0,0.85)]"
          >
            {options.map((opt, index) => {
              const isSelected = String(opt.value) === currentValue;
              const isHighlighted = index === highlightedIndex;
              return (
                <li
                  key={opt.value}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectOption(opt);
                  }}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors select-none',
                    isHighlighted
                      ? 'bg-[var(--portal-surface-2)] text-[var(--portal-text-primary)]'
                      : isSelected
                        ? 'text-[var(--portal-text-primary)]'
                        : 'text-[var(--portal-text-secondary)]',
                  )}
                >
                  <span className={cn('truncate', isSelected && 'font-medium')}>{opt.label}</span>
                  {isSelected && (
                    <Check
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-[var(--portal-text-secondary)]"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {error && <p className="text-xs text-[var(--portal-danger-text)]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[var(--portal-text-muted)]">{hint}</p>}
    </div>
  );
}

export function PortalEmptyState({
  icon,
  title,
  description,
  action,
  testId,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  testId?: string;
}) {
  return (
    <PortalSurface
      className="flex flex-col items-center justify-center px-6 py-8 text-center"
      variant="muted"
    >
      <div
        data-testid={testId}
        className="flex items-center justify-center text-[var(--portal-text-muted)]"
      >
        {icon}
      </div>
      <h2 className="mt-3 text-base font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-[var(--portal-text-secondary)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </PortalSurface>
  );
}

/**
 * Banda de resumen de 3 columnas compartida entre Cuota social y Cuota deportiva.
 */
export function PortalCuotasResumenBand({
  totalAdeudado,
  subtituloSaldo,
  porPagar,
  porPagarUnidad,
  terceraColumna,
}: {
  totalAdeudado: number;
  subtituloSaldo: ReactNode;
  porPagar: number;
  porPagarUnidad: string;
  terceraColumna: { label: string; valor: number; unidad: string };
}) {
  return (
    <PortalSurface variant="pass" className="relative overflow-hidden">
      <div className="grid grid-cols-1 divide-y divide-[var(--portal-border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="p-5 sm:p-6 lg:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--portal-text-muted)]">
            Saldo total adeudado
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[var(--portal-text-primary)] tabular-nums sm:text-4xl">
            ${totalAdeudado.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </p>
          <p className="mt-1.5 text-xs text-[var(--portal-text-secondary)]">{subtituloSaldo}</p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)]/50 lg:col-span-5">
          <div className="flex flex-col justify-center p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--portal-text-muted)]">
              Por pagar
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
              {porPagar}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--portal-text-muted)]">{porPagarUnidad}</p>
          </div>
          <div className="flex flex-col justify-center p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--portal-text-muted)]">
              {terceraColumna.label}
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[var(--portal-text-primary)] tabular-nums">
              {terceraColumna.valor}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--portal-text-muted)]">
              {terceraColumna.unidad}
            </p>
          </div>
        </div>
      </div>
    </PortalSurface>
  );
}

/**
 * Modal oscuro propio del Portal de Socios (sin reutilizar Modal ni ConfirmDialog de Admin).
 */
export function PortalModal({
  open,
  onClose,
  title,
  description,
  icon,
  size = 'md',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'portal-modal-panel relative max-h-[90vh] w-full overflow-y-auto rounded-[var(--radius-card)] border border-[var(--portal-border-hover)] bg-[var(--portal-surface-1)] text-[var(--portal-text-primary)] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85)]',
          widthClass,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--portal-border-subtle)] px-5 py-4">
          <div className="flex items-start gap-3">
            {icon && (
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--portal-surface-2)] text-[var(--portal-text-muted)]">
                {icon}
              </span>
            )}
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--portal-text-primary)]">
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-xs text-[var(--portal-text-secondary)]">{description}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--portal-border-subtle)] bg-[var(--portal-surface-2)] text-[var(--portal-text-secondary)] transition-colors hover:border-[var(--portal-border-hover)] hover:text-[var(--portal-text-primary)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/**
 * Diálogo de confirmación oscuro propio del Portal de Socios.
 */
export function PortalConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <PortalModal open={open} onClose={loading ? () => {} : onCancel} title={title} size="sm">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-[var(--portal-text-secondary)]">{description}</p>
        <div className="flex justify-end gap-2.5 border-t border-[var(--portal-border-subtle)] pt-4">
          <PortalButton variant="secondary" size="sm" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </PortalButton>
          <PortalButton
            variant={danger ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Procesando…' : confirmLabel}
          </PortalButton>
        </div>
      </div>
    </PortalModal>
  );
}

/**
 * Portada / miniatura de evento para tarjetas y modales del Portal de Socios.
 * Si no hay fotografía válida o falla la carga, muestra una lámina neutra elevada con el escudo del club.
 */
export function PortalEventoVisual({
  nombre,
  imageUrl,
  tempImageUrl,
  className,
  logoSize = 52,
}: {
  nombre: string;
  imageUrl?: string | null;
  tempImageUrl?: string | null;
  className?: string;
  logoSize?: number;
}) {
  const src = tempImageUrl || imageUrl || '';
  const esPlaceholder = !src || src.includes('favicon-blanco.png') || src.includes('favicon.png');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const mostrarFallback = esPlaceholder || failedSrc === src;

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-[var(--portal-surface-2)]',
        className,
      )}
    >
      {mostrarFallback ? (
        <div className="relative flex items-center justify-center p-4">
          <PortalBrandLogo size={logoSize} className="opacity-85" />
        </div>
      ) : (
        <img
          src={src}
          alt={nombre}
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105"
        />
      )}
    </div>
  );
}
