export type TemaAsistente =
  | "agenda"
  | "citas"
  | "reportes"
  | "actividades"
  | "especialistas"
  | "mensajes"
  | "plan"
  | "pagos"
  | "cuenta"
  | "general";

export type OrigenRespuestaAsistente = "ia" | "reglas";

export interface PreguntaAsistentePayload {
  pregunta: string;
  tema?: TemaAsistente;
}

export interface RespuestaAsistente {
  respuesta: string;
  origen: OrigenRespuestaAsistente;
}

export interface MensajeAsistente {
  id: string;
  from: "ashi" | "user";
  text: string;
  time: string;
  origen?: OrigenRespuestaAsistente;
}

export interface ChipAsistente {
  label: string;
  prompt: string;
  tema: TemaAsistente;
}

export interface ErrorAsistente {
  message: string;
  isRateLimit: boolean;
  retryPayload: PreguntaAsistentePayload;
}
