import { useQuery } from '@tanstack/react-query';
import { Mic } from 'lucide-react';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Appointment } from '@/modules/clinica/domain/clinical';
import { Btn } from './Btn';

type NoticeAppointment = Pick<Appointment, 'id_reserva' | 'id_sesion' | 'estado_sesion' | 'meet_url' | 'paciente_nombre' | 'terapeuta_nombre'>;

/**
 * Aviso destacado para la familia: sesión en curso y/o muestra de voz pendiente. Se muestra solo
 * mientras el terapeuta mantiene la sesión en curso, sin que la familia tenga que buscarlo.
 */
export function FamilySessionNotice({ appointment, onOpen }: {
  appointment: NoticeAppointment;
  /** En el Centro familiar lleva a la cita; dentro de la cita se omite. */
  onOpen?: () => void;
}) {
  const live = appointment.estado_sesion === 'EN_CURSO' && !!appointment.id_sesion;
  const sessionId = appointment.id_sesion;
  const pending = useQuery({
    queryKey: ['family-phonetic-capture', sessionId],
    queryFn: ({ signal }) => sessionsService.capturaFamiliarPendiente(sessionId!, signal),
    enabled: live,
    refetchInterval: 3000,
  });
  if (!live) return null;
  const request = pending.data;
  const sampleRequested = request?.estado === 'SOLICITADA' || request?.estado === 'EN_CAPTURA';
  const goToRecorder = () => {
    const node = document.getElementById(`family-capture-${sessionId}`);
    node?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    node?.focus?.({ preventScroll: true });
  };

  return (
    <div role="status" aria-live="polite" data-testid="family-session-notice"
      className="rounded-3xl border-2 border-violet-200 bg-surface-2 p-4 sm:p-5">
      <p className="text-xs font-bold text-violet-600">
        {sampleRequested ? 'Tu terapeuta te pidió una muestra' : 'Sesión en curso'}
      </p>
      <h2 className="mt-1 font-display text-lg font-semibold text-ink">
        {sampleRequested
          ? `Graba la palabra «${request && 'palabra_objetivo' in request ? request.palabra_objetivo : ''}»`
          : `${appointment.terapeuta_nombre} inició la sesión de ${appointment.paciente_nombre}`}
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        {sampleRequested
          ? 'Son 2 a 3 segundos desde el micrófono de este dispositivo. El audio no se guarda y tu terapeuta revisa el resultado.'
          : 'Ya puedes entrar a la reunión desde el botón de abajo.'}
      </p>
      {(sampleRequested || onOpen) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {sampleRequested && (
            <Btn variant="outline" onClick={onOpen ?? goToRecorder}>
              <Mic size={16} /> Grabar ahora
            </Btn>
          )}
          {!sampleRequested && onOpen && (
            <Btn variant="outline" onClick={onOpen}>
              Ver la cita
            </Btn>
          )}
        </div>
      )}
    </div>
  );
}
