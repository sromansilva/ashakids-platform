import { useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Check, Hand, PawPrint, Play, RotateCcw, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { animals, shuffled, type SoundAnimal } from './soundContent';
import type { SoundAudio } from './useSoundAudio';
import './sound-tutorial-pairs3.css';

export function SoundPairsTutorial({
  title,
  audio,
  volume,
  onBack,
  onToggleMuted,
  onVolumeChange,
  onSpeak,
  onStart,
  onDemoComplete,
}: {
  title: string;
  audio: SoundAudio;
  volume: number;
  onBack: () => void;
  onToggleMuted: () => void;
  onVolumeChange: (volume: number) => void;
  onSpeak: () => void;
  onStart: () => void;
  onDemoComplete: () => void;
}) {
  const [demoAnimals, setDemoAnimals] = useState<SoundAnimal[]>(() => shuffled(animals).slice(0, 3));
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [tileFlipped, setTileFlipped] = useState(false);
  const [heard, setHeard] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState(false);
  const [message, setMessage] = useState('Toca la ficha morada para escuchar un sonido.');
  const answer = demoAnimals[0];
  const locked = audio.loading || Boolean(audio.active);

  async function playClue() {
    if (locked || matched) return;
    if (audio.muted) {
      setMessage('Activa el sonido para escuchar la ficha.');
      return;
    }
    setStep(1);
    setTileFlipped(true);
    setMessage('Escucha con calma…');
    const played = await audio.play(answer.id);
    if (!played) {
      setMessage(audio.error || 'No se pudo escuchar. Toca la ficha para intentarlo otra vez.');
      if (!heard) {
        setStep(0);
        setTileFlipped(false);
      }
      return;
    }
    setHeard(true);
    setStep(2);
    setMessage('¿Qué amigo hizo ese sonido?');
  }

  function chooseFriend(id: string) {
    if (!heard || locked || matched) return;
    setSelected(id);
    if (id !== answer.id) {
      setMessage('¡Casi! Busca al amigo que hizo el sonido.');
      return;
    }
    setMatched(true);
    setMessage(`¡Sí! Encontraste a ${answer.name.toLowerCase()}.`);
    onDemoComplete();
  }

  function repeatDemo() {
    if (locked) return;
    audio.stop();
    setDemoAnimals(shuffled(animals).slice(0, 3));
    setStep(0);
    setTileFlipped(false);
    setHeard(false);
    setSelected(null);
    setMatched(false);
    setMessage('Toca la ficha morada para escuchar un sonido.');
  }

  return <div className="sound-tutorial-screen sound-tutorial-screen--pairs3" aria-label={`Tutorial interactivo: ${title}`}>
    <div className="sound-tutorial-landscape" aria-hidden="true" />

    <button type="button" className="sound-tutorial-back" onClick={onBack}>
      <ArrowLeft size={20} aria-hidden="true" />
      Volver a los juegos
    </button>

    <div className="sound-tutorial-audio" aria-label="Control de sonido">
      <button type="button" className="sound-tutorial-audio-toggle" aria-pressed={!audio.muted} aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'} onClick={onToggleMuted}>
        {audio.muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
        <span>Sonido {audio.muted ? 'desactivado' : 'activado'}</span>
      </button>
      <label className="sound-tutorial-volume">
        <span>Volumen</span>
        <input type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} aria-label="Volumen general" onChange={event => onVolumeChange(Number(event.currentTarget.value) / 100)} />
        <span>{Math.round(volume * 100)}%</span>
      </label>
    </div>

    <header className="sound-tutorial-heading sound-pairs3-heading">
      <div className="sound-tutorial-plaque">
        <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
        <h1><span>El reto de</span><strong>tres parejas</strong></h1>
      </div>
    </header>

    <div className="sound-tutorial-subtitle sound-pairs3-subtitle">
      <Sparkles className="sound-pairs3-subtitle-sparkle" size={22} fill="currentColor" aria-hidden="true" />
      <p>Escucha con calma y encuentra cada pareja.</p>
      <button type="button" onClick={onSpeak} aria-label="Escuchar instrucción" title="Escuchar instrucción"><Volume2 size={19} aria-hidden="true" /></button>
    </div>

    <main className="sound-pairs3-board" aria-label={`Pasos para jugar: ${title}`}>
      <div className="sound-pairs3-board-title" aria-hidden="true"><span>Así se juega</span></div>
      <ol className="sound-pairs3-steps" aria-label="Demostración de tres parejas">
        <li className={`sound-pairs3-step sound-pairs3-step--gold${step === 0 ? ' is-active' : ''}${step > 0 || matched ? ' is-complete' : ''}`} aria-current={step === 0 ? 'step' : undefined}>
          <span className="sound-pairs3-step-number" aria-hidden="true">{step > 0 || matched ? <Check size={22} /> : '1'}</span>
          <strong>Toca una ficha.</strong>
          <button type="button" className={`sound-pairs3-tile${tileFlipped ? ' is-flipped' : ''}${audio.active === answer.id ? ' is-playing' : ''}`} aria-label={heard ? 'Repetir el sonido de la ficha' : 'Tocar la ficha para escuchar el sonido'} aria-busy={audio.loading || audio.active === answer.id} disabled={audio.muted || locked || matched} onClick={() => void playClue()}>
            <span className="sound-pairs3-tile-face sound-pairs3-tile-face--back"><PawPrint size={76} fill="currentColor" aria-hidden="true" /></span>
            <span className="sound-pairs3-tile-face sound-pairs3-tile-face--front"><Volume2 size={62} fill="currentColor" aria-hidden="true" /></span>
            {!tileFlipped && <Hand className="sound-pairs3-demo-hand" size={48} aria-hidden="true" />}
          </button>
        </li>

        <ArrowRight className="sound-pairs3-arrow sound-pairs3-arrow--one" size={38} aria-hidden="true" />

        <li className={`sound-pairs3-step sound-pairs3-step--lilac${step === 1 ? ' is-active' : ''}${step > 1 || matched ? ' is-complete' : ''}`} aria-current={step === 1 ? 'step' : undefined}>
          <span className="sound-pairs3-step-number" aria-hidden="true">{step > 1 || matched ? <Check size={22} /> : '2'}</span>
          <strong>Escucha su sonido.</strong>
          <div className={`sound-pairs3-animal${audio.active === answer.id ? ' is-playing' : ''}${heard || audio.active === answer.id ? ' is-revealed' : ''}`}>
            {heard || audio.active === answer.id ? <img src={answer.image} alt={answer.name} width="260" height="260" /> : <AudioLines size={68} aria-hidden="true" />}
            {audio.active === answer.id && <AudioLines className="sound-pairs3-waves" size={46} aria-hidden="true" />}
          </div>
        </li>

        <ArrowRight className="sound-pairs3-arrow sound-pairs3-arrow--two" size={38} aria-hidden="true" />

        <li className={`sound-pairs3-step sound-pairs3-step--pink${step === 2 ? ' is-active' : ''}${matched ? ' is-complete' : ''}`} aria-current={step === 2 ? 'step' : undefined}>
          <span className="sound-pairs3-step-number" aria-hidden="true">{matched ? <Check size={22} /> : '3'}</span>
          <strong>Busca a su amigo.</strong>
          <div className="sound-pairs3-options" role="group" aria-label="Elige el animal que hizo el sonido">
            {demoAnimals.map(animal => <button key={animal.id} type="button" className={`sound-pairs3-option${selected === animal.id ? ' is-selected' : ''}${selected === animal.id && animal.id !== answer.id ? ' is-wrong' : ''}${matched && animal.id === answer.id ? ' is-matched' : ''}`} style={{ '--pair-animal-color': animal.color } as CSSProperties} aria-label={animal.name} aria-pressed={selected === animal.id} disabled={!heard || locked || matched || audio.muted} onClick={() => chooseFriend(animal.id)}>
              <img src={animal.image} alt="" width="140" height="140" />
              {matched && animal.id === answer.id && <Star className="sound-pairs3-option-star" size={26} fill="currentColor" aria-hidden="true" />}
            </button>)}
          </div>
        </li>
      </ol>

      <p className={`sound-pairs3-message${matched ? ' is-success' : selected && selected !== answer.id ? ' is-retry' : ''}`} role="status" aria-live="polite">
        {matched ? <Sparkles size={22} aria-hidden="true" /> : audio.loading || audio.active ? <AudioLines size={22} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
        {audio.error || message}
        {matched && <Star size={21} fill="currentColor" aria-hidden="true" />}
      </p>
      <button type="button" className="sound-pairs3-repeat" onClick={repeatDemo} disabled={locked}>
        <RotateCcw size={17} aria-hidden="true" /> Repetir demostración
      </button>
    </main>

    <img className="sound-pairs3-owl" src="/illustrations/sound-garden/owl-stump-tutorial-v1.png" alt="Búho guía del jardín" />

    <div className="sound-pairs3-footer">
      <Btn variant="cta" size="lg" onClick={onStart}>
        <Play size={22} fill="currentColor" aria-hidden="true" /> ¡Vamos a jugar!
      </Btn>
    </div>
  </div>;
}
