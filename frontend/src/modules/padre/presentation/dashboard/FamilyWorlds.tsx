import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Award, Gamepad2, Sparkles, Star } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import type { useRemote } from '@/shared/application/hooks/useRemoteData';
import type { GameProgress, WorldProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import type { WorldArea } from '@/modules/clinica/domain/clinical';
import { DemoWorldPlayer } from '../Sessions/DemoWorldPlayer';
import { MI_MUNDO_WORLDS, type MiMundoActivity } from './mi-mundo-activities';
import './mi-mundo-cards.css';

const worldToneStyles: Record<WorldArea, string> = {
  HABLA: '!bg-orange-50 !border-2 !border-orange-200 !shadow-[0_var(--press)_0_var(--color-orange-200)]',
  LENGUAJE: '!bg-violet-50 !border-2 !border-violet-200 !shadow-[0_var(--press)_0_var(--color-violet-200)]',
  VOZ: '!bg-teal-50 !border-2 !border-teal-200 !shadow-[0_var(--press)_0_var(--color-teal-200)]',
  FLUIDEZ: '!bg-ok-soft !border-2 !border-ok/30 !shadow-[0_var(--press)_0_var(--color-ok-soft)]',
  OROFACIAL: '!bg-pink-world-soft !border-2 !border-pink-world/30 !shadow-[0_var(--press)_0_var(--color-pink-world-soft)]',
};

export function FamilyWorlds({
  patientId,
  progress,
  worldId,
  onOpenWorld,
  onBack,
  onFamily,
  birthDate,
}: {
  patientId: number;
  progress: ReturnType<typeof useRemote<GameProgress>>;
  worldId: string | null;
  onOpenWorld: (id: NonNullable<MiMundoActivity['world']>) => void;
  onBack: () => void;
  onFamily: () => void;
  birthDate?: string | null;
}) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [notice, setNotice] = useState('');
  const hasError = Boolean(progress.error);
  const assigned = progress.data?.mundos.filter((world) => world.asignado) ?? [];
  const selectedWorld = assigned.find((world) => world.id === worldId);
  const orderedWorlds = [...MI_MUNDO_WORLDS].sort((a, b) => {
    const aAssigned = assigned.some((item) => item.id === a.world) ? 0 : 1;
    const bAssigned = assigned.some((item) => item.id === b.world) ? 0 : 1;
    return aAssigned - bAssigned;
  });

  function launch(activity: MiMundoActivity) {
    setNotice('');
    if (hasError) {
      setNotice('No pudimos verificar la asignación de este mundo. Reintenta la carga.');
      return;
    }
    if (!assigned.some((world) => world.id === activity.world)) {
      setNotice(`«${activity.name}» aparecerá disponible cuando tu terapeuta lo incluya en el plan.`);
      return;
    }
    onOpenWorld(activity.world);
  }

  if (worldId && hasError) {
    return (
      <div className="mw-world-screen">
        <RemoteFeedback pending={progress.isPending} error={progress.error} retry={() => void progress.refetch()} />
        <p className="mw-notice" role="status">
          No pudimos verificar si este mundo está asignado en el plan activo. Reintenta la carga antes de jugar.
        </p>
        <Btn variant="outline" size="sm" className="mw-back-button" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" /> Volver a Mi mundo
        </Btn>
      </div>
    );
  }

  if (worldId && selectedWorld) {
    return (
      <div className="mw-world-screen">
        <DemoWorldPlayer
          key={`${patientId}:${selectedWorld.id}`}
          world={selectedWorld}
          patientId={patientId}
          birthDate={birthDate ?? undefined}
          back={onBack}
          onSaved={(value) => client.setQueryData([user?.id_usuario, 'game-progress', patientId], value)}
        />
      </div>
    );
  }

  if (worldId && progress.isSuccess && !selectedWorld) {
    return (
      <div className="mw-world-screen">
        <p className="mw-notice" role="status">
          Este mundo no está disponible porque no está asignado en el plan activo de {progress.data?.mundos.find((world) => world.id === worldId)?.name ?? 'este niño'}.
        </p>
        <Btn variant="outline" size="sm" className="mw-back-button" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" /> Volver a Mi mundo
        </Btn>
      </div>
    );
  }

  return (
    <div className="mw-catalog">
      <RemoteFeedback pending={progress.isPending} error={progress.error} retry={() => void progress.refetch()} />

      {notice && <p className="mw-notice" role="status">{notice}</p>}

      <div className="mw-activity-rows" role="region" aria-label="Mundos de Mi Mundo" aria-live="polite">
        <ul className="mw-activity-row mw-activity-row--worlds">
          {orderedWorlds.map((activity) => {
            const world = progress.data?.mundos.find((item) => item.id === activity.world);
            return (
              <ActivityCard
                key={activity.id}
                activity={activity}
                world={world}
                assigned={assigned.some((item) => item.id === activity.world)}
                recommended={Boolean(world?.recomendado_esta_semana && world.asignado)}
                unverified={hasError}
                onLaunch={() => launch(activity)}
              />
            );
          })}
        </ul>
        <p className="text-xs text-ink-3 mt-3" role="note">
          Las actividades adaptativas se registran aparte y no suman niveles básicos ni XP.
        </p>
      </div>

      {!assigned.length && progress.isSuccess && (
        <Crd tone="violet" className="mw-plan-note !rounded-3xl">
          <aside className="flex items-center gap-3 w-full" role="note">
            <img src="/illustrations/optimized/family-storybook-v88-640-384ae4ef06.webp" alt="" />
            <div><h2 className="font-display text-ink">Tu camino se está preparando</h2><span className="text-ink-2">Tu terapeuta podrá habilitar los mundos que acompañen los objetivos de tu niño.</span></div>
            <Btn variant="outline" size="md" onClick={onFamily}>Ir con mi familia</Btn>
          </aside>
        </Crd>
      )}
    </div>
  );
}

function ActivityCard({
  activity,
  world,
  assigned,
  recommended,
  unverified,
  onLaunch,
}: {
  activity: MiMundoActivity;
  world?: WorldProgress;
  assigned: boolean;
  recommended: boolean;
  unverified: boolean;
  onLaunch: () => void;
}) {
  const canPlay = assigned && !unverified;
  const status = recommended
    ? 'Sugerido esta semana por tu terapeuta'
    : assigned
      ? 'Incluido en tu plan'
      : 'Disponible cuando tu terapeuta lo asigne';
  const basicLevelNumbers = new Set(world?.levels.map((level) => level.number) ?? []);
  const totalLevels = basicLevelNumbers.size;
  const completedCount = world
    ? world.completados.filter((levelNumber) => levelNumber !== 999 && basicLevelNumbers.has(levelNumber)).length
    : 0;
  const hasMedal = Boolean(world?.medalla);
  const showProgress = canPlay && Boolean(world) && totalLevels > 0;

  const cardTone = canPlay
    ? worldToneStyles[activity.world]
    : '!bg-surface !border-2 !border-line !shadow-[0_var(--press)_0_var(--color-line)]';

  return (
    <li className={`mw-card mw-card--${activity.id} !rounded-[32px] ${cardTone}${recommended ? ' is-recommended !border-orange-500' : ''}${!canPlay ? ' is-locked' : ''}`}>
      <div className={`mw-card-art mw-card-art--${activity.row} !rounded-[24px]`}>
        <img className="mw-card-image" src={activity.image.src} alt={`Ilustración de ${activity.name}`} loading="lazy" />
        {recommended && (
          <span className="mw-recommended">
            <Sparkles size={13} aria-hidden="true" /> Recomendado por tu terapeuta
          </span>
        )}
      </div>
      <div className="mw-card-body">
        <div className="mw-card-meta">
          <span className="mw-card-category text-xs font-bold">{activity.category}</span>
          {showProgress && (
            <span
              className="mw-card-progress"
              aria-label={`${completedCount} de ${totalLevels} niveles básicos completados${hasMedal ? ', medalla obtenida' : ''}`}
            >
              <Star size={12} aria-hidden="true" className={completedCount > 0 ? 'mw-progress-star is-filled' : 'mw-progress-star'} />
              <span>{completedCount} de {totalLevels} niveles básicos</span>
              {hasMedal && <Award size={12} aria-hidden="true" className="mw-progress-medal" />}
            </span>
          )}
        </div>
        <h2 className={`font-display ${canPlay ? 'text-ink' : 'text-ink-2'}`}>{activity.name}</h2>
        {unverified ? (
          <div className="mw-discover-badge">
            <Bdg color="gray">Asignación sin confirmar</Bdg>
          </div>
        ) : !canPlay ? (
          <div className="mw-discover-badge">
            <Bdg color="gray">Por descubrir con tu terapeuta</Bdg>
          </div>
        ) : (
          <span className={`mw-card-status mw-sr-only${recommended ? ' is-recommended' : ''}`}>{status}</span>
        )}
        {canPlay && (
          <button
            type="button"
            className="mw-play-button mw-play-button--playable asha-press asha-press-violet"
            onClick={onLaunch}
            title={status}
            aria-description={status}
            aria-label={`Jugar: ${activity.name}`}
          >
            <Gamepad2 size={19} aria-hidden="true" />
            <span>Jugar</span>
          </button>
        )}
      </div>
    </li>
  );
}
