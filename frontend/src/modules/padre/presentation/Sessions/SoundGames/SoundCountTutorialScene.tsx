import { useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { animalById } from './soundContent';
import type { SoundAudio } from './useSoundAudio';

export function SoundCountTutorialScene({ audio, onStepChange, onComplete }: {
  audio: SoundAudio;
  onStepChange: (step: 0 | 1 | 2) => void;
  onComplete: () => void;
}) {
  const [count, setCount] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const playing = useRef(false);

  const playChick = async () => {
    if (playing.current || audio.muted) return;
    playing.current = true;
    try {
      if (!await audio.play('chick')) return;
      const next = Math.min(count + 1, 3);
      setCount(next);
      onStepChange(next === 3 ? 2 : 1);
    } finally {
      playing.current = false;
    }
  };

  return <>
    <p className="sound-tutorial-demo-prompt" aria-live="polite">
      {answer === 3 ? '¡Muy bien! Escuchaste tres sonidos.' : answer ? 'Casi. Cuenta los sonidos e inténtalo otra vez.' : count === 3 ? '¡Muy bien! ¿Cuántos sonidos escuchaste?' : 'Pulsa tres veces para practicar: cuenta cada sonido del pollito.'}
    </p>
    <div className="count-tutorial-practice-row">
      <div className="count-tutorial-indicators" role="status" aria-label={count + ' de 3 sonidos escuchados'}>
        {[0, 1, 2].map(index => <span key={index} className={index < count ? 'is-on' : ''}><Volume2 aria-hidden="true" /></span>)}
      </div>
      <button type="button" className={'count-tutorial-chick ' + (audio.active === 'chick' ? 'is-playing' : '')}
        aria-label="Escuchar al pollito" disabled={audio.muted || audio.loading || !!audio.active}
        onClick={() => void playChick()}>
        <img src={animalById('chick').image} alt="" />
        <strong>Pollito</strong>
      </button>
    </div>
    <div className="count-tutorial-answers" aria-label="Elige cuántos sonidos escuchaste">
      {[1, 2, 3].map(value => <button type="button" key={value} disabled={count < 3 || answer === 3}
        className={answer === value ? value === 3 ? 'is-correct' : 'is-incorrect' : ''}
        aria-label={value + (value === 1 ? ' sonido' : ' sonidos')}
        onClick={() => { setAnswer(value); if (value === 3) onComplete(); }}>{value}</button>)}
    </div>
  </>;
}
