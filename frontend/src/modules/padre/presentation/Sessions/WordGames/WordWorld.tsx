import { NarratorNotice } from '../shared/NarratorNotice';
import { FamilyCorner } from '../shared/FamilyCorner';
import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, RotateCcw, Shell, Sparkles, Sprout, VolumeX } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import type { PhonemeTarget } from '@/modules/clinica/domain/clinical';
import type { GameProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { wordGames,type FocusedWordLevel,type WordGameId,type WordPlayMode,type WordId,words } from './wordContent';
import { GameArtwork,Listen,useWordSpeech } from './WordParts';
import { MemoryGame,OppositesGame,RhymeGame,TreasureGame } from './DiscoveryGames';
import { CountGame,PositionsGame,SortGame } from './MovementGames';
import { SentenceGame,SyllableGame } from './PuzzleGames';
import { StoryGame } from './StoryGame';
import { NamingGame } from './NamingGame';
import { selectWordGames } from './wordSelection';
import { narratorPreview } from './wordNarrator';
import { WordIslandMenu } from './WordIslandMenu';
import { WorldCelebration } from '../shared/WorldJourney';
import { TreasureTutorial } from './TreasureTutorial';
import { WordMemoryTutorial } from './WordMemoryTutorial';
import { RhymeTutorial } from './RhymeTutorial';
import { SentenceTutorial } from './SentenceTutorial';
import { SentenceIslandGame } from './SentenceIslandGame';
import { NamingTutorial } from './NamingTutorial';
import { RhymeIslandGame } from './RhymeIslandGame';
import { SortTutorial } from './SortTutorial';
import { SortIslandGame } from './SortIslandGame';
import { StoryTutorial } from './StoryTutorial';
import { SnackTutorial } from './SnackTutorial';
import { SnackIslandGame } from './SnackIslandGame';
import { SyllableTutorial } from './SyllableTutorial';
import { SyllableIslandGame } from './SyllableIslandGame';
import { StoryIslandGame } from './StoryIslandGame';
import { TreasureIslandGame } from './TreasureIslandGame';
import { TreasureCelebration } from './TreasureCelebration';
import { IslandMemoryGame } from './IslandMemoryGame';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import './word-world.css';

const activities={treasure:TreasureGame,memory:MemoryGame,sort:SortGame,story:StoryGame,opposites:OppositesGame,syllables:SyllableGame,count:CountGame,positions:PositionsGame,rhymes:RhymeGame,sentence:SentenceGame};
export function WordWorld({back,legacy,birthDate,patientId,focusedPhonemes=[],focusedWordLevels=[],gameVersion='basica-1',onProgressSaved}:{back:()=>void;legacy:()=>void;birthDate?:string;patientId:number;focusedPhonemes?:PhonemeTarget[];focusedWordLevels?:FocusedWordLevel[];gameVersion?:string;onProgressSaved?:(progress:GameProgress)=>void;openLabyrinth?:()=>void}) {
  const [active,setActive]=useState<WordGameId|null>(null),[run,setRun]=useState(0),[started,setStarted]=useState(false),[complete,setComplete]=useState(false);
  const [mode,setMode]=useState<WordPlayMode>('gentle'),[visited,setVisited]=useState<WordGameId[]>([]);
  const {setActive:setFamilyImmersionActive}=useContext(FamilyImmersionContext);
  useLayoutEffect(()=>{setFamilyImmersionActive(!active || complete || active==='treasure' || active==='memory' || active==='sort' || active==='story' || active==='syllables' || active==='count' || (active==='naming' && !complete) || (active==='sentence' && !complete) || (active==='rhymes' && !complete));return()=>setFamilyImmersionActive(false);},[active,started,complete,setFamilyImmersionActive]);
  const [foundTreasures,setFoundTreasures]=useState<WordId[]>([]);
  const [catalog,setCatalog]=useState(false);
  const [soundVolume,setSoundVolume]=useState(.7),[muted,setMuted]=useState(false);
  const practice=usePracticeActivityLog(patientId,'LENGUAJE');
  const selection=selectWordGames(birthDate),menu=catalog?wordGames:selection.games;
  const recommendedWords=Array.from(new Set(focusedWordLevels
    .filter(item=>focusedPhonemes.includes(item.phoneme)&&Object.prototype.hasOwnProperty.call(words,item.wordId))
    .map(item=>words[item.wordId as keyof typeof words].name)));
  const visitedCount=menu.filter(item=>visited.includes(item.id)).length;
  const speech=useWordSpeech();
  useEffect(()=>{speech.setVolume(muted?0:soundVolume);},[muted,soundVolume,speech.setVolume]);
  const heading=useRef<HTMLHeadingElement>(null),successHeading=useRef<HTMLHeadingElement>(null),buttons=useRef<Partial<Record<WordGameId,HTMLButtonElement|null>>>({}),opener=useRef<WordGameId|null>(null);
  useEffect(()=>{if(complete)successHeading.current?.focus();else if(active)heading.current?.focus();else if(opener.current)buttons.current[opener.current]?.focus();},[active,run,started,complete]);
  function open(id:WordGameId|null){setFoundTreasures([]);speech.stop();practice.begin();setActive(id);setStarted(false);setComplete(false);setRun(r=>r+1);}
  function finish(){speech.stop();if(active){setVisited(previous=>previous.includes(active)?previous:[...previous,active]);void practice.record(`word:${active}`);}setComplete(true);}
  function repeat(){setFoundTreasures([]);speech.stop();practice.begin();setComplete(false);setStarted(true);setRun(r=>r+1);}
  const game=wordGames.find(game=>game.id===active),Activity=active && active!=='naming'?activities[active]:null;
  const steps=active==='syllables'&&mode==='challenge'?['Escucha la palabra por partes.','Toca los trocitos en orden.','Escucha la palabra que has construido.']:game?.steps;
  const familyDetails = <FamilyCorner actions={[{ label: catalog ? 'Mostrar mis nueve juegos' : `Explorar los ${wordGames.length} juegos en familia`, onClick: () => setCatalog(value => !value) }, { label: 'Actividades con progreso guardado', onClick: legacy }, { label: 'Créditos de las ilustraciones', href: '/words/games/CREDITS.md' }]}><p>La selección inicial usa la fecha de nacimiento: 4–5, 6–7 y 8 años en adelante. Son agrupaciones orientativas de contenido, no una evaluación del desarrollo. Puedes explorar el catálogo y ajustar las ayudas según lo que necesite el niño; esto conserva los mundos asignados por su terapeuta.</p>{selection.age===null&&<p>No tenemos una fecha de nacimiento válida para esta selección. Mostramos nueve actividades iniciales con ayuda.</p>}{selection.age!==null&&selection.age<4&&<p>Esta colección está pensada desde los 4 años. Para un niño menor, consulta al profesional y acompaña la actividad.</p>}<p>En «Primeros pasos» se priorizan imágenes, voz y tareas cortas sin exigir lectura. «Un poquito más» añade opciones, piezas y palabras. En el juego con micrófono puedes escuchar la grabación o seguir con imágenes. La comparación se refiere al texto reconocido, no a la pronunciación. El estado de cada partida se reinicia al salir, pero se registra participación y duración. Cuando el plan incluye palabras específicas, «Nombra el dibujo» también guarda intentos por nivel y puede sumar puntos de práctica. Ningún dato de juego confirma un resultado clínico.</p></FamilyCorner>;
  if (active && complete) return <WorldCelebration state={practice.state} retry={()=>void practice.retry()} replay={repeat} back={()=>open(null)}/>;
  if (!active) return <WordIslandMenu games={menu} visited={visited} catalog={catalog} onReturnSelection={()=>setCatalog(false)} label={selection.label} age={selection.age} mode={mode} muted={muted} volume={soundVolume} notice={speech.notice} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onMode={setMode} onBack={()=>{speech.stop();back();}} onSpeak={()=>speech.speak(narratorPreview)} onSelect={id=>{opener.current=id;open(id);}} onRef={(id,node)=>{buttons.current[id]=node;}} recommendation={focusedPhonemes.length>0?<section className="island-recommendation" aria-label="Recomendación del terapeuta"><strong>Práctica sugerida esta semana</strong><p>El plan prioriza {focusedPhonemes.join(', ')}. Las anotaciones entre barras (como /rr/ o /pl/) indican el sonido o grupo de sonidos que el terapeuta eligió para practicar. {recommendedWords.length>0?`En «Nombra el dibujo» aparecerán palabras como ${recommendedWords.join(', ')}.`:'Consulta al terapeuta para conocer las palabras de práctica.'}</p><p>El reconocimiento de voz compara la palabra completa; no evalúa ni confirma la pronunciación del fonema.</p></section>:null} familyDetails={familyDetails}/>;
  if (active==='rhymes' && !started) return <RhymeTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='sentence' && !started) return <SentenceTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='naming' && !started) return <NamingTutorial speech={speech} mode={mode} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='naming' && started && !complete) return <NamingGame key={`${run}-${mode}`} speech={speech} finish={finish} mode={mode} patientId={patientId} focusedPhonemes={focusedPhonemes} focusedWordLevels={focusedWordLevels} gameVersion={gameVersion} onProgressSaved={onProgressSaved} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onRestart={repeat}/>;
  if (active==='sentence' && started && !complete) return <SentenceIslandGame key={run} speech={speech} mode={mode} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onRestart={repeat} onComplete={finish}/>;
  if (active==='rhymes' && started && !complete) return <RhymeIslandGame key={run} speech={speech} mode={mode} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onRestart={repeat} onComplete={finish}/>;
  if (active==='count' && !started) return <SnackTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='count' && started) return <SnackIslandGame key={run} speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onRestart={()=>practice.begin()} onComplete={finish} saveState={practice.state} onRetrySave={()=>void practice.retry()}/>;
  if (active==='syllables' && !started) return <SyllableTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='syllables' && started) return <SyllableIslandGame patientId={patientId} key={run} speech={speech} mode={mode} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onComplete={finish}/>;
  if (active==='memory' && !started) return <WordMemoryTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='sort' && !started) return <SortTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='sort' && started) return <SortIslandGame key={run} speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onComplete={finish}/>;
  if (active==='story' && !started) return <StoryTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='story' && started) return <StoryIslandGame key={run} speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onReset={()=>{speech.stop();practice.begin();setRun(r=>r+1);}} onComplete={finish} saveState={practice.state} onRetrySave={()=>void practice.retry()}/>;
  if (active==='memory' && started) return <IslandMemoryGame key={run} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onSpeak={text=>{if(!muted)speech.speak(text)}} onComplete={finish}/>;
  if (active==='treasure' && !started) return <TreasureTutorial speech={speech} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onStart={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}/>;
  if (active==='treasure' && started && !complete) return <TreasureIslandGame key={run} speech={speech} mode={mode} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onReset={repeat} onFinish={found=>{setFoundTreasures(found);finish();}}/>;
  if (active==='treasure' && complete) return <TreasureCelebration found={foundTreasures} muted={muted} volume={soundVolume} onVolume={setSoundVolume} onMute={()=>{speech.stop();setMuted(value=>!value);}} onBack={()=>open(null)} onRepeat={repeat} onSpeak={()=>speech.speak(game!.goal)} saveState={practice.state} onRetrySave={()=>void practice.retry()}/>;
  return <section className="word-world" aria-label="Juegos de La Isla de las Palabras" style={game?{'--word-accent':game.color} as CSSProperties:undefined}>
    <nav className="word-toolbar" aria-label="Navegación de la isla"><button type="button" className="word-back asha-press asha-press-light" onClick={()=>{speech.stop();if(active)open(null);else back();}}><ArrowLeft size={20}/>{active?'Volver a los juegos':'Volver a Mi mundo'}</button><span><Compass size={18}/>{active?game?.skill:`${menu.length} aventuras para explorar`}</span>{active&&<button type="button" className="word-back asha-press asha-press-light" onClick={speech.stop}><VolumeX size={18}/> Detener voz</button>}</nav>
    <header className={`word-hero ${active?'is-playing':''}`}><div><p className="word-world-name">La Isla de las Palabras</p><h2 tabIndex={-1} ref={heading} className="font-display">{game?.title??'¡Vamos a descubrir juntos!'}</h2><p>{game?.detail??'Escucha, juega y llena tu isla de pequeños descubrimientos.'}</p></div>{!active&&<PublicIllustration src="/illustrations/world-lenguaje-v54.png" alt="" width={320} height={240} sizes="(max-width:640px) 240px,320px"/>}</header>
    <NarratorNotice message={speech.notice}/>
    {!active?<>
      <div className="word-narrator-preview"><Listen label="Escuchar voz de ASHA" text={narratorPreview} speech={speech}/><span>Una voz suave y pausada para acompañarte.</span></div>
      {focusedPhonemes.length>0&&<section className="word-family" aria-label="Recomendación del terapeuta"><strong>Práctica sugerida esta semana</strong><p>El plan prioriza {focusedPhonemes.join(', ')}. Las anotaciones entre barras (como /rr/ o /pl/) indican el sonido o grupo de sonidos que el terapeuta eligió para practicar. {recommendedWords.length>0?<>En «Nombra el dibujo» aparecerán palabras como {recommendedWords.join(', ')}.</>:<>Las palabras de práctica no están disponibles en esta versión; consulta al terapeuta.</>}</p><p>El reconocimiento de voz compara la palabra completa; no evalúa ni confirma la pronunciación del fonema.</p></section>}
      <div className="word-welcome"><p><Sprout size={20}/> {catalog?'El catálogo para explorar en familia':selection.label}. {menu.length} aventuras, a tu ritmo.</p><div className="word-modes" role="group" aria-label="Cómo quieres jugar"><button type="button" aria-pressed={mode==='gentle'} onClick={()=>setMode('gentle')}><Sprout size={22}/><span><strong>Primeros pasos</strong><small>Más ayuda y menos opciones</small></span></button><button type="button" aria-pressed={mode==='challenge'} onClick={()=>setMode('challenge')}><Sparkles size={22}/><span><strong>Un poquito más</strong><small>Más piezas para explorar</small></span></button></div><div className="word-visit" aria-label={`${visitedCount} de ${menu.length} aventuras en esta visita`}><Shell size={23}/><span>Tu isla de hoy</span><strong>{visitedCount}/{menu.length} aventuras</strong></div></div>
      {catalog&&<button type="button" className="word-back" onClick={()=>setCatalog(false)}>Volver a mis nueve juegos</button>}
      <div className="word-menu" aria-label="Juegos de la isla">{menu.map((item,index)=><button type="button" key={item.id} ref={node=>{buttons.current[item.id]=node;}} className="word-game-card" style={{'--card-color':item.color} as CSSProperties} aria-label={`Jugar ${item.title}`} onClick={()=>{opener.current=item.id;open(item.id);}}><span className="word-game-number">{index+1}</span><GameArtwork id={item.id} title={item.title}/><span className="word-skill">{item.skill}</span><h3>{item.title}</h3><p>{item.detail}</p>{visited.includes(item.id)&&<span className="word-visited"><Check size={16}/> Participación registrada en esta visita</span>}<span className="word-game-action">{item.action}<ArrowRight size={18}/></span></button>)}</div>
      <p className="word-menu-note">Puedes mirar, escuchar y volver a probar. Aquí aprendemos jugando.</p>
      {familyDetails}
    </>:<div className="word-playground">
      {!started?<section className="word-mission" aria-label="Antes de jugar"><GameArtwork id={game!.id} title={game!.title}/><div><p className="word-mission-mode">{mode==='gentle'?'Primeros pasos':'Un poquito más'}</p><h3 className="font-display">{game!.goal}</h3><ol>{steps!.map((step,i)=><li key={step}><span>{i+1}</span>{step}</li>)}</ol><p className="word-kind-note">Sin prisa. Puedes pedir una pista cuando quieras.</p><div className="word-mission-actions"><Listen label="Escuchar instrucción" text={`${game!.goal} ${steps!.join(' ')}`} speech={speech}/><Btn variant="cta" size="lg" onClick={()=>{speech.stop();practice.begin();setStarted(true);speech.speak(game!.goal);}}>¡Vamos a jugar! <ArrowRight size={20}/></Btn></div></div></section>:complete?<WorldCelebration title="¡Un descubrimiento para tu isla!" message={game!.learned} subtitle="Cada vez puedes descubrir algo nuevo." state={practice.state} retry={()=>void practice.retry()} replay={repeat} back={()=>open(null)} extras={<GameArtwork id={game!.id} title={game!.title}/>}/>:<><div className="word-play-controls"><button type="button" className="word-back asha-press asha-press-light" onClick={repeat}><RotateCcw size={18}/> Empezar otra vez</button></div>{Activity&&<Activity key={`${run}-${mode}`} speech={speech} finish={finish} mode={mode}/>}</>}
    </div>}
  </section>;
}
