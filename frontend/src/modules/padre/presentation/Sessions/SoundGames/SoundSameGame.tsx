import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, AudioLines, Lightbulb, Music2, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { animals, shuffled, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';
import './sound-same-game.css';

type Pair = { sounds: [AnimalId, AnimalId]; same: boolean };
function makeRounds(): Pair[] {
  const kinds = shuffled([true, false, Math.random() < .5]);
  const pool = shuffled(animals.map(animal => animal.id));
  return kinds.map((same, index) => {
    const first = pool[index];
    const second = same ? first : shuffled(pool.filter(id => id !== first))[0];
    return { sounds: Math.random() < .5 ? [first, second] : [second, first], same };
  });
}
export function SoundSameGame({ audio, volume, onVolumeChange, onBack, onComplete }: { audio: SoundAudio; volume: number; onVolumeChange: (value: number) => void; onBack: () => void; onComplete: () => void }) {
  const [rounds, setRounds] = useState(makeRounds);
  const [round, setRound] = useState(0);
  const [heard, setHeard] = useState<boolean[]>([false, false]);
  const [selected, setSelected] = useState<boolean | null>(null);
  const [solved, setSolved] = useState(false);
  const [hint, setHint] = useState(0);
  const [message, setMessage] = useState('Escucha los dos sonidos.');
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const completed = useRef(false);
  const roundToken = useRef(0);
  useEffect(() => () => { roundToken.current++; audio.stop(); }, [audio.stop]);
  function reset() { audio.stop(); roundToken.current++; setPlayingIndex(null); setRounds(makeRounds()); setRound(0); setHeard([false, false]); setSelected(null); setSolved(false); setHint(0); setMessage('Escucha los dos sonidos.'); completed.current = false; }
  async function play(index: number) {
    if (audio.muted || audio.loading || audio.active) return;
    const token = roundToken.current;
    setPlayingIndex(index);
    setMessage(`Reproduciendo sonido ${index + 1}…`);
    const ok = await audio.play(rounds[round].sounds[index]);
    if (token !== roundToken.current) return;
    setPlayingIndex(null);
    if (ok) { setHeard(previous => previous.map((value, i) => i === index || value)); setMessage('Puedes escuchar otra vez.'); }
    else setMessage('No se pudo reproducir. Inténtalo otra vez.');
  }
  function answer(value: boolean) {
    if (!heard.every(Boolean) || solved) return;
    setSelected(value);
    if (value === rounds[round].same) { setSolved(true); setMessage('¡Muy bien! ¡Un descubrimiento más!'); }
    else setMessage('¡Casi! Escucha otra vez y vuelve a intentarlo.');
  }
  function advance() {
    audio.stop(); roundToken.current++; setPlayingIndex(null);
    if (round === 2) { if (!completed.current) { completed.current = true; onComplete(); } setRound(3); return; }
    setRound(value => value + 1); setHeard([false, false]); setSelected(null); setSolved(false); setHint(0); setMessage('Escucha los dos sonidos.');
  }
  const progress = Math.min(round + (solved ? 1 : 0), 3);
  return <section className="same-game" aria-label="Juego: ¿Suenan igual?">
    <div className="same-game-background" aria-hidden="true"/>
    <button type="button" className="same-game-back" aria-label="Volver a los juegos" onClick={() => { audio.stop(); onBack(); }}><ArrowLeft size={20}/> <span>Volver a los juegos</span></button>
    <div className="same-game-sound"><button type="button" onClick={audio.toggleMuted} aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'} aria-pressed={!audio.muted}>{audio.muted ? <VolumeX/> : <Volume2/>} Sonido {audio.muted ? 'desactivado' : 'activado'}</button><label>Volumen <input type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} onChange={event => onVolumeChange(Number(event.currentTarget.value) / 100)} aria-label="Volumen general"/> {Math.round(volume * 100)}%</label></div>
    <img className={`same-game-owl${playingIndex !== null ? ' is-listening' : ''}`} src="/illustrations/sound-garden/owl-headphones-station-v1.png" alt="" aria-hidden="true"/>
    <header className="same-game-heading"><div><img src="/illustrations/sound-garden/title-plaque-v1.png" alt=""/><Music2 className="same-game-note same-game-note--left" aria-hidden="true"/><h1>¿Suenan igual?</h1><Music2 className="same-game-note same-game-note--right" aria-hidden="true"/></div><p><Volume2 size={20}/> Dos sonidos tienen una sorpresa. Escúchalos y descubre si suenan igual.</p></header>
    <div className="same-game-progress" role="progressbar" aria-label="Descubrimientos del taller" aria-valuemin={0} aria-valuemax={3} aria-valuenow={progress}><strong>Descubrimientos del taller:</strong><span className="same-game-stars" aria-hidden="true">{[0, 1, 2].map(index => <Star key={index} className={index < progress ? 'lit' : ''} fill="currentColor"/>)}</span><b>{progress}/3</b></div>
    <main className="same-game-panel">{round === 3 ? <div className="same-game-finish" role="status"><div aria-hidden="true">⭐ ⭐ ⭐</div><h2>¡Lo lograste!</h2><p>¡Descubriste los tres sonidos!</p><button type="button" onClick={reset}><RotateCcw/> ¡Jugar otra vez!</button></div> : <>
      <h2>Escucha dos sonidos. ¿Son iguales o diferentes?</h2>
      <div className="same-game-clips">{[0, 1].map(index => <button type="button" key={index} className={`same-game-clip ${playingIndex === index ? 'is-playing' : ''} ${heard[index] ? 'is-heard' : ''}`} disabled={audio.muted || audio.loading || !!audio.active} onClick={() => void play(index)}><Volume2 size={44}/><strong>Sonido {index + 1}</strong><AudioLines className="same-game-wave" size={30} aria-hidden="true"/></button>)}</div>
      <div className="same-game-answers"><button type="button" className={`same-game-answer same-game-answer--equal ${selected === true && !solved ? 'is-wrong' : ''} ${solved && selected === true ? 'is-correct' : ''}`} disabled={!heard.every(Boolean) || !!audio.active || solved} onClick={() => answer(true)}><span>=</span> Suenan iguales</button><button type="button" className={`same-game-answer same-game-answer--different ${selected === false && !solved ? 'is-wrong' : ''} ${solved && selected === false ? 'is-correct' : ''}`} disabled={!heard.every(Boolean) || !!audio.active || solved} onClick={() => answer(false)}><span>≠</span> Suenan diferentes</button></div>
      <div className="same-game-feedback" role="status">{solved && <span aria-hidden="true">✨ ⭐ ✨ </span>}{audio.error || message}</div>
      {solved ? <button className="same-game-hint" type="button" onClick={advance}>{round === 2 ? 'Ver celebración' : 'Siguiente descubrimiento'}</button> : <button className="same-game-hint" type="button" onClick={() => setHint(value => Math.min(value + 1, 2))}><Lightbulb size={21}/> Dame una pista</button>}
      {hint > 0 && !solved && <p className="same-game-hint-text" role="note">{hint === 1 ? 'Escucha cada sonido otra vez y presta atención a cómo empieza.' : 'Compara el tono y el ritmo de los dos sonidos.'}</p>}
    </>}</main>
  </section>;
}
