import type { ChangeEvent } from 'react';
import { FileText, Upload } from 'lucide-react';
import type { DocumentoRequeridoCatalogo } from '../types';
import { requiereVencimiento, type TipoDocumentacionDisciplina } from '@/features/disciplinas/types';

export interface DocumentoSolicitudValue {
  archivo: File | null;
  fechaVencimiento: string;
}

export type DocumentosSolicitudValues = Partial<
  Record<TipoDocumentacionDisciplina, DocumentoSolicitudValue>
>;

export function documentosConVencimientoInvalido(
  documentos: DocumentoRequeridoCatalogo[],
  valores: DocumentosSolicitudValues,
): DocumentoRequeridoCatalogo[] {
  const hoy = new Date();
  const hoyIso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(
    hoy.getDate(),
  ).padStart(2, '0')}`;

  return documentos.filter(({ tipoDocumento }) => {
    const fecha = valores[tipoDocumento]?.fechaVencimiento;
    return Boolean(fecha && fecha < hoyIso);
  });
}

interface Props {
  documentos: DocumentoRequeridoCatalogo[];
  valores: DocumentosSolicitudValues;
  onChange: (
    tipoDocumento: TipoDocumentacionDisciplina,
    cambio: Partial<DocumentoSolicitudValue>,
  ) => void;
}

export function DocumentacionSolicitudFields({ documentos, valores, onChange }: Props) {
  if (documentos.length === 0) {
    return (
      <p className="text-xs text-[var(--portal-text-muted,rgba(248,240,240,0.58))]">
        Esta disciplina no exige documentación obligatoria.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {documentos.map((documento) => {
        const valor = valores[documento.tipoDocumento] ?? {
          archivo: null,
          fechaVencimiento: '',
        };
        const necesitaVencimiento = requiereVencimiento(documento.tipoDocumento);

        return (
          <div
            key={documento.tipoDocumento}
            className="space-y-3 rounded-[3px] bg-[var(--portal-surface-1,#130c0e)] p-3"
            data-testid={`tarjeta-documento-${documento.tipoDocumento}`}
          >
            <div className="flex items-start gap-2">
              <FileText
                size={16}
                className="mt-0.5 shrink-0 text-[var(--portal-text-muted,rgba(248,240,240,0.58))]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[var(--portal-text-primary,#f3eceb)]">
                  {documento.nombre}
                </p>
                <p className="text-[11px] text-[var(--portal-text-muted,rgba(248,240,240,0.58))]">
                  {documento.plazoDiasTolerancia === 0
                    ? 'Requerido al inicio'
                    : `${documento.plazoDiasTolerancia} días de tolerancia`}
                </p>
              </div>
            </div>

            {necesitaVencimiento && (
              <label className="block text-xs font-medium text-[var(--portal-text-secondary,rgba(248,240,240,0.72))]">
                Fecha de vencimiento
                <input
                  type="date"
                  value={valor.fechaVencimiento}
                  onChange={(event) =>
                    onChange(documento.tipoDocumento, { fechaVencimiento: event.target.value })
                  }
                  className="mt-1 block h-10 w-full rounded-[3px] border border-[var(--portal-border-input,rgba(255,245,245,0.14))] bg-[var(--portal-input-bg,#0d0709)] px-3 text-sm text-[var(--portal-text-primary,#f3eceb)] focus:border-white/35 focus:outline-none focus:ring-2 focus:ring-white/10"
                  data-testid={`fecha-vencimiento-${documento.tipoDocumento}`}
                />
              </label>
            )}

            <div>
              <label
                htmlFor={`archivo-${documento.tipoDocumento}`}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[3px] border border-[var(--portal-border-subtle,rgba(255,245,245,0.08))] bg-[var(--portal-surface-2,#1c1215)] px-3 text-xs font-medium text-[var(--portal-text-primary,#f3eceb)] transition-colors hover:border-[var(--portal-border-hover,rgba(255,245,245,0.16))] hover:bg-white/[0.08]"
              >
                <Upload size={14} aria-hidden="true" />
                Elegir archivo
              </label>
              <input
                id={`archivo-${documento.tipoDocumento}`}
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  onChange(documento.tipoDocumento, {
                    archivo: event.target.files?.[0] ?? null,
                  })
                }
              />
              <p className="mt-1 text-[11px] text-[var(--portal-text-muted,rgba(248,240,240,0.58))]">
                {valor.archivo?.name ?? 'PDF o imagen'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
