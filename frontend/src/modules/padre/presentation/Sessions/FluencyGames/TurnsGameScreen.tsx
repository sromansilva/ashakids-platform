import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Hand, Mic, RotateCcw, Star, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { useWordRecorder } from '../WordGames/useWordRecorder';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './turns-tutorial.css';
import './turns-game-screen.css';

const questions = [
  '¿Cuál es tu animal favorito?',
  '¿Qué te gusta hacer cuando juegas?',
  '¿Qué te hace sonreír?',
];
type Speech = ReturnType<typeof useFluencySpeech>;

function Conversation({ question, patientId, speech, onNext, last }: {
  question: string; patientId: number; speech: Speech; onNext: () => void; last: boolean;
}) {
  const [phase, setPhase] = useState(0);
  const [voiceNotice, setVoiceNotice] = useState('');
  const speaking = useRef(false);
  const voiceRequest = useRef(0);
  const recorder = useWordRecorder(question, speech.stop, patientId);
  const prompt = phase === 0 ? `¡Hola! ${question}` : phase === 1 ? 'Escuchemos con calma. Cuando quieras, puedes continuar.' : `¡Ahora es tu turno! ${question}`;
  const listen = useCallback(async () => {
    const request = ++voiceRequest.current;
    speaking.current = false;
    speech.stop();
    setVoiceNotice('');
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setVoiceNotice('No se puede reproducir la pregunta en este navegador. Léela y continúa cuando quieras.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(`¡Hola! ${question}`);
    utterance.lang = 'es-PE';
    utterance.rate = 0.88;
    utterance.pitch = 1.04;
    const synth = window.speechSynthesis;
    let voices = synth.getVoices();
    if (!voices.length && typeof synth.addEventListener === 'function') {
      voices = await new Promise<SpeechSynthesisVoice[]>(resolve => {
        const finish = () => { window.clearTimeout(timeout); synth.removeEventListener('voiceschanged', finish); resolve(synth.getVoices()); };
        const timeout = window.setTimeout(finish, 1500);
        synth.addEventListener('voiceschanged', finish, { once: true });
        if (synth.getVoices().length) finish();
      });
    }
    if (request !== voiceRequest.current) return;
    const spanish = voices.filter(voice => /^es[-_]/i.test(voice.lang));
    const female = spanish.filter(voice => /female|mujer|sabina|helena|paloma|dalia|elvira|paulina|camila|salome|salomé|lupe|mia|mía|isabella|catalina|monica|mónica|google español/i.test(voice.name));
    utterance.voice = female.find(voice => /es[-_](PE|MX|US|CO)/i.test(voice.lang)) || female[0] || null;
    if (!utterance.voice) {
      setVoiceNotice('No encontramos una voz femenina en español en este dispositivo. Puedes leer la pregunta y continuar.');
      return;
    }
    speaking.current = true;
    utterance.onend = () => { if (speaking.current) { speaking.current = false; setPhase(1); } };
    utterance.onerror = () => { if (speaking.current) { speaking.current = false; setVoiceNotice('No se pudo reproducir la pregunta. Puedes leerla y continuar.'); } };
    synth.speak(utterance);
  }, [question, speech.stop]);
  useEffect(() => { void listen(); return () => { voiceRequest.current++; speaking.current = false; speech.stop(); }; }, [listen, speech.stop]);

  return <div className="turns-game-content">
    <div className="turns-game-puppy"><img src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador acompañando la conversación"/></div>
    <div className="turns-game-bubble" aria-live="polite">{prompt}</div>
    <div className="turns-game-steps" aria-label="Momentos de la conversación">
      {[[Volume2, 'Escuchar'], [Hand, 'Esperar'], [Mic, 'Tu turno']].map(([Icon, label], index) => {
        const StepIcon = Icon as typeof Mic;
        return <div key={label as string} className={phase === index ? 'current' : ''} aria-current={phase === index ? 'step' : undefined}><StepIcon/><span>{label as string}</span></div>;
      })}
    </div>
    <section className="turns-game-voice" aria-label="Tu participación">
      {phase < 2 ? <>
        <button type="button" className="turns-game-mic is-listening" aria-label={phase === 0 ? 'Escuchar la pregunta' : 'Escuchar indicación de espera'} onClick={() => phase === 0 ? listen() : speech.speak('Espera a que termine.')}><Volume2/></button>
        <p>{phase === 0 ? 'Escucha lo que te cuento' : 'Esperamos con calma'}</p>
        {voiceNotice && <small role="status">{voiceNotice}</small>}
        <button className="turns-game-action" type="button" onClick={() => { voiceRequest.current++; speaking.current = false; speech.stop(); setPhase(value => value + 1); }}>{phase === 0 ? 'Ya escuché' : 'Estoy listo'} <ArrowRight/></button>
      </> : <>
        <button type="button" className={`turns-game-mic ${recorder.phase === 'recording' ? 'is-recording' : ''}`} disabled={recorder.phase === 'requesting' || recorder.phase === 'processing'} aria-label={recorder.phase === 'recording' ? 'Terminar de hablar' : 'Iniciar grabación'} onClick={() => recorder.phase === 'recording' ? recorder.stop() : void recorder.start()}><Mic/></button>
        <p role="status">{recorder.phase === 'recording' ? 'Te estoy escuchando…' : recorder.phase === 'processing' ? 'Preparando tu mensaje…' : 'Comparte tu idea a tu ritmo'}</p>
        <div className="turns-game-wave" aria-hidden="true">{recorder.levels.map((level, index) => <i key={index} style={{ height: `${Math.max(5, level * 35)}px` }}/>)}</div>
        {recorder.phase === 'recording' ? <button className="turns-game-action" type="button" onClick={recorder.stop}>Terminar de hablar</button> : <button className="turns-game-action" type="button" disabled={recorder.busy} onClick={onNext}>{last ? 'Terminar la ronda' : 'Siguiente conversación'} <ArrowRight/></button>}
        {recorder.busy && <button className="turns-game-action" type="button" onClick={() => { recorder.cancel(); onNext(); }}>Seguir sin micrófono <ArrowRight/></button>}
        <small>El micrófono es opcional; cada grabación dura hasta 10 segundos.</small>
      </>}
    </section>
    <section className="turns-game-transcript" aria-live="polite"><h2>Lo que estás diciendo:</h2><p>{recorder.result?.transcripcion || (recorder.phase === 'recording' ? 'Te escucho…' : 'Tu idea aparecerá aquí si decides grabarla.')}</p>{recorder.result && <small>Transcripción tentativa.</small>}{recorder.message && <small role="status">{recorder.message}</small>}</section>
  </div>;
}

export function TurnsGameScreen({ patientId, speech, onBack, onFinish }: { patientId: number; speech: Speech; onBack: () => void; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  function reset() { speech.stop(); setIndex(0); setRound(value => value + 1); }
  return <main className="beat-tutorial turns-tutorial turns-game" aria-label="Juego Pasa el turno">
    <nav className="beat-nav" aria-label="Navegación del mundo"><button type="button" className="asha-press asha-press-light" onClick={() => { speech.stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button><div className="beat-sign"><Flower2/> Mundo de Fluidez <Flower2/></div><SoundToggle/><button type="button" className="asha-press asha-press-light" onClick={() => speech.speak('Acompaña una conversación escuchando y esperando tu turno.')}><Volume2/> Escuchar instrucción</button></nav>
    <header className="beat-hero turns-game-header"><span className="turns-hero-bubbles" aria-hidden="true"><i>•••</i><i>•••</i></span><div className="turns-game-title"><h1 className="font-display">Pasa el turno</h1><p>Escuchamos y compartimos.</p></div><div className="turns-game-progress"><strong>Conversación {index + 1} de {questions.length}</strong><span aria-label={`${index} conversaciones completadas`}>{questions.map((question, i) => <Star key={question} className={i <= index ? 'fill-warn text-warn' : 'fill-violet-200 text-violet-300'}/>)}</span></div><button className="turns-game-reset asha-press asha-press-light" type="button" onClick={reset}><RotateCcw/> Reiniciar</button></header>
    <section className="beat-panel turns-game-panel"><Conversation key={`${round}-${index}`} question={questions[index]} patientId={patientId} speech={speech} last={index === questions.length - 1} onNext={() => { speech.stop(); if (index === questions.length - 1) onFinish(); else setIndex(value => value + 1); }}/></section>
  </main>;
}
