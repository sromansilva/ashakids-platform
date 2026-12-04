import { useState } from 'react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { formatDuration } from '@/shared/domain/formatDuration';

const STATE_LABELS: Record<string, string> = {
  PROGRAMADA: 'Programada',
  EN_CURSO: 'En curso',
  FINALIZADA: 'Finalizada',
};

/** Traduce el estado interno de la sesión a palabras habituales. */
export function sessionStateLabel(state: string | null | undefined): string {
  if (!state) return 'Estado no disponible';
  const known = STATE_LABELS[state];
  if (known) return known;
  const text = state.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function usePadreReportes() {
  const [openSession, setOpenSession] = useState<number | null>(null);
  const { patients, patient } = useSelectedFamilyPatient();
  const sessionsQuery = useRemote(['sessions'], signal => readAllPages(offset => sessionsService.list({ limit: 100, offset }, signal), signal));
  const childId = patient?.id_paciente;
  const childName = patient ? `${patient.nombres_paciente} ${patient.apellidos_paciente}`.trim() : '';
  const sessions = (sessionsQuery.isError || !childId ? [] : (sessionsQuery.data ?? []).filter(s => s.cita.id_paciente === childId)).map(s => {
    const durationMinutes =
      s.fecha_hora_inicio_real && s.fecha_hora_fin_real
        ? (Date.parse(s.fecha_hora_fin_real) - Date.parse(s.fecha_hora_inicio_real)) / 60000
        : null;
    return {
      id: s.id_sesion, appointmentId: s.id_reserva, patient: s.cita.paciente_nombre,
      date: new Date(s.cita.fecha_hora_inicio).toLocaleDateString('es-PE', { timeZone: 'America/Lima' }),
      time: new Date(s.cita.fecha_hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }),
      duration: formatDuration(durationMinutes),
      therapist: s.cita.terapeuta_nombre, type: s.cita.modalidad === 'VIRTUAL' ? 'virtual' : 'presencial',
      state: s.estado_sesion, stateLabel: sessionStateLabel(s.estado_sesion), reportAvailable: s.reporte_disponible,
    };
  });
  const isLoading = sessionsQuery.isPending || patients.isPending;
  const error = sessionsQuery.error ?? patients.error;
  const retry = () => { void sessionsQuery.refetch(); void patients.refetch(); };
  return { sessionsQuery, openSession, setOpenSession, sessions, childName, hasChild: Boolean(childId), isLoading, error, retry };
}
