import type { AsistenteRole } from '../domain/asistente.types.js';

export const RESPUESTA_SEGURA = 'Puedo ayudarte a usar AshaKids. Para preguntas sobre la salud o el progreso, consulta con el terapeuta.';
export const RESPUESTA_PRIVACIDAD = 'Por privacidad, Ashi solo responde preguntas generales. No incluyas nombres, datos de contacto o identificación ni detalles clínicos de un niño.';

const CORREO_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const ENLACE_RE = /(?:https?:\/\/|www\.)[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|pe|org|net|edu|gob)(?:\/[^\s]*)?/i;
const TELEFONO_RE = /(?<!\d)(?:\+?\d[\d ()-]{6,}\d)(?!\d)/;
const IDENTIFICADOR_RE = /\b(?:dni|documento(?: de identidad)?|c[eé]dula|c[oó]digo de usuario|n[uú]mero de usuario)\s*(?:n(?:ro|u?m(?:ero)?)?\.?\s*)?(?:[:#-]\s*)?[a-z0-9-]{5,}\b/i;
const REFERENCIA_PERSONAL_RE = /\b(?:mi|mis|nuestro|nuestra)\s+(?:hij[oa]s?|niñ[oa]s?|paciente(?:s)?|pequeñ[oa]s?)\b/i;
const NOMBRE_DECLARADO_RE = /\b(?:se llama|me llamo|su nombre es|mi nombre es|nombre completo)\s*[:,-]?\s*[\p{L}][\p{L}'-]{1,}(?:\s+[\p{L}][\p{L}'-]{1,})?/iu;

export function sanitizarPregunta(texto: string): string {
  return texto
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[correo oculto]')
    .replace(/(?:https?:\/\/|www\.)[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|pe|org|net|edu|gob)(?:\/[^\s]*)?/gi, '[enlace oculto]')
    .replace(/(?<!\d)(?:\+?\d[\d ()-]{6,}\d)(?!\d)/g, '[número oculto]');
}
// Se bloquean términos clínicos para evitar que información sobre un caso llegue al proveedor.
export function contieneDatosClinicos(texto: string): boolean {
  return /\b(diagn[oó]stic\w*|trastorno\w*|s[ií]ntoma\w*|paciente\w*|expediente\w*|fon[eé]tic\w*|transcripci[oó]n|evaluaci[oó]n|tratamiento|pronunciaci[oó]n|pronunci\w*|progreso|evoluci[oó]n|historia cl[ií]nica|medicaci[oó]n|tartamude\w*|no habla|habla tard[ií]a|dificultad(?:es)? para hablar|se traba al hablar)\b/i.test(texto);
}

export function contieneDatosPersonales(texto: string): boolean {
  return CORREO_RE.test(texto)
    || ENLACE_RE.test(texto)
    || TELEFONO_RE.test(texto)
    || IDENTIFICADOR_RE.test(texto)
    || /\b\d{8,}\b/.test(texto)
    || REFERENCIA_PERSONAL_RE.test(texto)
    || NOMBRE_DECLARADO_RE.test(texto);
}

export function contieneDatosSensibles(texto: string): boolean {
  return contieneDatosPersonales(texto) || contieneDatosClinicos(texto);
}
export function filtrarRespuesta(texto: string, role: AsistenteRole): string {
  const limpia = texto.trim();
  if (!limpia || /(?:https?:\/\/|www\.|meet\.google\.com|<[^>]+>)/i.test(limpia)) return RESPUESTA_SEGURA;
  if (role === 'PADRE' && /diagn[oó]stic|trastorn|puntaj|porcentaje\s+de\s+acierto|\b\d+(?:[.,]\d+)?\s*%|precisi[oó]n|indicador(?:es)? fon[eé]tic/i.test(limpia)) return RESPUESTA_SEGURA;
  return limpia.length > 1200 ? `${limpia.slice(0, 1199).trimEnd()}…` : limpia;
}
