import { useId, useEffect, useRef } from "react";
import { X, Send } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import type { useAshhiFloat } from "@/shared/presentation/components/assistant/useAshhiFloat";

type Props = Pick<
  ReturnType<typeof useAshhiFloat>,
  | "role"
  | "AshiAvatar"
  | "closeAshi"
  | "inputRef"
  | "greeting"
  | "chips"
  | "send"
  | "retry"
  | "msgs"
  | "thinking"
  | "error"
  | "input"
  | "setInput"
  | "liveAnnouncement"
>;

export function AshhiFloatPanel({
  role,
  AshiAvatar,
  closeAshi,
  inputRef,
  greeting,
  chips,
  send,
  retry,
  msgs,
  thinking,
  error,
  input,
  setInput,
  liveAnnouncement,
}: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length, thinking, error]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      e.stopPropagation();

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0);

      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !panel.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !panel.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    panel.addEventListener("keydown", handleKeyDown);
    return () => panel.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="ashi-up fixed inset-0 z-50 flex h-[100dvh] w-full flex-col sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[560px] sm:max-h-[calc(100dvh-48px)] sm:w-[380px]"
    >
      <Crd className="flex h-full w-full flex-col overflow-hidden !rounded-none !border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:!rounded-3xl sm:!border-2 sm:!border-line sm:pt-0 sm:pb-0">
      {/* Cabecera */}
      <div className="flex shrink-0 items-center gap-3 bg-violet-600 px-4 py-3.5">
        <AshiAvatar size={40} />
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-display text-base font-semibold leading-tight text-white"
          >
            Hola, soy Ashi
          </h2>
          <p className="mt-0.5 text-xs font-medium leading-snug text-violet-100">
            Te ayudo a moverte por AshaKids
          </p>
        </div>
        <Btn
          variant="ghost"
          size="sm"
          aria-label="Cerrar asistente ASHI"
          onClick={closeAshi}
          className="min-h-11 min-w-11 shrink-0 rounded-2xl !px-0 text-white hover:bg-violet-700 hover:text-white"
        >
          <X size={18} aria-hidden="true" />
        </Btn>
      </div>

      {/* Región viva para anunciar nuevas respuestas de Ashi */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Cuerpo de conversación */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-surface-2 p-4">
        {role === null ? (
          <div className="flex flex-col gap-4">
            <Crd tone="violet" className="p-4">
              <p className="font-display text-base font-semibold leading-snug text-ink">
                {greeting}
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink-2">
                Inicia sesión con tu cuenta de AshaKids para conversar conmigo sobre citas, reportes y actividades.
              </p>
              <div className="mt-4">
                <a
                  href="/login"
                  className="asha-press asha-press-violet inline-flex min-h-11 items-center justify-center rounded-2xl bg-violet-600 px-5 py-2.5 font-display text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                  Iniciar sesión
                </a>
              </div>
            </Crd>
          </div>
        ) : msgs.length === 0 ? (
          <div className="flex flex-col gap-4">
            <Crd tone="violet" className="p-4">
              <p className="font-display text-base font-semibold leading-snug text-ink">
                {greeting}
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink-2">
                Elige una pregunta rápida o escríbeme abajo para orientarte en la plataforma.
              </p>
            </Crd>

            <div className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <Btn
                  key={c.label}
                  variant="outline"
                  size="sm"
                  onClick={() => send(c.prompt, c.tema)}
                  className="min-h-11 !rounded-full text-left text-xs font-bold"
                >
                  {c.label}
                </Btn>
              ))}
            </div>
          </div>
        ) : (
          <>
            {msgs.map((m) =>
              m.from === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-violet-600 px-3.5 py-2.5 text-white">
                    <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed">
                      {m.text}
                    </p>
                    <p className="mt-1 text-right text-xs text-violet-100">
                      {m.time}
                    </p>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2.5">
                  <AshiAvatar size={28} />
                  <Crd className="max-w-[82%] !rounded-2xl !rounded-tl-sm px-3.5 py-2.5">
                    <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-ink">
                      {m.text}
                    </p>
                    <p className="mt-1 text-right text-xs text-ink-3">
                      {m.time}
                    </p>
                  </Crd>
                </div>
              ),
            )}
          </>
        )}

        {thinking && (
          <div className="flex items-start gap-2.5" role="status">
            <AshiAvatar size={28} />
            <Crd className="flex items-center gap-2 !rounded-2xl !rounded-tl-sm px-3.5 py-2.5">
              <span className="text-xs font-semibold text-ink-2">
                Ashi está escribiendo…
              </span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="ashi-dot1 h-1.5 w-1.5 rounded-full bg-violet-600" />
                <span className="ashi-dot2 h-1.5 w-1.5 rounded-full bg-violet-600" />
                <span className="ashi-dot3 h-1.5 w-1.5 rounded-full bg-violet-600" />
              </span>
            </Crd>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className={`flex flex-col gap-2 rounded-2xl border-2 px-3.5 py-2.5 ${
              error.isRateLimit
                ? "border-warn bg-warn-soft text-warn-ink"
                : "border-danger bg-danger-soft text-danger-ink"
            }`}
          >
            <p className="text-xs font-semibold leading-snug">{error.message}</p>
            {!error.isRateLimit && (
              <div>
                <Btn variant="outline" size="sm" onClick={retry}>
                  Reintentar
                </Btn>
              </div>
            )}
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Área de entrada */}
      {role !== null && (
        <div className="shrink-0 border-t-2 border-line bg-surface p-3">
          <div role="note" className="mb-2 rounded-xl border border-warn bg-warn-soft px-3 py-2 text-xs leading-snug text-warn-ink">
            Los mensajes libres se responden localmente. Gemini recibe solo consultas generales de temas predefinidos, nunca el texto que escribes. No compartas nombres, datos de contacto o identificación ni detalles clínicos de niños.
          </div>
          <div className="flex items-end gap-2 rounded-2xl border-2 border-line bg-surface-2 px-3 py-2 focus-within:border-violet-600">
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={500}
              aria-label="Escribe tu pregunta para Ashi"
              placeholder="Pregúntale algo a Ashi…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              className="min-h-6 max-h-24 flex-1 resize-none bg-transparent text-sm font-medium text-ink placeholder:text-ink-4 focus:outline-none"
            />
            <Btn
              type="button"
              variant="cta"
              size="sm"
              aria-label="Enviar pregunta"
              disabled={!input.trim() || thinking}
              onClick={() => send(input)}
              className="min-h-11 min-w-11 shrink-0 !px-3"
            >
              <Send size={16} aria-hidden="true" />
            </Btn>
          </div>
          <p className="mt-1.5 text-center text-xs font-medium text-ink-3">
            Ashi orienta sobre el uso de la plataforma; no da diagnósticos.
          </p>
        </div>
      )}
      </Crd>
    </div>
  );
}
