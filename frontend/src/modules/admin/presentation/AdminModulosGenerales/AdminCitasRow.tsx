import { Av } from "@/shared/presentation/components/common/Av";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { reservationStatusLabel } from "@/shared/domain/statusLabels";

export interface AdminCitasRowItem {
  id: number;
  patient: string;
  therapist: string;
  date: string;
  type: string;
  status: string;
  dur: string;
  av: string;
  color: string;
}

const badgeColorMap: Record<string, "green" | "orange" | "red" | "violet"> = {
  confirmada: "green",
  pendiente: "orange",
  cancelada: "red",
};

export function AdminCitasRow({
  item,
  selected,
  onSelect,
}: {
  item: AdminCitasRowItem;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  const badgeColor = badgeColorMap[item.status] || "violet";

  return (
    <div
      className={`px-4 py-2 min-h-[56px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 lg:gap-3 transition-colors cursor-pointer ${
        selected ? "bg-violet-50" : "hover:bg-surface-2"
      }`}
      onClick={() => onSelect(item.id)}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Av initials={item.av} color={item.color} size="sm" />
        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-extrabold text-sm text-ink truncate">{item.patient}</span>
          <span className="text-xs text-ink-3 font-medium truncate">con {item.therapist}</span>
        </div>
      </div>

      <div className="flex min-w-0 max-w-full items-center gap-2 flex-wrap lg:flex-nowrap lg:shrink-0">
        <span className="text-xs text-ink-3 font-medium whitespace-nowrap tabular-nums">
          {item.date} · {item.dur}
        </span>
        <Bdg color={item.type === "Virtual" ? "violet" : "gray"}>{item.type}</Bdg>
        <Bdg color={badgeColor}>{reservationStatusLabel(item.status)}</Bdg>
        <Btn size="sm" variant={selected ? "secondary" : "ghost"} aria-haspopup="dialog" onClick={(e) => { e.stopPropagation(); onSelect(item.id); }}>
          Detalle
        </Btn>
      </div>
    </div>
  );
}
