export const FAMILY_APPOINTMENT_CHANGE_MIN_HOURS = 24;
const FAMILY_APPOINTMENT_CHANGE_MIN_MS = FAMILY_APPOINTMENT_CHANGE_MIN_HOURS * 60 * 60 * 1000;

export function canFamilyModifyAppointment(
  role: string,
  appointmentStart: Date | string,
  now: Date = new Date(),
): boolean {
  if (role !== 'PADRE') return true;
  const startMs = appointmentStart instanceof Date
    ? appointmentStart.getTime()
    : new Date(appointmentStart).getTime();
  const nowMs = now.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) return false;
  return startMs - nowMs >= FAMILY_APPOINTMENT_CHANGE_MIN_MS;
}

export function assertFamilyAppointmentChangeWindow(
  role: string,
  appointmentStart: Date | string,
  now: Date = new Date(),
): void {
  if (!canFamilyModifyAppointment(role, appointmentStart, now)) {
    throw Object.assign(
      new Error('Solo puedes cancelar o reprogramar una cita con al menos 24 horas de anticipación.'),
      { status: 409 },
    );
  }
}
