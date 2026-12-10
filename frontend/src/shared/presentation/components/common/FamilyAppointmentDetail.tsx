import { useState } from 'react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { familyDate, familyTime } from '@/modules/padre/application/familyTracking';
import { BookingDialog } from './BookingDialog';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { SessionActions } from './SessionActions';
import { VirtualMeeting } from './VirtualMeeting';
import { FamilySessionNotice } from './FamilySessionNotice';
import { reservationStatusLabel } from '@/shared/domain/statusLabels';

export function FamilyAppointmentDetail({ id, cancel }: { id: number; cancel: () => void }) {
  const query = useRemote(['appointment', id], s => appointmentsService.get(id, s));
  const [reschedule, setReschedule] = useState(false);
  const a = query.error ? undefined : query.data;
  return <section className="space-y-3 text-sm text-ink-2">
    <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
    {a && <><FamilySessionNotice appointment={a} />
      <VirtualMeeting appointment={a} professional={false} onRefresh={() => void query.refetch()} />
      <div className="space-y-0.5">
        <p className="font-bold text-ink">{a.tipo_cita === 'INTRODUCTORIA' ? 'Consulta introductoria' : 'Sesión de terapia'} · {reservationStatusLabel(a.estado_reserva)}</p>
        <p>{a.paciente_nombre} · {a.terapeuta_nombre}</p>
        <p>{familyDate(a.fecha_hora_inicio)} · {familyTime(a.fecha_hora_inicio)}–{familyTime(a.fecha_hora_fin)}</p>
        {a.modalidad === 'PRESENCIAL' && <p>{a.localizacion || 'Coordina la dirección con el centro antes de asistir.'}</p>}
      </div>
      {['PENDIENTE', 'CONFIRMADA'].includes(a.estado_reserva) && !a.id_sesion && (
        a.puede_editar === false ? (
          <p role="note" className="rounded-2xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2">
            Solo puedes cancelar o reprogramar con al menos 24 horas de anticipación. Si necesitas ayuda, escribe a tu terapeuta desde Mensajes.
          </p>
        ) : (
          <div className="flex gap-2 flex-wrap">
            <Btn variant="outline" onClick={() => setReschedule(true)}>Reprogramar cita</Btn>
            <Btn variant="outline" onClick={cancel}>Cancelar cita</Btn>
          </div>
        )
      )}
      <SessionActions appointmentId={id} showMeeting={false} />
      {reschedule && <BookingDialog appointment={a} close={() => setReschedule(false)} />}
    </>}
  </section>;
}
