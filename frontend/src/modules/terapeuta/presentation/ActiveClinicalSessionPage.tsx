import { useParams } from 'react-router-dom';
import { Video } from 'lucide-react';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { reservationStatusLabel, sessionStatusLabel } from '@/shared/domain/statusLabels';

export function ActiveClinicalSessionPage() {
  const { appointmentId: rawId } = useParams();
  const appointmentId = Number(rawId);
  const validId = Number.isInteger(appointmentId) && appointmentId > 0;
  const appointment = useRemote(['appointment', appointmentId], (s) => appointmentsService.get(appointmentId, s), validId);

  if (!validId) {
    return (
      <PageShell>
        <div role="alert" className="asha-card p-6 text-sm font-semibold text-danger-ink">
          La cita indicada no es válida.
        </div>
      </PageShell>
    );
  }

  const data = appointment.error ? undefined : appointment.data;
  const isFinalized = data?.estado_sesion === 'FINALIZADA' || data?.estado_reserva === 'COMPLETADA';
  const isLive = data?.estado_sesion === 'EN_CURSO';
  const statusLabel = data?.estado_sesion
    ? sessionStatusLabel(data.estado_sesion)
    : data?.estado_reserva
      ? reservationStatusLabel(data.estado_reserva)
      : 'Sesión';
  const meetUrl = data?.meet_url;
  const canOpenMeet =
    data?.modalidad === 'VIRTUAL' &&
    data.estado_reserva === 'CONFIRMADA' &&
    data.estado_sesion !== 'FINALIZADA' &&
    isMeetingUrl(meetUrl);

  return (
    <PageShell>
      <PageHeader
        title="Panel de sesión activa"
        meta={
          <Bdg color={isLive ? 'green' : isFinalized ? 'orange' : 'violet'}>
            {isLive ? 'Sesión en curso' : statusLabel}
          </Bdg>
        }
        description={
          data?.paciente_nombre
            ? `Sesión con ${data.paciente_nombre}. Control de la atención, captura fonológica y reporte clínico.`
            : 'Control de la atención, captura fonológica y reporte clínico.'
        }
        actions={
          canOpenMeet ? (
            <a
              href={meetUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-teal-500 px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-teal-600 asha-press asha-press-teal"
            >
              <Video size={16} /> Abrir Google Meet
            </a>
          ) : undefined
        }
      />
      <SessionActions appointmentId={appointmentId} activeSessionPanel layout="wide" />
    </PageShell>
  );
}
