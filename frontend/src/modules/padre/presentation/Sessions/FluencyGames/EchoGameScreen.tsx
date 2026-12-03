import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, MessageCircle, RotateCcw, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { useFluencySpeech } from './useFluencySpeech';
import { createGameNarrator } from '../gameNarrator';
import { wordVoiceFiles } from '../WordGames/wordVoiceIndex';
import './beat-tutorial.css';
import './echo-game-screen.css';

const phrases = [
  ['El gato', 'duerme', 'en casa.'],
  ['El conejo', 'come', 'zanahoria.'],
  ['El perro', 'juega', 'con la pelota.'],
];

export function EchoGameScreen({ speech, onBack, onFinish }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onFinish: () => void }) {
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState(0);
  const [hint, setHint] = useState('¡Sigue el eco tocando cada burbuja en orden!');
  const [audioNotice, setAudioNotice] = useState('');
  const [narrator] = useState(() => createGameNarrator(wordVoiceFiles, '/words/voice/v106', setAudioNotice));
  const words = phrases[round];
  const phrase = words.join(' ');
  useEffect(() => () => { narrator.stop(); speech.stop(); }, [narrator, speech.stop]);
  function say(text: string) { speech.stop(); narrator.speak(text.replace(/[.!?¿,]+$/g, '')); }
  function choose(index: number) {
    say(words[index]);
    if (index !== selected) { setHint('Busca la burbuja que brilla para continuar.'); return; }
    setSelected(index + 1);
    setHint(index === words.length - 1 ? '¡Muy bien! Escucha y repite la frase completa.' : '¡Muy bien! Ahora toca la siguiente burbuja.');
  }
  function reset() { narrator.stop(); speech.stop(); setSelected(0); setHint('¡Sigue el eco tocando cada burbuja en orden!'); }
  return <main className="beat-tutorial echo-game" aria-label="Juego Eco de palabras">
    <nav className="beat-nav" aria-label="Navegación del mundo"><button type="button" onClick={() => { narrator.stop(); speech.stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button><div className="beat-sign"><Flower2/> Mundo de Fluidez <Flower2/></div><SoundToggle/><button type="button" onClick={() => { narrator.stop(); speech.speak('Toca cada burbuja en orden.'); }}><Volume2/> Escuchar instrucción</button></nav>
    <header className="beat-hero echo-game-hero"><div className="echo-game-icon" aria-hidden="true"><MessageCircle/><MessageCircle/></div><div><h1>Eco de palabras</h1><p>Una frase salta de burbuja en burbuja.</p></div></header>
    <section className="echo-game-panel" aria-label={`Frase ${round + 1} de ${phrases.length}`}>
      <div className="echo-game-progress" aria-label={`Frase ${round + 1} de ${phrases.length}`}>{phrases.map((_, i) => <span key={i} className={i === round ? 'active' : ''}>{i + 1}</span>)}</div>
      <img className="echo-game-puppy" src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador acompañándote"/>
      <div className="echo-game-hint" aria-live="polite">{hint}</div>
      <div className="echo-game-play"><div className="echo-game-words">{words.map((word, index) => <button key={index} type="button" className={`echo-game-word word-${index} ${selected === index ? 'current' : ''} ${selected > index ? 'done' : ''}`} onClick={() => choose(index)} aria-label={`${word}${selected === index ? ', siguiente burbuja' : ''}`}>{word}</button>)}</div>
        <button className="echo-game-listen" type="button" onClick={() => { speech.stop(); narrator.speak(phrase); }}><Volume2/><span className="echo-game-wave" aria-hidden="true">▂▅▇▃▆▂</span> Escucha la frase completa</button>
        <div className="echo-game-actions"><button type="button" onClick={reset}><RotateCcw/> Repetir frase</button><button type="button" disabled={selected < words.length} onClick={() => { speech.stop(); if (round === phrases.length - 1) onFinish(); else { setRound(round + 1); reset(); } }}>{round === phrases.length - 1 ? 'Terminar' : 'Siguiente frase'} <ArrowRight/></button></div>
      </div>
      {(audioNotice || speech.notice) && <p className="echo-game-notice" role="status">{audioNotice || speech.notice}</p>}
    </section>
  </main>;
}
