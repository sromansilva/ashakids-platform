import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, RotateCcw, Shell, Sprout, Volume2 } from 'lucide-react';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import { WordPicture } from '../WordGames/WordParts';
import { fluencyGames, visibleFluencyGameIds, type FluencyGameId } from './fluencyContent';
import { selectFluencyGames } from './fluencySelection';
import { FluencyGameDemo } from './FluencyGameDemo';
import { FluencyActivityScene } from './FluencyActivityScene';
import { useFluencySpeech } from './useFluencySpeech';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import { FluencyMenu } from './FluencyMenu';
import { BeatTutorial } from './BeatTutorial';
import { IslandsTutorial } from './IslandsTutorial';
import { BeatGameScreen } from './BeatGameScreen';
import { TurnsTutorial } from './TurnsTutorial';
import { RoundTutorial } from './RoundTutorial';
import { RoundGameScreen } from './RoundGameScreen';
import { FluencyCelebration } from './FluencyCelebration';
import { EchoTutorial } from './EchoTutorial';
import { ChatTutorial } from './ChatTutorial';
import { ChatGameScreen } from './ChatGameScreen';
import { TurnsGameScreen } from './TurnsGameScreen';
import { EchoGameScreen } from './EchoGameScreen';
import { WordpathTutorial } from './WordpathTutorial';
import { WordpathGameScreen } from './WordpathGameScreen';
import { WorldSoundProvider } from '../shared/WorldJourney';
import './fluency-world.css';

const welcomeVoice = Object.keys(fluencyVoiceFiles).find(text => text.startsWith('hola. bienvenido al ritmo de las palabras.')) ?? '';

function FluencyTutorial({ game, speech, onStart }: {
  game: typeof fluencyGames[number]; speech: ReturnType<typeof useFluencySpeech>; onStart: () => void;
}) {
  const [step, setStep] = useState(0);
  useEffect(() => setStep(0), [game.id]);
  return <section className="fluency-tutorial" aria-label={`Tutorial: ${game.title}`}>
    <header><div><span>Antes de empezar</span><h3>Así se juega: {game.title}</h3></div>
      <button type="button" className="fluency-secondary" onClick={() => speech.speak(`${game.goal} ${game.steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button>
    </header>
    <div className="fluency-tutorial-grid">
      <div className="fluency-demo-panel"><span className="fluency-demo-label">Mira cómo se juega</span><FluencyGameDemo gameId={game.id}/><p>Se muestra automáticamente. Puedes tocar cuando quieras.</p></div>
      <div className="fluency-tutorial-guide">
        <p className="fluency-tutorial-goal">{game.goal}</p>
        <div className="fluency-tutorial-steps" role="group" aria-label="Pasos del juego">{game.steps.map((text, index) => <button type="button" key={text} aria-pressed={step === index} onClick={() => setStep(index)}><span>{index < step ? <Check size={16}/> : index + 1}</span><span>{text}</span></button>)}</div>
        <div className="fluency-tutorial-actions"><button type="button" className="fluency-secondary" disabled={step === 0} onClick={() => setStep(value => value - 1)}>Atrás</button>
          {step < game.steps.length - 1 && <button type="button" className="fluency-secondary" onClick={() => setStep(value => value + 1)}>Siguiente paso <ArrowRight/></button>}
          <button type="button" className="fluency-action" onClick={onStart}>¡Vamos a jugar! <ArrowRight/></button>
        </div>
      </div>
    </div>
  </section>;
}

export function FluencyWorld(props: { back: () => void; legacy: () => void; birthDate?: string; patientId: number }) {
  const [muted, setMuted] = useState(false);
  return <WorldSoundProvider value={{ muted, toggle: () => setMuted(value => !value) }}><FluencyWorldInner {...props} muted={muted} onMute={() => setMuted(value => !value)}/></WorldSoundProvider>;
}

function FluencyWorldInner({ back, legacy, birthDate, patientId, muted, onMute }: { back: () => void; legacy: () => void; birthDate?: string; patientId: number; muted: boolean; onMute: () => void }) {
  const selection = selectFluencyGames(birthDate);
  const { setActive: setImmersionActive } = useContext(FamilyImmersionContext);
  const [active, setActive] = useState<FluencyGameId | null>(null);
  const [started, setStarted] = useState(false);
  const [complete, setComplete] = useState(false);
  const [catalog, setCatalog] = useState(false);
  const [visited, setVisited] = useState<FluencyGameId[]>([]);
  const speech = useFluencySpeech();
  useEffect(() => { speech.setVolume(muted ? 0 : 1); }, [muted, speech.setVolume]);
  const practice = usePracticeActivityLog(patientId, 'FLUIDEZ');
  const heading = useRef<HTMLHeadingElement>(null);
  const game = fluencyGames.find(item => item.id === active);
  const removedIds: FluencyGameId[] = ['islands', 'train', 'bridge'];
  const menu = catalog ? fluencyGames.filter(item => !removedIds.includes(item.id)) : visibleFluencyGameIds.map(id => fluencyGames.find(item => item.id === id)!);
  useLayoutEffect(() => { setImmersionActive(complete || !active || active === 'beat' || active === 'turns' || active === 'echo' || active === 'chat' || active === 'wordpath' || active === 'round' || (active === 'islands' && !started)); return () => setImmersionActive(false); }, [active, started, complete, setImmersionActive]);
  const visitedCount = menu.filter(item => visited.includes(item.id)).length;
  useEffect(() => { if (active) heading.current?.focus(); }, [active, started, complete]);
  useEffect(() => {
    if (!welcomeVoice) return;
    const timer = window.setTimeout(() => speech.speak(welcomeVoice), 100);
    return () => window.clearTimeout(timer);
  }, [speech.speak]);

  function open(id: FluencyGameId | null) {
    speech.stop(); practice.begin(); setActive(id); setStarted(false); setComplete(false);
    const selected = fluencyGames.find(item => item.id === id);
    if (selected) setVisited(previous => previous.includes(selected.id) ? previous : [...previous, selected.id]);
    if (selected && selected.id !== 'beat' && selected.id !== 'islands' && selected.id !== 'turns' && selected.id !== 'echo' && selected.id !== 'chat' && selected.id !== 'wordpath' && selected.id !== 'round') speech.speak(`${selected.goal} ${selected.steps.join(' ')}`);
  }
  function finish() { if (active) { setVisited(previous => previous.includes(active) ? previous : [...previous, active]); void practice.record(`fluency:${active}`); } setComplete(true); }
  function repeat() { speech.stop(); practice.begin(); setComplete(false); setStarted(true); }

  if (active && complete) return <FluencyCelebration gameId={active} speech={speech} saveState={practice.state} onRetry={() => void practice.retry()} onReplay={repeat} onBack={() => open(null)}/>;


  if (!active) return <FluencyMenu games={menu} visited={visited} catalog={catalog} age={selection.age} notice={speech.notice} onBack={() => { speech.stop(); back(); }} muted={muted} onMute={() => { speech.stop(); onMute(); }} onSpeak={() => speech.speak(welcomeVoice)} onSelect={open} onCatalog={() => setCatalog(value => !value)} onLegacy={legacy} />;

  if (active === 'beat' && !started) return <BeatTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'islands' && !started) return <IslandsTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'wordpath' && !started) return <WordpathTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'round' && !started) return <RoundTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'turns' && !started) return <TurnsTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'chat' && !started) return <ChatTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'echo' && !started) return <EchoTutorial speech={speech} onBack={() => open(null)} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }} />;

  if (active === 'beat' && started && !complete) return <BeatGameScreen patientId={patientId} speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  if (active === 'turns' && started && !complete) return <TurnsGameScreen patientId={patientId} speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  if (active === 'echo' && started && !complete) return <EchoGameScreen speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  if (active === 'chat' && started && !complete) return <ChatGameScreen speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  if (active === 'wordpath' && started && !complete) return <WordpathGameScreen patientId={patientId} speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  if (active === 'round' && started && !complete) return <RoundGameScreen patientId={patientId} speech={speech} onBack={() => open(null)} onFinish={finish}/>;

  return <section className="fluency-world" aria-label="Ritmo de las Palabras" style={game ? { '--fluency-accent': game.color } as CSSProperties : undefined}>
    <nav className="fluency-toolbar" aria-label="Navegación del mundo"><button type="button" onClick={() => { speech.stop(); active ? open(null) : back(); }}><ArrowLeft/> {active ? 'Volver a los juegos' : 'Volver a los mundos'}</button>
      <span><Compass/>{game ? game.action : 'Un mundo para compartir a tu ritmo'}</span><button type="button" onClick={() => speech.speak('Hola. Bienvenido al Ritmo de las Palabras. Aquí compartimos ideas a nuestro propio ritmo.')}><Volume2/> Escuchar instrucción</button></nav>
    <header className={`fluency-hero ${active ? 'is-playing' : ''}`}><div><p className="fluency-world-name">Mundo de Fluidez</p><h2 ref={heading} tabIndex={-1}>{game?.title ?? 'Ritmo de las Palabras'}</h2><p>{game?.detail ?? 'Un lugar tranquilo para jugar con palabras, ideas y turnos.'}</p></div>
      {!active && <PublicIllustration src="/illustrations/world-fluidez-v54.png" alt="" width={220} height={150}/>}</header>
    {speech.notice && <p className="fluency-notice" role="status">{speech.notice}</p>}
    {!active ? <>
      <div className="fluency-welcome"><p><Sprout/> Elige una aventura. Aquí no hay cronómetros ni respuestas sobre cómo debe sonar tu voz.</p>
        <div className="fluency-session-progress"><Shell/><span>Tu ronda de hoy</span><strong>{visitedCount}/{menu.length} juegos visitados</strong></div>
      </div>
      {catalog && <button type="button" className="fluency-secondary" onClick={() => setCatalog(false)}>Volver a mis nueve juegos</button>}
      <div className="fluency-menu" aria-label="Juegos de Ritmo de las Palabras">{menu.map((item, index) => <button type="button" key={item.id} style={{ '--fluency-card': item.color } as CSSProperties} onClick={() => open(item.id)}>
        <span className="fluency-card-number">{visited.includes(item.id) ? <Check/> : index + 1}</span><WordPicture id={item.art} label/><small>{item.action}</small><strong>{item.title}</strong><span>{item.detail}</span><span className="fluency-card-link">¡A jugar! <ArrowRight/></span>
      </button>)}</div>
      <p className="fluency-menu-note">Puedes hacer una pausa, cambiar de juego o volver a intentarlo cuando quieras.</p>
      <details className="fluency-family"><summary>Para la familia</summary><p>Las actividades proponen turnos, pausas y ritmo en forma de juego. No evalúan fluidez, pronunciación ni desarrollo. Algunos juegos ofrecen el micrófono para transcribir; antes se comprueba el consentimiento, el audio es temporal y siempre hay una opción sin voz. Al completar un juego se registra participación y duración, sin XP ni medallas. La colección se reinicia al salir. Los niveles asignados y su progreso guardado siguen disponibles.</p>
        {selection.age === null && <p>No hay una fecha de nacimiento válida para elegir la colección inicial. Se muestran nueve actividades con apoyo.</p>}
        <button type="button" className="fluency-secondary" onClick={() => setCatalog(value => !value)}>{catalog ? 'Mostrar mis nueve juegos' : `Explorar los ${fluencyGames.length} juegos en familia`}</button>
        <button type="button" className="fluency-secondary" onClick={legacy}>Abrir niveles asignados con progreso guardado <ArrowRight/></button>
      </details>
    </> : <div className="fluency-playground">
      {!started ? <FluencyTutorial game={game!} speech={speech} onStart={() => { speech.stop(); practice.begin(); setStarted(true); }}/>
        : <>
          <div className="fluency-session-bar"><button type="button" className="fluency-secondary" onClick={repeat}><RotateCcw/> Empezar otra vez</button><button type="button" className="fluency-secondary" onClick={() => speech.speak(`${game!.goal} ${game!.steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button></div>
          <div className="fluency-activity-card"><FluencyActivityScene key={active} gameId={active} onComplete={finish} onSpeak={speech.speak}/></div>
        </>}
    </div>}
  </section>;
}
