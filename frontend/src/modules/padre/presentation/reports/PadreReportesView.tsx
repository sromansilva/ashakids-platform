import type { ReactNode } from 'react';
import type { usePadreReportes } from './usePadreReportes';
import { ChevronRight, Video, Building2, Calendar, FileText, X } from 'lucide-react';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { SplitView } from '@/shared/presentation/components/common/SplitView';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { useMediaQuery } from '@/shared/application/hooks/useMediaQuery';

type Props = Pick<ReturnType<typeof usePadreReportes>, 'sessions' | 'openSession' | 'setOpenSession'> & {
  childName: string;
  state: ReactNode;
};

export function PadreReportesView({ sessions, openSession, setOpenSession, childName, state }: Props) {
  const selectedSession = sessions.find((s) => s.id === openSession) ?? null;
  // Un solo detalle montado: en línea bajo la fila (< xl) o en el panel lateral (xl).
  const wide = useMediaQuery('(min-width: 1280px)');

  const listContent = (
    <div className="space-y-2.5">
      {state}

      {sessions.map((s) => {
        const isSelected = openSession === s.id;
        const isVirtual = s.type === 'virtual';

        return (
          <div
            key={s.id}
            className={`asha-card overflow-hidden transition-colors ${
              isSelected ? 'border-violet-600 bg-violet-50/60' : 'hover:border-violet-300'
            }`}
          >
            <button
              type="button"
              aria-expanded={isSelected}
              aria-controls={`session-detail-${s.id}`}
              onClick={() => setOpenSession(isSelected ? null : s.id)}
              className="flex min-h-16 w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 text-left transition-colors hover:bg-surface-2 md:flex-nowrap"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                    isVirtual ? 'bg-violet-50 text-violet-600' : 'bg-teal-50 text-teal-700'
                  }`}
                  aria-hidden="true"
                >
                  {isVirtual ? <Video size={17} /> : <Building2 size={17} />}
                </span>
                <span className="sr-only">{s.patient} · </span>
                <span className="whitespace-nowrap text-sm font-extrabold text-ink">
                  {s.date} · {s.time}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-2">
                  con {s.therapist}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:shrink-0">
                <Bdg color={isVirtual ? 'violet' : 'teal'}>
                  {isVirtual ? 'Virtual' : 'Presencial'}
                </Bdg>
                <Bdg color={s.state === 'FINALIZADA' ? 'green' : 'violet'}>
                  {s.stateLabel}
                </Bdg>
                <span className="whitespace-nowrap text-xs font-semibold text-ink-3">
                  {s.duration}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold ${
                    s.reportAvailable ? 'text-teal-700' : 'text-ink-3'
                  }`}
                >
                  <FileText size={14} aria-hidden="true" />
                  {s.reportAvailable ? 'Reporte disponible' : 'Reporte aún no disponible'}
                </span>
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                  className={`shrink-0 text-violet-600 transition-transform ${
                    isSelected ? 'rotate-90 xl:rotate-0' : ''
                  }`}
                />
              </div>
            </button>

            {isSelected && !wide && (
              <div
                id={`session-detail-${s.id}`}
                className="border-t border-line bg-surface-2 p-4"
              >
                <SessionActions appointmentId={s.appointmentId} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const detailContent = selectedSession && wide ? (
    <div id={`session-detail-${selectedSession.id}`}>
      <Crd className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="min-w-0">
            <h2 className="font-display truncate text-base font-semibold text-ink">
              {selectedSession.date} · {selectedSession.time}
            </h2>
            <p className="truncate text-xs font-semibold text-ink-2">
              con {selectedSession.therapist} · {selectedSession.duration}
            </p>
          </div>
          <Btn
            variant="ghost"
            size="sm"
            aria-label="Cerrar detalle de sesión"
            onClick={() => setOpenSession(null)}
          >
            <X size={16} aria-hidden="true" />
          </Btn>
        </div>
        <SessionActions appointmentId={selectedSession.appointmentId} />
      </Crd>
    </div>
  ) : undefined;

  return (
    <PageShell>
      <PageHeader
        title="Reportes de sesiones"
        description={`${childName ? `Sesiones y reportes de ${childName}. ` : ''}Los reportes aparecen cuando el profesional los firma y autoriza compartirlos. Abre una sesión para consultar o descargar su PDF.`}
        meta={
          <Bdg color="violet">
            <Calendar size={14} aria-hidden="true" />
            {childName ? `Sesiones de ${childName}` : 'Sesiones'}: {state ? '—' : sessions.length}
          </Bdg>
        }
      />
      <SplitView list={listContent} detail={detailContent} detailLabel="Detalle de la sesión" />
    </PageShell>
  );
}
