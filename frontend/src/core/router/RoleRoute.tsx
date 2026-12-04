/**
 * Componente que restringe el acceso según el rol semántico del usuario (PADRE, TERAPEUTA, ADMIN).
 * Redirige a /login si no hay sesión, y muestra pantalla de acceso restringido si el rol no coincide.
 */

import React from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/modules/auth/application/useAuth";
import { SemanticRole } from "@/modules/auth/domain/auth";

interface RoleRouteProps {
  allowedRole: SemanticRole;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const RoleRoute: React.FC<RoleRouteProps> = ({
  allowedRole,
  children,
  fallback,
}) => {
  const { role, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas-pro" style={{ fontFamily: 'var(--font-family)' }}>
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
          <p className="text-sm font-semibold text-ink-2">
            Verificando permisos de acceso...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role !== allowedRole) {
    const homePath =
      role === "ADMIN"
        ? "/admin"
        : role === "TERAPEUTA"
          ? "/terapeuta"
          : role === "SOPORTE_TECNICO"
            ? "/soporte"
            : "/padre";
    return (
      fallback || (
        <div className="flex h-screen items-center justify-center p-6 text-center bg-canvas-pro" style={{ fontFamily: 'var(--font-family)' }}>
          <div className="asha-card max-w-md p-8">
            <span className="text-4xl" aria-hidden="true">🚫</span>
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">
              Acceso restringido
            </h2>
            <p className="mt-2 text-sm font-semibold text-ink-2">
              Tu rol actual ({role || "Sin sesión"}) no tiene autorización para acceder a la sección de {allowedRole}.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                to={homePath}
                className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-700 asha-press asha-press-violet"
              >
                Ir a mi panel principal
              </Link>
            </div>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
};
