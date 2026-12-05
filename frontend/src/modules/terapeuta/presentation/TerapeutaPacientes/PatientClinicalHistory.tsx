import { useState } from 'react';
import { ChevronRight, Video } from 'lucide-react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { sessionStatusLabel } from '@/shared/domain/statusLabels';

export function PatientClinicalHistory({ patientId, reportsOnly = false }: { patientId: number; reportsOnly?: boolean }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const query = useRemote(['patient-clinical-history', patientId], signal =>
    readAllPages(offset => sessionsService.list({ id_paciente: patientId, contexto: true, limit: 100, offset }, signal), signal));
  const rows = query.error
    ? []
    : (query.data ?? [])
        .filter(s => s.cita.id_paciente === patientId)
        .filter(s => !reportsOnly || s.reporte_disponible);
  return <div className="flex flex-col gap-3">
    <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
    {query.isSuccess && !query.error && !rows.length && <Crd className="p-5 text-sm text-ink-3">{reportsOnly ? 'Sin reportes guardados. Registra el reporte desde la sesión clínica.' : 'Sin sesiones registradas para este paciente.'}</Crd>}
    {rows.map(session => {
      const isExpanded = expanded === session.id_sesion;
      const panelId = `session-panel-${session.id_sesion}`;
      return <Crd key={session.id_sesion} className="overflow-hidden">
        <button
          type="button"
          className="w-full text-left p-5 cursor-pointer"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setExpanded(isExpanded ? null : session.id_sesion)}
        >
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-teal-50 text-teal-600"><Video size={16} /></div>
            <div><p className="font-extrabold text-ink text-sm">Sesión #{session.id_sesion} · {new Date(session.cita.fecha_hora_inicio).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</p>
              <p className="text-xs text-ink-3">{sessionStatusLabel(session.estado_sesion)} · {session.cita.terapeuta_nombre} · {session.reporte_disponible ? 'Reporte guardado' : 'Sin reporte'}</p></div>
          </div><ChevronRight size={14} style={{ transform: isExpanded ? 'rotate(90deg)' : undefined }} /></div>
        </button>
        <div id={panelId} hidden={!isExpanded} className="px-5 pb-5">
          {isExpanded && <SessionActions appointmentId={session.id_reserva} />}
        </div>
      </Crd>;
    })}
  </div>;
}
