import React from "react";
import { AudioLines, Search, ShieldCheck, ShieldOff, Users, UserX } from "lucide-react";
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Familias", value: famCount, icon: Users, bg: "bg-ak-accent-soft", color: "text-ak-accent" },
          { label: "Terapeutas", value: terCount, icon: AudioLines, bg: "bg-emerald-50", color: "text-emerald-700" },
          { label: "Total activas", value: activasCount, icon: ShieldCheck, bg: "bg-amber-50", color: "text-amber-700" },
          { label: "Suspendidas", value: suspCount, icon: ShieldOff, bg: "bg-rose-50", color: "text-rose-700" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-ak-card p-5 flex items-center gap-4 border border-ak-border-subtle bg-ak-surface-card shadow-sm"
          >
            <div className={`w-12 h-12 rounded-ak-control ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
              <s.icon size={22} />
            </div>
            <div>
              <p className="text-3xl font-black text-ak-text leading-none mb-1 tabular-nums">
                {s.value}
              </p>
              <p className="text-ak-caption font-bold text-ak-text-muted">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-6">
        <div className="inline-flex flex-wrap rounded-ak-pill border border-ak-border-subtle bg-ak-surface-card p-1 gap-1 shadow-sm shrink-0">
          {(["PADRE", "TERAPEUTA", "SOPORTE_TECNICO"] as TabRole[]).map((t) => (
            <button
              key={t}
              onClick={() => onTabChange(t)}
              className={`px-6 py-2.5 rounded-ak-control text-ak-caption font-extrabold transition-all cursor-pointer ${
                tab === t
                  ? "bg-ak-accent text-white shadow-sm"
                  : "text-ak-text-muted hover:bg-ak-surface-hover hover:text-ak-text"
              }`}
            >
              {t === "PADRE" ? "Familias / Padres" : t === 'SOPORTE_TECNICO' ? 'Soporte Técnico' : "Terapeutas"}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-3 bg-ak-surface-card border border-ak-border-subtle rounded-ak-control px-4 py-2.5 shadow-sm focus-within:border-ak-accent focus-within:ring-1 focus-within:ring-ak-accent">
          <Search size={18} className="text-ak-text-subtle shrink-0" />
          <input
            aria-label="Buscar cuentas"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por código (ej. p00001), nombre o email..."
            className="flex-1 bg-transparent text-ak-body font-medium text-ak-text placeholder:text-ak-text-subtle outline-none"
          />
        </div>
        {onOpenSolicitudesBaja && (
          <button
            type="button"
            onClick={onOpenSolicitudesBaja}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-ak-control border border-ak-border-subtle bg-ak-surface-card hover:bg-rose-50 hover:border-rose-200 text-ak-caption font-extrabold text-ak-text hover:text-rose-700 shadow-sm transition-colors shrink-0 cursor-pointer"
          >
            <UserX size={16} aria-hidden="true" />
            <span>Solicitudes de baja</span>
            {solicitudesBajaCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700">
                {solicitudesBajaCount}
              </span>
            )}
          </button>
        )}
      </div>
    </>
  );
};
export default AdminCuentasStats;
