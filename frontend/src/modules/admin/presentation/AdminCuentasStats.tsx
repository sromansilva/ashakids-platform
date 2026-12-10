import React from "react";
import { AudioLines, Search, ShieldCheck, ShieldOff, Users, UserX } from "lucide-react";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import type { TabRole } from "./AdminCuentas";

interface AdminCuentasStatsProps {
  famCount: number;
  terCount: number;
  activasCount: number;
  suspCount: number;
  tab: TabRole;
  search: string;
  onTabChange: (t: TabRole) => void;
  onSearchChange: (s: string) => void;
  solicitudesBajaCount?: number;
  onOpenSolicitudesBaja?: () => void;
}

export const AdminCuentasStats: React.FC<AdminCuentasStatsProps> = ({
  famCount,
  terCount,
  activasCount,
  suspCount,
  tab,
  search,
  onTabChange,
  onSearchChange,
  solicitudesBajaCount = 0,
  onOpenSolicitudesBaja,
}) => {
  return (
    <>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Familias", value: famCount, icon: Users, tone: "violet" as const, iconClass: "bg-violet-100 text-violet-600", valClass: "text-violet-800" },
          { label: "Terapeutas", value: terCount, icon: AudioLines, tone: "teal" as const, iconClass: "bg-teal-100 text-teal-700", valClass: "text-teal-800" },
          { label: "Total activas", value: activasCount, icon: ShieldCheck, tone: "orange" as const, iconClass: "bg-orange-100 text-orange-600", valClass: "text-orange-800" },
          { label: "Suspendidas", value: suspCount, icon: ShieldOff, tone: "plain" as const, iconClass: "bg-danger-soft text-danger-ink", valClass: "text-ink" },
        ].map((s) => (
          <Crd key={s.label} tone={s.tone} className="p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
            <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl ${s.iconClass} flex items-center justify-center shrink-0`}>
              <s.icon size={20} />
            </div>
            <div className="min-w-0">
              <p className={`font-display text-2xl font-semibold leading-none mb-0.5 tabular-nums ${s.valClass}`}>
                {s.value}
              </p>
              <p className="text-[11px] sm:text-xs font-bold text-ink-2 leading-tight">{s.label}</p>
            </div>
          </Crd>
        ))}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="inline-flex flex-wrap rounded-2xl border-2 border-line bg-surface p-1 gap-1 shrink-0">
          {(["PADRE", "TERAPEUTA", "SOPORTE_TECNICO"] as TabRole[]).map((t) => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              className={`min-h-11 px-4 py-2 rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
                tab === t
                  ? "bg-violet-600 text-white asha-press asha-press-violet"
                  : "text-ink-2 hover:bg-violet-50 hover:text-violet-700"
              }`}
            >
              {t === "PADRE" ? "Familias" : t === 'SOPORTE_TECNICO' ? 'Soporte Técnico' : "Terapeutas"}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-3 bg-surface border-2 border-line rounded-2xl px-4 min-h-11 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100 transition-all">
          <Search size={17} className="text-ink-4 shrink-0" />
          <input
            aria-label="Buscar cuentas"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por código (ej. p00001), nombre o email..."
            className="flex-1 min-w-0 bg-transparent text-sm font-medium text-ink placeholder:text-ink-4 outline-none py-2"
          />
        </div>
        {onOpenSolicitudesBaja && (
          <Btn
            type="button"
            variant="outline"
            onClick={onOpenSolicitudesBaja}
            className="hover:bg-danger-soft hover:border-danger/30 hover:text-danger-ink shrink-0"
          >
            <UserX size={16} aria-hidden="true" />
            <span>Bajas pendientes</span>
            {solicitudesBajaCount > 0 && (
              <Bdg color="red">{solicitudesBajaCount}</Bdg>
            )}
          </Btn>
        )}
      </div>
    </>
  );
};
export default AdminCuentasStats;
