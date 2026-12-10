import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/modules/auth/application/useAuth";
import { getRequiredRoleForPath, loginDestination } from "@/core/router/paths";
import { RouteLoading } from "@/core/router/RouteLoading";
import { AccountActivation } from "@/modules/auth/presentation/AccountActivation";

export function RouteAccess({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, role, isAuthenticated, isLoading, sessionError, refreshUser } = useAuth();
  const required = getRequiredRoleForPath(location.pathname, role);
  const home = role === 'SOPORTE_TECNICO' ? '/soporte' : role === "ADMIN" ? "/admin" : role === "TERAPEUTA" ? "/terapeuta" : "/padre";
  if (sessionError && (required || user?.password_change_required)) return <main className="p-8" role="alert"><p>{sessionError}</p><button onClick={() => void refreshUser()}>Reintentar verificación</button></main>;
  if (isLoading && (required || isAuthenticated || location.pathname === "/login" || location.pathname === "/mundo-asha")) {
    return <RouteLoading label="Verificando sesión segura…" />;
  }
  if (required && !isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (user?.password_change_required && location.pathname !== "/crear-contrasena") return <AccountActivation />;
  const isSupport = user?.roles?.includes("SOPORTE_TECNICO") || role === "SOPORTE_TECNICO";
  const isAdmin = role === "ADMIN";
  const hasAccess = !required
    ? true
    : isSupport
      ? required === "SOPORTE_TECNICO"
      : isAdmin
        ? required === "ADMIN"
        : required === role || Boolean(user?.roles?.includes(required));
  if (!hasAccess) return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="max-w-md rounded-3xl border p-8 text-center bg-white">
        <h1 className="text-xl font-black">Acceso restringido</h1>
        <p className="my-4">Tu rol no tiene autorización para acceder a esta sección.</p>
        <a href={home} className="text-violet-700 font-bold">Ir a mi panel principal</a>
      </section>
    </main>
  );
  if (location.pathname === "/login" && isAuthenticated) return <Navigate to={loginDestination(role!, location.state?.from)} replace />;
  return <>{children}</>;
}
