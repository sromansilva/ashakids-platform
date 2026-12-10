import { useEffect, useState } from 'react';
import {
  Search,
  FileText,
  RefreshCw,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react';
import type { Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { incidentStates, type IncidentState } from '@/shared/domain/types/IncidentState';
import { formatIncidentDate, formatIncidentState } from './IncidentThread';
import { IncidentDateRangeFilter } from './IncidentDateRangeFilter';
import { IncidentStatusBadge, IncidentPriorityBadge } from './IncidentTableBadges';
import { IncidentDetailPanel } from './IncidentDetailPanel';
import { SplitView } from './SplitView';

interface IncidentsTableProps {
  items: Incidencia[];
  loading: boolean;
  onRefresh: () => void;
  canUpdateStatus?: boolean;
  onStatusChange?: (id: number, newStatus: IncidentState) => Promise<void>;
  emptyMessage?: string;
  isReceivedView?: boolean;
  onDetailOpenChange?: (isOpen: boolean) => void;
}

export function IncidentsTable({
  items,
  loading,
  onRefresh,
  canUpdateStatus = false,
  onStatusChange,
  emptyMessage = 'No se encontraron solicitudes.',
  isReceivedView = false,
  onDetailOpenChange,
}: IncidentsTableProps) {
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState<string>('TODAS');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selected, setSelected] = useState<Incidencia | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    onDetailOpenChange?.(Boolean(selected));
  }, [selected, onDetailOpenChange]);

  const filtered = items.filter((item) => {
    if (filterEstado !== 'TODAS' && item.estado !== filterEstado) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        (item.ticket && item.ticket.toLowerCase().includes(q)) ||
        (item.titulo && item.titulo.toLowerCase().includes(q)) ||
        (item.tipo && item.tipo.toLowerCase().includes(q)) ||
        (item.descripcion && item.descripcion.toLowerCase().includes(q)) ||
        (item.solicitante && item.solicitante.toLowerCase().includes(q)) ||
        (item.area_destino && item.area_destino.toLowerCase().includes(q));
      if (!match) return false;
    }

    if (startDate) {
      const start = new Date(`${startDate}T00:00:00`);
      const itemDate = new Date(item.fecha_creacion);
      if (!isNaN(itemDate.getTime()) && itemDate < start) return false;
    }

    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999`);
      const itemDate = new Date(item.fecha_creacion);
      if (!isNaN(itemDate.getTime()) && itemDate > end) return false;
    }

    return true;
  });

  const hasActiveFilters = filterEstado !== 'TODAS' || search.trim() !== '' || startDate !== '' || endDate !== '';
  const clearFilters = () => {
    setFilterEstado('TODAS');
    setSearch('');
    setStartDate('');
    setEndDate('');
  };

  const sortedItems = [...filtered].sort((a, b) => {
    const timeA = a.fecha_creacion ? new Date(a.fecha_creacion).getTime() : 0;
    const timeB = b.fecha_creacion ? new Date(b.fecha_creacion).getTime() : 0;
    return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
  });

  const getAreaLabel = (area?: string, responsable?: string, terapeutaNombre?: string | null) => {
    if (area === 'TERAPEUTA') {
      return terapeutaNombre ? `Terapeuta: ${terapeutaNombre}` : 'Terapeuta asignado';
    }
    if (area === 'SOPORTE_TECNICO') return 'Soporte técnico';
    if (area === 'ADMINISTRACION') return 'Administración';
    return responsable || 'Administración';
  };

  const getRoleLabel = (rol?: string | null) => {
    const key = (rol || '').toUpperCase();
    if (key === 'PADRE' || !key) return 'Familia';
    if (key === 'TERAPEUTA') return 'Terapeuta';
    if (key === 'ADMIN') return 'Administración';
    if (key === 'SOPORTE_TECNICO') return 'Soporte técnico';
    return rol || 'Familia';
  };

  const handleUpdate = async (id: number, newSt: IncidentState) => {
    if (!onStatusChange) return;
    setUpdatingId(id);
    setActionError('');
    try {
      await onStatusChange(id, newSt);
      if (selected && selected.id_incidencia === id) {
        setSelected({ ...selected, estado: newSt });
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Error al actualizar el estado.');
    } finally {
      setUpdatingId(null);
    }
  };

  const listContent = (
    <div className="asha-card overflow-hidden">
      {loading ? (
        <div className="py-12 text-center text-sm font-bold text-ink-3">
          <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-violet-600" />
          Cargando solicitudes...
        </div>
      ) : sortedItems.length === 0 ? (
        <div className="py-12 text-center text-ink-2 px-4">
          <FileText size={36} className="mx-auto mb-3 text-ink-4" />
          <p className="font-bold text-base text-ink">{hasActiveFilters ? 'No hay resultados para estos filtros.' : emptyMessage}</p>
          {hasActiveFilters && (
            <>
              <p className="text-xs text-ink-3 mt-1">Prueba con otra búsqueda, otro estado u otras fechas.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 mt-3 px-4 text-sm font-extrabold text-violet-700 hover:underline cursor-pointer"
              >
                Limpiar filtros
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {sortedItems.map((item) => {
            const isSelected = selected?.id_incidencia === item.id_incidencia;
            const ticketCode = item.ticket || `INC-${String(item.id_incidencia).padStart(5, '0')}`;
            const contextLabel = isReceivedView
              ? `${item.solicitante || 'Usuario'} · ${getRoleLabel(item.rol_solicitante)}`
              : getAreaLabel(item.area_destino, item.responsable, item.terapeuta_nombre);

            return (
              <li key={item.id_incidencia}>
                <button
                  type="button"
                  onClick={() => setSelected(item)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3 sm:min-h-[60px] flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-violet-50' : 'hover:bg-surface-2'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 sm:w-auto shrink-0">
                    <span className="font-mono text-xs font-black text-violet-600">{ticketCode}</span>
                    <div className="flex items-center gap-1.5 sm:hidden">
                      <IncidentPriorityBadge prioridad={item.prioridad} texto={item.prioridad_texto} />
                      <IncidentStatusBadge estado={item.estado} />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                    <span className="font-bold text-xs text-ink truncate shrink-0 max-w-full sm:max-w-[200px]">
                      {item.titulo || item.tipo}
                    </span>
                    <span className="text-xs text-ink-2 truncate min-w-0 flex-1">
                      {item.descripcion}
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 text-xs">
                    <span className="text-ink-3 truncate max-w-[160px] hidden lg:inline">{contextLabel}</span>
                    <span className="text-ink-3 text-[11px] whitespace-nowrap">
                      {formatIncidentDate(item.fecha_creacion)}
                    </span>
                    <span className="hidden sm:inline-flex">
                      <IncidentPriorityBadge prioridad={item.prioridad} texto={item.prioridad_texto} />
                    </span>
                    <span className="hidden sm:inline-flex">
                      <IncidentStatusBadge estado={item.estado} />
                    </span>
                    <ChevronRight size={15} className="text-violet-600 shrink-0 hidden sm:inline" aria-hidden="true" />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Barra única de filtros */}
      <div className={`asha-card p-3.5 flex flex-wrap items-center gap-2.5 ${selected ? 'hidden xl:flex' : ''}`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por ticket, asunto o texto..."
            aria-label="Buscar incidencias"
            className="w-full min-h-11 pl-10 pr-4 py-2 bg-surface-2 rounded-2xl text-xs font-semibold text-ink placeholder:text-ink-4 border-2 border-line focus:outline-hidden focus:border-violet-600"
          />
        </div>

        <IncidentDateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onChange={(s, e) => {
            setStartDate(s);
            setEndDate(e);
          }}
        />

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          title={sortOrder === 'desc' ? 'Orden: Más recientes primero' : 'Orden: Más antiguas primero'}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border-2 border-line bg-surface text-xs font-bold text-ink-2 hover:text-violet-600 hover:bg-surface-2 transition cursor-pointer shrink-0"
          aria-label="Alternar orden cronológico"
        >
          <ArrowUpDown size={14} className="text-violet-600" />
          <span className="hidden sm:inline">
            {sortOrder === 'desc' ? 'Más recientes' : 'Más antiguas'}
          </span>
        </button>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-ink-2 shrink-0">Estado:</span>
          {(['TODAS', ...incidentStates] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterEstado(st)}
              aria-pressed={filterEstado === st}
              className={`min-h-11 px-3 py-1.5 rounded-2xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                filterEstado === st
                  ? 'bg-violet-600 text-white asha-press asha-press-violet'
                  : 'bg-surface-2 text-ink-2 hover:bg-line'
              }`}
            >
              {st === 'TODAS' ? 'Todas' : formatIncidentState(st)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          title="Recargar"
          aria-label="Recargar"
          className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-2xl border-2 border-line text-ink-2 hover:text-violet-600 hover:bg-surface-2 transition-all ml-auto cursor-pointer"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {actionError && (
        <div role="alert" className="p-3 bg-danger-soft border-2 border-danger/25 text-danger-ink text-xs rounded-2xl font-bold">
          {actionError}
        </div>
      )}

      <SplitView
        list={listContent}
        detail={
          selected ? (
            <IncidentDetailPanel
              selected={selected}
              onClose={() => setSelected(null)}
              canUpdateStatus={canUpdateStatus}
              hasStatusHandler={Boolean(onStatusChange)}
              updatingId={updatingId}
              onUpdateStatus={handleUpdate}
              getAreaLabel={getAreaLabel}
              getRoleLabel={getRoleLabel}
            />
          ) : undefined
        }
        detailLabel="Detalle de incidencia"
        onCloseDetail={() => setSelected(null)}
        detailKey={selected?.id_incidencia ?? null}
        backLabel="Volver a incidencias"
      />
    </div>
  );
}
