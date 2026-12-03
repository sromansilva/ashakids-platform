import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MousePointer2, Volume2,  } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { voiceKey } from '../gameNarrator';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './chat-tutorial.css';

const intro = 'Escucha a tu amigo y elige una respuesta amable. Tu amigo termina de contarte algo. Escucha o mira las respuestas. Elige la que quieras compartir.';
const answers = ['¡Juguemos fútbol!', 'Leamos un cuento', '¡Dibujemos algo!'];
const steps = ['Tu amigo termina de contarte algo.', 'Escucha o mira las respuestas.', 'Elige la que quieras compartir.'];

export function ChatTutorial({ speech, onBack, onStart }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void }) {
  const [step, setStep] = useState<number | null>(0);
  const [activeAnswer, setActiveAnswer] = useState<number | null>(null);
  const [talking, setTalking] = useState(false);
  const [selected, setSelected] = useState(false);
  const [notice, setNotice] = useState('');
  const run = useRef(0);
  const player = useRef<HTMLAudioElement | null>(null);
  const stop = useCallback(() => {
    run.current++;
    speech.stop();
    if (player.current) { player.current.onended = null; player.current.onerror = null; player.current.pause(); player.current = null; }
    window.speechSynthesis?.cancel();
    setTalking(false); setActiveAnswer(null); setSelected(false);
  }, [speech.stop]);
  const speakText = useCallback((text: string, token: number, onEnd: () => void) => {
    const failed = () => {
      if (run.current !== token) return;
      setTalking(false);
      setNotice(answers.includes(text) ? 'No hay una voz en español disponible para esta respuesta. Puedes leerla y continuar.' : 'Toca «Escuchar instrucción» para volver a intentar el audio. También puedes avanzar con los botones.');
    };
    const file = fluencyVoiceFiles[voiceKey(text)];
    if (file && typeof Audio !== 'undefined') {
      const audio = new Audio(`/words/voice/fluency-v1/${file}`);
      player.current = audio;
      audio.onplaying = () => { if (run.current === token) setTalking(true); };
      audio.onended = () => { if (run.current === token) { setTalking(false); onEnd(); } };
      audio.onerror = failed;
      try { void audio.play().catch(failed); } catch { failed(); }
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { failed(); return; }
    const voices = synth.getVoices();
    const spanish = voices.filter(voice => /^es[-_]/i.test(voice.lang));
    const voice = spanish.find(voice => /female|mujer|sabina|helena|elvira|dalia|paulina|mia|monica|lucia/i.test(voice.name)) ?? spanish[0];
    if (!voice) { failed(); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice; utterance.lang = voice.lang; utterance.rate = 0.88;
    utterance.onstart = () => { if (run.current === token) setTalking(true); };
    utterance.onend = () => { if (run.current === token) { setTalking(false); onEnd(); } };
    utterance.onerror = failed;
    synth.speak(utterance);
  }, []);
  const play = useCallback((start: number | null, continuous: boolean) => {
    stop(); setNotice('');
    const token = run.current;
    if (start === null) {
      setStep(0);
      speakText(intro, token, () => { if (run.current === token) setStep(0); });
      return;
    }
    const next = (index: number) => {
      if (run.current !== token || index >= steps.length) return;
      setStep(index);
      speakText(steps[index], token, () => { if (continuous) next(index + 1); });
    };
    next(start);
  }, [speakText, stop]);
  const playAnswer = useCallback((index: number) => {
    stop(); setNotice(''); setStep(1); setActiveAnswer(index);
    const token = run.current;
    speakText(answers[index], token, () => { if (run.current === token) setActiveAnswer(null); });
  }, [speakText, stop]);
  useEffect(() => {
    play(null, true);
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { stop(); document.removeEventListener('visibilitychange', hide); };
  }, [play, stop]);
  const stepPictures = ['chat-step-friend.png', 'chat-step-ear.png', 'chat-step-hand.png'];
  const answerPictures = ['chat-icon-ball.png', 'chat-icon-book.png', 'chat-icon-paint.png'];
  return <main className="beat-tutorial chat-tutorial" aria-label="Tutorial de Burbujas que conversan">
    <nav className="beat-nav" aria-label="Navegación del mundo"><button type="button" onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button><div className="beat-sign chat-world-sign"><img src="/illustrations/fluency-menu/chat-world-sign.png" alt=""/><span>Mundo de Fluidez</span></div><SoundToggle/><button type="button" onClick={() => play(null, true)}><Volume2/> Escuchar instrucción</button></nav>
    <header className="beat-hero chat-hero"><div className="chat-bubbles" aria-hidden="true"><img src="/illustrations/fluency-menu/chat-title-bubbles.png" alt=""/></div><div className="chat-title"><h1>Burbujas que conversan</h1><p>Escucha y elige qué decir después</p></div><img className="beat-hero-puppy" src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador saludando"/></header>
    <section className="beat-panel chat-panel" aria-labelledby="chat-heading"><header className="chat-panel-top"><div className="beat-panel-heading"><span>Antes de empezar</span><h2 id="chat-heading">Así se juega: Burbujas que conversan</h2></div><button type="button" className="beat-listen" onClick={() => play(0, true)}><Volume2/> Escuchar instrucción</button></header>
      <div className="chat-content"><div className="chat-demo"><div className="chat-scene"><img className="chat-puppy" src="/illustrations/fluency-menu/puppy-explorer.png" alt="Perrito explorador"/><div className={`chat-question ${step === 0 && talking ? 'is-active' : ''}`}>¿Qué podemos hacer ahora? {step === 0 && talking && <Volume2/>}</div><span className="chat-butterfly" aria-hidden="true">🦋</span><span className="chat-turtle" aria-hidden="true">🐢</span><div className="chat-answers">{answers.map((answer, i) => { return <button type="button" key={answer} className={`chat-answer chat-answer-${i} ${activeAnswer === i ? 'is-active' : ''} ${selected && i === 0 ? 'is-selected' : ''}`} onClick={() => playAnswer(i)}><span className="chat-answer-icon" aria-hidden="true"><img src={`/illustrations/fluency-menu/${answerPictures[i]}`} alt="" /></span><strong>{answer}</strong>{activeAnswer === i && talking && <Volume2/>}{selected && i === 0 && <MousePointer2 className="chat-hand"/>}</button>; })}</div></div><p className="chat-hint">Se muestra automáticamente. Puedes tocar cuando quieras.</p></div>
      <div className="beat-guide chat-guide"><h3>Escucha a tu amigo y elige una respuesta amable.</h3><ol>{steps.map((text, i) => { return <li key={text}><button type="button" className={`beat-step beat-step-${i + 1} ${step === i ? 'is-speaking' : ''}`} aria-pressed={step === i} onClick={() => play(i, false)}><span className="beat-number">{i + 1}</span><span className="beat-icon"><img src={`/illustrations/fluency-menu/${stepPictures[i]}`} alt="" /></span><span>{text}</span></button></li>; })}</ol></div></div>
      {notice && <p className="chat-notice" role="status">{notice}</p>}<footer className="chat-footer"><button type="button" className="beat-listen" disabled={step === null || step === 0} onClick={() => play(Math.max(0, (step ?? 0) - 1), false)}>Atrás</button><button type="button" className="beat-listen" disabled={step === 2} onClick={() => play(step === null ? 0 : step + 1, false)}>Siguiente paso <ArrowRight/></button><button type="button" className="beat-start" onClick={() => { stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></button></footer></section>
  </main>;
}
