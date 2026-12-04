import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { soporteService } from '../infrastructure/soporteService';
import { estadosSoporte, type TicketSoporte } from '../domain/soporte';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { formatIncidentDate, formatIncidentState } from '@/shared/presentation/components/common/IncidentThread';
import { IncidentPriorityBadge, IncidentStatusBadge } from '@/shared/presentation/components/common/IncidentTableBadges';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { SplitView } from '@/shared/presentation/components/common/SplitView';
import { StateView } from '@/shared/presentation/components/common/StateView';
import { SoporteDetallePanel } from './SoporteDetallePanel';

const field = 'min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-sm text-ink focus:border-violet-500 focus:outline-none';

export function SoporteIncidencias() {
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');
  const [prioridad, setPrioridad] = useState('');
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<TicketSoporte[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    soporteService
      .listar({ search, estado: estado || undefined, prioridad: prioridad ? Number(prioridad) : undefined, offset, limit: 30 }, controller.signal)
      .then((data) => {
        if (!Array.isArray(data.items) || typeof data.total !== 'number') {
          throw new Error('Respuesta inválida de la bandeja de soporte.');
        }
        if (!controller.signal.aborted) {
          setItems(data.items);
          setTotal(data.total);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar la bandeja.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, estado, prioridad, offset, refresh]);

  const hasFilters = search.trim() !== '' || estado !== '' || prioridad !== '';

  const listContent = (
    <div className="space-y-4">
      {!items.length ? (
        hasFilters ? (
          <StateView
            variant="no-results"
            title="No hay resultados para estos filtros"
            description="Prueba con otra búsqueda, otro estado u otra prioridad."
            onClearFilters={() => {
              setSearch('');
              setEstado('');
              setPrioridad('');
              setOffset(0);
            }}
          />
        ) : (
          <StateView
            variant="empty"
            title="Aún no hay incidencias técnicas"
            description="Cuando llegue una incidencia técnica asignada a Soporte, aparecerá aquí."
          />
        )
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
                    className={`w-full text-left px-4 py-3 sm:min-h-[60px] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-violet-50' : 'hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <span className="font-mono text-xs font-black text-violet-600">{ticket.ticket}</span>
                      <div className="flex items-center gap-1.5 sm:hidden">
                        <IncidentPriorityBadge prioridad={ticket.prioridad} />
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
                        <IncidentPriorityBadge prioridad={ticket.prioridad} />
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

      <div className="flex gap-3">
        <Btn variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 30))}>
          Anterior
        </Btn>
        <Btn variant="outline" disabled={offset + 30 >= total} onClick={() => setOffset(offset + 30)}>
          Siguiente
        </Btn>
      </div>
    </div>
  );

  return (
    <PageShell>
      <PageHeader
        title="Incidencias técnicas"
        description="Atiende y resuelve los problemas técnicos asignados a Soporte."
        meta={
          <Bdg color="violet">
            {total} {total === 1 ? 'incidencia' : 'incidencias'}
          </Bdg>
        }
        actions={
          <Btn onClick={() => setCreating(!creating)}>
            {creating ? 'Cerrar formulario' : 'Solicitar permisos a Administración'}
          </Btn>
        }
      />

      {creating && (
        <IncidentForm
          role="SOPORTE_TECNICO"
          title="Solicitud de permisos o acceso"
          subtitle="Selecciona el permiso que necesitas o describe un problema de acceso. Administración revisará la solicitud; no incluyas contraseñas ni datos clínicos."
          submitButtonText="Enviar a Administración"
          submitIncident={soporteService.crear}
        />
      )}

      <form className="asha-card p-3.5 flex flex-wrap items-end gap-3" onSubmit={(event) => event.preventDefault()}>
        <label className="flex flex-1 min-w-[200px] flex-col gap-1 text-xs font-bold text-ink">
          Buscar
          <input
            className={field}
            value={search}
            maxLength={150}
            onChange={(event) => {
              setSearch(event.target.value);
              setOffset(0);
            }}
            placeholder="Ticket, tipo o descripción"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          Estado
          <select
            className={field}
            value={estado}
            onChange={(event) => {
              setEstado(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">Todos</option>
            {estadosSoporte.map((value) => (
              <option key={value} value={value}>
                {formatIncidentState(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          Prioridad
          <select
            className={field}
            value={prioridad}
            onChange={(event) => {
              setPrioridad(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">Todas</option>
            <option value="3">Alta</option>
            <option value="2">Media</option>
            <option value="1">Baja</option>
          </select>
        </label>
        <Btn variant="outline" className="text-violet-600" onClick={() => setRefresh((value) => value + 1)}>
          Actualizar
        </Btn>
      </form>

      {error && <StateView variant="error" message={error} onRetry={() => setRefresh((value) => value + 1)} />}

      {loading ? (
        <StateView variant="loading" text="Cargando incidencias…" />
      ) : (
        !error && (
          <SplitView
            list={listContent}
            detail={
              selectedId !== null ? (
                <SoporteDetallePanel
                  id={selectedId}
                  onClose={() => setSelectedId(null)}
                  onUpdated={(updated) => {
                    setItems((prev) =>
                      prev.map((it) => (it.id_incidencia === updated.id_incidencia ? updated : it))
                    );
                  }}
                />
              ) : undefined
            }
            detailLabel="Detalle de incidencia técnica"
          />
        )
      )}
    </PageShell>
  );
}
