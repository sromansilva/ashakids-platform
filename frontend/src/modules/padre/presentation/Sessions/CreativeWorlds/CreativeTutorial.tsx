import { ArrowRight, Ear, Heart, Play, Star, Volume2 } from 'lucide-react';
import type { CreativeGame } from './creativeContent';
import { CreativeMenuArt } from './CreativeMenu';
import { CreativeGameHeader, CREATIVE_ASHI } from './CreativeGameFrame';
import './creative-tutorial.css';

export function CreativeTutorial({ game, muted, onSpeak, onStart }: {
  game: CreativeGame;
  muted: boolean;
  onSpeak: () => void;
  onStart: () => void;
}) {
  return (
    <>
      <CreativeGameHeader game={game} />
      <section className="creative-tutorial" aria-label={`Tutorial de ${game.title}`}>
        <span className="creative-tutorial-chip">Antes de empezar</span>
        <h2>Así se juega: {game.title}</h2>
        <div className="creative-tutorial-content">
          <div className="creative-tutorial-art">
            <img src={CREATIVE_ASHI} alt="Ashi te acompaña" />
            <CreativeMenuArt game={game} />
          </div>
          <div className="creative-guide">
            <h3>¡Descubre cómo jugar a tu ritmo!</h3>
            <ol>
              {game.steps.map((step, index) => (
                <li key={step}>
                  <span>{index + 1}</span>
                  {index === 0 ? <Ear /> : index === 1 ? <Play /> : <Star />}
                  <strong>{step}</strong>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <footer className="creative-tutorial-footer">
          <p><Heart size={18} fill="currentColor" /> Puedes hacerlo a tu propio ritmo.</p>
          <div>
            <button className="creative-listen asha-press asha-press-light" type="button" disabled={muted} onClick={onSpeak}>
              <Volume2 size={18} /> Escuchar instrucción
            </button>
            <button className="creative-start asha-press asha-press-violet" type="button" onClick={onStart}>
              ¡Vamos a jugar! <ArrowRight size={18} />
            </button>
          </div>
        </footer>
      </section>
    </>
  );
}
