import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, LockKeyhole, Mic, RotateCcw, Star, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { WordPicture } from '../WordGames/WordParts';
import { useWordRecorder } from '../WordGames/useWordRecorder';
import { fluencyBeatWords } from './fluencyContent';
import { speakForChild } from '../speakForChild';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-game-screen.css';

type Speech = ReturnType<typeof useFluencySpeech>;
type Word = typeof fluencyBeatWords[number];
const syllablesWithAudio = new Set(['ma', 'ri', 'po', 'sa']);
const illustration = '/illustrations/fluency-menu/puppy-drum.png';

function BeatRound({ word, patientId, speech, onNext, isLast, onBusy }: {
  word: Word; patientId: number; speech: Speech; onNext: () => void; isLast: boolean; onBusy: (busy: boolean) => void;
}) {
  const [syllable, setSyllable] = useState(0);
  const [visited, setVisited] = useState<number[]>([]);
  const playback = useRef<HTMLAudioElement>(null);
  const active = word.syllables[syllable];
  const recorder = useWordRecorder(active, speech.stop, patientId);
  const supported = syllablesWithAudio.has(active);
  useEffect(() => { speech.speak(word.word); return () => speech.stop(); }, [word.word, speech.speak, speech.stop]);
  useEffect(() => { onBusy(recorder.busy); return () => onBusy(false); }, [recorder.busy, onBusy]);

  function playSyllable() {
    if (recorder.busy) return;
    const text = `Escucha: ${active}. Si quieres, repítela: ${active}.`;
    if (supported) speech.speak(text);
    else {
      speech.stop();
      speakForChild(text);
    }
  }
  function next() {
    recorder.cancel();
    speech.stop();
    setVisited(previous => previous.includes(syllable) ? previous : [...previous, syllable]);
    if (syllable + 1 < word.syllables.length) setSyllable(syllable + 1);
    else onNext();
  }

  return <div className="beat-play-main">
    <aside className="beat-play-friend">
      <div className="beat-play-bubble">¡Vamos! Escucha y practica a tu ritmo.</div>
      <img src={illustration} alt="Perrito explorador tocando el tambor"/>
    </aside>
    <section className="beat-play-work" aria-label="Práctica de sílabas">
      <div className="beat-play-top">
        <div className="beat-play-picture"><WordPicture id={word.id}/><button type="button" onClick={() => speech.speak(word.word)} disabled={recorder.busy}><Volume2/> {word.word}</button></div>
        <div className="beat-play-current"><span>Ahora practica:</span><strong>{active.toLocaleUpperCase('es')}</strong></div>
      </div>
      <div className="beat-play-drums" aria-label="Sílabas de la palabra">
        {word.syllables.map((part, index) => <div key={`${index}-${part}`} className={`beat-play-drum ${index === syllable ? 'active' : visited.includes(index) ? 'visited' : 'pending'}`}>
          <img src="/illustrations/fluency-menu/syllable-drum.png" alt=""/>
          <span>{part}</span>
          {index > syllable && <LockKeyhole className="beat-drum-lock" aria-hidden="true"/>}
          <small>{index === syllable ? 'Ahora' : visited.includes(index) ? 'Revisada' : 'Después'}</small>
        </div>)}
      </div>
      <div className="beat-play-feedback" role="status">
        {recorder.phase === 'recording' ? 'Te estoy escuchando. Pulsa el micrófono para terminar.' :
          recorder.phase === 'processing' ? 'Preparando tu grabación…' :
            recorder.result ? `Escuché: «${recorder.result.transcripcion}». Es una transcripción tentativa.` :
              (recorder.phase !== 'ready' && recorder.message) || 'Escucha el sonido e inténtalo a tu ritmo.'}
      </div>
      <div className="beat-play-actions">
        <button type="button" onClick={playSyllable} disabled={recorder.busy}><Volume2/> Escuchar sílaba</button>
        <button type="button" className={`beat-play-mic ${recorder.phase === 'recording' ? 'recording' : ''}`} aria-label={recorder.phase === 'recording' ? 'Terminar grabación' : 'Grabar mi voz'} disabled={recorder.phase === 'requesting' || recorder.phase === 'processing'} onClick={() => { playback.current?.pause(); if (recorder.phase === 'recording') recorder.stop(); else void recorder.start(); }}><Mic/></button>
        <button type="button" onClick={() => { recorder.cancel(); speech.stop(); }} disabled={recorder.phase === 'ready'}><RotateCcw/> Intentar de nuevo</button>
      </div>
      {recorder.recordingUrl && <audio ref={playback} className="beat-play-recording" controls src={recorder.recordingUrl} aria-label="Escuchar mi voz"/>}
      <button type="button" className="beat-play-next" onClick={next} disabled={recorder.busy}>{syllable + 1 < word.syllables.length ? 'Continuar' : isLast ? 'Terminar ronda' : 'Siguiente palabra'} <ArrowRight/></button>
      <p className="beat-play-disclaimer">La voz se muestra como texto tentativo; el juego no califica la pronunciación.</p>
    </section>
  </div>;
}

export function BeatGameScreen({ patientId, speech, onBack, onFinish }: {
  patientId: number; speech: Speech; onBack: () => void; onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const word = fluencyBeatWords[index];
  return <main className="beat-play" aria-label="Juego Tambor de sílabas">
    <nav className="beat-play-nav">
      <button type="button" onClick={() => { speech.stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-play-sign"><Flower2/> Mundo de Fluidez <Flower2/></div>
      <SoundToggle/><button type="button" disabled={busy} onClick={() => speech.speak('Hola. Bienvenido al Ritmo de las Palabras. Aquí compartimos ideas a nuestro propio ritmo.')}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-play-header">
      <img src="/words/island/drum.webp" alt=""/>
      <div><h1>Tambor de sílabas</h1><p>Escucha, pronuncia y descubre el ritmo de las palabras.</p></div>
      <div className="beat-play-progress"><strong>Palabra {index + 1} de {fluencyBeatWords.length}</strong><span aria-label={`${index} palabras recorridas`}>{fluencyBeatWords.map((item, i) => <Star key={item.id} fill={i < index ? 'currentColor' : 'none'} />)}</span></div>
    </header>
    <BeatRound key={word.id} word={word} patientId={patientId} speech={speech} onBusy={setBusy} isLast={index === fluencyBeatWords.length - 1} onNext={() => index === fluencyBeatWords.length - 1 ? onFinish() : setIndex(value => value + 1)}/>
  </main>;
}
