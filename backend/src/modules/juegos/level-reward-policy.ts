export interface LevelRewardAttemptInput {
  correct: boolean;
  alreadyCompleted: boolean;
}

export interface LevelCompletionRow {
  puntaje?: number | string | null;
  estrellas_obtenidas?: number | string | null;
}

export function isLevelCompletedRow(row: LevelCompletionRow): boolean {
  return Number(row.puntaje ?? 0) >= 100 || Number(row.estrellas_obtenidas ?? 0) >= 3;
}

export function calculateLevelAttemptExperience({
  correct,
  alreadyCompleted,
}: LevelRewardAttemptInput): number {
  if (alreadyCompleted) {
    return 0;
  }
  return correct ? 50 : 10;
}

export function recordFirstLevelCompletion(
  firstCompletions: Map<number, string | Date>,
  levelNumber: number,
  completedAt: string | Date | null | undefined,
): void {
  if (!completedAt) {
    return;
  }
  const candidateTime = new Date(completedAt).getTime();
  if (Number.isNaN(candidateTime)) {
    return;
  }
  const existing = firstCompletions.get(levelNumber);
  if (!existing) {
    firstCompletions.set(levelNumber, completedAt);
    return;
  }
  const existingTime = new Date(existing).getTime();
  if (Number.isNaN(existingTime) || candidateTime < existingTime) {
    firstCompletions.set(levelNumber, completedAt);
  }
}

export function hasCompletedRequiredLevels(
  firstCompletions: Map<number, string | Date>,
  requiredLevelNumbers: readonly number[],
): boolean {
  return (
    requiredLevelNumbers.length > 0 &&
    requiredLevelNumbers.every((levelNumber) => firstCompletions.has(levelNumber))
  );
}

export function resolveWorldMedalDate(
  firstCompletions: Map<number, string | Date>,
  requiredLevelNumbers: readonly number[],
): string | null {
  if (!hasCompletedRequiredLevels(firstCompletions, requiredLevelNumbers)) {
    return null;
  }
  let maxTime = -Infinity;
  for (const levelNumber of requiredLevelNumbers) {
    const completedAt = firstCompletions.get(levelNumber);
    if (!completedAt) {
      return null;
    }
    const time = new Date(completedAt).getTime();
    if (!Number.isNaN(time) && time > maxTime) {
      maxTime = time;
    }
  }
  return maxTime === -Infinity ? null : new Date(maxTime).toISOString();
}
