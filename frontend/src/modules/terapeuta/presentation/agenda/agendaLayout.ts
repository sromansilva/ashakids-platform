export const AGENDA_HOUR_HEIGHT = 84;
export const DEFAULT_APPOINTMENT_DURATION_MINUTES = 40;

const MONTHS_ES_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export interface AgendaBlock {
  inicio: string;
  fin: string;
}

export const AGENDA_BLOCK_PATTERN =
  "repeating-linear-gradient(135deg, var(--ak-border) 0 5px, var(--ak-surface-sunken) 5px 10px)";

export interface AgendaBlockSegment {
  dateKey: string;
  startMinute: number;
  endMinute: number;
}

export interface AgendaItemPosition {
  top: number;
  height: number;
}

function monthName(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", { month: "long" }).format(date).toLocaleLowerCase("es-CO");
}

function capitalizeFirst(value: string): string {
  return value ? value.charAt(0).toLocaleUpperCase("es-CO") + value.slice(1) : value;
}

export function formatAgendaPeriod(days: readonly Date[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";

  let period: string;
  if (first.getFullYear() === last.getFullYear() && first.getMonth() === last.getMonth()) {
    period = monthName(first) + " de " + first.getFullYear();
  } else if (first.getFullYear() === last.getFullYear()) {
    period = monthName(first) + " y " + monthName(last) + " de " + first.getFullYear();
  } else {
    period = monthName(first) + " de " + first.getFullYear() + " y " + monthName(last) + " de " + last.getFullYear();
  }
  return capitalizeFirst(period);
}

export function parseAppointmentDate(label: string): Date | null {
  const parts = label.trim().split(/\s+/);
  if (parts.length !== 3) return null;
  const day = Number.parseInt(parts[0] ?? "", 10);
  const month = MONTHS_ES_SHORT.findIndex((value) => value === parts[1]);
  const year = Number.parseInt(parts[2] ?? "", 10);
  if (!Number.isInteger(day) || month < 0 || !Number.isInteger(year)) return null;
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

export function getDateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function getAppointmentDateKey(label: string): string | null {
  const date = parseAppointmentDate(label);
  return date ? getDateKey(date) : null;
}

export function getMondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function getWeekDays(date: Date): Date[] {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - getMondayIndex(monday));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day;
  });
}

export function minutesFromTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatMinutesAsTime(value: number): string {
  const normalized = ((Math.round(value) % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, "0") + ":" + String(normalized % 60).padStart(2, "0");
}

export function calculateAgendaItemPosition(
  time: string,
  durationMinutes = DEFAULT_APPOINTMENT_DURATION_MINUTES,
  startHour = 8,
  hourHeight = AGENDA_HOUR_HEIGHT,
): AgendaItemPosition | null {
  const startMinute = minutesFromTime(time);
  if (startMinute === null) return null;
  const duration = Number.isFinite(durationMinutes) && durationMinutes > 0
    ? durationMinutes
    : DEFAULT_APPOINTMENT_DURATION_MINUTES;
  const pixelsPerMinute = hourHeight / 60;
  return {
    top: (startMinute - startHour * 60) * pixelsPerMinute,
    height: duration * pixelsPerMinute,
  };
}

function getBogotaDateParts(localTimestamp: number) {
  // splitAvailabilityBlocks passes timestamps already shifted to Bogota's UTC-5 wall clock.
  const date = new Date(localTimestamp);
  return {
    dateKey: date.toISOString().slice(0, 10),
    dayStart: Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    minute: date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60,
  };
}

export function splitAvailabilityBlocks(blocks: readonly AgendaBlock[]): AgendaBlockSegment[] {
  const segments: AgendaBlockSegment[] = [];
  for (const block of blocks) {
    const startTimestamp = Date.parse(block.inicio);
    const endTimestamp = Date.parse(block.fin);
    if (!Number.isFinite(startTimestamp) || !Number.isFinite(endTimestamp) || endTimestamp <= startTimestamp) continue;

    let cursor = startTimestamp - BOGOTA_OFFSET_MS;
    const localEnd = endTimestamp - BOGOTA_OFFSET_MS;
    while (cursor < localEnd) {
      const parts = getBogotaDateParts(cursor);
      const segmentEnd = Math.min(localEnd, parts.dayStart + DAY_MS);
      const endMinute = segmentEnd === parts.dayStart + DAY_MS
        ? 1440
        : getBogotaDateParts(segmentEnd).minute;
      segments.push({
        dateKey: parts.dateKey,
        startMinute: parts.minute,
        endMinute,
      });
      cursor = segmentEnd;
    }
  }
  return segments;
}
