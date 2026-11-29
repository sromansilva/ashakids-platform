import { useEffect, useState, type ReactNode } from 'react';
import { ClipboardList } from 'lucide-react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { ClinicalReportEditor, emptyReport, reportLabels } from '@/shared/presentation/components/common/ClinicalReportEditor';
import { ReportDownload } from '@/shared/presentation/components/common/ReportDownload';
import { SessionPlan } from '@/shared/presentation/components/common/SessionPlan';
import { canDocumentClinicalSession } from '@/modules/clinica/domain/clinical';
import type { Session, ReportData } from '@/modules/clinica/domain/clinical';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { EmptyState, ErrorState, Skeleton } from '@/shared/presentation/components/common/StateViews';
import { StatusBadge } from '@/shared/presentation/components/common/StatusBadge';
import { reportStatusTone } from '@/shared/presentation/components/common/statusTone';
import { sessionStatusLabel } from '@/shared/domain/statusLabels';

function sessionDateLabel(session: Session) {
  return new Date(session.cita.fecha_hora_inicio).toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function ReportWorkspace({ session, readOnly = false, previewAction }: {
  session: Session;
  readOnly?: boolean;
  previewAction?: ReactNode;
}) {
  const report = useRemote(
    ['report', session.id_sesion],
    (signal) => sessionsService.report(session.id_sesion, signal),
    session.reporte_disponible,
  );
  const [initialForm, setInitialForm] = useState<ReportData | null>(session.reporte_disponible ? null : emptyReport);
  const [planOpen, setPlanOpen] = useState(false);

  useEffect(() => {
    if (report.isSuccess && !report.error) setInitialForm((current) => current ?? report.data ?? emptyReport);
  }, [report.data, report.isSuccess, report.error]);

  const canEdit = !readOnly && session.puede_editar !== false && canDocumentClinicalSession(session);
  const canDownload = report.isSuccess && !report.error && report.data?.estado_reporte === 'FIRMADO' && !report.isFetching;
  const reportTone = report.data
    ? reportStatusTone(report.data.estado_reporte)
    : session.reporte_disponible && report.error
      ? { tone: 'neutral' as const, label: 'Estado no disponible' }
      : session.reporte_disponible
        ? { tone: 'info' as const, label: 'Cargando reporte' }
        : reportStatusTone(null, { reporteDisponible: false });
  const reportStatusLabel = reportTone.label === 'Borrador' ? 'Pendiente de firma' : reportTone.label;
  const retryReport = () => void report.refetch();
  const workspaceSurface = readOnly ? 'gap-4' : 'h-full min-h-0 gap-0';

  return (
    <div className={`flex min-h-0 flex-col ${workspaceSurface}`}>
      {!readOnly && (
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-ak-border-subtle bg-ak-surface-card px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-ak-subtitle text-ak-text">
              {session.cita.paciente_nombre}
            </h2>
            <p className="mt-1 truncate text-ak-small text-ak-text-2 tabular-nums">
              Sesión #{session.id_sesion} · {sessionDateLabel(session)} · {session.cita.terapeuta_nombre} · Sesión {sessionStatusLabel(session.estado_sesion).toLowerCase()}
            </p>
          </div>
          <StatusBadge tone={reportTone.tone}>{reportStatusLabel}</StatusBadge>
        </header>
      )}

      <div className={readOnly ? 'space-y-4 p-5' : canEdit ? 'min-h-0 flex-1 overflow-hidden px-4 py-4' : 'min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-28'}>
        {session.reporte_disponible && report.isPending && (
          <div className="space-y-4" role="status" aria-label="Cargando reporte">
            <Skeleton variant="line" width="52%" />
            <Skeleton variant="block" height={120} />
            <Skeleton variant="block" height={120} />
          </div>
        )}

        {session.reporte_disponible && report.error && (
          <ErrorState
            title="No se pudo cargar el reporte"
            description={report.error instanceof Error ? report.error.message : 'Vuelve a intentarlo para consultar el reporte guardado.'}
            onRetry={retryReport}
            retrying={report.isFetching}
          />
        )}

        {canEdit && !report.error && initialForm && (
          <ClinicalReportEditor
            id={session.id_sesion}
            initial={initialForm}
            patientName={session.cita.paciente_nombre}
            patientId={session.cita.id_paciente}
            sessionType={session.cita.tipo_cita}
            twoColumns
            previewAction={previewAction}
            downloadAction={canDownload ? <ReportDownload sessionId={session.id_sesion} compact /> : undefined}
            planAction={(
              <Btn
                variant="outline"
                size="sm"
                leadingIcon={<ClipboardList size={16} aria-hidden="true" />}
                aria-label="Plan de continuidad"
                aria-expanded={planOpen}
                onClick={() => setPlanOpen((current) => !current)}
              >
                Plan de continuidad
              </Btn>
            )}
          />
        )}

        {!canEdit && report.data && !report.error && (
          <dl className="space-y-5">
            {Object.entries(reportLabels).map(([key, label]) => (
              <div key={key}>
                <dt className="mb-2 text-ak-small font-bold text-ak-text-2">{label}</dt>
                <dd className="max-w-[72ch] whitespace-pre-wrap text-ak-body-read text-ak-text">
                  {report.data?.[key as keyof typeof reportLabels] || 'No registrado'}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {!canEdit && !report.data && !report.error && !report.isPending && (
          <EmptyState
            title="Todavía no hay un reporte guardado"
            description="Esta sesión no tiene un informe disponible para consultar."
          />
        )}

        {!canEdit && canDownload && !readOnly && (
          <footer className="sticky bottom-0 z-(--ak-z-sticky) mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ak-border-subtle bg-ak-surface-card px-4 py-3 pr-28 shadow-ak-1">
            <StatusBadge tone={reportStatusTone(report.data?.estado_reporte).tone}>Firmado</StatusBadge>
            <ReportDownload sessionId={session.id_sesion} compact />
          </footer>
        )}
      </div>

      {canEdit
        ? <SessionPlan session={session} modal open={planOpen} onClose={() => setPlanOpen(false)} />
        : <SessionPlan session={session} readOnly={readOnly} compact />}
    </div>
  );
}
