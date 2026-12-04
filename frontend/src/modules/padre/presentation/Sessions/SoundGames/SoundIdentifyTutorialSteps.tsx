import { useState } from 'react';
import { ArrowRight, AudioLines, Check, Hand, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
import { animalById, animals, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';

type TutorialStep = 0 | 1 | 2;

export function SoundIdentifyTutorialSteps({
  audio,
  step,
  finished,
  onStepChange,
  onComplete,
  onReset,
}: {
  audio: SoundAudio;
  step: TutorialStep;
  finished: boolean;
  onStepChange: (step: TutorialStep) => void;
  onComplete: () => void;
  onReset: () => void;
}) {
  const [heardClue, setHeardClue] = useState(false);
  const [furthestStep, setFurthestStep] = useState<TutorialStep>(0);
  const [answer, setAnswer] = useState<AnimalId | null>(null);
  const [message, setMessage] = useState('Toca el botón para escuchar una pista.');
  const canPlay = !audio.muted && !audio.loading && !audio.active;
  const cat = animalById('cat');

  async function playClue(nextStep: 1 | 2) {
    if (!canPlay) return;
    setMessage('Escucha con atención…');
    const played = await audio.play('cat');
    if (!played) {
      setMessage('Puedes tocar el botón para volver a intentarlo.');
      return;
    }
    setHeardClue(true);
    setFurthestStep(current => Math.max(current, nextStep) as TutorialStep);
    setAnswer(null);
    setMessage(nextStep === 1 ? 'Ahora busca al amigo que hizo ese sonido.' : '¿Quién hizo miau? Toca su dibujo.');
    onStepChange(nextStep);
  }

  function goTo(nextStep: TutorialStep) {
    if (nextStep > furthestStep) return;
    onStepChange(nextStep);
  }

  function choose(id: AnimalId) {
    if (!heardClue || step !== 2 || !canPlay) return;
    setAnswer(id);
    if (id === 'cat') {
      setMessage('¡Sí! ¡El gato hizo miau!');
      onComplete();
      return;
    }
    setMessage('¡Puedes probar otra vez! Escucha la pista con calma.');
  }

  function replayDemo() {
    audio.stop();
    setHeardClue(false);
    setFurthestStep(0);
    setAnswer(null);
    setMessage('Toca el botón para escuchar una pista.');
    onStepChange(0);
    onReset();
  }

  const cardClass = (index: TutorialStep) =>
    `sound-tutorial-step sound-identify-step sound-identify-step--${index + 1}${step === index ? ' is-active' : ''}${furthestStep > index || (finished && index === 2) ? ' is-complete' : ''}`;

  return <section className="sound-identify-demo" aria-label="Demostración interactiva: escucha y encuentra al gato" data-demo-step={step}>
    <ol className="sound-tutorial-steps sound-identify-steps" aria-label="Pasos de ¿Quién está sonando?">
      <li className={cardClass(0)} aria-current={step === 0 ? 'step' : undefined}>
        <button type="button" className="sound-identify-number" aria-label="Paso 1: Escucha la pista" aria-pressed={step === 0} onClick={() => goTo(0)}>
          {furthestStep > 0 ? <Check size={22} aria-hidden="true"/> : '1'}
        </button>
        <strong>Escucha<br/>la pista</strong>
        <span className="sound-identify-art sound-identify-art--headphones" aria-hidden="true">
          <img src="/illustrations/sound-garden/dog-headphones-v1.png" alt="" width="400" height="400"/>
          <AudioLines className="sound-identify-wave" size={45}/>
        </span>
        <button type="button" className="sound-identify-action" aria-label="Escuchar la pista de ejemplo" disabled={!canPlay} onClick={() => void playClue(1)}>
          <Volume2 size={22} aria-hidden="true"/>
          <span>{audio.loading ? 'Escuchando…' : 'Escuchar pista'}</span>
        </button>
        <button type="button" className="sound-identify-arrow sound-identify-arrow--one" aria-label="Avanzar al paso 2" disabled={furthestStep < 1} onClick={() => goTo(1)}>
          <ArrowRight size={34} aria-hidden="true"/>
        </button>
      </li>

      <li className={cardClass(1)} aria-current={step === 1 ? 'step' : undefined}>
        <button type="button" className="sound-identify-number" aria-label="Paso 2: Busca a tu amigo" aria-pressed={step === 1} disabled={furthestStep < 1} onClick={() => goTo(1)}>
          {furthestStep > 1 ? <Check size={22} aria-hidden="true"/> : '2'}
        </button>
        <strong>Busca<br/>a tu amigo</strong>
        <span className="sound-identify-art sound-identify-art--friend" aria-hidden="true">
          <img src={cat.image} alt="" width="300" height="300"/>
          <AudioLines className="sound-identify-friend-wave" size={40}/>
        </span>
        <button type="button" className="sound-identify-action sound-identify-action--light" aria-label="Volver a escuchar la pista" disabled={!heardClue || !canPlay} onClick={() => void playClue(2)}>
          <Volume2 size={20} aria-hidden="true"/>
          <span>Oír otra vez</span>
        </button>
        <button type="button" className="sound-identify-arrow sound-identify-arrow--two" aria-label="Avanzar al paso 3" disabled={furthestStep < 2} onClick={() => goTo(2)}>
          <ArrowRight size={34} aria-hidden="true"/>
        </button>
      </li>

      <li className={cardClass(2)} aria-current={step === 2 ? 'step' : undefined}>
        <button type="button" className="sound-identify-number" aria-label="Paso 3: Toca la respuesta" aria-pressed={step === 2} disabled={furthestStep < 2} onClick={() => goTo(2)}>
          {finished ? <Check size={22} aria-hidden="true"/> : '3'}
        </button>
        <strong>Toca<br/>la respuesta</strong>
        <div className="sound-identify-choices" role="group" aria-label="Elige al animal que hizo miau">
          {animals.map(animal => <button
            key={animal.id}
            type="button"
            className={`sound-identify-choice sound-identify-choice--${animal.id}${answer === animal.id ? (animal.id === 'cat' ? ' is-correct' : ' is-try-again') : ''}`}
            aria-label={animal.name}
            aria-pressed={answer === animal.id}
            disabled={!heardClue || step !== 2 || !canPlay}
            onClick={() => choose(animal.id)}
          >
            <img src={animal.image} alt="" width="180" height="180"/>
            {animal.id === 'cat' && answer !== 'cat' && step === 2 && <Hand className="sound-identify-hand" size={29} aria-hidden="true"/>}
            {answer === animal.id && animal.id === 'cat' && <Sparkles className="sound-identify-correct-sparkle" size={24} aria-hidden="true"/>}
            {answer === animal.id && animal.id !== 'cat' && <span className="sound-identify-try-mark" aria-hidden="true">?</span>}
          </button>)}
        </div>
      </li>

    </ol>

    <footer className="sound-identify-demo-footer">
      <p className={finished ? 'is-success' : ''} role="status">
        {finished && <Star size={22} fill="currentColor" aria-hidden="true"/>}
        {audio.error || message}
      </p>
      <button type="button" className="sound-identify-replay" onClick={replayDemo}>
        <RotateCcw size={17} aria-hidden="true"/> Repetir demostración
      </button>
      {!finished && heardClue && <span className="sound-identify-step-count">Paso {step + 1} de 3</span>}
    </footer>
  </section>;
}
