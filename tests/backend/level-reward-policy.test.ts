import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateLevelAttemptExperience,
  hasCompletedRequiredLevels,
  isLevelCompletedRow,
  recordFirstLevelCompletion,
  resolveWorldMedalDate,
} from '../../backend/src/modules/juegos/level-reward-policy.ts';

test('calculateLevelAttemptExperience otorga 50 XP en primer acierto y 10 XP en fallo previo', () => {
  assert.equal(calculateLevelAttemptExperience({ correct: true, alreadyCompleted: false }), 50);
  assert.equal(calculateLevelAttemptExperience({ correct: false, alreadyCompleted: false }), 10);
});

test('calculateLevelAttemptExperience otorga 0 XP en cualquier intento posterior a completar el nivel', () => {
  assert.equal(calculateLevelAttemptExperience({ correct: true, alreadyCompleted: true }), 0);
  assert.equal(calculateLevelAttemptExperience({ correct: false, alreadyCompleted: true }), 0);
});

test('isLevelCompletedRow identifica completación por puntaje >= 100 o estrellas >= 3', () => {
  assert.equal(isLevelCompletedRow({ puntaje: 100, estrellas_obtenidas: 0 }), true);
  assert.equal(isLevelCompletedRow({ puntaje: 0, estrellas_obtenidas: 3 }), true);
  assert.equal(isLevelCompletedRow({ puntaje: 0, estrellas_obtenidas: 0 }), false);
});

test('resolveWorldMedalDate mantiene fija la fecha de la primera completación del mundo', () => {
  const firstCompletions = new Map<number, string | Date>();

  recordFirstLevelCompletion(firstCompletions, 1, '2026-01-01T10:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 2, '2026-01-02T10:00:00.000Z');
  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2, 3]), null);

  recordFirstLevelCompletion(firstCompletions, 3, '2026-01-03T15:30:00.000Z');
  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2, 3]), '2026-01-03T15:30:00.000Z');

  // Repetición posterior de un nivel ya completado no debe alterar la fecha de medalla
  recordFirstLevelCompletion(firstCompletions, 1, '2026-01-10T12:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 3, '2026-01-11T12:00:00.000Z');
  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2, 3]), '2026-01-03T15:30:00.000Z');
});

test('resolveWorldMedalDate y hasCompletedRequiredLevels no aceptan un nivel extra en lugar de uno requerido', () => {
  const firstCompletions = new Map<number, string | Date>();

  recordFirstLevelCompletion(firstCompletions, 1, '2026-01-01T10:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 2, '2026-01-02T10:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 99, '2026-01-04T10:00:00.000Z');

  assert.equal(hasCompletedRequiredLevels(firstCompletions, [1, 2, 3]), false);
  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2, 3]), null);

  recordFirstLevelCompletion(firstCompletions, 3, '2026-01-05T10:00:00.000Z');
  assert.equal(hasCompletedRequiredLevels(firstCompletions, [1, 2, 3]), true);
  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2, 3]), '2026-01-05T10:00:00.000Z');
});

test('recordFirstLevelCompletion conserva la fecha más temprana incluso si llegan filas desordenadas', () => {
  const firstCompletions = new Map<number, string | Date>();

  recordFirstLevelCompletion(firstCompletions, 1, '2026-01-05T10:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 1, '2026-01-01T10:00:00.000Z');
  recordFirstLevelCompletion(firstCompletions, 2, '2026-01-02T10:00:00.000Z');

  assert.equal(resolveWorldMedalDate(firstCompletions, [1, 2]), '2026-01-02T10:00:00.000Z');
});
