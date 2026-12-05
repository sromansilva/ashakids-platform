import { ChevronRight } from "lucide-react";
import { Av } from "@/shared/presentation/components/common/Av";
import type { SolicitudAcceso } from "@/modules/admin/infrastructure/adminService";
import { fecha, iniciales, nombreCompleto, TEXTO_RETENCION_DEPURADA } from "./solicitudesFormat";

interface SolicitudCardProps {
  solicitud: SolicitudAcceso;
  selected: boolean;
  onSelect: () => void;
}

export function SolicitudCard({ solicitud: s, selected, onSelect }: SolicitudCardProps) {
  return (
    <button
      key={s.id_solicitud}
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex min-h-14 items-center gap-3 rounded-3xl border-2 px-4 py-3 text-left transition-all cursor-pointer ${
        selected
          ? "border-violet-600 bg-violet-50 [--card-edge:var(--color-violet-200)] shadow-[0_var(--press)_0_var(--color-violet-200)]"
          : "asha-card asha-card-interactive hover:border-violet-400"
      }`}
    >
      <Av initials={iniciales(s)} color="var(--color-violet-600)" size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-ink">
          {nombreCompleto(s)}
        </p>
        <p className="truncate text-xs font-medium text-ink-2">{s.email ?? TEXTO_RETENCION_DEPURADA}</p>
        <p className="text-xs font-medium text-ink-3">
          {fecha(s.creado_en)}
          {s.estado === "PROCESANDO" ? " · Procesando" : ""}
        </p>
      </div>
      <ChevronRight size={14} className="shrink-0 text-ink-4" />
    </button>
  );
}
