import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Mic, Pause, Play, Square, Star, UserRound, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { useWordRecorder } from '../WordGames/useWordRecorder';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './round-game-screen.css';

const rounds = [
  { title: 'El jardín', lines: ['Hoy encontré una mariposa en el jardín.', '¡Sí! Sus alas eran muy bonitas.', 'Busca la flor del jardín.'], question: '¿Qué te gustaría ver en el jardín?' },
  { title: 'La pelota', lines: ['Tengo una pelota nueva.', 'Es azul y tiene estrellas amarillas.', 'La pelota es redonda y puedes jugar con ella.'], question: '¿A qué te gustaría jugar con nosotros?' },
  { title: 'Entre amigos', lines: ['Hoy estoy muy feliz.', 'Hoy jugué con mis amigos en el parque.', 'Todos comparten una idea.'], question: '¿Qué te hace feliz?' },
];
const turtleClips = ['/words/voice/v106/49a85fb7f095e348.mp3', '/words/voice/v106/9e4d6c08db0182f6.mp3', '/words/voice/fluency-v1/39046aca7e60dd2d.mp3'];
const promptClips = ['/words/voice/round-prompts/jardin.mp3', '/words/voice/round-prompts/pelota.mp3', '/words/voice/round-prompts/felicidad.mp3'];
const friendClips = [
  ['hector-05.wav', 'hector-06.wav', 'hector-08.wav'],
  ['hector-09.wav', 'hector-11.wav', 'hector-10.wav'],
  ['hector-13.wav', 'hector-15.wav', 'hector-16.wav'],
];
const friends = ['Conejito', 'Zorrito', 'Tortuguita', 'Tú'];

function ChildTurn({ patientId, stopSpeech, onShared }: { patientId: number; stopSpeech: () => void; onShared: () => void }) {
  const recorder = useWordRecorder('', stopSpeech, patientId, { fallbackHint: 'Puedes continuar sin grabar.' });
  const transcript = recorder.result?.transcripcion.trim();
  return <div className="round-game-record" aria-label="Tu turno para hablar">
    <p>¡Es tu turno! Pulsa el micrófono y cuéntanos tu idea, o continúa sin grabar.</p>
    <div className="flex flex-wrap justify-center gap-3">
      {recorder.phase === 'recording' ? <button type="button" className="asha-press asha-press-light" onClick={recorder.stop}><Square/> Terminé de hablar</button> : <button type="button" className="asha-press asha-press-light" disabled={recorder.busy} onClick={() => void recorder.start()}><Mic/> {recorder.phase === 'result' ? 'Grabar otra vez' : 'Hablar'}</button>}
      {!transcript && <button type="button" className="asha-press asha-press-light" disabled={recorder.busy} onClick={onShared}>Continuar sin grabar</button>}
    </div>
    {recorder.phase === 'recording' && <span role="status">Te estamos escuchando… {recorder.elapsed} s</span>}
    {(recorder.phase === 'requesting' || recorder.phase === 'processing') && <span role="status">{recorder.phase === 'requesting' ? 'Preparando micrófono…' : 'Preparando lo que dijiste…'}</span>}
    {recorder.message && <span role="status">{recorder.message}</span>}
    {transcript && <><p className="round-game-transcript"><strong>Escuché:</strong> {transcript}</p><small>El texto es una transcripción tentativa.</small><button type="button" className="asha-press asha-press-violet" onClick={onShared}>Compartir mi idea</button></>}
  </div>;
}

export function RoundGameScreen({ patientId, speech, onBack, onFinish }: { patientId: number; speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onFinish: () => void }) {
  const [round, setRound] = useState(0);
  const [turn, setTurn] = useState(0);
  const [shared, setShared] = useState(false);
  const [paused, setPaused] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const voiceRequest = useRef(0);
  const friendAudio = useRef<HTMLAudioElement | null>(null);
  const stopAudio = useCallback(() => {
    voiceRequest.current++;
    if (friendAudio.current) { friendAudio.current.onended = null; friendAudio.current.onerror = null; friendAudio.current.pause(); friendAudio.current = null; }
    speech.stop();
  }, [speech.stop]);
  const current = rounds[round];
  const phrase = shared ? '¡Gracias por compartir tu idea!' : turn < 3 ? current.lines[turn] : `¡Ahora es tu turno! ${current.question} Cuéntanos con tu voz, a tu ritmo.`;
  const speak = useCallback((text: string, character = turn === 3 ? 2 : turn, advance = false) => {
    stopAudio(); setAudioNotice('');
    const request = voiceRequest.current;
    const friendLine = turn < 3 && text === rounds[round].lines[turn];
    const childPrompt = turn === 3 && !shared && text === phrase;
    if (childPrompt) {
      const audio = new Audio(promptClips[round]);
      friendAudio.current = audio;
      audio.onended = () => { if (request === voiceRequest.current) friendAudio.current = null; };
      const failed = () => { if (request === voiceRequest.current) setAudioNotice('No se pudo escuchar el audio. Puedes leer la pregunta.'); };
      audio.onerror = failed;
      try { void audio.play().catch(failed); } catch { failed(); }
      return;
    }
    const playRecorded = () => {
      if (request !== voiceRequest.current || !friendLine) return;
      const audio = new Audio(turn === 2 ? turtleClips[round] : `/words/voice/hector-chat/${friendClips[round][turn]}`);
      friendAudio.current = audio;
      audio.playbackRate = [1, .98, 1][character] ?? 1;
      audio.onended = () => { if (request === voiceRequest.current) { friendAudio.current = null; if (advance) setTurn(value => Math.min(value + 1, 3)); } };
      const failed = () => { if (request === voiceRequest.current) setAudioNotice('No se pudo reproducir el audio. Puedes continuar leyendo.'); };
      audio.onerror = failed;
      try { void audio.play().catch(failed); } catch { failed(); }
    };
    if (friendLine && (turn === 0 || turn === 2)) { playRecorded(); return; }
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { if (friendLine) playRecorded(); else setAudioNotice('El audio no está disponible; puedes leer la pregunta.'); return; }
    const synth = window.speechSynthesis;
    let started = false;
    const play = () => {
      if (request !== voiceRequest.current || started) return;
      started = true;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-PE';
      utterance.rate = character === 2 ? .9 : .95;
      utterance.pitch = character === 2 ? 1.03 : 1.08;
      const spanish = synth.getVoices().filter(voice => /^es[-_]/i.test(voice.lang));
      const preferred = [...spanish].sort((a, b) => Number(/sabina|helena|paloma|dalia|paulina|camila|salomé|female/i.test(b.name)) - Number(/sabina|helena|paloma|dalia|paulina|camila|salomé|female/i.test(a.name)));
      const friendly = preferred.find(voice => /camila/i.test(voice.name)) || preferred.find(voice => /dalia|paulina|salomé|sabina|helena|paloma|female/i.test(voice.name));
      if (childPrompt && !friendly) { setAudioNotice('No hay una voz femenina en español disponible para leer la pregunta completa.'); return; }
      if (friendLine && character === 1 && !preferred.length) { playRecorded(); return; }
      // La tortuguita y su pregunta comparten siempre la misma voz.
      utterance.voice = childPrompt ? friendly || null : preferred[character === 1 && preferred.length > 1 ? 1 : 0] || null;
      utterance.onend = () => { if (advance && request === voiceRequest.current) setTurn(value => Math.min(value + 1, 3)); };
      utterance.onerror = event => { if (request === voiceRequest.current && event.error !== 'interrupted' && event.error !== 'canceled') { if (friendLine && character === 1) playRecorded(); else setAudioNotice('No se pudo reproducir el audio; puedes continuar leyendo.'); } };
      synth.speak(utterance);
    };
    if (synth.getVoices().length) play();
    else { synth.addEventListener('voiceschanged', play, { once: true }); window.setTimeout(play, 500); }
  }, [stopAudio, turn, round, shared, phrase]);
  useEffect(() => { if (!paused) speak(phrase, turn === 3 ? 2 : turn, turn < 3); return stopAudio; }, [phrase, paused, speak, stopAudio, turn]);
  const next = () => {
    stopAudio();
    if (round < rounds.length - 1) { setRound(round + 1); setTurn(0); setShared(false); }
    else onFinish();
  };
  return <main className="round-game" aria-label="Juego Ronda de amigos">
    <nav className="round-game-nav"><button type="button" className="asha-press asha-press-light" onClick={() => { stopAudio(); onBack(); }}><ArrowLeft/> Volver a los juegos</button><img src="/illustrations/fluency-menu/chat-world-sign.png" alt="Mundo de Fluidez"/><SoundToggle/><button type="button" className="asha-press asha-press-light" onClick={() => speak(phrase, turn === 3 ? 2 : turn, turn < 3)}><Volume2/> Escuchar instrucción</button></nav>
    <header className="round-game-header"><div className="round-game-round"><Flower2 aria-hidden="true"/> <span>Ronda {round + 1} de 3<br/><strong>{current.title}</strong></span></div><h1 className="font-display">Ronda de amigos</h1><div className="round-game-stars" aria-label={`${round} de 3 rondas completadas`}>{rounds.map((item, i) => <Star key={item.title} className={i < round ? 'filled' : ''}/>)}</div></header>
    <div className="round-game-body"><section className="round-game-scene" aria-label="Amigos en el jardín">
      <img className="round-game-art" src="/illustrations/fluency-menu/round-garden-new.png" alt="Perrito explorador con un conejo, un zorro y una tortuga en una ronda en el jardín"/>
      <div className="round-game-center-star" aria-hidden="true"><Star/></div>
      <div className={`round-game-dialog round-game-dialog-${turn}`} aria-live="polite"><button type="button" aria-label="Escuchar nuevamente" onClick={() => speak(phrase, turn === 3 ? 2 : turn, turn < 3)}><Volume2/></button><span className="round-game-dialog-name">{turn === 3 ? 'Tortuguita te pregunta' : friends[turn]}</span>{phrase}</div>
      {turn < 3 && <div className={`round-game-indicator round-game-indicator-${turn}`} aria-hidden="true"/>}
      {turn === 3 && !shared && <ChildTurn key={round} patientId={patientId} stopSpeech={stopAudio} onShared={() => setShared(true)}/>}
    </section><aside className="round-game-friends"><h2>Nuestro turno</h2><ol>{friends.map((name, i) => <li key={name} className={i === turn ? 'active' : ''}><span className={`round-game-avatar round-game-avatar-${i}`}>{i === 3 && <UserRound/>}</span><span><strong>{name}</strong><small>{i === turn ? i === 3 ? '¡Es tu turno!' : 'Está hablando' : i < turn ? 'Ya compartió' : 'Espera su turno'}</small></span></li>)}</ol></aside></div>
    <footer className="round-game-footer"><button className="round-game-pause" type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Reanudar audio' : 'Pausar audio'}>{paused ? <Play/> : <Pause/>}</button><p><Star/> {turn === 3 ? shared ? '¡Gracias por compartir tu idea!' : '¡Es tu turno! Cuéntanos a tu ritmo.' : 'Escucha con atención a tu amigo.'}</p>{shared && <button className="round-game-next" type="button" onClick={next}>{round === rounds.length - 1 ? 'Terminar' : 'Siguiente ronda'} <ArrowRight/></button>}</footer>
    {audioNotice && turn < 3 && <button type="button" className="round-game-next" onClick={() => { setAudioNotice(''); setTurn(value => Math.min(value + 1, 3)); }}>Continuar leyendo <ArrowRight/></button>}
    {audioNotice && <p className="round-game-notice" role="status">{audioNotice}</p>}
  </main>;
}
