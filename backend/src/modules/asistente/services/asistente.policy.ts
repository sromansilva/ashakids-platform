import type { AsistenteRole } from '../domain/asistente.types.js';

export const RESPUESTA_SEGURA = 'Puedo ayudarte a usar AshaKids. Para preguntas sobre la salud o el progreso, consulta con el terapeuta.';
export function sanitizarPregunta(texto: string): string {
  return texto
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[correo oculto]')
    .replace(/(?:https?:\/\/|www\.)[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|pe|org|net|edu|gob)(?:\/[^\s]*)?/gi, '[enlace oculto]')
    .replace(/(?<!\d)(?:\+?\d[\d ()-]{6,}\d)(?!\d)/g, '[número oculto]');
}
// No se envía texto que parezca contener información clínica individual.
export function contieneDatosClinicos(texto: string): boolean {
  return /\b(diagn[oó]stic\w*|trastorno\w*|s[ií]ntoma\w*|paciente\w*|expediente\w*|fon[eé]tic\w*|transcripci[oó]n|evaluaci[oó]n|tratamiento|pronunciaci[oó]n|progreso|evoluci[oó]n|historia cl[ií]nica|mi hij[oa]|medicaci[oó]n)\b/i.test(texto);
}
export function filtrarRespuesta(texto: string, role: AsistenteRole): string {
  const limpia = texto.trim();
  if (!limpia || /(?:https?:\/\/|www\.|meet\.google\.com|<[^>]+>)/i.test(limpia)) return RESPUESTA_SEGURA;
  if (role === 'PADRE' && /diagn[oó]stic|trastorn|puntaj|porcentaje\s+de\s+acierto|\b\d+(?:[.,]\d+)?\s*%|precisi[oó]n|indicador(?:es)? fon[eé]tic/i.test(limpia)) return RESPUESTA_SEGURA;
  return limpia.length > 1200 ? `${limpia.slice(0, 1199).trimEnd()}…` : limpia;
}
