import {
  FileText,
  Calendar,
  Image as ImageIcon,
  Settings,
  User,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react';
import { AdminIncidentDetailModal } from './AdminIncidentDetailModal';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Crd } from '@/shared/presentation/components/common/Crd';

export interface AdminOperacionTableProps {
  items: any[];
  allItems: any[];
  selected: number | null;
  setSelected: (id: number | null) => void;
  onUpdateEstado: (id: number, estado: 'EN ATENCIÓN' | 'RESUELTA') => Promise<void>;
  onRedirigir: (
    id: number,
    nuevaArea: 'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA',
    idTerapeuta?: number | null
  ) => Promise<void>;
  onRevocar: (id: number) => Promise<void>;
  saving: number | null;
  actionError: string;
  sortOrder?: 'desc' | 'asc';
  onToggleSort?: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  PADRE: 'Familia',
  TERAPEUTA: 'Terapeuta',
  ADMIN: 'Administración',
  SOPORTE_TECNICO: 'Soporte técnico',
};

function getReporterText(usuario?: string | null, rol?: string | null): string {
  const roleLabel = (rol && ROLE_LABELS[rol]) || 'Rol no especificado';
  return usuario ? `${usuario} (${roleLabel})` : roleLabel;
}

export function AdminOperacionTable({
  items,
  allItems,
  selected,
  setSelected,
  onUpdateEstado,
  onRedirigir,
  onRevocar,
  saving,
  actionError,
  sortOrder = 'desc',
  onToggleSort,
}: AdminOperacionTableProps) {
  const getTipoIcon = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'reportes':
        return <FileText size={16} className="text-ink-2" />;
      case 'reservas':
        return <Calendar size={16} className="text-ink-2" />;
      case 'visualización':
      case 'visualizacion':
        return <ImageIcon size={16} className="text-ink-2" />;
      default:
        return <Settings size={16} className="text-ink-2" />;
    }
  };

  const selectedItem = selected !== null ? allItems.find((i) => i.id_incidencia === selected) : null;

  return (
    <Crd className="overflow-hidden">
      <div className="divide-y divide-line sm:hidden">
        {items.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm font-bold text-ink-2">
            No hay incidencias en esta página
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selected === item.id_incidencia;
            const areaText =
              item.area_destino === 'SOPORTE_TECNICO'
                ? 'Soporte técnico'
                : item.area_destino === 'TERAPEUTA'
                ? 'Terapeuta'
                : 'Administración';
            const reporterText = getReporterText(item.usuario, item.rol);
            return (
              <article key={item.id_incidencia} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-bold text-violet-600 block">
                      {item.codigo || `INC-${item.id_incidencia}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelected(isSelected ? null : item.id_incidencia)}
                      className="font-extrabold text-sm text-ink text-left hover:text-violet-600 cursor-pointer break-words"
                    >
                      {item.titulo}
                    </button>
                  </div>
                  {item.estado === 'RECIBIDA' && (
                    <Bdg color="red">
                      <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                      Recibida
                    </Bdg>
                  )}
                  {item.estado === 'EN ATENCIÓN' && (
                    <Bdg color="orange">
                      <span className="w-1.5 h-1.5 rounded-full bg-warn" />
                      En atención
                    </Bdg>
                  )}
                  {item.estado === 'RESUELTA' && (
                    <Bdg color="green">
                      <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                      Resuelta
                    </Bdg>
                  )}
                </div>
                <div className="text-xs text-ink-2 space-y-1">
                  <p>Reportado por: <strong className="text-ink">{reporterText}</strong></p>
                  <p>{item.tipo} · {areaText}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-ink-3 font-medium">
                    {new Date(item.fecha_creacion).toLocaleDateString('es-PE', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelected(item.id_incidencia)}
                    className="min-h-11 inline-flex items-center gap-1 font-bold text-xs text-violet-600 hover:text-violet-700 cursor-pointer"
                  >
                    Ver detalle
                    <ChevronRight size={14} />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-xs font-bold text-ink-3">
              <th className="py-3 px-4">Incidencia</th>
              <th className="py-3 px-4">Reportado por</th>
              <th className="py-3 px-4">Tipo</th>
              <th className="py-3 px-4">Área</th>
              <th className="py-3 px-4">Estado</th>
              <th
                className="py-3 px-4"
                aria-sort={onToggleSort ? (sortOrder === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {onToggleSort ? (
                  <button
                    type="button"
                    onClick={onToggleSort}
                    title="Clic para ordenar por fecha"
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-violet-600 transition-colors select-none"
                  >
                    <span>Fecha</span>
                    <ArrowUpDown
                      size={12}
                      aria-hidden="true"
                      className={sortOrder === 'desc' ? 'text-violet-600' : 'text-ink-4'}
                    />
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5">
                    <span>Fecha</span>
                  </div>
                )}
              </th>
              <th className="py-3 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-sm">
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm font-bold text-ink-2">
                  No hay incidencias en esta página
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const isSelected = selected === item.id_incidencia;
                return (
                  <tr key={item.id_incidencia} className="h-14 hover:bg-surface-2 transition-colors">
                    <td className="py-2 px-4 max-w-[260px]">
                      <button
                        type="button"
                        onClick={() => setSelected(isSelected ? null : item.id_incidencia)}
                        className="flex w-full items-center gap-2 text-left hover:text-violet-600 cursor-pointer"
                      >
                        <span className="font-mono text-xs font-bold text-violet-600 shrink-0">
                          {item.codigo || `INC-${item.id_incidencia}`}
                        </span>
                        <span className="font-extrabold text-sm text-ink truncate">
                          {item.titulo}
                        </span>
                      </button>
                    </td>

                    <td className="py-2 px-4 max-w-[200px]">
                      <div className="flex items-center gap-2 text-sm text-ink-2 font-medium">
                        <User size={15} className="text-ink-4 shrink-0" />
                        <span className="truncate">
                          {getReporterText(item.usuario, item.rol)}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-ink-2 font-medium">
                        {getTipoIcon(item.tipo)}
                        <span>{item.tipo}</span>
                      </div>
                    </td>

                    <td className="py-2 px-4 text-ink-2 font-medium whitespace-nowrap">{item.area_destino === 'SOPORTE_TECNICO' ? 'Soporte técnico' : item.area_destino === 'TERAPEUTA' ? 'Terapeuta' : 'Administración'}</td>
                    <td className="py-2 px-4 whitespace-nowrap">
                      {item.estado === 'RECIBIDA' && (
                        <Bdg color="red">
                          <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                          Recibida
                        </Bdg>
                      )}
                      {item.estado === 'EN ATENCIÓN' && (
                        <Bdg color="orange">
                          <span className="w-1.5 h-1.5 rounded-full bg-warn" />
                          En atención
                        </Bdg>
                      )}
                      {item.estado === 'RESUELTA' && (
                        <Bdg color="green">
                          <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                          Resuelta
                        </Bdg>
                      )}
                    </td>

                    <td className="py-2 px-4 text-ink-2 font-medium text-xs sm:text-sm whitespace-nowrap">
                      {new Date(item.fecha_creacion).toLocaleDateString('es-PE', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-2 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(item.id_incidencia)}
                        className="min-h-11 inline-flex items-center gap-1 font-bold text-xs text-violet-600 hover:text-violet-700 cursor-pointer"
                      >
                        Ver detalle
                        <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal con detalle completo, acciones de estado, revocación y redirección */}
      {selectedItem && (
        <AdminIncidentDetailModal
          item={selectedItem}
          onClose={() => setSelected(null)}
          onUpdateEstado={onUpdateEstado}
          onRedirigir={onRedirigir}
          onRevocar={onRevocar}
          saving={saving}
          actionError={actionError}
        />
      )}
    </Crd>
  );
}
