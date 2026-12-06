import { useEffect, useId, useRef, useState } from 'react';
import { Eye, Plus, X, FileText, ChevronRight, Mic, Search } from 'lucide-react';
import type { View } from '@/shared/domain/types/navigation';
import type { Session } from '@/modules/clinica/domain/clinical';
import { canDocumentClinicalSession } from '@/modules/clinica/domain/clinical';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { Inp } from '@/shared/presentation/components/common/Inp';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { SplitView } from '@/shared/presentation/components/common/SplitView';
import { StateView, remoteErrorMessage } from '@/shared/presentation/components/common/StateView';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { ReportWorkspace } from './reports/ReportWorkspace';

const normalizeSearchText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const dateLabel = (session: Session) =>
  new Date(session.cita.fecha_hora_inicio).toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(
    container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => {
    if (el.hasAttribute('disabled') || (el as HTMLButtonElement).disabled) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
  });

function useDialogFocusTrap(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    (initialFocusRef.current ?? dialogRef.current)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = getFocusableElements(dialog);
      if (focusable.length === 0) {
        event.preventDefault();
        (initialFocusRef.current ?? dialog).focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (!active || !focusable.includes(active as HTMLElement) || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || !focusable.includes(active as HTMLElement) || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [isOpen]);

  return { dialogRef, initialFocusRef };
}

export function TerapeutaReportes({ go: _go }: { go: (v: View) => void }) {
  const sessions = useRemote(['report-sessions'], (signal) =>
    readAllPages((offset) => sessionsService.list({ limit: 100, offset }, signal), signal)
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newReportOpen, setNewReportOpen] = useState(false);
  const [candidate, setCandidate] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | Session['estado_sesion']>('');
  const statusSelectId = useId();

  const rows = sessions.error ? [] : sessions.data ?? [];
  const allReports = rows.filter((s) => s.reporte_disponible);
  const allEligible = rows.filter(
    (s) => !s.reporte_disponible && canDocumentClinicalSession(s)
  );
  const normalizedQuery = normalizeSearchText(search);
  const hasFilters = normalizedQuery !== '' || statusFilter !== '';
  const matchesFilters = (session: Session) => {
    const matchesPatient =
      normalizedQuery === '' ||
      normalizeSearchText(session.cita.paciente_nombre).includes(normalizedQuery);
    const matchesStatus = statusFilter === '' || session.estado_sesion === statusFilter;
    return matchesPatient && matchesStatus;
  };
  const reports = allReports.filter(matchesFilters);
  const eligible = allEligible.filter(matchesFilters);
  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
  };

  // Auto-selecciona la primera sesión visible con reporte o elegible para que el detalle coincida con la lista filtrada
  const visibleSessions = [...reports, ...eligible];
  const selected =
    visibleSessions.find((s) => s.id_sesion === selectedId) ?? reports[0] ?? eligible[0];

  const newReportDialog = useDialogFocusTrap(newReportOpen, () => setNewReportOpen(false));
  const previewDialog = useDialogFocusTrap(previewOpen && Boolean(selected), () =>
    setPreviewOpen(false)
  );

  return (
    <div className="therapist-reports-page text-ink">
      <PageShell>
        <PageHeader
          title="Reportes"
          description="Redacta y consulta informes clínicos de tus sesiones."
          meta={
            <>
              <Bdg color="orange">
                {allEligible.length} {allEligible.length === 1 ? 'pendiente' : 'pendientes'}
              </Bdg>
              <Bdg color="violet">{allReports.length} guardados</Bdg>
            </>
          }
          actions={
            <Btn
              size="sm"
              variant="cta"
              onClick={() => setNewReportOpen(true)}
              disabled={sessions.isPending || !!sessions.error}
            >
              <Plus size={14} />
              Nuevo reporte
            </Btn>
          }
        />

      {sessions.isPending ? (
        <StateView variant="loading" text="Cargando sesiones y reportes…" />
      ) : sessions.error ? (
        <StateView
          variant="error"
          message={remoteErrorMessage(sessions.error, 'No se pudieron cargar las sesiones.')}
          onRetry={() => void sessions.refetch()}
        />
      ) : (
      <SplitView
        detailWidth="wide"
        detailLabel={selected ? `Reporte de sesión #${selected.id_sesion}` : 'Detalle del reporte'}
        list={
          <div className="flex flex-col gap-4">
            {(allEligible.length > 0 || allReports.length > 0) && (
              <Crd className="flex flex-col gap-3 p-4">
                <Inp
                  label="Buscar por paciente"
                  placeholder="Nombre del paciente…"
                  value={search}
                  onChange={setSearch}
                  icon={<Search size={16} aria-hidden="true" />}
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={statusSelectId} className="text-sm font-bold text-ink">
                    Estado de sesión
                  </label>
                  <select
                    id={statusSelectId}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as '' | Session['estado_sesion'])}
                    className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-all focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
                  >
                    <option value="">Todos los estados</option>
                    <option value="EN_CURSO">En curso</option>
                    <option value="FINALIZADA">Finalizada</option>
                    <option value="PROGRAMADA">Programada</option>
                  </select>
                </div>
              </Crd>
            )}

            {hasFilters && eligible.length === 0 && reports.length === 0 ? (
              <StateView
                variant="no-results"
                title="No hay resultados con estos filtros"
                description="Prueba con otro nombre de paciente o limpia los filtros."
                onClearFilters={clearFilters}
              />
            ) : (
              <>
                {/* Sesiones Listas para Redactar Reporte */}
                <Crd tone="orange" className="p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500" />
                      <h2 className="whitespace-nowrap font-display text-sm font-bold text-ink">Sesiones por redactar</h2>
                    </div>
                    <span className="whitespace-nowrap rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-extrabold text-orange-800">
                      {eligible.length} {eligible.length === 1 ? 'pendiente' : 'pendientes'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {eligible.map((s) => {
                      const isCur = (selected?.id_sesion ?? 0) === s.id_sesion;
                      return (
                        <button
                          type="button"
                          key={s.id_sesion}
                          onClick={() => setSelectedId(s.id_sesion)}
                          aria-current={isCur ? 'true' : undefined}
                          className={`group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2 ${
                            isCur
                              ? 'border-orange-400 bg-surface ring-2 ring-orange-200'
                              : 'border-line bg-surface hover:border-orange-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-ink">
                              Sesión #{s.id_sesion} — {s.cita.paciente_nombre}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="truncate text-xs text-ink-2">{dateLabel(s)}</span>
                              <span className="inline-flex shrink-0 items-center rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-extrabold text-orange-800">
                                Redactar ahora
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} className={isCur ? 'text-orange-600' : 'text-ink-4'} />
                        </button>
                      );
                    })}
                    {eligible.length === 0 && (
                      <StateView
                        variant="empty"
                        title="Sin sesiones pendientes"
                        description="No hay sesiones pendientes para redactar."
                      />
                    )}
                  </div>
                </Crd>

                {/* Saved Reports Card */}
                <Crd className="flex flex-col p-4">
                  <div className="mb-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-50"><FileText size={16} className="text-violet-600" /></span>
                      <div>
                        <h2 className="font-display text-sm font-bold text-ink">Reportes guardados</h2>
                        <p className="text-xs text-ink-3">Sesiones con informe registrado</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-800">
                      {reports.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {reports.map((s) => {
                      const isCur = (selected?.id_sesion ?? 0) === s.id_sesion;
                      return (
                        <button
                          type="button"
                          key={s.id_sesion}
                          onClick={() => setSelectedId(s.id_sesion)}
                          aria-current={isCur ? 'true' : undefined}
                          className={`flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2 ${
                            isCur
                              ? 'border-violet-600 bg-surface-2 ring-1 ring-violet-600'
                              : 'border-line bg-surface hover:border-violet-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-ink">
                              Reporte #{s.id_sesion} — {s.cita.paciente_nombre}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="truncate text-xs text-ink-2">{dateLabel(s)}</span>
                              <span className="inline-flex shrink-0 items-center rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-extrabold text-ok-ink">
                                Guardado
                              </span>
                            </div>
                          </div>
                          <ChevronRight size={16} className={isCur ? 'text-violet-600' : 'text-ink-4'} />
                        </button>
                      );
                    })}
                    {reports.length === 0 && (
                      <StateView
                        variant="empty"
                        title="Sin reportes guardados"
                        description="No hay reportes guardados en tus sesiones autorizadas."
                      />
                    )}
                  </div>
                </Crd>
              </>
            )}
          </div>
        }
        detail={
          <Crd className="flex min-w-0 flex-col overflow-hidden">
            {selected && !sessions.error ? (
              <div className="flex flex-col">
                {/* Editor Header */}
                <div className="flex flex-col items-start justify-between gap-3 border-b border-line bg-surface-2 px-5 py-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-bold text-ink-2">Sesión clínica · {selected.cita.paciente_nombre}</p>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-ink">
                      Reporte de sesión #{selected.id_sesion}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Btn
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewOpen(true)}
                      disabled={!selected.reporte_disponible}
                    >
                      <Eye size={14} className="text-orange-600" />
                      Vista previa
                    </Btn>
                  </div>
                </div>

                {/* Editor Body */}
                <ReportWorkspace key={selected.id_sesion} session={selected} />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center space-y-4 p-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-violet-200 bg-violet-100 text-violet-600">
                  <Mic size={28} />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">Selecciona una sesión clínica</h3>
                  <p className="mt-1 max-w-sm text-xs font-bold text-ink-2">
                    Los reportes y sus resultados se guardan únicamente en sesiones reales autorizadas. Inicia o finaliza una sesión desde la agenda para redactar su reporte.
                  </p>
                </div>
              </div>
            )}
          </Crd>
        }
      />
      )}

      {/* New Report Modal */}
      {newReportOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button
            className="absolute inset-0 bg-ink/45 backdrop-blur-sm cursor-pointer"
            onClick={() => setNewReportOpen(false)}
            aria-label="Cerrar"
          />
          <div
            ref={newReportDialog.dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-report-modal-title"
            tabIndex={-1}
            className="relative w-full max-w-lg asha-card p-6 sm:p-8 focus:outline-none"
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                ref={newReportDialog.initialFocusRef}
                id="new-report-modal-title"
                tabIndex={-1}
                className="font-display text-xl font-bold text-ink focus:outline-none"
              >
                Nuevo reporte
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setNewReportOpen(false)}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl cursor-pointer text-ink-2 hover:bg-violet-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300"
              >
                <X size={20} />
              </button>
            </div>
            <p className="my-2.5 text-xs text-ink-2">
              Selecciona una sesión iniciada o finalizada. El reporte solo se creará al guardar los cuatro campos.
            </p>
            <label className="block text-xs font-extrabold text-ink mt-4">
              Sesión
              <select
                value={candidate}
                onChange={(e) => setCandidate(Number(e.target.value))}
                className="mt-1.5 min-h-11 w-full rounded-2xl border-2 border-line bg-surface-2 px-4 py-3 text-xs font-bold text-ink focus:ring-4 focus:ring-violet-100 focus:border-violet-500"
              >
                <option value={0}>Selecciona una sesión</option>
                {allEligible.map((s) => (
                  <option key={s.id_sesion} value={s.id_sesion}>
                    #{s.id_sesion} · {s.cita.paciente_nombre} · {dateLabel(s)}
                  </option>
                ))}
              </select>
            </label>
            {!allEligible.length && (
              <p className="text-xs text-ink-2 mt-2">
                No hay sesiones elegibles sin reporte. Registra e inicia una sesión desde la agenda.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <Btn variant="outline" onClick={() => setNewReportOpen(false)}>
                Cancelar
              </Btn>
              <Btn
                variant="cta"
                disabled={!allEligible.some((s) => s.id_sesion === candidate)}
                onClick={() => {
                  const chosen = allEligible.find((s) => s.id_sesion === candidate);
                  if (chosen && !matchesFilters(chosen)) {
                    clearFilters();
                  }
                  setSelectedId(candidate);
                  setNewReportOpen(false);
                }}
              >
                <Plus size={14} /> Crear reporte
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewOpen && selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button
            className="absolute inset-0 bg-ink/45 backdrop-blur-sm cursor-pointer"
            onClick={() => setPreviewOpen(false)}
            aria-label="Cerrar vista previa"
          />
          <div
            ref={previewDialog.dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-report-modal-title"
            tabIndex={-1}
            className="relative max-h-[86vh] w-full max-w-2xl overflow-y-auto asha-card p-6 focus:outline-none"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface pb-4 mb-4">
              <h3
                ref={previewDialog.initialFocusRef}
                id="preview-report-modal-title"
                tabIndex={-1}
                className="font-display font-bold text-lg text-ink focus:outline-none"
              >
                Reporte de sesión #{selected.id_sesion}
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setPreviewOpen(false)}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl cursor-pointer text-ink-2 hover:bg-violet-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300"
              >
                <X size={20} />
              </button>
            </div>
            <ReportWorkspace session={selected} readOnly />
          </div>
        </div>
      )}
      </PageShell>
    </div>
  );
}
