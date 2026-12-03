/** Duración legible para sesiones. Las sesiones que quedaron abiertas (> 8 h) se muestran como dato no confiable. */
export const MAX_DURACION_CONFIABLE_MIN = 8 * 60;

export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return 'Sin duración registrada';
  const total = Math.round(minutes);
  if (total > MAX_DURACION_CONFIABLE_MIN) return 'Duración no registrada correctamente';
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
