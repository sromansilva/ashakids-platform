import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Award, Check, Flag, Play, Volume2 } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import { learningGames, type AttemptData, type BasicLevel, type GameProgress, type WorldProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { speakForChild } from './speakForChild';
import { VoiceSpeechGame } from './VoiceSpeechGame';
import { WorldGameDialog } from './WorldGameDialog';
import { worldArt } from './worldArt';
import { SoundWorld } from './SoundGames/SoundWorld';
import { WordWorld } from './WordGames/WordWorld';
import { FluencyWorld } from './FluencyGames/FluencyWorld';
const CreativeWorld = lazy(() => import('./CreativeWorlds/CreativeWorld').then(m => ({ default: m.CreativeWorld })));
import { SaveNotice } from './shared/WorldJourney';

function LevelActivity({ level, world, patientId, onSaved, exit, onPending }: {
  level: BasicLevel; world: WorldProgress; patientId: number; onSaved: (progress: GameProgress) => void; exit: () => void; onPending: (pending: boolean) => void;
}) {
  const [choices, setChoices] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [solved, setSolved] = useState(false);
  const [helps, setHelps] = useState(0);
  const started = useRef(Date.now());
  const request = useRef<AttemptData | null>(null);
  const live = useRef(true);
  const locked = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; window.speechSynthesis?.cancel(); }; }, []);
  async function check() {
    if (locked.current) return;
    locked.current = true; setPending(true); onPending(true); setError('');
    request.current ??= { clave_intento: crypto.randomUUID(), version: world.version, nivel: level.number,
      respuestas: choices, duracion_segundos: Math.min(3600, Math.floor((Date.now() - started.current) / 1000)), ayudas_usadas: helps };
    try {
      const result = await learningGames.attempt(patientId, world.id, request.current);
      if (!live.current) return;
      onSaved(result.resumen); setSolved(result.correcto);
      setFeedback(result.correcto ? `¡Lo lograste! Intento guardado. +${result.experiencia_otorgada} puntos de práctica.` : 'Intento guardado. Prueba otra respuesta; puedes usar la pista.');
      request.current = null; started.current = Date.now(); setHelps(0);
    } catch (err) { if (live.current) setError(err instanceof Error ? err.message : 'No se pudo guardar el intento.'); }
    finally { locked.current = false; if (live.current) { setPending(false); onPending(false); } }
  }
  return <section aria-label="Actividad básica" className="asha-level-activity space-y-5">
    {!solved && <Btn variant="ghost" size="lg" onClick={exit} disabled={pending}><ArrowLeft size={18}/> Volver a los niveles</Btn>}
    <p className="text-lg text-ink-2 leading-relaxed">{level.prompt}</p>
    <Btn variant="outline" size="lg" disabled={pending || solved} onClick={() => { setHelps(h => h + 1); speakForChild(level.prompt); }}><Volume2 size={18}/> Escuchar pista</Btn>
    <p className="font-bold text-ink">{level.sequence ? 'Elige las palabras en el orden indicado.' : 'Elige una respuesta.'}</p>
    <div className="asha-game-choices">{level.choices.map(choice => <button key={choice} disabled={pending || solved || (!!level.sequence && choices.includes(choice))} aria-pressed={choices.includes(choice)} className="asha-game-choice" onClick={() => { request.current = null; setError(''); setFeedback(''); setChoices(level.sequence ? [...choices, choice] : [choice]); }}>{choice}</button>)}</div>
    {level.sequence && <p className="text-base text-ink-2" aria-live="polite">Tu orden: {choices.join(' → ') || 'Elige la primera palabra'}</p>}
    {solved && <SaveNotice state="saved" kind="progress"/>}
    {feedback && <p role="status" className="font-bold text-ink-2">{feedback}</p>}
    {error && <p role="alert" className="text-danger-ink font-semibold">{error}</p>}
    <div className="flex gap-3 flex-wrap">{!solved ? <><Btn size="lg" disabled={pending || choices.length !== (level.sequence ? level.choices.length : 1)} onClick={() => void check()}>{pending ? 'Guardando…' : error ? 'Reintentar guardado' : 'Comprobar y guardar'}</Btn>{level.sequence && <Btn variant="ghost" size="lg" disabled={pending} onClick={() => { request.current = null; setChoices([]); setFeedback(''); setError(''); }}>Cambiar orden</Btn>}</> : <Btn size="lg" onClick={exit}>Volver a los niveles</Btn>}</div>
  </section>;
}

export function DemoWorldPlayer(props: {
  world: WorldProgress; patientId: number; birthDate?: string; onSaved: (progress: GameProgress) => void; back: () => void;
}) {
  return <WorldPlayer {...props}/>;
}

function WorldPlayer(props: {
  world: WorldProgress; patientId: number; birthDate?: string; onSaved: (progress: GameProgress) => void; back: () => void;
}) {
  const [previousActivities, setPreviousActivities] = useState(false);
  if (props.world.id === 'HABLA' && !previousActivities) return <SoundWorld
    key={`${props.patientId}:${props.birthDate}`}
    patientId={props.patientId}
    birthDate={props.birthDate}
    back={props.back}
    legacy={() => setPreviousActivities(true)}
    focusedPhonemes={props.world.fonemas_recomendados ?? []}
    openRecommendedLevels={() => setPreviousActivities(true)}
  />;
  if (props.world.id === 'LENGUAJE' && !previousActivities) {
    const focusedWordLevels = props.world.levels.flatMap((level) =>
      level.target_word_id && level.fonema_objetivo
        ? [{ wordId: level.target_word_id, phoneme: level.fonema_objetivo, level: level.number }]
        : [],
    );
    return <WordWorld
      key={`${props.patientId}:${props.birthDate}`}
      patientId={props.patientId}
      birthDate={props.birthDate}
      back={props.back}
      legacy={() => setPreviousActivities(true)}
      focusedPhonemes={props.world.fonemas_recomendados ?? []}
      focusedWordLevels={focusedWordLevels}
      gameVersion={props.world.version}
      onProgressSaved={props.onSaved}
    />;
  }
  if (props.world.id === 'FLUIDEZ' && !previousActivities) return <FluencyWorld key={`${props.patientId}:${props.birthDate}`} patientId={props.patientId} birthDate={props.birthDate} back={props.back} legacy={() => setPreviousActivities(true)}/>;
  if ((props.world.id === 'VOZ' || props.world.id === 'OROFACIAL') && !previousActivities) return <Suspense fallback={<p role="status" className="p-8 text-center font-bold text-ink-2">Preparando el mundo…</p>}><CreativeWorld key={`${props.patientId}:${props.world.id}`} world={props.world.id} patientId={props.patientId} back={props.back} legacy={() => setPreviousActivities(true)}/></Suspense>;
  return <>{previousActivities && <Btn variant="outline" size="lg" className="mb-3" onClick={() => setPreviousActivities(false)}><ArrowLeft size={18}/> Volver a los juegos</Btn>}<BasicWorldPlayer {...props}/></>;
}

function BasicWorldPlayer({ world, patientId, onSaved, back }: {
  world: WorldProgress; patientId: number; onSaved: (progress: GameProgress) => void; back: () => void;
}) {
  const [levelNumber, setLevelNumber] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const level = world.levels.find(l => l.number === levelNumber);
  const art = worldArt[world.id];
  const next = world.levels.find(item => !world.completados.includes(item.number))?.number;
  return <section className="asha-world-route" style={{ '--world-color': art.color, '--world-soft': art.soft } as CSSProperties}>
    <Btn variant="outline" size="lg" onClick={back}><ArrowLeft size={18} aria-hidden="true"/> Volver a Mi mundo</Btn>
    <div className="asha-route-header"><div><h2 className="font-display text-3xl sm:text-4xl">{world.name}</h2><p>{world.description}</p><p className="asha-route-progress">{world.completados.length} de {world.levels.length} niveles completados · {world.intentos} intentos guardados.</p></div><PublicIllustration src={`/illustrations/world-${art.image}-v54.png`} alt="" width={180} height={120}/></div>
    <div className="asha-level-map">
      <PublicIllustration src={`/illustrations/world-${art.image}-v54.png`} alt="" width={440} height={300} className="asha-route-scenery" sizes="440px"/>
      <ol className="asha-level-path">{world.levels.map(item => {
        const complete = world.completados.includes(item.number);
        const recommended = Boolean(item.fonema_objetivo && world.fonemas_recomendados?.includes(item.fonema_objetivo));
        return <li key={item.number} className={`asha-level-stop ${complete ? 'is-complete' : ''} ${next === item.number ? 'is-next' : ''} ${recommended ? 'is-recommended' : ''}`}>
          <button type="button" className="asha-level-square" aria-label={`${complete ? 'Repetir' : 'Jugar'} nivel ${item.number}${recommended ? ` recomendado para ${item.fonema_objetivo}` : ''}`} onClick={() => setLevelNumber(item.number)}><span>{complete ? <Check size={32} aria-hidden="true"/> : next === item.number ? <Play size={28} fill="currentColor" aria-hidden="true"/> : <Flag size={28} aria-hidden="true"/>}</span><span className="asha-level-number">{item.number}</span></button>
          <h3>{item.title}</h3><p>{complete ? 'Completado · puedes repetir' : recommended ? `Recomendado esta semana · ${item.fonema_objetivo}` : 'Disponible'}</p>
        </li>;
      })}</ol>
    </div>
    <div className="asha-route-footer"><Award size={28} aria-hidden="true"/><div>{world.medalla ? <p role="status">Medalla obtenida por completar este mundo.</p> : <p>Completa los {world.levels.length} niveles para obtener la medalla de este mundo.</p>}<p>Puedes visitar cualquier nivel. Saltar a otro nivel no completa los anteriores. Repetir un nivel completado no vuelve a sumar puntos de práctica.</p></div></div>
    {level && <WorldGameDialog title={`Nivel ${level.number}: ${level.title}`} pending={pending} onClose={() => setLevelNumber(null)}>
      {world.id === 'VOZ' ? (
        <VoiceSpeechGame
          key={level.number}
          levelNumber={level.number}
          targetPhrase={level.choices?.[0] || 'El perro corre'}
          patientId={patientId}
          onSaved={onSaved}
          onExit={() => setLevelNumber(null)}
        />
      ) : (
        <LevelActivity key={level.number} level={level} world={world} patientId={patientId} onSaved={onSaved} onPending={setPending} exit={() => setLevelNumber(null)}/>
      )}
    </WorldGameDialog>}
  </section>;
}
