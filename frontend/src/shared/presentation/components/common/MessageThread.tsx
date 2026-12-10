import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ArrowLeft, Info, MessageCircle, Send, RefreshCw, Paperclip, ShieldCheck, Smile, X } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { messagingService, type Attachment, type Conversation } from '@/modules/comunicacion/infrastructure/messagingService';
import { ApiError } from '@/core/api/client';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { MessageAttachment } from './MessageAttachment';

export type SharedAttachmentItem = {
  id_mensaje: number;
  fecha_envio: string;
  attachment: Attachment;
};

export type SharedFilesState = {
  conversationId: number;
  status: 'loading' | 'error' | 'ready';
  items: SharedAttachmentItem[];
  hasMoreHistory: boolean;
  retry?: () => void;
};

export type MessageAttachmentDraft = { file: File | null; fileError: string; requestKey: string | null };

export function MessageThread({ id, conversationSummary, draft, setDraft, attachmentDraft, setAttachmentDraft, onBack, showDetails, onToggleDetails, onSharedFilesChange }: { id: number; conversationSummary?: Conversation; draft: string; setDraft: (value: string) => void; attachmentDraft: MessageAttachmentDraft; setAttachmentDraft: (patch: Partial<MessageAttachmentDraft>) => void; onBack: () => void; showDetails?: boolean; onToggleDetails?: () => void; onSharedFilesChange?: (state: SharedFilesState) => void }) {
  const { user } = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const { file, fileError, requestKey } = attachmentDraft;
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const attachButtonRef = useRef<HTMLButtonElement>(null);
  const attachDialogRef = useRef<HTMLDivElement>(null);
  const threadHeadingRef = useRef<HTMLHeadingElement>(null);
  const conversation = useRemote(['conversation', id], signal => messagingService.get(id, signal));
  const history = useInfiniteQuery({ queryKey: [user?.id_usuario, 'messages', id], initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => messagingService.messages(id, pageParam, signal),
    getNextPageParam: page => page.next_before_id ?? undefined, enabled: !!user, retry: false,
    refetchInterval: 15_000, refetchIntervalInBackground: false });
  const send = useWrite((text: string) => {
    if (!file) return messagingService.send(id, text);
    const idempotencyKey = requestKey ?? crypto.randomUUID();
    if (!requestKey) setAttachmentDraft({ requestKey: idempotencyKey });
    return messagingService.attach(id, file, text, idempotencyKey);
  }, () => { setDraft(''); setAttachmentDraft({ file: null, fileError: '', requestKey: null }); if (input.current) input.current.value = ''; setConfirmed(true); });
  const rows = history.isError || conversation.isError ? [] : [...new Map(history.data?.pages.flatMap(page => page.items).map(row => [row.id_mensaje, row]) ?? []).values()].sort((a, b) => a.id_mensaje - b.id_mensaje);
  const view = conversation.isError || history.isError ? undefined : conversation.data;
  const name = user?.id_usuario === view?.id_usuario_tutor ? view?.terapeuta_nombre : view?.tutor_nombre;
  const ready = conversation.isSuccess && history.isSuccess && !conversation.isFetching && !history.isFetching;
  const canSend = ready && !!view?.puede_enviar;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      threadHeadingRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  useEffect(() => {
    if (!onSharedFilesChange) return;
    const isError = conversation.isError || history.isError;
    const isLoading = conversation.isPending || history.isPending || (isError && (conversation.isFetching || history.isFetching));
    if (isLoading) {
      onSharedFilesChange({ conversationId: id, status: 'loading', items: [], hasMoreHistory: false });
      return;
    }
    if (isError) {
      onSharedFilesChange({
        conversationId: id,
        status: 'error',
        items: [],
        hasMoreHistory: false,
        retry: () => {
          void conversation.refetch();
          void history.refetch();
        },
      });
      return;
    }
    const items: SharedAttachmentItem[] = [];
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const message = rows[i];
      if (!message.adjuntos?.length) continue;
      for (const attachment of message.adjuntos) {
        items.push({ id_mensaje: message.id_mensaje, fecha_envio: message.fecha_envio, attachment });
      }
    }
    onSharedFilesChange({ conversationId: id, status: 'ready', items, hasMoreHistory: !!history.hasNextPage });
  }, [id, history.data, history.hasNextPage, history.isPending, history.isError, history.isFetching, conversation.isPending, conversation.isError, conversation.isFetching, onSharedFilesChange]);
  useEffect(() => {
    if (!showEmojiPicker) return;
    emojiPickerRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowEmojiPicker(false);
        emojiButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!emojiPickerRef.current?.contains(target) && !emojiButtonRef.current?.contains(target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [showEmojiPicker]);
  const closeAttachmentModal = () => {
    setShowAttachmentModal(false);
    attachButtonRef.current?.focus();
  };
  useEffect(() => {
    if (!showAttachmentModal) return;
    const getFocusable = () => Array.from(
      attachDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      ) ?? []
    ).filter(el => el.getAttribute('aria-hidden') !== 'true');
    const initial = getFocusable();
    if (initial.length > 0) initial[0].focus();
    else attachDialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAttachmentModal();
        return;
      }
      if (event.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) {
          event.preventDefault();
          attachDialogRef.current?.focus();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (event.shiftKey) {
          if (!active || active === first || !attachDialogRef.current?.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !attachDialogRef.current?.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showAttachmentModal]);
  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    const next = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
    if (next.length > 4000) return;
    setDraft(next);
    setAttachmentDraft({ requestKey: null });
    setConfirmed(false);
    setShowEmojiPicker(false);
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      const cursor = start + emoji.length;
      textareaRef.current.setSelectionRange(cursor, cursor);
    });
  };
  const failure = send.error instanceof ApiError && (send.error.status === 0 || send.error.status >= 500) ? new Error(`${send.error.message}. No se confirmó el envío. Tu texto y archivo se conservan; actualiza la conversación antes de reintentar para evitar duplicados.`) : send.error;
  return <>
    <div className="message-thread-heading flex flex-wrap justify-between items-center gap-2 md:gap-3 mb-2 md:mb-3">
      <div className="message-thread-person flex items-center gap-2.5 min-w-0 flex-1">
        <Btn
          variant="ghost"
          size="sm"
          onClick={onBack}
          aria-label="Volver a conversaciones"
          className="md:hidden shrink-0 min-w-11 min-h-11 !px-2.5"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Btn>
        <div className="message-thread-avatar shrink-0">{(name || conversationSummary?.tutor_nombre || 'AS').split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase()}</div>
        <div className="min-w-0">
          <p className="messages-panel-kicker hidden md:block">Conversación</p>
          <h2 ref={threadHeadingRef} tabIndex={-1} className="font-display font-semibold text-base md:text-lg text-ink break-words min-w-0 focus:outline-none leading-tight">{view ? name : conversationSummary ? (conversationSummary.tutor_nombre || conversationSummary.terapeuta_nombre) : 'Conversación'}</h2>
          <p className="text-xs md:text-sm text-ink-2 mt-0.5 md:mt-1">{view?.puede_enviar ? 'Asignación activa' : 'Solo lectura'}<span className="hidden md:inline text-ink-3"> · Se actualiza cada 15 segundos</span></p>
        </div>
      </div>
      <div className="message-thread-actions flex items-center gap-2 shrink-0">
        {onToggleDetails && (
          <Btn size="sm" variant="outline" className="xl:hidden min-h-11 text-sm" aria-expanded={!!showDetails} onClick={onToggleDetails}>
            <Info size={16} aria-hidden="true" />
            Detalles
          </Btn>
        )}
        <Btn size="sm" variant="outline" className="min-h-11 text-sm" disabled={conversation.isFetching || history.isFetching || send.isPending} onClick={() => { void conversation.refetch(); void history.refetch(); }}><RefreshCw size={16} aria-hidden="true" />Actualizar</Btn>
      </div>
    </div>
    <RemoteFeedback pending={conversation.isPending || history.isPending} error={conversation.error || history.error} retry={() => { void conversation.refetch(); void history.refetch(); }} />
    {view && !view.puede_enviar && <p className="text-base text-ink-2 my-2 md:my-3 shrink-0">Conversación de solo lectura. El envío requiere una asignación activa y un chat abierto.</p>}
    <div className="message-history flex-1 min-h-0 !max-h-none overflow-y-auto flex flex-col my-1.5 md:my-3">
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
            {message.adjuntos?.map(attachment => <MessageAttachment key={attachment.id_adjunto} conversation={id} attachment={attachment} contextLabel="mensaje" />)}
            <time dateTime={message.fecha_envio} className="text-sm text-ink-2">{new Date(message.fecha_envio).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })}</time>
          </li>;
        })}</ol>
      )}
    </div>
    <form className="message-composer shrink-0" onSubmit={event => { event.preventDefault(); if (!canSend || (!draft.trim() && !file) || !!fileError || send.isPending) return; setConfirmed(false); void send.submit(draft.trim()); }}>
      <div className="message-composer-heading"><label htmlFor={`message-${id}`} className="font-bold text-base text-ink block">Escribir mensaje</label><span><ShieldCheck size={14} aria-hidden="true" /> Mensaje privado</span></div>
      <div className="message-composer-bar">
        <textarea ref={textareaRef} id={`message-${id}`} value={draft} maxLength={4000} disabled={!canSend || send.isPending} onChange={event => { setDraft(event.target.value); setAttachmentDraft({ requestKey: null }); setConfirmed(false); }} rows={1}
          placeholder="Escribe aquí tu mensaje…" className="message-composer-input" />
        <button ref={emojiButtonRef} type="button" className="message-composer-tool" aria-label="Insertar emoji" aria-expanded={showEmojiPicker} aria-haspopup="dialog" disabled={!canSend || send.isPending} onClick={() => setShowEmojiPicker(open => {
          const next = !open;
          if (!next) emojiButtonRef.current?.focus();
          return next;
        })}><Smile size={18} aria-hidden="true" /></button>
        <button ref={attachButtonRef} type="button" className="message-composer-tool" aria-label="Adjuntar archivo" aria-haspopup="dialog" aria-expanded={showAttachmentModal} disabled={!canSend || send.isPending} onClick={() => setShowAttachmentModal(true)}><Paperclip size={18} aria-hidden="true" /></button>
        <button type="submit" className="message-composer-send" aria-label={send.isPending ? 'Guardando mensaje' : 'Enviar mensaje'} disabled={!canSend || (!draft.trim() && !file) || !!fileError || send.isPending}><Send size={17} aria-hidden="true" /></button>
      </div>
      {showEmojiPicker && canSend && (
        <div ref={emojiPickerRef} className="message-emoji-picker" role="dialog" aria-label="Selector de emojis">
          {[
            { emoji: '😊', label: 'Sonrisa' },
            { emoji: '😄', label: 'Alegría' },
            { emoji: '👍', label: 'Pulgar arriba' },
            { emoji: '👏', label: 'Aplausos' },
            { emoji: '🙌', label: 'Celebrar' },
            { emoji: '❤️', label: 'Corazón' },
            { emoji: '🌟', label: 'Estrella' },
            { emoji: '✨', label: 'Brillo' },
            { emoji: '🎉', label: 'Fiesta' },
            { emoji: '🤗', label: 'Abrazo' },
            { emoji: '🙏', label: 'Gracias' },
            { emoji: '💪', label: 'Ánimo' },
          ].map(item => (
            <button key={item.emoji} type="button" className="message-emoji-option" aria-label={`Insertar ${item.label}`} title={item.label} onClick={() => insertEmoji(item.emoji)}>
              <span aria-hidden="true">{item.emoji}</span>
            </button>
          ))}
        </div>
      )}
      <div className="message-composer-meta"><span>{draft.length}/4000 caracteres</span><span>Hasta 10 MB · JPG, PNG, PDF, TXT, audio o video</span></div>
      <p className="text-xs text-ink-3 mt-1">Los mensajes y adjuntos se eliminan tras 30 días.</p>
      {file && <div className="message-file-pill"><Paperclip size={14} aria-hidden="true" /><span className="break-all">{file.name}</span><button type="button" aria-label="Quitar archivo" disabled={send.isPending} onClick={() => { setAttachmentDraft({ file: null, fileError: '', requestKey: null }); if (input.current) input.current.value = ''; }}><X size={14} aria-hidden="true" /></button></div>}
      {fileError && <p role="alert" className="text-sm text-danger-ink">{fileError}</p>}
      <RemoteFeedback error={failure} />
      {confirmed && <p role="status" className="text-sm text-ink-2">Mensaje guardado en el servidor.</p>}
      <input ref={input} id={`attachment-${id}`} type="file" aria-hidden="true" tabIndex={-1} accept=".jpg,.jpeg,.png,.gif,.webp,.mp3,.wav,.ogg,.mp4,.webm,.pdf,.txt" disabled={!canSend || send.isPending} className="sr-only" onChange={event => {
        const selected = event.target.files?.[0] ?? null;
        setAttachmentDraft({ file: selected, requestKey: null, fileError: selected && (selected.size === 0 || selected.size > 10 * 1024 * 1024) ? 'Selecciona un archivo no vacío de hasta 10 MB.' : '' });
        setConfirmed(false);
      }}/>
      {showAttachmentModal && <div className="message-attachment-modal" role="presentation"><button type="button" className="message-attachment-backdrop" aria-label="Cerrar adjuntos" onClick={closeAttachmentModal} /><div ref={attachDialogRef} tabIndex={-1} className="message-attachment-dialog" role="dialog" aria-modal="true" aria-labelledby={`attachment-title-${id}`} aria-describedby={`attachment-desc-${id}`}><div className="message-attachment-dialog-heading"><div><p className="messages-panel-kicker">Conversación</p><h3 id={`attachment-title-${id}`} className="font-display">Compartir un archivo</h3></div><button type="button" className="message-modal-close" aria-label="Cerrar adjuntos" onClick={closeAttachmentModal}><X size={18} aria-hidden="true" /></button></div><p id={`attachment-desc-${id}`} className="message-attachment-dialog-copy">Selecciona un archivo para enviarlo junto con tu mensaje.</p><button type="button" className="message-attachment-picker" disabled={!canSend || send.isPending} onClick={() => input.current?.click()}><Paperclip size={20} aria-hidden="true" /><span><strong>{file ? 'Cambiar archivo' : 'Seleccionar archivo'}</strong><small>JPG, PNG, PDF, TXT, audio o video · máximo 10 MB</small></span></button>{file && <div className="message-modal-file">{file.name}<span>{Math.ceil(file.size / 1024)} KB</span></div>}{fileError && <p role="alert" className="text-sm text-danger-ink mt-3">{fileError}</p>}<div className="message-attachment-dialog-actions"><Btn type="button" variant="ghost" onClick={closeAttachmentModal}>Cancelar</Btn><Btn type="button" disabled={!file || !!fileError} onClick={closeAttachmentModal}>Usar archivo</Btn></div></div></div>}
    </form>
  </>;
}
