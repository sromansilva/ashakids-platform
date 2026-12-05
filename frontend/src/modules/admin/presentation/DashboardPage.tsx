/**
 * Página principal del dashboard de administración. La ruta la protege AppRouter con RouteAccess.
 */

import React from "react";
import { View } from "@/shared/domain/types/navigation";
import { AdminPanel } from "@/modules/admin/presentation/AdminPanel";

interface AdminDashboardPageProps {
  go: (v: View) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  go,
}) => {
  return <AdminPanel go={go} />;
};
