import { useState } from 'react';
import { Eye, FileText, Plus } from 'lucide-react';
import type { View } from '@/shared/domain/types/navigation';
import type { Session } from '@/modules/clinica/domain/clinical';
import { canDocumentClinicalSession } from '@/modules/clinica/domain/clinical';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Dialog } from '@/shared/presentation/components/common/Dialog';
import { EmptyState, ErrorState, Skeleton } from '@/shared/presentation/components/common/StateViews';
import { StatusBadge } from '@/shared/presentation/components/common/StatusBadge';
import { reportStatusTone } from '@/shared/presentation/components/common/statusTone';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { ReportWorkspace } from './reports/ReportWorkspace';

const dateLabel = (session: Session) =>
  new Date(session.cita.fecha_hora_inicio).toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export function TerapeutaReportes({ go: _go }: { go: (v: View) => void }) {
  const sessions = useRemote(['report-sessions'], (signal) =>
    readAllPages((offset) => sessionsService.list({ limit: 100, offset }, signal), signal)
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newReportOpen, setNewReportOpen] = useState(false);
  const [candidate, setCandidate] = useState(0);
  const rows = sessions.data ?? [];
  const reports = rows.filter((session) => session.reporte_disponible);
  const eligible = rows.filter((session) => !session.reporte_disponible && canDocumentClinicalSession(session));

  // Prioriza la primera sesión redactable; los reportes guardados se abren si no quedan pendientes.
  const selected = rows.find((session) => session.id_sesion === selectedId) ?? eligible[0] ?? reports[0];
  const retrySessions = () => void sessions.refetch();
  const noReportTone = reportStatusTone(null, { reporteDisponible: false });

  return (
    <main className="therapist-reports-page w-full max-w-none px-4 py-5 pb-24 text-ak-text sm:px-6 sm:py-6 2xl:px-8">
      {sessions.isPending && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,2.15fr)]">
          <div className="space-y-4" role="status" aria-label="Cargando reportes">
            <Skeleton variant="block" height={240} />
            <Skeleton variant="block" height={300} />
          </div>
          <Skeleton variant="block" height={620} />
        </div>
      )}

      {sessions.error && (
        <ErrorState
          title="No se pudieron cargar las sesiones"
          description={sessions.error instanceof Error ? sessions.error.message : 'Vuelve a intentarlo para consultar los reportes.'}
          onRetry={retrySessions}
          retrying={sessions.isFetching}
        />
      )}

      {sessions.isSuccess && (
        <div className="grid grid-cols-1 gap-5 xl:h-[calc(100dvh-18rem)] xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,2.15fr)] xl:items-stretch 2xl:gap-6">
          <aside className="flex min-w-0 flex-col gap-4 xl:h-full xl:min-h-0" aria-label="Sesiones y reportes">
            <section className="flex min-h-0 max-h-[34dvh] flex-col rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-4 xl:max-h-[42%] xl:flex-1">
              <header className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <h2 className="text-ak-subtitle text-ak-text">Sesiones por redactar</h2>
                  <span className="tabular-nums rounded-ak-pill bg-ak-surface-sunken px-2.5 py-1 text-ak-micro text-ak-text-2">
                    {eligible.length}
                  </span>
                </div>
                {eligible.length > 0 && (
                  <Btn
                    variant="outline"
                    size="sm"
                    leadingIcon={<Plus size={16} aria-hidden="true" />}
                    onClick={() => {
                      setCandidate(eligible[0].id_sesion);
                      setNewReportOpen(true);
                    }}
                  >
                    Nuevo reporte
                  </Btn>
                )}
              </header>

              <div className="min-h-0 space-y-1 overflow-y-auto">
                {eligible.map((session) => {
                  const isSelected = selected?.id_sesion === session.id_sesion;
                  return (
                    <button
                      key={session.id_sesion}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(session.id_sesion)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 border-l-[3px] px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus ${isSelected ? 'border-ak-select-bar bg-ak-accent-soft text-ak-text' : 'border-transparent text-ak-text hover:bg-ak-surface-sunken'}`}
                    >
                      <span className="min-w-0">
                        <span className={`block truncate text-sm ${isSelected ? 'font-bold' : 'font-semibold'}`}>
                          Sesión #{session.id_sesion} · {session.cita.paciente_nombre}
                        </span>
                        <span className="mt-0.5 block truncate text-ak-small text-ak-text-2 tabular-nums">{dateLabel(session)}</span>
                      </span>
                      <StatusBadge tone={noReportTone.tone} size="sm">{noReportTone.label}</StatusBadge>
                    </button>
                  );
                })}
                {eligible.length === 0 && (
                  <p className="px-3 py-4 text-ak-body text-ak-text-2">No hay sesiones pendientes para redactar.</p>
                )}
              </div>
            </section>

            <section className="flex min-h-0 max-h-[34dvh] flex-col rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-4 xl:max-h-full xl:flex-1">
              <header className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-ak-border-subtle pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-ak-control bg-ak-surface-sunken text-ak-text-2">
                    <FileText size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-ak-subtitle text-ak-text">Reportes guardados</h2>
                    <p className="text-ak-small text-ak-text-2">Sesiones con informe registrado</p>
                  </div>
                </div>
                <span className="tabular-nums rounded-ak-pill bg-ak-surface-sunken px-2.5 py-1 text-ak-micro font-bold text-ak-text-2">
                  {reports.length}
                </span>
              </header>

              <div className="min-h-0 space-y-1 overflow-y-auto">
                {reports.map((session) => {
                  const isSelected = selected?.id_sesion === session.id_sesion;
                  return (
                    <button
                      key={session.id_sesion}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(session.id_sesion)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 border-l-[3px] px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus ${isSelected ? 'border-ak-select-bar bg-ak-accent-soft text-ak-text' : 'border-transparent text-ak-text hover:bg-ak-surface-sunken'}`}
                    >
                      <span className="min-w-0">
                        <span className={`block truncate text-sm ${isSelected ? 'font-bold' : 'font-semibold'}`}>
                          Reporte #{session.id_sesion} · {session.cita.paciente_nombre}
                        </span>
                        <span className="mt-0.5 block truncate text-ak-small text-ak-text-2 tabular-nums">{dateLabel(session)}</span>
                      </span>
                      <StatusBadge tone="neutral" size="sm">Guardado</StatusBadge>
                    </button>
                  );
                })}
                {reports.length === 0 && (
                  <p className="px-3 py-4 text-ak-body text-ak-text-2">No hay reportes guardados en tus sesiones autorizadas.</p>
                )}
              </div>
            </section>
          </aside>

          <section className="flex min-w-0 flex-col overflow-hidden rounded-ak-card border border-ak-border-subtle bg-ak-surface-card xl:h-full xl:min-h-0" aria-label="Editor del reporte">
            {selected ? (
              <ReportWorkspace
                key={selected.id_sesion}
                session={selected}
                previewAction={(
                  <Btn
                    variant="outline"
                    leadingIcon={<Eye size={16} aria-hidden="true" />}
                    disabled={!selected.reporte_disponible}
                    onClick={() => setPreviewOpen(true)}
                  >
                    Vista previa
                  </Btn>
                )}
              />
            ) : (
              <div className="flex min-h-[320px] flex-1 items-center justify-center p-5">
                <EmptyState
                  title="Selecciona una sesión clínica"
                  description="Los reportes quedan vinculados a sesiones reales autorizadas."
                  action={<Btn variant="outline" onClick={retrySessions}>Actualizar sesiones</Btn>}
                />
              </div>
            )}
          </section>
        </div>
      )}

      <Dialog
        open={newReportOpen && eligible.length > 0}
        onClose={() => setNewReportOpen(false)}
        title="Nuevo reporte"
        description="Selecciona una sesión iniciada o finalizada. El reporte se guarda al completar sus cuatro campos."
        size="md"
        footer={(
          <>
            <Btn variant="outline" onClick={() => setNewReportOpen(false)}>Cancelar</Btn>
            <Btn
              variant="primary"
              disabled={!eligible.some((session) => session.id_sesion === candidate)}
              onClick={() => {
                setSelectedId(candidate);
                setNewReportOpen(false);
              }}
            >
              <Plus size={16} aria-hidden="true" /> Crear reporte
            </Btn>
          </>
        )}
      >
        <label htmlFor="new-report-session" className="block space-y-2 text-ak-body font-bold text-ak-text">
          Sesión
          <select
            id="new-report-session"
            value={candidate}
            onChange={(event) => setCandidate(Number(event.target.value))}
            className="min-h-(--ak-hit) w-full rounded-ak-control border border-ak-border-strong bg-ak-surface-card px-4 py-3 text-base font-medium text-ak-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus"
          >
            <option value={0}>Selecciona una sesión</option>
            {eligible.map((session) => (
              <option key={session.id_sesion} value={session.id_sesion}>
                #{session.id_sesion} · {session.cita.paciente_nombre} · {dateLabel(session)}
              </option>
            ))}
          </select>
        </label>
      </Dialog>

      {selected && (
        <Dialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title="Vista previa del reporte"
          description={`Sesión #${selected.id_sesion}`}
          size="lg"
        >
          <ReportWorkspace key={selected.id_sesion} session={selected} readOnly />
        </Dialog>
      )}
    </main>
  );
}
