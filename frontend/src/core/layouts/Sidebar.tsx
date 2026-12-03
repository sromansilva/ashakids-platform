import { useState } from "react";
import { Home, Calendar, MessageSquare, Users, Star, LogOut, FileText, BarChart2, Activity, UserPlus, Settings, Shield, Cpu, AlertTriangle, Video, LayoutDashboard, Baby, LifeBuoy, KeyRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { View } from "@/shared/domain/types/navigation";
import { Role } from "@/shared/domain/types/navigation";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";
import { adminService, SOLICITUDES_PENDIENTES_QUERY_KEY } from "@/modules/admin/infrastructure/adminService";

type NavItem = { icon: LucideIcon; label: string; view: View; hint?: string };

export function Sidebar({
  role,
  cur,
  go,
  logout,
  mobile = false,
  collapsed = false,
  hideUserFooter = false,
  padreUserName = "Laura Gómez",
}: {
  role: Role;
  cur: View;
  go: (v: View) => void;
  logout: () => void;
  mobile?: boolean;
  collapsed?: boolean;
  hideUserFooter?: boolean;
  padreUserName?: string;
}) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const isRoleAdmin = role === "admin";

  const solicitudesQuery = useQuery({
    queryKey: SOLICITUDES_PENDIENTES_QUERY_KEY,
    queryFn: () => adminService.getSolicitudesAcceso("PENDIENTE"),
    enabled: isRoleAdmin,
    refetchInterval: 60000,
  });
  const pendingCount = isRoleAdmin ? solicitudesQuery.data?.total ?? 0 : 0;

  const nav: NavItem[] =
    role === "padre"
      ? [
          {
            icon: Home,
            label: "Para mi familia",
            view: "padre" as View,
          },
          {
            icon: Users,
            label: "Mi camino ASHA",
            view: "padre/camino" as View,
          },
          {
            icon: Calendar,
            label: "Agenda y citas",
            view: "padre/agenda" as View,
          },
          {
            icon: UserPlus,
            label: "Terapeutas",
            view: "padre/psicologos" as View,
          },
          {
            icon: MessageSquare,
            label: "Mensajes",
            view: "padre/mensajes" as View,
          },
          {
            icon: FileText,
            label: "Reportes",
            view: "padre/reportes" as View,
          },
          {
            icon: Star,
            label: "Mundo ASHA",
            view: "mundo-asha" as View,
          },
          {
            icon: Settings,
            label: "Configuración",
            view: "padre/config" as View,
          },
          {
            icon: AlertTriangle,
            label: "Mis incidencias",
            view: "padre/incidencias" as View,
          },
        ]
      : role === "terapeuta"
        ? [
            {
              icon: Home,
              label: "Inicio",
              view: "terapeuta" as View,
            },
            {
              icon: Video,
              label: "Espacio profesional",
              view: "terapeuta/sesion" as View,
            },
            {
              icon: Users,
              label: "Pacientes",
              view: "terapeuta/pacientes" as View,
            },
            {
              icon: Calendar,
              label: "Agenda",
              view: "terapeuta/agenda" as View,
            },
            {
              icon: FileText,
              label: "Reportes",
              view: "terapeuta/reportes" as View,
            },
            {
              icon: BarChart2,
              label: "Analítica clínica",
              view: "terapeuta/analiticas" as View,
              hint: "Evaluaciones confirmadas",
            },
            {
              icon: MessageSquare,
              label: "Mensajes",
              view: "terapeuta/mensajes" as View,
            },
            {
              icon: Star,
              label: "Valoraciones",
              view: "terapeuta/valoraciones" as View,
            },
            {
              icon: Activity,
              label: "Actividad en casa",
              view: "terapeuta/datos-actividad" as View,
              hint: "Participación en juegos",
            },
            {
              icon: Settings,
              label: "Configuración",
              view: "terapeuta/config" as View,
            },
            {
              icon: AlertTriangle,
              label: "Incidencias",
              view: "terapeuta/incidencias" as View,
            },
          ]
        : ([
            { icon: LayoutDashboard, label: "Inicio", view: "admin/dashboard" as View },
            { icon: Users, label: "Cuentas", view: "admin/cuentas" as View, hint: "Familias, terapeutas y soporte" },
            { icon: KeyRound, label: "Roles y acceso", view: "admin/usuarios" as View, hint: "Rol y estado de usuarios" },
            { icon: Baby, label: "Pacientes", view: "admin/pacientes" as View },
            { icon: Calendar, label: "Citas", view: "admin/citas" as View },
            { icon: Video, label: "Sesiones", view: "admin/sesiones" as View },
            { icon: UserPlus, label: "Solicitudes de acceso", view: "admin/solicitudes" as View },
            { icon: LifeBuoy, label: "Incidencias y soporte", view: "admin/operacion" as View },
            { icon: Cpu, label: "Asistencia con IA", view: "admin/ml" as View },
            { icon: Shield, label: "Auditoría y seguridad", view: "admin/auditoria" as View },
            { icon: Settings, label: "Configuración", view: "admin/config" as View },
          ] as NavItem[]);

  const user =
    role === "padre"
      ? {
          name: padreUserName,
          sub: "",
          av: padreUserName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(),
        }
      : role === "terapeuta"
        ? {
            name: padreUserName,
            sub: "Terapeuta",
            av: padreUserName.slice(0, 2).toUpperCase(),
          }
        : {
            name: "Administrador Sistema",
            sub: "Admin",
            av: "AD",
          };

  return (
    <aside
      className={`${mobile ? "flex flex-1 min-h-0 w-full static" : "hidden md:flex h-screen sticky top-0 border-r border-line"} flex-col bg-white overflow-y-auto flex-shrink-0${role === "padre" ? " family-sidebar" : role === "admin" ? " admin-sidebar" : role === "terapeuta" ? " therapist-sidebar" : ""}${collapsed ? " sidebar--collapsed" : ""}`}
      style={{ width: mobile ? "100%" : collapsed ? 88 : 240 }}
    >
      {!mobile && <div className={`p-5 pb-4 ${collapsed ? "sidebar-brand-collapsed" : ""}`} style={{ position: "relative", zIndex: 1 }}>
        <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}><Isotipo size={36} /><span className={`sidebar-brand-label ${collapsed ? "sidebar-brand-label--collapsed" : ""} font-display font-semibold text-ink text-lg tracking-tight`}>AshaKids</span></div>
      </div>}

      <nav className={`flex-1 min-h-0 overflow-y-auto py-2 flex flex-col gap-1 px-3`} style={{ position: "relative", zIndex: 1 }}>
        {nav.map((item) => {
          const active =
            cur === item.view ||
            (item.view === "admin/dashboard" && (cur === "admin" || cur === "admin/dashboard")) ||
            (item.view === "admin/operacion" && ((cur as string) === "admin/incidencias" || cur === "admin/operacion")) ||
            (item.view === "terapeuta/sesion" && (typeof cur === "string" && cur.startsWith("terapeuta/sesion")));
          const isSolicitudesItem = item.view === "admin/solicitudes";
          const showSolicitudesBadge = isSolicitudesItem && isRoleAdmin && pendingCount > 0;
          return (
            <button
              key={item.view}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? item.label : undefined}
              title={item.hint ? `${item.label}: ${item.hint}` : collapsed ? item.label : undefined}
              onClick={() => go(item.view)}
              className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-colors duration-150 w-full text-left ${collapsed ? "justify-center gap-0 px-0" : ""}
                ${
                  active
                    ? "bg-violet-100 text-violet-800 shadow-[0_3px_0_var(--color-line-strong)]"
                    : "text-ink-2 hover:bg-violet-50 hover:text-violet-700"
                }`}
            >
              <item.icon
                size={collapsed ? 22 : 18}
                className={`sidebar-nav-icon flex-shrink-0 transition-colors ${active ? "text-violet-800" : "text-ink-3"}`}
                aria-hidden="true"
              />
              <span className={`sidebar-nav-label ${collapsed ? "sidebar-nav-label--collapsed" : "truncate"}`}>{item.label}</span>
              {showSolicitudesBadge && !collapsed && (
                <span
                  aria-label={`${pendingCount} ${pendingCount === 1 ? "solicitud pendiente" : "solicitudes pendientes"}`}
                  className={`ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-2 text-[11px] font-black tabular-nums transition-colors ${
                    active ? "bg-white text-violet-700" : "bg-violet-100 text-violet-700"
                  }`}
                >
                  {pendingCount}
                </span>
              )}
              {showSolicitudesBadge && collapsed && (
                <span
                  aria-label={`${pendingCount} ${pendingCount === 1 ? "solicitud pendiente" : "solicitudes pendientes"}`}
                  className="absolute top-1.5 right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-violet-600 px-1 text-[9px] font-black text-white"
                >
                  {pendingCount}
                </span>
              )}
              {active && !collapsed && !showSolicitudesBadge && (
                <div className="ml-auto w-2 h-2 rounded-full bg-violet-600 flex-shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      {!hideUserFooter && <div className={`shrink-0 px-4 py-4 border-t border-line ${mobile ? "pb-[calc(1rem+env(safe-area-inset-bottom))]" : ""} ${collapsed ? "sidebar-user-footer-collapsed" : ""}`} style={{ position: "relative", zIndex: 1 }}>
        {showLogoutConfirm ? (
          <div className={`sidebar-logout-confirm flex items-center justify-between gap-2 p-2 rounded-2xl bg-danger-soft border border-danger/30 animate-in fade-in duration-150`}>
            <span className="text-xs font-bold text-danger-ink truncate">¿Cerrar sesión?</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={logout}
                className="min-h-11 min-w-11 px-3 py-2 rounded-xl bg-danger hover:bg-danger-ink text-white font-black text-xs transition-colors cursor-pointer"
                title="Confirmar cierre"
              >
                Sí
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="min-h-11 min-w-11 px-3 py-2 rounded-xl bg-white hover:bg-surface-2 text-ink-2 border border-line font-bold text-xs transition-colors cursor-pointer"
                title="Cancelar"
              >
                No
              </button>
            </div>
          </div>
        ) : (
          <div className={`sidebar-user-row flex items-center gap-3 min-w-0 ${collapsed ? "sidebar-user-row-collapsed" : ""}`}>
            <div title={collapsed ? user.name : undefined} className={`sidebar-user-avatar ${collapsed ? "w-9 h-9" : "w-10 h-10"} rounded-full bg-orange-500 flex items-center justify-center text-white font-extrabold text-sm shrink-0`}>
              {user.av}
            </div>
            <div className={`sidebar-user-copy flex-1 min-w-0 ${collapsed ? "sidebar-user-copy--collapsed" : ""}`}>
              <p className="text-sm font-bold text-ink leading-snug truncate">{user.name}</p>
              {user.sub && <p className="text-xs font-black truncate text-orange-600">{user.sub}</p>}
            </div>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="sidebar-logout-button h-11 w-11 shrink-0 flex items-center justify-center rounded-xl text-ink-3 hover:bg-danger-soft hover:text-danger-ink transition-colors cursor-pointer"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>}
    </aside>
  );
}
