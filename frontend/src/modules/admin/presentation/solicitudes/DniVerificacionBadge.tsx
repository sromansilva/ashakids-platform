import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { DniVerificacionEstado } from "@/modules/admin/infrastructure/adminService";
import { tiempoRelativo } from "./solicitudesFormat";

interface DniVerificacionBadgeProps {
  estado: DniVerificacionEstado;
  verificadoEn?: string | null;
  nombreReniec?: string;
}

const CONFIGS: Record<
  DniVerificacionEstado,
  { label: string; icon: typeof CheckCircle2; tone: string; bg: string; border: string; text: string }
> = {
  COINCIDE: {
    label: "DNI verificado",
    icon: CheckCircle2,
    tone: "text-ok-ink",
    bg: "bg-ok-soft",
    border: "border-ok/30",
    text: "text-ok-ink",
  },
  NO_COINCIDE: {
    label: "Los datos no coinciden",
    icon: AlertTriangle,
    tone: "text-warn-ink",
    bg: "bg-warn-soft",
    border: "border-warn/30",
    text: "text-warn-ink",
  },
  NO_ENCONTRADO: {
    label: "DNI no encontrado en RENIEC",
    icon: XCircle,
    tone: "text-danger-ink",
    bg: "bg-danger-soft",
    border: "border-danger/30",
    text: "text-danger-ink",
  },
  NO_CONFIGURADO: {
    label: "Verificación no configurada",
    icon: Info,
    tone: "text-ink-2",
    bg: "bg-surface-2",
    border: "border-line",
    text: "text-ink-2",
  },
  ERROR: {
    label: "No se pudo verificar, inténtalo de nuevo",
    icon: AlertTriangle,
    tone: "text-ink-2",
    bg: "bg-surface-2",
    border: "border-line",
    text: "text-ink-2",
  },
};

export function DniVerificacionBadge({ estado, verificadoEn, nombreReniec }: DniVerificacionBadgeProps) {
  const c = CONFIGS[estado];
  if (!c) return null;
  const Icon = c.icon;
  const rel = verificadoEn ? tiempoRelativo(verificadoEn) : null;

  return (
    <div className="flex flex-col gap-1">
      <div className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${c.bg} ${c.border} ${c.text}`}>
        <Icon size={14} className={c.tone} aria-hidden="true" />
        <span>{c.label}</span>
        {rel && <span className="font-normal opacity-75">· {rel}</span>}
      </div>
      {estado === "NO_COINCIDE" && nombreReniec && (
        <p className="text-xs font-semibold text-warn-ink">
          RENIEC: <span className="font-bold">{nombreReniec}</span>
        </p>
      )}
    </div>
  );
}
