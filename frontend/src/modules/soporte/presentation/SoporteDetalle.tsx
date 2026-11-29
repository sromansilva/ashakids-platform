import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { soporteService } from '../infrastructure/soporteService';
import { estadosSoporte, type EstadoSoporte, type TicketSoporte } from '../domain/soporte';
import { IncidentThread } from '@/shared/presentation/components/common/IncidentThread';
import { ArrowLeft, Clock, Calendar, CheckCircle, AlertCircle } from 'lucide-react';

function PriorityBadge({ priority }: { priority: number }) {
  if (priority === 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
        <span aria-hidden="true">↑</span> Alta
      </span>
    );
  }
  if (priority === 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
        <span aria-hidden="true">—</span> Media
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-extrabold text-sky-700">
      <span aria-hidden="true">↓</span> Baja
    </span>
  );
}

export function SoporteDetalle() {
  const { id } = useParams();
  const [ticket, setTicket] = useState<TicketSoporte | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setTicket(null);
    setError('');
    setLoading(true);
    if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) {
      setError('Identificador de incidencia inválido.');
      setLoading(false);
      return () => controller.abort();
    }
    soporteService
      .obtener(Number(id), controller.signal)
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
  }, [id]);

  return (
    <div className="space-y-6">
      {/* Botón de retorno */}
      <div>
        <Link
          to="/soporte/incidencias"
          className="inline-flex items-center gap-1.5 text-sm font-extrabold text-ak-accent hover:underline"
        >
          <ArrowLeft size={16} />
          Volver a incidencias
        </Link>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="py-12 text-center text-sm font-bold text-ak-text-muted" role="status">
          Cargando detalle…
        </div>
      )}

      {ticket && (
        <>
          {/* Tarjeta de Resumen del Ticket */}
          <section className="space-y-5 rounded-3xl border border-ak-border bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ak-border pb-4">
              <div className="flex items-center gap-3">
                <span className="text-base font-black text-ak-accent tracking-wide">{ticket.ticket}</span>
                <PriorityBadge priority={ticket.prioridad} />
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2.5 text-xs font-bold text-ak-text">
                  Estado
                  <select
                    aria-label="Estado"
                    value={ticket.estado}
                    disabled={saving}
                    className="rounded-xl border border-ak-border bg-slate-50 px-3.5 py-2 text-xs font-black text-ak-text focus:border-ak-accent focus:outline-hidden focus:ring-1 focus:ring-ak-accent disabled:opacity-50"
                    onChange={async (event) => {
                      const estado = event.target.value as EstadoSoporte;
                      setSaving(true);
                      setError('');
                      try {
                        setTicket(await soporteService.estado(ticket.id_incidencia, estado));
                      } catch (cause) {
                        setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el estado.');
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    {estadosSoporte.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </select>
                </label>
                {saving && (
                  <span role="status" className="text-xs font-bold text-ak-accent animate-pulse">
                    Guardando estado…
                  </span>
                )}
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-black text-ak-text tracking-tight">{ticket.tipo}</h1>
              <div className="mt-3 rounded-2xl bg-slate-50/70 border border-ak-border p-4">
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ak-text">
                  {ticket.descripcion}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-ak-text-subtle pt-2">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} />
                Creada: {new Date(ticket.fecha_creacion).toLocaleString('es-PE')}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                Prioridad: {['', 'Baja', 'Media', 'Alta'][ticket.prioridad]}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <CheckCircle size={14} />
                Estado actual: {ticket.estado}
              </span>
            </div>
          </section>

          {/* Hilo de Respuestas y Notas Internas */}
          <IncidentThread
            key={ticket.id_incidencia}
            id={ticket.id_incidencia}
            load={soporteService.notas}
            reply={soporteService.responder}
          />
        </>
      )}
    </div>
  );
}
