import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { soporteService } from '../infrastructure/soporteService';
import { estadosSoporte, type EstadoSoporte, type TicketSoporte } from '../domain/soporte';
import { IncidentThread, formatIncidentDate, formatIncidentState } from '@/shared/presentation/components/common/IncidentThread';
import { IncidentPriorityBadge, IncidentStatusBadge } from '@/shared/presentation/components/common/IncidentTableBadges';
import { StateView } from '@/shared/presentation/components/common/StateView';

interface SoporteDetallePanelProps {
  id: number;
  standalone?: boolean;
  onClose?: () => void;
  onUpdated?: (ticket: TicketSoporte) => void;
}

export function SoporteDetallePanel({ id, standalone = false, onClose, onUpdated }: SoporteDetallePanelProps) {
  const [ticket, setTicket] = useState<TicketSoporte | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setTicket(null);
    setError('');
    setLoading(true);
    if (!Number.isSafeInteger(id) || id < 1) {
      setError('Identificador de incidencia inválido.');
      setLoading(false);
      return () => controller.abort();
    }
    soporteService
      .obtener(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTicket(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar la incidencia.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reloadCount]);

  if (loading) return <StateView variant="loading" text="Cargando detalle…" />;
  if (error && !ticket) return <StateView variant="error" message={error} onRetry={() => setReloadCount((c) => c + 1)} />;
  if (!ticket) return null;

  const TitleTag = standalone ? 'h1' : 'h2';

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
            <TitleTag className="font-display text-xl sm:text-2xl font-bold text-ink mt-1 break-words">
              {ticket.titulo || ticket.tipo}
            </TitleTag>
          </div>
          {onClose && (
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to={`/soporte/incidencias/${ticket.id_incidencia}`}
                title="Abrir en vista completa"
                aria-label="Abrir en vista completa"
                className="w-11 h-11 rounded-full bg-surface border-2 border-line text-ink-2 hover:text-violet-600 hover:bg-violet-50 flex items-center justify-center transition-colors"
              >
                <ExternalLink size={16} />
              </Link>
              <button
                type="button"
                aria-label="Cerrar detalle"
                onClick={onClose}
                className="w-11 h-11 rounded-full bg-surface border-2 border-line text-ink-2 hover:text-ink hover:bg-violet-50 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <IncidentStatusBadge estado={ticket.estado} />
          <IncidentPriorityBadge prioridad={ticket.prioridad} />
          <span className="text-xs font-bold text-ink-3">
            Creada: {formatIncidentDate(ticket.fecha_creacion)}
          </span>
        </div>

        <p className="whitespace-pre-wrap break-words text-sm text-ink-2 bg-surface-2 rounded-2xl border-2 border-line p-4">
          {ticket.descripcion}
        </p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold text-ink">
          <span>Estado</span>
          <select
            aria-label="Estado"
            value={ticket.estado}
            disabled={saving}
            className="min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-violet-500 focus:outline-none"
            onChange={async (event) => {
              const estado = event.target.value as EstadoSoporte;
              setSaving(true);
              setError('');
              try {
                const updated = await soporteService.estado(ticket.id_incidencia, estado);
                setTicket(updated);
                onUpdated?.(updated);
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el estado.');
              } finally {
                setSaving(false);
              }
            }}
          >
            {estadosSoporte.map((estado) => (
              <option key={estado} value={estado}>
                {formatIncidentState(estado)}
              </option>
            ))}
          </select>
        </label>

        {saving && (
          <p role="status" className="text-xs font-bold text-ink-2">
            Guardando estado…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger-ink">
            {error}
          </p>
        )}
      </section>

      <section className="asha-card p-5">
        <IncidentThread key={ticket.id_incidencia} id={ticket.id_incidencia} load={soporteService.notas} reply={soporteService.responder} />
      </section>
    </div>
  );
}
