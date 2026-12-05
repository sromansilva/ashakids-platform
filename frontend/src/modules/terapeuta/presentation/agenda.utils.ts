// ─── Calendar helpers ──────────────────────────────────────────────────────────
export const MONTHS_ES_SHORT = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
export const MONTHS_ES_FULL  = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export const DAY_NAMES_SHORT = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];

export function parseCalDate(s: string): Date | null {
  const p = s.trim().split(" ");
  if (p.length !== 3) return null;
  const d = parseInt(p[0]);
  const m = MONTHS_ES_SHORT.findIndex(x => x === p[1]);
  const y = parseInt(p[2]);
  return m === -1 || isNaN(d) || isNaN(y) ? null : new Date(y, m, d);
}
export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const dow = d.getDay();
  d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1));
  return d;
}
export function formatWeekRange(monday: Date) {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const startMonth = MONTHS_ES_SHORT[monday.getMonth()].toLowerCase();
  const endMonth = MONTHS_ES_SHORT[sunday.getMonth()].toLowerCase();
  if (monday.getFullYear() === sunday.getFullYear()) {
    return `${monday.getDate()} ${startMonth} – ${sunday.getDate()} ${endMonth} ${sunday.getFullYear()}`;
  }
  return `${monday.getDate()} ${startMonth} ${monday.getFullYear()} – ${sunday.getDate()} ${endMonth} ${sunday.getFullYear()}`;
}

export function hoyLima(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value) - 1;
  const d = Number(parts.find((p) => p.type === "day")?.value);
  return new Date(y, m, d);
}

export function shortPatientName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}
