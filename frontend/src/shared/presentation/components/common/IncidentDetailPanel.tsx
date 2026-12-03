import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { incidenciasService, type Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { incidentStates, type IncidentState } from '@/shared/domain/types/IncidentState';
import { IncidentThread, formatIncidentDate, formatIncidentState } from './IncidentThread';
import { IncidentStatusBadge, IncidentPriorityBadge } from './IncidentTableBadges';
import { Btn } from './Btn';

interface IncidentDetailPanelProps {
  selected: Incidencia;
  onClose: () => void;
  canUpdateStatus?: boolean;
  hasStatusHandler?: boolean;
  updatingId: number | null;
  onUpdateStatus: (id: number, newStatus: IncidentState) => void;
  getAreaLabel: (area?: string, responsable?: string, terapeutaNombre?: string | null) => string;
  getRoleLabel: (rol?: string | null) => string;
}

export function IncidentDetailPanel({
  selected,
  onClose,
  canUpdateStatus = false,
  hasStatusHandler = false,
  updatingId,
  onUpdateStatus,
  getAreaLabel,
  getRoleLabel,
}: IncidentDetailPanelProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected.id_incidencia, onClose]);

  const ticketCode = selected.ticket || `INC-${String(selected.id_incidencia).padStart(5, '0')}`;

  return (
    <div className="asha-card overflow-hidden">
      {/* Cabecera */}
      <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3 bg-surface-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-black text-violet-600">{ticketCode}</span>
            {selected.titulo && selected.titulo !== selected.tipo && (
              <>
                <span className="text-xs text-ink-3 font-bold">·</span>
                <span className="text-xs font-bold text-ink-2">{selected.tipo}</span>
              </>
            )}
          </div>
          <h3 id="incident-detail-modal-title" className="font-display text-lg font-semibold text-ink mt-0.5 break-words">
            {selected.titulo || selected.tipo}
          </h3>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="w-11 h-11 rounded-full bg-surface border-2 border-line text-ink-2 hover:text-ink hover:bg-violet-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X size={16} />
        </button>
      </div>

      {/* Cuerpo */}
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <IncidentStatusBadge estado={selected.estado} />
          <IncidentPriorityBadge prioridad={selected.prioridad} texto={selected.prioridad_texto} />
          <span className="text-xs font-bold text-ink-3">
            Registrado el {formatIncidentDate(selected.fecha_creacion)}
          </span>
        </div>

        <div className="bg-surface-2 rounded-2xl p-4 border-2 border-line">
          <h4 className="font-display text-xs font-semibold text-ink-2 mb-1.5">
            Descripción del reporte:
          </h4>
          <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words font-medium">
            {selected.descripcion}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-2xl border-2 border-line bg-surface">
            <span className="block text-[11px] font-bold text-ink-3">Solicitante</span>
            <p className="font-black text-ink text-sm mt-0.5">{selected.solicitante || 'Usuario'}</p>
            <p className="text-ink-2 font-semibold">{getRoleLabel(selected.rol_solicitante)}</p>
          </div>

          <div className="p-3 rounded-2xl border-2 border-line bg-surface">
            <span className="block text-[11px] font-bold text-ink-3">Área responsable</span>
            <p className="font-black text-ink text-sm mt-0.5">
              {getAreaLabel(selected.area_destino, selected.responsable, selected.terapeuta_nombre)}
            </p>
            <p className="text-ink-2 font-semibold">
              Destino: {getAreaLabel(selected.area_destino, selected.responsable, selected.terapeuta_nombre)}
            </p>
          </div>
        </div>

        <IncidentThread key={selected.id_incidencia} id={selected.id_incidencia} load={incidenciasService.notas} />

        {canUpdateStatus && hasStatusHandler && (
          <div className="pt-3 border-t border-line">
            <h4 className="font-display text-xs font-semibold text-ink mb-2.5">
              Actualizar estado de atención:
            </h4>
            <div className="flex flex-wrap gap-2">
              {incidentStates.map((estado) => (
                <button
                  key={estado}
                  type="button"
                  disabled={updatingId !== null || selected.estado === estado}
                  onClick={() => onUpdateStatus(selected.id_incidencia, estado)}
                  className="min-h-11 px-4 py-2 rounded-2xl text-xs font-bold border-2 border-line bg-violet-100 text-violet-700 hover:bg-violet-200 disabled:opacity-50 cursor-pointer"
                >
                  {formatIncidentState(estado)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="px-5 py-3.5 border-t border-line bg-surface-2 flex justify-end">
        <Btn variant="outline" onClick={onClose}>
          Cerrar detalle
        </Btn>
      </div>
    </div>
  );
}
