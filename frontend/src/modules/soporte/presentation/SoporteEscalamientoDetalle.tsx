import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { soporteService } from '../infrastructure/soporteService';
import type { TicketSoporte } from '../domain/soporte';
import { IncidentThread, formatIncidentDate } from '@/shared/presentation/components/common/IncidentThread';
import { IncidentStatusBadge } from '@/shared/presentation/components/common/IncidentTableBadges';
import { StateView } from '@/shared/presentation/components/common/StateView';

interface SoporteEscalamientoDetalleProps {
  id: number;
  onClose?: () => void;
}

export function SoporteEscalamientoDetalle({ id, onClose }: SoporteEscalamientoDetalleProps) {
  const [ticket, setTicket] = useState<TicketSoporte | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setTicket(null);
    setError('');
    setLoading(true);
    if (!Number.isSafeInteger(id) || id < 1) {
      setError('Identificador de solicitud inválido.');
      setLoading(false);
      return () => controller.abort();
    }
    soporteService
      .obtenerEscalamiento(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTicket(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar la solicitud.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reloadCount]);

  const loadNotas = useCallback(async (ticketId: number, signal?: AbortSignal) => {
    const data = await soporteService.notasEscalamiento(ticketId, signal);
    return { items: (data.items || []).filter((note) => !note.interna) };
  }, []);

  const replyPublica = useCallback(
    (ticketId: number, contenido: string) => soporteService.responderEscalamiento(ticketId, contenido),
    []
  );

  if (loading) return <StateView variant="loading" text="Cargando detalle…" />;
  if (error && !ticket) return <StateView variant="error" message={error} onRetry={() => setReloadCount((c) => c + 1)} />;
  if (!ticket) return null;

  return (
    <div className="space-y-4">
      <section className="asha-card space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black text-violet-600">{ticket.ticket}</span>
              {ticket.titulo && ticket.titulo !== ticket.tipo && (
                <span className="text-xs font-bold text-ink-3">· {ticket.tipo}</span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1 break-words">
              {ticket.titulo || ticket.tipo}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              aria-label="Cerrar detalle"
              onClick={onClose}
              className="w-11 h-11 shrink-0 rounded-full bg-surface border-2 border-line text-ink-2 hover:text-ink hover:bg-violet-50 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <IncidentStatusBadge estado={ticket.estado} />
          <span className="text-xs font-bold text-ink-3">
            Creada: {formatIncidentDate(ticket.fecha_creacion)}
          </span>
        </div>

        <p className="whitespace-pre-wrap break-words text-sm text-ink-2 bg-surface-2 rounded-2xl border-2 border-line p-4">
          {ticket.descripcion}
        </p>
      </section>

      <section className="asha-card p-5">
        <IncidentThread id={ticket.id_incidencia} load={loadNotas} reply={replyPublica} allowInternal={false} />
      </section>
    </div>
  );
}
