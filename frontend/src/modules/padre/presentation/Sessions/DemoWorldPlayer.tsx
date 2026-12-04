import { Suspense, lazy, useState } from 'react';
import type { GameProgress, WorldProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { SoundWorld } from './SoundGames/SoundWorld';
import { WordWorld } from './WordGames/WordWorld';
import { FluencyWorld } from './FluencyGames/FluencyWorld';
import { BasicWorldPlayer } from './BasicWorldPlayer';
import './world-map.css';
import './world-touch-targets.css';

const CreativeWorld = lazy(() =>
  import('./CreativeWorlds/CreativeWorld').then(m => ({ default: m.CreativeWorld })),
);

export function DemoWorldPlayer(props: {
  world: WorldProgress;
  patientId: number;
  birthDate?: string;
  onSaved: (progress: GameProgress) => void;
  back: () => void;
}) {
  return <div className="world-touch-targets"><WorldPlayer {...props} /></div>;
}

function WorldPlayer(props: {
  world: WorldProgress;
  patientId: number;
  birthDate?: string;
  onSaved: (progress: GameProgress) => void;
  back: () => void;
}) {
  const [previousActivities, setPreviousActivities] = useState(false);

  if (props.world.id === 'HABLA' && !previousActivities) {
    return (
      <SoundWorld
        key={`${props.patientId}:${props.birthDate}`}
        patientId={props.patientId}
        birthDate={props.birthDate}
        back={props.back}
        legacy={() => setPreviousActivities(true)}
        focusedPhonemes={props.world.fonemas_recomendados ?? []}
        openRecommendedLevels={() => setPreviousActivities(true)}
      />
    );
  }

  if (props.world.id === 'LENGUAJE' && !previousActivities) {
    const focusedWordLevels = props.world.levels.flatMap(level =>
      level.target_word_id && level.fonema_objetivo
        ? [{ wordId: level.target_word_id, phoneme: level.fonema_objetivo, level: level.number }]
        : [],
    );
    return (
      <WordWorld
        key={`${props.patientId}:${props.birthDate}`}
        patientId={props.patientId}
        birthDate={props.birthDate}
        back={props.back}
        legacy={() => setPreviousActivities(true)}
        focusedPhonemes={props.world.fonemas_recomendados ?? []}
        focusedWordLevels={focusedWordLevels}
        gameVersion={props.world.version}
        onProgressSaved={props.onSaved}
      />
    );
  }

  if (props.world.id === 'FLUIDEZ' && !previousActivities) {
    return (
      <FluencyWorld
        key={`${props.patientId}:${props.birthDate}`}
        patientId={props.patientId}
        birthDate={props.birthDate}
        back={props.back}
        legacy={() => setPreviousActivities(true)}
      />
    );
  }

  if ((props.world.id === 'VOZ' || props.world.id === 'OROFACIAL') && !previousActivities) {
    return (
      <Suspense fallback={<p role="status" className="p-8 text-center font-bold text-ink-2">Preparando el mundo…</p>}>
        <CreativeWorld
          key={`${props.patientId}:${props.world.id}`}
          world={props.world.id}
          patientId={props.patientId}
          back={props.back}
          legacy={() => setPreviousActivities(true)}
        />
      </Suspense>
    );
  }

  return (
    <BasicWorldPlayer
      {...props}
      immersive={props.world.id === 'VOZ' || props.world.id === 'OROFACIAL'}
      onBackToGames={previousActivities ? () => setPreviousActivities(false) : undefined}
    />
  );
}
