import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Hand, Heart, Music2, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { voiceKey } from '../gameNarrator';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { hectorVoiceFiles } from './hectorVoiceIndex';
import type { useFluencySpeech } from './useFluencySpeech';
import './chat-game-screen.css';

type Phase = 'listening' | 'turn' | 'sharing' | 'reaction' | 'complete';
type Conversation = { line: string; icon: 'drum' | 'ball' | 'heart'; options: { text: string; reply: string }[] };
const conversations: Conversation[] = [
  { line: 'Me gusta jugar con el tambor.', icon: 'drum', options: [
    { text: '¡Qué entretenido!', reply: '¡Sí! Me divierto mucho creando ritmos.' },
    { text: '¡Yo también quiero tocarlo!', reply: '¡Genial! Podemos tocar juntos.' },
    { text: '¿Me enseñas un ritmo?', reply: '¡Claro! Te enseñaré uno muy divertido.' },
  ] },
  { line: 'Hoy encontré una mariposa en el jardín.', icon: 'heart', options: [
    { text: '¡Qué bonita!', reply: '¡Sí! Sus alas eran muy bonitas.' },
    { text: '¿De qué color era?', reply: 'Era amarilla y tenía puntitos azules.' },
    { text: '¡Me gustaría verla!', reply: '¡Vamos juntos a buscarla en el jardín!' },
  ] },
  { line: 'Tengo una pelota nueva.', icon: 'ball', options: [
    { text: '¡Vamos a jugar!', reply: '¡Sí! Podemos jugar juntos.' },
    { text: '¿De qué color es?', reply: 'Es azul y tiene estrellas amarillas.' },
    { text: '¡Qué divertido!', reply: '¡Sí! Me gusta mucho jugar con ella.' },
  ] },
  { line: 'Hoy estoy muy feliz.', icon: 'heart', options: [
    { text: '¡Me alegra mucho!', reply: '¡Gracias! Me gusta compartir mi alegría.' },
    { text: '¿Qué pasó?', reply: 'Hoy jugué con mis amigos en el parque.' },
    { text: '¡Yo también estoy feliz!', reply: '¡Qué alegría estar felices juntos!' },
  ] },
  { line: 'Me gusta pasar tiempo contigo.', icon: 'heart', options: [
    { text: '¡A mí también!', reply: '¡Me alegra que disfrutemos juntos!' },
    { text: '¡Somos buenos amigos!', reply: '¡Sí! Me encanta ser tu amigo.' },
    { text: '¿Jugamos juntos?', reply: '¡Claro! Elijamos un juego juntos.' },
  ] },
];

function chooseRound() { return [conversations[0], ...conversations.slice(1).map(item => ({ item, order: Math.random() })).sort((a, b) => a.order - b.order).slice(0, 2).map(entry => entry.item)]; }

export function ChatGameScreen({ speech, onBack, onFinish }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onFinish: () => void }) {
  const [round, setRound] = useState(chooseRound);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('listening');
  const [selected, setSelected] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const generation = useRef(0);
  const current = round[index];

  const stop = useCallback(() => {
    generation.current++;
    speech.stop();
    if (audio.current) { audio.current.onended = null; audio.current.onerror = null; audio.current.pause(); audio.current = null; }
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, [speech.stop]);

  const say = useCallback((text: string, done: () => void, speaker: 'friend' | 'answer' = 'friend') => {
    stop();
    const token = generation.current;
    let settled = false;
    const end = () => { if (!settled && generation.current === token) { settled = true; setSpeaking(false); done(); } };
    const unavailable = end;
    const recordedFriend = speaker === 'friend' ? hectorVoiceFiles[voiceKey(text)] : undefined;
    const file = recordedFriend ?? fluencyVoiceFiles[voiceKey(text)];
    if (file && typeof Audio !== 'undefined') {
      const clip = new Audio(file.startsWith('/') ? file : `/words/voice/fluency-v1/${file}`); audio.current = clip;
      clip.onplaying = () => { if (generation.current === token) setSpeaking(true); };
      clip.onended = end; clip.onerror = unavailable;
      try { void clip.play().catch(unavailable); } catch { unavailable(); }
      return;
    }
    const synth = window.speechSynthesis;
    const spanish = synth?.getVoices().filter(v => /^es[-_]/i.test(v.lang)) ?? [];
    const voice = speaker === 'friend'
      ? spanish.find(v => /child|niñ[oa]|nino|chico|boy/i.test(v.name)) ?? spanish.find(v => /male|hombre|jorge|pablo|raul|raúl|alvaro|álvaro|carlos|diego/i.test(v.name) && !/female/i.test(v.name)) ?? spanish[0]
      : spanish.find(v => /female|mujer|sabina|helena|elvira|dalia|paulina|mia|mónica|monica|lucia/i.test(v.name)) ?? spanish[0];
    if (!synth || !voice || typeof SpeechSynthesisUtterance === 'undefined') { unavailable(); return; }
    const utterance = new SpeechSynthesisUtterance(text); utterance.voice = voice; utterance.lang = voice.lang; utterance.rate = .88; utterance.pitch = speaker === 'friend' ? 1.25 : 1;
    utterance.onstart = () => { if (generation.current === token) setSpeaking(true); };
    utterance.onend = end; utterance.onerror = unavailable; synth.speak(utterance);
  }, [stop]);

  const listen = useCallback(() => { setPhase('listening'); say(current.line, () => setPhase('turn')); }, [current.line, say]);
  useEffect(() => { listen(); return () => { stop(); }; }, [listen, stop, resetCount]);
  useEffect(() => { const hide = () => { if (document.hidden) { stop(); setPhase(value => value === 'listening' ? 'turn' : value === 'sharing' || value === 'reaction' ? 'complete' : value); } }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide); }, [stop]);

  function choose(option: number) {
    setSelected(option);
    setPhase('sharing');
    say(current.options[option].text, () => react(option), 'answer');
  }
  function react(option: number) {
    setPhase('reaction');
    say(current.options[option].reply, () => setPhase('complete'));
  }
  function next() { stop(); if (index === 2) setFinished(true); else { setSelected(null); setIndex(value => value + 1); } }
  function reset() { stop(); setSelected(null); setFinished(false); setIndex(0); setRound(chooseRound()); setResetCount(value => value + 1); }
  const reply = selected !== null && (phase === 'reaction' || phase === 'complete') ? current.options[selected].reply : current.line;
  const blocked = phase === 'listening' || phase === 'sharing' || phase === 'reaction';
  function replay() { if (phase === 'complete') { setPhase('reaction'); say(reply, () => setPhase('complete')); } else listen(); }

  return <main className="chat-game" aria-label="Juego Burbujas que conversan">
    <nav className="chat-game-nav" aria-label="Navegación del mundo">
      <button type="button" onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <img className="chat-game-sign" src="/illustrations/fluency-menu/chat-world-sign.png" alt="Mundo de Fluidez" />
      <SoundToggle/><button type="button" onClick={listen}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="chat-game-hero"><img src="/illustrations/fluency-menu/chat-title-bubbles.png" alt=""/><div><h1>Burbujas que conversan</h1><p>Escucha y elige qué decir después.</p></div><Sparkles aria-hidden="true"/></header>
    <section className="chat-game-stage" aria-label="Conversación">
      {finished ? <div className="chat-game-finished"><div aria-label="Tres conversaciones completadas"><Star/><Star/><Star/></div><h2>¡Qué bonito conversar contigo!</h2><p>Compartiste tres conversaciones con tu amigo.</p><button type="button" onClick={onFinish}>Terminar la ronda <ArrowRight/></button><button type="button" onClick={reset}>Jugar otra vez <RotateCcw/></button></div> : <>
        <div className="chat-game-progress" aria-label={`Conversación ${index + 1} de 3`}>{round.map((item, i) => <span key={item.line} className={i === index ? 'current' : i < index ? 'done' : ''}>{i < index ? <Check/> : i + 1}</span>)}</div>
        <div className="chat-game-friend"><img src="/illustrations/fluency-menu/puppy-explorer.png" alt="Perrito explorador"/></div>
        <div className={`chat-game-dialog ${speaking && (phase === 'listening' || phase === 'reaction') ? 'is-speaking' : ''}`} aria-live="polite"><span>{current.icon === 'drum' ? <img src="/illustrations/fluency-menu/syllable-drum.png" alt=""/> : current.icon === 'ball' ? <img src="/illustrations/fluency-menu/chat-icon-ball.png" alt=""/> : <Heart aria-hidden="true"/>}</span><strong>{reply}</strong>{speaking && (phase === 'listening' || phase === 'reaction') && <Volume2 className="chat-game-sound"/>}</div>
        <div className="chat-game-question">{phase === 'listening' ? 'Escucha a tu amigo' : phase === 'reaction' ? 'Tu amigo te responde' : phase === 'complete' ? '¡Qué bonita conversación!' : '¿Qué podrías responder?'}</div>
        <div className="chat-game-options">{current.options.map((option, i) => <button type="button" key={option.text} className={`chat-game-option option-${i} ${selected === i ? 'selected' : ''}`} disabled={blocked} aria-pressed={selected === i} onClick={() => choose(i)}><span className="chat-game-option-art" aria-hidden="true">{i === 0 && index === 0 ? <img src="/illustrations/fluency-menu/syllable-drum.png" alt=""/> : i === 0 ? <Sparkles/> : i === 1 ? <Hand/> : <Music2/>}</span><strong>{option.text}</strong>{selected === i && speaking && phase === 'sharing' && <Volume2 className="option-sound"/>}</button>)}</div>
        <div className="chat-game-controls"><button type="button" className="chat-game-secondary" onClick={replay}><Volume2/> Escucha nuevamente</button><button type="button" className="chat-game-primary" disabled={phase !== 'complete'} onClick={next}>{index === 2 ? 'Terminar conversaciones' : 'Siguiente conversación'} <ArrowRight/></button><button type="button" className="chat-game-reset" onClick={reset}><RotateCcw/> Empezar otra vez</button></div>
      </>}
    </section>
  </main>;
}
