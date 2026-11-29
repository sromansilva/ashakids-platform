import { useRef, type KeyboardEvent, type CSSProperties } from "react";
import { Lock, MapPin, Video } from "lucide-react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import type { Availability } from "@/modules/clinica/domain/clinical";
import { reservationStatusTone } from "@/shared/presentation/components/common/statusTone";
import { StatusBadge } from "@/shared/presentation/components/common/StatusBadge";
import {
  AGENDA_BLOCK_PATTERN,
  AGENDA_HOUR_HEIGHT,
  calculateAgendaItemPosition,
  formatMinutesAsTime,
  getAppointmentDateKey,
  getDateKey,
  getMondayIndex,
  minutesFromTime,
  splitAvailabilityBlocks,
} from "./agendaLayout";

interface AgendaWeekGridProps {
  weekDays: Date[];
  selectedDate: Date;
  appointments: AppointmentRequest[];
  availability?: Availability;
  now: Date;
  onSelectDay: (date: Date) => void;
  onOpenAppointment: (appointment: AppointmentRequest) => void;
}

function reservationKey(status: AppointmentRequest["status"]): string {
  const keys: Record<AppointmentRequest["status"], string> = {
    "por confirmar": "PENDIENTE",
    confirmada: "CONFIRMADA",
    cancelada: "CANCELADA",
    rechazada: "CANCELADA",
    completada: "COMPLETADA",
  };
  return keys[status];
}

function longDate(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(date);
}

function modalityLabel(type: AppointmentRequest["type"]): string {
  return type === "presencial" ? "Presencial" : "Virtual";
}

interface AvailableRange {
  startHour: number;
  endHour: number;
}

function groupAvailableHours(hours: readonly number[]): AvailableRange[] {
  const sortedHours = [...new Set(hours)].sort((left, right) => left - right);
  const ranges: AvailableRange[] = [];
  for (const hour of sortedHours) {
    const previous = ranges[ranges.length - 1];
    if (previous && previous.endHour === hour) previous.endHour += 1;
    else ranges.push({ startHour: hour, endHour: hour + 1 });
  }
  return ranges;
}

function hourLabel(hour: number): string {
  return String(hour).padStart(2, "0") + ":00";
}

export function AgendaWeekGrid({
  weekDays,
  selectedDate,
  appointments,
  availability,
  now,
  onSelectDay,
  onOpenAppointment,
}: AgendaWeekGridProps) {
  const dayButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const blockSegments = splitAvailabilityBlocks(availability?.bloqueos ?? []);
  const points: number[] = [];

  for (const appointment of appointments) {
    const start = minutesFromTime(appointment.time);
    if (start !== null) {
      points.push(start, start + (appointment.durationMinutes ?? 40));
    }
  }
  for (const block of blockSegments) points.push(block.startMinute, block.endMinute);
  for (const turn of availability?.turnos ?? []) points.push(turn.hora * 60, (turn.hora + 1) * 60);

  const startHour = Math.min(8, ...points.map((minute) => Math.floor(minute / 60)));
  const endHour = Math.min(24, Math.max(18, ...points.map((minute) => Math.ceil(minute / 60))));
  const rangeHeight = (endHour - startHour) * AGENDA_HOUR_HEIGHT;
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index);
  const gridStyle: CSSProperties = { gridTemplateColumns: "56px repeat(5, minmax(0, 1fr)) 64px 64px" };

  function appointmentsForDay(date: Date) {
    const key = getDateKey(date);
    return appointments
      .filter((appointment) => getAppointmentDateKey(appointment.date) === key)
      .sort((left, right) => left.time.localeCompare(right.time));
  }

  function moveDayFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + direction + weekDays.length) % weekDays.length;
      const nextDay = weekDays[nextIndex];
      if (!nextDay) return;
      onSelectDay(nextDay);
      dayButtons.current[nextIndex]?.focus();
    } else if (event.key === "Enter") {
      const day = weekDays[index];
      const firstAppointment = day ? appointmentsForDay(day)[0] : undefined;
      if (firstAppointment) {
        event.preventDefault();
        onOpenAppointment(firstAppointment);
      }
    }
  }

  return (
    <section aria-label="Calendario semanal" className="min-w-0 max-w-full overflow-hidden rounded-ak-card border border-ak-border-subtle bg-ak-surface-card">
      <div role="group" aria-label="Leyenda de la agenda" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ak-border-subtle px-3 py-2 text-ak-small text-ak-text-2 sm:px-4">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm border border-ak-border bg-ak-surface-card" />
          Disponible
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-sm border border-ak-border bg-ak-surface-sunken" />
          Fuera de horario
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center border border-ak-border border-l-[3px] border-l-ak-border-strong" style={{ backgroundImage: AGENDA_BLOCK_PATTERN }}>
            <Lock size={10} aria-hidden="true" className="text-ak-text-2" />
          </span>
          Bloqueado
        </span>
      </div>
      <div className="max-h-[70vh] overflow-y-auto">
        <div className="sticky top-0 z-(--ak-z-sticky) grid border-b border-ak-border-subtle bg-ak-surface-card" style={gridStyle}>
          <div className="flex min-h-14 items-center justify-center border-r border-ak-border-subtle px-1 text-ak-micro text-ak-text-muted">Hora</div>
          {weekDays.map((day, index) => {
            const selected = getDateKey(day) === getDateKey(selectedDate);
            const today = getDateKey(day) === getDateKey(now);
            const weekend = index > 4;
            const dateLabel = longDate(day);
            return (
              <button
                key={getDateKey(day)}
                ref={(element) => { dayButtons.current[index] = element; }}
                type="button"
                aria-label={"Seleccionar " + dateLabel}
                aria-pressed={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelectDay(day)}
                onKeyDown={(event) => moveDayFocus(event, index)}
                className={[
                  "flex min-h-14 min-w-0 flex-col items-center justify-center border-r border-ak-border-subtle px-1 py-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus",
                  weekend ? "bg-ak-surface-sunken text-ak-text-muted" : "text-ak-text",
                  selected ? "border-l-[3px] border-l-ak-select-bar bg-ak-accent-soft font-bold text-ak-accent-text" : "hover:bg-ak-surface-sunken",
                ].join(" ")}
              >
                <span className="text-ak-micro">{new Intl.DateTimeFormat("es-CO", { weekday: "short" }).format(day).replace(".", "")}</span>
                <span className="tabular-nums text-ak-small font-bold">{day.getDate()}</span>
                {today && <span className="text-ak-micro">Hoy</span>}
              </button>
            );
          })}
        </div>

        <div className="grid min-w-0" style={gridStyle}>
          <div className="relative border-r border-ak-border-subtle" style={{ height: rangeHeight }}>
            {hours.map((hour) => (
              <div
                key={hour}
                className="absolute inset-x-0 flex justify-end border-t border-ak-border-subtle pr-2 pt-1 text-ak-micro tabular-nums text-ak-text-2"
                style={{ top: (hour - startHour) * AGENDA_HOUR_HEIGHT, height: AGENDA_HOUR_HEIGHT }}
              >
                {String(hour).padStart(2, "0")}:00
              </div>
            ))}
          </div>

          {weekDays.map((day, dayIndex) => {
            const dateKey = getDateKey(day);
            const weekend = dayIndex > 4;
            const dayAppointments = appointmentsForDay(day);
            const dayBlocks = blockSegments.filter((segment) => segment.dateKey === dateKey);
            const turns = (availability?.turnos ?? []).filter((turn) => turn.dia === getMondayIndex(day));
            const availableRanges = groupAvailableHours(turns.map((turn) => turn.hora));
            const availabilityLabel = availableRanges.length
              ? "Horario disponible " + availableRanges.map((range) => hourLabel(range.startHour) + " a " + hourLabel(range.endHour)).join(", ") + "."
              : "Sin horario publicado.";
            const nowMinute = now.getHours() * 60 + now.getMinutes();
            const showNow = dateKey === getDateKey(now) && nowMinute >= startHour * 60 && nowMinute < endHour * 60;
            const nowTop = (nowMinute - startHour * 60) * AGENDA_HOUR_HEIGHT / 60;

            return (
              <div
                key={dateKey}
                role="group"
                aria-label={longDate(day) + ". " + availabilityLabel}
                className={[
                  "relative min-w-0 border-r border-ak-border-subtle bg-ak-surface-sunken",
                  weekend ? "text-ak-text-muted" : "",
                ].join(" ")}
                style={{ height: rangeHeight }}
              >
                {availableRanges.map((range, rangeIndex) => (
                  <div
                    key={rangeIndex}
                    aria-hidden="true"
                    className="absolute inset-x-1 border-b border-ak-border-subtle bg-ak-surface-card"
                    style={{
                      top: (range.startHour - startHour) * AGENDA_HOUR_HEIGHT,
                      height: (range.endHour - range.startHour) * AGENDA_HOUR_HEIGHT,
                    }}
                  />
                ))}

                {hours.map((hour) => (
                  <div
                    key={hour}
                    aria-hidden="true"
                    className="absolute inset-x-0 border-t border-ak-border-subtle"
                    style={{ top: (hour - startHour) * AGENDA_HOUR_HEIGHT, height: AGENDA_HOUR_HEIGHT }}
                  />
                ))}

                {dayBlocks.map((block, index) => {
                  const top = (block.startMinute - startHour * 60) * AGENDA_HOUR_HEIGHT / 60;
                  const height = (block.endMinute - block.startMinute) * AGENDA_HOUR_HEIGHT / 60;
                  const style: CSSProperties = {
                    top,
                    height,
                    backgroundImage: AGENDA_BLOCK_PATTERN,
                  };
                  const label = "Bloqueado de " + formatMinutesAsTime(block.startMinute) + " a " + formatMinutesAsTime(block.endMinute);
                  return (
                    <div
                      key={index}
                      role="group"
                      aria-label={label}
                      title={label}
                      className="absolute inset-x-1 z-10 flex items-start overflow-hidden rounded-ak-control border border-ak-border border-l-[3px] border-l-ak-border-strong px-1 pt-1 text-ak-text"
                      style={style}
                    >
                      {height >= 28 && (
                        <span className="inline-flex max-w-full items-center gap-1 rounded-ak-control border border-ak-border-strong bg-ak-surface-sunken px-1 py-0.5 text-ak-micro font-bold leading-4">
                          <Lock size={12} aria-hidden="true" className="shrink-0" />
                          <span className="min-w-0 break-words">Bloqueado</span>
                        </span>
                      )}
                    </div>
                  );
                })}

                {dayAppointments.map((appointment) => {
                  const position = calculateAgendaItemPosition(appointment.time, appointment.durationMinutes, startHour);
                  if (!position) return null;
                  const state = reservationStatusTone(reservationKey(appointment.status));
                  const Icon = appointment.type === "presencial" ? MapPin : Video;
                  const label = [appointment.child, appointment.time, modalityLabel(appointment.type), state.label].join(", ");
                  return (
                    <button
                      key={appointment.id}
                      type="button"
                      aria-label={"Abrir cita: " + label}
                      title={label}
                      onClick={() => onOpenAppointment(appointment)}
                      className="absolute inset-x-1 z-(--ak-z-sticky) flex min-w-0 flex-col justify-center gap-0.5 overflow-hidden rounded-ak-control border border-ak-select-bar bg-ak-accent-soft px-1.5 py-1 text-left text-ak-text shadow-ak-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus hover:bg-ak-accent-soft-hover"
                      style={{ top: position.top, height: position.height }}
                    >
                      <span className="flex min-w-0 items-center justify-between gap-1">
                        <span className="truncate text-[12px] font-bold leading-4">{appointment.child}</span>
                        <StatusBadge tone={state.tone} size="sm" className="shrink-0">{state.label}</StatusBadge>
                      </span>
                      <span className="flex min-w-0 items-center gap-1 text-[12px] leading-4 text-ak-text-2">
                        <time className="shrink-0 tabular-nums" dateTime={appointment.time}>{appointment.time}</time>
                        <Icon size={12} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{modalityLabel(appointment.type)}</span>
                      </span>
                    </button>
                  );
                })}

                {showNow && (
                  <div
                    role="status"
                    aria-label={"Hora actual " + formatMinutesAsTime(nowMinute)}
                    className="absolute inset-x-0 z-(--ak-z-sticky) flex items-center gap-1 text-ak-micro font-bold text-ak-accent"
                    style={{ top: nowTop }}
                  >
                    <span className="shrink-0 rounded-ak-pill bg-ak-surface-card px-1 tabular-nums">Ahora {formatMinutesAsTime(nowMinute)}</span>
                    <span className="h-px flex-1 bg-ak-accent" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
