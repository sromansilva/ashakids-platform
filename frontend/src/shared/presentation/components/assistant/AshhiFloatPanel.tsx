import type { useAshhiFloat } from "@/shared/presentation/components/assistant/useAshhiFloat";
import { X, Send, Sparkles, MessageSquare, Info, FileText, Target, Check } from "lucide-react";

type Props = Pick<ReturnType<typeof useAshhiFloat>, "AshiAvatar" | "closeAshi" | "setTab" | "tab" | "ctx" | "send" | "msgs" | "draftStates" | "setDraftStates" | "thinking" | "input" | "setInput">;
export function AshhiFloatPanel({ AshiAvatar, closeAshi, setTab, tab, ctx, send, msgs, draftStates, setDraftStates, thinking, input, setInput }: Props) {
return (<div
          className="ashi-up asha-card fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-50 h-[min(65dvh,520px)] w-auto rounded-3xl overflow-hidden flex flex-col sm:inset-auto sm:right-6 sm:top-4 sm:bottom-4 sm:h-auto sm:w-96"
        >
          {/* Header */}
          <div className="px-5 py-4 flex items-center gap-3 bg-violet-700">
            <AshiAvatar size={40} />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-white text-sm leading-none">
                ASHI
              </p>
              <p className="text-xs font-medium mt-0.5 text-violet-100">
                Asistente de orientación · AshaKids
              </p>
            </div>
            <div className="flex items-center gap-1.5 mr-2">
              <span className="w-2 h-2 rounded-full bg-ok" />
              <span className="text-xs font-bold text-ok-soft">
                Demo
              </span>
            </div>
            <button
              aria-label="Cerrar asistente ASHI"
              onClick={closeAshi}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-line bg-white">
            {(["home", "chat"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 min-h-11 py-2.5 text-xs font-extrabold transition-colors cursor-pointer border-b-2 ${
                  tab === t ? "text-teal-700 border-teal-500" : "text-ink-3 border-transparent hover:text-ink"
                }`}
              >
                <span className="inline-flex items-center justify-center gap-1.5">{t === "home" ? <Sparkles size={13} aria-hidden="true" /> : <MessageSquare size={13} aria-hidden="true" />}{t === "home" ? "Inicio" : "Conversación"}</span>
              </button>
            ))}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {/* ── HOME tab ── */}
            {tab === "home" && (
              <div className="p-4">
                {/* Greeting */}
                <div className="flex items-start gap-3 mb-4">
                  <AshiAvatar size={32} />
                  <div className="rounded-2xl rounded-tl-sm px-3 py-2.5 flex-1 bg-violet-50">
                    <p className="text-sm font-bold text-ink leading-snug">
                      {ctx.greeting}
                    </p>
                  </div>
                </div>

                {/* ASHI disclaimer */}
                <div className="rounded-2xl px-3 py-2.5 mb-4 border border-line flex items-start gap-2">
                  <Info size={15} className="mt-0.5 flex-shrink-0 text-ink-3" aria-hidden="true" />
                  <p className="text-xs font-medium text-ink-3 leading-snug">
                    ASHI brinda orientación y apoyo operativo. <span className="font-extrabold text-ink">No diagnostica, no prescribe y no sustituye el criterio profesional.</span>
                  </p>
                </div>

                {/* Proactive notifications */}
                <div className="rounded-2xl p-3 mb-4 bg-teal-50 border border-teal-100">
                  <p className="text-xs font-extrabold mb-2 text-teal-700 inline-flex items-center gap-1.5">
                    <Sparkles size={13} aria-hidden="true" /> Ejemplos ilustrativos (no son datos de tu cuenta)
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ctx.proactive.map((n, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 bg-teal-500" />
                        <p className="text-xs font-medium text-ink leading-snug">
                          {n}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action cards */}
                <p className="text-xs font-extrabold text-ink-3 mb-2">
                  ¿Qué deseas hacer hoy?
                </p>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {ctx.actions.map((a) => (
                    <button
                      key={a.label}
                      onClick={() => send(a.prompt)}
                      className="rounded-2xl p-3 text-left bg-violet-50 hover:bg-violet-100 border-2 border-violet-200 transition-colors cursor-pointer"
                    >
                      <a.icon size={20} className="mb-1 text-violet-700" aria-hidden="true" />
                      <span className="text-xs font-extrabold text-ink leading-tight">
                        {a.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Quick chips */}
                <p className="text-xs font-extrabold text-ink-3 mb-2">
                  Sugerencias rápidas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ctx.chips.map((c) => (
                    <button
                      key={c.label}
                      onClick={() => send(c.prompt)}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-violet-100 hover:bg-violet-200 text-violet-800 transition-colors cursor-pointer"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── CHAT tab ── */}
            {tab === "chat" && (
              <div className="p-4 flex flex-col gap-3">
                {msgs.map((m, i) => {
                  /* ── Draft card ── */
                  if (m.draft) {
                    const ds = draftStates[m.draft.id];
                    if (!ds) return null;
                    const isReporte = m.draft.type === "reporte";
                    const approved = ds.status === "revisado";
                    return (
                      <div key={i} className="flex gap-2.5">
                        <AshiAvatar size={28} />
                        <div
                          className={`flex-1 rounded-2xl rounded-tl-sm overflow-hidden border-2 ${
                            approved ? "border-ok" : "border-violet-200"
                          }`}
                        >
                          {/* Draft header */}
                          <div
                            className={`px-3 py-2 flex items-center gap-2 ${
                              approved ? "bg-ok-soft" : "bg-violet-50"
                            }`}
                          >
                            {isReporte ? <FileText size={16} className="text-violet-700" aria-hidden="true" /> : <Target size={16} className="text-violet-700" aria-hidden="true" />}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-extrabold text-ink leading-none">
                                {isReporte ? "Borrador de reporte" : "Borrador de objetivos"}
                              </p>
                              {approved ? (
                                <p className="text-xs font-bold mt-0.5 text-ok-ink inline-flex items-center gap-1">
                                  <Check size={12} aria-hidden="true" /> Ejemplo revisado
                                </p>
                              ) : (
                                <p className="text-xs font-medium mt-0.5 text-violet-700">
                                  Ejemplo de demostración · Requiere revisión profesional
                                </p>
                              )}
                            </div>
                          </div>
                          {/* Draft content */}
                          <div className="px-3 py-2 bg-surface-2">
                            {ds.editing && !approved ? (
                              <textarea
                                className="w-full text-xs leading-relaxed rounded-xl p-2 resize-none border border-violet-200 bg-white text-ink outline-none focus:ring-2 focus:ring-violet-200"
                                style={{ minHeight: 120 }}
                                value={ds.content}
                                onChange={(e) =>
                                  setDraftStates((prev) => ({
                                    ...prev,
                                    [m.draft!.id]: { ...prev[m.draft!.id], content: e.target.value },
                                  }))
                                }
                              />
                            ) : (
                              <p className="text-xs leading-relaxed whitespace-pre-wrap text-ink">
                                {ds.content}
                              </p>
                            )}
                          </div>
                          <p className="px-3 py-2 text-xs font-bold text-ink-2 bg-surface-2 border-t border-line">
                            Es un ejemplo: no se guarda en el expediente ni se incorpora al informe.
                          </p>
                          {/* Draft actions */}
                          {!approved && (
                            <div className="px-3 py-2 flex gap-2 border-t border-line bg-white">
                              <button
                                onClick={() =>
                                  setDraftStates((prev) => ({
                                    ...prev,
                                    [m.draft!.id]: { ...prev[m.draft!.id], editing: !prev[m.draft!.id].editing },
                                  }))
                                }
                                className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-violet-100 hover:bg-violet-200 text-violet-800 border border-violet-200 transition-colors cursor-pointer"
                              >
                                {ds.editing ? "Guardar cambios" : "Editar borrador"}
                              </button>
                              <button
                                onClick={() =>
                                  setDraftStates((prev) => ({
                                    ...prev,
                                    [m.draft!.id]: { ...prev[m.draft!.id], status: "revisado", editing: false },
                                  }))
                                }
                                className="flex-1 py-1.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 asha-press asha-press-violet transition-colors cursor-pointer"
                              >
                                Marcar ejemplo como revisado
                              </button>
                            </div>
                          )}
                          <p className="text-xs text-ink-3 text-right px-3 pb-2 pt-0">
                            {m.time}
                          </p>
                        </div>
                      </div>
                    );
                  }
                  /* ── Normal message ── */
                  return (
                  <div
                    key={i}
                    className={`flex gap-2.5 ${m.from === "user" ? "flex-row-reverse" : ""}`}
                  >
                    {m.from === "ashi" && (
                      <AshiAvatar size={28} />
                    )}
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${
                        m.from === "ashi"
                          ? "bg-violet-50 text-ink rounded-tl-sm"
                          : "bg-violet-600 text-white rounded-tr-sm"
                      }`}
                    >
                      <p className="text-xs font-medium leading-relaxed">
                        {m.text}
                      </p>
                      <p
                        className={`text-xs mt-1 text-right ${
                          m.from === "ashi" ? "text-ink-3" : "text-white/70"
                        }`}
                      >
                        {m.time}
                      </p>
                    </div>
                  </div>
                  );
                })}

                {thinking && (
                  <div className="flex gap-2.5">
                    <AshiAvatar size={28} />
                    <div className="rounded-2xl px-4 py-3 bg-violet-50">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3].map((n) => (
                          <span
                            key={n}
                            className={`w-2 h-2 rounded-full bg-teal-500 ashi-dot${n}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick chips in chat */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ctx.chips.slice(0, 3).map((c) => (
                    <button
                      key={c.label}
                      onClick={() => send(c.prompt)}
                      className="px-2.5 py-1 rounded-full text-xs font-bold bg-violet-100 hover:bg-violet-200 text-violet-800 cursor-pointer"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input area */}
          <div className="p-3 border-t border-line flex-shrink-0 bg-white">
            <div className="flex items-end gap-2 rounded-2xl px-3 py-2 bg-surface-2 border-2 border-line">
              <input
                className="flex-1 bg-transparent text-sm font-medium text-ink placeholder:text-ink-4 focus:outline-none resize-none"
                placeholder="Pregúntale algo a ASHI…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <div className="flex items-center gap-1">
                <button
                  onClick={() => send(input)}
                  className="p-2 rounded-xl text-white flex-shrink-0 bg-violet-600 hover:bg-violet-700 disabled:bg-ink-4 disabled:opacity-40 transition-colors cursor-pointer"
                  disabled={!input.trim()}
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
            <p className="text-center text-xs mt-1.5 font-medium text-ink-3">
              ASHI puede cometer errores. Verifica información
              importante.
            </p>
          </div>
        </div>);
}
