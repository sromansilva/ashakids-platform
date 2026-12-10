import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { ReportDownload } from "@/shared/presentation/components/common/ReportDownload";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { sessionsService, type AdminClinicalReportSummary } from "@/modules/clinica/infrastructure/clinicalService";

function reportValue(value: string | null): string {
  return value?.trim() || "Sin registrar";
}

function isAuthOrNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("status" in error)) return false;
  const status = (error as { status?: unknown }).status;
  return status === 401 || status === 403 || status === 404;
}

export function AdminSesionesDetail({ report: summary }: { report: AdminClinicalReportSummary }) {
  const query = useRemote(
    ["admin-clinical-report", summary.id_sesion],
    (signal) => sessionsService.report(summary.id_sesion, signal),
  );
  const report = query.data;
  const hideReportOnError = isAuthOrNotFoundError(query.error);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-2">Reporte de sesión #{summary.id_sesion}</p>
        <Bdg color={summary.estado_reporte === "FIRMADO" ? "green" : "orange"}>
          {summary.estado_reporte === "FIRMADO" ? "Firmado" : "Borrador"}
        </Bdg>
      </div>

      <RemoteFeedback
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />

      {query.isSuccess && !report && (
        <Crd className="p-4 text-sm text-ink-2">Este reporte ya no está disponible.</Crd>
      )}

      {report && !hideReportOnError && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              { label: "Observaciones iniciales", value: reportValue(report.observaciones_iniciales) },
              { label: "Objetivos trabajados", value: reportValue(report.objetivos_trabajados) },
              { label: "Nivel de apoyo", value: reportValue(report.nivel_ayuda) },
              { label: "Próximos pasos", value: reportValue(report.proximos_pasos) },
            ].map((field) => (
              <Crd key={field.label} className="min-w-0 p-4">
                <dt className="text-xs font-bold text-ink-3">{field.label}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-ink">{field.value}</dd>
              </Crd>
            ))}
          </dl>
          {report.estado_reporte === "FIRMADO" && report.firmado_por && (
            <p className="text-xs text-ink-3">Firmado por {report.firmado_por}</p>
          )}
          <ReportDownload sessionId={summary.id_sesion} />
        </>
      )}
    </div>
  );
}
