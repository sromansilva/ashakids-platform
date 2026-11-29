import { useId, useState, useRef, useEffect } from 'react';
import { Bell, Check, ChevronDown, UserPlus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useWrite } from '@/shared/application/hooks/useRemoteData';
import { notificationsService } from '@/modules/comunicacion/infrastructure/notificationsService';
import type { View } from '@/shared/domain/types/navigation';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { isMeetingUrl } from './VirtualMeeting';

/** Avisos del flujo terapeuta-familia: llevan directo a la cita con una acción concreta. */
const familyActions: Record<string, string> = {
  MUESTRA_SOLICITADA: 'Grabar ahora',
  REPORTE_PUBLICADO: 'Ver reporte',
  SESION_INICIADA: 'Ver cita',
};

const date = (value: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));

export function NotificationCenter({ go, compact = false, focusManaged = false }: { go: (view: View) => void; compact?: boolean; focusManaged?: boolean }) {
  const { user, role } = useAuth();
  const routerNavigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [unread, setUnread] = useState(false);
  const [launchMessage, setLaunchMessage] = useState<{ reservationId: number; text: string } | null>(null);
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef(false);

  const query = useQuery({
    queryKey: [user?.id_usuario, 'notifications', offset, unread],
    queryFn: ({ signal }) => notificationsService.inbox(offset, unread, signal),
    enabled: !!user,
    refetchInterval: 30000,
  });

  const read = useWrite((id: number) => notificationsService.read(id));
  const all = useWrite(() => notificationsService.readAll());
  const count = query.data?.sin_leer ?? 0;
  const items = query.error ? [] : query.data?.items ?? [];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  useEffect(() => {
    if (open && focusManaged) panelRef.current?.focus();
  }, [open, focusManaged]);

  useEffect(() => {
    if (!open && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup={focusManaged ? 'dialog' : undefined}
        aria-label={`Notificaciones${query.error ? ', sin conexión' : query.data ? `, ${count} sin leer` : ''}`}
        onClick={() => setOpen((v) => !v)}
        className={`notification-center__trigger flex items-center ${compact ? 'gap-1.5 px-2' : 'gap-2.5 px-3'} py-1.5 rounded-2xl border border-[#E8E5F4] bg-white text-xs font-bold text-[#594A6F] shadow-sm transition-all hover:border-violet-200 hover:bg-violet-50/70 active:scale-[.98] in-data-[role=terapeuta]:min-h-[var(--ak-hit)] in-data-[role=terapeuta]:rounded-ak-control in-data-[role=terapeuta]:border-ak-border in-data-[role=terapeuta]:bg-ak-surface-card in-data-[role=terapeuta]:text-ak-text-2 in-data-[role=terapeuta]:shadow-ak-0 in-data-[role=terapeuta]:hover:bg-ak-accent-soft in-data-[role=terapeuta]:hover:text-ak-accent`}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#F2EDFF] text-[#6B46FE] in-data-[role=terapeuta]:rounded-ak-control in-data-[role=terapeuta]:bg-ak-accent-soft in-data-[role=terapeuta]:text-ak-accent"><Bell size={15} /></span>
        <span className={compact ? 'hidden sm:inline' : undefined}>Notificaciones</span>
        {query.error ? (
          <span className={`${compact ? 'hidden sm:inline ' : ''}text-red-700 font-bold`}>Sin conexión</span>
        ) : query.isPending ? (
          <span className={compact ? 'hidden sm:inline' : undefined}>Cargando…</span>
        ) : (
          <span aria-label={`${count} sin leer`} className="notification-center__count inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#EDE9FE] px-2 text-[11px] font-black tabular-nums text-[#6B46FE] in-data-[role=terapeuta]:rounded-ak-pill in-data-[role=terapeuta]:bg-ak-accent-soft in-data-[role=terapeuta]:text-ak-accent-text">{count}</span>
        )}
        <ChevronDown size={14} className={`${compact ? 'hidden sm:block ' : ''}transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role={focusManaged ? 'dialog' : undefined}
          aria-labelledby={focusManaged ? `${panelId}-title` : undefined}
          tabIndex={focusManaged ? -1 : undefined}
          className="notification-center__panel absolute right-0 top-full mt-2 w-[340px] sm:w-[420px] max-w-[90vw] bg-white border border-[#E8E5F4] rounded-2xl shadow-xl z-50 p-4 sm:p-5 text-[#1C1135] in-data-[role=terapeuta]:border-ak-border in-data-[role=terapeuta]:rounded-ak-card in-data-[role=terapeuta]:bg-ak-surface-card in-data-[role=terapeuta]:text-ak-text in-data-[role=terapeuta]:shadow-ak-pop in-data-[role=terapeuta]:z-[var(--ak-z-dialog)]"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              if (focusManaged) {
                e.preventDefault();
                e.stopPropagation();
                restoreFocusRef.current = true;
              }
              setOpen(false);
              return;
            }
            if (!focusManaged || e.key !== 'Tab') return;

            const panel = panelRef.current;
            const focusable = panel?.querySelectorAll<HTMLElement>(
              'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
            );
            const first = focusable?.[0];
            const last = focusable?.[focusable.length - 1];
            if (!first || !last) {
              e.preventDefault();
              panel?.focus();
            } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }}
        >
          <div className="flex justify-between gap-3 flex-wrap items-center pb-3 border-b border-[#E8E5F4] in-data-[role=terapeuta]:border-ak-border-subtle">
            <h2 id={`${panelId}-title`} className="text-base font-extrabold text-[#1C1135] in-data-[role=terapeuta]:text-ak-text">Notificaciones</h2>
            <Btn variant="outline" size="sm" onClick={() => { setOpen(false); go(role === 'PADRE' ? 'padre/config' : role === 'ADMIN' ? 'admin/config' : 'terapeuta/config'); }}>
              Configurar avisos
            </Btn>
          </div>

          <div className="mt-3 flex gap-2 justify-between items-center text-xs">
            <label className="flex items-center gap-1.5 font-bold text-[#615274] cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#6B46FE] rounded in-data-[role=terapeuta]:accent-ak-accent"
                checked={unread}
                onChange={(e) => {
                  setUnread(e.target.checked);
                  setOffset(0);
                }}
              />
              Solo sin leer
            </label>
            <div className="flex gap-2">
              <Btn size="sm" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
                Actualizar
              </Btn>
              <Btn
                size="sm"
                variant="outline"
                disabled={!count || all.isPending || !!query.error}
                onClick={() => void all.submit(undefined)}
              >
                Leídas
              </Btn>
            </div>
          </div>

          <RemoteFeedback
            pending={query.isPending}
            error={query.error || read.error || all.error}
            retry={() => void query.refetch()}
          />

          {query.isSuccess && !query.error && (
            items.length ? (
              <ul className="mt-3 divide-y divide-[#E8E5F4] max-h-[48vh] overflow-y-auto pr-1 in-data-[role=terapeuta]:divide-ak-border-subtle">
                {items.map((item) => (
                  <li key={item.id_notificacion} className="py-3 space-y-1.5">
                    <div className="flex gap-2 items-center justify-between">
                      <h3 className="font-extrabold text-xs text-[#1C1135] in-data-[role=terapeuta]:text-ak-text">{item.titulo}</h3>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.leida_en ? 'text-[#615274] bg-gray-100 in-data-[role=terapeuta]:text-ak-text-2 in-data-[role=terapeuta]:bg-ak-surface-sunken' : 'text-[#6B46FE] bg-[#EDE9FE] in-data-[role=terapeuta]:text-ak-accent-text in-data-[role=terapeuta]:bg-ak-accent-soft'}`}>
                        {item.leida_en ? 'Leída' : 'Sin leer'}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#615274] break-words in-data-[role=terapeuta]:text-ak-text-2">{item.texto}</p>
                    <time className="block text-[11px] text-[#9E95B7] in-data-[role=terapeuta]:text-ak-text-muted" dateTime={item.fecha_creacion}>
                      {date(item.fecha_creacion)}
                    </time>
                    <div className="flex gap-2 pt-1">
                      {item.tipo === 'SOLICITUD_ACCESO' && role === 'ADMIN' && (
                        <Btn size="sm" onClick={() => { setOpen(false); routerNavigate('/admin/solicitudes'); }}>
                          <UserPlus size={14} className="mr-1" /> Ver solicitudes
                        </Btn>
                      )}
                      {item.id_reserva && role === 'PADRE' && familyActions[item.tipo] && (
                        <Btn size="sm" onClick={() => { setOpen(false); routerNavigate(`/padre/agenda?cita=${item.id_reserva}`); }}>
                          {familyActions[item.tipo]}
                        </Btn>
                      )}
                      {item.id_reserva && !(role === 'PADRE' && familyActions[item.tipo]) && (
                        <Btn size="sm" variant="outline" onClick={() => { setOpen(false); go(role === 'PADRE' ? 'padre/agenda' : role === 'ADMIN' ? 'admin/citas' : 'terapeuta/agenda'); }}>
                          Ver agenda
                        </Btn>
                      )}
                      {role === 'PADRE' && item.meet_url && (
                        <a
                          className="inline-flex h-8 items-center justify-center rounded-xl border border-[#E8E5F4] px-3 text-[11px] font-bold text-[#594A6F] transition-colors hover:bg-violet-50"
                          href={item.meet_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Entrar a la reunión
                        </a>
                      )}
                      {(role === 'ADMIN' || role === 'TERAPEUTA') && item.id_reserva && (
                        <Btn size="sm" variant="outline" onClick={() => {
                          const base = role === 'ADMIN' ? '/admin/sesion/espera' : '/terapeuta/sesion/espera';
                          const launchPath = `${base}/${item.id_reserva}`;
                          const hasValidMeet = isMeetingUrl(item.meet_url);
                          if (hasValidMeet) window.open(`${launchPath}/meet`, '_blank', 'noopener,noreferrer');
                          setLaunchMessage({
                            reservationId: item.id_reserva!,
                            text: `${hasValidMeet ? 'Se abrió la sala de espera de Meet y se redirige al espacio profesional' : 'Redirigiendo al espacio profesional; falta un enlace de Meet válido'}; el panel respetará la hora de la cita.`,
                          });
                          setOpen(false);
                          routerNavigate(role === 'TERAPEUTA' ? '/terapeuta/sesion' : `${launchPath}/panel`);
                        }}>
                          Preparar inicio de reunión
                        </Btn>
                      )}
                      {item.id_conversacion && (
                        <Btn size="sm" variant="outline" onClick={() => { setOpen(false); go(role === 'PADRE' ? 'padre/mensajes' : 'terapeuta/mensajes'); }}>
                          Ver mensajes
                        </Btn>
                      )}
                      {!item.leida_en && (
                        <Btn
                          size="sm"
                          variant="outline"
                          disabled={read.isPending}
                          onClick={() => void read.submit(item.id_notificacion)}
                        >
                          <Check size={12} className="mr-1" />
                          Marcar como leída
                        </Btn>
                      )}
                    </div>
                    {launchMessage?.reservationId === item.id_reserva && (role === 'ADMIN' || role === 'TERAPEUTA') && (
                      <p role="status" className="text-[11px] font-semibold text-violet-800 in-data-[role=terapeuta]:text-ak-accent-text">{launchMessage.text}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-xs text-[#615274]">
                {unread ? 'No tienes notificaciones sin leer.' : 'Todavía no tienes notificaciones.'}
              </p>
            )
          )}

          <div className="mt-3 pt-2 border-t border-[#E8E5F4] flex justify-between gap-2 in-data-[role=terapeuta]:border-ak-border-subtle">
            <Btn
              size="sm"
              variant="outline"
              disabled={!offset || query.isFetching}
              onClick={() => setOffset((v) => Math.max(0, v - 20))}
            >
              Recientes
            </Btn>
            <Btn
              size="sm"
              variant="outline"
              disabled={offset + 20 >= (query.data?.total ?? 0) || query.isFetching || !!query.error}
              onClick={() => setOffset((v) => v + 20)}
            >
              Anteriores
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
