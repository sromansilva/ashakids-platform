import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { ClinicalReportEditor, emptyReport, reportLabels } from '@/shared/presentation/components/common/ClinicalReportEditor';
import { ReportDownload } from '@/shared/presentation/components/common/ReportDownload';
import { SessionPlan } from '@/shared/presentation/components/common/SessionPlan';
import { canDocumentClinicalSession } from '@/modules/clinica/domain/clinical';
import type { Session } from '@/modules/clinica/domain/clinical';
import type { ReportData } from '@/modules/clinica/domain/clinical';
import { useEffect, useState } from 'react';
import { User, Calendar, FileText, ClipboardList } from 'lucide-react';
import { sessionStatusLabel } from '@/shared/domain/statusLabels';

export function ReportWorkspace({ session, readOnly = false }: { session: Session; readOnly?: boolean }) {
  const report = useRemote(
    ['report', session.id_sesion],
    (signal) => sessionsService.report(session.id_sesion, signal),
    session.reporte_disponible
  );
  const [initialForm, setInitialForm] = useState<ReportData | null>(session.reporte_disponible ? null : emptyReport);
  const [planOpen, setPlanOpen] = useState(false);
  useEffect(() => {
    if (report.isSuccess && !report.error) setInitialForm((current) => current ?? report.data ?? emptyReport);
  }, [report.data, report.isSuccess, report.error]);
  const canEdit =
    !readOnly &&
    session.puede_editar !== false &&
    canDocumentClinicalSession(session);
  const canDownload = report.isSuccess && !report.error && !!report.data && !report.isFetching;
  const reportData = report.data;

  return (
    <div className="space-y-4 p-5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 2xl:grid-cols-4">
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-line bg-surface-2 px-4 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600"><User size={15} /></span>
          <div className="min-w-0"><p className="text-[10px] font-bold text-ink-2">Paciente</p><p className="break-words text-xs font-extrabold text-ink">{session.cita.paciente_nombre}</p></div>
        </div>
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-orange-200 bg-orange-50 px-4 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-600"><Calendar size={15} /></span>
          <div className="min-w-0"><p className="text-[10px] font-bold text-ink-2">Fecha</p><p className="break-words text-xs font-extrabold leading-snug text-ink">
            {new Date(session.cita.fecha_hora_inicio).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })}
          </p></div>
        </div>
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-line bg-surface-2 px-4 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600"><User size={15} /></span>
          <div className="min-w-0"><p className="text-[10px] font-bold text-ink-2">Terapeuta</p><p className="break-words text-xs font-extrabold text-ink">{session.cita.terapeuta_nombre}</p></div>
        </div>
        <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-teal-200 bg-teal-50 px-4 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-700"><FileText size={15} /></span>
          <div className="min-w-0"><p className="text-[10px] font-bold text-ink-2">Estado</p><p className="break-words text-xs font-extrabold text-ink">{sessionStatusLabel(session.estado_sesion)}</p></div>
        </div>
      </div>

      {session.reporte_disponible && (
        <RemoteFeedback pending={report.isPending} error={report.error} retry={() => void report.refetch()} />
      )}

      {canEdit && !report.error && initialForm && (
        <ClinicalReportEditor
          id={session.id_sesion}
          initial={initialForm}
          patientName={session.cita.paciente_nombre}
          patientId={session.cita.id_paciente}
          sessionType={session.cita.tipo_cita}
          twoColumns
          downloadAction={canDownload ? <ReportDownload sessionId={session.id_sesion} compact /> : undefined}
          planAction={(
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={planOpen}
              onClick={() => setPlanOpen((current) => !current)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-extrabold text-orange-700 transition-colors hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 cursor-pointer"
            >
              <ClipboardList size={14} />
              Plan de continuidad
            </button>
          )}
        />
      )}

      {!canEdit && reportData && !report.error && (
        <dl className="space-y-5">
          {Object.entries(reportLabels).map(([key, label]) => (
            <div key={key}>
              <dt className="mb-2 text-xs font-bold text-violet-600">{label}</dt>
              <dd className="text-sm whitespace-pre-wrap font-medium leading-relaxed text-ink-2">
                {reportData[key as keyof typeof reportLabels] || 'No registrado'}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {!canEdit && canDownload && <ReportDownload sessionId={session.id_sesion} compact />}

      {canEdit
        ? <SessionPlan session={session} modal open={planOpen} onClose={() => setPlanOpen(false)} />
        : <SessionPlan session={session} readOnly={readOnly} compact />}
    </div>
  );
}
