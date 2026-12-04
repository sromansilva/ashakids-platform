import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { speakForChild } from '../speakForChild';
import { WorldCelebration, WorldHeader } from '../shared/WorldJourney';
import { creativeGames, type CreativeGame, type World } from './creativeContent';
import { CreativeMenu } from './CreativeMenu';
import { CreativeTutorial } from './CreativeTutorial';
import { CreativeGameFrame } from './CreativeGameFrame';
import './creative-world.css';

export function CreativeWorld({ world, patientId, back, legacy }: {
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
  const { setActive } = useContext(FamilyImmersionContext);
  const worldRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    setActive(true);
    return () => setActive(false);
  }, [setActive]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  useLayoutEffect(() => {
    const resetScroll = () => {
      let element = worldRef.current?.parentElement;
      while (element) {
        if (element.scrollTop) element.scrollTop = 0;
        element = element.parentElement;
      }
    };
    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(frame);
  }, [game, tutorial, done]);

  const current = game?.rounds[round];
  const title = voice ? 'El Estudio de la Voz' : 'El Laboratorio de los Gestos';
  const subtitle = voice
    ? '¡Juguemos con el soplo, el eco y las historias!'
    : '¡Descubramos caritas, emociones y gestos!';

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
      setVisited(prev => prev.includes(game.id) ? prev : [...prev, game.id]);
      void practice.record(game.id);
    }
  }

  return (
    <section ref={worldRef} className={`creative-world ${voice ? 'creative-world--voice' : 'creative-world--gestures'}`} aria-label={title}>
      <div className="creative-shell">
        <WorldHeader
          title={title}
          destination={game ? 'juegos' : 'mundos'}
          onBack={() => game ? open(null) : back()}
          muted={muted}
          onMute={() => {
            if (!muted) window.speechSynthesis?.cancel();
            setMuted(!muted);
          }}
          onSpeak={() => speakSafe(tutorial && game ? game.steps.join(' ') : current?.prompt ?? `${title}. Elige un juego para comenzar.`)}
        />
        {!game && (
          <CreativeMenu title={title} subtitle={subtitle} games={creativeGames[world]} visited={visited} onSelect={open} onLegacy={legacy} />
        )}
        {game && done && (
          <WorldCelebration state={practice.state} retry={() => void practice.retry()} replay={() => open(game)} back={() => open(null)} />
        )}
        {game && !done && tutorial && (
          <CreativeTutorial game={game} muted={muted} onSpeak={() => speakSafe(game.steps.join(' '))} onStart={() => setTutorial(false)} />
        )}
        {game && !done && !tutorial && current && (
          <CreativeGameFrame game={game} current={current} round={round} muted={muted} onSpeak={speakSafe} onComplete={next} />
        )}
      </div>
    </section>
  );
}
