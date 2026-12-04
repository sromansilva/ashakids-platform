import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WordWorld } from '@/modules/padre/presentation/Sessions/WordGames/WordWorld';
import { MemoryGame, OppositesGame, RhymeGame, TreasureGame } from '@/modules/padre/presentation/Sessions/WordGames/DiscoveryGames';
import { CountGame, PositionsGame, SortGame } from '@/modules/padre/presentation/Sessions/WordGames/MovementGames';
import { SentenceGame, SyllableGame } from '@/modules/padre/presentation/Sessions/WordGames/PuzzleGames';
import { StoryGame } from '@/modules/padre/presentation/Sessions/WordGames/StoryGame';
import type { WordPlayMode } from '@/modules/padre/presentation/Sessions/WordGames/wordContent';
import type { WordSpeech } from '@/modules/padre/presentation/Sessions/WordGames/WordParts';

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(.999);
  vi.stubGlobal('speechSynthesis', { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [] });
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; lang = ''; rate = 1; pitch = 1; onerror = null; constructor(text: string) { this.text = text; } });
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const modes: WordPlayMode[] = ['gentle', 'challenge'];
const mockSpeech = (): WordSpeech => ({ speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' });
const advance = () => click(screen.queryByRole('button', { name: 'Continuar' }) ? 'Continuar' : 'Terminar juego');

it('conserva el catálogo familiar, bienvenida, restauración de foco y limpieza de voz', () => {
  const view = render(<WordWorld back={vi.fn()} legacy={vi.fn()} patientId={1} />);
  fireEvent.click(screen.getByText('Para la familia'));
  click('Explorar los 11 juegos en familia');
  expect(screen.getAllByRole('button', { name: /^Jugar / })).toHaveLength(11);
  click('Jugar El tesoro de palabras');
  click('Escucha la pista y elige el tesoro');
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  click('¡Vamos a jugar!');
  click(/Volver/);
  expect(screen.getByRole('button', { name: 'Jugar El tesoro de palabras' })).toHaveFocus();
  expect(screen.getAllByRole('button', { name: /^Jugar / })).toHaveLength(11);
  view.unmount();
  expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

it('enlaza cualquier fonema recomendado con el Laberinto y solo muestra el enlace si hay foco clínico', () => {
  const openLabyrinth = vi.fn();
  const view = render(<WordWorld back={vi.fn()} legacy={vi.fn()} patientId={1} focusedPhonemes={['/rr/']} focusedWordLevels={[{ wordId: 'dog', phoneme: '/rr/', level: 4 }]} openLabyrinth={openLabyrinth} />);
  expect(screen.queryByRole('button', { name: 'Ir al Laberinto de Trabalenguas recomendado' })).not.toBeInTheDocument();
  expect(openLabyrinth).not.toHaveBeenCalled();
  view.rerender(<WordWorld back={vi.fn()} legacy={vi.fn()} patientId={1} focusedPhonemes={['/s/']} focusedWordLevels={[{ wordId: 'sun', phoneme: '/s/', level: 11 }]} openLabyrinth={openLabyrinth} />);
  expect(screen.getByText(/aparecerán palabras como Sol/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Ir al Laberinto de Trabalenguas recomendado' })).not.toBeInTheDocument();
  expect(openLabyrinth).not.toHaveBeenCalled();
  view.rerender(<WordWorld back={vi.fn()} legacy={vi.fn()} patientId={1} focusedPhonemes={[]} focusedWordLevels={[]} openLabyrinth={openLabyrinth} />);
  expect(screen.queryByRole('button', { name: 'Ir al Laberinto de Trabalenguas recomendado' })).not.toBeInTheDocument();
});

it.each(modes)('vocabulario %s: pistas, errores sin premio y tres tesoros', mode => {
  const finish = vi.fn();
  render(<TreasureGame speech={mockSpeech()} finish={finish} mode={mode} />);
  expect(document.querySelectorAll('.word-choice-grid button')).toHaveLength(mode === 'gentle' ? 2 : 3);
  click('Perro'); expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  click('Perro'); expect(screen.getByRole('note')).toHaveTextContent('bigotes');
  for (const name of ['Gato', 'Barco', 'Flor']) { click(name); advance(); }
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('memoria %s: estudio previo, desacierto visible, pistas y parejas completas', mode => {
  const finish = vi.fn();
  render(<MemoryGame speech={mockSpeech()} finish={finish} mode={mode} />);
  const pairs = mode === 'gentle' ? 2 : 4;
  expect(document.querySelectorAll('.word-memory img')).toHaveLength(pairs * 2);
  expect(screen.getByRole('button', { name: 'Gato, carta 1' })).toBeDisabled();
  click('Ya las vi'); expect(screen.getByRole('button', { name: 'Descubrir carta 1' })).toBeEnabled();
  click('Descubrir carta 1'); click('Descubrir carta 2');
  expect(screen.getByRole('status')).toHaveTextContent('son diferentes');
  expect(screen.queryByRole('button', { name: 'Terminar juego' })).not.toBeInTheDocument();
  click('Volver a intentar');
  click('Mirar otra vez'); expect(document.querySelectorAll('.word-memory img')).toHaveLength(pairs * 2);
  click('Ya las vi');
  for (let i = 1; i <= pairs; i++) { click(`Descubrir carta ${i}`); click(`Descubrir carta ${i + pairs}`); }
  click('Terminar juego'); expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('clasificación %s: un dibujo por turno, cesta incorrecta, drop y familias completas', mode => {
  const finish = vi.fn();
  render(<SortGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('Cesta de frutas'); expect(screen.getByRole('status')).toHaveTextContent('familia');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  fireEvent.drop(screen.getByRole('button', { name: 'Cesta de animales' }), { dataTransfer: { getData: () => 'cat' } });
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  const categories = ['animales', 'frutas', 'frutas', ...(mode === 'challenge' ? ['transportes', 'transportes'] : [])];
  for (const category of categories) click(`Cesta de ${category}`);
  click('Terminar juego'); expect(finish).toHaveBeenCalledOnce();
});

const storySteps = [
  ['Plantamos la semilla', 'Regamos con agua', 'Crece una flor'],
  ['Guardamos los juguetes', 'Leemos un cuento', 'Nos acostamos'],
  ['Lavamos la manzana', 'La ponemos en la cesta', 'Compartimos la merienda'],
];
it.each(modes)('historias %s: exige una secuencia lógica, corrige el último paso y narra', mode => {
  const finish = vi.fn();
  render(<StoryGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('Crece una flor'); click('Plantamos la semilla'); click('Regamos con agua'); click('Comprobar historia');
  expect(screen.queryByRole('button', { name: 'Terminar juego' })).not.toBeInTheDocument();
  for (let i = 0; i < 3; i++) click('Quitar último paso');
  for (const steps of storySteps.slice(0, mode === 'gentle' ? 1 : 3)) {
    for (const step of steps) click(step);
    click('Comprobar historia'); click('Escuchar mi historia'); advance();
  }
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('opuestos %s: una pareja cada vez y explicación de los contrarios', mode => {
  const finish = vi.fn();
  render(<OppositesGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('Grande'); expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  for (const answer of ['Pequeño', 'Noche', 'Abajo']) { click(answer); advance(); }
  expect(finish).toHaveBeenCalledOnce();
});

it('sílabas con palmadas: escucha por partes, cuenta sin leer, corrige y termina', () => {
  const finish = vi.fn();
  render(<SyllableGame speech={mockSpeech()} finish={finish} mode="gentle" />);
  click('Escuchar por partes'); click('Comprobar palmadas');
  expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  for (const count of [2, 2, 3]) {
    for (let i = 0; i < count + 1; i++) click('Dar una palmada');
    click('Quitar una palmada');
    expect(screen.getByLabelText(`${count} palmadas`)).toBeInTheDocument();
    click('Comprobar palmadas'); advance();
  }
  expect(finish).toHaveBeenCalledOnce();
});

it('sílabas con más piezas: no acepta un orden incorrecto y permite quitar sólo la última', () => {
  const finish = vi.fn();
  render(<SyllableGame speech={mockSpeech()} finish={finish} mode="challenge" />);
  click('to'); click('ga'); click('Comprobar palabra');
  expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  click('Quitar último trocito'); click('Quitar último trocito');
  for (const parts of [['ga', 'to'], ['ca', 'sa'], ['pe', 'lo', 'ta']]) {
    for (const part of parts) click(part);
    click('Comprobar palabra'); advance();
  }
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('merienda %s: correspondencia uno a uno, quitar extras y tres cantidades', mode => {
  const finish = vi.fn();
  render(<CountGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('¡La merienda está lista!'); expect(screen.getByRole('status')).toHaveTextContent('platos vacíos');
  for (const count of (mode === 'gentle' ? [2, 3, 4] : [3, 4, 5])) {
    expect(screen.getByLabelText(`Mesa para ${count} amigos`)).toBeInTheDocument();
    for (let i = 0; i < count + 1; i++) click('Añadir una fruta');
    click('Quitar una fruta');
    expect(screen.getByLabelText(`Cesta con ${count} frutas`)).toBeInTheDocument();
    click('¡La merienda está lista!'); advance();
  }
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('posiciones %s: modelo visual de ayuda, no premia error y admite toque/drop', mode => {
  const finish = vi.fn();
  render(<PositionsGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('Colocar encima'); expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  click('Dame una pista'); expect(screen.getByLabelText('Ejemplo: dentro de la caja')).toBeInTheDocument();
  click('Colocar dentro'); advance();
  fireEvent.drop(screen.getByRole('button', { name: 'Colocar encima' }), { dataTransfer: { getData: () => 'bird' } });
  advance(); click('Colocar debajo'); advance();
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('rimas %s: escuchar opciones, confirmar selección y aprender finales distintos', mode => {
  const finish = vi.fn();
  render(<RhymeGame speech={mockSpeech()} finish={finish} mode={mode} />);
  expect(screen.getByRole('button', { name: '¡Estas riman!' })).toBeDisabled();
  click('Escuchar Zapato'); click('Elegir Zapato');
  expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  for (const answer of ['Zapato', 'Caracol', 'Tambor']) { click(`Elegir ${answer}`); click('¡Estas riman!'); advance(); }
  expect(finish).toHaveBeenCalledOnce();
});

it.each(modes)('frases %s: pictogramas, orden semántico y vagones corregibles', mode => {
  const finish = vi.fn();
  render(<SentenceGame speech={mockSpeech()} finish={finish} mode={mode} />);
  click('duerme'); click('El gato'); click('en casa'); click('Comprobar frase');
  expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  for (let i = 0; i < 3; i++) click('Quitar último vagón');
  for (const parts of [['El gato', 'duerme', 'en casa'], ['El pájaro', 'vuela', 'por el cielo'], ['El conejo', 'come', 'zanahoria']]) {
    for (const part of parts) click(part);
    click('Comprobar frase'); click('Escuchar mi frase'); advance();
  }
  expect(finish).toHaveBeenCalledOnce();
});

it('recupera imágenes fallidas y reproduce la narración sin voz del sistema', () => {
  const view = render(<WordWorld back={vi.fn()} legacy={vi.fn()} patientId={1} />);
  fireEvent.error(document.querySelector<HTMLImageElement>('.island-card img')!);
  expect(screen.getByText(/imagen no disponible/)).toBeInTheDocument();
  vi.stubGlobal('speechSynthesis', undefined);
  click('Escuchar voz de ASHA');
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  view.unmount(); expect(fetch).not.toHaveBeenCalled();
});
