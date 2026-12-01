import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SoundWorld } from '@/modules/padre/presentation/Sessions/SoundGames/SoundWorld';
import { DemoWorldPlayer } from '@/modules/padre/presentation/Sessions/DemoWorldPlayer';
import { animals, identificationRounds, soundLevels } from '@/modules/padre/presentation/Sessions/SoundGames/soundContent';
import { SoundTutorialScene } from '@/modules/padre/presentation/Sessions/SoundGames/SoundTutorialScene';
import { soundGames, type SoundGameId } from '@/modules/padre/presentation/Sessions/SoundGames/soundGames';
import type { SoundAudio } from '@/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';

let player: HTMLAudioElement;
beforeEach(() => {
  vi.stubGlobal('Audio', function (source?: string) { player = document.createElement('audio'); if (source) player.src = source; return player; });
});
async function mount(level = 1) {
  const back = vi.fn(), legacy = vi.fn();
  const view = render(<SoundWorld back={back} legacy={legacy}/>);
  await openFamilyCatalog();
  fireEvent.click(screen.getByRole('button', { name: `Jugar ${soundLevels[level - 1].title}` }));
  await waitFor(() => expect(screen.getByRole('region', { name: new RegExp(`Tutorial: ${soundLevels[level - 1].title}`) })).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: '¡Vamos a jugar!' }));
  return { ...view, back };
}
function openZone(name = 'El Jardín de los Sonidos') {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`Abrir ${name}`) }));
}
async function openFamilyCatalog() {
  openZone();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Jugar Toca y descubre' })).toBeEnabled());
}
async function endSound() { await act(async () => { fireEvent.playing(player); fireEvent.ended(player); }); }
const currentAnimal = () => animals.find(a => player.src.endsWith(a.audio))!;
function firePointer(target: Element, type: string, values: Record<string, string | number>) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  fireEvent(target, event);
}

it('guía cada juego con voz completa y una escena de práctica propia', async () => {
  render(<SoundWorld back={vi.fn()} legacy={vi.fn()}/>);
  await openFamilyCatalog();
  fireEvent.click(screen.getByRole('button', { name: 'Jugar Toca y descubre' }));
  await waitFor(() => expect(screen.getByRole('region', { name: 'Tutorial: Toca y descubre' })).toBeInTheDocument());
  expect(screen.getByRole('region', { name: 'Tutorial: Toca y descubre' })).toBeInTheDocument();
  expect(player.src).toContain('/sounds/voice/v108/');
  expect(screen.getByText('¡Explora, toca y escucha todos los sonidos!')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Repetir instrucciones' }));
  expect(player.src).toContain('/sounds/voice/v108/');
  fireEvent.click(screen.getByRole('button', { name: 'Tocar a la vaca para escucharla' }));
  expect(player.src).toContain('/cow.mp3');
  await endSound();
  fireEvent.click(screen.getByRole('button', { name: '¡Vamos a jugar!' }));
  expect(screen.getByRole('button', { name: /Repetir instrucciones/ })).toBeInTheDocument();
});

it('crea cinco rondas con dos opciones aleatorias y evita respuestas consecutivas repetidas', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(.37);
  try {
    for (let attempt = 0; attempt < 40; attempt++) {
      const rounds = identificationRounds();
      expect(rounds).toHaveLength(5);
      expect(new Set(rounds.slice(0, animals.length).map(round => round.answer)).size).toBe(animals.length);
      rounds.forEach((round, index) => {
        expect(round.options).toHaveLength(2);
        expect(new Set(round.options.map(animal => animal.id)).size).toBe(2);
        expect(round.options.some(animal => animal.id === round.answer)).toBe(true);
        if (index > 0) expect(round.answer).not.toBe(rounds[index - 1].answer);
      });
    }
  } finally {
    random.mockRestore();
  }
});

it.each(soundGames.map(game => [game.id, game.title] as const))('presenta una mecánica interactiva para %s (%s)', gameId => {
  const audio = { play: vi.fn(async () => true), active: null, muted: false } as unknown as SoundAudio;
  render(<SoundTutorialScene gameId={gameId as SoundGameId} audio={audio}/>);
  expect(screen.getByTestId('sound-tutorial-scene')).toHaveClass(`sound-tutorial-demo-${gameId}`);
  expect(screen.getAllByText(/Toca|Escucha|Pulsa|Mira|Voltea/).length).toBeGreaterThan(0);
  if (gameId === 'sequence') expect(screen.getByRole('list', { name: 'Vagones del tren de sonidos' })).toBeInTheDocument();
  if (gameId === 'pairs2' || gameId === 'pairs3') expect(screen.getByLabelText('Fichas con sonido')).toBeInTheDocument();
  if (gameId === 'memory') expect(screen.getAllByRole('button', { name: /Voltear ficha/ })).toHaveLength(4);
});

it('presenta tres zonas y conecta cada una con sus tres aventuras', () => {
  render(<SoundWorld back={vi.fn()} legacy={vi.fn()}/>);
  const zones = [
    { name: 'El Jardín de los Sonidos', adventures: ['Toca y descubre', '¿Quién está sonando?', 'El reto de tres parejas'] },
    { name: 'La Estación Musical', adventures: ['¿Suenan igual?', 'El tren de sonidos', 'Uno, dos… ¡a escuchar!'] },
    { name: 'El Bosque de los Ecos', adventures: ['Parejas que se escuchan', 'El sonido que falta', 'El intruso del coro'] },
  ];
  expect(screen.getAllByRole('button', { name: /^Abrir / })).toHaveLength(3);
  for (const zone of zones) {
    openZone(zone.name);
    const menuName = zone.name === 'El Jardín de los Sonidos' ? 'Aventuras del jardín' : zone.name === 'La Estación Musical' ? 'Aventuras musicales' : 'Aventuras del Bosque de los Ecos';
    const menu = screen.getByLabelText(menuName);
    expect(within(menu).getAllByRole('button')).toHaveLength(3);
    for (const title of zone.adventures) {
      expect(within(menu).getByRole('button', { name: `Jugar ${title}` })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Volver al mapa' }));
  }
});

it('presenta la Estación Musical y conecta sus controles con las aventuras existentes', async () => {
  render(<SoundWorld back={vi.fn()} legacy={vi.fn()}/>);
  openZone('La Estación Musical');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Jugar ¿Suenan igual?' })).toBeEnabled());

  expect(screen.getByRole('heading', { name: /La Estación Musical/ })).toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'Aventuras de la estación completadas' })).toHaveAttribute('aria-valuemax', '3');
  expect(screen.getByRole('button', { name: 'Silenciar' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Escuchar voz de ASHA' })).toBeEnabled();
  expect(screen.getByRole('button', { name: /Primeros pasos/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Un poquito más/ })).toBeInTheDocument();
  for (const title of ['¿Suenan igual?', 'El tren de sonidos', 'Uno, dos… ¡a escuchar!']) {
    expect(screen.getByRole('button', { name: `Jugar ${title}` })).toBeInTheDocument();
  }

  fireEvent.click(screen.getByRole('button', { name: 'Escuchar voz de ASHA' }));
  expect(player.src).toContain('/sounds/voice/v108/');
  fireEvent.click(screen.getByRole('button', { name: /Primeros pasos/ }));
  expect(screen.getByRole('button', { name: /Primeros pasos/ })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(screen.getByRole('button', { name: 'Jugar El tren de sonidos' }));
  await waitFor(() => expect(screen.getByRole('region', { name: 'Tutorial: El tren de sonidos' })).toBeInTheDocument());
});

it('permite practicar una unión, llenar el tren y encontrar una pareja de memoria', async () => {
  const audio = { play: vi.fn(async () => true), active: null, muted: false, loading: false } as unknown as SoundAudio;
  const pairing = render(<SoundTutorialScene gameId="pairs2" audio={audio}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Ficha 1' }));
  await waitFor(() => expect(screen.getByText(/Ahora toca a/)).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Vaca' })).toBeDisabled());
  pairing.unmount();

  const onTrainComplete = vi.fn();
  const train = render(<SoundTutorialScene gameId="sequence" audio={audio} onComplete={onTrainComplete}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Escuchar el tren' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Volver a escuchar el tren' })).toBeEnabled());
  expect(audio.play).toHaveBeenLastCalledWith('dog');
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 2' }));
  expect(screen.getByRole('button', { name: 'Vaca' })).toBeEnabled();
  expect(screen.getByText(/Ese amigo va en otro vagón/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 1' }));
  expect(screen.getByRole('button', { name: 'Vagón 1: Vaca' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Volver a escuchar el tren' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Gato' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Gato' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Perro' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 3' }));
  expect(onTrainComplete).toHaveBeenCalledTimes(1);
  train.unmount();

  const memory = render(<SoundTutorialScene gameId="memory" audio={audio}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Voltear ficha 1' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Ficha 1: Vaca' })).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Voltear ficha 3' }));
  await waitFor(() => expect(screen.getByText('¡Son pareja! Busca otra.')).toBeInTheDocument());
  memory.unmount();
});

it('cuenta audios terminados, permite repetir y limpia audio al salir', async () => {
  const view = await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  expect(player.src).toContain('/cow.mp3');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Gato' })); // Cancels cow.
  await endSound();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  for (const name of ['Vaca', 'Perro', 'Pollito']) { fireEvent.click(screen.getByRole('button', { name })); await endSound(); }
  expect(screen.getByRole('heading', { name: '¡Ya conoces sus sonidos!' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Vaca' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Otra vez' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  const pause = vi.spyOn(player, 'pause');
  fireEvent.click(screen.getByRole('button', { name: 'Volver a los juegos' }));
  expect(screen.getByRole('button', { name: 'Jugar Toca y descubre' })).toHaveFocus();
  expect(player.getAttribute('src')).toBeNull(); expect(pause).toHaveBeenCalled();
  view.unmount(); expect(fetch).not.toHaveBeenCalled();
});

it('un error o el silencio no completa actividades y se puede reintentar', async () => {
  const view = await mount();
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  await act(async () => { fireEvent.error(player); });
  expect(screen.getByRole('alert')).toHaveTextContent('reintentar');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Silenciar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Activa el sonido');
  fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' })); await endSound();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  const pause = vi.spyOn(player, 'pause'); view.unmount(); expect(pause).toHaveBeenCalled();
});

it('identifica cinco sonidos aleatorios, reintenta sin penalización y avanza automáticamente al acertar', async () => {
  await mount(2);
  for (let round = 0; round < 5; round++) {
    const choices = document.querySelectorAll<HTMLButtonElement>('.sound-identify-card');
    expect(choices).toHaveLength(2);
    fireEvent.click(choices[0]); expect(screen.getByText('Primero escucha el sonido.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(round));
    fireEvent.click(screen.getByRole('button', { name: 'Escuchar sonido' }));
    const answer = currentAnimal(); await endSound();
    const wrong = [...choices].find(choice => choice.getAttribute('aria-label') !== answer.name)!;
    fireEvent.click(wrong); expect(screen.getByText('Casi… prueba con el otro amigo.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(round));
    fireEvent.click(screen.getByRole('button', { name: answer.name }));
    expect(screen.getByText('¡Sí! ¡Encontraste al amigo que sonó!')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(round + 1));
    if (round < 4) await waitFor(() => expect(screen.getByText(`Nivel ${round + 2} de 5`)).toBeInTheDocument(), { timeout: 1500 });
  }
  await waitFor(() => expect(screen.getByRole('heading', { name: '¡Qué buenos oídos!' })).toBeInTheDocument(), { timeout: 1500 });
  expect(screen.getAllByLabelText('Juego completado')).toHaveLength(1);
  expect(document.querySelectorAll('.sound-identify-celebration-stars svg')).toHaveLength(5);
  fireEvent.click(screen.getByRole('button', { name: 'Volver a jugar' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

it.each([2, 3] as const)('relaciona %i parejas en su propio juego y reinicia sin cambiar de dificultad', async count => {
  await mount(count === 2 ? 3 : 4);
  const totalLevels = count === 3 ? 4 : 1;
  const seenAnimalCombos = new Set<string>();
  for (let level = 0; level < totalLevels; level++) {
    const tokens = within(screen.getByLabelText('Fichas de sonido')).getAllByRole('button');
    expect(tokens).toHaveLength(count);
    if (count === 3) {
      const animalsInLevel = [...document.querySelectorAll<HTMLElement>('[data-sound-animal]')].map(card => card.dataset.soundAnimal!).sort();
      const combo = animalsInLevel.join(',');
      expect(animalsInLevel).toHaveLength(3);
      expect(seenAnimalCombos.has(combo)).toBe(false);
      seenAnimalCombos.add(combo);
    }
    for (let index = 0; index < count; index++) {
      fireEvent.click(tokens[index]); const answer = currentAnimal(); await endSound();
      const target = screen.getByRole('button', { name: `Relacionar con ${answer.name}` });
      if (index === 0) {
        const wrong = [...document.querySelectorAll<HTMLButtonElement>('.sound-animal')].find(b => b !== target && !b.disabled)!;
        fireEvent.click(wrong);
        expect(screen.getByText(count === 3 ? '¡Inténtalo otra vez!' : 'Casi… Busca otra.')).toBeInTheDocument();
        fireEvent.click(tokens[index]); await endSound();
      }
      fireEvent.click(target);
      if (index < count - 1) {
        if (count === 2) expect(target).toBeDisabled();
        expect(tokens[index]).toBeDisabled();
      }
    }
    if (count === 3 && level < totalLevels - 1) {
      expect(document.querySelector('.sound-pairs3-round-count')).toHaveTextContent(`Nivel ${level + 1} de ${totalLevels}`);
      fireEvent.click(screen.getByRole('button', { name: /Siguiente nivel/ }));
      expect(document.querySelector('.sound-pairs3-progress > strong')).toHaveTextContent(`Nivel ${level + 2} de ${totalLevels}`);
    }
  }
  expect(screen.getByRole('heading', { name: count === 3 ? '¡Qué buenos oídos!' : '¡Cada sonido encontró su lugar!' })).toBeInTheDocument();
  if (count === 2) expect(screen.queryByLabelText('Fichas de sonido')).not.toBeInTheDocument();
  expect(seenAnimalCombos.size).toBe(count === 3 ? 4 : 0);
  if (count === 3) expect(document.querySelectorAll('.sound-pairs3-celebration-stars svg.lucide-star')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button', { name: count === 3 ? '¡Jugar otra vez!' : 'Otra vez' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  expect(within(screen.getByLabelText('Fichas de sonido')).getAllByRole('button')).toHaveLength(count);
});

it('permite arrastrar con tacto una ficha escuchada hasta su animal', async () => {
  await mount(3);
  const token = within(screen.getByLabelText('Fichas de sonido')).getAllByRole('button')[0];
  fireEvent.click(token);
  const answer = currentAnimal(); await endSound();
  const target = screen.getByRole('button', { name: `Relacionar con ${answer.name}` });
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ left: 40, right: 100, top: 0, bottom: 80, width: 60, height: 80, x: 40, y: 0, toJSON: () => ({}) } as DOMRect);
  const pointer = { pointerId: 7, pointerType: 'touch', clientX: 0, clientY: 0 };
  firePointer(token, 'pointerdown', pointer);
  firePointer(token, 'pointermove', { ...pointer, clientX: 60, clientY: 40 });
  firePointer(token, 'pointerup', { ...pointer, clientX: 60, clientY: 40 });
  expect(target).toBeDisabled();
  expect(screen.getByText('¡Una pareja más!')).toBeInTheDocument();
});

it('evita completar por clics rápidos, al silenciar, reiniciar o desmontar', async () => {
  const view = await mount(2);
  fireEvent.click(screen.getByRole('button', { name: 'Escuchar sonido' }));
  const correct = currentAnimal();
  fireEvent.click(screen.getByRole('button', { name: correct.name }));
  expect(screen.getByText('Primero escucha el sonido.')).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Silenciar sonido' }));
  await act(async () => { fireEvent.ended(player); });
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.click(screen.getByRole('button', { name: 'Activar sonido' }));
  view.unmount(); expect(player.getAttribute('src')).toBeNull();
});

it('muestra un fallo de imagen legible y mantiene el control utilizable', async () => {
  await mount();
  const card = screen.getByRole('button', { name: 'Gato' });
  fireEvent.error(card.querySelector('img')!);
  await waitFor(() => expect(within(card).getByText('Imagen no disponible: Gato')).toBeInTheDocument());
  fireEvent.click(card); await endSound();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
});

it('mantiene las aventuras del jardín independientes, vuelve al menú y restaura foco', async () => {
  render(<SoundWorld back={vi.fn()} legacy={vi.fn()}/>);
  expect(screen.getAllByRole('button', { name: /^Abrir / })).toHaveLength(3);
  openZone();
  const menu = screen.getByLabelText('Aventuras del jardín');
  expect(within(menu).getAllByRole('button')).toHaveLength(3);
  fireEvent.click(screen.getByRole('button', { name: 'Jugar Toca y descubre' }));
  await waitFor(() => expect(screen.getByRole('region', { name: 'Tutorial: Toca y descubre' })).toBeInTheDocument());
  expect(screen.queryByLabelText('Aventuras del jardín')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '¡Vamos a jugar!' }));
  for (const animal of animals) {
    fireEvent.click(screen.getByRole('button', { name: animal.name })); await endSound();
  }
  fireEvent.click(screen.getByRole('button', { name: 'Elegir otro juego' }));
  expect(screen.getByRole('button', { name: 'Jugar Toca y descubre' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Volver al mapa' }));
  expect(screen.getByRole('progressbar', { name: 'Aventuras completadas en esta visita' })).toHaveAttribute('aria-valuenow', '1');
  openZone();
  fireEvent.click(screen.getByRole('button', { name: 'Jugar El reto de tres parejas' }));
  await waitFor(() => expect(screen.getByRole('region', { name: 'Tutorial: El reto de tres parejas' })).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: '¡Vamos a jugar!' }));
  expect(within(screen.getByLabelText('Fichas de sonido')).getAllByRole('button')).toHaveLength(3);
  fireEvent.click(screen.getByRole('button', { name: 'Volver a los juegos' }));
  expect(screen.getByRole('button', { name: 'Jugar El reto de tres parejas' })).toHaveFocus();
  expect(fetch).not.toHaveBeenCalled();
});

it('abre la Isla Mágica desde su recomendación y resalta el nivel del fonema priorizado', () => {
  const world = {
    id: 'HABLA',
    version: 'basica-1',
    name: 'Taller de los Sonidos',
    description: 'Práctica de escucha.',
    levels: [
      { number: 4, title: 'Encuentra /rr/', prompt: '¿Qué palabra empieza con /rr/?', choices: ['Risa', 'Mesa'], sequence: false, fonema_objetivo: '/rr/' },
      { number: 5, title: 'Encuentra /r/', prompt: '¿Qué palabra tiene /r/?', choices: ['Caracol', 'Silla'], sequence: false, fonema_objetivo: '/r/' },
    ],
    asignado: true,
    recomendado_esta_semana: true,
    fonemas_recomendados: ['/r/'],
    frecuencia_semanal: 2,
    completados: [],
    intentos: 0,
    medalla: false,
  } as const;

  render(<DemoWorldPlayer world={world} patientId={1} onSaved={vi.fn()} back={vi.fn()} />);
  expect(screen.getByRole('complementary', { name: 'Práctica sugerida para /r/' })).toHaveTextContent('/r/');
  fireEvent.click(screen.getByRole('button', { name: 'Abrir niveles recomendados' }));
  expect(screen.getByRole('button', { name: 'Jugar nivel 5 recomendado para /r/' })).toBeInTheDocument();
  expect(screen.getByText('Recomendado esta semana · /r/')).toBeInTheDocument();
});

