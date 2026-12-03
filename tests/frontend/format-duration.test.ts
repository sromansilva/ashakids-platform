import { describe, expect, it } from 'vitest';
import { formatDuration } from '@/shared/domain/formatDuration';

describe('formatDuration', () => {
  it('formatea minutos y horas', () => {
    expect(formatDuration(3)).toBe('3 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(194)).toBe('3 h 14 min');
  });
  it('marca duraciones vacías o no confiables', () => {
    expect(formatDuration(null)).toBe('Sin duración registrada');
    expect(formatDuration(0)).toBe('Sin duración registrada');
    expect(formatDuration(12460)).toBe('Duración no registrada correctamente');
  });
});
