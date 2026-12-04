import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, AudioLines, Check, Play, RotateCcw, Sparkles, Star, Volume2, VolumeX, X } from 'lucide-react';
import { identificationRounds, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';
import './sound-identify-game.css';

const TOTAL_ROUNDS = 5;
const ROUND_TRANSITION_MS = 900;
type FeedbackTone = 'neutral' | 'success' | 'retry';

function HeadphonesArtwork() {
  return <svg className="sound-identify-headphones-art" viewBox="0 0 240 180" aria-hidden="true">
    <defs>
      <linearGradient id="identify-band" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#ed72ff" />
        <stop offset=".45" stopColor="#9a18ec" />
        <stop offset="1" stopColor="#5310bd" />
      </linearGradient>
      <linearGradient id="identify-earcup" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#ffdf43" />
        <stop offset=".55" stopColor="#ff9f16" />
        <stop offset="1" stopColor="#e96b06" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="161" rx="78" ry="10" fill="#35135c" opacity=".18" />
    <path d="M49 115V83a71 71 0 0 1 142 0v32" fill="none" stroke="#4c0b9f" strokeWidth="27" strokeLinecap="round" />
    <path d="M49 108V83a71 71 0 0 1 142 0v25" fill="none" stroke="url(#identify-band)" strokeWidth="19" strokeLinecap="round" />
    <path d="M49 78a71 71 0 0 1 142 0" fill="none" stroke="#ffbdff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
    <rect x="20" y="75" width="48" height="76" rx="20" fill="#6410bc" />
    <rect x="23" y="72" width="39" height="73" rx="17" fill="url(#identify-earcup)" stroke="#ffdc49" strokeWidth="4" />
    <rect x="30" y="80" width="23" height="58" rx="11" fill="#811be3" />
    <rect x="172" y="75" width="48" height="76" rx="20" fill="#6410bc" />
    <rect x="178" y="72" width="39" height="73" rx="17" fill="url(#identify-earcup)" stroke="#ffdc49" strokeWidth="4" />
    <rect x="187" y="80" width="23" height="58" rx="11" fill="#811be3" />
    <path d="M32 84v26" stroke="#fff1a2" strokeWidth="4" strokeLinecap="round" opacity=".8" />
    <path d="M192 84v26" stroke="#fff1a2" strokeWidth="4" strokeLinecap="round" opacity=".8" />
  </svg>;
}

function AnimalNamePlaque({ name }: { name: string }) {
  return <span className="sound-identify-animal-plaque">
    <svg viewBox="0 0 360 90" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="identify-wood-plaque" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffe7a4" />
          <stop offset=".5" stopColor="#ffca66" />
          <stop offset="1" stopColor="#ed9b36" />
        </linearGradient>
        <linearGradient id="identify-leaf-plaque" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#8ce433" />
          <stop offset="1" stopColor="#27991a" />
        </linearGradient>
      </defs>
      <g fill="url(#identify-leaf-plaque)" stroke="#247d1e" strokeWidth="2">
        <path d="M43 61C24 51 23 34 29 22c17 7 26 21 22 39Z" />
        <path d="M41 63C24 63 12 54 8 43c17-4 32 3 39 16Z" />
        <path d="M46 64C35 77 19 80 7 74c9-14 24-20 39-14Z" />
        <path d="M317 61c19-10 20-27 14-39-17 7-26 21-22 39Z" />
        <path d="M319 63c17 0 29-9 33-20-17-4-32 3-39 16Z" />
        <path d="M314 64c11 13 27 16 39 10-9-14-24-20-39-14Z" />
      </g>
      <rect x="32" y="14" width="296" height="62" rx="21" fill="#a25a19" opacity=".45" />
      <rect x="32" y="9" width="296" height="62" rx="21" fill="url(#identify-wood-plaque)" stroke="#d98627" strokeWidth="4" />
      <path d="M49 20h262M51 61h258" stroke="#fff3c3" strokeWidth="3" strokeLinecap="round" opacity=".82" />
      <path d="M66 36c31-6 57 7 91 1m25 0c37-6 72 6 106 0" fill="none" stroke="#d98932" strokeWidth="2" opacity=".32" />
      <circle cx="52" cy="42" r="3" fill="#94531e" />
      <circle cx="308" cy="42" r="3" fill="#94531e" />
      <g transform="translate(48 60)">
        <ellipse cy="-8" rx="4" ry="7" fill="#ffd341" />
        <ellipse cy="8" rx="4" ry="7" fill="#ffd341" />
        <ellipse cx="-8" rx="7" ry="4" fill="#ffd341" />
        <ellipse cx="8" rx="7" ry="4" fill="#ffd341" />
        <circle r="4" fill="#f08022" />
      </g>
      <g transform="translate(312 60)">
        <ellipse cy="-8" rx="4" ry="7" fill="#ff7fc4" />
        <ellipse cy="8" rx="4" ry="7" fill="#ff7fc4" />
        <ellipse cx="-8" rx="7" ry="4" fill="#ff7fc4" />
        <ellipse cx="8" rx="7" ry="4" fill="#ff7fc4" />
        <circle r="4" fill="#ffc928" />
      </g>
    </svg>
    <span>{name}</span>
  </span>;
}

export function SoundIdentifyGame({
  audio,
  volume,
  onBack,
  onToggleMuted,
  onVolumeChange,
  onCelebrate,
  onComplete,
}: {
  audio: SoundAudio;
  volume: number;
  onBack: () => void;
  onToggleMuted: () => void;
  onVolumeChange: (volume: number) => void;
  onCelebrate: () => void;
  onComplete: () => void;
}) {
  const [rounds, setRounds] = useState(identificationRounds);
  const [round, setRound] = useState(0);
  const [heard, setHeard] = useState(false);
  const [solved, setSolved] = useState(false);
  const [attempted, setAttempted] = useState<AnimalId | null>(null);
  const [feedback, setFeedback] = useState('¡Escucha con atención!');
  const [feedbackTone, setFeedbackTone] = useState<FeedbackTone>('neutral');
  const generation = useRef(0);
  const completionTimer = useRef<number | null>(null);
  const completedOnce = useRef(false);
  const complete = round >= rounds.length;
  const challenge = rounds[Math.min(round, rounds.length - 1)];
  const progress = Math.min(round + (solved ? 1 : 0), TOTAL_ROUNDS);

  useEffect(() => () => {
    generation.current++;
    if (completionTimer.current) window.clearTimeout(completionTimer.current);
  }, []);

  useEffect(() => {
    if (complete && !completedOnce.current) {
      completedOnce.current = true;
      onComplete();
    }
  }, [complete, onComplete]);

  async function listen() {
    if (solved) return;
    if (audio.muted) {
      setFeedback('Activa el sonido para escuchar la pista.');
      setFeedbackTone('retry');
      return;
    }
    const version = ++generation.current;
    setHeard(false);
    setAttempted(null);
    setFeedback('¡Escucha con atención!');
    setFeedbackTone('neutral');
    const played = await audio.play(challenge.answer);
    if (version !== generation.current) return;
    if (played) {
      setHeard(true);
      setFeedback('¿Quién hizo ese sonido?');
    } else {
      setFeedback(audio.error || 'No pudimos escuchar el sonido. Toca para volver a intentarlo.');
      setFeedbackTone('retry');
    }
  }

  function choose(id: AnimalId) {
    if (solved) return;
    if (!heard) {
      setAttempted(null);
      setFeedback(audio.muted ? 'Activa el sonido y escucha la pista.' : 'Primero escucha el sonido.');
      setFeedbackTone('retry');
      return;
    }
    if (id !== challenge.answer) {
      setAttempted(id);
      setFeedback('Casi… prueba con el otro amigo.');
      setFeedbackTone('retry');
      return;
    }
    audio.stop();
    generation.current++;
    setSolved(true);
    setAttempted(null);
    setFeedback('¡Sí! ¡Encontraste al amigo que sonó!');
    setFeedbackTone('success');
    onCelebrate();
    completionTimer.current = window.setTimeout(() => {
      completionTimer.current = null;
      audio.stop();
      generation.current++;
      if (round === TOTAL_ROUNDS - 1) {
        setRound(TOTAL_ROUNDS);
        return;
      }
      setRound(value => value + 1);
      setHeard(false);
      setSolved(false);
      setAttempted(null);
      setFeedback('¡Escucha con atención!');
      setFeedbackTone('neutral');
    }, ROUND_TRANSITION_MS);
  }

  function replayGame() {
    if (completionTimer.current) window.clearTimeout(completionTimer.current);
    completionTimer.current = null;
    audio.stop();
    generation.current++;
    completedOnce.current = false;
    setRounds(identificationRounds());
    setRound(0);
    setHeard(false);
    setSolved(false);
    setAttempted(null);
    setFeedback('¡Escucha con atención!');
    setFeedbackTone('neutral');
  }

  return <main className={`sound-identify-game${complete ? ' is-complete' : ''}`} aria-labelledby="sound-identify-title" data-level={complete ? TOTAL_ROUNDS : round + 1}>
    <div className="sound-identify-garden" aria-hidden="true" />

    <nav className="sound-identify-topbar" aria-label="Controles del juego">
      <button type="button" className="sound-identify-back" onClick={onBack}>
        <ArrowLeft size={21} aria-hidden="true" />
        Volver a los juegos
      </button>

      <div className="sound-identify-audio-controls" aria-label="Controles de sonido">
        <button
          type="button"
          className="sound-identify-audio-toggle"
          aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'}
          aria-pressed={!audio.muted}
          onClick={onToggleMuted}
        >
          {audio.muted ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
          <span>Sonido {audio.muted ? 'desactivado' : 'activado'}</span>
        </button>
        <label className="sound-identify-volume">
          <span>Volumen</span>
          <input type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} aria-label="Volumen general" onChange={event => onVolumeChange(Number(event.currentTarget.value) / 100)} />
          <span>{Math.round(volume * 100)}%</span>
        </label>
      </div>
    </nav>

    <header className="sound-identify-heading">
      <div className="sound-identify-title-plaque">
        <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
        <h1 id="sound-identify-title"><span>¿Quién está</span><strong>sonando?</strong></h1>
      </div>
    </header>

    <div className="sound-identify-progress" role="progressbar" aria-label="Niveles completados" aria-valuemin={0} aria-valuemax={TOTAL_ROUNDS} aria-valuenow={progress} aria-valuetext={`${progress} de ${TOTAL_ROUNDS} niveles`}>
      <span className="sound-identify-level">{complete ? '¡Cinco de cinco!' : `Nivel ${round + 1} de ${TOTAL_ROUNDS}`}</span>
      <span className="sound-identify-stars" aria-hidden="true">
        {Array.from({ length: TOTAL_ROUNDS }, (_, index) => <Star key={index} className={index < progress ? 'is-lit' : ''} size={42} fill={index < progress ? 'currentColor' : 'none'} />)}
      </span>
    </div>

    {complete ? <section className="sound-identify-celebration" aria-label="Juego completado">
      <div className="sound-identify-celebration-sparkles" aria-hidden="true"><Sparkles/><Star fill="currentColor"/><Sparkles/></div>
      <h2>¡Qué buenos oídos!</h2>
      <p>Encontraste a los amigos que hicieron los cinco sonidos.</p>
      <div className="sound-identify-celebration-stars" aria-hidden="true">{Array.from({ length: TOTAL_ROUNDS }, (_, index) => <Star key={index} size={43} fill="currentColor" />)}</div>
      <div className="sound-identify-celebration-actions">
        <button type="button" className="sound-identify-primary" onClick={replayGame}><RotateCcw size={21} aria-hidden="true" /> Jugar otra vez</button>
        <button type="button" className="sound-identify-secondary" onClick={onBack}>Volver a los juegos</button>
      </div>
    </section> : <>
      <section className={`sound-identify-listen-stage${audio.active ? ' is-playing' : ''}`} aria-label="Escucha la pista">
        <AudioLines className="sound-identify-wave sound-identify-wave--left" size={55} aria-hidden="true" />
        <div className={`sound-identify-player${audio.active ? ' is-playing' : ''}${audio.loading ? ' is-loading' : ''}`}>
          {(audio.loading || audio.active) && <span className="sound-identify-playing-status" role="status" aria-live="polite">
            <AudioLines size={19} aria-hidden="true" />
            <span>{audio.loading ? 'Preparando el sonido…' : 'Reproduciendo el sonido…'}</span>
          </span>}
          <HeadphonesArtwork />
          <button type="button" className="sound-identify-play" aria-label={audio.active ? 'Reproduciendo el sonido' : audio.loading ? 'Preparando el sonido' : 'Escuchar sonido'} aria-busy={audio.loading || Boolean(audio.active)} disabled={solved} onClick={() => void listen()}>
            {audio.loading || audio.active ? <AudioLines className="sound-identify-play-wave" size={43} aria-hidden="true" /> : <Play size={43} fill="currentColor" aria-hidden="true" />}
          </button>
        </div>
        <AudioLines className="sound-identify-wave sound-identify-wave--right" size={55} aria-hidden="true" />
      </section>

      <p className={`sound-identify-prompt is-${feedbackTone}`} role="status" aria-live="polite">
        <span className="sound-identify-prompt-icon" aria-hidden="true"><Volume2 size={24} fill="currentColor" /></span>
        <span>{audio.error || feedback}</span>
      </p>

      <section className="sound-identify-answers" aria-label="Respuestas">
        <div className="sound-identify-options" role="group" aria-label="Elige entre dos animales">
          {challenge.options.map(animal => {
            const correct = solved && animal.id === challenge.answer;
            const incorrect = attempted === animal.id;
            return <button
              type="button"
              key={animal.id}
              className={`sound-identify-card${correct ? ' is-correct' : ''}${incorrect ? ' is-incorrect' : ''}`}
              style={{ '--animal-soft': animal.color } as CSSProperties}
              aria-label={animal.name}
              aria-pressed={correct || incorrect}
              disabled={solved}
              onClick={() => choose(animal.id)}
            >
              <span className="sound-identify-animal-art"><img src={animal.image} alt="" width="240" height="240" draggable={false}/></span>
              <AnimalNamePlaque name={animal.name} />
              {correct && <span className="sound-identify-card-check" aria-hidden="true"><Check size={27}/></span>}
              {incorrect && <span className="sound-identify-card-retry" aria-hidden="true"><X size={22}/></span>}
            </button>;
          })}
        </div>

      </section>

      <button type="button" className="sound-identify-repeat" disabled={audio.muted || solved} onClick={() => void listen()}>
        <RotateCcw size={20} aria-hidden="true" /> Repetir sonido
      </button>
    </>}
  </main>;
}
