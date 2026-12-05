import { ApiError } from "@/core/api/client";
import { Btn } from "./Btn";

const NETWORK_MESSAGE = "No hay conexión con el servidor. Intenta nuevamente; no se ha confirmado ninguna operación.";
const SERVER_MESSAGE = "No pudimos completar la solicitud por un problema del servidor. Inténtalo de nuevo más tarde.";
const FALLBACK_MESSAGE = "No se pudo completar la solicitud. Inténtalo nuevamente.";
const RAW_HTTP_ERROR = /^Error HTTP\s+(\d{3})\b(?::\s*.*)?$/i;
const NETWORK_ERROR = /\b(?:failed to fetch|fetch failed|networkerror|network error|network request failed|load failed|offline|socket hang up)\b/i;
const NETWORK_ERROR_CODE = /\b(?:ECONN[A-Z]+|EAI_AGAIN|ENOTFOUND|ETIMEDOUT)\b/i;
const SERVER_STATUS_TEXT = /^(?:internal server error|bad gateway|service unavailable|gateway timeout)$/i;

function isNetworkError(message: string): boolean {
  return NETWORK_ERROR.test(message) || NETWORK_ERROR_CODE.test(message);
}

function getFeedbackMessage(error: unknown): string {
  const rawMessage = error instanceof Error ? error.message.trim() : "";

  if (isNetworkError(rawMessage)) return NETWORK_MESSAGE;
  const rawHttpError = rawMessage.match(RAW_HTTP_ERROR);
  if (rawHttpError) return Number(rawHttpError[1]) >= 500 ? SERVER_MESSAGE : FALLBACK_MESSAGE;
  if (SERVER_STATUS_TEXT.test(rawMessage)) return SERVER_MESSAGE;
  if (rawMessage) return rawMessage;

  if (error instanceof ApiError && error.status === 0) return NETWORK_MESSAGE;
  if (error instanceof ApiError && error.status >= 500) return SERVER_MESSAGE;
  return FALLBACK_MESSAGE;
}

export function RemoteFeedback({ pending, error, retry }: { pending?: boolean; error?: unknown; retry?: () => void }) {
  if (pending) return <p role="status" className="py-3 text-sm font-medium text-ink-3">Cargando datos…</p>;
  if (!error) return null;
  const message = getFeedbackMessage(error);
  return <div role="alert" className="my-3 p-3 rounded-2xl bg-danger-soft text-danger-ink text-sm"><p>{message}</p>{retry && <Btn variant="outline" size="sm" onClick={retry}>Reintentar</Btn>}</div>;
}
