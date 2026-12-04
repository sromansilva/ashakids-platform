import { ApiError } from "@/core/api/client";
import { Btn } from "./Btn";
import { Crd } from "./Crd";

type Action = { label: string; onClick: () => void };
type EmptyContent = { title: string; description: string; action?: Action; illustration?: string };

export type StateViewProps =
  | { variant: "loading"; text?: string }
  | { variant: "error"; message: string; onRetry: () => void }
  | ({ variant: "empty" } & EmptyContent)
  | { variant: "no-results"; title?: string; description?: string; onClearFilters?: () => void };

/** Mensaje de error para el usuario: distingue la falta de conexión de los demás fallos. */
export function remoteErrorMessage(error: unknown, fallback = "No se pudo cargar la información. Intenta nuevamente."): string {
  return error instanceof ApiError && error.status === 0 ? "No hay conexión con el servidor. Revisa tu conexión e intenta nuevamente." : fallback;
}

/** Derives a display state without treating failed or unresolved requests as empty. */
export function getRemoteState<T>(
  remote: { isLoading: boolean; error: unknown; data: T | undefined },
  options: { onRetry: () => void; empty: EmptyContent; isEmpty: (data: T) => boolean; filtered?: boolean; onClearFilters?: () => void; errorMessage?: string; loadingText?: string },
): StateViewProps | null {
  if (remote.error) return { variant: "error", message: remoteErrorMessage(remote.error, options.errorMessage), onRetry: options.onRetry };
  if (remote.isLoading || remote.data === undefined) return { variant: "loading", text: options.loadingText };
  if (!options.isEmpty(remote.data)) return null;
  if (options.filtered) return { variant: "no-results", onClearFilters: options.onClearFilters };
  return { variant: "empty", ...options.empty };
}

export function StateView(props: StateViewProps) {
  const role = props.variant === "error" ? "alert" : "status";
  return (
    <Crd className="w-full min-w-0 p-5 sm:p-8">
      <div role={role} className="flex flex-col items-center gap-3 text-center">
        {props.variant === "loading" && <p className="text-ink-2">{props.text ?? "Cargando información…"}</p>}
        {props.variant === "error" && <><p className="max-w-prose text-danger-ink">{props.message}</p><Btn variant="outline" onClick={props.onRetry}>Reintentar</Btn></>}
        {props.variant === "empty" && <>
          {props.illustration && <img src={props.illustration} alt="" className="h-24 w-24 object-contain sm:h-32 sm:w-32" />}
          <h3 className="font-display text-xl font-semibold text-ink">{props.title}</h3>
          <p className="max-w-prose text-ink-2">{props.description}</p>
          {props.action && <Btn onClick={props.action.onClick}>{props.action.label}</Btn>}
        </>}
        {props.variant === "no-results" && <>
          <h3 className="font-display text-xl font-semibold text-ink">{props.title ?? "No hay resultados con estos filtros"}</h3>
          <p className="max-w-prose text-ink-2">{props.description ?? "Prueba con otros filtros para encontrar lo que buscas."}</p>
          {props.onClearFilters && <Btn variant="outline" onClick={props.onClearFilters}>Limpiar filtros</Btn>}
        </>}
      </div>
    </Crd>
  );
}
