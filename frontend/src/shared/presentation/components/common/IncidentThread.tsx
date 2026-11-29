import { useEffect, useState } from 'react';
import type { IncidentNote } from '@/shared/domain/types/IncidentNote';

interface Props {
  id: number;
  load: (id: number, signal?: AbortSignal) => Promise<{ items: IncidentNote[] }>;
  reply?: (id: number, contenido: string, interna: boolean) => Promise<IncidentNote>;
}
export function IncidentThread({ id, load, reply }: Props) {
  const [notes, setNotes] = useState<IncidentNote[]>([]);
  const [text, setText] = useState('');
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setNotes([]); setText(''); setError(''); setLoading(true);
    const result = load(id, controller.signal);
    if (!result || typeof result.then !== 'function') {
      setLoading(false);
      return () => controller.abort();
    }
    result.then(({ items }) => { if (!controller.signal.aborted) setNotes(items || []); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las respuestas.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, load]);
  return (
    <section className="space-y-5" aria-label="Seguimiento de incidencia">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-ak-text">Respuestas y seguimiento</h2>
        <span className="text-xs font-bold text-ak-text-muted">{notes.length} mensajes en el hilo</span>
      </div>

      {loading ? (
        <div className="py-6 text-center text-sm font-bold text-ak-text-muted" role="status">
          Cargando respuestas…
        </div>
      ) : !notes.length ? (
        <div className="rounded-2xl border border-ak-border bg-white p-6 text-center text-sm font-bold text-ak-text-muted">
          Todavía no hay respuestas.
        </div>
      ) : null}

      <div className="space-y-3">
        {notes.map((note) => (
          <article
            key={note.id_nota}
            className={`rounded-2xl border p-5 shadow-xs transition-all ${
              note.interna
                ? 'border-ak-accent/30 bg-ak-accent-soft/30'
                : 'border-ak-border bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black ${
                  note.interna
                    ? 'bg-ak-accent-soft text-ak-accent border border-ak-accent/40'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {note.interna ? 'Nota interna · solo soporte' : note.autor}
              </span>
              <span className="text-[11px] font-bold text-ak-text-subtle">
                {new Date(note.fecha_creacion).toLocaleString('es-PE')}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm text-ak-text leading-relaxed">
              {note.contenido}
            </p>
          </article>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-bold text-rose-700">
          {error}
        </p>
      )}

      {reply && (
        <form
          className="space-y-4 rounded-3xl border border-ak-border bg-white p-6 shadow-xs"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy || !text.trim()) return;
            setBusy(true);
            setError('');
            try {
              const note = await reply(id, text.trim(), internal);
              setNotes((current) => [...current, note]);
              setText('');
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : 'No se pudo guardar.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-ak-text">
              Mensaje
              <textarea
                required
                maxLength={4000}
                value={text}
                disabled={busy}
                onChange={(event) => setText(event.target.value)}
                placeholder="Escribe la respuesta para el solicitante o las observaciones internas..."
                className="mt-2 block w-full rounded-2xl border border-ak-border p-4 text-sm text-ak-text placeholder:text-ak-text-subtle focus:border-ak-accent focus:outline-hidden focus:ring-1 focus:ring-ak-accent disabled:opacity-50"
                rows={4}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-ak-border">
            <label className="flex items-center gap-2 text-xs font-bold text-ak-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={internal}
                disabled={busy}
                onChange={(event) => setInternal(event.target.checked)}
                className="h-4 w-4 rounded-md border-ak-border text-ak-accent focus:ring-ak-accent"
              />
              Nota interna (no se muestra al solicitante)
            </label>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold ${
                internal
                  ? 'bg-ak-accent-soft text-ak-accent border border-ak-accent/30'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {internal ? '🔒 Confidencial · solo soporte' : '🌐 Respuesta visible para el solicitante'}
            </span>
          </div>

          <p className="text-xs text-ak-text-muted">
            Incluye solo información técnica. Evita datos clínicos, contraseñas y datos personales innecesarios.
          </p>

          <button
            type="submit"
            disabled={busy || !text.trim()}
            className="inline-flex items-center justify-center rounded-2xl bg-ak-accent px-6 py-3 font-bold text-white shadow-md shadow-amber-900/20 hover:bg-ak-accent-hover transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            {busy ? 'Guardando…' : internal ? 'Guardar nota interna' : 'Enviar respuesta'}
          </button>
        </form>
      )}
    </section>
  );
}
