import { useState } from 'react';
import { ChevronDown, Video } from 'lucide-react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Session } from '@/modules/clinica/domain/clinical';
import { readAllPages } from '@/core/api/readAllPages';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { EmptyState, ErrorState, SkeletonList } from '@/shared/presentation/components/common/StateViews';
import { StatusBadge } from '@/shared/presentation/components/common/StatusBadge';
import { reportStatusTone, sessionStatusTone } from '@/shared/presentation/components/common/statusTone';

export type PatientHistoryMode = 'recent' | 'sessions' | 'reports';

function formatSessionDate(value: string) {
  return new Date(value).toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function sessionDate(session: Session) {
  return Date.parse(session.cita.fecha_hora_inicio);
}

export function PatientClinicalHistory({ patientId, mode = 'sessions' }: { patientId: number; mode?: PatientHistoryMode }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const query = useRemote(['patient-clinical-history', patientId], signal =>
    readAllPages(offset => sessionsService.list({ id_paciente: patientId, limit: 100, offset }, signal), signal));
  const rows = (query.data ?? [])
    .filter((session) => session.cita.id_paciente === patientId && (mode !== 'reports' || session.reporte_disponible))
    .sort((left, right) => sessionDate(right) - sessionDate(left));
  const visibleRows = mode === 'recent' ? rows.slice(0, 3) : rows;

  if (query.isPending) {
    return <SkeletonList count={mode === 'recent' ? 3 : 5} label="Cargando historial clínico…" />;
  }
  if (query.error) {
    return (
      <ErrorState
        title="No se pudo cargar el historial clínico"
        description="Vuelve a intentarlo para consultar las sesiones y sus reportes."
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  if (!visibleRows.length) {
    const emptyCopy = mode === 'reports'
      ? { title: 'Sin reportes guardados', description: 'Registra el reporte desde la sesión clínica.' }
      : mode === 'recent'
        ? { title: 'Aún no hay actividad clínica', description: 'Las sesiones registradas aparecerán aquí.' }
        : { title: 'Sin sesiones registradas', description: 'Las sesiones de este paciente aparecerán aquí.' };
    return <EmptyState title={emptyCopy.title} description={emptyCopy.description} compact />;
  }

  return (
    <ol aria-label={mode === 'reports' ? 'Reportes guardados' : 'Sesiones del paciente'} className="divide-y divide-ak-border-subtle border-y border-ak-border-subtle">
      {visibleRows.map((session) => {
        const isExpanded = expanded === session.id_sesion;
        const sessionStatus = sessionStatusTone(session.estado_sesion);
        const reportStatus = session.reporte_disponible
          ? { tone: 'info' as const, label: 'Reporte guardado' }
          : reportStatusTone(undefined, { reporteDisponible: false });
        const actionsId = 'patient-session-actions-' + patientId + '-' + session.id_sesion;
        const sessionName = 'Sesión #' + session.id_sesion;

        return (
          <li key={session.id_sesion} className={isExpanded ? 'border-l-[3px] border-ak-select-bar bg-ak-accent-soft' : 'bg-ak-surface-card'}>
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-controls={actionsId}
              className="flex min-h-[var(--ak-row-h)] w-full items-center justify-between gap-4 px-[var(--ak-cell-px)] py-[var(--ak-cell-py)] text-left hover:bg-ak-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ak-focus focus-visible:ring-inset"
              onClick={() => setExpanded(isExpanded ? null : session.id_sesion)}
            >
              <span className="flex min-w-0 items-start gap-3">
                <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-ak-control bg-ak-surface-sunken text-ak-text-2">
                  <Video size={16} />
                </span>
                <span className="min-w-0 space-y-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-ak-subtitle text-ak-text">{sessionName}</span>
                    <time dateTime={session.cita.fecha_hora_inicio} className="text-ak-small text-ak-text-2 tabular-nums">
                      {formatSessionDate(session.cita.fecha_hora_inicio)}
                    </time>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <StatusBadge tone={sessionStatus.tone} size="sm">{sessionStatus.label}</StatusBadge>
                    <StatusBadge tone={reportStatus.tone} size="sm">{reportStatus.label}</StatusBadge>
                  </span>
                  <span className="block text-ak-small text-ak-text-2">{session.cita.terapeuta_nombre}</span>
                </span>
              </span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`shrink-0 text-ak-text-2 motion-safe:transition-transform motion-safe:duration-[var(--ak-dur)] ${isExpanded ? 'rotate-180' : ''}`}
              />
            </button>
            <div
              id={actionsId}
              hidden={!isExpanded}
              className="border-t border-ak-border-subtle px-[var(--ak-cell-px)] py-4"
            >
              {isExpanded && <SessionActions appointmentId={session.id_reserva} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
