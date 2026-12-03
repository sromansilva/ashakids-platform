import './world-journey.css';
import { createContext, useContext, type ReactNode } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';

const WorldSoundContext = createContext<{ muted: boolean; toggle: () => void } | null>(null);
export const WorldSoundProvider = WorldSoundContext.Provider;
/** Mismo control de sonido general en cualquier pantalla de un mundo; no se muestra fuera de un WorldSoundProvider. */
export function SoundToggle() {
  const sound = useContext(WorldSoundContext);
  if (!sound) return null;
  const soundLabel = `Sonido ${sound.muted ? 'desactivado' : 'activado'}`;
  return <button type="button" className="world-sound-toggle asha-press asha-press-light" onClick={sound.toggle} aria-pressed={!sound.muted} aria-label={soundLabel} title={soundLabel}>{sound.muted ? <VolumeX size={18} aria-hidden="true"/> : <Volume2 size={18} aria-hidden="true"/>}<span className="world-sound-toggle-label">{soundLabel}</span></button>;
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function WorldHeader({ title, destination, onBack, muted, onMute, onSpeak, variant = 'normal' }: {
  title: string; destination: 'mundos' | 'juegos' | 'niveles' | 'mapa del taller'; onBack: () => void;
  muted: boolean; onMute: () => void; onSpeak: () => void; variant?: 'normal' | 'immersive';
}) {
  const backLabel = destination === 'mundos'
    ? 'Volver a Mi mundo'
    : `Volver ${destination === 'mapa del taller' ? 'al mapa del taller' : `a los ${destination}`}`;
  const soundLabel = `Sonido ${muted ? 'desactivado' : 'activado'}`;
  return <nav className={`world-journey-header${variant === 'immersive' ? ' world-journey-header--immersive' : ''}`} aria-label={`Navegación: ${title}`}>
    <button type="button" className="world-journey-back asha-press asha-press-light" onClick={onBack} aria-label={backLabel} title={backLabel}><ArrowLeft size={18}/><span>{backLabel}</span></button>
    {variant === 'normal' && <strong>{title}</strong>}
    <div className="world-journey-controls"><button type="button" className="asha-press asha-press-light" onClick={onMute} aria-pressed={!muted} aria-label={soundLabel} title={soundLabel}>{muted ? <VolumeX size={18}/> : <Volume2 size={18}/>}<span>{soundLabel}</span></button>
      <button type="button" className="asha-press asha-press-light" onClick={onSpeak} disabled={muted} aria-label="Escuchar instrucción" title="Escuchar instrucción"><Volume2 size={18}/><span>Escuchar instrucción</span></button></div>
  </nav>;
}

export function SaveNotice({ state, retry, kind = 'participation' }: { state: SaveState; retry?: () => void; kind?: 'participation' | 'progress' }) {
  const noun = kind === 'progress' ? 'Avance' : 'Participación';
  return <p role={state === 'error' ? 'alert' : 'status'}>{state === 'idle' ? `Al terminar: ${kind === 'progress' ? 'avance guardado' : 'participación registrada'}.` : state === 'saving' ? 'Guardando…' : state === 'saved' ? `${noun} ${kind === 'progress' ? 'guardado' : 'registrada'}.` : `No se pudo guardar ${kind === 'progress' ? 'el avance' : 'la participación'}.`}{state === 'error' && retry && <> <button type="button" onClick={retry}>Reintentar guardado</button></>}</p>;
}

export function WorldTutorial({ description, onStart, onSpeak, muted }: { description: string; onStart: () => void; onSpeak: () => void; muted: boolean }) {
  return <section className="rounded-3xl border border-line bg-surface p-6 text-ink" aria-label="Así se juega"><h2 className="font-display text-2xl">Así se juega</h2><p>{description}</p><p>Al terminar se registra la participación.</p><div className="flex flex-wrap gap-3"><button type="button" className="world-tutorial-speak asha-press asha-press-light" onClick={onSpeak} disabled={muted}><Volume2 size={18}/> Escuchar instrucción</button><button type="button" className="world-journey-start asha-press asha-press-violet" onClick={onStart}>¡Vamos a jugar!</button></div></section>;
}

export interface WorldCelebrationProps {
  state: SaveState;
  retry: () => void;
  replay: () => void;
  back: () => void;
  kind?: 'participation' | 'progress';
  title?: string;
  subtitle?: string;
  message?: string;
  dialog?: boolean;
  stars?: boolean;
  pairStars?: boolean;
  illustration?: string;
  replayLabel?: string;
  backLabel?: string;
  showSaveNotice?: boolean;
  extras?: ReactNode;
}

const DEFAULT_ASHI_CELEBRATION = '/illustrations/family-ashi-wave-v88.png';

export function WorldCelebration({
  state,
  retry,
  replay,
  back,
  kind = 'participation',
  title = '¡Terminaste!',
  subtitle = '¿Qué quieres hacer ahora?',
  message,
  dialog = false,
  stars = false,
  pairStars = false,
  illustration = DEFAULT_ASHI_CELEBRATION,
  replayLabel,
  backLabel = 'Volver a los juegos',
  showSaveNotice = true,
  extras,
}: WorldCelebrationProps) {
  const hasCustomArt = illustration !== DEFAULT_ASHI_CELEBRATION;
  return <section role={dialog ? 'dialog' : undefined} aria-modal={dialog || undefined} className="world-celebration" aria-label="Juego completado">
    {!stars && !pairStars && <div className="world-celebration-emblem" aria-hidden="true"><Sparkles size={24}/><Star size={40} fill="currentColor"/><Sparkles size={24}/></div>}
    {stars && <div className="sound-identify-celebration-stars" aria-hidden="true">{Array.from({length: 5}, (_, index) => <Star key={index} fill="currentColor"/>)}</div>}
    {pairStars && <div className="sound-pairs3-celebration-stars" aria-hidden="true">{Array.from({length: 4}, (_, index) => <Star key={index} fill="currentColor"/>)}</div>}
    {hasCustomArt && <div className="world-celebration-ashi-pill"><img src="/illustrations/ashi-head-v1.png" alt="" width={28} height={28}/><span>¡Ashi celebra contigo!</span></div>}
    <img src={illustration} alt={hasCustomArt ? '' : 'Ashi celebrando contigo'} className="world-celebration-art"/>
    <h2 className="world-celebration-title font-display">{title}</h2>
    {message && <p className="world-celebration-message">{message}</p>}
    <p className="world-celebration-subtitle">{subtitle}</p>
    {extras && <div className="world-celebration-extras">{extras}</div>}
    {showSaveNotice && <div className="world-celebration-status"><SaveNotice state={state} retry={retry} kind={kind}/></div>}
    <div className="world-celebration-actions">
      <button type="button" className="world-celebration-primary asha-press asha-press-violet" onClick={replay}><RotateCcw size={18} aria-hidden="true"/> {replayLabel ?? (pairStars ? '¡Jugar otra vez!' : 'Jugar otra vez')}</button>
      <button type="button" className="world-celebration-secondary asha-press asha-press-light" onClick={back}><ArrowLeft size={18} aria-hidden="true"/> {backLabel}</button>
    </div>
  </section>;
}
