import { NarratorNotice } from '../shared/NarratorNotice';
import { ArrowLeft, ChartNoAxesColumnIncreasing, CircleDot, Music2, Play, Sprout, Volume2, VolumeX } from 'lucide-react';
import type { SoundGame } from './soundGames';
import './sound-echo-screen.css';

type PracticeState = 'idle' | 'saving' | 'saved' | 'error';
type Props = {
  adventures: readonly SoundGame[]; completedIds: readonly string[]; muted: boolean; volume: number;
  challenge: boolean; notice: string; practiceState: PracticeState;
  onBack: () => void; onToggleMuted: () => void; onVolumeChange: (value: number) => void;
  onChallengeChange: (value: boolean) => void; onSpeak: () => void;
  onSelectAdventure: (id: SoundGame['id']) => void;
  onAdventureButtonRef: (id: SoundGame['id'], node: HTMLButtonElement | null) => void;
  onRetrySave: () => void;
};
const descriptions: Record<string, string> = {
  memory: 'Una memoria llena de sonidos.',
  missing: 'Un amigo se quedó calladito.',
  odd: '¿Quién canta una nota distinta?',
};

export function SoundEchoScreen({ adventures, completedIds, muted, challenge, notice, practiceState, onBack, onToggleMuted, onChallengeChange, onSpeak, onSelectAdventure, onAdventureButtonRef, onRetrySave }: Props) {
  const completed = adventures.filter(item => completedIds.includes(item.id)).length;
  return <section className="echo-screen" aria-labelledby="echo-title">
    <nav className="echo-toolbar" aria-label="Navegación del bosque">
      <button type="button" className="echo-nav-button echo-back" onClick={onBack} aria-label="Volver al mapa del taller"><ArrowLeft aria-hidden="true"/> <span>Volver al mapa del taller</span></button>
      <div className="echo-nav-label"><Sprout aria-hidden="true"/> {adventures.length} aventuras · El Bosque de los Ecos</div>
      <button type="button" className="echo-nav-button echo-mute" onClick={onToggleMuted} aria-pressed={!muted} aria-label={muted ? 'Sonido desactivado' : 'Sonido activado'}>{muted ? <VolumeX aria-hidden="true"/> : <Volume2 aria-hidden="true"/>} <span>{muted ? 'Sonido desactivado' : 'Sonido activado'}</span></button>
    </nav>
    <header className="echo-heading">
      <div className="echo-heading-copy"><div className="echo-plaque"><h1 id="echo-title">El Bosque de los Ecos</h1></div>
        <p><Volume2 aria-hidden="true"/> Sigue las pistas sonoras junto al búho del bosque.</p></div>
      <div className="echo-heading-owl"><Music2 className="echo-heading-note echo-heading-note--one" aria-hidden="true"/><Music2 className="echo-heading-note echo-heading-note--two" aria-hidden="true"/><img src="/illustrations/sound-garden/echo-owl-reference.png" alt=""/></div>
    </header>
    <div className="echo-body">
      <section className="echo-options" aria-label="Opciones del bosque">
        <div className="echo-voice-area"><img src="/illustrations/sound-garden/count-megaphone.png" alt=""/><div><button className="echo-voice" type="button" onClick={onSpeak} disabled={muted}><Volume2 aria-hidden="true"/> Escuchar voz de ASHA</button><p>Escucha con calma. Aquí puedes volver a probar.</p></div></div>
        <div className="echo-level-area"><p><Sprout aria-hidden="true"/> Explora El Bosque de los Ecos. {adventures.length} aventuras, a tu ritmo.</p><div className="echo-modes" role="group" aria-label="Cómo quieres jugar">
          <button type="button" aria-pressed={!challenge} onClick={() => onChallengeChange(false)}><svg className="echo-steps-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 27h8v-8h8v-8h8V4" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/></svg><span><strong>Primeros pasos</strong><small>Menos sonidos y más ayuda</small></span></button>
          <button type="button" aria-pressed={challenge} onClick={() => onChallengeChange(true)}><ChartNoAxesColumnIncreasing aria-hidden="true"/><span><strong>Un poquito más</strong><small>Más sonidos para descubrir</small></span></button>
        </div></div>
        <div className="echo-progress"><span><CircleDot aria-hidden="true"/> Tu taller de hoy:</span><strong role="progressbar" aria-label="Aventuras del bosque completadas" aria-valuemin={0} aria-valuemax={adventures.length} aria-valuenow={completed} aria-valuetext={`${completed} de ${adventures.length} aventuras completadas`}>{completed}/{adventures.length} aventuras</strong></div>
      </section>
      <div className="echo-cards" role="group" aria-label="Aventuras del Bosque de los Ecos">{adventures.map((item, index) => <button key={item.id} type="button" className={`echo-card echo-card--${item.id}`} ref={node => onAdventureButtonRef(item.id, node)} onClick={() => onSelectAdventure(item.id)} aria-label={`Jugar ${item.title}${completedIds.includes(item.id) ? ', completado en esta visita' : ''}`}>
        <span className="echo-number" aria-hidden="true">{index + 1}</span><span className="echo-card-art"><img src={item.image} alt=""/>{item.id === 'missing' && <span className="echo-mystery" aria-hidden="true">?</span>}</span>
        <strong className="echo-card-title">{item.title}</strong><span className="echo-description">{descriptions[item.id] ?? item.description}</span><span className="echo-play" aria-hidden="true"><Play fill="currentColor"/> ¡A jugar!</span>
      </button>)}</div>
      <NarratorNotice message={notice}/>
      {practiceState !== 'idle' && <div className="echo-notice" role="status">{(practiceState === 'saving' ? 'Guardando…' : practiceState === 'saved' ? 'Participación registrada.' : 'No se pudo guardar el progreso.')}{practiceState === 'error' && <button type="button" onClick={onRetrySave}>Reintentar</button>}</div>}
    </div>
  </section>;
}





