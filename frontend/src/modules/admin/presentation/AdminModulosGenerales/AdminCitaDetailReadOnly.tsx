import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { ReportDownload } from "@/shared/presentation/components/common/ReportDownload";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import { reservationStatusLabel } from "@/shared/domain/statusLabels";
import { ApiError } from "@/core/api/client";
import type { Appointment } from "@/modules/clinica/domain/clinical";

interface AdminCitaDetailReadOnlyProps {
  appointment: Appointment;
  dateLabel: string;
  durationLabel: string;
}

function reportValue(value: string | null): string {
  return value?.trim() || "Sin registrar";
}

export function AdminCitaDetailReadOnly({
  appointment,
  dateLabel,
  durationLabel,
}: AdminCitaDetailReadOnlyProps) {
  const sessionId = appointment.id_sesion;
  const hasSession = Number.isInteger(sessionId) && Number(sessionId) > 0;
  const reportQuery = useRemote(
    ["admin-appointment-report", sessionId],
    (signal) => sessionsService.report(sessionId!, signal),
    hasSession,
  );
  const signedReport = reportQuery.data?.estado_reporte === "FIRMADO" ? reportQuery.data : null;
  const reportUnavailable = reportQuery.error instanceof ApiError && reportQuery.error.status === 404;

  return (
    <div className="space-y-4">
      <Crd className="p-4 sm:p-5">
        <h2 className="font-display text-base font-semibold text-ink">Información de la cita</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <Detail label="Paciente" value={appointment.paciente_nombre} />
          <Detail label="Terapeuta" value={appointment.terapeuta_nombre} />
          <Detail label="Fecha y hora" value={dateLabel} />
          <Detail label="Duración" value={durationLabel} />
          <Detail label="Modalidad" value={appointment.modalidad === "VIRTUAL" ? "Virtual" : "Presencial"} />
          <Detail label="Estado de la cita" value={reservationStatusLabel(appointment.estado_reserva)} />
          <Detail label="Registro clínico" value={hasSession ? "Sesión registrada" : "Sin sesión asociada"} />
        </dl>
      </Crd>

      <Crd className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-ink">Reporte clínico</h2>
          {signedReport && <Bdg color="green">Firmado</Bdg>}
        </div>

        {!hasSession ? (
          <p className="text-sm text-ink-2" role="status">
            Esta cita aún no tiene una sesión asociada, por lo que todavía no hay reporte.
          </p>
        ) : (
          <>
            <RemoteFeedback
              pending={reportQuery.isPending}
              error={reportUnavailable ? null : reportQuery.error}
              retry={() => void reportQuery.refetch()}
            />
            {(reportQuery.isSuccess || reportUnavailable) && !signedReport && (
              <p className="text-sm text-ink-2" role="status">
                Aún no hay un reporte firmado disponible para esta sesión.
              </p>
            )}
            {signedReport && (
              <>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <Detail label="Observaciones iniciales" value={reportValue(signedReport.observaciones_iniciales)} />
                  <Detail label="Objetivos trabajados" value={reportValue(signedReport.objetivos_trabajados)} />
                  <Detail label="Nivel de apoyo" value={reportValue(signedReport.nivel_ayuda)} />
                  <Detail label="Próximos pasos" value={reportValue(signedReport.proximos_pasos)} />
                </dl>
                {signedReport.firmado_por && (
                  <p className="text-xs text-ink-3">Firmado por {signedReport.firmado_por}</p>
                )}
                <ReportDownload sessionId={sessionId!} />
              </>
            )}
          </>
        )}
      </Crd>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-bold text-ink-3">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}
