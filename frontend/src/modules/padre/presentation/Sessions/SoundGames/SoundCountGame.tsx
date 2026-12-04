import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lightbulb, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { shuffled } from './soundContent';
import { soundRounds } from './soundRounds';
import type { SoundAudio } from './useSoundAudio';
import './sound-count-game.css';

export function SoundCountGame({ audio, challenge, volume, onVolumeChange, onBack, onComplete, onSpeak }: {
  audio: SoundAudio;
  challenge: boolean;
  volume: number;
  onVolumeChange: (value: number) => void;
  onBack: () => void;
  onComplete: () => void;
  onSpeak: () => void;
}) {
  const [rounds, setRounds] = useState(() => shuffled(soundRounds('count', challenge)));
  const [roundIndex, setRoundIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [solved, setSolved] = useState(false);
  const [attempted, setAttempted] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [message, setMessage] = useState('Escucha la ronda y cuenta los sonidos.');
  const token = useRef(0);
  const busy = useRef(false);
  const timer = useRef<{ id: ReturnType<typeof setTimeout>; resolve: () => void } | null>(null);
  const completed = useRef(false);

  const stop = () => {
    token.current++;
    audio.stop();
    if (timer.current) {
      clearTimeout(timer.current.id);
      timer.current.resolve();
      timer.current = null;
    }
    busy.current = false;
    setPlaying(false);
  };

  useEffect(() => () => {
    token.current++;
    audio.stop();
    if (timer.current) {
      clearTimeout(timer.current.id);
      timer.current.resolve();
      timer.current = null;
    }
  }, [audio.stop]);

  const reset = () => {
    stop();
    setRounds(shuffled(soundRounds('count', challenge)));
    setRoundIndex(0);
    setHeard(false);
    setSolved(false);
    setAttempted(null);
    setHint(false);
    setMessage('Escucha la ronda y cuenta los sonidos.');
    completed.current = false;
  };

  const listen = async () => {
    if (busy.current || solved || audio.muted) return;
    busy.current = true;
    setPlaying(true);
    setHeard(false);
    setAttempted(null);
    setMessage('Escucha con atención.');
    const current = ++token.current;
    let revision = audio.revision();
    let success = true;
    for (const [index, animal] of rounds[roundIndex].sounds.entries()) {
      if (current !== token.current || revision !== audio.revision()) { success = false; break; }
      const playback = audio.play(animal);
      revision = audio.revision();
      if (!await playback || current !== token.current || revision !== audio.revision()) { success = false; break; }
      if (index < rounds[roundIndex].sounds.length - 1) {
        await new Promise<void>(resolve => {
          timer.current = { id: setTimeout(() => { timer.current = null; resolve(); }, 300), resolve };
        });
      }
    }
    if (current !== token.current) return;
    busy.current = false;
    setPlaying(false);
    setHeard(success);
    setMessage(success ? '¡Ahora elige cuántos sonidos escuchaste!' : 'El sonido se detuvo. Puedes escucharlo otra vez.');
  };

  const answer = (value: number) => {
    if (!heard || playing || solved) return;
    setAttempted(value);
    if (String(value) === rounds[roundIndex].answer) {
      setSolved(true);
      setMessage('¡Muy bien! Contaste todos los sonidos.');
    } else {
      setMessage('¡Casi! Inténtalo otra vez o escucha de nuevo.');
    }
  };

  const advance = () => {
    stop();
    if (roundIndex === rounds.length - 1) {
      if (!completed.current) { completed.current = true; onComplete(); }
      setRoundIndex(rounds.length);
      return;
    }
    setRoundIndex(value => value + 1);
    setHeard(false);
    setSolved(false);
    setAttempted(null);
    setHint(false);
    setMessage('Escucha la ronda y cuenta los sonidos.');
  };

  const progress = Math.min(roundIndex + Number(solved && roundIndex < rounds.length), rounds.length);
  const finished = roundIndex >= rounds.length;
  return <section className="count-game" aria-label="Juego: Uno, dos... ¡a escuchar!">
    <div className="count-game-toolbar">
      <button type="button" className="count-game-back" onClick={() => { stop(); onBack(); }}><ArrowLeft size={20}/> Volver a los juegos</button>
      <div className="count-game-sound">
        <button type="button" onClick={() => { if (!audio.muted) stop(); audio.toggleMuted(); }} aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'} aria-pressed={!audio.muted}>
          {audio.muted ? <VolumeX size={20}/> : <Volume2 size={20}/>} <span>Sonido {audio.muted ? 'desactivado' : 'activado'}</span>
        </button>
        <label>Volumen <input type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} onChange={event => onVolumeChange(Number(event.currentTarget.value) / 100)} aria-label="Volumen general"/> {Math.round(volume * 100)}%</label>
      </div>
    </div>
    <header className="count-game-heading">
      <div className="count-game-plaque"><h1>Uno, dos...<br/>¡a escuchar!</h1></div>
      <div className="count-game-instructions"><button type="button" onClick={() => { stop(); onSpeak(); }} aria-label="Escuchar instrucción" disabled={audio.muted}><Volume2 size={20}/></button><span>Escucha y cuenta cuántas veces suena el amigo.</span></div>
    </header>
    <div className="count-game-progress" role="progressbar" aria-label="Descubrimientos del taller" aria-valuemin={0} aria-valuemax={rounds.length} aria-valuenow={progress}>
      <strong>Descubrimientos del taller</strong><span className="count-game-stars" aria-hidden="true">{rounds.map((_, index) => <Star key={index} className={index < progress ? 'is-lit' : ''} fill="currentColor"/>)}</span><b>{progress}/{rounds.length}</b>
    </div>
    <main className="count-game-panel">
      <div className="count-game-character"><img className={'count-game-owl' + (solved ? ' is-happy' : '')} src="/illustrations/sound-garden/owl-train-happy.png" alt="" /></div>
      <div className="count-game-content">
      {finished ? <div className="count-game-finish" role="status"><div className="count-game-finish-stars" aria-hidden="true">★ ★ ★</div><h2>¡Lo lograste!</h2><p>¡Contaste todos los sonidos!</p><button type="button" onClick={reset}>¡Jugar otra vez!</button></div> : <>
        <div className="count-game-listen-row">
          <div className={'count-game-megaphone' + (playing ? ' is-playing' : '')} aria-hidden="true">
            <img src="/illustrations/sound-garden/count-megaphone.png" alt="" /><span className="count-game-waves"><i/><i/><i/></span>
          </div>
          <button type="button" className="count-game-listen" disabled={audio.muted || playing || solved} onClick={() => void listen()}><Volume2 size={26}/> {playing ? 'Escuchando...' : 'Escuchar la ronda'}</button>
        </div>
        <h2>¿Cuántos sonidos escuchaste?</h2>
        <div className="count-game-answers">
          {[1,2,3,4].map(value => <button type="button" key={value}
            className={'count-game-answer answer-' + value + (attempted === value ? solved ? ' is-correct' : ' is-wrong' : '')}
            aria-label={value + (value === 1 ? ' sonido' : ' sonidos')} aria-pressed={attempted === value}
            disabled={!heard || playing || solved} onClick={() => answer(value)}>
            <strong>{value}</strong><span className="count-game-notes" aria-hidden="true">{Array.from({length:value}, (_, index) => <i key={index}>♪</i>)}</span>
          </button>)}
        </div>
        <p className="count-game-feedback" role="status">{audio.error || message}{solved && <span className="count-game-sparkles" aria-hidden="true"> ✦ ✨ ✦</span>}</p>
        {hint && !solved && <p className="count-game-hint" role="note">{rounds[roundIndex].hint}</p>}
        {solved && <button type="button" className="count-game-advance" onClick={advance}>{roundIndex === rounds.length - 1 ? 'Terminar juego' : 'Siguiente ronda'}</button>}
        <div className="count-game-actions">
          <button type="button" onClick={reset}><RotateCcw/> Empezar otra vez</button>
          <button type="button" onClick={() => setHint(true)} disabled={playing || solved}><Lightbulb/> Dame una pista</button>
          <button type="button" onClick={() => void listen()} disabled={audio.muted || playing || solved}><Volume2/> Repetir sonido</button>
        </div>
      </>}
      </div>
    </main>
  </section>;
}
