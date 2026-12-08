import { useMemo, useState } from 'react';
import { Loader2, RotateCcw, Search, Shield } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import type { OrigenPermiso, PermisoUsuario, ResumenPermisos } from '../types';

export interface PermisosPanelProps {
  permisos: PermisoUsuario[];
  resumen: ResumenPermisos;
  puedeGestionar: boolean;
  codigoPendiente: string | null;
  restableciendo: boolean;
  onTogglePermiso: (permiso: PermisoUsuario) => void;
  onRestablecer: () => void;
}

function descripcionOrigen(permiso: PermisoUsuario): string {
  switch (permiso.origen) {
    case 'ROL':
      return `Heredado de ${permiso.heredadoDeRoles.join(', ')}`;
    case 'CONCEDIDO':
      return 'Concedido manualmente (override)';
    case 'DENEGADO':
      return `Denegado manualmente (anula ${permiso.heredadoDeRoles.join(', ')})`;
    case 'NINGUNO':
    default:
      return 'No incluido en sus roles';
  }
}

function indicadorOrigen(origen: OrigenPermiso): string | null {
  if (origen === 'CONCEDIDO') return 'bg-amber-300';
  if (origen === 'DENEGADO') return 'bg-rose-500';
  return null;
}

export function PermisosPanel({
  permisos,
  resumen,
  puedeGestionar,
  codigoPendiente,
  restableciendo,
  onTogglePermiso,
  onRestablecer,
}: PermisosPanelProps) {
  const [busqueda, setBusqueda] = useState('');
  const [confirmarReset, setConfirmarReset] = useState(false);

  const permisosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return permisos;
    return permisos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.modulo.toLowerCase().includes(q) ||
        p.codigo.toLowerCase().includes(q),
    );
  }, [permisos, busqueda]);

  const ocupado = codigoPendiente !== null || restableciendo;

  return (
    <>
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Shield size={17} className="text-slate-500 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight">Permisos</h2>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Accesos y capacidades efectivas de la cuenta
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600 tabular-nums">
              {resumen.concedidos}/{resumen.total}
            </span>
            {resumen.personalizados > 0 && (
              <Badge variant="brand">
                {resumen.personalizados}{' '}
                {resumen.personalizados === 1 ? 'personalizado' : 'personalizados'}
              </Badge>
            )}
          </div>
        </div>

        {/* Barra compacta de búsqueda + botón de restablecer */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar permisos o módulo…"
              aria-label="Filtrar permisos"
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 transition-colors focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          {puedeGestionar && resumen.personalizados > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={ocupado}
              onClick={() => setConfirmarReset(true)}
            >
              <RotateCcw size={13} className="shrink-0" />
              Restablecer a rol
            </Button>
          )}
        </div>

        {/* Grilla de 2 columnas estilo pills interactivas */}
        {permisosFiltrados.length === 0 ? (
          <p className="mt-5 py-6 text-center text-sm text-slate-500">
            No se encontraron permisos para «{busqueda}».
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {permisosFiltrados.map((permiso) => {
              const cargandoEste = codigoPendiente === permiso.codigo;
              const puntoOrigen = indicadorOrigen(permiso.origen);
              const tituloTooltip = [permiso.descripcion, descripcionOrigen(permiso)]
                .filter(Boolean)
                .join(' · ');

              return (
                <button
                  key={permiso.codigo}
                  type="button"
                  disabled={!puedeGestionar || ocupado}
                  aria-pressed={permiso.concedido}
                  title={tituloTooltip}
                  onClick={() => onTogglePermiso(permiso)}
                  className={cn(
                    'group relative flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-center text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
                    permiso.concedido
                      ? 'border-[#007507] bg-[#007507] text-white shadow-2xs hover:border-[#006106] hover:bg-[#006106]'
                      : permiso.origen === 'DENEGADO'
                        ? 'border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 hover:bg-rose-100/70'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
                    (!puedeGestionar || ocupado) && 'cursor-not-allowed opacity-70',
                    puedeGestionar && !ocupado && 'cursor-pointer active:scale-[0.99]',
                  )}
                >
                  {cargandoEste ? (
                    <Loader2 size={13} className="shrink-0 animate-spin" aria-hidden="true" />
                  ) : puntoOrigen ? (
                    <span
                      aria-hidden="true"
                      className={cn('h-1.5 w-1.5 shrink-0 rounded-full', puntoOrigen)}
                    />
                  ) : null}
                  <span className="truncate">{permiso.nombre}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Leyenda discreta de overrides */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#007507]" aria-hidden="true" />
              Habilitado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
              Concedido manual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
              Denegado manual
            </span>
          </div>
          {puedeGestionar && (
            <span className="text-slate-400">Hacé clic en un permiso para alternarlo</span>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmarReset}
        onCancel={() => setConfirmarReset(false)}
        onConfirm={() => {
          onRestablecer();
          setConfirmarReset(false);
        }}
        title="¿Restablecer permisos al rol?"
        description="Se eliminarán todas las excepciones manuales (concedidas y denegadas) y el usuario volverá a heredar exactamente los permisos definidos por sus roles."
        confirmLabel="Restablecer"
        variant="primary"
        loading={restableciendo}
      />
    </>
  );
}
