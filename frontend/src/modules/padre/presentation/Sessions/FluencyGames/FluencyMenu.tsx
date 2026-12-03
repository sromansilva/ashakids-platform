import { ArrowRight, Lightbulb, Star, MessageCircle } from 'lucide-react';
import { WorldHeader, SaveNotice } from '../shared/WorldJourney';
import type { FluencyGameId } from './fluencyContent';
import { fluencyGames } from './fluencyContent';
import './fluency-menu.css';

type Game = typeof fluencyGames[number];
type Props = { games: readonly Game[]; visited: FluencyGameId[]; catalog: boolean; age: number | null; notice: string; muted: boolean; onMute: () => void; onBack: () => void; onSpeak: () => void; onSelect: (id: FluencyGameId) => void; onCatalog: () => void; onLegacy: () => void };
const copy: Partial<Record<FluencyGameId, [string, string]>> = {
  beat: ['Tambor de sílabas', 'Escuchar y marcar el ritmo de las palabras.'], islands: ['Islas para hacer una pausa', 'Un pequeño espacio entre ideas.'], turns: ['Pasa el turno', 'Escuchamos y compartimos.'], train: ['Tren de la conversación', 'Cada momento tiene su vagón.'], echo: ['Eco de palabras', 'Una frase salta de burbuja en burbuja.'], chat: ['Burbujas que conversan', 'Escucha y elige qué decir después.'], wordpath: ['Camino de palabras', 'Un paso lleva a otro, a tu manera.'], bridge: ['Puente entre ideas', 'Conecta dos partes de una frase.'], round: ['Ronda de amigos', 'Todos encuentran un momento para compartir.'],
};
function Artwork({ id }: { id: FluencyGameId }) {
  if (['beat', 'islands', 'turns', 'train', 'echo', 'chat', 'wordpath', 'bridge', 'round'].includes(id)) return <img src={`/illustrations/fluency-menu/${id}.webp`} alt="" draggable={false}/>;
  return <MessageCircle/>;
}
export function FluencyMenu({ games, visited, catalog, age, notice, muted, onMute, onBack, onSpeak, onSelect, onCatalog, onLegacy }: Props) {
  const count = games.filter(game => visited.includes(game.id)).length;
  return <main className="fluency-hub" aria-label="Ritmo de las Palabras">
    <WorldHeader title="Mundo de Fluidez" destination="mundos" onBack={onBack} muted={muted} onMute={onMute} onSpeak={onSpeak}/>
    <header className="fluency-hub-hero"><div><h1>Ritmo de las Palabras</h1><p>Un lugar tranquilo para jugar con palabras, ideas y turnos.</p></div></header>
    <section className="fluency-hub-panel" aria-label="Aventuras de fluidez">
      <div className="fluency-hub-welcome"><div className="fluency-round"><strong>Tu ronda de hoy</strong><div className="fluency-round-stars" aria-hidden="true">{games.map(game => <Star key={game.id} className={visited.includes(game.id) ? 'is-visited' : ''}/>)}</div><span aria-live="polite">{count}/{games.length} juegos visitados</span></div></div>
      {notice && <p role="status" className="fluency-hub-notice">{notice}</p>}
      <div className="fluency-hub-grid">{games.map((game, index) => <article key={game.id} className={`fluency-hub-card card-${game.id}`}><span className="fluency-hub-number">{index + 1}</span><div className="fluency-hub-art" aria-hidden="true"><Artwork id={game.id}/></div><div className="fluency-hub-content"><h2>{copy[game.id]?.[0] ?? game.title}</h2><p>{copy[game.id]?.[1] ?? game.detail}</p><button onClick={() => onSelect(game.id)} aria-label={`Jugar: ${copy[game.id]?.[0] ?? game.title}`}>¡A jugar! <ArrowRight/></button></div></article>)}</div>
      <div className="fluency-hub-save"><SaveNotice state="idle"/></div><p className="fluency-hub-tip"><Lightbulb/> Puedes hacer una pausa, cambiar de juego o volver a intentarlo cuando quieras.</p>
      <details className="word-family fluency-hub-family">
        <summary>Para la familia</summary>
        <p>La selección inicial orienta actividades para 4–5, 6–7 y 8 años en adelante según la fecha de nacimiento. Son agrupaciones orientativas de juego, no una evaluación clínica.</p>
        {age === null && <p>No tenemos una fecha de nacimiento válida. Mostramos las actividades iniciales con apoyo visual.</p>}
        {age !== null && age < 4 && <p>Esta colección está pensada desde los 4 años. Acompaña al niño y consulta al profesional.</p>}
        {age !== null && age >= 4 && <p>Edad orientativa: {age} años. Puedes ajustar el ritmo y hacer pausas cuando lo necesiten.</p>}
        <p>Al completar una actividad se registra participación y duración; no evalúa fluidez ni otorga puntos o medallas.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="word-back asha-press asha-press-light" onClick={onCatalog}>
            {catalog ? 'Mostrar mis juegos recomendados' : `Explorar los ${fluencyGames.length} juegos en familia`}
          </button>
          <button type="button" className="word-back asha-press asha-press-light" onClick={onLegacy}>
            Actividades con progreso guardado
          </button>
        </div>
      </details>
    </section>
  </main>;
}
