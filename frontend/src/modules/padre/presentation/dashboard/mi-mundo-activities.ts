import type { WorldArea } from '@/modules/clinica/domain/clinical';

export type TraceActivityId = 'trazos-magicos' | 'sigue-los-trazos' | 'dibuja-y-completa';

export type MiMundoActivity = {
  id: string;
  name: string;
  category: 'Habla y articulación' | 'Comprensión y expresión' | 'Fluidez' | 'Voz y habla' | 'Motricidad orofacial';
  row: 1;
  image: { kind: 'file'; src: string };
  world: WorldArea;
};

const file = (src: string): MiMundoActivity['image'] => ({ kind: 'file', src });

/** The five clinical worlds shown in the Mi Mundo family catalogue. */
export const MI_MUNDO_WORLDS: MiMundoActivity[] = [
  { id: 'taller-sonidos', name: 'Taller de los Sonidos', category: 'Habla y articulación', row: 1, world: 'HABLA', image: file('/illustrations/optimized/world-habla-v54-640-7077559296.webp') },
  { id: 'isla-palabras', name: 'La Isla de las Palabras', category: 'Comprensión y expresión', row: 1, world: 'LENGUAJE', image: file('/illustrations/optimized/world-lenguaje-v54-640-6f46efcc02.webp') },
  { id: 'ritmo-palabras', name: 'Ritmo de las Palabras', category: 'Fluidez', row: 1, world: 'FLUIDEZ', image: file('/illustrations/optimized/world-fluidez-v54-640-b44769ba04.webp') },
  { id: 'estudio-voz', name: 'El Estudio de la Voz', category: 'Voz y habla', row: 1, world: 'VOZ', image: file('/illustrations/optimized/world-voz-v54-640-54efd359d2.webp') },
  { id: 'laboratorio-gestos', name: 'Laboratorio de los Gestos', category: 'Motricidad orofacial', row: 1, world: 'OROFACIAL', image: file('/illustrations/optimized/world-orofacial-v54-640-32062e7d41.webp') },
];
