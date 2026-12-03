import { Activity, X } from "lucide-react";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { SessionActions } from "@/shared/presentation/components/common/SessionActions";
import { sessionStatusLabel } from "@/shared/domain/statusLabels";
import type { AdminSesionesRowItem } from "./AdminSesionesRow";

export function AdminSesionesDetail({
  session,
  onClose,
}: {
  session?: AdminSesionesRowItem;
  onClose: () => void;
}) {
  if (!session) {
    return (
      <Crd className="p-5 flex flex-col items-center justify-center text-center min-h-[200px]">
        <Activity size={32} className="text-violet-300 mb-3" />
        <p className="text-sm font-extrabold text-ink-3">Selecciona una sesión</p>
        <p className="text-xs text-ink-3 font-medium mt-1">Ver datos operativos</p>
      </Crd>
    );
  }

  return (
    <Crd className="p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-display font-semibold text-base text-ink">Detalle operativo</h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl text-ink-3 hover:bg-violet-50 hover:text-ink cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>
      <div className="space-y-2 text-xs mb-4">
        {[
          { label: "Paciente", val: session.name },
          { label: "Registro", val: `#${session.id}` },
          { label: "Horario de inicio", val: session.started },
          { label: "Duración", val: session.dur },
          { label: "Modalidad", val: session.type },
          { label: "Estado", val: sessionStatusLabel(session.raw) },
        ].map((r) => (
          <div key={r.label} className="flex justify-between items-center gap-3 py-1.5 border-b border-line last:border-0">
            <span className="text-ink-3 font-medium">{r.label}</span>
            <span className="font-extrabold text-ink text-right">{r.val}</span>
          </div>
        ))}
      </div>
      <SessionActions key={session.appointmentId} appointmentId={session.appointmentId} />
    </Crd>
  );
}
