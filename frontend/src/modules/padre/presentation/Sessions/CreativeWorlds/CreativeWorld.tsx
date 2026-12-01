import { useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw, Star, Volume2 } from 'lucide-react';
import { usePracticeActivityLog } from '@/modules/mundo_asha/application/usePracticeActivityLog';
import { speakForChild } from '../speakForChild';
import './creative-world.css';

type World = 'VOZ' | 'OROFACIAL';
type Round = { picture: string; prompt: string; options?: string[]; answer?: string };
type Game = { id: string; title: string; icon: string; description: string; rounds: Round[] };

const games: Record<World, Game[]> = {
  VOZ: [
    { id: 'voice:echo', title: 'El eco de las estrellas', icon: '⭐', description: 'Escucha y comparte palabras con tu voz.', rounds: [
      { picture: '🌞', prompt: 'Escucha y di a tu manera: hola, sol.' }, { picture: '🦋', prompt: 'Escucha y di a tu manera: vuela, mariposa.' }, { picture: '🌙', prompt: 'Escucha y di a tu manera: buenas noches, luna.' },
    ] },
    { id: 'voice:melody', title: 'Las voces del cuento', icon: '🎭', description: 'Juega a expresar ideas y emociones.', rounds: [
      { picture: '🐻', prompt: 'El osito saluda a su amiga. ¿Qué podría decir?', options: ['¡Hola, amiga!', 'Buenas noches, cama', 'Adiós, zapato'], answer: '¡Hola, amiga!' },
      { picture: '🎁', prompt: 'El conejo recibe un regalo. ¿Qué podría decir?', options: ['¡Qué sorpresa!', 'Está lloviendo', 'Tengo sueño'], answer: '¡Qué sorpresa!' },
      { picture: '🌙', prompt: 'La luna aparece. ¿Cómo podemos despedirnos?', options: ['Buenos días', 'Buenas noches', 'A jugar fútbol'], answer: 'Buenas noches' },
    ] },
    { id: 'voice:story', title: 'El micrófono mágico', icon: '🎤', description: 'Imagina y comparte una pequeña historia.', rounds: [
      { picture: '🐱', prompt: 'Mira al gatito. Cuéntanos algo sobre él.' }, { picture: '🚀', prompt: 'Imagina un viaje en cohete. ¿A dónde irías?' }, { picture: '🌈', prompt: '¿Qué te gusta del arcoíris? Cuéntalo a tu manera.' },
    ] },
  ],
  OROFACIAL: [
    { id: 'gesture:mirror', title: 'El espejo encantado', icon: '🪞', description: 'Observa y explora gestos con tranquilidad.', rounds: [
      { picture: '😊', prompt: 'Mira la carita. Si quieres, regálale una sonrisa.' }, { picture: '😮', prompt: 'Mira la carita sorprendida. Prueba a imitarla suavemente.' }, { picture: '😙', prompt: 'Mira la carita. Si te resulta cómodo, envía un beso al aire.' },
    ] },
    { id: 'gesture:detective', title: 'Detectives de la carita', icon: '🔍', description: 'Descubre las partes de la cara jugando.', rounds: [
      { picture: '👀', prompt: '¿Con qué parte de la cara miramos?', options: ['Ojos', 'Orejas', 'Nariz'], answer: 'Ojos' },
      { picture: '👃', prompt: '¿Qué parte usamos para oler una flor?', options: ['Manos', 'Nariz', 'Rodillas'], answer: 'Nariz' },
      { picture: '👂', prompt: '¿Con qué parte escuchamos una canción?', options: ['Orejas', 'Pies', 'Codos'], answer: 'Orejas' },
    ] },
    { id: 'gesture:emotions', title: 'Caritas con emoción', icon: '🎨', description: 'Identifica emociones en nuestros amigos.', rounds: [
      { picture: '😄', prompt: 'Esta carita sonríe. ¿Cómo parece sentirse?', options: ['Alegre', 'Triste', 'Dormida'], answer: 'Alegre' },
      { picture: '😢', prompt: 'Esta carita tiene una lágrima. ¿Cómo parece sentirse?', options: ['Alegre', 'Triste', 'Sorprendida'], answer: 'Triste' },
      { picture: '😮', prompt: 'Esta carita abre mucho los ojos. ¿Cómo parece sentirse?', options: ['Sorprendida', 'Dormida', 'Triste'], answer: 'Sorprendida' },
    ] },
  ],
};

export function CreativeWorld({ world, patientId, back, legacy }: { world: World; patientId: number; back: () => void; legacy: () => void }) {
  const voice = world === 'VOZ';
  const [game, setGame] = useState<Game | null>(null);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState('');
  const practice = usePracticeActivityLog(patientId, world);
  const current = game?.rounds[round];
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function open(item: Game | null) { window.speechSynthesis?.cancel(); setGame(item); setRound(0); setDone(false); setFeedback(''); if (item) practice.begin(); }
  function next() {
    if (!game) return;
    setFeedback('');
    if (round + 1 < game.rounds.length) setRound(round + 1);
    else { setDone(true); void practice.record(game.id); }
  }
  function choose(option: string) {
    if (!current) return;
    if (option === current.answer) { setFeedback('¡Muy bien! Encontraste la respuesta.'); }
    else setFeedback('¡Casi! Mira con calma y prueba otra vez.');
  }
  return <section className={`creative-world ${voice ? 'creative-world--voice' : 'creative-world--gestures'}`} aria-label={voice ? 'El estudio de la voz' : 'El laboratorio de los gestos'}>
    <nav className="creative-nav"><button type="button" onClick={() => game ? open(null) : back()}><ArrowLeft size={19}/> {game ? 'Volver a los juegos' : 'Volver a mundos'}</button><button type="button" onClick={() => speakForChild(current?.prompt ?? (voice ? 'Bienvenido al estudio de la voz. Elige un juego para comenzar.' : 'Bienvenido al laboratorio de los gestos. Elige un juego para comenzar.'))}><Volume2 size={19}/> Escuchar</button></nav>
    {!game ? <><header className="creative-hero"><div><span>✨ UN MUNDO PARA DESCUBRIR ✨</span><h2>{voice ? 'El Estudio de la Voz' : 'El Laboratorio de los Gestos'}</h2><p>{voice ? '¡Juguemos con historias, palabras y nuestra voz!' : '¡Descubramos caritas, emociones y gestos!'}</p></div><div className="creative-mascot" aria-hidden="true"><img src={voice ? '/illustrations/world-voz-v54.png' : '/illustrations/world-orofacial-v54.png'} alt=""/><span>{voice ? '🎵' : '✨'}</span></div></header>
      <div className="creative-intro"><h3>¡Elige tu aventura!</h3><p>Juega a tu ritmo y vuelve cuando quieras.</p></div><div className="creative-grid">{games[world].map(item => <button className="creative-card" type="button" key={item.id} onClick={() => open(item)}><span className="creative-card-art" aria-hidden="true">{item.icon}</span><strong>{item.title}</strong><span>{item.description}</span><b>¡Jugar! →</b></button>)}</div>
      <details className="creative-family"><summary>Para la familia</summary><p>Estas actividades son lúdicas y no evalúan la voz, los movimientos ni el desarrollo. Acompañen al niño sin forzar gestos ni la voz; pueden parar en cualquier momento. Las actividades registran su finalización, sin grabar audio ni usar cámara.</p><button type="button" onClick={legacy}>Abrir niveles asignados</button></details></> : done ? <div className="creative-panel creative-celebration"><span className="creative-big" aria-hidden="true">🌟</span><h2>¡Qué linda aventura!</h2><p>Gracias por jugar a tu manera.</p><div className="creative-stars" aria-label="Tres estrellas">⭐⭐⭐</div><p role="status">{practice.state === 'saving' ? 'Guardando tu aventura…' : practice.state === 'saved' ? 'Aventura guardada.' : practice.state === 'error' ? 'No se pudo guardar la aventura.' : ''}</p>{practice.state === 'error' && <button type="button" className="creative-secondary" onClick={() => void practice.retry()}>Reintentar guardado</button>}<div className="creative-actions"><button className="creative-secondary" type="button" onClick={() => open(game)}><RotateCcw size={18}/> Jugar otra vez</button><button className="creative-primary" type="button" onClick={() => open(null)}>Más juegos</button></div></div> : current && <div className="creative-panel"><div className="creative-progress"><span>{game.title}</span><span>Ronda {round + 1} de {game.rounds.length}</span></div><div className="creative-progress-track"><span style={{ width: `${(round + 1) / game.rounds.length * 100}%` }}/></div><div className="creative-stars" aria-label={`${round} rondas completadas`}>{game.rounds.map((_, i) => <Star key={i} fill={i < round ? 'currentColor' : 'none'}/>)}</div><div className="creative-big" aria-hidden="true">{current.picture}</div><h2>{current.prompt}</h2><button type="button" className="creative-listen" onClick={() => speakForChild(current.prompt)}><Volume2 size={20}/> Escuchar de nuevo</button>{current.options ? <><div className="creative-options">{current.options.map(option => <button type="button" key={option} onClick={() => choose(option)} disabled={feedback.startsWith('¡Muy bien')}>{option}</button>)}</div><p className="creative-feedback" role="status">{feedback}</p>{feedback.startsWith('¡Muy bien') && <button type="button" className="creative-primary" onClick={next}>Continuar →</button>}</> : <><p className="creative-hint">No hay respuestas equivocadas. Cuando estés listo, continúa.</p><button type="button" className="creative-primary" onClick={next}>¡Listo, continuar! →</button></>}</div>}
  </section>;
}
