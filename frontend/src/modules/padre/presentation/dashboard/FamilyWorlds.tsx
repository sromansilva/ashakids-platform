import { useContext, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Gamepad2 } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import type { useRemote } from '@/shared/application/hooks/useRemoteData';
import type { GameProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { DemoWorldPlayer } from '../Sessions/DemoWorldPlayer';
import { MI_MUNDO_WORLDS, type MiMundoActivity } from './mi-mundo-activities';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';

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
  const { active: soundImmersionActive } = useContext(FamilyImmersionContext);
  const client = useQueryClient();
  const [notice, setNotice] = useState('');
  const assigned = progress.data?.mundos.filter((world) => world.asignado) ?? [];
  const selectedWorld = assigned.find((world) => world.id === worldId);

  function launch(activity: MiMundoActivity) {
    setNotice('');
    if (!assigned.some((world) => world.id === activity.world)) {
      setNotice(`«${activity.name}» aparecerá disponible cuando tu terapeuta lo incluya en el plan.`);
      return;
    }
    onOpenWorld(activity.world);
  }

  if (worldId && selectedWorld) {
    return (
      <div className="mw-world-screen">
        {!soundImmersionActive && <button type="button" className="mw-back-button" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" /> Volver a Mi Mundo</button>}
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
    return <div className="mw-world-screen"><p className="mw-notice" role="status">Este mundo no está disponible porque no está asignado en el plan activo de {progress.data?.mundos.find((world) => world.id === worldId)?.name ?? 'este niño'}.</p><button type="button" className="mw-back-button" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" /> Volver a Mi Mundo</button></div>;
  }

  return (
    <div className="mw-catalog">
      <RemoteFeedback pending={progress.isPending} error={progress.error} retry={() => void progress.refetch()} />

      {notice && <p className="mw-notice" role="status">{notice}</p>}

      <div className="mw-activity-rows" role="region" aria-label="Mundos de Mi Mundo" aria-live="polite">
        <ul className="mw-activity-row mw-activity-row--worlds">
          {MI_MUNDO_WORLDS.map((activity) => {
            const world = progress.data?.mundos.find((item) => item.id === activity.world);
            return <ActivityCard key={activity.id} activity={activity} assigned={assigned.some((item) => item.id === activity.world)} recommended={Boolean(world?.recomendado_esta_semana && world.asignado)} onLaunch={() => launch(activity)} />;
          })}
        </ul>
      </div>

      {!assigned.length && progress.isSuccess && (
        <aside className="mw-plan-note" role="note">
          <img src="/illustrations/optimized/family-storybook-v88-640-384ae4ef06.webp" alt="" />
          <div><h2>Tu camino se está preparando</h2><span>Tu terapeuta podrá habilitar los mundos que acompañen los objetivos de tu niño.</span></div>
          <button type="button" onClick={onFamily}>Ir con mi familia</button>
        </aside>
      )}
    </div>
  );
}

function ActivityCard({ activity, assigned, recommended, onLaunch }: { activity: MiMundoActivity; assigned: boolean; recommended: boolean; onLaunch: () => void }) {
  const canPlay = assigned;
  const status = recommended ? 'Sugerido esta semana por tu terapeuta' : assigned ? 'Incluido en tu plan' : 'Disponible al asignarse';
  return (
    <li className={`mw-card mw-card--${activity.id}${recommended ? ' is-recommended' : ''}`}>
      <div className={`mw-card-art mw-card-art--${activity.row}`}>
        <img className="mw-card-image" src={activity.image.src} alt={`Ilustración de ${activity.name}`} loading="lazy" />
        {recommended && <span className="mw-recommended"><Check size={14} aria-hidden="true" /> Recomendado</span>}
      </div>
      <div className="mw-card-body">
        <span className="mw-card-category mw-sr-only">{activity.category}</span>
        <h2>{activity.name}</h2>
        <span className={`mw-card-status mw-sr-only${recommended ? ' is-recommended' : ''}`}>{status}</span>
        <button type="button" className="mw-play-button" onClick={onLaunch} disabled={!canPlay} title={status} aria-description={status} aria-label={`${canPlay ? 'Jugar' : 'Ver estado de'}: ${activity.name}`}>
          <Gamepad2 size={19} aria-hidden="true" /><span>{canPlay ? 'Jugar' : 'Ver plan'}</span>
        </button>
      </div>
    </li>
  );
}
