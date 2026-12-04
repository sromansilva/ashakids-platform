import { apiClient } from "@/core/api/client";
import type {
  PreguntaAsistentePayload,
  RespuestaAsistente,
} from "@/shared/domain/asistente";

export const asistenteService = {
  enviarPregunta: (
    payload: PreguntaAsistentePayload,
    signal?: AbortSignal,
  ): Promise<RespuestaAsistente> => {
    const body: PreguntaAsistentePayload = payload.tema
      ? { pregunta: payload.pregunta, tema: payload.tema }
      : { pregunta: payload.pregunta };

    return apiClient.post<RespuestaAsistente>(
      "/asistente/mensajes",
      body,
      signal ? { signal } : undefined,
    );
  },
};
