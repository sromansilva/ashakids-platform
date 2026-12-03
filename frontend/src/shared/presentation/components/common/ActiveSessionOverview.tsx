import { CalendarClock, Clock3, UserRound } from 'lucide-react';
import { reservationStatusLabel, sessionStatusLabel } from '@/shared/domain/statusLabels';
import type { Appointment, Session } from '@/modules/clinica/domain/clinical';

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  // Nunca se muestran miles de minutos: desde 1 hora se usan horas y días.
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')} min`;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Tiempo restante hasta el fin reservado, incluso si la sesión comenzó antes.
 */
export function remainingScheduledTime({ start, end, now }: { start: number; end: number; now: number; realStart: number }):
  { kind: 'running'; ms: number } | { kind: 'ended' } | { kind: 'unknown' } {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { kind: 'unknown' };
  const ms = end - now;
  if (ms <= 0) return { kind: 'ended' };
  return { kind: 'running', ms };
}

function formatAppointmentTime(value: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Hora no disponible'
    : date.toLocaleString('es-PE', { timeZone: 'America/Lima', ...options });
}

export function ActiveSessionOverview({
  appointment,
  session,
  now,
  compact = false,
}: {
  appointment: Appointment;
  session?: Session;
  now: number;
  compact?: boolean;
}) {
  const start = Date.parse(appointment.fecha_hora_inicio);
  const end = Date.parse(appointment.fecha_hora_fin);
  const isInProgress = session?.estado_sesion === 'EN_CURSO';
  const isUpcoming = Number.isFinite(start) && now < start;
  const countdownLabel = isInProgress ? 'Hasta el fin de la cita' : 'Inicio en';
  const countdown = isInProgress ? remainingScheduledTime({ start, end, now, realStart: Date.parse(session?.fecha_hora_inicio_real ?? '') }) : null;
  const upcomingCountdown = isUpcoming ? formatDuration(start - now) : null;
  const statusText = isInProgress
    ? countdown?.kind === 'running' ? `${countdownLabel} ${formatDuration(countdown.ms)}`
      : countdown?.kind === 'ended' ? 'El tiempo programado terminó; la sesión sigue abierta hasta que la cierres'
      : 'Tiempo programado no disponible'
    : session?.estado_sesion === 'FINALIZADA' ? 'Sesión cerrada'
    : upcomingCountdown ? `${countdownLabel} ${upcomingCountdown}` : 'Sin cuenta regresiva activa';
  const sessionLabel = session
    ? `Sesión #${session.id_sesion} · ${appointment.tipo_cita === 'INTRODUCTORIA' ? 'Introductoria' : 'Terapia'}`
    : appointment.tipo_cita === 'INTRODUCTORIA' ? 'Sesión introductoria' : 'Sesión de terapia';

  return (
    <section
      className={`asha-card grid min-w-0 gap-2.5 p-3.5 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-4'}`}
      aria-label="Información de la sesión"
    >
      <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-surface-2 px-3 py-2.5">
        <UserRound size={16} className="shrink-0 text-violet-700" />
        <div className="min-w-0"><p className="text-[11px] font-bold text-ink-2">Paciente</p><p className="truncate text-sm font-extrabold text-ink">{appointment.paciente_nombre}</p></div>
      </div>
      <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-surface-2 px-3 py-2.5">
        <UserRound size={16} className="shrink-0 text-violet-700" />
        <div className="min-w-0"><p className="text-[11px] font-bold text-ink-2">Terapeuta</p><p className="truncate text-sm font-extrabold text-ink">{appointment.terapeuta_nombre}</p></div>
      </div>
      <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-surface-2 px-3 py-2.5">
        <CalendarClock size={16} className="shrink-0 text-violet-700" />
        <div className="min-w-0"><p className="text-[11px] font-bold text-ink-2">{sessionLabel}</p><p className="truncate text-sm font-extrabold text-ink">{formatAppointmentTime(appointment.fecha_hora_inicio, { dateStyle: 'medium', timeStyle: 'short' })}</p></div>
      </div>
      <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-violet-50 px-3 py-2.5" aria-live="polite">
        <Clock3 size={16} className="shrink-0 text-violet-700" />
        <div className="min-w-0"><p className="text-[11px] font-bold text-ink-2">Estado: {session ? sessionStatusLabel(session.estado_sesion) : reservationStatusLabel(appointment.estado_reserva)}</p><p className="text-sm font-extrabold text-ink">{statusText}</p></div>
      </div>
    </section>
  );
}
