import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/modules/auth/application/useAuth";
import { getRequiredRoleForPath } from "@/core/router/paths";
import type { View } from "@/shared/domain/types/navigation";
import type { Role } from "@/shared/domain/types/navigation";
import { DashLayout } from "@/core/layouts/DashLayout";
import { titles } from "@/core/router/routeTitles";
import { isUpcomingModule } from "@/core/router/routeCapabilities";
import { ComingSoon } from '@/shared/presentation/components/common/ComingSoon';
import { SoporteLayout } from '@/modules/soporte/presentation/SoporteLayout';

type Props = {
  view: View; role: Role; go: (view: View) => void; logout: () => void;
  padreUserName: string;
};
export function PageFrame(props: Props) {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const content = isUpcomingModule(pathname) ? <ComingSoon title={titles[props.view] || 'ASHAKids'} description="Este juego todavía no está disponible. Mientras tanto, puedes explorar los mundos que sí están abiertos." actionLabel="Volver a los mundos" onAction={() => props.go('mundo-asha' as View)}/> : <Outlet />;
  if (!getRequiredRoleForPath(pathname, role)) return content;
  if (role === 'SOPORTE_TECNICO') return <div data-portal="pro" className="contents"><SoporteLayout>{content}</SoporteLayout></div>;
  return <DashLayout {...props} cur={props.view} title={titles[props.view] || "ASHAKids"}>{content}</DashLayout>;
}
