import { useNavigate } from "react-router-dom";
import { StateView, getRemoteState } from "@/shared/presentation/components/common/StateView";
import { usePadreReportes } from "@/modules/padre/presentation/reports/usePadreReportes";
import { PadreReportesView } from "@/modules/padre/presentation/reports/PadreReportesView";

export function PadreReportes() {
  const { openSession, setOpenSession, sessions, childName, hasChild, isLoading, error, retry } = usePadreReportes();
  const navigate = useNavigate();
  const state = getRemoteState(
    { isLoading, error, data: isLoading || error ? undefined : sessions },
    {
      onRetry: retry,
      errorMessage: "No pudimos cargar los reportes. Intenta nuevamente.",
      empty: {
        title: hasChild ? `Aún no hay sesiones de ${childName}` : "Aún no hay un hijo o hija registrado",
        description: hasChild
          ? "Cuando haya una sesión atendida, aparecerá aquí. El reporte se muestra cuando el profesional lo firma y autoriza compartirlo con tu familia."
          : "Registra a tu hijo o hija para ver aquí sus sesiones y reportes.",
        action: hasChild
          ? { label: "Ir a la agenda", onClick: () => navigate("/padre/agenda") }
          : { label: "Registrar hijo o hija", onClick: () => navigate("/padre/config?tab=hijos") },
      },
      isEmpty: (items) => items.length === 0,
    },
  );
  return (
    <PadreReportesView
      sessions={sessions}
      setOpenSession={setOpenSession}
      openSession={openSession}
      childName={childName}
      hasKnownCount={!isLoading && !error}
      state={state ? <StateView {...state} /> : null}
    />
  );
}
