import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Music2, Play, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { SoundGamePicture } from './SoundParts';
import type { SoundGame } from './soundGames';
import './sound-station-screen.css';

type PracticeState = 'idle' | 'saving' | 'saved' | 'error';

export function SoundStationScreen({
  adventures,
  completedIds,
  muted,
  volume,
  practiceState,
  onBack,
  onToggleMuted,
  onVolumeChange,
  onSelectAdventure,
  onAdventureButtonRef,
  onRetrySave,
}: {
  adventures: readonly SoundGame[];
  completedIds: readonly string[];
  muted: boolean;
  volume: number;
  practiceState: PracticeState;
  onBack: () => void;
  onToggleMuted: () => void;
  onVolumeChange: (volume: number) => void;
  onSelectAdventure: (id: SoundGame['id']) => void;
  onAdventureButtonRef?: (id: SoundGame['id'], node: HTMLButtonElement | null) => void;
  onRetrySave: () => void;
}) {
  const completed = adventures.filter((adventure) => completedIds.includes(adventure.id)).length;
  const [choosing, setChoosing] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const tonesRef = useRef<OscillatorNode[]>([]);

  useEffect(() => {
    if (contextRef.current && masterRef.current) {
      masterRef.current.gain.setTargetAtTime(muted ? 0 : volume * 0.17, contextRef.current.currentTime, 0.04);
    }
    if (muted) {
      tonesRef.current.forEach((tone) => { try { tone.stop(); } catch { /* already finished */ } });
      tonesRef.current = [];
    }
  }, [muted, volume]);

  useEffect(() => () => {
    tonesRef.current.forEach((tone) => { try { tone.stop(); } catch { /* already finished */ } });
    tonesRef.current = [];
    if (contextRef.current && contextRef.current.state !== 'closed') void contextRef.current.close();
    contextRef.current = null;
    masterRef.current = null;
  }, []);

  const playSelectionChime = useCallback(async () => {
    if (muted || volume <= 0 || typeof window === 'undefined' || !window.AudioContext) return false;
    try {
      const context = contextRef.current ?? new window.AudioContext();
      contextRef.current = context;
      if (context.state === 'suspended') await context.resume();
      if (!masterRef.current) {
        const master = context.createGain();
        master.gain.value = volume * 0.17;
        master.connect(context.destination);
        masterRef.current = master;
      }
      const notes = [659.25, 880, 1174.66];
      notes.forEach((frequency, index) => {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        const startAt = context.currentTime + index * 0.075;
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(frequency, startAt);
        envelope.gain.setValueAtTime(0.0001, startAt);
        envelope.gain.exponentialRampToValueAtTime(0.28, startAt + 0.018);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.17);
        tone.connect(envelope);
        envelope.connect(masterRef.current!);
        tone.onended = () => {
          tone.disconnect();
          envelope.disconnect();
          tonesRef.current = tonesRef.current.filter((active) => active !== tone);
        };
        tonesRef.current.push(tone);
        tone.start(startAt);
        tone.stop(startAt + 0.19);
      });
      return true;
    } catch {
      return false;
    }
  }, [muted, volume]);

  async function chooseAdventure(adventure: SoundGame) {
    if (choosing) return;
    setChoosing(true);
    try {
      if (await playSelectionChime()) await new Promise((resolve) => window.setTimeout(resolve, 270));
      onSelectAdventure(adventure.id);
    } catch {
      onSelectAdventure(adventure.id);
    }
  }

  return (
    <div className="sound-station-viewport">
      <section className="sound-station-screen" aria-labelledby="sound-station-title">
        <div className="sound-station-landscape" aria-hidden="true" />
        <img
          className="sound-station-guide"
          src="/illustrations/sound-garden/owl-stump-tutorial-v1.png"
          alt=""
          aria-hidden="true"
        />

        <button type="button" className="sound-station-back" onClick={onBack} aria-label="Volver al mapa del taller">
          <ArrowLeft size={20} aria-hidden="true" /> <span>Volver al mapa del taller</span>
        </button>
        <div className="sound-station-audio-control">
          <button type="button" aria-pressed={!muted} aria-label={muted ? 'Sonido desactivado' : 'Sonido activado'} onClick={onToggleMuted}>
            {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
            <span>Sonido {muted ? 'desactivado' : 'activado'}</span>
          </button>
          <label>Volumen <input aria-label="Volumen general" type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} onChange={(event) => onVolumeChange(Number(event.target.value) / 100)} /> <span>{Math.round(volume * 100)}%</span></label>
        </div>

        <header className="sound-station-heading">
          <div className="sound-station-plaque">
            <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
            <Music2 className="sound-station-title-note sound-station-title-note--left" aria-hidden="true" />
            <Music2 className="sound-station-title-note sound-station-title-note--right" aria-hidden="true" />
            <h1 id="sound-station-title"><span>La Estación</span><strong>Musical</strong></h1>
          </div>
          <p><Volume2 size={21} aria-hidden="true" /> Escucha el tren, sus instrumentos y el ritmo de cada sonido.</p>
        </header>

        <section className="sound-station-info" aria-label="Opciones de la estación">
          <div className="sound-station-progress-copy">
            <strong>Tus aventuras:</strong>
            <div className="sound-station-progress" role="progressbar" aria-label="Aventuras de la estación completadas" aria-valuemin={0} aria-valuemax={adventures.length} aria-valuenow={completed} aria-valuetext={`${completed} de ${adventures.length} aventuras completadas`}>
              <span className="sound-station-stars">{adventures.map((adventure) => <span key={adventure.id} className={completedIds.includes(adventure.id) ? 'is-complete' : ''} aria-hidden="true"><Star size={30} fill={completedIds.includes(adventure.id) ? 'currentColor' : 'none'} /></span>)}</span>
            </div>
            <b className="sound-station-count">{completed}/{adventures.length}</b>
          </div>
        </section>

        <div className="sound-station-adventures" role="group" aria-label="Aventuras musicales">
          {adventures.map((adventure, index) => {
            const isComplete = completedIds.includes(adventure.id);
            return <button
              type="button"
              className={`sound-station-card sound-station-card--${adventure.id}${isComplete ? ' is-complete' : ''}`}
              key={adventure.id}
              aria-label={`Jugar ${adventure.title}${isComplete ? ', completado en esta visita' : ''}`}
              disabled={choosing}
              ref={(node) => onAdventureButtonRef?.(adventure.id, node)}
              onClick={() => void chooseAdventure(adventure)}
            >
              <span className="sound-station-number" aria-hidden="true">{index + 1}</span>
              {isComplete && <Star className="sound-station-complete-star" fill="currentColor" aria-hidden="true" />}
              <Music2 className="sound-station-card-note" aria-hidden="true" />
              <span className="sound-station-art"><SoundGamePicture src={adventure.image} title={adventure.title} /></span>
              <strong className="sound-station-card-title">{adventure.title}</strong>
              <span className="sound-station-card-description">{adventure.description}</span>
              <span className="sound-station-play" aria-hidden="true"><Play size={18} fill="currentColor" /> {choosing ? 'Preparando…' : '¡A jugar!'} <ArrowRight size={19} /></span>
            </button>;
          })}
        </div>


        <footer className="sound-station-footer">
          <Music2 size={21} aria-hidden="true" />
          <span>Escucha, descubre y vuelve a jugar. Sin prisa y sin perder vidas.</span>
        </footer>

        {practiceState !== 'idle' && <p className={`sound-station-save sound-station-save--${practiceState}`} role={practiceState === 'error' ? 'alert' : 'status'}>
          {practiceState === 'saving' ? 'Guardando…' : practiceState === 'saved' ? 'Participación registrada.' : 'No se pudo guardar el progreso.'}
          {practiceState === 'error' && <button type="button" onClick={onRetrySave}>Reintentar</button>}
        </p>}
        {muted && <span className="sound-station-sr" role="status">El sonido está silenciado.</span>}
        {choosing && <span className="sound-station-sr" role="status">Preparando la aventura.</span>}
        <Sparkles className="sound-station-sparkle sound-station-sparkle--one" aria-hidden="true" />
        <Sparkles className="sound-station-sparkle sound-station-sparkle--two" aria-hidden="true" />
      </section>
    </div>
  );
}
