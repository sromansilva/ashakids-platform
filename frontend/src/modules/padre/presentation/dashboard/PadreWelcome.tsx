import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { learningGames } from '@/modules/mundo_asha/infrastructure/learningGames';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import { StateView, remoteErrorMessage } from '@/shared/presentation/components/common/StateView';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import type { View } from '@/shared/domain/types/navigation';
import { worldArt } from '../Sessions/worldArt';
import { FamilyLiveSessions } from './FamilyLiveSessions';
import { FamilyOnboarding } from './FamilyOnboarding';
import './family-center.css';

export function PadreWelcome(_props: {
  go: (view: View) => void;
}) {
  const navigate = useNavigate();
  const { patients, patient } = useSelectedFamilyPatient();
  const progress = useRemote(
    ['game-progress', patient?.id_paciente],
    (signal) => learningGames.progress(patient!.id_paciente, signal),
    !!patient,
  );
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [patient?.id_paciente]);

  const assigned = !progress.error ? progress.data?.mundos.filter((item) => item.asignado) ?? [] : [];
  const art = assigned[0] ? worldArt[assigned[0].id].image : 'lenguaje';

  return (
    <PageShell>
      <style>{`
        @keyframes ashi-greet-wave {
          0%, 100% { transform: rotate(0deg) scale(1); }
          25% { transform: rotate(-4deg) scale(1.03); }
          60% { transform: rotate(4deg) scale(1.03); }
        }
        .asha-greet-wave {
          animation: ashi-greet-wave 2.2s ease-in-out 1;
          transform-origin: 50% 80%;
        }
        @media (prefers-reduced-motion: reduce) {
          .asha-greet-wave { animation: none; }
        }
      `}</style>
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <PublicIllustration
          src="/illustrations/family-ashi-wave-v88.png"
          alt=""
          width={180}
          height={200}
          className="fc-ashi asha-greet-wave w-36 h-40 sm:w-44 sm:h-48"
        />
        <div>
          <h1 ref={heading} tabIndex={-1} className="fc-welcome-title font-display text-4xl sm:text-5xl font-bold text-ink tracking-tight">
            {patient ? `¡Hola, ${patient.nombres_paciente}!` : '¡Hola!'}
          </h1>
          <p className="text-lg sm:text-xl text-ink-2 mt-2 font-semibold">¿Qué te gustaría explorar?</p>
        </div>
      </div>

      <FamilyLiveSessions />
      {patients.error ? (
        <StateView
          variant="error"
          message={patients.error instanceof Error && patients.error.message ? patients.error.message : remoteErrorMessage(patients.error, 'No pudimos cargar tu espacio familiar. Intenta de nuevo.')}
          onRetry={() => void patients.refetch()}
        />
      ) : patients.isPending ? (
        <StateView variant="loading" text="Cargando datos…" />
      ) : null}

      <FamilyOnboarding />

      {!patients.error && !patients.isPending && patient && (
        progress.error ? (
          <StateView
            variant="error"
            message={progress.error instanceof Error && progress.error.message ? progress.error.message : remoteErrorMessage(progress.error, 'No pudimos cargar tu mundo asignado. Intenta de nuevo.')}
            onRetry={() => void progress.refetch()}
          />
        ) : progress.isPending ? (
          <StateView variant="loading" text="Cargando tu mundo…" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-6">
            <Crd tone="violet" className="!rounded-[32px] p-6 sm:p-8 flex flex-col items-center text-center justify-between">
              <PublicIllustration
                src={`/illustrations/world-${art}-v54.png`}
                alt=""
                width={640}
                height={380}
                sizes="(max-width: 767px) 90vw, 600px"
                className="fc-destination-art mb-4"
              />
              <div className="w-full flex flex-col items-center">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">Mi mundo</h2>
                <p className="text-base sm:text-lg text-ink-2 mt-1.5 font-semibold">
                  {assigned.length === 1 ? assigned[0].name : 'Juega y descubre'}
                </p>
                <Btn
                  variant="primary"
                  size="lg"
                  className="mt-5 min-w-[220px]"
                  onClick={() => navigate('/padre?section=world')}
                >
                  Jugar
                  <ArrowRight size={22} aria-hidden="true" />
                </Btn>
              </div>
            </Crd>
            <Crd tone="teal" className="!rounded-[32px] p-6 sm:p-8 flex flex-col items-center text-center justify-between">
              <PublicIllustration
                src="/illustrations/family-storybook-v88.png"
                alt=""
                width={380}
                height={380}
                sizes="(max-width: 767px) 80vw, 380px"
                className="fc-destination-art max-w-[260px] mb-4"
              />
              <div className="w-full flex flex-col items-center">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">Mi camino</h2>
                <p className="text-base sm:text-lg text-ink-2 mt-1.5 font-semibold">
                  Mira tus cuentos y logros
                </p>
                <Btn
                  variant="teal"
                  size="lg"
                  className="mt-5 min-w-[220px]"
                  onClick={() => navigate('/padre?section=journey')}
                >
                  Ver mi camino
                </Btn>
              </div>
            </Crd>
          </div>
        )
      )}
    </PageShell>
  );
}

