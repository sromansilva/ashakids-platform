import { Crd } from "@/shared/presentation/components/common/Crd";
import { SessionActions } from "@/shared/presentation/components/common/SessionActions";
import { sessionStatusLabel } from "@/shared/domain/statusLabels";
import type { AdminSesionesRowItem } from "./AdminSesionesRow";

export function AdminSesionesDetail({ session }: { session: AdminSesionesRowItem }) {
  return (
    <div className="space-y-5">
      <Crd className="p-4 bg-surface-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-xs">
          {[
            { label: "Paciente", val: session.name },
            { label: "Registro", val: `#${session.id}` },
            { label: "Horario de inicio", val: session.started },
            { label: "Duración", val: session.dur },
            { label: "Modalidad", val: session.type },
            { label: "Estado", val: sessionStatusLabel(session.raw) },
          ].map((r) => (
            <div key={r.label} className="flex flex-col gap-0.5 min-w-0">
              <span className="text-ink-3 font-medium">{r.label}</span>
              <span className="font-extrabold text-sm text-ink truncate">{r.val}</span>
            </div>
          ))}
        </div>
      </Crd>
      <SessionActions key={session.appointmentId} appointmentId={session.appointmentId} layout="wide" />
    </div>
  );
}
