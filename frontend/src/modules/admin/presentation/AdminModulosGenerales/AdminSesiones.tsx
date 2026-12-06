import { useState } from "react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Modal } from "@/shared/presentation/components/common/Modal";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { StateView, remoteErrorMessage } from "@/shared/presentation/components/common/StateView";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { sessionsService, type AdminClinicalReportSummary } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { AdminSesionesDetail } from "./AdminSesionesDetail";
import { AdminSesionesRow } from "./AdminSesionesRow";

function formatSessionDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return date.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AdminSesiones() {
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const query = useRemote(["admin-clinical-reports"], (signal) =>
    readAllPages((offset) => sessionsService.adminReports({ limit: 100, offset }, signal), signal),
  );

  const reports: AdminClinicalReportSummary[] = query.data ?? [];
  const hasData = query.data !== undefined;
  const selectedReport = reports.find((report) => report.id_sesion === selectedSession);

  return (
    <PageShell>
      <PageHeader
        title="Reportes clínicos"
        description="Consulta los reportes guardados por el equipo clínico."
        actions={
          <Btn size="sm" variant="outline" onClick={() => void query.refetch()}>
            Actualizar
          </Btn>
        }
      />

      {query.error && (
        <StateView
          variant="error"
          message={remoteErrorMessage(query.error, "No pudimos cargar los reportes. Intenta nuevamente.")}
          onRetry={() => void query.refetch()}
        />
      )}

      {!hasData && query.error ? null : !hasData && query.isPending ? (
        <StateView variant="loading" text="Cargando reportes…" />
      ) : reports.length === 0 ? (
        <StateView
          variant="empty"
          title="Aún no hay reportes clínicos guardados"
          description="Los reportes aparecerán aquí cuando el equipo clínico los guarde."
        />
      ) : (
        <Crd className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <h2 className="font-display text-base font-semibold text-ink">Reportes disponibles</h2>
            <Bdg color="green">{reports.length} reportes</Bdg>
          </div>
          <div className="divide-y divide-line">
            {reports.map((report) => (
              <AdminSesionesRow
                key={report.id_sesion}
                item={report}
                selected={selectedSession === report.id_sesion}
                onSelect={(id) => setSelectedSession(selectedSession === id ? null : id)}
                formatDate={formatSessionDate}
              />
            ))}
          </div>
        </Crd>
      )}

      <Modal
        open={!!selectedReport}
        onClose={() => setSelectedSession(null)}
        size="lg"
        title="Reporte clínico"
        subtitle={
          selectedReport
            ? `${selectedReport.paciente_nombre} · ${formatSessionDate(selectedReport.fecha_sesion)}`
            : undefined
        }
      >
        {selectedReport && <AdminSesionesDetail report={selectedReport} />}
      </Modal>
    </PageShell>
  );
}
