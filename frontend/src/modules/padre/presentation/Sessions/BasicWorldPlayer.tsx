import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Award, Check, Flag, Play, Volume2 } from 'lucide-react';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import {
  learningGames,
  type AttemptData,
  type BasicLevel,
  type GameProgress,
  type WorldProgress,
} from '@/modules/mundo_asha/infrastructure/learningGames';
import { speakForChild } from './speakForChild';
import { VoiceSpeechGame } from './VoiceSpeechGame';
import { WorldGameDialog } from './WorldGameDialog';
import { worldArt } from './worldArt';
import { SaveNotice, WorldHeader } from './shared/WorldJourney';
import './basic-world.css';

const WORLD_TONE_CLASS: Record<WorldProgress['id'], string> = {
  VOZ: 'basic-world--voz',
  OROFACIAL: 'basic-world--orofacial',
  HABLA: 'basic-world--habla',
  LENGUAJE: 'basic-world--lenguaje',
  FLUIDEZ: 'basic-world--fluidez',
};

function BasicLevelActivity({
  level,
  world,
  patientId,
  onSaved,
  exit,
  onPending,
}: {
  level: BasicLevel;
  world: WorldProgress;
  patientId: number;
  onSaved: (progress: GameProgress) => void;
  exit: () => void;
  onPending: (pending: boolean) => void;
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

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      window.speechSynthesis?.cancel();
    };
  }, []);

  async function check() {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    onPending(true);
    setError('');
    request.current ??= {
      clave_intento: crypto.randomUUID(),
      version: world.version,
      nivel: level.number,
      respuestas: choices,
      duracion_segundos: Math.min(3600, Math.floor((Date.now() - started.current) / 1000)),
      ayudas_usadas: helps,
    };
    try {
      const result = await learningGames.attempt(patientId, world.id, request.current);
      if (!live.current) return;
      onSaved(result.resumen);
      setSolved(result.correcto);
      setFeedback(
        result.correcto
          ? result.experiencia_otorgada > 0
            ? `¡Lo lograste! Intento guardado. +${result.experiencia_otorgada} puntos de práctica.`
            : '¡Lo lograste! Intento guardado. Este nivel ya estaba completado, así que no sumó puntos.'
          : 'Intento guardado. Prueba otra respuesta; puedes usar la pista.',
      );
      request.current = null;
      started.current = Date.now();
      setHelps(0);
    } catch (err) {
      if (live.current) {
        setError(err instanceof Error ? err.message : 'No se pudo guardar el intento.');
      }
    } finally {
      locked.current = false;
      if (live.current) {
        setPending(false);
        onPending(false);
      }
    }
  }

  return (
    <section aria-label="Actividad básica" className="asha-level-activity space-y-5">
      {!solved && (
        <Btn variant="ghost" size="lg" onClick={exit} disabled={pending}>
          <ArrowLeft size={18} aria-hidden="true" /> Volver a los niveles
        </Btn>
      )}
      <p className="text-lg text-ink-2 leading-relaxed">{level.prompt}</p>
      <Btn
        variant="outline"
        size="lg"
        disabled={pending || solved}
        onClick={() => {
          setHelps(h => h + 1);
          speakForChild(level.prompt);
        }}
      >
        <Volume2 size={18} aria-hidden="true" /> Escuchar pista
      </Btn>
      <p className="font-bold text-ink">
        {level.sequence ? 'Elige las palabras en el orden indicado.' : 'Elige una respuesta.'}
      </p>
      <div className="asha-game-choices">
        {level.choices.map(choice => (
          <button
            key={choice}
            type="button"
            disabled={pending || solved || (!!level.sequence && choices.includes(choice))}
            aria-pressed={choices.includes(choice)}
            className="asha-game-choice"
            onClick={() => {
              request.current = null;
              setError('');
              setFeedback('');
              setChoices(level.sequence ? [...choices, choice] : [choice]);
            }}
          >
            {choice}
          </button>
        ))}
      </div>
      {level.sequence && (
        <p className="text-base text-ink-2" aria-live="polite">
          Tu orden: {choices.join(' → ') || 'Elige la primera palabra'}
        </p>
      )}
      {solved && <SaveNotice state="saved" kind="progress" />}
      {feedback && (
        <p role="status" className="font-bold text-ink-2">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="text-danger-ink font-semibold">
          {error}
        </p>
      )}
      <div className="flex gap-3 flex-wrap">
        {!solved ? (
          <>
            <Btn
              size="lg"
              disabled={pending || choices.length !== (level.sequence ? level.choices.length : 1)}
              onClick={() => void check()}
            >
              {pending ? 'Guardando…' : error ? 'Reintentar guardado' : 'Comprobar y guardar'}
            </Btn>
            {level.sequence && (
              <Btn
                variant="ghost"
                size="lg"
                disabled={pending}
                onClick={() => {
                  request.current = null;
                  setChoices([]);
                  setFeedback('');
                  setError('');
                }}
              >
                Cambiar orden
              </Btn>
            )}
          </>
        ) : (
          <Btn size="lg" onClick={exit}>
            Volver a los niveles
          </Btn>
        )}
      </div>
    </section>
  );
}

export function BasicWorldPlayer({
  world,
  patientId,
  onSaved,
  back,
  onBackToGames,
  immersive = false,
}: {
  world: WorldProgress;
  patientId: number;
  onSaved: (progress: GameProgress) => void;
  back: () => void;
  onBackToGames?: () => void;
  immersive?: boolean;
}) {
  const [levelNumber, setLevelNumber] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [muted, setMuted] = useState(false);
  const { setActive } = useContext(FamilyImmersionContext);
  const worldRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!immersive) return;
    setActive(true);
    return () => setActive(false);
  }, [immersive, setActive]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  useLayoutEffect(() => {
    if (!immersive) return;
    const resetScroll = () => {
      let element = worldRef.current?.parentElement;
      while (element) {
        if (element.scrollTop) element.scrollTop = 0;
        element = element.parentElement;
      }
    };
    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(frame);
  }, [immersive, world.id]);

  const level = world.levels.find(l => l.number === levelNumber);
  const art = worldArt[world.id];
  const next = world.levels.find(item => !world.completados.includes(item.number))?.number;
  const toneClass = WORLD_TONE_CLASS[world.id];

  function speakSafe(text: string) {
    if (!muted) speakForChild(text);
  }

  return (
    <section
      ref={worldRef}
      className={`basic-world ${toneClass}${immersive ? '' : ' basic-world--embedded'}`}
      aria-label={`Niveles asignados de ${world.name}`}
    >
      <div className="basic-world-shell">
        <WorldHeader
          title={world.name}
          destination={onBackToGames ? 'juegos' : 'mundos'}
          onBack={onBackToGames ?? back}
          muted={muted}
          onMute={() => {
            if (!muted) window.speechSynthesis?.cancel();
            setMuted(!muted);
          }}
          onSpeak={() =>
            speakSafe(
              `${world.name}. ${world.description} ${world.completados.length} de ${world.levels.length} niveles completados.`,
            )
          }
        />

        <header className="basic-world-hero">
          <div className="basic-world-hero-copy">
            <h1 className="font-display text-3xl sm:text-4xl">{world.name}</h1>
            <p className="basic-world-desc">{world.description}</p>
            <p className="basic-world-progress">
              {world.completados.length} de {world.levels.length} niveles completados · {world.intentos}{' '}
              intentos guardados.
            </p>
          </div>
          <PublicIllustration
            src={`/illustrations/world-${art.image}-v54.png`}
            alt=""
            width={180}
            height={120}
            className="basic-world-hero-art"
          />
        </header>

        <div className="basic-world-panel">
          <ol className="basic-world-grid" aria-label={`Niveles de ${world.name}`}>
            {world.levels.map(item => {
              const complete = world.completados.includes(item.number);
              const isNext = next === item.number;
              const recommended = Boolean(
                item.fonema_objetivo && world.fonemas_recomendados?.includes(item.fonema_objetivo),
              );
              const stateClass = complete
                ? 'is-complete'
                : isNext
                  ? 'is-next'
                  : recommended
                    ? 'is-recommended'
                    : '';
              const statusText = complete
                ? 'Completado · puedes repetir'
                : recommended
                  ? `Recomendado esta semana · ${item.fonema_objetivo}`
                  : 'Disponible';

              return (
                <li
                  key={item.number}
                  className={`basic-world-item ${stateClass}${recommended ? ' is-recommended' : ''}`}
                >
                  <button
                    type="button"
                    className="basic-world-card"
                    aria-label={`${complete ? 'Repetir' : 'Jugar'} nivel ${item.number}${recommended ? ` recomendado para ${item.fonema_objetivo}` : ''}`}
                    onClick={() => setLevelNumber(item.number)}
                  >
                    <div className="basic-world-card-top">
                      <span className="basic-world-badge" aria-hidden="true">
                        {item.number}
                      </span>
                      <span className="basic-world-icon" aria-hidden="true">
                        {complete ? (
                          <Check size={22} />
                        ) : isNext ? (
                          <Play size={22} fill="currentColor" />
                        ) : (
                          <Flag size={22} />
                        )}
                      </span>
                    </div>
                    <h3 className="basic-world-card-title">{item.title}</h3>
                    <span className="basic-world-status">{statusText}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <footer className="basic-world-footer">
          <span className="basic-world-footer-icon" aria-hidden="true">
            <Award size={28} />
          </span>
          <div>
            {world.medalla ? (
              <p role="status">Medalla obtenida por completar este mundo.</p>
            ) : (
              <p>Completa los {world.levels.length} niveles para obtener la medalla de este mundo.</p>
            )}
            <p>
              Puedes visitar cualquier nivel. Saltar a otro nivel no completa los anteriores. Repetir
              un nivel completado no vuelve a sumar puntos de práctica.
            </p>
          </div>
        </footer>

        {level && (
          <WorldGameDialog
            title={`Nivel ${level.number}: ${level.title}`}
            pending={pending}
            onClose={() => setLevelNumber(null)}
            note={
              world.id === 'VOZ'
                ? 'Puede usar el micrófono solo con consentimiento vigente. La transcripción es orientativa y no constituye diagnóstico.'
                : undefined
            }
          >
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
              <BasicLevelActivity
                key={level.number}
                level={level}
                world={world}
                patientId={patientId}
                onSaved={onSaved}
                onPending={setPending}
                exit={() => setLevelNumber(null)}
              />
            )}
          </WorldGameDialog>
        )}
      </div>
    </section>
  );
}
