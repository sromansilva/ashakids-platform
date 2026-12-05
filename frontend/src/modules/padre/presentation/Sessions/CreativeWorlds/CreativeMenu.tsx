import { FamilyCorner } from '../shared/FamilyCorner';
import { ArrowRight, Star } from 'lucide-react';
import { SaveNotice } from '../shared/WorldJourney';
import { HoldSceneSvg, SceneIllustration } from './CreativeArtwork';
import type { CreativeGame } from './creativeContent';
import './creative-menu.css';

export function CreativeMenuArt({ game }: { game: CreativeGame }) {
  const first = game.rounds[0];
  return (
    <div className="creative-art-box" aria-hidden="true">
      {first.kind === 'hold' ? (
        <HoldSceneSvg theme={first.holdTheme ?? 'balloon'} progress={65} />
      ) : (
        <SceneIllustration picture={first.kind === 'face-tap' ? 'happy' : first.picture} />
      )}
    </div>
  );
}

export function CreativeMenu({ title, subtitle, games, visited, onSelect, onLegacy }: {
  title: string;
  subtitle: string;
  games: CreativeGame[];
  visited: string[];
  onSelect: (game: CreativeGame) => void;
  onLegacy: () => void;
}) {
  return (
    <>
      <header className="creative-world-hero">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </header>
      <section className="creative-menu-panel" aria-label="Juegos del mundo">
        <div className="creative-today">
          <strong>En esta visita</strong>
          <span className="creative-today-stars" aria-hidden="true">
            {games.map(item => (
              <Star key={item.id} fill={visited.includes(item.id) ? 'currentColor' : 'none'} />
            ))}
          </span>
          <span className="creative-count" aria-live="polite">{visited.length}/{games.length} juegos visitados</span>
        </div>
        <div className="creative-menu-grid">
          {games.map((item, index) => (
            <article className="creative-menu-card" key={item.id}>
              <span className="creative-menu-number">{index + 1}</span>
              <CreativeMenuArt game={item} />
              <div className="creative-menu-copy">
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                {visited.includes(item.id) && <small>Jugado en esta visita</small>}
                <button
                  type="button"
                  className="asha-press asha-press-violet"
                  onClick={() => onSelect(item)}
                  aria-label={`Jugar ${item.title}${visited.includes(item.id) ? ', completado en esta visita' : ''}`}
                >
                  ¡A jugar! <ArrowRight size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="creative-save">
          <SaveNotice state="idle" />
        </div>
        <FamilyCorner actions={[{ label: 'Abrir niveles asignados', onClick: onLegacy }]}>
          <p>Estas actividades son lúdicas y no evalúan la voz, los movimientos ni el desarrollo. Pueden parar en cualquier momento. Al finalizar se registra la participación; no usan micrófono ni cámara.</p>
          
        </FamilyCorner>
      </section>
    </>
  );
}
