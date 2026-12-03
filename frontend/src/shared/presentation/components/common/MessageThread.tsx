import { useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ArrowLeft, Info, MessageCircle, Send, RefreshCw, Paperclip, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { messagingService, type Conversation } from '@/modules/comunicacion/infrastructure/messagingService';
import { ApiError } from '@/core/api/client';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { MessageAttachment } from './MessageAttachment';

export function MessageThread({ id, conversationSummary, draft, setDraft, onBack, showDetails, onToggleDetails }: { id: number; conversationSummary?: Conversation; draft: string; setDraft: (value: string) => void; onBack: () => void; showDetails?: boolean; onToggleDetails?: () => void }) {
  const { user } = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const key = useRef<string | null>(null);
  const conversation = useRemote(['conversation', id], signal => messagingService.get(id, signal));
  const history = useInfiniteQuery({ queryKey: [user?.id_usuario, 'messages', id], initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => messagingService.messages(id, pageParam, signal),
    getNextPageParam: page => page.next_before_id ?? undefined, enabled: !!user, retry: false });
  const send = useWrite((text: string) => file ? messagingService.attach(id, file, text, key.current ??= crypto.randomUUID()) : messagingService.send(id, text), () => { setDraft(''); setFile(null); key.current = null; if (input.current) input.current.value = ''; setConfirmed(true); });
  const rows = history.isError || conversation.isError ? [] : [...new Map(history.data?.pages.flatMap(page => page.items).map(row => [row.id_mensaje, row]) ?? []).values()].sort((a, b) => a.id_mensaje - b.id_mensaje);
  const view = conversation.isError || history.isError ? undefined : conversation.data;
  const name = user?.id_usuario === view?.id_usuario_tutor ? view?.terapeuta_nombre : view?.tutor_nombre;
  const ready = conversation.isSuccess && history.isSuccess && !conversation.isFetching && !history.isFetching;
  const canSend = ready && !!view?.puede_enviar;
  const failure = send.error instanceof ApiError && (send.error.status === 0 || send.error.status >= 500) ? new Error(`${send.error.message}. No se confirmó el envío. Tu texto y archivo se conservan; actualiza la conversación antes de reintentar para evitar duplicados.`) : send.error;
  return <>
    <Btn variant="ghost" onClick={onBack} className="md:hidden mb-2"><ArrowLeft size={16} aria-hidden="true" />Volver a conversaciones</Btn>
    <div className="message-thread-heading flex flex-wrap justify-between items-start gap-3 mb-3"><div className="message-thread-person"><div className="message-thread-avatar">{(name || conversationSummary?.tutor_nombre || 'AS').split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase()}</div><div><p className="messages-panel-kicker">Conversación</p><h2 className="font-display font-semibold text-lg text-ink break-words min-w-0">{view ? name : conversationSummary ? (conversationSummary.tutor_nombre || conversationSummary.terapeuta_nombre) : 'Conversación'}</h2><p className="text-sm text-ink-2 mt-1">{view?.puede_enviar ? 'Asignación activa' : 'Solo lectura'}</p></div></div>
      <div className="message-thread-actions">
        {onToggleDetails && (
          <Btn size="sm" variant="outline" className="xl:hidden min-h-11 text-sm" aria-expanded={!!showDetails} onClick={onToggleDetails}>
            <Info size={16} aria-hidden="true" />
            Detalles
          </Btn>
        )}
        <Btn size="sm" variant="outline" className="min-h-11 text-sm" disabled={conversation.isFetching || history.isFetching || send.isPending} onClick={() => { void conversation.refetch(); void history.refetch(); }}><RefreshCw size={16} aria-hidden="true" />Actualizar</Btn>
      </div></div>
    <RemoteFeedback pending={conversation.isPending || history.isPending} error={conversation.error || history.error} retry={() => { void conversation.refetch(); void history.refetch(); }} />
    {view && !view.puede_enviar && <p className="text-base text-ink-2 my-3 shrink-0">Conversación de solo lectura. El envío requiere una asignación activa y un chat abierto.</p>}
    <div className="message-history flex-1 min-h-0 !max-h-none overflow-y-auto flex flex-col my-3">
      {history.hasNextPage && <div className="mb-3 flex justify-center shrink-0"><Btn variant="outline" disabled={history.isFetching} onClick={() => void history.fetchNextPage()}>Cargar mensajes anteriores</Btn></div>}
      {ready && rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-2xl border-2 border-violet-200 bg-violet-50 text-violet-700">
            <MessageCircle size={20} aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-ink">No hay mensajes guardados en esta conversación.</p>
          <p className="text-sm text-ink-3">Escribe el primer mensaje</p>
        </div>
      ) : (
        <ol aria-label="Mensajes guardados" className="space-y-3">{rows.map(message => {
          const own = message.id_usuario_emisor === user?.id_usuario;
          return <li key={message.id_mensaje} className={`message-bubble ${own ? 'is-own' : 'is-received'}`}>
            <p className="text-base text-ink whitespace-pre-wrap [overflow-wrap:anywhere]">{message.texto_mensaje ?? ''}</p>
            {message.adjuntos?.map(attachment => <MessageAttachment key={attachment.id_adjunto} conversation={id} attachment={attachment}/>)}
            <time dateTime={message.fecha_envio} className="text-sm text-ink-2">{new Date(message.fecha_envio).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })}</time>
          </li>;
        })}</ol>
      )}
    </div>
    <form className="message-composer shrink-0" onSubmit={event => { event.preventDefault(); if (!canSend || (!draft.trim() && !file) || !!fileError || send.isPending) return; setConfirmed(false); void send.submit(draft.trim()); }}>
      <div className="message-composer-heading"><label htmlFor={`message-${id}`} className="font-bold text-base text-ink block">Escribir mensaje</label><span><ShieldCheck size={14} aria-hidden="true" /> Mensaje privado</span></div>
      <div className="message-composer-bar">
        <textarea id={`message-${id}`} value={draft} maxLength={4000} disabled={!canSend || send.isPending} onChange={event => { setDraft(event.target.value); key.current = null; setConfirmed(false); }} rows={1}
          placeholder="Escribe aquí tu mensaje…" className="message-composer-input" />
        <button type="button" className="message-composer-tool" aria-label="Adjuntar archivo" disabled={!canSend || send.isPending} onClick={() => setShowAttachmentModal(true)}><Paperclip size={18} aria-hidden="true" /></button>
        <button type="submit" className="message-composer-send" aria-label={send.isPending ? 'Guardando mensaje' : 'Enviar mensaje'} disabled={!canSend || (!draft.trim() && !file) || !!fileError || send.isPending}><Send size={17} aria-hidden="true" /></button>
      </div>
      <div className="message-composer-meta"><span>{draft.length}/4000 caracteres</span><span>Hasta 10 MB · JPG, PNG, PDF, audio o video</span></div>
      {file && <div className="message-file-pill"><Paperclip size={14} aria-hidden="true" /><span className="break-all">{file.name}</span><button type="button" aria-label="Quitar archivo" disabled={send.isPending} onClick={() => { setFile(null); setFileError(''); key.current = null; if (input.current) input.current.value = ''; }}><X size={14} aria-hidden="true" /></button></div>}
      {fileError && <p role="alert" className="text-sm text-danger-ink">{fileError}</p>}
      <RemoteFeedback error={failure} />
      {confirmed && <p role="status" className="text-sm text-ink-2">Mensaje guardado en el servidor.</p>}
      <input ref={input} id={`attachment-${id}`} type="file" aria-hidden="true" tabIndex={-1} accept=".jpg,.jpeg,.png,.gif,.webp,.mp3,.wav,.ogg,.mp4,.webm,.pdf,.txt" disabled={!canSend || send.isPending} className="sr-only" onChange={event => {
        const selected = event.target.files?.[0] ?? null; setFile(selected); key.current = null; setConfirmed(false);
        setFileError(selected && (selected.size === 0 || selected.size > 10 * 1024 * 1024) ? 'Selecciona un archivo no vacío de hasta 10 MB.' : '');
      }}/>
      {showAttachmentModal && <div className="message-attachment-modal" role="presentation"><button type="button" className="message-attachment-backdrop" aria-label="Cerrar adjuntos" onClick={() => setShowAttachmentModal(false)} /><div className="message-attachment-dialog" role="dialog" aria-modal="true" aria-labelledby={`attachment-title-${id}`}><div className="message-attachment-dialog-heading"><div><p className="messages-panel-kicker">Conversación</p><h3 id={`attachment-title-${id}`} className="font-display">Compartir un archivo</h3></div><button type="button" className="message-modal-close" aria-label="Cerrar adjuntos" onClick={() => setShowAttachmentModal(false)}><X size={18} aria-hidden="true" /></button></div><p className="message-attachment-dialog-copy">Selecciona un archivo para enviarlo junto con tu mensaje.</p><button type="button" className="message-attachment-picker" disabled={!canSend || send.isPending} onClick={() => input.current?.click()}><Paperclip size={20} aria-hidden="true" /><span><strong>{file ? 'Cambiar archivo' : 'Seleccionar archivo'}</strong><small>JPG, PNG, PDF, audio o video · máximo 10 MB</small></span></button>{file && <div className="message-modal-file">{file.name}<span>{Math.ceil(file.size / 1024)} KB</span></div>}{fileError && <p role="alert" className="text-sm text-danger-ink mt-3">{fileError}</p>}<div className="message-attachment-dialog-actions"><Btn type="button" variant="ghost" onClick={() => setShowAttachmentModal(false)}>Cancelar</Btn><Btn type="button" disabled={!file || !!fileError} onClick={() => setShowAttachmentModal(false)}>Usar archivo</Btn></div></div></div>}
    </form>
  </>;
}
