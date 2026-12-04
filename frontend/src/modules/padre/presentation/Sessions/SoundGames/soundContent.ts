export type AnimalId = 'cow' | 'cat' | 'dog' | 'chick';
export interface SoundAnimal { id: AnimalId; name: string; image: string; audio: string; voice: string; color: string }
export const animals: SoundAnimal[] = [
  { id: 'cow', name: 'Vaca', voice: '¡Muuu!', color: 'var(--color-violet-100)', image: '/sounds/animals/cow-v112.webp', audio: '/sounds/animals/cow.mp3' },
  { id: 'cat', name: 'Gato', voice: '¡Miau!', color: 'var(--color-orange-100)', image: '/sounds/animals/cat-v112.webp', audio: '/sounds/animals/cat.mp3' },
  { id: 'dog', name: 'Perro', voice: '¡Guau!', color: 'var(--color-teal-100)', image: '/sounds/animals/dog-v112.webp', audio: '/sounds/animals/dog.mp3' },
  { id: 'chick', name: 'Pollito', voice: '¡Pío, pío!', color: 'var(--color-warn-soft)', image: '/sounds/animals/chick-v112.webp', audio: '/sounds/animals/chick.mp3' },
];
export const animalById = (id: AnimalId) => animals.find(animal => animal.id === id)!;
export const soundLevels = [
  { title: 'Toca y descubre', instruction: '¡Toca un animal y escucha!', description: 'Cuatro amigos tienen algo que contarte.', action: 'Explorar', icon: 'touch', image: '/sounds/games/explore-v103.webp' },
  { title: '¿Quién está sonando?', instruction: 'Escucha… ¿quién es?', description: 'Abre bien tus oídos y encuentra a tu amigo.', action: 'Escuchar', icon: 'listen', image: '/sounds/games/identify-v103.webp' },
  { title: 'Mis primeras dos parejas', instruction: 'Escucha una ficha y toca su animal.', description: 'Dos sonidos, dos amigos. Un paso pequeño para empezar.', action: 'Unir dos parejas', icon: 'match', image: '/sounds/games/pairs-two-v103.webp' },
  { title: 'El reto de tres parejas', instruction: 'Escucha una ficha y toca su animal.', description: 'Descubre tres parejas nuevas en cada uno de cuatro niveles.', action: 'Unir tres parejas', icon: 'match', image: '/sounds/games/pairs-three-v103.webp' },
] as const;
export function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function identificationRounds() {
  const answers = shuffled(animals).slice(0, 5);
  while (answers.length < 5) {
    const previous = answers[answers.length - 1];
    const unseen = animals.filter(animal => !answers.some(answer => answer.id === animal.id));
    const candidates = (unseen.length ? unseen : animals).filter(animal => animal.id !== previous?.id);
    answers.push(shuffled(candidates.length ? candidates : animals)[0]);
  }
  return answers.map(answer => {
    const distractor = shuffled(animals.filter(animal => animal.id !== answer.id))[0];
    return { answer: answer.id, options: shuffled([answer, distractor]) };
  });
}
