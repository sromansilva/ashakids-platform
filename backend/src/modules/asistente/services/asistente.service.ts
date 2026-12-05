import type { AsistenteRole, Tema } from '../domain/asistente.types.js';
import { GeminiClient } from '../infrastructure/gemini.client.js';
import { contieneDatosSensibles, filtrarRespuesta, RESPUESTA_PRIVACIDAD, sanitizarPregunta } from './asistente.policy.js';
import { promptPara } from './asistente.prompts.js';
import { respuestaPorReglas } from './asistente.rules.js';

export async function responder(pregunta: string, role: AsistenteRole, tema?: Tema, client = new GeminiClient()): Promise<{ respuesta: string; origen: 'reglas' | 'ia' }> {
  const fallback = () => ({ respuesta: respuestaPorReglas(pregunta, role, tema), origen: 'reglas' as const });
  if (contieneDatosSensibles(pregunta)) return { respuesta: RESPUESTA_PRIVACIDAD, origen: 'reglas' };
  try {
    const result = await client.generate({ systemInstruction: promptPara(role), userText: sanitizarPregunta(pregunta), maxOutputTokens: 400 });
    if (!result.ok) return fallback();
    return { respuesta: filtrarRespuesta(result.text, role), origen: 'ia' };
  } catch { return fallback(); }
}
