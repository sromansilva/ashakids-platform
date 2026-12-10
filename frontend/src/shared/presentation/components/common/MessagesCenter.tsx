import { useCallback, useEffect, useRef, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Archive, ArrowRight, CheckCircle2, FileText, Info, MessageCircle, Paperclip, RefreshCw, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { readAllPages } from '@/core/api/readAllPages';
import { ApiError } from '@/core/api/client';
import { messagingService, type Contact } from '@/modules/comunicacion/infrastructure/messagingService';
import { RemoteFeedback } from './RemoteFeedback';
import { Btn } from './Btn';
import { MessageThread, type MessageAttachmentDraft, type SharedFilesState } from './MessageThread';
import { MessageAttachment } from './MessageAttachment';
import { Av } from './Av';
import { B } from '@/shared/presentation/theme/brand/B';
import './workspace.css';

type Mode = 'PADRE' | 'TERAPEUTA';
const EMPTY_ATTACHMENT_DRAFT: MessageAttachmentDraft = { file: null, fileError: '', requestKey: null };

export function MessagesCenter({ mode }: { mode: Mode }) {
  const { user } = useAuth();
  return <MessagesWorkspace key={`${user?.id_usuario}-${mode}`} mode={mode} />;
}

function MessagesWorkspace({ mode }: { mode: Mode }) {
  const { user } = useAuth();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showList, setShowList] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const conversationButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const lastOpenedTriggerRef = useRef<HTMLButtonElement | null>(null);
  const detailsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const detailsDrawerRef = useRef<HTMLElement | null>(null);
  const closeDetailsButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeDetails = useCallback(() => {
    setShowDetails(false);
    detailsTriggerRef.current?.focus();
  }, []);
  const toggleDetails = useCallback(() => {
    setShowDetails(prev => {
      if (!prev) {
        detailsTriggerRef.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
        return true;
      }
      return false;
    });
  }, []);
  useEffect(() => {
    if (!showDetails) return;
    closeDetailsButtonRef.current?.focus();
    const getFocusable = () => Array.from(
      detailsDrawerRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      ) ?? []
    ).filter(el => el.getAttribute('aria-hidden') !== 'true');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDetails();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        detailsDrawerRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (!active || active === first || !detailsDrawerRef.current?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !detailsDrawerRef.current?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showDetails, closeDetails]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [attachmentDrafts, setAttachmentDrafts] = useState<Record<number, MessageAttachmentDraft>>({});
  const [sharedFilesState, setSharedFilesState] = useState<SharedFilesState | null>(null);
  const handleSharedFilesChange = useCallback((state: SharedFilesState) => {
    setSharedFilesState(state);
  }, []);
  const contacts = useRemote(['message-contacts'], signal => readAllPages(offset => messagingService.contacts(offset, signal), signal));
  const conversations = useInfiniteQuery({ queryKey: [user?.id_usuario, 'conversations'], initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => messagingService.conversations(pageParam, signal),
    getNextPageParam: page => page.next_before_id ?? undefined, enabled: !!user, retry: false });
  const open = useWrite(async (contact: Contact) => { const row = await messagingService.open(contact); setActiveId(row.id_conversacion); setShowList(false); });
  const rows = conversations.isError ? [] : [...new Map(conversations.data?.pages.flatMap(page => page.items).map(row => [row.id_conversacion, row]) ?? []).values()];
  const counterpart = (row: Contact) => mode === 'PADRE' ? row.terapeuta_nombre : row.tutor_nombre;
  const openError = open.error instanceof ApiError && (open.error.status === 0 || open.error.status >= 500) ? new Error(`${open.error.message}. No se confirmó la apertura. Actualiza la lista antes de reintentar.`) : open.error;
  const availableContacts = contacts.data?.filter(contact => !rows.some(row => row.id_tutor === contact.id_tutor && row.id_terapeuta === contact.id_terapeuta)) ?? [];
  const activeConversation = rows.find(row => row.id_conversacion === activeId);
  const activeAttachmentDraft = activeId === null ? EMPTY_ATTACHMENT_DRAFT : attachmentDrafts[activeId] ?? EMPTY_ATTACHMENT_DRAFT;
  const updateAttachmentDraft = (patch: Partial<MessageAttachmentDraft>) => {
    if (activeId === null) return;
    setAttachmentDrafts(current => ({
      ...current,
      [activeId]: { ...(current[activeId] ?? EMPTY_ATTACHMENT_DRAFT), ...patch },
    }));
  };
  const visibleRows = rows.filter(row => counterpart(row).toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()));
  const quickRows = visibleRows.slice(0, 3);
  const quickContacts = availableContacts.slice(0, 3);
  const initials = (name?: string) => name?.split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase() || 'AS';
  const roleLabel = mode === 'PADRE' ? 'Terapeuta asignado' : 'Familia asignada';
  const isTherapist = mode === 'TERAPEUTA';
  const activeSharedFiles = activeId !== null && sharedFilesState?.conversationId === activeId ? sharedFilesState : null;
  const attachmentTypeLabel = (mime: string) => {
    if (mime.startsWith('image/')) return 'Imagen';
    if (mime.startsWith('audio/')) return 'Audio';
    if (mime.startsWith('video/')) return 'Video';
    if (mime === 'application/pdf') return 'PDF';
    return mime.split('/')[1]?.toUpperCase() || 'Archivo';
  };
  return <div className={`messages-center ${isTherapist ? 'messages-center--therapist p-4 sm:p-8 mx-auto pb-24 md:pb-4' : 'messages-center--family family-messages-center'}`}>
    {!isTherapist && <h1 className="sr-only">Mensajes</h1>}
    <div className={`messages-workspace messages-shell relative grid md:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_220px] md:h-[calc(100dvh-108px)] md:max-h-[calc(100dvh-108px)] asha-card overflow-hidden ${isTherapist && activeId === null ? 'messages-workspace--empty' : ''}`}>
      <aside aria-label="Conversaciones" className={`messages-sidebar ${showList ? 'block' : 'hidden'} md:block md:h-full md:min-h-0 md:overflow-y-auto min-w-0`}>
        <div className="messages-sidebar-heading"><div><p className="messages-panel-kicker">Bandeja</p><h2 className="font-display font-semibold text-ink">Conversaciones</h2></div>
          <Btn size="sm" variant="ghost" title="Actualizar lista" className="messages-icon-button" disabled={conversations.isFetching || contacts.isFetching} onClick={() => { void conversations.refetch(); void contacts.refetch(); }}><RefreshCw size={17} aria-hidden="true" /></Btn></div>
        <label className="messages-search-hint" htmlFor="conversation-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Buscar una conversación</span><input ref={searchInputRef} id="conversation-search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Busca una conversación" /></label>
        <RemoteFeedback pending={conversations.isPending} error={conversations.error} retry={() => void conversations.refetch()} />
        {conversations.isSuccess && rows.length === 0 && <div className="messages-empty-list"><MessageCircle size={22} aria-hidden="true" /><p>Todavía no tienes conversaciones.</p></div>}
        {conversations.isSuccess && rows.length > 0 && visibleRows.length === 0 && searchQuery.trim() && (
          <div role="status" className="messages-empty-list">
            <Search size={22} aria-hidden="true" />
            <p>No encontramos conversaciones para “{searchQuery.trim()}”.</p>
            <button type="button" className="min-h-11 rounded-xl px-3 text-sm font-bold text-violet-700 hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" onClick={() => {
              setSearchQuery('');
              requestAnimationFrame(() => searchInputRef.current?.focus());
            }}>Limpiar búsqueda</button>
          </div>
        )}
        <ul className="messages-contact-list">{visibleRows.map(row => <li key={row.id_conversacion}><button ref={el => { conversationButtonRefs.current[row.id_conversacion] = el; }} aria-pressed={activeId === row.id_conversacion} onClick={event => { lastOpenedTriggerRef.current = event.currentTarget; setActiveId(row.id_conversacion); setShowList(false); }}
          className={`messages-contact-card ${activeId === row.id_conversacion ? 'is-active' : ''}`}>
          <Av initials={initials(counterpart(row))} color={activeId === row.id_conversacion ? B.violet : B.teal} size="md" /><span className="messages-contact-copy"><span className="font-bold text-sm text-ink break-words block">{counterpart(row)}</span><span className="text-xs text-ink-2">{row.puede_enviar ? 'Asignación activa' : 'Solo lectura'}</span></span><span className="messages-contact-state" aria-hidden="true"><CheckCircle2 size={15} /></span></button></li>)}</ul>
        {conversations.hasNextPage && <Btn variant="outline" className="w-full mt-3" disabled={conversations.isFetching} onClick={() => void conversations.fetchNextPage()}>Más conversaciones</Btn>}
        <div className="mt-4 border-t-2 border-line pt-3">
        {availableContacts.length > 0 && <p className="mb-2 text-xs font-bold text-ink-3">Iniciar conversación</p>}
        <RemoteFeedback pending={contacts.isPending || open.isPending} error={contacts.error || openError} retry={contacts.isError ? () => void contacts.refetch() : undefined} />
        {contacts.isSuccess && contacts.data?.length === 0 && (
          <p className="text-xs text-ink-3 py-1">
            {rows.length > 0
              ? 'No hay otras asignaciones activas disponibles para iniciar una conversación.'
              : 'No hay asignaciones activas disponibles para iniciar una conversación.'}
          </p>
        )}
        {!contacts.isError && availableContacts.length > 0 && <ul className="messages-contact-list">{availableContacts.map(contact => <li key={`${contact.id_tutor}-${contact.id_terapeuta}`}><button className="messages-new-contact" disabled={open.isPending} onClick={event => { lastOpenedTriggerRef.current = event.currentTarget; void open.submit(contact); }}><Av initials={initials(counterpart(contact))} color={B.orange} size="sm" /><span><span className="font-bold text-sm text-ink block">{counterpart(contact)}</span><span className="text-xs text-ink-2">Abrir conversación</span></span><MessageCircle size={16} aria-hidden="true" /></button></li>)}</ul>}
        {contacts.isSuccess && availableContacts.length === 0 && !!contacts.data?.length && <p className="text-xs text-ink-3 py-1">Tus contactos ya están en la lista de conversaciones.</p>}
        </div>
      </aside>
      <section aria-label="Chat seleccionado" className={`messages-thread-panel ${showList ? 'hidden' : 'flex'} md:flex md:h-full md:min-h-0 md:overflow-hidden min-w-0`}>
        {activeId === null ? <div className="message-welcome relative flex-1 min-h-0 overflow-y-auto">
          {!isTherapist && (
            <div className="absolute right-0 top-0 xl:hidden">
              <Btn size="sm" variant="outline" className="min-h-11 text-sm" aria-expanded={showDetails} onClick={toggleDetails}>
                <Info size={16} aria-hidden="true" />
                Detalles
              </Btn>
            </div>
          )}
          <img src="/illustrations/optimized/family-ashi-wave-v88-640-7b2299d9a4.webp" alt="Ashi" className="w-36 h-auto mb-4 select-none" />
          <p className="messages-panel-kicker">Tu espacio de acompañamiento</p>
          <h2 className="font-display text-2xl font-semibold text-ink mt-1">Conecta con {mode === 'PADRE' ? 'tu terapeuta' : 'las familias'}</h2>
          <p className="text-sm text-ink-2 mt-1">Selecciona una conversación o inicia una con una asignación activa.</p>
          {isTherapist && (quickRows.length > 0 || quickContacts.length > 0) && <div className="message-welcome-quick">
            <p className="message-welcome-quick-title">{quickRows.length ? 'Retoma una conversación' : 'Inicia una conversación'}</p>
            <div className="message-welcome-quick-list">
              {quickRows.map(row => <button key={row.id_conversacion} type="button" className="message-welcome-quick-card" aria-label={`Abrir conversación con ${counterpart(row)}`} onClick={() => { setActiveId(row.id_conversacion); setShowList(false); }}>
                <Av initials={initials(counterpart(row))} color={B.teal} size="sm" />
                <span className="message-welcome-quick-copy"><strong>{counterpart(row)}</strong><small>{row.puede_enviar ? 'Asignación activa' : 'Solo lectura'}</small></span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>)}
              {!quickRows.length && quickContacts.map(contact => <button key={`${contact.id_tutor}-${contact.id_terapeuta}`} type="button" className="message-welcome-quick-card" disabled={open.isPending} onClick={() => void open.submit(contact)}>
                <Av initials={initials(counterpart(contact))} color={B.orange} size="sm" />
                <span className="message-welcome-quick-copy"><strong>{counterpart(contact)}</strong><small>Iniciar chat</small></span>
                <MessageCircle size={17} aria-hidden="true" />
              </button>)}
            </div>
          </div>}
          {mode === 'PADRE' && <div className="message-welcome-note mt-6">
            <ShieldCheck size={17} className="text-ok shrink-0" aria-hidden="true" />
            <span>Tus mensajes y archivos se guardan de forma segura en cada conversación.</span>
          </div>}
        </div> :
          <MessageThread key={`${user?.id_usuario}-${activeId}`} id={activeId} conversationSummary={activeConversation} draft={drafts[activeId] ?? ''} setDraft={value => setDrafts(current => ({ ...current, [activeId]: value }))} attachmentDraft={activeAttachmentDraft} setAttachmentDraft={updateAttachmentDraft} onBack={() => { setShowList(true); setShowDetails(false); requestAnimationFrame(() => { const target = conversationButtonRefs.current[activeId] ?? (lastOpenedTriggerRef.current?.isConnected ? lastOpenedTriggerRef.current : null) ?? searchInputRef.current; target?.focus(); }); }} showDetails={showDetails} onToggleDetails={toggleDetails} onSharedFilesChange={handleSharedFilesChange} />}
      </section>
      {showDetails && (
        <button type="button" aria-label="Cerrar detalles" className="xl:hidden absolute inset-0 z-20 bg-ink/20" onClick={closeDetails} />
      )}
      <aside ref={detailsDrawerRef} tabIndex={showDetails ? -1 : undefined} role={showDetails ? 'dialog' : undefined} aria-modal={showDetails ? true : undefined} aria-label="Detalles de la conversación" className={`messages-context !gap-3.5 !p-4 xl:h-full xl:min-h-0 xl:overflow-y-auto ${showDetails ? 'flex absolute inset-y-0 right-0 z-30 w-72 max-w-[85vw] xl:static xl:w-auto' : 'hidden xl:flex'} ${isTherapist && activeId === null ? 'messages-context--empty' : ''}`}>
        <div className="messages-context-profile !pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="messages-context-icon !w-9 !h-9 !mb-2"><UserRound size={17} aria-hidden="true" /></div>
            <button ref={closeDetailsButtonRef} type="button" aria-label="Cerrar detalles" className="xl:hidden grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface text-ink-2 hover:bg-violet-50 hover:text-ink" onClick={closeDetails}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="messages-panel-kicker">Detalles</p>
          <h2>{activeConversation ? counterpart(activeConversation) : 'Tu comunicación'}</h2>
          <p>{activeConversation ? roleLabel : 'Acompañamiento ASHAKids'}</p>
        </div>
        <div className="messages-context-section !pb-3"><p className="messages-context-label !mb-1.5">Estado</p><div className="messages-context-row"><span className="messages-status-dot" aria-hidden="true" />{activeConversation?.puede_enviar ? 'Asignación activa' : activeConversation ? 'Solo lectura' : 'Listo para conversar'}</div></div>
        <div className="messages-context-section !pb-3">
          <p className="messages-context-label !mb-1.5"><Paperclip size={14} aria-hidden="true" /> Archivos compartidos</p>
          {activeId !== null && (!activeSharedFiles || activeSharedFiles.status === 'loading') ? (
            <div role="status" className="messages-context-empty !gap-1.5"><FileText size={18} aria-hidden="true" /><span>Cargando archivos compartidos…</span></div>
          ) : activeId !== null && activeSharedFiles?.status === 'error' ? (
            <div role="alert" className="messages-context-empty !gap-2 flex-col items-start">
              <div className="flex items-center gap-1.5 text-danger-ink">
                <FileText size={18} aria-hidden="true" className="shrink-0" />
                <span>No se pudieron cargar los archivos compartidos.</span>
              </div>
              {activeSharedFiles.retry && (
                <Btn size="sm" variant="outline" className="min-h-11 text-xs" onClick={activeSharedFiles.retry}>
                  <RefreshCw size={14} aria-hidden="true" />
                  Reintentar
                </Btn>
              )}
            </div>
          ) : activeId !== null && activeSharedFiles?.status === 'ready' && activeSharedFiles.items.length > 0 ? (
            <ul aria-label="Archivos compartidos" className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {activeSharedFiles.items.map(item => (
                <li key={`${item.id_mensaje}-${item.attachment.id_adjunto}`} className="rounded-xl border border-line bg-surface p-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-3 mb-1">
                    <span className="font-bold text-ink-2">{attachmentTypeLabel(item.attachment.mime_type)}</span>
                    <time dateTime={item.fecha_envio}>{new Date(item.fecha_envio).toLocaleDateString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short' })}</time>
                  </div>
                  <MessageAttachment conversation={activeId} attachment={item.attachment} contextLabel="archivos compartidos" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="messages-context-empty !gap-1.5"><FileText size={18} aria-hidden="true" /><span>Los adjuntos de la conversación aparecerán aquí.</span></div>
          )}
          {activeId !== null && activeSharedFiles?.hasMoreHistory && (
            <p className="text-xs text-ink-3 mt-2 leading-relaxed">
              Solo se muestran los archivos de los mensajes cargados. Usa «Cargar mensajes anteriores» en el chat para revisar más historial.
            </p>
          )}
        </div>
        <div className="messages-context-section messages-context-safe !pb-3"><ShieldCheck size={17} aria-hidden="true" /><span>Espacio privado para tu familia.</span></div>
        <div className="messages-context-footer"><Archive size={14} aria-hidden="true" /> Historial de conversación</div>
      </aside>
    </div>
  </div>;
}
