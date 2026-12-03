import { useEffect, useState } from 'react';
import { ArrowRight, Check, Star, Volume2 } from 'lucide-react';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { speakForChild } from '../speakForChild';
import { SaveNotice, WorldCelebration, WorldHeader, WorldTutorial } from '../shared/WorldJourney';
import { creativeGames, type CreativeGame, type World } from './creativeContent';
import { GameCardIcon } from './CreativeArtwork';
import { ChoiceAndFaceActivity, HoldBlowActivity, ImitateTimerActivity, SoundPadsActivity } from './CreativeInteractions';
import './creative-world.css';

export function CreativeWorld({
  world,
  patientId,
  back,
  legacy,
}: {
  world: World;
  patientId: number;
  back: () => void;
  legacy: () => void;
}) {
  const voice = world === 'VOZ';
  const [game, setGame] = useState<CreativeGame | null>(null);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [muted, setMuted] = useState(false);
  const [visited, setVisited] = useState<string[]>([]);
  const practice = usePracticeActivityLog(patientId, world);

  const current = game?.rounds[round];
  const worldTitle = voice ? 'El Estudio de la Voz' : 'El Laboratorio de los Gestos';
  const worldSubtitle = voice ? '¡Juguemos con el soplo, el eco y las historias!' : '¡Descubramos caritas, emociones y gestos!';
  const worldGames = creativeGames[world];

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function speakSafe(text: string) {
    if (!muted) speakForChild(text);
  }

  function open(item: CreativeGame | null) {
    window.speechSynthesis?.cancel();
    setGame(item);
    setTutorial(Boolean(item));
    setRound(0);
    setDone(false);
    if (item) practice.begin();
  }

  function next() {
    if (!game) return;
    window.speechSynthesis?.cancel();
    if (round + 1 < game.rounds.length) {
      setRound(round + 1);
    } else {
      setDone(true);
      setVisited((prev) => (prev.includes(game.id) ? prev : [...prev, game.id]));
      void practice.record(game.id);
    }
  }

  return (
    <section
      className={`creative-world ${voice ? 'creative-world--voice' : 'creative-world--gestures'}`}
      aria-label={voice ? 'El estudio de la voz' : 'El laboratorio de los gestos'}
    >
      <WorldHeader
        title={worldTitle}
        destination={game ? 'juegos' : 'mundos'}
        onBack={() => (game ? open(null) : back())}
        muted={muted}
        onMute={() => {
          if (!muted) window.speechSynthesis?.cancel();
          setMuted(!muted);
        }}
        onSpeak={() =>
          speakSafe(
            current?.prompt ??
              (game ? game.description : `${worldTitle}. Elige un juego para comenzar.`),
          )
        }
      />

      {!game ? (
        <>
          <header className="creative-hero">
            <div>
              <span className="creative-kicker">Un mundo para descubrir</span>
              <h2>{worldTitle}</h2>
              <p>{worldSubtitle}</p>
            </div>
            <div className="creative-mascot" aria-hidden="true">
              <img
                src={voice ? '/illustrations/world-voz-v54.png' : '/illustrations/world-orofacial-v54.png'}
                alt=""
              />
            </div>
          </header>

          <div className="creative-intro">
            <h3>¡Elige tu aventura!</h3>
            <SaveNotice state="idle" />
          </div>

          <div className="creative-grid">
            {worldGames.map((item, idx) => {
              const isVisited = visited.includes(item.id);
              return (
                <button
                  className="creative-card"
                  type="button"
                  key={item.id}
                  onClick={() => open(item)}
                  aria-label={`Jugar ${item.title}${isVisited ? ', completado en esta visita' : ''}`}
                >
                  <span className="creative-card-top">
                    <span className="creative-card-number">{idx + 1}</span>
                    <span className="creative-card-badge">{item.badge}</span>
                  </span>
                  <span className="creative-card-art" aria-hidden="true">
                    <GameCardIcon icon={item.icon} />
                  </span>
                  <strong>{item.title}</strong>
                  <span className="creative-card-desc">{item.description}</span>
                  {isVisited && (
                    <span className="creative-card-done">
                      <Check size={15} aria-hidden="true" /> Jugado hoy
                    </span>
                  )}
                  <span className="creative-card-cta">
                    <span>¡Jugar!</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>

          <details className="creative-family">
            <summary>Para la familia</summary>
            <p>
              Estas actividades son lúdicas y no evalúan la voz, los movimientos ni el desarrollo.
              Pueden parar en cualquier momento. Al finalizar se registra la participación; no usan
              micrófono ni cámara.
            </p>
            <button type="button" onClick={legacy}>
              Abrir niveles asignados
            </button>
          </details>
        </>
      ) : tutorial ? (
        <WorldTutorial
          description={game.description}
          muted={muted}
          onSpeak={() => speakSafe(game.description)}
          onStart={() => setTutorial(false)}
        />
      ) : done ? (
        <WorldCelebration
          state={practice.state}
          retry={() => void practice.retry()}
          replay={() => open(game)}
          back={() => open(null)}
        />
      ) : (
        current && (
          <div className="creative-panel">
            <div className="creative-progress">
              <span>{game.title}</span>
              <span>
                Ronda {round + 1} de {game.rounds.length}
              </span>
            </div>

            <div className="creative-progress-track">
              <span style={{ width: `${(round / game.rounds.length) * 100}%` }} />
            </div>

            <div className="creative-stars" aria-label={`${round} rondas completadas`}>
              {game.rounds.map((r, i) => (
                <Star key={r.id} size={26} fill={i < round ? 'currentColor' : 'none'} aria-hidden="true" />
              ))}
            </div>

            <h2>{current.prompt}</h2>

            <button
              type="button"
              disabled={muted}
              className="creative-listen"
              onClick={() => speakSafe(current.prompt)}
            >
              <Volume2 size={20} aria-hidden="true" />
              <span>Escuchar instrucción</span>
            </button>

            {current.kind === 'hold' && (
              <HoldBlowActivity
                round={current}
                isLast={round + 1 >= game.rounds.length}
                onComplete={next}
              />
            )}

            {current.kind === 'imitate' && (
              <ImitateTimerActivity
                round={current}
                isLast={round + 1 >= game.rounds.length}
                onComplete={next}
              />
            )}

            {current.kind === 'pads' && (
              <SoundPadsActivity
                round={current}
                muted={muted}
                onSpeak={speakSafe}
                isLast={round + 1 >= game.rounds.length}
                onComplete={next}
              />
            )}

            {(current.kind === 'choice' || current.kind === 'face-tap') && (
              <ChoiceAndFaceActivity
                round={current}
                muted={muted}
                onSpeak={speakSafe}
                isLast={round + 1 >= game.rounds.length}
                onComplete={next}
              />
            )}
          </div>
        )
      )}
    </section>
  );
}
