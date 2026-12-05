import { useEffect, useRef, useState } from "react";
import { useRemote, useWrite } from "@/shared/application/hooks/useRemoteData";
import { appointmentsService, sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useAuth } from "@/modules/auth/application/useAuth";
import type { ReportData } from "@/modules/clinica/domain/clinical";
import type { ReviewedArticulationResult } from "@/shared/application/articulationReportEntries";
import { ClinicalReportEditor, reportLabels as labels, emptyReport } from './ClinicalReportEditor';
import { Btn } from "./Btn";
import { Crd } from "./Crd";
import { RemoteFeedback } from "./RemoteFeedback";
import { ReportDownload } from "./ReportDownload";
import { VirtualMeeting } from "./VirtualMeeting";
import { SessionPlan } from "./SessionPlan";
import { SessionReview } from './SessionReview';
import { FamilyPhoneticCaptureWidget } from './FamilyPhoneticCaptureWidget';
import { FamilyConsentPrompt } from './FamilyConsentPrompt';
import { ActiveSessionOverview } from './ActiveSessionOverview';
import { SessionLaunchControls } from './SessionLaunchControls';
import { TherapistVoiceAIWidget } from './TherapistVoiceAIWidget';
import { FileText, ArrowRight, ChevronDown, Mic } from "lucide-react";
import { attendanceLabel, sessionStatusLabel } from '@/shared/domain/statusLabels';
import { canDocumentClinicalSession } from '@/modules/clinica/domain/clinical';
import { ApiError } from "@/core/api/client";

export function SessionActions({
  appointmentId,
  compact = false,
  layout = 'compact',
  onGoToReports,
  activeSessionPanel = false,
  showMeeting = true,
}: {
  appointmentId: number;
  compact?: boolean;
  layout?: 'wide' | 'compact';
  onGoToReports?: () => void;
  activeSessionPanel?: boolean;
  /** La vista familiar pinta la reunión por separado, arriba del todo. */
  showMeeting?: boolean;
}) {
  const [closing, setClosing] = useState<'ASISTIO' | 'NO_ASISTIO' | null>(null);
  const [showInPlaceEditor, setShowInPlaceEditor] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [justClosed, setJustClosed] = useState(false);
  const [phoneticAppend, setPhoneticAppend] = useState<{ seq: number; result: ReviewedArticulationResult } | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const planTriggerWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';
  const professional = isAdmin || role === 'TERAPEUTA';
  const wideLayout = layout === 'wide' && professional;
  const appointment = useRemote(['appointment', appointmentId], (s) => appointmentsService.get(appointmentId, s));
  const id = appointment.data?.id_sesion;
  const session = useRemote(['session', id], (s) => sessionsService.get(id!, s), !!id);
  const report = useRemote(['report', id], (s) => sessionsService.report(id!, s), !!id && !!session.data?.reporte_disponible);
  const create = useWrite(() => sessionsService.create(appointmentId));
  const close = useWrite((asistencia: 'ASISTIO' | 'NO_ASISTIO') => sessionsService.close(id!, asistencia), () => {
    setClosing(null);
    setJustClosed(true);
    setShowInPlaceEditor(true);
  });

  const s = appointment.error || session.error ? undefined : session.data;
  const busy = create.isPending || close.isPending;
  const refetchAppointment = appointment.refetch;
  const refetchSession = session.refetch;
  const ownsSession = role === 'TERAPEUTA' && s?.puede_editar !== false;
  const canEdit = ownsSession && !!s && canDocumentClinicalSession(s);
  const isReport404 = report.error instanceof ApiError && (report.error.status === 404 || report.error.message.includes('404'));

  // Al volver a la pestaña (p. ej. tras iniciar la reunión en otra) se refresca el estado.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
      void refetchAppointment();
      if (id) void refetchSession();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [id, refetchAppointment, refetchSession]);

  // En el panel clínico la sesión se inicia desde otra pestaña: se consulta hasta verla en curso.
  const waitingForStart = activeSessionPanel && professional && s?.estado_sesion === 'PROGRAMADA';
  useEffect(() => {
    if (!waitingForStart) return;
    const timer = window.setInterval(() => void refetchSession(), 3000);
    return () => window.clearInterval(timer);
  }, [waitingForStart, refetchSession]);

  // Tras finalizar, lleva al editor del reporte.
  const finalized = justClosed && s?.estado_sesion === 'FINALIZADA';
  const signed = report.data?.estado_reporte === 'FIRMADO';
  useEffect(() => {
    if (!finalized) return;
    const node = reportRef.current;
    node?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    node?.focus({ preventScroll: true });
  }, [finalized]);

  const feedbackNode = (
    <RemoteFeedback
      pending={appointment.isPending || (!!id && session.isPending)}
      error={appointment.error || session.error || create.error || close.error}
      retry={() => {
        void appointment.refetch();
        if (id) void session.refetch();
      }}
    />
  );

  const sessionControlsNode = s && (
    <>
      <p className="text-sm font-bold text-ink">
        {professional ? `Sesión #${id}` : 'Atención'} · {sessionStatusLabel(s.estado_sesion)} · {attendanceLabel(s.asistencia)}
      </p>
      {role === 'PADRE' && s.estado_sesion === 'EN_CURSO' && (
        <FamilyPhoneticCaptureWidget
          sessionId={s.id_sesion}
          patientName={s.cita.paciente_nombre}
        />
      )}
      {professional && (
        <div className="flex flex-wrap gap-2.5">
          {ownsSession && s.estado_sesion === 'PROGRAMADA' && (
            <>
              {appointment.data && <SessionLaunchControls appointment={appointment.data} session={s} now={now} disabled={busy} panelMode={activeSessionPanel} />}
              <Btn
                variant="outline"
                disabled={busy || now < Date.parse(s.cita.fecha_hora_fin)}
                onClick={() => setClosing('NO_ASISTIO')}
              >
                Registrar inasistencia
              </Btn>
            </>
          )}
          {ownsSession && s.estado_sesion === 'EN_CURSO' && (
            <Btn disabled={busy} onClick={() => setClosing('ASISTIO')}>
              Finalizar sesión
            </Btn>
          )}
          <Btn variant="ghost" onClick={() => void session.refetch()}>
            {isAdmin ? 'Actualizar datos' : 'Actualizar estado'}
          </Btn>
        </div>
      )}

      {closing && s.estado_sesion !== 'FINALIZADA' && (
        <div className="space-y-3 rounded-2xl bg-violet-50 p-4" role="group" aria-label="Confirmar cierre clínico">
          <p className="font-bold">
            {closing === 'ASISTIO'
              ? '¿Finalizar la sesión y registrar asistencia?'
              : '¿Registrar inasistencia y cerrar esta sesión?'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Btn disabled={busy} onClick={() => void close.submit(closing)}>
              Confirmar cierre
            </Btn>
            <Btn variant="ghost" disabled={busy} onClick={() => setClosing(null)}>
              Continuar sesión
            </Btn>
          </div>
        </div>
      )}
    </>
  );

  const finalizedBanner = finalized && ownsSession && (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok/30 bg-ok-soft p-3 text-sm font-bold text-ok-ink">
      <span>
        {signed ? 'Sesión finalizada. El reporte ya está firmado; puedes preparar el plan.' : 'Sesión finalizada. Completa y firma el reporte.'}
      </span>
      {!signed && onGoToReports && (
        <Btn variant="cta" size="sm" onClick={onGoToReports}>
          <FileText size={14} /> Ir al editor de reportes <ArrowRight size={14} />
        </Btn>
      )}
    </div>
  );

  const renderReadOnlyReport = () => {
    const reportData = report.data;
    if (reportData && !report.error) {
      return (
        <dl className="space-y-2">
          {Object.entries(labels).map(([key, label]) => (
            <div key={key}>
              <dt className="text-sm font-bold">{label}</dt>
              <dd className="whitespace-pre-wrap text-sm">
                {reportData[key as keyof ReportData] || 'No registrado'}
              </dd>
            </div>
          ))}
        </dl>
      );
    }
    if (role !== 'PADRE' && s && (!s.reporte_disponible || isReport404) && !report.isPending) {
      return <p className="py-1 text-sm text-ink-2">Todavía no hay un reporte guardado para esta sesión.</p>;
    }
    return null;
  };

  if (wideLayout) {
    const isConfirmedActiveVirtual =
      appointment.data?.modalidad === 'VIRTUAL' &&
      appointment.data.estado_reserva === 'CONFIRMADA' &&
      appointment.data.estado_sesion !== 'FINALIZADA' &&
      s?.estado_sesion !== 'FINALIZADA';
    const showVirtualBlock = !isAdmin && showMeeting && appointment.data && !appointment.error &&
      (professional ? isConfirmedActiveVirtual : appointment.data.modalidad === 'VIRTUAL' && appointment.data.estado_reserva !== 'CANCELADA');
    return (
      <section className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start">
        <div className="min-w-0 space-y-4">
          {feedbackNode}
          {activeSessionPanel && appointment.data && (
            <ActiveSessionOverview appointment={appointment.data} session={s} now={now} compact />
          )}
          {showVirtualBlock && (
            <Crd className="p-4">
              <VirtualMeeting
                key={appointmentId}
                appointment={appointment.data!}
                professional={professional}
                onRefresh={() => { void refetchAppointment(); if (id) void refetchSession(); }}
              />
            </Crd>
          )}
          {!isAdmin && !s && appointment.data && appointment.isSuccess && appointment.data.puede_editar !== false && (
            <Crd className="space-y-3 p-4">
              <p className="text-sm text-ink-3">Sin sesión registrada.</p>
              <SessionLaunchControls appointment={appointment.data} now={now} disabled={busy} panelMode={activeSessionPanel} />
            </Crd>
          )}
          {isAdmin && !s && appointment.data && appointment.isSuccess && (
            <Crd className="p-4">
              <p className="text-sm text-ink-3">Sin sesión registrada.</p>
            </Crd>
          )}
          {s && <Crd className="space-y-3 p-4">{sessionControlsNode}</Crd>}
          {s && s.estado_sesion === 'EN_CURSO' && !justClosed && canEdit && !signed && (
            <details className="asha-card group p-3">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-violet-50">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-violet-600"><Mic size={17} /></span>
                <span>
                  <span className="block text-sm font-extrabold text-ink">Evaluación fonológica opcional</span>
                  <span className="block text-xs text-ink-2">Transcripción tentativa con consentimiento y revisión del terapeuta</span>
                </span>
                <ChevronDown size={17} className="ml-auto shrink-0 text-violet-600 transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-3">
                <TherapistVoiceAIWidget
                  sessionId={id!}
                  patientId={s.cita.id_paciente}
                  patientName={s.cita.paciente_nombre}
                  onConfirmResult={(result) => setPhoneticAppend((prev) => ({ seq: (prev?.seq ?? 0) + 1, result }))}
                />
              </div>
            </details>
          )}
          {!isAdmin && s && (
            <>
              <Crd className="space-y-3 p-4">
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-ink">Plan de trabajo</h3>
                  <p className="text-xs leading-relaxed text-ink-2">
                    Abre el plan completo en una vista amplia para facilitar su lectura durante la sesión.
                  </p>
                </div>
                <div ref={planTriggerWrapperRef}>
                  <Btn
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-haspopup="dialog"
                    onClick={() => setPlanModalOpen(true)}
                  >
                    <FileText size={16} aria-hidden="true" />
                    Ver plan en vista amplia
                  </Btn>
                </div>
              </Crd>
              <SessionPlan
                session={s}
                modal
                open={planModalOpen}
                onClose={() => {
                  setPlanModalOpen(false);
                  window.requestAnimationFrame(() => {
                    planTriggerWrapperRef.current?.querySelector('button')?.focus();
                  });
                }}
              />
            </>
          )}
        </div>

        <div ref={reportRef} tabIndex={-1} className="min-w-0 space-y-4 outline-none xl:sticky xl:top-4 xl:max-h-[calc(100dvh-136px)] xl:overflow-y-auto">
          {finalizedBanner}
          <Crd className="space-y-4 p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Reporte clínico</h2>
            {s ? (
              <>
                {s.reporte_disponible && (
                  <RemoteFeedback pending={report.isPending} error={!canEdit && isReport404 ? null : report.error} retry={() => void report.refetch()} />
                )}
                {canEdit && (!s.reporte_disponible || (report.isSuccess && !report.error)) && (
                  <ClinicalReportEditor
                    key={id}
                    id={id!}
                    initial={report.data ?? emptyReport}
                    patientName={s.cita.paciente_nombre}
                    patientId={s.cita.id_paciente}
                    sessionType={s.cita.tipo_cita}
                    hidePhoneticWidget
                    externalPhoneticResult={phoneticAppend}
                    onSaved={() => { void refetchSession(); void report.refetch(); }}
                  />
                )}
                {!canEdit && renderReadOnlyReport()}
                {report.isSuccess && !report.isFetching && !!report.data && s.reporte_disponible && (
                  <ReportDownload key={`pdf-${id}`} sessionId={id!} />
                )}
              </>
            ) : (
              <p className="text-sm text-ink-2">
                {isAdmin
                  ? 'Todavía no hay una sesión ni un reporte guardado para esta cita.'
                  : 'Inicia la sesión en el panel izquierdo para redactar y firmar el reporte clínico.'}
              </p>
            )}
          </Crd>
        </div>
      </section>
    );
  }

  return (
    <section className={`${professional || s ? 'mt-4 border-t border-line pt-4' : 'mt-1'} ${compact ? 'session-actions--agenda' : 'space-y-3'}`}>
      {!compact && !activeSessionPanel && professional && <h3 className="font-display font-semibold text-ink">Sesión y reporte clínico</h3>}

      {compact ? <div className="session-actions__feedback">{feedbackNode}</div> : feedbackNode}

      <div className={compact ? `session-actions__workflow${s ? '' : ' session-actions__workflow--solo'}` : 'space-y-3'}>
        {activeSessionPanel && appointment.data && (
          <ActiveSessionOverview appointment={appointment.data} session={s} now={now} />
        )}
        {!isAdmin && showMeeting && appointment.data && !appointment.error && (
          <VirtualMeeting
            key={appointmentId}
            appointment={appointment.data}
            professional={professional}
            onRefresh={() => { void refetchAppointment(); if (id) void refetchSession(); }}
          />
        )}
        {role === 'PADRE' && appointment.data && s?.estado_sesion !== 'FINALIZADA' && (
          <FamilyConsentPrompt patientId={appointment.data.id_paciente} patientName={appointment.data.paciente_nombre} />
        )}

        {!isAdmin && professional && !s && appointment.data && appointment.isSuccess && appointment.data.puede_editar !== false && (
          <>
            <p className="text-sm text-ink-3">Sin sesión registrada.</p>
            <SessionLaunchControls appointment={appointment.data} now={now} disabled={busy} panelMode={activeSessionPanel} />
          </>
        )}

        {sessionControlsNode}
      </div>

      {finalizedBanner}

      {s && (
        <div ref={reportRef} tabIndex={-1} className={`${compact ? 'session-actions__clinical space-y-3 ' : 'space-y-3 '}outline-none`}>
          {s.reporte_disponible && (
            <RemoteFeedback pending={report.isPending} error={!canEdit && isReport404 ? null : report.error} retry={() => void report.refetch()} />
          )}

          {/* En modo compacto (Modal de Agenda) se muestra enlace rápido para no sobrecargar el popup */}
          {compact ? (
            canEdit && (
              <div className="space-y-3 rounded-3xl border-2 border-violet-200 bg-violet-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-black text-violet-800">Informe clínico de sesión</span>
                  <Btn
                    size="sm"
                    variant="outline"
                    onClick={() => setShowInPlaceEditor((prev) => !prev)}
                  >
                    {showInPlaceEditor ? 'Ocultar editor aquí' : 'Abrir editor aquí'}
                  </Btn>
                </div>
                <p className="text-xs font-medium leading-relaxed text-ink-2">
                  Permite obtener una transcripción tentativa con consentimiento vigente; el terapeuta la revisa antes de incorporarla al informe. Los indicadores de apoyo que acompañan al texto no tienen validación clínica ni diagnostican.
                </p>
                {onGoToReports && (
                  <Btn
                    size="sm"
                    variant="cta"
                    onClick={onGoToReports}
                    className="w-full sm:w-auto"
                  >
                    <FileText size={14} /> Ir al editor completo de reportes <ArrowRight size={14} />
                  </Btn>
                )}
                {showInPlaceEditor && (!s.reporte_disponible || (report.isSuccess && !report.error)) && (
                  <div className="border-t border-line pt-3">
                    <ClinicalReportEditor
                      key={id}
                      id={id!}
                      initial={report.data ?? emptyReport}
                      patientName={s.cita.paciente_nombre}
                      patientId={s.cita.id_paciente}
                      sessionType={s.cita.tipo_cita}
                      hidePhoneticWidget={s.estado_sesion !== 'EN_CURSO' || justClosed}
                    />
                  </div>
                )}
              </div>
            )
          ) : (
            canEdit &&
            (!s.reporte_disponible || (report.isSuccess && !report.error)) && (
              <ClinicalReportEditor
                key={id}
                id={id!}
                initial={report.data ?? emptyReport}
                patientName={s.cita.paciente_nombre}
                patientId={s.cita.id_paciente}
                sessionType={s.cita.tipo_cita}
                hidePhoneticWidget={s.estado_sesion !== 'EN_CURSO' || justClosed}
              />
            )
          )}

          {role === 'PADRE' && s.estado_sesion === 'FINALIZADA' && s.asistencia === 'ASISTIO' &&
            (!s.reporte_disponible || (!report.isPending && (isReport404 || report.isSuccess))) && !report.data && !report.error && (
            <p role="status" className="text-sm font-semibold text-ink-2">
              Tu terapeuta aún está preparando el reporte.
            </p>
          )}

          {!canEdit && renderReadOnlyReport()}

          {!isAdmin && <SessionPlan session={s} />}

          {role === 'PADRE' && s.estado_sesion === 'FINALIZADA' && s.asistencia === 'ASISTIO' && (
            <SessionReview key={s.id_sesion} id={s.id_sesion} therapist={s.cita.terapeuta_nombre} />
          )}

          {report.isSuccess && !report.isFetching && !!report.data && s.reporte_disponible && (
            <ReportDownload key={`pdf-${id}`} sessionId={id!} />
          )}
        </div>
      )}
    </section>
  );
}
