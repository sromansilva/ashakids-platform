import { useEffect, useState } from 'react';
import type { IncidentNote } from '@/shared/domain/types/IncidentNote';
import { Btn } from './Btn';

const STATE_LABELS: Record<string, string> = {
  RECIBIDA: 'Recibida',
  'EN ATENCIÓN': 'En atención',
  'EN ATENCION': 'En atención',
  RESUELTA: 'Resuelta',
};

/** Formatea estados internos de incidencias en formato oración. */
export function formatIncidentState(estado?: string | null): string {
  if (!estado) return '';
  const key = estado.trim().toUpperCase();
  if (STATE_LABELS[key]) return STATE_LABELS[key];
  const lower = estado.trim().toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Formato único de fecha y hora para listas, detalle e hilos de incidencias. */
export function formatIncidentDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

interface Props {
  id: number;
  load: (id: number, signal?: AbortSignal) => Promise<{ items: IncidentNote[] }>;
  reply?: (id: number, contenido: string, interna: boolean) => Promise<IncidentNote>;
  allowInternal?: boolean;
}
export function IncidentThread({ id, load, reply, allowInternal = true }: Props) {
  const [notes, setNotes] = useState<IncidentNote[]>([]);
  const [text, setText] = useState('');
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [replyError, setReplyError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setNotes([]); setText(''); setLoadError(''); setReplyError(''); setLoading(true);
    const result = load(id, controller.signal);
    if (!result || typeof result.then !== 'function') {
      setLoading(false);
      return () => controller.abort();
    }
    result.then(({ items }) => { if (!controller.signal.aborted) setNotes(items || []); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : 'No se pudieron cargar las respuestas.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, load, retryKey]);
  return <section className="space-y-4" aria-label="Seguimiento de incidencia">
    <h2 className="font-display text-lg font-semibold text-ink">Respuestas y seguimiento</h2>
    {loading ? <p role="status">Cargando respuestas…</p>
      : loadError ? <div role="alert" className="space-y-2">
        <p className="text-sm text-danger-ink">{loadError}</p>
        <Btn type="button" variant="secondary" onClick={() => setRetryKey((k) => k + 1)}>Reintentar</Btn>
      </div>
      : !notes.length && <p className="text-sm text-ink-2">Todavía no hay respuestas.</p>}
    {notes.map((note) => <article key={note.id_nota} className={`rounded-2xl border-2 border-line p-4 ${note.interna ? 'bg-violet-100' : 'bg-surface'}`}>
      <p className="text-xs font-bold text-ink-2">{note.interna ? 'Nota interna · solo soporte' : note.autor} · {formatIncidentDate(note.fecha_creacion)}</p>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink">{note.contenido}</p>
    </article>)}
    {replyError && <p role="alert" className="text-sm text-danger-ink">{replyError}</p>}
    {reply && <form className="space-y-3" onSubmit={async (event) => {
      event.preventDefault(); if (busy || !text.trim()) return;
      setBusy(true); setReplyError('');
      try { const note = await reply(id, text.trim(), allowInternal ? internal : false); setNotes((current) => [...current, note]); setText(''); }
      catch (cause) { setReplyError(cause instanceof Error ? cause.message : 'No se pudo guardar.'); }
      finally { setBusy(false); }
    }}>
      <div>
        <label htmlFor="incident-reply-message" className="block text-sm font-bold text-ink">Mensaje</label>
        <textarea id="incident-reply-message" required maxLength={4000} value={text} disabled={busy} onChange={(event) => setText(event.target.value)} className="mt-2 block w-full rounded-2xl border-2 border-line bg-surface p-3.5 text-sm text-ink focus:border-violet-500 focus:outline-none" rows={3} />
      </div>
      {allowInternal && <label htmlFor="incident-reply-internal" className="flex min-h-11 items-center gap-2 text-sm text-ink cursor-pointer"><input id="incident-reply-internal" type="checkbox" checked={internal} disabled={busy} onChange={(event) => setInternal(event.target.checked)} className="h-4 w-4 accent-violet-600" />Nota interna (no se muestra al solicitante)</label>}
      <p className="text-xs text-ink-2">Incluye solo información técnica. Evita datos clínicos, contraseñas y datos personales innecesarios.</p>
      <Btn type="submit" disabled={busy || !text.trim()}>{busy ? 'Guardando…' : allowInternal && internal ? 'Guardar nota interna' : 'Enviar respuesta'}</Btn>
    </form>}
  </section>;
}
