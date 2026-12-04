import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/modules/auth/application/useAuth";
import { pathToView, viewToPath, loginDestination } from "@/core/router/paths";
import type { View } from "@/shared/domain/types/navigation";
import type { Role } from "@/shared/domain/types/navigation";
import type { SemanticRole } from "@/modules/auth/domain/auth";
export function useAppShell() {
const location = useLocation();
const navigate = useNavigate();
const { user, role: authRole, logout: authLogout } = useAuth();
const view: View = pathToView(location.pathname, authRole);
const role: Role = authRole ? (authRole.toLowerCase() as Role) : null;
const [padreUserName, setPadreUserName] = useState("");
const [padrePlan, setPadrePlan] = useState<"exploracion" | "familia">("exploracion");
useEffect(() => {
    if (user) {
      setPadreUserName(`${user.nombres} ${user.apellidos}`);
    }
  }, [user]);
const handleLogin = (semanticRole: SemanticRole, plan: "exploracion" | "familia" = "familia") => {
    if (semanticRole === "PADRE") setPadrePlan(plan);
    navigate(loginDestination(semanticRole, location.state?.from), { replace: true });
  };
const handleLogout = async () => {
    try {
      await authLogout();
    } catch {
      // Ignorar error de red si expiró la sesión
    }
    navigate("/login");
  };
const go = (target: View | string) => {
    const targetPath = viewToPath(target);
    navigate(targetPath);
  };
return { view, role, authRole, go, navigate, location, handleLogin, handleLogout, padreUserName, padrePlan, setPadreUserName };
}
