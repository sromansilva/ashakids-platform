/**
 * Página principal del dashboard de terapeuta. La ruta la protege AppRouter con RouteAccess.
 */

import React from "react";
import { View } from "@/shared/domain/types/navigation";
import { TerapeutaHome } from "@/modules/terapeuta/presentation/TerapeutaHome";

interface TerapeutaDashboardPageProps {
  go: (v: View) => void;
}

export const TerapeutaDashboardPage: React.FC<TerapeutaDashboardPageProps> = ({
  go,
}) => {
  return <TerapeutaHome go={go} />;
};
