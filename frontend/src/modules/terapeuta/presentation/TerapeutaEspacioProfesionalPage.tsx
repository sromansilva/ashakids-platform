import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Video, Calendar, FileText, Clock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { sessionsService, appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { StateView, remoteErrorMessage } from '@/shared/presentation/components/common/StateView';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import type { View } from '@/shared/domain/types/navigation';
import type { Appointment, Session } from '@/modules/clinica/domain/clinical';

function formatLimaTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Lima' });
}

interface TerapeutaEspacioProfesionalPageProps {
  go?: (v: View) => void;
}

export function TerapeutaEspacioProfesionalPage({ go }: TerapeutaEspacioProfesionalPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const sessionsQuery = useQuery({
    queryKey: [user?.id_usuario, 'sessions'],
    queryFn: ({ signal }) => readAllPages((offset) => sessionsService.list({ limit: 50, offset }, signal), signal),
    enabled: !!user,
    refetchInterval: 5000,
  });

  const appointmentsQuery = useQuery({
    queryKey: [user?.id_usuario, 'appointments'],
    queryFn: ({ signal }) => readAllPages((offset) => appointmentsService.list({ limit: 50, offset }, signal), signal),
    enabled: !!user,
    refetchInterval: 5000,
  });

  const goTo = (view: View, path: string) => {
    if (go) {
      go(view);
    } else {
      navigate(path);
    }
  };

  // Buscar si hay una sesión activa en curso (hooks siempre incondicionales antes de returns tempranos)
  const sessions: Session[] = sessionsQuery.data ?? [];
  const appointments: Appointment[] = appointmentsQuery.data ?? [];

  const activeSession = sessions.find((s) => s.estado_sesion === 'EN_CURSO');
  const activeAppointment = appointments.find((a) => a.estado_sesion === 'EN_CURSO');

  const activeAppointmentId = activeSession
    ? (activeSession.cita?.id_reserva ?? activeSession.id_reserva)
    : activeAppointment?.id_reserva;

  const [trackedAppointmentId, setTrackedAppointmentId] = useState<number | null>(null);
  useEffect(() => {
    if (activeAppointmentId) {
      setTrackedAppointmentId(activeAppointmentId);
    }
  }, [activeAppointmentId]);

  const hasBothData = sessionsQuery.data !== undefined && appointmentsQuery.data !== undefined;
  const failedError = sessionsQuery.error ?? appointmentsQuery.error;
  const retryFailedQueries = () => {
    if (sessionsQuery.error) void sessionsQuery.refetch();
    if (appointmentsQuery.error) void appointmentsQuery.refetch();
  };

  if (failedError && !hasBothData) {
    return (
      <PageShell>
        <StateView
          variant="error"
          message={remoteErrorMessage(failedError, 'No se pudo cargar el espacio profesional. Intenta nuevamente.')}
          onRetry={retryFailedQueries}
        />
      </PageShell>
    );
  }

  if (
    sessionsQuery.isLoading ||
    appointmentsQuery.isLoading ||
    !hasBothData
  ) {
    return (
      <PageShell>
        <StateView variant="loading" text="Cargando espacio profesional…" />
      </PageShell>
    );
  }

  const displayAppointmentId = activeAppointmentId ?? trackedAppointmentId;
  const trackedSession = displayAppointmentId
    ? sessions.find((s) => (s.cita?.id_reserva ?? s.id_reserva) === displayAppointmentId)
    : undefined;
  const trackedAppointment = displayAppointmentId
    ? appointments.find((a) => a.id_reserva === displayAppointmentId)
    : undefined;
  const isFinalizedSession = trackedSession?.estado_sesion === 'FINALIZADA';

  // Filtrar citas de hoy para el terapeuta
  const todayLima = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const todayAppointments = appointments.filter((apt) => {
    const aptDate = apt.fecha_hora_inicio.slice(0, 10);
    return aptDate === todayLima && apt.estado_reserva !== 'CANCELADA';
  });

  // Si hay una sesión activa o recién finalizada, mostrar el espacio de trabajo
  if (displayAppointmentId && (activeAppointmentId || isFinalizedSession)) {
    const currentAppointment = activeSession?.cita ?? trackedSession?.cita ?? activeAppointment ?? trackedAppointment;
    const patientName = currentAppointment?.paciente_nombre ?? 'el paciente';
    const meetUrl = currentAppointment?.meet_url;
    const isVirtual = currentAppointment?.modalidad === 'VIRTUAL';

    return (
      <PageShell>
        <PageHeader
          title="Panel de sesión activa"
          meta={
            isFinalizedSession ? (
              <Bdg color="orange">Sesión finalizada</Bdg>
            ) : (
              <Bdg color="green">
                <span className="inline-block h-2 w-2 rounded-full bg-ok animate-pulse" /> Sesión en curso
              </Bdg>
            )
          }
          description={
            isFinalizedSession
              ? `Sesión con ${patientName} finalizada. Completa y firma el reporte.`
              : `Sesión con ${patientName}. Control de la atención, captura fonológica y reporte clínico.`
          }
          actions={
            <>
              {isFinalizedSession && (
                <>
                  <Btn variant="cta" onClick={() => goTo('terapeuta/reportes', '/terapeuta/reportes')}>
                    <FileText size={16} /> Ir al editor de reportes <ArrowRight size={15} />
                  </Btn>
                  <Btn variant="outline" onClick={() => setTrackedAppointmentId(null)}>
                    Volver al inicio
                  </Btn>
                </>
              )}
              {!isFinalizedSession && isVirtual && isMeetingUrl(meetUrl) && (
                <a
                  href={meetUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-teal-500 px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-teal-600 asha-press asha-press-teal"
                >
                  <Video size={16} /> Abrir Google Meet
                </a>
              )}
            </>
          }
        />

        <RemoteFeedback error={failedError} retry={retryFailedQueries} />

        <SessionActions
          appointmentId={displayAppointmentId}
          activeSessionPanel
          layout="wide"
          onGoToReports={() => goTo('terapeuta/reportes', '/terapeuta/reportes')}
        />
      </PageShell>
    );
  }

  // En caso de no haber sesión activa (o estar finalizada), mostrar anuncio
  return (
    <PageShell>
      <PageHeader
        title="No tienes una reunión activa en este momento"
        meta={<Bdg color="violet"><Video size={13} /> En espera</Bdg>}
        description="El espacio profesional se abre cuando inicias una cita programada. Google Meet se abrirá en otra pestaña."
        actions={
          <>
            <Btn variant="cta" onClick={() => goTo('terapeuta/agenda', '/terapeuta/agenda')}>
              <Calendar size={16} /> Ir a mi agenda para iniciar sesión <ArrowRight size={15} />
            </Btn>
            <Btn variant="secondary" onClick={() => goTo('terapeuta/reportes', '/terapeuta/reportes')}>
              <FileText size={16} /> Ver historial de reportes
            </Btn>
          </>
        }
      />

      <RemoteFeedback error={failedError} retry={retryFailedQueries} />

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:items-start">
        <Crd className="space-y-5 p-6">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <img
              src="/illustrations/calendar-in-progress.png"
              alt="Sin reunión activa"
              className="h-28 w-28 shrink-0 object-contain"
            />
            <p className="max-w-[75ch] text-sm leading-relaxed text-ink-2">
              Cuando inicies una cita desde tu agenda, aquí aparecerán el control de asistencia, la captura fonológica opcional con consentimiento vigente y el editor del reporte clínico.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 p-4">
              <p className="text-xs font-extrabold text-violet-600">Paso 1</p>
              <p className="mt-1 text-xs font-extrabold text-ink">Revisa tu agenda</p>
              <p className="mt-0.5 text-xs text-ink-2">Consulta tus citas confirmadas para hoy.</p>
            </div>
            <div className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-4">
              <p className="text-xs font-extrabold text-orange-600">Paso 2</p>
              <p className="mt-1 text-xs font-extrabold text-ink">Inicia la sesión</p>
              <p className="mt-0.5 text-xs text-ink-2">Abre la cita en la agenda y pulsa Iniciar.</p>
            </div>
            <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 p-4">
              <p className="text-xs font-extrabold text-violet-600">Paso 3</p>
              <p className="mt-1 text-xs font-extrabold text-ink">Registra el reporte</p>
              <p className="mt-0.5 text-xs text-ink-2">El panel clínico aparecerá mientras dure la sesión.</p>
            </div>
          </div>
        </Crd>

        <Crd className="space-y-3 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-1.5 text-base font-semibold text-ink">
              <Clock size={16} className="text-violet-600" /> Citas programadas para hoy ({todayAppointments.length})
            </h2>
            <span className="text-xs font-bold text-ink-3">Hora de Lima</span>
          </div>
          {todayAppointments.length === 0 ? (
            <p className="text-sm text-ink-2">No tienes citas programadas para hoy.</p>
          ) : (
            <ul className="space-y-2">
              {todayAppointments.map((apt) => {
                const start = formatLimaTime(apt.fecha_hora_inicio);
                const end = formatLimaTime(apt.fecha_hora_fin);
                const isCompleted = apt.estado_reserva === 'COMPLETADA' || apt.estado_sesion === 'FINALIZADA';
                return (
                  <li
                    key={apt.id_reserva}
                    className="flex flex-col gap-2 rounded-2xl border-2 border-line bg-surface-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-extrabold text-ink">{apt.paciente_nombre}</span>
                        {isCompleted && <Bdg color="violet">Finalizada</Bdg>}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-2">
                        {start && end ? `${start} - ${end}` : 'Horario programado'} · {apt.modalidad === 'VIRTUAL' ? 'Virtual (Meet)' : 'Presencial'}
                      </p>
                    </div>
                    <Btn
                      size="sm"
                      onClick={() => goTo('terapeuta/agenda', '/terapeuta/agenda')}
                      className="self-start sm:self-auto"
                    >
                      <Calendar size={13} /> {isCompleted ? 'Ver en agenda' : 'Abrir cita'}
                    </Btn>
                  </li>
                );
              })}
            </ul>
          )}
        </Crd>
      </div>
    </PageShell>
  );
}
