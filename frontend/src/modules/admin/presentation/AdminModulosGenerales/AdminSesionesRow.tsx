import { ChevronRight, FileText } from "lucide-react";
import { Av } from "@/shared/presentation/components/common/Av";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import type { AdminClinicalReportSummary } from "@/modules/clinica/infrastructure/clinicalService";

export function AdminSesionesRow({
  item,
  selected,
  onSelect,
  formatDate,
}: {
  item: AdminClinicalReportSummary;
  selected: boolean;
  onSelect: (id: number) => void;
  formatDate: (value: string) => string;
}) {
  const initials = item.paciente_nombre
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("") || "?";
  const signed = item.estado_reporte === "FIRMADO";

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={selected}
      aria-label={`${selected ? "Cerrar" : "Ver"} reporte clínico de ${item.paciente_nombre}`}
      onClick={() => onSelect(item.id_sesion)}
      className={`flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-600 ${
        selected ? "bg-violet-50" : "hover:bg-surface-2"
      }`}
    >
      <Av initials={initials.toUpperCase()} color="var(--color-violet-600)" size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-ink">{item.paciente_nombre}</span>
        <span className="mt-0.5 block text-xs font-medium text-ink-3">{formatDate(item.fecha_sesion)}</span>
      </span>
      <FileText size={16} aria-hidden="true" className="shrink-0 text-violet-600" />
      <Bdg color={signed ? "green" : "orange"}>{signed ? "Firmado" : "Borrador"}</Bdg>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-4" />
    </button>
  );
}
