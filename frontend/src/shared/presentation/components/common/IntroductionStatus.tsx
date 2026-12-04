import { useState } from 'react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { patientsService } from '@/modules/clinica/infrastructure/clinicalService';
import { BookingDialog } from './BookingDialog';
import { RemoteFeedback } from './RemoteFeedback';
import { Btn } from './Btn';
import { ArrowRight, Sparkles } from 'lucide-react';

export function IntroductionStatus({ patientId }: { patientId: number }) {
  const query = useRemote(['journey', patientId], s => patientsService.journey(patientId, s));
  const [booking, setBooking] = useState(false);
  const state = query.data;
  const canBook = state && !state.introduccion_pendiente && (!state.introduccion_atendida || state.terapia_habilitada);

  return (
    <section
      aria-label="Primer paso de este niño"
      className="family-next-step rounded-3xl border-2 border-violet-200 bg-violet-50 p-3 sm:px-4 sm:py-3 text-ink"
    >
      <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {state && !query.error && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-violet-700"
              aria-hidden="true"
            >
              <Sparkles size={16} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs font-extrabold text-violet-700">Próximo paso ·</span>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                  {state.terapia_habilitada ? 'Listo para continuar su terapia' : 'Consulta introductoria de este niño'}
                </h2>
              </div>
              <p className="max-w-[75ch] text-xs sm:text-sm text-ink-2">
                {state.terapia_habilitada
                  ? 'Su introducción está atendida y tiene un plan guardado. Puedes agendar con cualquier terapeuta disponible.'
                  : state.introduccion_pendiente
                    ? 'Su introducción está agendada. Consulta los detalles en la agenda.'
                    : state.introduccion_atendida
                      ? 'La introducción está atendida; falta que el profesional guarde el plan.'
                      : 'Agenda su primera consulta para que el terapeuta conozca al niño y proponga un plan. Cada hijo tiene su propia introducción.'}
              </p>
            </div>
          </div>
          {canBook && (
            <Btn size="sm" className="shrink-0" onClick={() => setBooking(true)}>
              {state.terapia_habilitada ? 'Agendar cita de terapia' : 'Agendar primera consulta'}
              <ArrowRight size={15} />
            </Btn>
          )}
        </div>
      )}
      {booking && <BookingDialog patientId={patientId} close={() => setBooking(false)} />}
    </section>
  );
}
