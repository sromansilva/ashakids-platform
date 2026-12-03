import type { WorldArea } from '@/modules/clinica/domain/clinical';

export const worldArt: Record<WorldArea, { image: string; color: string; soft: string; label: string }> = {
  HABLA: { image: 'habla', color: 'var(--color-orange-600)', soft: 'var(--color-orange-100)', label: 'Sonidos' },
  LENGUAJE: { image: 'lenguaje', color: 'var(--color-violet-600)', soft: 'var(--color-violet-100)', label: 'Palabras' },
  FLUIDEZ: { image: 'fluidez', color: 'var(--color-ok-ink)', soft: 'var(--color-ok-soft)', label: 'Ritmo' },
  VOZ: { image: 'voz', color: 'var(--color-teal-600)', soft: 'var(--color-teal-50)', label: 'Voz' },
  OROFACIAL: { image: 'orofacial', color: 'var(--color-pink-world)', soft: 'var(--color-pink-world-soft)', label: 'Gestos' },
};
