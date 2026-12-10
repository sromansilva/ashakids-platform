import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { soporteService } from '../infrastructure/soporteService';
import type { TicketSoporte } from '../domain/soporte';
import { formatIncidentDate } from '@/shared/presentation/components/common/IncidentThread';
import { IncidentStatusBadge } from '@/shared/presentation/components/common/IncidentTableBadges';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { SplitView } from '@/shared/presentation/components/common/SplitView';
import { StateView } from '@/shared/presentation/components/common/StateView';
import { SoporteEscalamientoDetalle } from './SoporteEscalamientoDetalle';

interface SoporteEscalamientosProps {
  refreshTrigger?: number;
}

export function SoporteEscalamientos({ refreshTrigger = 0 }: SoporteEscalamientosProps) {
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<TicketSoporte[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    soporteService
      .listarEscalamientos({ offset, limit: 30 }, controller.signal)
      .then((data) => {
        if (!Array.isArray(data.items) || typeof data.total !== 'number') {
          throw new Error('Respuesta inválida de las solicitudes a Administración.');
        }
        if (!controller.signal.aborted) {
          if (data.total > 0 && offset >= data.total) {
            setOffset(Math.floor((data.total - 1) / 30) * 30);
            return;
          }
          setItems(data.items);
          setTotal(data.total);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(cause instanceof Error ? cause.message : 'No se pudieron cargar las solicitudes.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [offset, refresh, refreshTrigger]);

  useEffect(() => {
    if (loading || selectedId === null) return;
    if (!items.some((ticket) => ticket.id_incidencia === selectedId)) {
      setSelectedId(null);
    }
  }, [items, loading, selectedId]);

  const listContent = (
    <div className="space-y-4">
      {!items.length ? (
        <StateView
          variant="empty"
          title="Aún no hay solicitudes enviadas"
          description="Cuando envíes una solicitud de permisos o acceso a Administración, aparecerá aquí."
        />
      ) : (
        <div className="asha-card overflow-hidden">
          <ul className="divide-y divide-line">
            {items.map((ticket) => {
              const isSelected = selectedId === ticket.id_incidencia;
              return (
                <li key={ticket.id_incidencia}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(ticket.id_incidencia)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full text-left px-4 py-3 sm:min-h-[60px] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-600 ${
                      isSelected ? 'bg-violet-50' : 'hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <span className="font-mono text-xs font-black text-violet-600">{ticket.ticket}</span>
                      <div className="flex items-center gap-1.5 sm:hidden">
                        <IncidentStatusBadge estado={ticket.estado} />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                      <span className="font-bold text-xs text-ink truncate shrink-0 max-w-full sm:max-w-[180px]">
                        {ticket.titulo || ticket.tipo}
                      </span>
                      <span className="text-xs text-ink-2 truncate min-w-0 flex-1">
                        {ticket.descripcion}
                      </span>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 text-xs">
                      <span className="text-ink-3 text-[11px] whitespace-nowrap">
                        {formatIncidentDate(ticket.fecha_creacion)}
                      </span>
                      <span className="hidden sm:inline-flex">
                        <IncidentStatusBadge estado={ticket.estado} />
                      </span>
                      <ChevronRight size={15} className="text-violet-600 shrink-0 hidden sm:inline" aria-hidden="true" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!loading && !error && total > 30 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-3">
            <Btn variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 30))}>
              Anterior
            </Btn>
            <Btn variant="outline" disabled={offset + 30 >= total} onClick={() => setOffset(offset + 30)}>
              Siguiente
            </Btn>
          </div>
          <span className="text-xs font-bold text-ink-3">
            Mostrando {offset + 1}–{Math.min(total, offset + 30)} de {total}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="asha-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-ink-2">
          Consulta el estado de tus solicitudes enviadas a Administración y responde en el hilo público.
        </p>
        <Btn variant="outline" className="text-violet-600" onClick={() => setRefresh((value) => value + 1)}>
          Actualizar
        </Btn>
      </div>

      {error && <StateView variant="error" message={error} onRetry={() => setRefresh((value) => value + 1)} />}

      {loading ? (
        <StateView variant="loading" text="Cargando solicitudes a Administración…" />
      ) : (
        !error && (
          <SplitView
            list={listContent}
            detailKey={selectedId}
            onCloseDetail={() => setSelectedId(null)}
            detail={
              selectedId !== null ? (
                <SoporteEscalamientoDetalle id={selectedId} onClose={() => setSelectedId(null)} />
              ) : undefined
            }
            detailLabel="Detalle de solicitud a Administración"
          />
        )
      )}
    </div>
  );
}
