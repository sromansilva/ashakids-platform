import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { PhonemeTarget } from '@/modules/clinica/domain/clinical';
import { learningGames, type AttemptData, type GameProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import { pickRounds, words, type FocusedWordLevel, type WordId, type WordPlayMode } from './wordContent';
import { useRounds, WordProgress, type WordSpeech } from './WordParts';
import { NamingIslandRound } from './NamingIslandRound';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';

export function NamingGame({ speech, finish, mode, patientId, focusedPhonemes = [], focusedWordLevels = [], gameVersion = 'basica-1', onProgressSaved, muted, volume, onVolume, onMute, onBack, onRestart }: {
  speech: WordSpeech;
  finish: () => void;
  mode: WordPlayMode;
  patientId: number;
  focusedPhonemes?: PhonemeTarget[];
  focusedWordLevels?: FocusedWordLevel[];
  gameVersion?: string;
  onProgressSaved?: (progress: GameProgress) => void;
  muted: boolean; volume: number; onVolume:(value:number)=>void; onMute:()=>void; onBack:()=>void; onRestart:()=>void;
}) {
  const [rounds] = useState(() => {
    const targetedWords = Array.from(new Set(focusedWordLevels
      .filter((item) => focusedPhonemes.includes(item.phoneme) && Object.prototype.hasOwnProperty.call(words, item.wordId))
      .map((item) => item.wordId as WordId)));
    const defaultWords = mode === 'gentle' ? ['cat', 'house', 'ball', 'sun', 'apple', 'dog'] : ['butterfly', 'carrot', 'snail', 'rabbit', 'banana', 'bird'];
    const pool = focusedPhonemes.length ? targetedWords : defaultWords;
    return focusedPhonemes.length ? pickRounds<WordId>(pool as WordId[], Math.min(3, pool.length)) : ['dog', ...pickRounds<WordId>((pool as WordId[]).filter(id=>id!=='dog'), 2)] as WordId[];
  });
  const state = useRounds(finish, rounds.length);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const savingRef = useRef(false);
  const requestRef = useRef<AttemptData | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    requestRef.current = null;
    startedAt.current = Date.now();
    setSaveError('');
  }, [state.round]);

  if (focusedPhonemes.length > 0 && rounds.length === 0) {
    return <p role="alert" className="word-feedback">No están disponibles las palabras asociadas a los fonemas de este plan. Pide al terapeuta que revise la asignación de actividades.</p>;
  }

  const solveTarget = async (target: WordId) => {
    if (savingRef.current || state.solved) return;
    const targetLevel = focusedPhonemes.length
      ? focusedWordLevels.find((item) => item.wordId === target && focusedPhonemes.includes(item.phoneme))
      : undefined;
    if (focusedPhonemes.length > 0 && !targetLevel) {
      setSaveError('No se encontró el nivel guardado para esta palabra; este intento no se registrará.');
      state.check(true, 'Palabra explorada; puedes continuar.');
      return;
    }
    if (targetLevel) {
      savingRef.current = true;
      setSaving(true);
      setSaveError('');
      requestRef.current ??= {
        clave_intento: crypto.randomUUID(),
        version: gameVersion,
        nivel: targetLevel.level,
        respuestas: [words[target].name],
        duracion_segundos: Math.max(0, Math.min(3600, Math.floor((Date.now() - startedAt.current) / 1000))),
        ayudas_usadas: 0,
      };
      try {
        const result = await learningGames.attempt(patientId, 'LENGUAJE', requestRef.current);
        if (!result.correcto) throw new Error('El intento no se pudo registrar como completado.');
        onProgressSaved?.(result.resumen);
      } catch {
        setSaveError('No se pudo guardar este intento. Puedes volver a probar sin perder la palabra.');
        return;
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    }
    state.check(true, '¡Una palabra más para tu isla!');
  };

  return <div className="naming-tutorial naming-game"><WordIslandTutorialShell variant="game" title="Nombra el dibujo" subtitle="Escucha, habla y descubre tu propia voz" muted={muted} volume={volume} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={()=>{if(!muted)speech.speak(words[rounds[state.round]].name);}}>
    <div className="naming-game-top"><WordProgress value={state.round} total={rounds.length} label="Palabras por descubrir"/><button type="button" onClick={onRestart}><RotateCcw/> Empezar otra vez</button></div>
    {saveError && <p role="alert" className="naming-game-status">{saveError}</p>}
    <NamingIslandRound key={state.round} target={rounds[state.round]} speech={speech} muted={muted} volume={volume} patientId={patientId} saving={saving} solved={state.solved} onFinish={matched=>{if(matched)void solveTarget(rounds[state.round]);else state.check(true,'Puedes continuar.');}} onAdvance={state.advance}/>
  </WordIslandTutorialShell></div>;
}
