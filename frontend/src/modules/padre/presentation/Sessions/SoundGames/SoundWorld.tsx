import { SaveNotice, WorldCelebration } from '../shared/WorldJourney';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, RotateCcw, Shell, Sparkles, Sprout, Volume2, VolumeX } from 'lucide-react';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import { soundGames, selectSoundGames } from './soundGames';
import { SoundGamePicture } from './SoundParts';
import { SoundTutorial } from './SoundTutorial';
import { ExploreSounds, MatchSounds } from './SoundActivities';
import { SoundIdentifyGame } from './SoundIdentifyGame';
import { SoundChallenges } from './SoundChallenges';
import { SoundMemory } from './SoundMemory';
import type { ChallengeKind } from './soundRounds';
import { useSoundAudio } from './useSoundAudio';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { soundNarratorPreview, useSoundNarration } from './useSoundNarration';
import type { PhonemeTarget } from '@/modules/clinica/domain/clinical';
import { SoundForestMap, SOUND_FOREST_ZONES, type SoundForestZoneId } from './SoundForestMap';
import { SoundGardenScreen } from './SoundGardenScreen';
import { SoundStationScreen } from './SoundStationScreen';
import { SoundEchoScreen } from './SoundEchoScreen';
import { SoundMissingGame, SoundMissingTutorial } from './SoundMissingScreen';
import { SoundOddTutorial } from './SoundOddTutorial';
import { SoundOddGame } from './SoundOddGame';
import { SoundCountGame } from './SoundCountGame';
import { SoundSameGame } from './SoundSameGame';
import { SoundTrainGame } from './SoundTrainGame';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import './sound-world.css';
import './sound-forest-map.css';
import './sound-forest-map-responsive.css';
import '../WordGames/word-world.css';
import './sound-challenges.css';
import './sound-ui.css';
import './sound-memory-game.css';
import './sound-forest-shared.css';

export function SoundWorld({ back, legacy, birthDate, patientId, focusedPhonemes = [], openRecommendedLevels }: {
  back: () => void;
  legacy: () => void;
  birthDate?: string;
  patientId: number;
  focusedPhonemes?: PhonemeTarget[];
  openRecommendedLevels?: () => void;
}) {
  const { setActive: setFamilyImmersionActive } = useContext(FamilyImmersionContext);
  const selection = selectSoundGames(birthDate);
  const [level, setLevel] = useState<string | null>(null), [started, setStarted] = useState(false), [run, setRun] = useState(0);
  const [complete, setComplete] = useState(false);
  const [challenge, setChallenge] = useState(selection.band !== 'early'), [catalog, setCatalog] = useState(false), [visited, setVisited] = useState<string[]>([]);
  const [zone, setZone] = useState<SoundForestZoneId | null>(null);
  const [soundVolume, setSoundVolume] = useState(0.7);
  const narration = useSoundNarration(), audio = useSoundAudio(narration.stop, soundVolume);
  const practice = usePracticeActivityLog(patientId, 'HABLA');
  const title = useRef<HTMLHeadingElement>(null), opener = useRef<string | null>(null), buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const selectedZone = zone ? SOUND_FOREST_ZONES.find(item => item.id === zone) : null;
  const menu = catalog ? soundGames : selectedZone ? soundGames.filter(item => selectedZone.gameIds.some(id => id === item.id)) : selection.games;
  const game = soundGames.find(item => item.id === level);
  const visitedCount = menu.filter(item => visited.includes(item.id)).length;
  useLayoutEffect(() => {
    setFamilyImmersionActive(true);
    return () => setFamilyImmersionActive(false);
  }, [setFamilyImmersionActive]);
  const markVisited = useCallback(() => {
    if (level) {
      setVisited(previous => previous.includes(level) ? previous : [...previous, level]);
      void practice.record(`sound:${level}`);
      setComplete(true);
    }
  }, [level, practice.record]);
  useEffect(() => { narration.setVolume(soundVolume); }, [narration.setVolume, soundVolume]);
  useEffect(() => { if (level !== null) title.current?.focus(); else if (opener.current) buttons.current[opener.current]?.focus(); }, [level, run, started]);
  function stop() { audio.stop(); narration.stop(); }
  function open(value: string | null) {
    stop(); practice.begin(); setComplete(false); setLevel(value); setStarted(false); setRun(previous => previous + 1);
    const selected = soundGames.find(item => item.id === value);
    if (selected && !audio.muted) narration.speak(`${selected.goal} ${selected.steps.join(' ')}`);
  }
  function speak(text: string) { audio.stop(); if (!audio.muted) narration.speak(text); }
  function chooseZone(value: SoundForestZoneId) {
    stop();
    setCatalog(false);
    setZone(value);
    const selected = SOUND_FOREST_ZONES.find(item => item.id === value);
    if (selected && !audio.muted) narration.speak(`${selected.title}. ${selected.description} Aventuras: ${selected.activities.join(', ')}.`);
  }
  function returnToPrevious() {
    stop();
    if (level !== null) open(null);
    else if (zone !== null) setZone(null);
    else back();
  }
  if (game && complete) return <WorldCelebration title={game.id === 'explore' ? '¡Ya conoces sus sonidos!' : game.id === 'pairs2' ? '¡Cada sonido encontró su lugar!' : game.id === 'identify' || game.id === 'pairs3' ? '¡Qué buenos oídos!' : undefined} dialog={game.id === 'explore' || game.id === 'pairs3'} stars={game.id === 'identify'} pairStars={game.id === 'pairs3'} state={practice.state} retry={() => void practice.retry()} replay={() => { stop(); practice.begin(); setComplete(false); setStarted(true); setRun(previous => previous + 1); }} back={returnToPrevious}/>;
  if (game?.id === 'odd' && !started) return <SoundOddTutorial audio={audio} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }} onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)} onStart={() => { stop(); practice.begin(); setStarted(true); }}/>;
  if (game?.id === 'odd' && started) return <SoundOddGame key={run} audio={audio} challenge={challenge} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }} onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)} onSuccess={() => speak('¡Muy bien! ¡Lo descubriste!')} onComplete={markVisited}/>;
  if (game?.id === 'missing' && !started) return <SoundMissingTutorial audio={audio} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }} onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)} onStart={() => { stop(); practice.begin(); setStarted(true); }}/>;
  if (game?.id === 'missing' && started) return <SoundMissingGame key={run} audio={audio} challenge={challenge} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }} onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)} onComplete={markVisited} onSuccess={() => speak('¡Muy bien! ¡Lo descubriste!')}/>;
  if (game && !started) return <section className="sound-world sound-tutorial-world" aria-label={`Tutorial: ${game.title}`}>
    <SoundTutorial
      key={game.id}
      title={game.title}
      gameId={game.id}
      gameImage={game.image}
      audio={audio}
      muted={audio.muted}
      volume={soundVolume}
      onBack={returnToPrevious}
      onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
      onVolumeChange={setSoundVolume}
      onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)}
      onStart={() => { stop(); practice.begin(); setStarted(true); }}
      onDemoComplete={() => narration.stop()}
    />
  </section>;
  if (game?.id === 'memory' && started) return <SoundMemory key={run} audio={audio} challenge={challenge} next={returnToPrevious} onComplete={markVisited} volume={soundVolume} onVolumeChange={setSoundVolume} onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}/>;
  if (game?.id === 'count' && started) return <SoundCountGame key={run} audio={audio} challenge={challenge} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onComplete={markVisited} onSpeak={() => speak(`${game.goal} ${game.steps.join(' ')}`)}/>;
  if (game?.id === 'sequence' && started) return <SoundTrainGame key={run} audio={audio} challenge={challenge} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onComplete={markVisited}/>;
  if (game?.id === 'same' && started) return <SoundSameGame key={run} audio={audio} volume={soundVolume} onVolumeChange={setSoundVolume} onBack={returnToPrevious} onComplete={markVisited}/>;
  if (game?.id === 'identify' && started) return <section className="sound-world sound-tutorial-world" aria-label="Juego: ¿Quién está sonando?">
    <SoundIdentifyGame
      key={run}
      audio={audio}
      volume={soundVolume}
      onBack={returnToPrevious}
      onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
      onVolumeChange={setSoundVolume}
      onCelebrate={() => speak('¡Lo encontraste! ¡Qué buenos oídos!')}
      onComplete={markVisited}
    />
  </section>;
  if (game?.id === 'pairs3' && started) return <section className="sound-world sound-tutorial-world sound-pairs3-world" aria-label="Juego: El reto de tres parejas">
    <MatchSounds
      key={run}
      audio={audio}
      count={3}
      next={returnToPrevious}
      onComplete={markVisited}
      presentation={{
        muted: audio.muted,
        onBack: returnToPrevious,
        onToggleMuted: () => { narration.stop(); audio.toggleMuted(); },
        onRepeatInstructions: () => speak(`${game.goal} ${game.steps.join(' ')}`),
        onSuccess: levelComplete => speak(levelComplete ? '¡Muy bien! ¡Completaste este nivel!' : '¡Muy bien!'),
        onRetry: () => speak('¡Inténtalo otra vez!'),
      }}
    />
  </section>;
  if (game?.id === 'explore' && started) return <ExploreSounds
    key={run}
    audio={audio}
    next={returnToPrevious}
    onComplete={markVisited}
    muted={audio.muted}
    practiceState={practice.state}
    onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
    onReplayInstructions={() => speak(`${game.goal} ${game.steps.join(' ')}`)}
    onRestart={() => { stop(); practice.begin(); }}
    onRetrySave={() => void practice.retry()}
  />;
  const familyDetails = <details className="word-family"><summary>Para la familia</summary><p>La fecha de nacimiento orienta nueve juegos para 4–5, 6–7 y 8 años en adelante. Son agrupaciones editoriales, no una evaluación del desarrollo. Ajusta las ayudas y acompaña al niño. Los mundos asignados por el terapeuta se conservan.</p>{selection.age === null && <p>No tenemos una fecha de nacimiento válida. Mostramos nueve actividades iniciales con ayuda.</p>}{selection.age !== null && selection.age < 4 && <p>Esta colección está pensada desde los 4 años. Consulta al profesional y acompaña la actividad.</p>}<button type="button" className="word-back" onClick={() => setCatalog(value => !value)}>{catalog ? 'Mostrar mis nueve juegos' : `Explorar los ${soundGames.length} juegos en familia`}</button><p>Sonidos reales de animales y narración suave. Al completar un juego se registra participación y duración; no evalúa fonemas ni otorga puntos o medallas. La colección de visita se reinicia al salir o cambiar de niño.</p>{practice.state==='saving'&&<p role="status">Guardando…</p>}{practice.state==='error'&&<p role="alert">No se pudo guardar la actividad. <button type="button" className="word-back" onClick={()=>void practice.retry()}>Reintentar guardado</button></p>}<button type="button" className="word-back" onClick={legacy}>Actividades con progreso guardado <ArrowRight size={18}/></button><a href="/sounds/animals/CREDITS.md" target="_blank" rel="noreferrer">Créditos de sonidos e ilustraciones</a><a href="/sounds/voice/CREDITS.md" target="_blank" rel="noreferrer">Créditos de la narración</a></details>;
  if (!game && !catalog && selectedZone?.id === 'garden') return <SoundGardenScreen familyDetails={familyDetails}
    adventures={menu}
    completedIds={visited}
    muted={audio.muted}
    volume={soundVolume}
    practiceState={practice.state}
    onBack={returnToPrevious}
    onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
    onVolumeChange={setSoundVolume}
    onSelectAdventure={id => { opener.current = id; open(id); }}
    onAdventureButtonRef={(id, node) => { buttons.current[id] = node; }}
    onRetrySave={() => void practice.retry()}
  />;
  if (!game && !catalog && selectedZone?.id === 'station') return <SoundStationScreen
    adventures={menu}
    completedIds={visited}
    muted={audio.muted}
    volume={soundVolume}
    practiceState={practice.state}
    onBack={returnToPrevious}
    onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
    onVolumeChange={setSoundVolume}
    onSelectAdventure={id => { opener.current = id; open(id); }}
    onAdventureButtonRef={(id, node) => { buttons.current[id] = node; }}
    onRetrySave={() => void practice.retry()}
  />;
  if (!game && !catalog && selectedZone?.id === 'echo') return <SoundEchoScreen
    adventures={menu} completedIds={visited} muted={audio.muted} volume={soundVolume} challenge={challenge}
    notice={audio.error || narration.notice} practiceState={practice.state} onBack={returnToPrevious}
    onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }} onVolumeChange={setSoundVolume}
    onChallengeChange={setChallenge} onSpeak={() => speak(soundNarratorPreview)}
    onSelectAdventure={id => { opener.current = id; open(id); }}
    onAdventureButtonRef={(id, node) => { buttons.current[id] = node; }} onRetrySave={() => void practice.retry()}
  />;
  if (!game && !selectedZone) return <SoundForestMap
    onSpeak={() => speak(soundNarratorPreview)}
    muted={audio.muted}
    completedGameIds={visited}
    focusedPhonemes={focusedPhonemes}
    onBack={back}
    onToggleMuted={() => { narration.stop(); audio.toggleMuted(); }}
    onSelectZone={chooseZone}
    onOpenRecommended={openRecommendedLevels}
  />;
  const next = () => open(null);
  return <section className={`sound-world word-world${game ? '' : ' is-game-menu'}${game?.id === 'memory' ? ' is-memory-game' : ''}`} aria-label="Juegos de sonidos" style={game ? { '--word-accent': game.color } as CSSProperties : undefined}>
    <nav className="word-toolbar" aria-label="Navegación del taller"><button type="button" className="sound-back asha-press asha-press-light" onClick={returnToPrevious}><ArrowLeft size={20}/>{level === null ? selectedZone ? 'Volver al mapa del taller' : 'Volver a los mundos' : 'Volver a los juegos'}</button><span><Compass size={18}/>{game ? game.action : selectedZone ? `${menu.length} aventuras · ${selectedZone.title}` : `${menu.length} aventuras para explorar`}</span>
      <button type="button" className="sound-control asha-press asha-press-light" aria-pressed={!audio.muted} onClick={() => { narration.stop(); audio.toggleMuted(); }}>{audio.muted ? <VolumeX size={20}/> : <Volume2 size={20}/>}<span>{audio.muted ? 'Sonido desactivado' : 'Sonido activado'}</span></button></nav>
    <header className={`word-hero ${level ? 'is-playing' : ''}`}><div><p className="word-world-name">{selectedZone?.title ?? 'Taller de los Sonidos'}</p><h2 ref={title} tabIndex={-1} className="font-display">{game?.title ?? selectedZone?.title ?? '¡Escucha, juega y descubre!'}</h2><p>{game?.description ?? selectedZone?.description ?? 'Un taller lleno de amigos y pequeñas sorpresas para tus oídos.'}</p></div>{!level && <PublicIllustration src="/illustrations/world-habla-v54.png" alt="" width={320} height={240} sizes="(max-width:640px) 240px,320px"/>}</header>
    {audio.muted && <p className="sound-audio-notice" role="status">El sonido está silenciado. Actívalo para escuchar y continuar.</p>}
    {audio.error && <p className="sound-audio-notice" role="alert">{audio.error}</p>}
    {narration.notice && <p className="sound-audio-notice" role="status">{narration.notice}</p>}
    <SaveNotice state={practice.state} retry={() => void practice.retry()}/>
    <span className="sound-sr" role="status">{audio.loading ? 'Cargando sonido' : audio.active ? 'Reproduciendo sonido' : ''}</span>
    {!game ? <>
      <div className="word-narrator-preview"><button type="button" className="word-button is-light" disabled={audio.muted} onClick={() => speak(soundNarratorPreview)}><Volume2 size={20}/> Escuchar voz de ASHA</button><span>Escucha con calma. Aquí puedes volver a probar.</span></div>
      {focusedPhonemes.length > 0 && <section className="word-family" aria-label="Recomendación del terapeuta: Isla Mágica">
        <strong>Práctica sugerida esta semana · Isla Mágica</strong>
        <p>El plan prioriza {focusedPhonemes.join(', ')}. En los niveles del Taller de los Sonidos se proponen actividades de escucha relacionadas; son práctica lúdica y no una evaluación clínica.</p>
        {openRecommendedLevels && <button type="button" className="word-button is-light" onClick={openRecommendedLevels}>Abrir niveles recomendados</button>}
      </section>}
      <div className="word-welcome"><p><Sprout size={20}/> {selectedZone ? `Explora ${selectedZone.title}` : catalog ? 'El catálogo para explorar en familia' : selection.label}. {menu.length} aventuras, a tu ritmo.</p><div className="word-modes" role="group" aria-label="Cómo quieres jugar"><button type="button" aria-pressed={!challenge} onClick={() => setChallenge(false)}><Sprout size={22}/><span><strong>Primeros pasos</strong><small>Menos sonidos y más ayuda</small></span></button><button type="button" aria-pressed={challenge} onClick={() => setChallenge(true)}><Sparkles size={22}/><span><strong>Un poquito más</strong><small>Más sonidos para descubrir</small></span></button></div><div className="word-visit" aria-label={`${visitedCount} de ${menu.length} aventuras en esta visita`}><Shell size={23}/><span>Tu taller de hoy</span><strong>{visitedCount}/{menu.length} aventuras</strong></div></div>
      {catalog && <button type="button" className="word-back" onClick={() => setCatalog(false)}>{selectedZone ? 'Volver a las aventuras de esta zona' : 'Volver a mis nueve juegos'}</button>}
      <div className="word-menu" aria-label="Juegos del taller">{menu.map((item, index) => <button type="button" ref={node => { buttons.current[item.id] = node; }} className="word-game-card" style={{ '--card-color': item.color, '--card-order': index } as CSSProperties} key={item.id} aria-label={`Jugar ${item.title}`} onClick={() => { opener.current = item.id; open(item.id); }}><span className={`word-game-number ${visited.includes(item.id) ? 'is-visited' : ''}`}>{visited.includes(item.id) ? <Check size={15}/> : index + 1}</span><SoundGamePicture src={item.image} title={item.title}/><span className="word-skill">{item.action}</span><h3>{item.title}</h3><p>{item.description}</p><span className={`word-visited ${visited.includes(item.id) ? '' : 'is-empty'}`} aria-hidden={!visited.includes(item.id)}>{visited.includes(item.id) && <><Check size={16}/> Participación registrada en esta visita</>}</span><span className="word-game-action">¡A jugar! <ArrowRight size={20}/></span></button>)}</div>
      <p className="word-menu-note">Escucha, descubre y vuelve a jugar. Sin prisa y sin perder vidas.</p>
      <details className="word-family"><summary>Para la familia</summary><p>La fecha de nacimiento orienta nueve juegos para 4–5, 6–7 y 8 años en adelante. Son agrupaciones editoriales, no una evaluación del desarrollo. Ajusta las ayudas y acompaña al niño. Los mundos asignados por el terapeuta se conservan.</p>{selection.age === null && <p>No tenemos una fecha de nacimiento válida. Mostramos nueve actividades iniciales con ayuda.</p>}{selection.age !== null && selection.age < 4 && <p>Esta colección está pensada desde los 4 años. Consulta al profesional y acompaña la actividad.</p>}<button type="button" className="word-back" onClick={() => setCatalog(value => !value)}>{catalog ? 'Mostrar mis nueve juegos' : `Explorar los ${soundGames.length} juegos en familia`}</button><p>Sonidos reales de animales y narración suave. Al completar un juego se registra participación y duración; no evalúa fonemas ni otorga puntos o medallas. La colección de visita se reinicia al salir o cambiar de niño.</p>{practice.state==='saving'&&<p role="status">Guardando…</p>}{practice.state==='error'&&<p role="alert">No se pudo guardar la actividad. <button type="button" className="word-back" onClick={()=>void practice.retry()}>Reintentar guardado</button></p>}<button type="button" className="word-back" onClick={legacy}>Actividades con progreso guardado <ArrowRight size={18}/></button><a href="/sounds/animals/CREDITS.md" target="_blank" rel="noreferrer">Créditos de sonidos e ilustraciones</a><a href="/sounds/voice/CREDITS.md" target="_blank" rel="noreferrer">Créditos de la narración</a></details>
    </> : <div className="sound-playground">
      <div className="sound-session-controls"><button type="button" className="sound-back" onClick={() => { stop(); practice.begin(); setRun(value => value + 1); }}><RotateCcw size={18}/> Empezar otra vez</button><button type="button" className="sound-back" disabled={audio.muted} onClick={() => speak(`${game.goal} ${game.steps.join(' ')}`)}><Volume2 size={18}/> Escuchar instrucción</button></div>
      {level === 'pairs2' ? <MatchSounds key={run} audio={audio} count={2} next={next} onComplete={markVisited}/> : <SoundChallenges key={run} kind={level as ChallengeKind} audio={audio} challenge={challenge} next={next} onComplete={markVisited}/>}
    </div>}
  </section>;
}
