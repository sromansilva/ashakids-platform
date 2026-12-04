import { useCallback, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Check, Hand, Headphones, Music2, Play, Star, Volume2, VolumeX } from 'lucide-react';
import { animalById, type AnimalId } from './soundContent';
import { ExploreTutorialSteps, SoundTutorialScene } from './SoundTutorialScene';
import { SoundIdentifyTutorialSteps } from './SoundIdentifyTutorialSteps';
import { TrainStepArt } from './SoundTrainTutorialScene';
import { SoundPairsTutorial } from './SoundPairsTutorial';
import type { SoundGameId } from './soundGames';
import type { SoundAudio } from './useSoundAudio';
import './sound-tutorial.css';
import './sound-tutorial-memory.css';
import './sound-tutorial-explore.css';
import './sound-tutorial-identify.css';
import './sound-tutorial-same.css';
import './sound-tutorial-train.css';
import './sound-tutorial-count.css';

type TutorialStep = 0 | 1 | 2;

const stepNames: Record<SoundGameId, readonly [string, string, string]> = {
  explore: ['Toca a un amigo', 'Escucha su sonido', 'Descubre a los demás'],
  identify: ['Escucha la pista', 'Busca a tu amigo', 'Toca la respuesta'],
  pairs2: ['Toca una ficha', 'Escucha su sonido', 'Busca a su amigo'],
  pairs3: ['Toca una ficha', 'Escucha su sonido', 'Busca a su amigo'],
  same: ['Escucha el primero', 'Escucha el segundo', 'Compara los sonidos'],
  sequence: ['Escucha el tren', 'Recuerda el orden', 'Llena los vagones'],
  count: ['Escucha al pollito', 'Cuenta sus sonidos', 'Elige cuántos oíste'],
  memory: ['Voltea una ficha', 'Escucha su sonido', 'Encuentra su pareja'],
  missing: ['Mira a los amigos', 'Escucha la ronda', 'Busca quién falta'],
  order: ['Escucha la fila', 'Mira el lugar', 'Elige quién sonó'],
  odd: ['Escucha el coro', 'Compara los sonidos', 'Encuentra al distinto'],
};

const subtitles: Record<SoundGameId, string> = {
  explore: '¡Cuatro amigos tienen algo que contarte!',
  identify: 'Escucha una pista y encuentra a su amigo.',
  pairs2: 'Cada sonido tiene un amigo que lo espera.',
  pairs3: 'Escucha con calma y encuentra cada pareja.',
  same: 'Dos amigos te esperan para comparar sus sonidos.',
  sequence: 'El tren guarda un lugar para cada sonido.',
  count: 'Un amigo suena y tú puedes contarlo.',
  memory: 'Las parejas se esconden entre sonidos.',
  missing: 'Un amigo se quedó calladito.',
  order: 'Cada amigo ocupa un lugar en la fila.',
  odd: 'En el coro hay un sonido diferente.',
};

const animalsByGame: Record<SoundGameId, readonly AnimalId[]> = {
  explore: ['cow', 'cat', 'dog', 'chick'],
  identify: ['cow', 'cat', 'dog', 'chick'],
  pairs2: ['cow', 'cat'],
  pairs3: ['cow', 'cat', 'dog'],
  same: ['cow', 'dog'],
  sequence: ['cow', 'cat', 'dog'],
  count: ['chick'],
  memory: ['cow', 'cat'],
  missing: ['cow', 'cat', 'dog'],
  order: ['cat', 'cow', 'dog'],
  odd: ['cow', 'dog'],
};

export function SoundTutorial({
  title,
  gameId,
  gameImage,
  audio,
  muted,
  volume,
  onBack,
  onToggleMuted,
  onVolumeChange,
  onSpeak,
  onStart,
  onDemoComplete,
}: {
  title: string;
  gameId: SoundGameId;
  gameImage: string;
  audio: SoundAudio;
  muted: boolean;
  volume: number;
  onBack: () => void;
  onToggleMuted: () => void;
  onVolumeChange: (volume: number) => void;
  onSpeak: () => void;
  onStart: () => void;
  onDemoComplete: () => void;
}) {
  const [step, setStep] = useState<TutorialStep>(0);
  const [trainProgress, setTrainProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [demoRun, setDemoRun] = useState(0);
  const completedOnce = useRef(false);

  const advanceStep = useCallback((next: TutorialStep) => {
    setStep(current => next > current ? next : current);
  }, []);
  const changeStep = useCallback((next: TutorialStep) => setStep(next), []);
  const resetIdentifyDemo = useCallback(() => {
    completedOnce.current = false;
    setFinished(false);
    setStep(0);
  }, []);

  const completeDemo = useCallback(() => {
    if (completedOnce.current) return;
    completedOnce.current = true;
    setFinished(true);
    setStep(2);
    onDemoComplete();
  }, [onDemoComplete]);

  const featuredAnimals = animalsByGame[gameId];
  const labels = stepNames[gameId];
  if (gameId === 'pairs3') return <SoundPairsTutorial
    title={title}
    audio={audio}
    volume={volume}
    onBack={onBack}
    onToggleMuted={onToggleMuted}
    onVolumeChange={onVolumeChange}
    onSpeak={onSpeak}
    onStart={onStart}
    onDemoComplete={onDemoComplete}
  />;
  const startAction = (
    <div className="sound-tutorial-start-row">
      <p>{finished ? 'Cuando quieras, puedes jugar.' : 'Explora y escucha a tu ritmo.'}</p>
      <button type="button" className="sound-tutorial-start asha-press asha-press-violet" onClick={onStart}>
        <Play size={22} fill="currentColor" aria-hidden="true" />
        ¡Vamos a jugar!
      </button>
    </div>
  );

  return (
    <div className="sound-tutorial-screen" data-game-id={gameId} aria-label={`Tutorial interactivo: ${title}`}>
      <div className="sound-tutorial-landscape" aria-hidden="true" />
      {(gameId === 'explore' || gameId === 'same' || gameId === 'memory') && <img className="sound-tutorial-owl" src={gameId === 'memory' ? '/illustrations/sound-garden/echo-owl-reference.png' : '/illustrations/sound-garden/owl-stump-tutorial-v1.png'} alt="" aria-hidden="true"/>}

      <button type="button" className="sound-tutorial-back asha-press asha-press-light" onClick={onBack}>
        <ArrowLeft size={20} aria-hidden="true" />
        Volver a los juegos
      </button>

      <div className="sound-tutorial-audio" aria-label="Control de sonido">
        <button
          type="button"
          className="sound-tutorial-audio-toggle asha-press asha-press-light"
          aria-pressed={!muted}
          aria-label={muted ? 'Sonido desactivado' : 'Sonido activado'}
          onClick={onToggleMuted}
        >
          {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
          <span>Sonido {muted ? 'desactivado' : 'activado'}</span>
        </button>
        <label className="sound-tutorial-volume">
          <span>Volumen</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={Math.round(volume * 100)}
            aria-label="Volumen general"
            onChange={(event) => onVolumeChange(Number(event.currentTarget.value) / 100)}
          />
          <span>{Math.round(volume * 100)}%</span>
        </label>
      </div>

      <header className="sound-tutorial-heading">
        <div className="sound-tutorial-plaque">
          <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
          {gameId === 'explore' && <img className="sound-tutorial-plaque-instrument" src="/illustrations/sound-garden/xylophone-v1.png" alt="" aria-hidden="true"/>}
          <h1 className="font-display">{gameId === 'memory' ? <>Parejas que<br/>se escuchan</> : title}</h1>
        </div>
        <div className="sound-tutorial-subtitle">
          {gameId === 'explore' && <Star className="sound-tutorial-subtitle-star" size={24} fill="currentColor" aria-hidden="true"/>}
          {gameId === 'identify' && <Music2 className="sound-tutorial-identify-note" size={24} fill="currentColor" aria-hidden="true"/>}
          <p>{subtitles[gameId]}</p>
          <button type="button" onClick={onSpeak} aria-label="Escuchar instrucción" title="Escuchar instrucción">
            <Volume2 size={18} aria-hidden="true" />
          </button>
          {gameId === 'explore' && <Star className="sound-tutorial-subtitle-star" size={24} fill="currentColor" aria-hidden="true"/>}
          {gameId === 'identify' && <Music2 className="sound-tutorial-identify-note" size={24} fill="currentColor" aria-hidden="true"/>}
        </div>
      </header>

      {gameId === 'sequence' && <div className="train-tutorial-progress" role="progressbar"
        aria-label="Descubrimientos del taller" aria-valuemin={0} aria-valuemax={3} aria-valuenow={trainProgress}>
        <span>Descubrimientos del taller:</span>
        <div aria-hidden="true">{[0, 1, 2].map(index => <Star key={index} data-filled={index < trainProgress} />)}</div>
        <strong>{trainProgress}/3</strong>
      </div>}

      <main className="sound-tutorial-board" aria-label={`Pasos para jugar: ${title}`}>
        {(gameId === 'sequence' || gameId === 'count') && <img className="sound-tutorial-owl" src={gameId === 'count' ? '/illustrations/sound-garden/owl-train-happy.png' : '/illustrations/sound-garden/owl-headphones-station-v1.png'} alt="" />}
        <div className="sound-tutorial-board-title" aria-hidden="true">
          <span>Así se juega</span>
        </div>

        {gameId === 'explore' ? <>
          {(audio.muted || audio.error) && <p className="sound-tutorial-audio-notice" role={audio.error ? 'alert' : 'status'}>{audio.error || 'El sonido está silenciado. Actívalo para escuchar.'}</p>}
          <ExploreTutorialSteps audio={audio} step={step} onStepChange={advanceStep} onComplete={completeDemo}/>
          <p className="sound-tutorial-explore-cue" role="status">
            <Headphones size={34} aria-hidden="true"/>
            {finished ? '¡Muy bien! Ya conoces a todos los amigos.' : '¡Explora, toca y escucha todos los sonidos!'}
          </p>
        </> : gameId === 'identify' ? <>
          <img className="sound-tutorial-owl sound-tutorial-owl--identify" src="/illustrations/sound-garden/owl-stump-tutorial-v1.png" alt="Búho guía del jardín"/>
          {(audio.muted || audio.error) && <p className="sound-tutorial-audio-notice" role={audio.error ? 'alert' : 'status'}>{audio.error || 'Activa el sonido para escuchar la pista.'}</p>}
          <SoundIdentifyTutorialSteps audio={audio} step={step} finished={finished} onStepChange={changeStep} onComplete={completeDemo} onReset={resetIdentifyDemo}/>
        </> : <>
          <ol className="sound-tutorial-steps" aria-label="Pasos del tutorial">
            {labels.map((label, index) => {
              const isActive = step === index;
              const isComplete = step > index || finished;
              return (
                <li
                  key={label}
                  className={`sound-tutorial-step${isActive ? ' is-active' : ''}${isComplete ? ' is-complete' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="sound-tutorial-step-number" aria-hidden="true">
                    {isComplete && gameId !== 'sequence' ? <Check size={20} /> : index + 1}
                  </span>
                  <strong>{label}</strong>
                  <StepIllustration gameId={gameId} index={index} gameImage={gameImage} animals={featuredAnimals} />
                </li>
              );
            })}
            <ArrowRight className="sound-tutorial-arrow sound-tutorial-arrow--one" size={34} aria-hidden="true" />
            <ArrowRight className="sound-tutorial-arrow sound-tutorial-arrow--two" size={34} aria-hidden="true" />
          </ol>

          <div className="sound-tutorial-practice" aria-label="Demostración interactiva">
            {audio.muted && <p className="sound-tutorial-audio-notice" role="status">El sonido está silenciado. Actívalo para escuchar y continuar.</p>}
            {audio.error && <p className="sound-tutorial-audio-notice" role="alert">{audio.error}</p>}
            <SoundTutorialScene key={demoRun} gameId={gameId} audio={audio} step={step} onStepChange={gameId === 'memory' ? (next) => { if (next === 0) { completedOnce.current = false; setFinished(false); } changeStep(next); } : advanceStep} onComplete={completeDemo} onTrainProgress={gameId === 'sequence' ? setTrainProgress : undefined} />
            {finished && gameId !== 'sequence' && <p className="sound-tutorial-congratulations" role="status">¡Muy bien! Ya sabes cómo empezar.</p>}
            {gameId === 'same' && <button type="button" className="sound-tutorial-same-reset" onClick={() => { audio.stop(); completedOnce.current = false; setFinished(false); setStep(0); setDemoRun(value => value + 1); }}>Repetir demostración</button>}
          </div>
        </>}

        {gameId === 'identify' && startAction}
      </main>

      {gameId !== 'identify' && startAction}
    </div>
  );
}

function StepIllustration({
  gameId,
  index,
  gameImage,
  animals: animalIds,
}: {
  gameId: SoundGameId;
  index: number;
  gameImage: string;
  animals: readonly AnimalId[];
}) {
  if (gameId === 'memory') return <span className="memory-tutorial-art" aria-hidden="true">{index === 0 ? <img src="/sounds/games/sound-memory-v108.webp" alt=""/> : index === 1 ? <><img src={animalById('cow').image} alt=""/><AudioLines className="memory-tutorial-waves"/></> : <><img src={animalById('cow').image} alt=""/><img src={animalById('cow').image} alt=""/></>}</span>;
  if (gameId === 'sequence') return <TrainStepArt index={index} />;
  if (gameId === 'count') {
    return <span className="count-tutorial-step-art" aria-hidden="true">
      {index === 2 ? <span className="count-tutorial-step-numbers"><b>1</b><b>2</b><b>3</b></span> : <>
        {index === 0 && <Volume2 className="count-tutorial-speaker" />}
        <img src={animalById('chick').image} alt="" />
        {index === 1 && <AudioLines className="count-tutorial-waves" />}
      </>}
    </span>;
  }
  if (gameId === 'same' && index === 0) {
    return <span className="sound-tutorial-step-art sound-tutorial-same-headphones" aria-hidden="true"><img src="/illustrations/sound-garden/dog-headphones-v1.png" alt="" /></span>;
  }
  if (gameId === 'same' && index === 2) {
    return <span className="sound-tutorial-step-art sound-tutorial-same-comparison" aria-hidden="true"><img src={animalById('cow').image} alt=""/><span>= ≠</span><img src={animalById('dog').image} alt=""/></span>;
  }
  if (gameId === 'explore' && index < 2) {
    const cow = animalById('cow');
    return (
      <span className={`sound-tutorial-step-art sound-tutorial-step-art--cow${index === 1 ? ' has-waves' : ''}`} aria-hidden="true">
        <img src={cow.image} alt="" width="240" height="240" />
        {index === 0 ? <Hand className="sound-tutorial-hand" size={36} /> : <AudioLines className="sound-tutorial-waves" size={38} />}
      </span>
    );
  }

  if (gameId === 'explore' && index === 2) {
    return <span className="sound-tutorial-step-art sound-tutorial-step-art--friends" aria-hidden="true">
      {animalIds.map((id) => <img key={id} src={animalById(id).image} alt="" width="240" height="240" />)}
    </span>;
  }

  if (index === 0) {
    return <span className="sound-tutorial-step-art sound-tutorial-step-art--game" aria-hidden="true">
      <img src={gameImage} alt="" width="320" height="320" />
    </span>;
  }

  return <span className={`sound-tutorial-step-art sound-tutorial-step-art--friends${index === 1 ? ' has-waves' : ''}`} aria-hidden="true">
    {animalIds.slice(0, index === 1 ? 1 : 4).map((id) => <img key={id} src={animalById(id).image} alt="" width="240" height="240" />)}
    {index === 1 && <AudioLines className="sound-tutorial-waves" size={34} />}
    {index === 0 && <Hand className="sound-tutorial-hand" size={30} />}
  </span>;
}

