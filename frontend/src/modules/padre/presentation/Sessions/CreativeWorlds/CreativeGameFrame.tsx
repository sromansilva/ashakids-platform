import { Star, Volume2 } from 'lucide-react';
import { GameCardIcon } from './CreativeArtwork';
import { ChoiceAndFaceActivity, HoldBlowActivity, ImitateTimerActivity, SoundPadsActivity } from './CreativeInteractions';
import type { CreativeGame, CreativeRound } from './creativeContent';
import './creative-game-frame.css';

export const CREATIVE_ASHI = '/illustrations/family-ashi-wave-v88.png';

export function CreativeGameHeader({ game, round }: { game: CreativeGame; round?: number }) {
  return (
    <header className="creative-game-hero">
      <div className="creative-game-icon"><GameCardIcon icon={game.icon} /></div>
      <div>
        <h1>{game.title}</h1>
        <p>{game.description}</p>
      </div>
      {round === undefined ? (
        <img src={CREATIVE_ASHI} alt="Ashi saludando" />
      ) : (
        <div className="creative-round-box">
          <strong>Ronda {round + 1} de {game.rounds.length}</strong>
          <div aria-label={`${round} rondas completadas`}>
            {game.rounds.map((item, index) => (
              <Star key={item.id} fill={index < round ? 'currentColor' : 'none'} />
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export function CreativeGameFrame({ game, current, round, muted, onSpeak, onComplete }: {
  game: CreativeGame;
  current: CreativeRound;
  round: number;
  muted: boolean;
  onSpeak: (text: string) => void;
  onComplete: () => void;
}) {
  const isLast = round + 1 >= game.rounds.length;
  return (
    <>
      <CreativeGameHeader game={game} round={round} />
      <section className="creative-stage" aria-label={`Juego: ${game.title}`}>
        <aside className="creative-stage-guide">
          <div className="creative-speech">{current.prompt}</div>
          <img src={CREATIVE_ASHI} alt="Ashi te acompaña" />
          <button className="creative-listen asha-press asha-press-light" type="button" disabled={muted} onClick={() => onSpeak(current.prompt)}>
            <Volume2 size={18} /> Escuchar instrucción
          </button>
        </aside>
        <div className="creative-stage-activity">
          {current.kind === 'hold' && <HoldBlowActivity round={current} isLast={isLast} onComplete={onComplete} />}
          {current.kind === 'imitate' && <ImitateTimerActivity round={current} isLast={isLast} onComplete={onComplete} />}
          {current.kind === 'pads' && <SoundPadsActivity round={current} muted={muted} onSpeak={onSpeak} isLast={isLast} onComplete={onComplete} />}
          {(current.kind === 'choice' || current.kind === 'face-tap') && (
            <ChoiceAndFaceActivity round={current} muted={muted} onSpeak={onSpeak} isLast={isLast} onComplete={onComplete} />
          )}
        </div>
      </section>
    </>
  );
}
