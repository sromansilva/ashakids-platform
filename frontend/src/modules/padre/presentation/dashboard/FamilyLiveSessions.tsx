import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Mic, Video } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Appointment } from '@/modules/clinica/domain/clinical';
import { readAllPages } from '@/core/api/readAllPages';
import { notificationsService, type Notification } from '@/modules/comunicacion/infrastructure/notificationsService';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';

const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold transition';
const NOTIFICATIONS_PAGE_SIZE = 20;

async function readAllUnreadNotifications(signal: AbortSignal): Promise<Notification[]> {
  const items: Notification[] = [];
  while (!signal.aborted) {
    const page = await notificationsService.inbox(items.length, true, signal);
    items.push(...page.items);
    if (page.items.length < NOTIFICATIONS_PAGE_SIZE) return items;
  }
  throw new DOMException('Cancelado', 'AbortError');
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || 'Tu hijo/a';
}

function appointmentTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** Sesiones familiares activas, independientes de la lectura de sus notificaciones. */
export function FamilyLiveSessions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [openError, setOpenError] = useState<string | null>(null);
  const appointments = useQuery({
    queryKey: [user?.id_usuario, 'family-live-appointments'],
    queryFn: ({ signal }) => readAllPages(
      (offset) => appointmentsService.list({ limit: 100, offset, solo_sesiones_en_curso: true }, signal),
      signal,
    ),
    enabled: !!user,
    refetchInterval: 30000,
  });
  const liveAppointmentsByReservation = new Map<number, Appointment>();
  for (const appointment of appointments.data ?? []) {
    if (appointment.estado_sesion === 'EN_CURSO' && !liveAppointmentsByReservation.has(appointment.id_reserva)) {
      liveAppointmentsByReservation.set(appointment.id_reserva, appointment);
    }
  }
  const liveAppointments = [...liveAppointmentsByReservation.values()];
  const notifications = useQuery({
    queryKey: [user?.id_usuario, 'family-live-session-notifications'],
    queryFn: ({ signal }) => readAllUnreadNotifications(signal),
    enabled: !!user && liveAppointments.length > 0,
    refetchInterval: 30000,
  });

  if (appointments.isLoading) {
    return (
      <Crd tone="plain" className="w-full p-4">
        <p role="status" className="text-sm font-medium text-ink-2">Revisando las sesiones en curso…</p>
      </Crd>
    );
  }

  const noticesByReservation = new Map<number, { session?: Notification; sample?: Notification }>();
  for (const notice of notifications.data ?? []) {
    if (!notice.id_reserva || notice.leida_en || notice.sesion_en_curso !== true) continue;
    const current = noticesByReservation.get(notice.id_reserva) ?? {};
    if (notice.tipo === 'SESION_INICIADA' && !current.session) current.session = notice;
    if (notice.tipo === 'MUESTRA_SOLICITADA' && !current.sample) current.sample = notice;
    noticesByReservation.set(notice.id_reserva, current);
  }

  if (!liveAppointments.length && !appointments.isError && !notifications.isError && !openError) return null;

  // La cita siempre se abre; el aviso solo se marca leído si existe uno vigente asociado a ella.
  const open = (reservationId: number, notificationId?: number) => {
    if (!Number.isInteger(reservationId) || reservationId <= 0) {
      setOpenError('No se pudo abrir la cita porque no tiene una referencia válida.');
      return;
    }
    setOpenError(null);
    const params = new URLSearchParams({ cita: String(reservationId) });
    if (notificationId && Number.isInteger(notificationId) && notificationId > 0) {
      params.set('aviso', String(notificationId));
    }
    navigate(`/padre/agenda?${params.toString()}`);
  };

  return (
    <div className="w-full space-y-3" data-testid="family-session-notice">
      {appointments.isError && (
        <Crd tone="plain" className="border-danger/30 bg-danger-soft p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-sm font-bold text-danger-ink">
              No se pudieron cargar las sesiones en curso. Puedes intentarlo de nuevo.
            </p>
            <Btn variant="outline" size="sm" aria-label="Reintentar sesiones en curso" onClick={() => void appointments.refetch()}>
              Reintentar
            </Btn>
          </div>
        </Crd>
      )}
      {notifications.isError && liveAppointments.length > 0 && (
        <Crd tone="plain" className="border-danger/30 bg-danger-soft p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="alert" className="text-sm font-bold text-danger-ink">
              No se pudieron revisar las solicitudes de muestra. Tus citas siguen disponibles.
            </p>
            <Btn variant="outline" size="sm" aria-label="Reintentar solicitudes de muestra" onClick={() => void notifications.refetch()}>
              Reintentar
            </Btn>
          </div>
        </Crd>
      )}
      {openError && (
        <Crd tone="plain" className="border-danger/30 bg-danger-soft p-4">
          <p role="alert" className="text-sm font-bold text-danger-ink">{openError}</p>
        </Crd>
      )}
      {liveAppointments.map((appointment: Appointment) => {
        const child = firstName(appointment.paciente_nombre);
        const start = appointmentTime(appointment.fecha_hora_inicio);
        const appointmentLabel = start ? `${child}, ${start}` : child;
        const notices = noticesByReservation.get(appointment.id_reserva);
        const meetUrl = appointment.modalidad === 'VIRTUAL' && isMeetingUrl(appointment.meet_url) ? appointment.meet_url : null;
        return (
          <Crd key={appointment.id_reserva} tone="violet" className="p-4 sm:p-5">
            <article data-testid={`family-session-${appointment.id_reserva}`} aria-labelledby={`family-session-${appointment.id_reserva}`}>
              <p className="text-xs font-extrabold tracking-wide text-violet-700">
                {notices?.sample ? 'Tu terapeuta te pidió una muestra' : 'Sesión en curso'}
              </p>
              <h2 id={`family-session-${appointment.id_reserva}`} className="mt-1 font-display text-lg font-bold text-ink">
                Sesión de {child} en curso
              </h2>
              {start && <p className="mt-1 text-sm text-ink-2">Cita del {start} · Hora de Lima</p>}
              {notices?.sample && (
                <div className="mt-3">
                  <p className="text-sm text-ink-2">Hay una solicitud para grabar una muestra de voz desde esta cita.</p>
                  <Btn variant="primary" size="md" className="mt-3" aria-label={`Grabar ahora para ${appointmentLabel}`} onClick={() => open(appointment.id_reserva, notices.sample?.id_notificacion)}>
                    <Mic size={16} /> Grabar ahora
                  </Btn>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {meetUrl && (
                  <a
                    aria-label={`Entrar a la reunión de ${appointmentLabel}`}
                    className={`${actionClass} bg-violet-600 text-white hover:bg-violet-700 asha-press asha-press-violet`}
                    href={meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Video size={16} /> Entrar a la reunión
                  </a>
                )}
                <Btn variant="outline" size="md" aria-label={`Ver la cita de ${appointmentLabel}`} onClick={() => open(appointment.id_reserva, notices?.session?.id_notificacion)}>
                  Ver la cita
                </Btn>
              </div>
            </article>
          </Crd>
        );
      })}
    </div>
  );
}
