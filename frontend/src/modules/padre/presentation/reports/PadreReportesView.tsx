import type { ReactNode } from 'react';
import type { usePadreReportes } from './usePadreReportes';
import { ChevronRight, Video, Building2, Calendar, FileText } from 'lucide-react';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Modal } from '@/shared/presentation/components/common/Modal';

type Props = Pick<ReturnType<typeof usePadreReportes>, 'sessions' | 'openSession' | 'setOpenSession'> & {
  childName: string;
  hasKnownCount: boolean;
  state: ReactNode;
};

export function PadreReportesView({ sessions, openSession, setOpenSession, childName, hasKnownCount, state }: Props) {
  const selectedSession = sessions.find((s) => s.id === openSession) ?? null;

  return (
    <PageShell>
      <PageHeader
        title="Reportes de sesiones"
        description={`Reportes firmados${childName ? ` de ${childName}` : ''}. Abre una sesión para ver o descargar el PDF.`}
        meta={
          <Bdg color="violet">
            <Calendar size={14} aria-hidden="true" />
            {childName ? `Sesiones de ${childName}` : 'Sesiones'}: {hasKnownCount ? sessions.length : '—'}
          </Bdg>
        }
      />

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
                aria-haspopup="dialog"
                onClick={() => setOpenSession(s.id)}
                className="flex min-h-16 w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 text-left transition-colors hover:bg-surface-2 lg:flex-nowrap"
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
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-row lg:items-center lg:gap-3">
                    <span className="whitespace-nowrap text-sm font-extrabold text-ink">
                      {s.date} · {s.time}
                    </span>
                    <span className="break-words text-sm font-semibold text-ink-2 lg:min-w-0 lg:flex-1 lg:truncate">
                      con {s.therapist}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:shrink-0">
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
                    className="shrink-0 text-violet-600"
                  />
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setOpenSession(null)}
        size="lg"
        title={selectedSession ? `${selectedSession.date} · ${selectedSession.time}` : ''}
        subtitle={
          selectedSession && (
            <div className="flex flex-wrap items-center gap-2">
              <span>
                con {selectedSession.therapist} · {selectedSession.duration}
              </span>
              <Bdg color={selectedSession.type === 'virtual' ? 'violet' : 'teal'}>
                {selectedSession.type === 'virtual' ? 'Virtual' : 'Presencial'}
              </Bdg>
              <Bdg color={selectedSession.state === 'FINALIZADA' ? 'green' : 'violet'}>
                {selectedSession.stateLabel}
              </Bdg>
            </div>
          )
        }
      >
        {selectedSession && (
          <div id={`session-detail-${selectedSession.id}`}>
            <SessionActions appointmentId={selectedSession.appointmentId} />
          </div>
        )}
      </Modal>
    </PageShell>
  );
}
