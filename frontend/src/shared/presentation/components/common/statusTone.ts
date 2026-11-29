import {
  reservationStatusLabel,
  sessionStatusLabel,
  attendanceLabel,
} from '@/shared/domain/statusLabels';
import type { StatusBadgeTone } from './StatusBadge';

export interface StatusToneResult {
  tone: StatusBadgeTone;
  label: string;
}

/**
 * Mapeo semántico para estado de reserva de citas.
 * PENDIENTE (Atención) | CONFIRMADA (Información) | COMPLETADA (Éxito) | CANCELADA (Error)
 */
export function reservationStatusTone(status?: string | null): StatusToneResult {
  const norm = status?.toUpperCase();
  const label = reservationStatusLabel(status);

  switch (norm) {
    case 'PENDIENTE':
      return { tone: 'warning', label };
    case 'CONFIRMADA':
      return { tone: 'info', label };
    case 'COMPLETADA':
      return { tone: 'success', label };
    case 'CANCELADA':
      return { tone: 'danger', label };
    default:
      return { tone: 'neutral', label: status ?? '' };
  }
}
export const getReservationStatusTone = reservationStatusTone;

/**
 * Mapeo semántico para estado de sesión.
 * PROGRAMADA (Información) | EN_CURSO (Información) | FINALIZADA (Éxito)
 */
export function sessionStatusTone(status?: string | null): StatusToneResult {
  const norm = status?.toUpperCase();
  const label = sessionStatusLabel(status);

  switch (norm) {
    case 'PROGRAMADA':
    case 'EN_CURSO':
      return { tone: 'info', label };
    case 'FINALIZADA':
      return { tone: 'success', label };
    default:
      return { tone: 'neutral', label: status ?? '' };
  }
}
export const getSessionStatusTone = sessionStatusTone;

/**
 * Mapeo semántico para estado de asistencia.
 * ASISTIO (Éxito) | NO_ASISTIO (Atención)
 */
export function attendanceStatusTone(attendance?: string | null): StatusToneResult {
  const norm = attendance?.toUpperCase();
  const label = attendanceLabel(attendance, '');

  switch (norm) {
    case 'ASISTIO':
      return { tone: 'success', label };
    case 'NO_ASISTIO':
      return { tone: 'warning', label };
    default:
      return { tone: 'neutral', label: attendance ?? '' };
  }
}
export const getAttendanceStatusTone = attendanceStatusTone;

/**
 * Mapeo unificado para sesión o asistencia (cubre PROGRAMADA, EN_CURSO, FINALIZADA, ASISTIO, NO_ASISTIO).
 */
export function sessionOrAttendanceStatusTone(value?: string | null): StatusToneResult {
  const norm = value?.toUpperCase();
  if (norm === 'ASISTIO' || norm === 'NO_ASISTIO') {
    return attendanceStatusTone(value);
  }
  if (norm === 'PROGRAMADA' || norm === 'EN_CURSO' || norm === 'FINALIZADA') {
    return sessionStatusTone(value);
  }
  return { tone: 'neutral', label: value ?? '' };
}
export const sessionAttendanceTone = sessionOrAttendanceStatusTone;

/**
 * Mapeo semántico para estado de tratamiento del paciente.
 * ACTIVO (Información, «Plan activo») | ALTA (Éxito, «Alta terapéutica») |
 * ABANDONO (Atención, «Abandono») | null («Sin plan publicado», Neutro)
 */
export function treatmentStatusTone(status?: string | null): StatusToneResult {
  if (!status) {
    return { tone: 'neutral', label: 'Sin plan publicado' };
  }

  const norm = status.toUpperCase();
  switch (norm) {
    case 'ACTIVO':
      return { tone: 'info', label: 'Plan activo' };
    case 'ALTA':
      return { tone: 'success', label: 'Alta terapéutica' };
    case 'ABANDONO':
      return { tone: 'warning', label: 'Abandono' };
    default:
      return { tone: 'neutral', label: status ?? '' };
  }
}
export const getTreatmentStatusTone = treatmentStatusTone;

/**
 * Mapeo semántico para estado activo/inactivo del paciente.
 * Activo (Éxito, «Activo») | Inactivo (Neutro, «Inactivo»)
 */
export function patientActiveStatusTone(active?: boolean | string | null): StatusToneResult {
  if (typeof active === 'boolean') {
    return active
      ? { tone: 'success', label: 'Activo' }
      : { tone: 'neutral', label: 'Inactivo' };
  }

  if (typeof active === 'string') {
    const norm = active.toUpperCase();
    if (norm === 'ACTIVO' || norm === 'TRUE') {
      return { tone: 'success', label: 'Activo' };
    }
    if (norm === 'INACTIVO' || norm === 'FALSE') {
      return { tone: 'neutral', label: 'Inactivo' };
    }
    return { tone: 'neutral', label: active };
  }

  return { tone: 'neutral', label: '' };
}
export const patientStatusTone = patientActiveStatusTone;
export const getPatientActiveStatusTone = patientActiveStatusTone;

/**
 * Mapeo semántico para estado de reporte clínico.
 * Sin reporte / no disponible (Atención, «Sin reporte») |
 * BORRADOR (Atención, «Borrador») | FIRMADO (Éxito, «Firmado»)
 */
export function reportStatusTone(
  status?: string | null,
  options?: { reporteDisponible?: boolean }
): StatusToneResult {
  if (options && options.reporteDisponible === false) {
    return { tone: 'warning', label: 'Sin reporte' };
  }

  if (!status || status.toUpperCase() === 'SIN_REPORTE') {
    return { tone: 'warning', label: 'Sin reporte' };
  }

  const norm = status.toUpperCase();
  switch (norm) {
    case 'BORRADOR':
      return { tone: 'warning', label: 'Borrador' };
    case 'FIRMADO':
      return { tone: 'success', label: 'Firmado' };
    default:
      return { tone: 'neutral', label: status ?? '' };
  }
}
export const getReportStatusTone = reportStatusTone;
