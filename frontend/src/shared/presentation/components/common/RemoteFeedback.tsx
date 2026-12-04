import { ApiError } from "@/core/api/client";
import { Btn } from "./Btn";
export function RemoteFeedback({ pending, error, retry }: { pending?: boolean; error?: unknown; retry?: () => void }) {
  if (pending) return <p role="status" className="py-3 text-sm font-medium text-ink-3">Cargando datos…</p>;
  if (!error) return null;
  const message = error instanceof ApiError && error.status === 0 ? "No hay conexión con el servidor. Intenta nuevamente; no se ha confirmado ninguna operación." : error instanceof Error ? error.message : "No se pudo completar la operación.";
  return <div role="alert" className="my-3 p-3 rounded-2xl bg-danger-soft text-danger-ink text-sm"><p>{message}</p>{retry && <Btn variant="outline" size="sm" onClick={retry}>Reintentar</Btn>}</div>;
}
