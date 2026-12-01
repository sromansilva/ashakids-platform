import { ArrowLeft, Bell, Music2, Play, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';

export const SOUND_FOREST_ZONES = [
  {
    id: 'garden',
    title: 'El Jardín de los Sonidos',
    description: 'Conoce a los amigos del jardín y descubre sus sonidos.',
    activities: ['Toca y descubre', '¿Quién está sonando?', 'El reto de tres parejas'],
    gameIds: ['explore', 'identify', 'pairs3'],
  },
  {
    id: 'station',
    title: 'La Estación Musical',
    description: 'Escucha el tren, sus instrumentos y el ritmo de cada sonido.',
    activities: ['¿Suenan igual?', 'El tren de sonidos', 'Uno, dos… ¡a escuchar!'],
    gameIds: ['same', 'sequence', 'count'],
  },
  {
    id: 'echo',
    title: 'El Bosque de los Ecos',
    description: 'Sigue las pistas sonoras junto al búho del bosque.',
    activities: ['Parejas que se escuchan', 'El sonido que falta', 'El intruso del coro'],
    gameIds: ['memory', 'missing', 'odd'],
  },
] as const;

export type SoundForestZoneId = (typeof SOUND_FOREST_ZONES)[number]['id'];
const TOTAL_SOUND_FOREST_ACTIVITIES = SOUND_FOREST_ZONES.reduce((count, zone) => count + zone.gameIds.length, 0);

export function SoundForestMap({
  muted,
  completedGameIds,
  focusedPhonemes,
  onBack,
  onToggleMuted,
  onSelectZone,
  onOpenRecommended,
}: {
  muted: boolean;
  completedGameIds: readonly string[];
  focusedPhonemes: readonly string[];
  onBack: () => void;
  onToggleMuted: () => void;
  onSelectZone: (zone: SoundForestZoneId) => void;
  onOpenRecommended?: () => void;
}) {
  const progress = SOUND_FOREST_ZONES.reduce(
    (count, zone) => count + zone.gameIds.filter((id) => completedGameIds.includes(id)).length,
    0,
  );

  return (
    <div className="sound-forest-map-viewport">
    <section className="sound-world sound-forest-map" aria-label="Mapa del Bosque Mágico de los Sonidos">
      <div className="sound-forest-map-scene" aria-hidden="true" />

      <button type="button" className="sound-forest-back" onClick={onBack}>
        <ArrowLeft size={20} aria-hidden="true" />
        Volver a Mi Mundo
      </button>
      <button
        type="button"
        className="sound-forest-mute"
        aria-pressed={muted}
        onClick={onToggleMuted}
        aria-label={muted ? 'Activar sonido' : 'Silenciar sonidos'}
      >
        {muted ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
        <span>{muted ? 'Sonido: Desactivado' : 'Sonido: Activado'}</span>
      </button>

      <header className="sound-forest-heading">
        <h1><span>Taller de los</span><strong>Sonidos</strong></h1>
        <p className="sound-forest-tagline"><Sparkles size={16} aria-hidden="true" />Escucha, juega y descubre nuevos sonidos<Sparkles size={16} aria-hidden="true" /></p>
      </header>

      {focusedPhonemes.length > 0 && onOpenRecommended && (
        <aside className="sound-forest-recommendation" aria-label={`Práctica sugerida para ${focusedPhonemes.join(', ')}`}>
          <span>Práctica sugerida · {focusedPhonemes.join(', ')}</span>
          <button type="button" onClick={onOpenRecommended}>Abrir niveles recomendados</button>
        </aside>
      )}

      <div className="sound-forest-ashi-wrap">
        <img
          className="sound-forest-ashi"
          src="/illustrations/family-ashi-wave-v88.png"
          alt="Ashi, el robot, te saluda desde el jardín."
          width="260"
          height="320"
        />
        <span className="sound-forest-ashi-blink sound-forest-ashi-blink--left" aria-hidden="true" />
        <span className="sound-forest-ashi-blink sound-forest-ashi-blink--right" aria-hidden="true" />
      </div>
      <p className="sound-forest-speech">
        <strong>¡Hola!</strong>
        <span>Elige una aventura y descubramos nuevos sonidos</span>
      </p>

      {SOUND_FOREST_ZONES.map((zone) => (
        <button
          key={zone.id}
          type="button"
          className={`sound-forest-zone sound-forest-zone--${zone.id}`}
          onClick={() => onSelectZone(zone.id)}
          aria-label={`Abrir ${zone.title}. Aventuras: ${zone.activities.join(', ')}. Progreso: ${zone.gameIds.filter((id) => completedGameIds.includes(id)).length} de ${zone.gameIds.length} aventuras completadas en esta visita.`}
        >
          <span className="sound-forest-zone-layout" aria-hidden="true">
            <span className={`sound-forest-sign-anchor sound-forest-sign-anchor--${zone.id}`}>
              <span className="sound-forest-zone-sign">
                {zone.id === 'garden' ? <><span>El Jardín</span><span>de los Sonidos</span></> : null}
                {zone.id === 'station' ? <><span>La Estación</span><span>Musical</span></> : null}
                {zone.id === 'echo' ? <><span>El Bosque</span><span>de los Ecos</span></> : null}
              </span>
            </span>
            <span className="sound-forest-zone-play"><Play size={21} fill="currentColor" aria-hidden="true" /><strong>Explorar</strong></span>
            <span className="sound-forest-zone-progress" aria-hidden="true">
              <strong>{zone.gameIds.filter((id) => completedGameIds.includes(id)).length}/{zone.gameIds.length}</strong>
              <span className="sound-forest-zone-progress-dots">
                {zone.gameIds.map((id) => (
                  <span key={id} className={completedGameIds.includes(id) ? 'is-complete' : ''} />
                ))}
              </span>
            </span>
          </span>
        </button>
      ))}

      <aside className="sound-forest-progress" aria-label={`Mi progreso: ${progress} de 9 aventuras completadas en esta visita`}>
        <Star className="sound-forest-progress-star" size={42} fill="currentColor" aria-hidden="true" />
        <div className="sound-forest-progress-copy">
          <strong>Mi progreso</strong>
          <span>{progress} de 9 aventuras</span>
          <div
            className="sound-forest-progress-track"
            role="progressbar"
            aria-label="Aventuras completadas en esta visita"
            aria-valuemin={0}
              aria-valuemax={TOTAL_SOUND_FOREST_ACTIVITIES}
            aria-valuenow={progress}
              aria-valuetext={`${progress} de ${TOTAL_SOUND_FOREST_ACTIVITIES} aventuras completadas en esta visita`}
          >
            <span style={{ width: `${(progress / TOTAL_SOUND_FOREST_ACTIVITIES) * 100}%` }} />
          </div>
        </div>
      </aside>
      <Music2 className="sound-forest-ambience sound-forest-note sound-forest-note--one" size={27} aria-hidden="true" />
      <Music2 className="sound-forest-ambience sound-forest-note sound-forest-note--two" size={21} aria-hidden="true" />
      <span className="sound-forest-ambience sound-forest-butterfly sound-forest-butterfly--one" aria-hidden="true">🦋</span>
      <span className="sound-forest-ambience sound-forest-butterfly sound-forest-butterfly--two" aria-hidden="true">🦋</span>
      <Bell className="sound-forest-ambience sound-forest-bell" size={27} aria-hidden="true" />
      <Sparkles className="sound-forest-glint sound-forest-glint--one" size={27} aria-hidden="true" />
      <Sparkles className="sound-forest-glint sound-forest-glint--two" size={20} aria-hidden="true" />
      <Sparkles className="sound-forest-glint sound-forest-glint--train" size={19} aria-hidden="true" />
      <Sparkles className="sound-forest-glint sound-forest-glint--echo" size={17} aria-hidden="true" />
    </section>
    </div>
  );
}
