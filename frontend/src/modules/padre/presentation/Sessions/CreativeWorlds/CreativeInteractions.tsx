import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Play, RotateCcw, Sparkles, Star, Timer, Volume2, Wind } from 'lucide-react';
import type { CreativeRound, SoundPad } from './creativeContent';
import { HoldSceneSvg, InteractiveDetectiveFace, OptionArtwork, SceneIllustration } from './CreativeArtwork';
import './creative-scenes.css';
import './creative-interactions.css';

function useRoundAdvance(roundId: string, onComplete: () => void) {
  const guard = useRef({ roundId, advanced: false });
  if (guard.current.roundId !== roundId) guard.current = { roundId, advanced: false };
  return () => {
    if (guard.current.advanced) return;
    guard.current.advanced = true;
    onComplete();
  };
}

export function HoldBlowActivity({
  round,
  isLast,
  onComplete,
}: {
  round: CreativeRound;
  isLast: boolean;
  onComplete: () => void;
}) {
  const advance = useRoundAdvance(round.id, onComplete);
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const completed = progress >= 100;
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setProgress(0);
    setHolding(false);
  }, [round.id]);

  useEffect(() => {
    if (!holding || completed) return;
    timerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 3.5);
        if (next >= 100) setHolding(false);
        return next;
      });
    }, 60);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [holding, completed]);

  function startHold() {
    if (!completed) setHolding(true);
  }
  function stopHold() {
    setHolding(false);
  }

  return (
    <div className="creative-interactive-block creative-hold-stage">
      <div className={`creative-scene-box creative-hold-scene ${completed ? "is-complete" : ""}`}>
        {completed && <span className="creative-celebration" aria-hidden="true">★ ★ ★</span>}
        <HoldSceneSvg theme={round.holdTheme ?? 'balloon'} progress={progress} />
      </div>

      <div className="creative-meter" role="progressbar" aria-label="Avance del soplo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <div className="creative-meter-track">
          <span style={{ width: `${progress}%` }} />
        </div>
        <span className="creative-meter-label">{Math.round(progress)}%</span>
      </div>

      {!completed ? (
        <div className="creative-hold-controls">
          <button
            type="button"
            className={`creative-hold-btn ${holding ? 'is-holding' : ''}`}
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onBlur={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                startHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                stopHold();
              }
            }}
            aria-pressed={holding}
          >
            <Wind size={36} aria-hidden="true" />
            <span>{holding ? '¡Sigue soplando suave!' : round.holdLabel ?? 'Mantén pulsado para soplar'}</span>
          </button>
          <p className="creative-feedback" role="status">
            {holding ? '¡Muy bien! Mantén un poquito más.' : progress > 0 ? round.hint ?? 'Puedes seguir manteniendo el botón.' : 'Mantén pulsado el botón mientras soplas despacito.'}
          </p>
        </div>
      ) : (
        <div className="creative-done-box">
          <p className="creative-feedback is-success" role="status">
            <Check size={20} aria-hidden="true" /> ¡Lo lograste! Qué soplo tan suave y bonito.
          </p>
          <button type="button" className="creative-primary" onClick={advance}>
            <span>{isLast ? 'Terminar juego' : 'Siguiente'}</span>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export function ImitateTimerActivity({
  round,
  isLast,
  onComplete,
}: {
  round: CreativeRound;
  isLast: boolean;
  onComplete: () => void;
}) {
  const advance = useRoundAdvance(round.id, onComplete);
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [litStars, setLitStars] = useState<number[]>([]);
  const durationMs = 4000;

  useEffect(() => {
    setPhase('ready');
    setElapsed(0);
    setLitStars([]);
  }, [round.id]);

  useEffect(() => {
    if (phase !== 'running') return;
    const stepMs = 80;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        const next = Math.min(durationMs, prev + stepMs);
        if (next >= durationMs) setPhase('done');
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [phase]);

  const percent = Math.round((elapsed / durationMs) * 100);
  const secondsLeft = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));

  function toggleStar(idx: number) {
    setLitStars((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  }

  const nextLabel = isLast ? 'Terminar juego' : 'Siguiente';

  return (
    <div className="creative-interactive-block creative-imitate-stage">
      <div className="creative-scene-box creative-mirror-scene" style={{ "--timer-progress": `${percent}%` } as React.CSSProperties}>
        <div className="creative-timer-ring"><SceneIllustration picture={round.picture} active={phase === 'running' || phase === 'done'} /></div>
      </div>

      {round.imitateTip && <p className="creative-tip">{round.imitateTip}</p>}

      <div className="creative-timer-card" aria-live="polite">
        <div className="creative-timer-head">
          <span className="creative-timer-badge">
            <Timer size={18} aria-hidden="true" />
            {phase === 'ready' ? 'Reloj listo (4 s)' : phase === 'running' ? `Imita ahora · ${secondsLeft} s` : '¡Tiempo completado!'}
          </span>
          <span className="creative-meter-label">{percent}%</span>
        </div>
        <div className="creative-meter-track" role="progressbar" aria-label="Temporizador visual de imitación" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span style={{ width: `${percent}%` }} />
        </div>

        <div className="creative-timer-actions">
          {phase === 'ready' && (
            <button type="button" className="creative-secondary" onClick={() => setPhase('running')}>
              <Play size={18} aria-hidden="true" />
              <span>Empezar reloj visual</span>
            </button>
          )}
          {phase === 'running' && (
            <button type="button" className="creative-secondary" onClick={() => setPhase('done')}>
              <Check size={18} aria-hidden="true" />
              <span>Ya lo imité</span>
            </button>
          )}
          {phase === 'done' && (
            <button
              type="button"
              className="creative-secondary"
              onClick={() => {
                setElapsed(0);
                setPhase('running');
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <span>Repetir reloj</span>
            </button>
          )}
        </div>
      </div>

      <div className="creative-star-taps" aria-label="Toca las estrellas para celebrar tu imitación">
        {[0, 1, 2].map((idx) => {
          const lit = litStars.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              className={`creative-star-tap ${lit ? 'is-lit' : ''}`}
              aria-pressed={lit}
              aria-label={`Estrella ${idx + 1}${lit ? ', encendida' : ''}`}
              onClick={() => toggleStar(idx)}
            >
              <Star size={26} fill={lit ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <p className="creative-feedback" role="status">
        {phase === 'done' || litStars.length > 0
          ? `¡Excelente! Toca «${nextLabel}» cuando quieras ${isLast ? 'terminar' : 'pasar a la siguiente'}.`
          : 'Inicia el reloj visual o toca una estrella cuando lo hayas intentado.'}
      </p>

      {(phase === 'done' || litStars.length > 0) && (
        <button type="button" className="creative-primary" onClick={advance}>
          <span>{nextLabel}</span>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function SoundPadsActivity({
  round,
  muted,
  onSpeak,
  isLast,
  onComplete,
}: {
  round: CreativeRound;
  muted: boolean;
  onSpeak: (text: string) => void;
  isLast: boolean;
  onComplete: () => void;
}) {
  const advance = useRoundAdvance(round.id, onComplete);
  const [playedIds, setPlayedIds] = useState<string[]>([]);
  const [activePad, setActivePad] = useState<string | null>(null);
  const padTimer = useRef<number | null>(null);
  const pads = round.pads ?? [];

  useEffect(() => {
    setPlayedIds([]);
    setActivePad(null);
    return () => { if (padTimer.current !== null) window.clearTimeout(padTimer.current); };
  }, [round.id]);

  function triggerPad(pad: SoundPad) {
    setActivePad(pad.id);
    if (padTimer.current !== null) window.clearTimeout(padTimer.current);
    padTimer.current = window.setTimeout(() => setActivePad(null), 700);
    setPlayedIds((prev) => (prev.includes(pad.id) ? prev : [...prev, pad.id]));
    if (!muted) onSpeak(pad.phrase);
  }

  const readyToContinue = playedIds.length >= Math.min(2, pads.length);

  const nextLabel = isLast ? 'Terminar juego' : 'Siguiente';

  return (
    <div className="creative-interactive-block creative-pads-stage">
      <div className="creative-scene-box">
        <SceneIllustration picture={round.picture} active={Boolean(activePad)} />
      </div>

      <div className="creative-pads-grid" role="group" aria-label="Botones sonoros">
        {pads.map((pad) => {
          const played = playedIds.includes(pad.id);
          return (
            <button
              key={pad.id}
              type="button"
              className={`creative-pad ${played ? 'is-played' : ''} ${activePad === pad.id ? 'is-active' : ''}`}
              aria-pressed={played}
              onClick={() => triggerPad(pad)}
            >
              <span className="creative-pad-icon" aria-hidden="true">
                {played ? <Check size={20} /> : <Volume2 size={20} />}
              </span>
              <strong>{pad.label}</strong>
              <small>{pad.phrase}</small>
            </button>
          );
        })}
      </div>

      <p className="creative-feedback" role="status">
        {readyToContinue
          ? `¡Qué bonito sonó! Puedes seguir tocando botones o pulsar «${nextLabel}».`
          : `Toca al menos ${Math.min(2, pads.length)} botones para dar vida a la escena.`}
      </p>

      {readyToContinue && (
        <button type="button" className="creative-primary" onClick={advance}>
          <span>{nextLabel}</span>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ChoiceAndFaceActivity({
  round,
  muted,
  onSpeak,
  isLast,
  onComplete,
}: {
  round: CreativeRound;
  muted: boolean;
  onSpeak: (text: string) => void;
  isLast: boolean;
  onComplete: () => void;
}) {
  const advance = useRoundAdvance(round.id, onComplete);
  const [roundState, setRoundState] = useState<{
    roundId: string;
    feedback: string;
    tried: string[];
    solved: boolean;
  }>({
    roundId: round.id,
    feedback: '',
    tried: [],
    solved: false,
  });

  const isCurrentRound = roundState.roundId === round.id;
  const feedback = isCurrentRound ? roundState.feedback : '';
  const tried = isCurrentRound ? roundState.tried : [];
  const solved = isCurrentRound ? roundState.solved : false;

  function choose(option: string) {
    if (solved) return;
    if (option === round.answer) {
      setRoundState({
        roundId: round.id,
        feedback: '¡Muy bien! Encontraste la respuesta.',
        tried,
        solved: true,
      });
    } else {
      setRoundState((prev) => {
        const currentTried = prev.roundId === round.id ? prev.tried : [];
        const nextTried = currentTried.includes(option) ? currentTried : [...currentTried, option];
        return {
          roundId: round.id,
          feedback: '¡Casi! Escucha las otras opciones y prueba otra vez.',
          tried: nextTried,
          solved: false,
        };
      });
    }
  }

  return (
    <div className="creative-interactive-block creative-choice-stage">
      <div className="creative-scene-box">
        {round.kind === 'face-tap' ? (
          <InteractiveDetectiveFace
            onSelectPart={(part) => choose(part)}
            disabled={solved}
            selectedPart={solved ? round.answer ?? null : null}
          />
        ) : (
          <SceneIllustration picture={round.picture} active={solved} />
        )}
      </div>

      <div className="creative-options">
        {(round.options ?? []).map((option) => {
          const isCorrect = solved && option === round.answer;
          const isTried = tried.includes(option);
          return (
            <div key={option} className={`creative-option-row ${isCorrect ? 'is-correct' : ''} ${isTried ? 'is-tried' : ''}`}>
              <button
                type="button"
                className="creative-option-btn"
                onClick={() => choose(option)}
                disabled={solved}
                aria-pressed={isCorrect}
              >
                <OptionArtwork option={option} />
                <span>{option}</span>
              </button>
              <button
                type="button"
                className="creative-option-audio"
                disabled={muted}
                aria-label={`Escuchar ${option}`}
                title={`Escuchar ${option}`}
                onClick={() => onSpeak(option)}
              >
                <Volume2 size={18} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <p className={`creative-feedback ${solved ? 'is-success' : ''}`} role="status">
        {solved && <Sparkles size={18} aria-hidden="true" />} {feedback}
      </p>

      {solved && (
        <button type="button" className="creative-primary" onClick={advance}>
          <span>{isLast ? 'Terminar juego' : 'Siguiente'}</span>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
