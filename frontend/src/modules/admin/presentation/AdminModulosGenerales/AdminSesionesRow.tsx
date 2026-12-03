import { Activity } from "lucide-react";
import { Av } from "@/shared/presentation/components/common/Av";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { sessionStatusLabel } from "@/shared/domain/statusLabels";

export interface AdminSesionesRowItem {
  id: number;
  appointmentId: number;
  therapistAv: string;
  therapistColor: string;
  started: string;
  dur: string;
  type: string;
  status: "activa" | "finalizada" | "programada";
  raw: string;
  name: string;
  report: boolean;
}

export function AdminSesionesRow({
  item,
  selected,
  onSelect,
}: {
  item: AdminSesionesRowItem;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  return (
    <div
      className={`px-4 py-2 min-h-[56px] flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-2 transition-colors cursor-pointer ${
        selected ? "bg-violet-50" : "hover:bg-surface-2"
      }`}
      onClick={() => onSelect(item.id)}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Av initials={item.therapistAv} color={item.therapistColor} size="sm" />
        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-extrabold text-sm text-ink truncate">{item.name}</span>
          <span className="text-xs text-ink-3 font-medium whitespace-nowrap">Atención #{item.id}</span>
        </div>
      </div>

      <div className="flex min-w-0 max-w-full items-center gap-2 flex-wrap lg:flex-nowrap lg:shrink-0">
        <span className="text-xs text-ink-3 font-medium whitespace-nowrap tabular-nums">
          {item.started} · {item.dur}
        </span>
        <Bdg color={item.type === "Virtual" ? "violet" : "gray"}>{item.type}</Bdg>
        <Bdg color={item.status === "activa" ? "green" : "violet"}>{sessionStatusLabel(item.raw)}</Bdg>
        <Btn
          size="sm"
          variant={selected ? "secondary" : "ghost"}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item.id);
          }}
        >
          {item.status === "activa" && <Activity size={12} />}
          Detalle
        </Btn>
      </div>
    </div>
  );
}
