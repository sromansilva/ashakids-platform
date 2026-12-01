import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eraser, Lightbulb, Paintbrush, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { TraceActivityId } from '../mi-mundo-activities';
import { speakForChild } from '@/modules/padre/presentation/Sessions/speakForChild';
import './trace-activity.css';

type TraceRound = { title: string; instruction: string; path: string; extra?: string; start?: [number, number]; end?: [number, number]; figure?: 'rainbow' | 'house' | 'butterfly' };

const activities: Record<TraceActivityId, { title: string; intro: string; rounds: TraceRound[] }> = {
  'trazos-magicos': {
    title: 'Trazos Mágicos',
    intro: 'Sigue los puntitos a tu manera. Cada trazo cuenta.',
    rounds: [
      { title: 'La letra A', instruction: 'Dibuja la letra A uniendo los puntitos.', path: 'M450 115 L240 485', extra: 'M450 115 L660 485 M326 335 L574 335', start: [450, 115] },
      { title: 'Un círculo', instruction: 'Recorre los puntitos hasta volver al inicio.', path: 'M450 110 C635 110 740 220 740 300 C740 385 625 490 450 490 C275 490 160 385 160 300 C160 215 275 110 450 110 Z', start: [450, 110] },
      { title: 'Una onda', instruction: 'Mueve tu mano por esta onda luminosa.', path: 'M140 310 C225 115 315 115 400 310 S575 505 660 310 S810 115 850 250', start: [140, 310] },
    ],
  },
  'sigue-los-trazos': {
    title: 'Sigue los Trazos',
    intro: 'Explora cinco caminos: recto, curvo, en onda, espiral y zigzag.',
    rounds: [
      { title: 'Camino recto', instruction: 'Desliza el dedo desde la estrella hasta la meta.', path: 'M155 300 L745 300', start: [155, 300], end: [745, 300] },
      { title: 'Camino curvo', instruction: 'Acompaña la curva hasta el otro lado.', path: 'M150 430 C175 120 360 110 450 300 S720 500 750 170', start: [150, 430], end: [750, 170] },
      { title: 'Camino ondulado', instruction: 'Sigue las subidas y bajadas de la onda.', path: 'M120 300 C195 125 270 125 345 300 S495 475 570 300 S720 125 795 300', start: [120, 300], end: [795, 300] },
      { title: 'Camino en espiral', instruction: 'Da una vuelta tranquila por la espiral.', path: 'M450 300 C450 235 520 235 520 300 C520 385 380 385 380 300 C380 195 555 195 555 300 C555 435 345 435 345 300 C345 145 590 145 590 300', start: [450, 300], end: [590, 300] },
      { title: 'Camino zigzag', instruction: 'Visita cada punta del camino, sin apuro.', path: 'M140 420 L260 180 L380 420 L500 180 L620 420 L760 180', start: [140, 420], end: [760, 180] },
    ],
  },
  'dibuja-y-completa': {
    title: 'Dibuja y Completa',
    intro: 'Elige colores y agrega los detalles que imagines. Este dibujo es tuyo.',
    rounds: [
      { title: 'Un arcoíris', instruction: 'Completa el cielo con tus propios colores.', path: 'M220 420 C250 210 365 150 450 150 C555 150 650 235 680 420', figure: 'rainbow' },
      { title: 'Una casita', instruction: 'Añade ventanas, una puerta o lo que quieras.', path: 'M250 330 L450 165 L650 330 L650 485 L250 485 Z', figure: 'house' },
      { title: 'Una mariposa', instruction: 'Dibuja las alas y decóralas a tu gusto.', path: 'M450 210 C340 95 210 170 265 310 C300 390 375 365 450 300 C525 365 600 390 635 310 C690 170 560 95 450 210 Z', figure: 'butterfly' },
    ],
  },
};

const colors = [{ value: '#7348FA', name: 'violeta' }, { value: '#10B7D6', name: 'turquesa' }, { value: '#F15AAC', name: 'rosa' }, { value: '#FF9C30', name: 'naranja' }, { value: '#32B878', name: 'verde' }];
const viewBox = { width: 900, height: 600 };
type Point = { x: number; y: number };

export function TraceActivity({ activityId, onBack }: { activityId: TraceActivityId; onBack: () => void }) {
  const activity = activities[activityId];
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>('intro');
  const [roundIndex, setRoundIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [color, setColor] = useState(colors[0].value);
  const [erase, setErase] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const finishedRef = useRef<HTMLHeadingElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const travelledRef = useRef(0);
  const progressRef = useRef(0);
  const keyboardPointRef = useRef<Point | null>(null);
  const round = activity.rounds[roundIndex];
  const isFollow = activityId === 'sigue-los-trazos';
  const isDraw = activityId === 'dibuja-y-completa';

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    travelledRef.current = 0;
    lastPointRef.current = null;
    keyboardPointRef.current = null;
    progressRef.current = 0;
    setHasInk(false);
    setProgress(0);
    setFeedback('');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    clearCanvas();
    setHint(false);
    setErase(false);
  }, [phase, roundIndex, clearCanvas]);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (phase === 'playing') canvasRef.current?.focus({ preventScroll: true });
    if (phase === 'done') finishedRef.current?.focus({ preventScroll: true });
  }, [phase, roundIndex]);

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const announce = (text: string) => {
    if (soundOn) speakForChild(text);
  };

  const pointFromPointer = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
      y: (event.clientY - bounds.top) * (canvas.height / bounds.height),
    };
  };

  const updatePathProgress = (point: Point, width: number, height: number) => {
    if (!isFollow || !pathRef.current) return;
    const path = pathRef.current;
    const length = path.getTotalLength();
    const x = point.x / width * viewBox.width;
    const y = point.y / height * viewBox.height;
    let nearest = { distance: Number.POSITIVE_INFINITY, along: 0 };
    for (let index = 0; index <= 100; index += 1) {
      const along = length * index / 100;
      const sample = path.getPointAtLength(along);
      const distance = Math.hypot(x - sample.x, y - sample.y);
      if (distance < nearest.distance) nearest = { distance, along };
    }
    if (nearest.distance < 95) {
      const nextProgress = Math.max(progressRef.current, Math.round(nearest.along / Math.max(length, 1) * 100));
      progressRef.current = nextProgress;
      setProgress(nextProgress);
    }
  };

  const startDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromPointer(event);
    keyboardPointRef.current = null;
    const context = event.currentTarget.getContext('2d');
    if (!context) return;
    drawingRef.current = true;
    lastPointRef.current = point;
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = erase ? 34 : 13;
    context.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    context.strokeStyle = color;
    context.fillStyle = color;
    context.arc(point.x, point.y, context.lineWidth / 2, 0, Math.PI * 2);
    context.fill();
    setHasInk(true);
  };

  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    event.preventDefault();
    const point = pointFromPointer(event);
    const context = event.currentTarget.getContext('2d');
    if (!context) return;
    const previous = lastPointRef.current;
    if (previous) {
      const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
      travelledRef.current += distance;
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = erase ? 34 : 13;
      context.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
      context.strokeStyle = color;
      context.stroke();
      if (!erase) updatePathProgress(point, event.currentTarget.width, event.currentTarget.height);
    }
    lastPointRef.current = point;
    if (!erase) setHasInk(true);
  };

  const stopDrawing = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    if (isFollow && progressRef.current >= 78) {
      setFeedback('¡Llegaste al final del camino!');
      announce('¡Llegaste al final del camino! ¡Buen recorrido!');
    } else if (!isFollow && travelledRef.current > 24) {
      setFeedback(isDraw ? '¡Qué bonito va quedando! Puedes seguir dibujando o terminar cuando quieras.' : '¡Tu trazo ya empezó a brillar!');
      if (!isDraw) announce('¡Tu trazo ya empezó a brillar!');
    } else if (isFollow) {
      setFeedback('Puedes continuar desde cualquier parte del camino. Tómate tu tiempo.');
    }
  };

  const begin = () => {
    setRoundIndex(0);
    setPhase('playing');
    setFeedback('');
    announce(`${activity.title}. ${activity.rounds[0].instruction}`);
  };

  const next = () => {
    if (roundIndex < activity.rounds.length - 1) {
      setRoundIndex((current) => current + 1);
      setFeedback('');
      return;
    }
    setPhase('done');
    setFeedback('¡Qué bien exploraste! Puedes volver a jugar cuando quieras.');
    announce('¡Qué bien exploraste! Puedes volver a jugar cuando quieras.');
  };

  const repeat = () => announce(`${activity.title}. ${round.instruction}`);

  const showHint = () => {
    setHint(true);
    setFeedback(isFollow ? 'Mira cómo el camino brilla hasta la meta.' : 'Los puntitos te acompañan. Puedes ir a tu ritmo.');
    if (isFollow) announce('Mira cómo el camino brilla hasta la meta.');
  };

  const updateCanvasColor = (nextColor: string) => {
    setColor(nextColor);
    setErase(false);
  };

  const drawWithKeyboard = (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
    const directions: Record<string, Point> = {
      ArrowUp: { x: 0, y: -28 }, ArrowDown: { x: 0, y: 28 }, ArrowLeft: { x: -28, y: 0 }, ArrowRight: { x: 28, y: 0 },
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const canvas = event.currentTarget;
    const context = canvas.getContext('2d');
    if (!context) return;
    const previous = keyboardPointRef.current ?? { x: canvas.width / 2, y: canvas.height / 2 };
    const point = { x: Math.max(10, Math.min(canvas.width - 10, previous.x + direction.x)), y: Math.max(10, Math.min(canvas.height - 10, previous.y + direction.y)) };
    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 18;
    context.globalCompositeOperation = 'source-over';
    context.strokeStyle = color;
    context.stroke();
    keyboardPointRef.current = point;
    setHasInk(true);
    updatePathProgress(point, canvas.width, canvas.height);
  };

  return (
    <section className={`mw-trace-app mw-trace-app--${activityId}`} aria-labelledby="mw-trace-title">
      <header className="mw-trace-header">
        <button type="button" className="mw-back-button" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" /> Mi Mundo</button>
        <div><span className="mw-trace-kicker">Un juego para explorar a tu ritmo</span><h1 ref={titleRef} tabIndex={-1} id="mw-trace-title">{activity.title}</h1></div>
        <button type="button" className="mw-sound-button" onClick={() => { const nextSound = !soundOn; setSoundOn(nextSound); if (!nextSound && 'speechSynthesis' in window) window.speechSynthesis.cancel(); }} aria-pressed={soundOn} aria-label={soundOn ? 'Desactivar instrucciones habladas' : 'Activar instrucciones habladas'}>
          {soundOn ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}<span>{soundOn ? 'Sonido activado' : 'Sonido desactivado'}</span>
        </button>
      </header>

      {phase === 'intro' && (
        <div className="mw-trace-welcome">
          <div className="mw-trace-mascot"><img src="/illustrations/optimized/ashi-head-v1-640-65615645fa.webp" alt="" /><Sparkles size={22} aria-hidden="true" /></div>
          <div className="mw-trace-welcome-copy"><p className="mw-trace-eyebrow">¡Hola, explorador!</p><h2>¿Listo para dibujar?</h2><p>{activity.intro} Puedes escuchar la indicación o leerla en pantalla.</p>
            <ul>{activity.rounds.map((item) => <li key={item.title}><span aria-hidden="true">✓</span>{item.title}</li>)}</ul>
            <div className="mw-trace-welcome-actions"><button type="button" className="mw-trace-primary" onClick={begin}><Sparkles size={20} aria-hidden="true" /> Comenzar</button><button type="button" className="mw-trace-secondary" onClick={() => announce(`${activity.title}. ${activity.rounds[0].instruction}`)}><Volume2 size={18} aria-hidden="true" /> Escuchar instrucciones</button></div>
          </div>
        </div>
      )}

      {phase === 'playing' && (
        <div className="mw-trace-play">
          <div className="mw-trace-toolbar">
            <div className="mw-trace-round"><span>Actividad {roundIndex + 1} de {activity.rounds.length}</span><strong>{round.title}</strong></div>
            <p className="mw-trace-instruction">{round.instruction}</p>
            <div className="mw-trace-tools">
              <button type="button" onClick={repeat} aria-label="Repetir la instrucción"><Volume2 size={19} aria-hidden="true" /><span>Repetir</span></button>
              <button type="button" onClick={showHint} aria-pressed={hint}><Lightbulb size={19} aria-hidden="true" /><span>Pista</span></button>
              <button type="button" onClick={clearCanvas}><RotateCcw size={19} aria-hidden="true" /><span>Borrar</span></button>
            </div>
          </div>
          <div className={`mw-trace-board mw-trace-board--${activityId}`}>
            <svg className="mw-trace-guide" viewBox="0 0 900 600" role="img" aria-label={isDraw ? `Dibujo incompleto: ${round.title}` : `Camino punteado: ${round.title}`}>
              {isDraw ? <FigureGuide figure={round.figure ?? 'rainbow'} path={round.path} /> : <>
                <path ref={pathRef} className={`mw-trace-guide-path${hint ? ' is-hinted' : ''}`} d={round.path} />
                {round.extra && <path className="mw-trace-guide-path" d={round.extra} />}
                {isFollow && <path className="mw-trace-progress-path" d={round.path} pathLength="100" style={{ strokeDashoffset: `${100 - progress}` }} />}
                {!isFollow && round.start && <circle className="mw-trace-start-mark" cx={round.start[0]} cy={round.start[1]} r="18" />}
              </>}
              {isFollow && round.start && round.end && <><circle className="mw-trace-start-mark" cx={round.start[0]} cy={round.start[1]} r="17" /><circle className="mw-trace-end-mark" cx={round.end[0]} cy={round.end[1]} r="23" /><path className="mw-trace-end-star" d={`M${round.end[0]} ${round.end[1] - 11}v22M${round.end[0] - 11} ${round.end[1]}h22`} /></>}
              {isDraw && <path className="mw-trace-draw-outline" d={round.path} />}
            </svg>
            <canvas ref={canvasRef} width={viewBox.width} height={viewBox.height} className="mw-trace-canvas" role="application" tabIndex={0} onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} onKeyDown={drawWithKeyboard} aria-label="Área para dibujar con el dedo, el mouse, un lápiz digital o las flechas del teclado" aria-describedby="mw-trace-keyboard-help" />
            <p id="mw-trace-keyboard-help" className="mw-sr-only">Pulsa las flechas para dibujar con el teclado. Usa Tab para llegar a los botones y avanzar.</p>
            {isDraw && <div className="mw-draw-palette" role="group" aria-label="Elige un color para dibujar">{colors.map((item) => <button type="button" key={item.value} style={{ backgroundColor: item.value }} aria-label={`Usar color ${item.name}`} aria-pressed={color === item.value && !erase} onClick={() => updateCanvasColor(item.value)} />)}<button type="button" className={`mw-eraser${erase ? ' is-active' : ''}`} aria-label="Usar borrador" aria-pressed={erase} onClick={() => setErase((current) => !current)}><Eraser size={19} aria-hidden="true" /></button></div>}
          </div>
          <div className="mw-trace-footer">
            <div className="mw-trace-progress" aria-label={`Actividad ${roundIndex + 1} de ${activity.rounds.length}`}>
              {activity.rounds.map((item, index) => <span key={item.title} className={index < roundIndex ? 'is-complete' : index === roundIndex ? 'is-current' : ''} />)}
              {isFollow && <span className="mw-path-progress-label" aria-live="polite">{progress}% del camino</span>}
            </div>
            <p className="mw-trace-feedback" aria-live="polite">{feedback || (isDraw ? 'Prueba tus colores y herramientas.' : isFollow ? 'Avanza por el camino a tu ritmo; no hay respuestas incorrectas.' : 'Los puntitos son una guía: cada trazo se ve diferente.')}</p>
            {isFollow ? <>
              <button type="button" className="mw-trace-next" onClick={next} disabled={progress < 78} aria-disabled={progress < 78}>
                {roundIndex === activity.rounds.length - 1 ? 'Terminar' : 'Siguiente'} <ArrowRight size={19} aria-hidden="true" />
              </button>
              {progress < 78 && <span className="mw-follow-hint">Sigue el camino o usa una pista para encontrar el final.</span>}
            </> : isDraw ? <>
              <button type="button" className="mw-trace-next" onClick={next} disabled={!hasInk}>
                {roundIndex === activity.rounds.length - 1 ? 'Ver final' : 'Siguiente dibujo'} <ArrowRight size={19} aria-hidden="true" />
              </button>
              <button type="button" className="mw-trace-finish" onClick={() => { setPhase('done'); announce('¡Qué bien exploraste! Puedes volver a jugar cuando quieras.'); }} disabled={!hasInk}>Terminé mi dibujo</button>
            </> : <button type="button" className="mw-trace-next" onClick={next} disabled={!hasInk}>
              {roundIndex === activity.rounds.length - 1 ? 'Terminar' : 'Siguiente'} <ArrowRight size={19} aria-hidden="true" />
            </button>}
          </div>
          {isDraw && <div className="mw-trace-brush-label"><Paintbrush size={15} aria-hidden="true" /> Elige un color y completa el dibujo a tu manera</div>}
        </div>
      )}

      {phase === 'done' && (
        <div className="mw-trace-finished" role="status">
          <div className="mw-finish-stars" aria-hidden="true"><Sparkles /><Sparkles /><CheckCircle2 /></div>
          <p className="mw-trace-eyebrow">¡Misión cumplida!</p><h2 ref={finishedRef} tabIndex={-1}>¡Gracias por dibujar conmigo!</h2><p>Cada persona crea trazos distintos. Lo importante es disfrutar y explorar.</p>
          <div className="mw-trace-finished-actions"><button type="button" className="mw-trace-primary" onClick={begin}><RotateCcw size={19} aria-hidden="true" /> Jugar otra vez</button><button type="button" className="mw-trace-secondary" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" /> Volver a Mi Mundo</button></div>
        </div>
      )}
    </section>
  );
}

function FigureGuide({ figure, path }: { figure: NonNullable<TraceRound['figure']>; path: string }) {
  return <g className={`mw-figure-guide mw-figure-guide--${figure}`}>
    {figure === 'rainbow' && <><path d="M220 420C250 210 365 150 450 150C555 150 650 235 680 420" /><path d="M276 420C300 265 380 210 450 210C530 210 600 275 625 420" /><circle cx="720" cy="165" r="58" /><path d="M700 95v-28M755 125l22-21M785 168h30" /></>}
    {figure === 'house' && <><path d="M250 330 450 165 650 330v155H250z" /><path d="M385 485V365h92v120" /><path d="M290 350V280" /></>}
    {figure === 'butterfly' && <><path d="M450 210C340 95 210 170 265 310c35 80 110 55 185-10 75 65 150 90 185 10 55-140-75-215-185-100z" /><path d="M450 210v220M440 210l-50-55M460 210l50-55" /></>}
    <path className="mw-figure-dotted" d={path} />
  </g>;
}
