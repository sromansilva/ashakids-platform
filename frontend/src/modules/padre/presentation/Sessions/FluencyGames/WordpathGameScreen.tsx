import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Footprints, Heart, RotateCcw, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { useFluencySpeech } from './useFluencySpeech';
import { createGameNarrator, voiceKey } from '../gameNarrator';
import { wordVoiceFiles } from '../WordGames/wordVoiceIndex';
import { useWordRecorder } from '../WordGames/useWordRecorder';
import './beat-tutorial.css';
import './wordpath-game.css';

const levels = [
  { animal: 'tortuga', article: 'la', image: '/illustrations/wordpath-animals/turtle.png', words: ['La', 'tortuga', 'camina', 'lento.'] },
  { animal: 'conejo', article: 'el', image: '/illustrations/wordpath-animals/rabbit.png', words: ['El', 'conejo', 'salta', 'feliz.'] },
  { animal: 'mariposa', article: 'la', image: '/illustrations/wordpath-animals/butterfly.png', words: ['La', 'mariposa', 'vuela', 'alto.'] },
  { animal: 'gato', article: 'el', image: '/illustrations/wordpath-animals/cat.png', words: ['El', 'gato', 'mira', 'el sol.'] },
  { animal: 'pájaro', article: 'el', image: '/illustrations/wordpath-animals/bird.png', words: ['El', 'pájaro', 'canta', 'suave.'] },
  { animal: 'caracol', article: 'el', image: '/illustrations/wordpath-animals/snail.png', words: ['El', 'caracol', 'pasea', 'tranquilo.'] },
  { animal: 'perrito', article: 'el', image: '/illustrations/wordpath-animals/dog.png', words: ['El', 'perrito', 'juega', 'contento.'] },
  { animal: 'pez', article: 'el', image: '/illustrations/wordpath-animals/fish.png', words: ['El', 'pez', 'nada', 'feliz.'] },
] as const;
const instruction = 'Avanza una palabra cada vez.';
const normalize = (value: string) => value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '').trim().replace(/\s+/g, ' ');

export function WordpathGameScreen({ patientId, speech, onBack, onFinish }: {
  patientId: number; speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onFinish: () => void;
}) {
  const [level, setLevel] = useState(0);
  const [next, setNext] = useState(0);
  const [audioNotice, setAudioNotice] = useState('');
  const [narrator] = useState(() => createGameNarrator(wordVoiceFiles, '/words/voice/v106', setAudioNotice));
  const current = levels[level];
  const completed = next === current.words.length;
  const target = completed ? '' : current.words[next].replace(/[.!?,]+$/g, '');
  const recorder = useWordRecorder(target, () => { narrator.stop(); speech.stop(); }, patientId, { autoStopAfterSpeech: true });
  const needsRetry = Boolean(recorder.result) || (recorder.phase === 'error' && /reconocer|obtener una transcripción|grabación fue muy breve/i.test(recorder.message));
  useEffect(() => { speech.speak(instruction); return () => speech.stop(); }, [speech.speak, speech.stop]);
  useEffect(() => () => narrator.stop(), [narrator]);
  useEffect(() => {
    if (!recorder.result || !target) return;
    if (normalize(recorder.result.transcripcion) === normalize(target)) {
      recorder.cancel();
      setNext(value => value + 1);
      setAudioNotice('¡Muy bien! Vamos a la siguiente piedra.');
    }
  }, [recorder.result, target]);
  const choose = (index: number) => {
    if (index > next || recorder.busy) return;
    if (index === next) { setAudioNotice(''); void recorder.start(); return; }
    speech.stop();
    const word = current.words[index].replace(/[.!?,]+$/g, '');
    setAudioNotice('');
    if (wordVoiceFiles[voiceKey(word)]) narrator.speak(word);
    else speakWord(word);
  };
  const speakWord = (word: string) => {
    narrator.stop();
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      setAudioNotice('Este dispositivo no tiene voz disponible para esta palabra. Puedes seguir el camino leyendo las piedras.');
      return;
    }
    setAudioNotice('');
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'es-ES';
    utterance.rate = 0.8;
    const voices = window.speechSynthesis.getVoices().filter(voice => voice.lang.toLowerCase().startsWith('es'));
    if (!voices.length) {
      setAudioNotice('No hay una voz en español disponible. Puedes seguir el camino leyendo las piedras.');
      return;
    }
    utterance.voice = voices.find(voice => /female|mujer|sabina|helena|elvira|monica|mónica|paulina/i.test(voice.name)) ?? voices[0] ?? null;
    utterance.onerror = () => setAudioNotice('No se pudo reproducir esta palabra. Puedes seguir el camino leyendo las piedras.');
    window.speechSynthesis.speak(utterance);
  };
  const advance = () => {
    recorder.cancel(); speech.stop(); narrator.stop(); setAudioNotice('');
    if (level === levels.length - 1) { onFinish(); return; }
    setLevel(value => value + 1);
    setNext(0);
    speech.speak(instruction);
  };
  return <main className="beat-tutorial wordpath-game" aria-label="Juego Camino de palabras">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button type="button" className="asha-press asha-press-light" onClick={() => { narrator.stop(); speech.stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div>
      <SoundToggle/><button type="button" className="asha-press asha-press-light" disabled={recorder.busy} onClick={() => { narrator.stop(); speech.speak(instruction); }}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-hero wordpath-game-hero"><img src="/illustrations/fluency-menu/wordpath.webp" alt=""/><div><h1 className="font-display">Camino de palabras</h1><p>Un paso lleva a otro, a tu manera.</p></div></header>
    <section className="wordpath-game-panel" aria-label={`Camino del ${current.animal}`}>
      <div className="wordpath-game-levels" aria-label={`Nivel ${level + 1} de ${levels.length}`}><span>Nivel {level + 1} de {levels.length}</span><div aria-hidden="true">{levels.map((item, i) => <span key={item.animal} className={i <= level ? 'is-active' : ''}/>)}</div></div>
      <div className="wordpath-game-scene">
        <span className="wordpath-game-bubble">¡Acompaña {current.article === 'la' ? 'a la' : 'al'} {current.animal} a completar su oración!</span>
        <img className="wordpath-game-dog" src="/illustrations/fluency-menu/puppy-explorer.png" alt="Perrito explorador"/>
        <div className="wordpath-game-turtle" style={{ '--path-progress': Math.min(next, 4) } as CSSProperties}><img key={current.animal} className="wordpath-game-animal" src={current.image} alt={current.animal}/></div>
        <span className="wordpath-game-flag" aria-hidden="true">🏁</span>
        <div className="wordpath-game-path" aria-label="Palabras de la oración">{current.words.map((word, index) => <button type="button" key={`${level}-${index}`} className={`wordpath-game-stone ${index < next ? 'is-done' : ''} ${index === next ? 'is-next' : ''} ${index === next && needsRetry ? 'is-retry' : ''}`} disabled={index > next || recorder.busy} onClick={() => choose(index)} aria-label={`${word}${index === next ? ', siguiente piedra' : ''}`}>{word}</button>)}</div>
      </div>
      <p className="wordpath-game-instruction"><Footprints/> Toca la piedra y di la palabra a tu ritmo.</p>
      {!completed && <div className="wordpath-voice" role="status">
        {recorder.phase === 'recording' ? <>Te escucho. Di «{target}» y haz una pausa.</> :
          recorder.phase === 'requesting' ? 'Preparando el micrófono…' : recorder.phase === 'processing' ? 'Preparando la transcripción…' :
          recorder.result ? <>Escuché «{recorder.result.transcripcion}». Es una transcripción tentativa. Inténtalo otra vez: «{target}».</> :
          recorder.phase === 'error' && /micrófono|respuesta está tardando/i.test(recorder.message) ? 'No pudimos usar el micrófono. Puedes seguir con el botón Lo dijo.' :
          recorder.phase === 'error' ? `${recorder.message.replace(/\s*(Puedes seguir con las imágenes\.|o sigue con las imágenes\.|o jugar con las imágenes\.)/gi, '')} Pide ayuda a un adulto y vuelve a tocar la piedra.` : <>Toca «{target}» para hablar. <button type="button" onClick={() => { if (wordVoiceFiles[voiceKey(target)]) narrator.speak(target); else speakWord(target); }}>Escuchar palabra</button></>}
      </div>}
      {!completed && <p>Para el adulto: si ya dijo la palabra, puedes continuar sin grabar. <button type="button" disabled={recorder.busy} onClick={() => { recorder.cancel(); narrator.stop(); speech.stop(); setNext(value => value + 1); setAudioNotice('¡Vamos a la siguiente piedra!'); }}>Lo dijo</button></p>}
      <p className="wordpath-game-progress" role="status">{completed ? '¡Completaste la oración!' : `${next} de ${current.words.length} piedras recorridas`}</p>
      <div className="wordpath-game-actions"><button type="button" className="wordpath-game-reset asha-press asha-press-light" onClick={() => { recorder.cancel(); narrator.stop(); speech.stop(); setAudioNotice(''); setNext(0); }}><RotateCcw/> Empezar de nuevo</button><Btn variant="cta" size="lg" disabled={!completed} onClick={advance}>{level === levels.length - 1 ? <>¡Llegué a mi ritmo! <Heart/></> : <>Siguiente camino <ArrowRight/></>}</Btn></div>
      {(audioNotice || speech.notice) && <p role="status">{audioNotice || speech.notice}</p>}
    </section>
  </main>;
}
