import { useRef, type KeyboardEvent } from "react";
import { CalendarDays, Lock, MapPin, Video } from "lucide-react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import type { Appointment, Availability } from "@/modules/clinica/domain/clinical";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { EmptyState } from "@/shared/presentation/components/common/StateViews";
import { StatusBadge } from "@/shared/presentation/components/common/StatusBadge";
import { reservationStatusTone } from "@/shared/presentation/components/common/statusTone";
import { SessionLaunchControls, startBlockReason } from "@/shared/presentation/components/common/SessionLaunchControls";
import {
  AGENDA_BLOCK_PATTERN,
  formatMinutesAsTime,
  getAppointmentDateKey,
  getDateKey,
  getMondayIndex,
  minutesFromTime,
  splitAvailabilityBlocks,
} from "./agendaLayout";

interface AgendaDayListProps {
  days: Date[];
  selectedDate: Date;
  appointments: AppointmentRequest[];
  rawAppointments: Appointment[];
  availability?: Availability;
  now: Date;
  weekMode?: boolean;
  onSelectDate: (date: Date) => void;
  onOpenAppointment: (appointment: AppointmentRequest) => void;
  onOpenSchedules: () => void;
}

type ListEntry =
  | { kind: "appointment"; minute: number; appointment: AppointmentRequest }
  | { kind: "block"; minute: number; block: { dateKey: string; startMinute: number; endMinute: number }; index: number }
  | { kind: "now"; minute: number };

function statusFor(status: AppointmentRequest["status"]) {
  const backendStatus: Record<AppointmentRequest["status"], string> = {
    "por confirmar": "PENDIENTE",
    confirmada: "CONFIRMADA",
    cancelada: "CANCELADA",
    rechazada: "CANCELADA",
    completada: "COMPLETADA",
  };
  return reservationStatusTone(backendStatus[status]);
}

function dayTitle(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function modalityLabel(type: AppointmentRequest["type"]): string {
  return type === "presencial" ? "Presencial" : "Virtual";
}

function canStartAppointment(appointment: Appointment | undefined, now: Date): appointment is Appointment {
  return Boolean(
    appointment &&
    (!appointment.estado_sesion || appointment.estado_sesion === "PROGRAMADA") &&
    startBlockReason(appointment, now.getTime()) === null,
  );
}

function AppointmentRow({
  appointment,
  rawAppointment,
  now,
  showStartAction,
  onOpen,
}: {
  appointment: AppointmentRequest;
  rawAppointment?: Appointment;
  now: Date;
  showStartAction: boolean;
  onOpen: () => void;
}) {
  const state = statusFor(appointment.status);
  const ModalityIcon = appointment.type === "presencial" ? MapPin : Video;
  const canStart = showStartAction && canStartAppointment(rawAppointment, now);

  return (
    <article className="grid min-w-0 grid-cols-[56px_minmax(0,1fr)] gap-3 rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-3 sm:grid-cols-[72px_minmax(0,1fr)] sm:p-4">
      <time className="pt-1 text-ak-small font-bold tabular-nums text-ak-text-2" dateTime={appointment.time}>
        {appointment.time}
      </time>
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h4 className="min-w-0 flex-1 break-words text-ak-subtitle text-ak-text">{appointment.child}</h4>
          <StatusBadge tone={state.tone} size="sm">{state.label}</StatusBadge>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-ak-small text-ak-text-2">
          <ModalityIcon size={14} aria-hidden="true" />
          <span>{modalityLabel(appointment.type)}</span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn
            size="md"
            variant="outline"
            className="min-h-11"
            leadingIcon={<CalendarDays size={16} />}
            onClick={onOpen}
          >
            Ver detalle
          </Btn>
          {canStart && <SessionLaunchControls appointment={rawAppointment} now={now.getTime()} />}
        </div>
      </div>
    </article>
  );
}

export function AgendaDayList({
  days,
  selectedDate,
  appointments,
  rawAppointments,
  availability,
  now,
  weekMode = false,
  onSelectDate,
  onOpenAppointment,
  onOpenSchedules,
}: AgendaDayListProps) {
  const dayButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const blockSegments = splitAvailabilityBlocks(availability?.bloqueos ?? []);

  function appointmentsForDay(date: Date) {
    const key = getDateKey(date);
    return appointments.filter((appointment) => getAppointmentDateKey(appointment.date) === key);
  }

  function onDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + direction + days.length) % days.length;
      const nextDate = days[nextIndex];
      if (!nextDate) return;
      onSelectDate(nextDate);
      dayButtons.current[nextIndex]?.focus();
    } else if (event.key === "Enter") {
      const date = days[index];
      const firstAppointment = date ? appointmentsForDay(date)[0] : undefined;
      if (firstAppointment) {
        event.preventDefault();
        onOpenAppointment(firstAppointment);
      }
    }
  }

  function rawAppointmentFor(id: number) {
    return rawAppointments.find((appointment) => appointment.id_reserva === id);
  }

  return (
    <div className="min-w-0 space-y-4">
      <div
        role="group"
        aria-label="Leyenda de bloqueos"
        className="flex min-h-11 min-w-0 items-center gap-2 rounded-ak-control border border-ak-border-subtle bg-ak-surface-card pl-3 pr-20 py-2 text-ak-small text-ak-text-2 lg:px-3"
      >
        <span
          aria-hidden="true"
          className="flex h-4 w-4 shrink-0 items-center justify-center border border-ak-border border-l-[3px] border-l-ak-border-strong"
          style={{ backgroundImage: AGENDA_BLOCK_PATTERN }}
        >
          <Lock size={10} aria-hidden="true" className="text-ak-text-2" />
        </span>
        <span>
          <strong className="font-bold text-ak-text">Bloqueado:</strong> franja rayada con candado; horario no disponible.
        </span>
      </div>

      {weekMode && (
        <div role="group" aria-label="Seleccionar un día de la semana" className="grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            const selected = getDateKey(day) === getDateKey(selectedDate);
            const today = getDateKey(day) === getDateKey(now);
            return (
              <button
                key={getDateKey(day)}
                ref={(element) => { dayButtons.current[index] = element; }}
                type="button"
                aria-label={"Seleccionar " + dayTitle(day)}
                aria-pressed={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelectDate(day)}
                onKeyDown={(event) => onDayKeyDown(event, index)}
                className={[
                  "flex min-h-11 min-w-0 flex-col items-center justify-center rounded-ak-control px-0.5 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus",
                  selected ? "border-l-[3px] border-l-ak-select-bar bg-ak-accent-soft font-bold text-ak-accent-text" : "border border-ak-border-subtle bg-ak-surface-card text-ak-text-2 hover:bg-ak-surface-sunken",
                ].join(" ")}
              >
                <span className="text-ak-micro">{new Intl.DateTimeFormat("es-CO", { weekday: "short" }).format(day).replace(".", "")}</span>
                <span className="tabular-nums text-ak-small font-bold">{day.getDate()}</span>
                {today && <span className="text-ak-micro">Hoy</span>}
              </button>
            );
          })}
        </div>
      )}

      {!weekMode && appointmentsForDay(days[0] ?? selectedDate).length === 0 && (
        <EmptyState
          compact
          title="No hay citas para este día"
          description="Prueba otra fecha o revisa tus horarios de atención."
          action={<Btn variant="outline" onClick={onOpenSchedules}>Configurar horarios</Btn>}
        />
      )}

      <div className="space-y-4">
        {days.map((day) => {
          const key = getDateKey(day);
          const selected = key === getDateKey(selectedDate);
          const dayAppointments = appointmentsForDay(day);
          const dayBlocks = blockSegments
            .map((block, index) => ({ block, index }))
            .filter(({ block }) => block.dateKey === key);
          const turns = (availability?.turnos ?? [])
            .filter((turn) => turn.dia === getMondayIndex(day))
            .sort((left, right) => left.hora - right.hora);
          const entries: ListEntry[] = [
            ...dayAppointments.flatMap((appointment): ListEntry[] => {
              const minute = minutesFromTime(appointment.time);
              return minute === null ? [] : [{ kind: "appointment", minute, appointment }];
            }),
            ...dayBlocks.map(({ block, index }): ListEntry => ({ kind: "block", minute: block.startMinute, block, index })),
          ];
          const today = key === getDateKey(now);
          const nowMinute = now.getHours() * 60 + now.getMinutes();
          if (today) entries.push({ kind: "now", minute: nowMinute });
          entries.sort((left, right) => left.minute - right.minute || (left.kind === "now" ? -1 : right.kind === "now" ? 1 : 0));

          return (
            <section
              key={key}
              aria-labelledby={"agenda-day-" + key}
              className={[
                "min-w-0 rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-3 sm:p-4",
                selected ? "border-l-[3px] border-l-ak-select-bar bg-ak-accent-soft" : "",
              ].join(" ")}
            >
              <header className="mb-3 min-w-0">
                <h3 id={"agenda-day-" + key} className="text-ak-subtitle capitalize text-ak-text">{dayTitle(day)}</h3>
                <p className="mt-1 text-ak-small text-ak-text-2">
                  {turns.length
                    ? <>Horario de atención: <span className="tabular-nums">{turns.map((turn) => String(turn.hora).padStart(2, "0") + ":00").join(", ")}</span></>
                    : "Sin horario publicado para este día."}
                </p>
              </header>

              <div className="space-y-2">
                {entries.map((entry) => {
                  if (entry.kind === "appointment") {
                    const raw = rawAppointmentFor(entry.appointment.id);
                    return (
                      <AppointmentRow
                        key={"appointment-" + entry.appointment.id}
                        appointment={entry.appointment}
                        rawAppointment={raw}
                        now={now}
                        showStartAction={!weekMode}
                        onOpen={() => onOpenAppointment(entry.appointment)}
                      />
                    );
                  }
                  if (entry.kind === "block") {
                    const label = "Bloqueado de " + formatMinutesAsTime(entry.block.startMinute) + " a " + formatMinutesAsTime(entry.block.endMinute);
                    return (
                      <div
                        key={"block-" + key + "-" + entry.index}
                        role="group"
                        aria-label={label}
                        className="flex min-h-11 flex-wrap items-center gap-3 rounded-ak-control border border-ak-border border-l-[3px] border-l-ak-border-strong bg-ak-surface-sunken px-3 py-2 text-ak-text"
                        style={{ backgroundImage: AGENDA_BLOCK_PATTERN }}
                      >
                        <Lock size={16} aria-hidden="true" className="shrink-0 text-ak-text-2" />
                        <StatusBadge tone="neutral" size="sm">Bloqueado</StatusBadge>
                        <span className="text-ak-small font-bold tabular-nums text-ak-text-2">
                          {formatMinutesAsTime(entry.block.startMinute)} a {formatMinutesAsTime(entry.block.endMinute)}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={"now-" + key} role="status" aria-label={"Hora actual " + formatMinutesAsTime(entry.minute)} className="flex min-h-8 items-center gap-2 text-ak-small font-bold text-ak-accent">
                      <span className="shrink-0 tabular-nums">Ahora {formatMinutesAsTime(entry.minute)}</span>
                      <span className="h-px flex-1 bg-ak-accent" />
                    </div>
                  );
                })}
                {dayAppointments.length === 0 && dayBlocks.length === 0 && weekMode && (
                  <p className="text-ak-small text-ak-text-muted">Sin citas ni bloqueos.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
