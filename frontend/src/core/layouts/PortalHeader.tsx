import { LogOut, UserRound } from "lucide-react";
import type { View } from "@/shared/domain/types/navigation";
import { NotificationCenter } from "@/shared/presentation/components/common/NotificationCenter";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";

type PortalRole = "admin" | "terapeuta" | "soporte";

export function PortalHeader({ role, title, userName, logout, go, className = "flex" }: {
  role: PortalRole;
  title: string;
  userName?: string;
  logout: () => void;
  go?: (view: View) => void;
  className?: string;
}) {
  const label = role === "admin" ? "Administración" : role === "terapeuta" ? "Espacio profesional" : "Soporte técnico";
  const userRole = role === "admin" ? "Administración" : role === "terapeuta" ? "Terapeuta" : "Soporte técnico";
  return (
    <header aria-label={role === "terapeuta" ? "Barra superior del terapeuta" : `Barra superior de ${label}`} className={`min-h-[72px] shrink-0 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 sm:px-6 lg:px-8 ${className}`}>
      <div className="flex min-w-0 items-center gap-3">
        {role === "soporte" && <Isotipo size={34} />}
        <div className="min-w-0">
        <p className="text-xs font-bold text-ink-3">{label}</p>
        <p className="mt-0.5 truncate font-display text-base font-semibold text-ink">{title}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {role === "terapeuta" && go && <NotificationCenter go={go} />}
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-2 py-1.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-600"><UserRound size={17} /></span>
          <div className="min-w-0 max-w-[72px] sm:max-w-[180px]">
            <p className="truncate text-xs font-extrabold leading-tight text-ink">{userName || userRole}</p>
            <p className="mt-0.5 text-[10px] font-bold leading-tight text-ink-3">{userRole}</p>
          </div>
        </div>
        <button type="button" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión" className="flex min-h-11 items-center gap-2 rounded-2xl border border-danger-soft bg-surface px-3 text-sm font-extrabold text-danger-ink hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-soft">
          <LogOut size={16} /><span>Salir</span>
        </button>
      </div>
    </header>
  );
}
