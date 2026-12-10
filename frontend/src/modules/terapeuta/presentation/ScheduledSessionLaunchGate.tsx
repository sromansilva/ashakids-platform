import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/modules/auth/application/useAuth';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';

type Destination = 'panel' | 'meet';

const SESSION_WAIT_ATTEMPTS = 8;
const SESSION_WAIT_INTERVAL_MS = 1000;
const TERMINAL_SESSION_STATES = new Set(['FINALIZADA', 'COMPLETADA', 'CANCELADA']);

export function ScheduledSessionLaunchGate() {
  const { appointmentId: rawId, destination: rawDestination } = useParams();
  const appointmentId = Number(rawId);
  const validId = Number.isInteger(appointmentId) && appointmentId > 0;
  const destination = rawDestination === 'panel' || rawDestination === 'meet' ? rawDestination as Destination : null;
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';
  const navigate = useNavigate();
  const appointment = useRemote(
    ['scheduled-session-launch', appointmentId, destination],
    (signal) => appointmentsService.get(appointmentId, signal),
    validId && destination !== null && !isAdmin,
  );
  const [now, setNow] = useState(Date.now);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [meetPending, setMeetPending] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const launchStarted = useRef(false);
  const mounted = useRef(true);
  const startMs = Date.parse(appointment.data?.fecha_hora_inicio ?? '');
  const endMs = Date.parse(appointment.data?.fecha_hora_fin ?? '');
  // No hay inicio automático: esta pestaña continúa solo cuando el terapeuta inicia la sesión de forma explícita.
  const ready = Number.isFinite(startMs) && appointment.data?.estado_sesion === 'EN_CURSO';
  const isPresencialMeet = destination === 'meet' && appointment.data?.modalidad === 'PRESENCIAL';
  const reservationStatus = appointment.data?.estado_reserva;
  const sessionStatus = appointment.data?.estado_sesion;
  const isReservationCancelled = reservationStatus === 'CANCELADA';
  const isReservationCompleted = reservationStatus === 'COMPLETADA';
  const isReservationUnconfirmed = Boolean(appointment.data) && !isReservationCancelled && !isReservationCompleted && reservationStatus !== 'CONFIRMADA';
  const isSessionTerminal = Boolean(sessionStatus && TERMINAL_SESSION_STATES.has(sessionStatus));
  const isTerminalState = isReservationCancelled || isReservationCompleted || isReservationUnconfirmed || isSessionTerminal;

  useEffect(() => {
    if (isAdmin) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isAdmin]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  // Mientras se espera, consulta el estado cada pocos segundos para detectar que la sesión ya inició.
  useEffect(() => {
    if (isAdmin || !validId || !destination || ready || isPresencialMeet || isTerminalState || launchStarted.current) return;
    const timer = window.setInterval(() => void appointment.refetch(), 5000);
    return () => window.clearInterval(timer);
  }, [appointment.refetch, destination, isAdmin, isPresencialMeet, isTerminalState, ready, validId]);

  useEffect(() => {
    if (isAdmin || !validId || !destination || !appointment.data || !ready || isPresencialMeet || isTerminalState || launchStarted.current) return;
    launchStarted.current = true;
    const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
    void (async () => {
      // La sesión puede estar todavía creándose desde la otra pestaña: reintenta unos segundos.
      let current = await appointmentsService.get(appointmentId);
      if (destination === 'panel') {
        for (let attempt = 0; !current.id_sesion && attempt < SESSION_WAIT_ATTEMPTS && mounted.current; attempt += 1) {
          await wait(SESSION_WAIT_INTERVAL_MS);
          current = await appointmentsService.get(appointmentId);
        }
      } else {
        for (let attempt = 0; attempt < SESSION_WAIT_ATTEMPTS && mounted.current; attempt += 1) {
          if (current.estado_reserva !== 'CONFIRMADA' || current.estado_sesion !== 'EN_CURSO') break;
          if (isMeetingUrl(current.meet_url)) break;
          await wait(SESSION_WAIT_INTERVAL_MS);
          current = await appointmentsService.get(appointmentId);
        }
      }
      if (!mounted.current) return;
      const running = current.estado_sesion === 'EN_CURSO';
      if (current.estado_reserva !== 'CONFIRMADA' || !running) {
        throw new Error('appointment-not-ready');
      }
      if (destination === 'meet') {
        if (!isMeetingUrl(current.meet_url)) {
          setMeetPending(true);
          return;
        }
        window.location.replace(current.meet_url!);
        return;
      }
      if (!Number.isInteger(current.id_sesion) || !current.id_sesion) throw new Error('session-not-ready');
      const path = `/terapeuta/sesion/${appointmentId}`;
      navigate(path, { replace: true });
    })().catch(() => {
      if (mounted.current) setLaunchError('La cita cambió o no está lista para iniciar. Vuelve a la agenda para revisar su estado.');
    });
  }, [appointment.data, appointmentId, destination, isAdmin, isPresencialMeet, isTerminalState, navigate, ready, retryCount, validId]);

  if (isAdmin) return <Navigate to="/admin/sesiones" replace />;

  const timeLabel = Number.isFinite(startMs)
    ? new Date(startMs).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Lima' })
    : null;
  const title = destination === 'meet' ? 'Google Meet' : 'Panel clínico';
  const agendaPath = '/terapeuta/agenda';

  if (!validId || !destination) {
    return <LaunchMessage title="No se pudo preparar la sesión" message="La cita o el destino de inicio no son válidos." agendaPath={agendaPath} />;
  }
  if (appointment.isPending) {
    return <LaunchMessage title="Preparando la sesión" message="Estamos comprobando la cita." agendaPath={agendaPath} />;
  }
  if (appointment.error || !appointment.data || !Number.isFinite(startMs)) {
    return <LaunchMessage title="No se pudo preparar la sesión" message="No pudimos comprobar la cita. Vuelve a la agenda e inténtalo de nuevo." agendaPath={agendaPath} />;
  }
  if (isPresencialMeet) {
    return (
      <LaunchMessage
        title="Esta cita es presencial"
        message="Las citas presenciales no usan Google Meet. Abre la agenda para gestionar la sesión en consultorio."
        agendaPath={agendaPath}
      />
    );
  }
  if (isReservationCancelled) {
    return (
      <LaunchMessage
        title="La reserva fue cancelada"
        message="Esta cita fue cancelada y ya no se puede iniciar. Vuelve a la agenda para revisar tus citas."
        agendaPath={agendaPath}
      />
    );
  }
  if (isReservationUnconfirmed) {
    return (
      <LaunchMessage
        title="La reserva aún no está confirmada"
        message="Esta cita sigue pendiente de confirmación. Vuelve a la agenda para revisar su estado."
        agendaPath={agendaPath}
      />
    );
  }
  if (isReservationCompleted || isSessionTerminal) {
    return (
      <LaunchMessage
        title="La sesión ya terminó"
        message="Esta sesión ya fue cerrada o cancelada y no puede volver a iniciarse. Vuelve a la agenda para revisar su estado."
        agendaPath={agendaPath}
      />
    );
  }
  if (launchError) {
    return <LaunchMessage title="La cita necesita revisión" message={launchError} agendaPath={agendaPath} />;
  }
  if (meetPending) {
    return (
      <LaunchMessage
        title="Google Meet sigue preparándose"
        message="La sesión ya inició, pero el enlace de Google Meet sigue preparándose. Puedes reintentar en unos segundos."
        agendaPath={agendaPath}
        onRetry={() => {
          launchStarted.current = false;
          setMeetPending(false);
          setLaunchError(null);
          setRetryCount((count) => count + 1);
          void appointment.refetch();
        }}
      />
    );
  }

  if (!ready && Number.isFinite(endMs) && now >= endMs) {
    return <LaunchMessage title="La cita ya terminó" message="Ya no se puede iniciar la sesión desde esta cita. Vuelve a la agenda para revisar su estado." agendaPath={agendaPath} />;
  }
  return (
    <main data-portal="pro" className="grid min-h-screen place-items-center bg-canvas-pro p-5 text-ink" aria-live="polite">
      <section className="w-full max-w-lg asha-card p-7 text-center">
        <h1 className="font-display text-2xl font-bold">{title} se abrirá cuando inicies la sesión</h1>
        <p className="mt-3 text-sm text-ink-2">
          {timeLabel ? `La cita es a las ${timeLabel} (Hora de Lima). ` : ''}Inicia la sesión desde la agenda o desde el panel clínico: puedes hacerlo desde 5 minutos antes de la cita y hasta su fin. Esta pestaña continuará sola.
        </p>
        <p className="mt-3 text-sm text-ink-2">Al iniciar la sesión, la familia podrá entrar a la reunión.</p>
        <p className="mt-6 text-sm font-bold text-violet-800" role="status">
          {ready ? 'Sesión iniciada. Abriendo…' : 'Esperando que inicies la sesión…'}
        </p>
        <a className="mt-6 inline-flex min-h-11 items-center rounded-2xl px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-50" href={agendaPath}>Volver a la agenda</a>
      </section>
    </main>
  );
}

function LaunchMessage({
  title,
  message,
  agendaPath,
  onRetry,
}: {
  title: string;
  message: string;
  agendaPath: string;
  onRetry?: () => void;
}) {
  return (
    <main data-portal="pro" className="grid min-h-screen place-items-center bg-canvas-pro p-5 text-ink" role="alert">
      <section className="w-full max-w-lg asha-card p-7 text-center">
        <h1 className="font-display text-xl font-bold">{title}</h1>
        <p className="mt-3 text-sm text-ink-2">{message}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-11 items-center rounded-2xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-700 asha-press asha-press-violet"
            >
              Reintentar
            </button>
          )}
          <a
            className={onRetry
              ? 'inline-flex min-h-11 items-center rounded-2xl px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-50'
              : 'inline-flex min-h-11 items-center rounded-2xl bg-violet-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-violet-700 asha-press asha-press-violet'}
            href={agendaPath}
          >
            {onRetry ? 'Volver a la agenda' : 'Abrir agenda'}
          </a>
        </div>
      </section>
    </main>
  );
}
