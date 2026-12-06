import type { AsistenteRole, Tema } from '../domain/asistente.types.js';
import { GeminiClient } from '../infrastructure/gemini.client.js';
import { contieneDatosSensibles, filtrarRespuesta, RESPUESTA_PRIVACIDAD, RESPUESTA_SEGURA } from './asistente.policy.js';
import { promptPara } from './asistente.prompts.js';
import { respuestaPorReglas } from './asistente.rules.js';

// El único contenido que puede llegar al proveedor se construye en el servidor.
// La pregunta libre se conserva para las reglas locales, pero nunca se reenvía.
const GEMINI_PROMPT_BY_TOPIC: Record<Tema, string> = {
  agenda: 'Explica cómo encontrar la agenda general en AshaKids y qué información de navegación ofrece.',
  citas: 'Explica, de forma general, cómo consultar citas y encontrar la opción para solicitar una cita en AshaKids.',
  reportes: 'Explica cómo encontrar los reportes disponibles en AshaKids. No interpretes resultados ni describas casos.',
  actividades: 'Explica cómo explorar las actividades generales de Mundo ASHA en AshaKids.',
  especialistas: 'Explica dónde consultar el directorio de especialistas en AshaKids.',
  mensajes: 'Explica cómo abrir el Centro de Mensajes y contactar al profesional asignado en AshaKids.',
  plan: 'Explica dónde encontrar el plan en AshaKids y recomienda consultar al profesional sobre sus objetivos.',
  pagos: 'Orienta de forma general sobre dónde pedir información de pagos y costos de AshaKids, sin inventar políticas.',
  cuenta: 'Explica dónde encontrar las opciones generales de cuenta y perfil en AshaKids.',
  general: 'Describe brevemente qué es AshaKids y cómo ayuda a organizar el acompañamiento de lenguaje.',
};

export async function responder(pregunta: string, role: AsistenteRole, tema?: Tema, client = new GeminiClient()): Promise<{ respuesta: string; origen: 'reglas' | 'ia' }> {
  const fallback = () => ({ respuesta: respuestaPorReglas(pregunta, role, tema), origen: 'reglas' as const });
  if (contieneDatosSensibles(pregunta)) return { respuesta: RESPUESTA_PRIVACIDAD, origen: 'reglas' };
  // El texto libre siempre recibe orientación local; solo una intención aprobada
  // permite llamar a Gemini y el payload nunca incorpora la entrada del usuario.
  const userText = tema ? GEMINI_PROMPT_BY_TOPIC[tema] : undefined;
  if (!userText) return fallback();
  try {
    const result = await client.generate({ systemInstruction: promptPara(role), userText, maxOutputTokens: 400 });
    if (!result.ok) return fallback();
    if (contieneDatosSensibles(result.text)) return { respuesta: RESPUESTA_SEGURA, origen: 'reglas' };
    return { respuesta: filtrarRespuesta(result.text, role), origen: 'ia' };
  } catch { return fallback(); }
}
