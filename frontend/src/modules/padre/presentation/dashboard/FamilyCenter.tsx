import { useContext, useEffect, useRef } from 'react';
import { useSearchParams, Navigate, useNavigate } from 'react-router-dom';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { learningGames } from '@/modules/mundo_asha/infrastructure/learningGames';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import type { View } from '@/shared/domain/types/navigation';
import type { WorldArea } from '@/modules/clinica/domain/clinical';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import { FamilyWorlds } from './FamilyWorlds';
import { FamilyChildJourney, FamilyAdultArea } from './FamilyCenterSections';
import './family-center.css';
import './mi-mundo.css';

type Section = 'world' | 'journey' | 'family';
const sectionTitles = { world: 'Mi mundo', journey: 'Mi Camino ASHA', family: 'Para mi familia' };

export function FamilyCenter({ go, familyName }: { go: (view: View) => void; familyName?: string }) {
  const routerNavigate = useNavigate();
  const { patients, patient } = useSelectedFamilyPatient();
  const { active: soundImmersionActive } = useContext(FamilyImmersionContext);
  const progress = useRemote(
    ['game-progress', patient?.id_paciente],
    (signal) => learningGames.progress(patient!.id_paciente, signal),
    !!patient,
  );
  const [search, setSearch] = useSearchParams();
  const requestedSection = search.get('section');
  const section = ['world', 'journey', 'family'].includes(requestedSection ?? '')
    ? (requestedSection as Section)
    : null;
  const world = search.get('world');
  const heading = useRef<HTMLHeadingElement>(null);
  const previousSection = useRef(`${section ?? ''}:${world ?? ''}`);

  useEffect(() => {
    const destination = `${section ?? ''}:${world ?? ''}`;
    if (previousSection.current !== destination) {
      const target = heading.current ?? document.querySelector<HTMLElement>('.family-center h1');
      target?.focus({ preventScroll: true });
      target?.closest('.family-center')?.scrollIntoView({ block: 'start' });
    }
    previousSection.current = destination;
  }, [section, world]);

  if (!section) {
    return <Navigate to="/padre/welcome" replace />;
  }

  function open(next: Section | null, nextWorld?: WorldArea) {
    const params = new URLSearchParams();
    if (next) params.set('section', next);
    if (nextWorld) params.set('world', nextWorld);
    setSearch(params);
  }

  const navigate = (view: View) => (view === 'mundo-asha' ? open('world') : go(view));
  const showWelcome = section === 'world' && !(Boolean(world) && soundImmersionActive);
  const childFirstName = patient?.nombres_paciente?.trim().split(/\s+/)[0];

  return (
    <section className={`family-center${section === 'world' ? (world ? ' family-center--world-open' : ' family-center--world-list') : ''}${section === 'journey' ? ' family-center--journey' : ''}`}>
      {showWelcome && <div className={`fc-welcome fc-welcome--small${section === 'world' && !world ? ' mw-world-hero' : ''}`}>
        {section === 'world' && !world && <img className="mw-hero-child" src="/illustrations/mi-mundo-asha/nino-brazos-abiertos-3d-v1.webp" alt="" />}
        {section === 'world' && !world ? (
          <div className="mw-hero-ashi-group">
            <PublicIllustration
              src="/illustrations/family-ashi-wave-v88.png"
              alt=""
              width={160}
              height={180}
              className="fc-ashi mw-hero-ashi"
            />
            <span className="mw-hero-bubble">
              {childFirstName
                ? `¡Hola, ${childFirstName}! ¿A qué mundo vamos hoy?`
                : '¡Hola! ¿A qué mundo vamos hoy?'}
            </span>
          </div>
        ) : (
          <PublicIllustration
            src="/illustrations/family-ashi-wave-v88.png"
            alt=""
            width={160}
            height={180}
            className="fc-ashi"
          />
        )}
        <div className={section === 'world' && !world ? 'mw-hero-copy' : undefined}>
          <h1 ref={heading} tabIndex={-1} className="font-display">
            {sectionTitles[section]}
          </h1>
          <p>
            {section === 'world'
              ? world
                ? 'Elige una aventura para explorar.'
                : 'Juega, explora y descubre nuevas formas de comunicarte.'
              : 'El acompañamiento de tu familia, en un solo lugar.'}
          </p>
        </div>
      </div>}
      {section !== 'journey' && !soundImmersionActive && <RemoteFeedback pending={patients.isPending} error={patients.error} retry={() => void patients.refetch()} />}
      {patient && !patients.error && section === 'world' && (
        <FamilyWorlds
          patientId={patient.id_paciente}
          progress={progress}
          worldId={world}
          birthDate={patient.fecha_nacimiento}
          onOpenWorld={(id) => open('world', id)}
          onBack={() => open('world')}
          onFamily={() => open('family')}
        />
      )}
      {section === 'journey' && (
        <FamilyChildJourney
          key={patient?.id_paciente ?? 'empty'}
          go={navigate}
          headingRef={heading}
        />
      )}
      {!patient && !patients.error && !patients.isPending && section === 'journey' && (
        <Crd tone="plain" className="fc-empty my-6 mx-auto max-w-xl p-8 text-center sm:p-12">
          <h2 className="font-display text-2xl font-bold text-ink">Aún no hay un perfil registrado</h2>
          <p className="mt-2 text-ink-2">
            Registra el perfil de tu hijo o hija para comenzar su camino y seguir su evolución.
          </p>
          <Btn
            variant="primary"
            size="lg"
            className="mt-6"
            onClick={() => routerNavigate('/padre/config?tab=hijos')}
          >
            Añadir a mi hijo o hija
          </Btn>
        </Crd>
      )}
      {!patients.error && section === 'family' && (
        <FamilyAdultArea
          key={patient?.id_paciente ?? 'empty'}
          go={navigate}
          familyName={familyName}
        />
      )}
    </section>
  );
}
