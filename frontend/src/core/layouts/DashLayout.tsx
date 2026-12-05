import { lazy, useState, useRef, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { Role } from "@/shared/domain/types/navigation";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";
import { MobileTopBar } from "@/shared/presentation/components/common/MobileTopBar";
import { Sidebar } from "@/core/layouts/Sidebar";
import { FamilySidebar } from "@/core/layouts/FamilySidebar";
import { FamilyTopNav } from "@/modules/padre/presentation/dashboard/FamilyTopNav";
import { AshhiFloat } from "@/shared/presentation/components/assistant/AshhiFloat";
import { useAuth } from '@/modules/auth/application/useAuth';
const AdminPortalTheme = lazy(() => import("@/modules/admin/presentation/AdminPortalTheme"));
const FamilyPortalTheme = lazy(() => import("@/modules/padre/presentation/FamilyPortalTheme"));
const TherapistPortalTheme = lazy(() => import("@/modules/terapeuta/presentation/TherapistPortalTheme"));
import { NotificationCenter } from '@/shared/presentation/components/common/NotificationCenter';
import { titles } from "@/core/router/routeTitles";
import { PortalHeader } from "@/core/layouts/PortalHeader";
import { FamilyImmersionContext } from './FamilyImmersionContext';
import { FirstIntroductorySessionModal } from '@/shared/presentation/components/common/FirstIntroductorySessionModal';

export function DashLayout({
  role,
  cur,
  go,
  logout,
  children,
  title,
  padreUserName = "",
}: {
  role: Role;
  cur: View;
  go: (v: View) => void;
  logout: () => void;
  children: React.ReactNode;
  title: string;
  padreUserName?: string;
}) {
  const [mob, setMob] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isFamily = role === 'padre';
  const [familyImmersionActive, setFamilyImmersionActive] = useState(false);
  const familySidebarClass = role === 'padre' ? ' family-sidebar' : '';
  const isWelcome = isFamily && (location.pathname === '/padre/welcome' || cur === ('padre/welcome' as View));
  const currentSection = searchParams.get('section');
  const isFamilyContextual = isFamily && !isWelcome && (
    (location.pathname === '/padre' && currentSection === 'family') ||
    location.pathname.startsWith('/padre/agenda') ||
    location.pathname.startsWith('/padre/mensajes') ||
    location.pathname.startsWith('/padre/psicologos') ||
    location.pathname.startsWith('/padre/reportes') ||
    location.pathname.startsWith('/padre/config') ||
    location.pathname.startsWith('/padre/camino') ||
    location.pathname.startsWith('/padre/perfil') ||
    location.pathname.startsWith('/padre/incidencias')
  );
  const childCenter = isFamily && (cur === 'padre' || isWelcome);
  const mobileTopBarRef = useRef<HTMLDivElement>(null);
  const closeMobileMenu = () => { setMob(false); requestAnimationFrame(() => mobileTopBarRef.current?.querySelector("button")?.focus()); };
  useEffect(() => {
    if (!mob) return;
    const previousOverflow = document.body.style.overflow;
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") closeMobileMenu(); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onEscape);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onEscape); };
  }, [mob]);
  const content = (
    <div
      data-portal={isFamily ? "familia" : "pro"}
      className={`flex h-screen overflow-hidden ${isFamily ? "bg-canvas flex-col" : "bg-canvas-pro flex-row"}${role === "admin" ? " asha-admin" : role === "padre" ? " asha-family" : role === "terapeuta" ? " asha-professional" : ""}${isFamily ? ' family-center-layout' : ''}${isFamily && familyImmersionActive ? ' family-center-layout--sound-immersive' : ''}`}
      style={{
        fontFamily: 'var(--font-family)',
      }}
    >
      {!isFamily && <Sidebar role={role} cur={cur} go={go} logout={logout} collapsed={role === "terapeuta" || role === "admin"} hideUserFooter={role === "terapeuta" || role === "admin"} padreUserName={padreUserName} />}

      {mob && !isFamily && (
        <div className="md:hidden fixed inset-0 z-40 flex bg-black/50 backdrop-blur-sm">
          <div className={`w-[84vw] max-w-none h-[100dvh] flex flex-col bg-white border-r-2 border-line flex-shrink-0 animate-in slide-in-from-left duration-200${familySidebarClass}`} style={{ position: "relative", isolation: "isolate", paddingTop: "max(59px, env(safe-area-inset-top))", paddingBottom: "env(safe-area-inset-bottom)" }}>
            <div className="flex shrink-0 items-center justify-between px-4 pt-4 pb-3" style={{ position: "relative", zIndex: 1 }}>
              <div className="flex items-center gap-2">
                <Isotipo size={38} />
                <span className="font-display font-semibold text-ink text-sm">
                  AshaKids
                </span>
              </div>
              <div className="flex items-center gap-2">
                {role === "terapeuta" && (
                  <NotificationCenter
                    go={(v) => {
                      go(v);
                      closeMobileMenu();
                    }}
                    compact
                  />
                )}
                <button
                  aria-label="Cerrar menú de navegación"
                  onClick={closeMobileMenu}
                  className="w-11 h-11 flex items-center justify-center hover:bg-violet-50 rounded-xl transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <Sidebar
              role={role}
              cur={cur}
              go={(v) => {
                go(v);
                closeMobileMenu();
              }}
              logout={logout}
              mobile
              padreUserName={padreUserName}
            />
          </div>
          <div
            className="flex-1"
            onClick={closeMobileMenu}
          />
        </div>
      )}

      {isFamily && !familyImmersionActive && <FamilyTopNav cur={cur} go={go} logout={logout} padreUserName={padreUserName} />}

      <div className={isFamily ? "flex flex-1 min-h-0 overflow-hidden" : "contents"}>
      {isFamily && isFamilyContextual && <FamilySidebar go={go} />}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {(role === "admin" || role === "terapeuta") && (
          <PortalHeader
            role={role}
            title={cur === "terapeuta" ? "Panel del terapeuta" : titles[cur] ?? title}
            userName={user?.nombres ? `${user.nombres} ${user.apellidos || ""}` : undefined}
            logout={logout}
            go={go}
            className="hidden md:flex"
          />
        )}
        {!isFamily && (
          <div ref={mobileTopBarRef} className="md:hidden shrink-0">
            <MobileTopBar title={title} onMenu={() => setMob(true)} menuOpen={mob} />
          </div>
        )}
        <div className="flex-1 overflow-y-auto flex min-h-0">
          <div className={`flex-1 min-w-0 overflow-x-hidden${role === "admin" ? " admin-content" : role === "padre" ? " family-content" : role === "terapeuta" ? " professional-content" : ""}${!childCenter && role !== "admin" && !(isFamily && familyImmersionActive) ? " assistant-safe-content" : ""}`}>
            <FamilyImmersionContext.Provider value={{ active: familyImmersionActive, setActive: setFamilyImmersionActive }}>
              {children}
            </FamilyImmersionContext.Provider>
          </div>


        </div>
      </main>
      </div>
      {role === 'admin' && <div className="admin-support-rail">Ayuda y asistente</div>}
      {!childCenter && role !== "admin" && !(isFamily && familyImmersionActive) && <AshhiFloat key={user?.id_usuario ?? 'guest'} role={role} />}
      {isFamily && <FirstIntroductorySessionModal go={go} />}
    </div>
  );

  if (role === "admin") return <AdminPortalTheme>{content}</AdminPortalTheme>;
  if (role === "padre") return <FamilyPortalTheme>{content}</FamilyPortalTheme>;
  if (role === "terapeuta") return <TherapistPortalTheme>{content}</TherapistPortalTheme>;
  return content;
}
