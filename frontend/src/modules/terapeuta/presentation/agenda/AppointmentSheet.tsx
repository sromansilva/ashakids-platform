import { useId, useState } from "react";
import { CalendarDays, Clock3, MapPin, Video } from "lucide-react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { ConfirmDialog, Dialog } from "@/shared/presentation/components/common/Dialog";
import { StatusBadge } from "@/shared/presentation/components/common/StatusBadge";
import { reservationStatusTone } from "@/shared/presentation/components/common/statusTone";
import { SessionActions } from "@/shared/presentation/components/common/SessionActions";

interface AppointmentSheetProps {
  appointment: AppointmentRequest | null;
  canCancel: boolean;
  busy: boolean;
  cancelError?: unknown;
  onClose: () => void;
  onConfirmCancel: () => void;
  onGoToReports: () => void;
}

function statusFor(status: AppointmentRequest["status"]) {
  const backendStatus: Record<AppointmentRequest["status"], string> = {
    "por confirmar": "PENDIENTE",
    confirmada: "CONFIRMADA",
    cancelada: "CANCELADA",
    rechazada: "CANCELADA",
    completada: "COMPLETADA",
  };
  return reservationStatusTone(backendStatus[status]);
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Revisa la conexión y vuelve a confirmar la cancelación.";
}

export function AppointmentSheet({
  appointment,
  canCancel,
  busy,
  cancelError,
  onClose,
  onConfirmCancel,
  onGoToReports,
}: AppointmentSheetProps) {
  const reasonId = useId();
  const [reasonOpen, setReasonOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  if (!appointment) return null;

  const state = statusFor(appointment.status);
  const ModalityIcon = appointment.type === "presencial" ? MapPin : Video;
  const description = appointment.date + " a las " + appointment.time + ". " + (appointment.type === "presencial" ? "Atención presencial." : "Atención virtual.");

  return (
    <>
      <Dialog
        open={Boolean(appointment)}
        onClose={onClose}
        title="Detalle de la atención"
        description={description}
        size="sheet"
        closeLabel="Cerrar detalle de la cita"
      >
        <section className="flex flex-col gap-4 rounded-ak-card border border-ak-border-subtle bg-ak-surface-sunken p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-ak-micro font-bold text-ak-text-2">Paciente</p>
            <h3 className="mt-1 break-words text-ak-title text-ak-text">{appointment.child}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-ak-small text-ak-text-2">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} aria-hidden="true" />
                <span>{appointment.date}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock3 size={14} aria-hidden="true" />
                <time dateTime={appointment.time}>{appointment.time}</time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ModalityIcon size={14} aria-hidden="true" />
                {appointment.type === "presencial" ? "Presencial" : "Virtual"}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
            {canCancel && (
              <Btn variant="danger" onClick={() => setReasonOpen(true)}>
                Cancelar cita
              </Btn>
            )}
          </div>
        </section>

        <SessionActions
          appointmentId={appointment.id}
          compact
          onGoToReports={onGoToReports}
        />
      </Dialog>

      {canCancel && (
        <>
          <Dialog
            open={reasonOpen}
            onClose={() => setReasonOpen(false)}
            title="Motivo de cancelación"
            description={"Indica el motivo para continuar con la cancelación de la cita de " + appointment.child + "."}
            size="sm"
          >
            <div className="space-y-4">
              <label htmlFor={reasonId} className="block text-ak-small font-bold text-ak-text">
                Motivo
                <textarea
                  id={reasonId}
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  rows={4}
                  required
                  placeholder="Describe por qué necesitas cancelar la cita."
                  className="mt-2 min-h-28 w-full resize-y rounded-ak-control border border-ak-border-strong bg-ak-surface-card px-3 py-2 text-base text-ak-text placeholder:text-ak-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus sm:text-ak-body"
                />
              </label>
              <p className="text-ak-small text-ak-text-2">El motivo se revisa aquí, pero la API no lo guarda.</p>
              {cancelError && (
                <p role="alert" className="rounded-ak-control border border-ak-danger-border bg-ak-danger-bg p-3 text-ak-small text-ak-danger-fg">
                  No se pudo cancelar. {errorText(cancelError)}
                </p>
              )}
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Btn variant="outline" onClick={() => setReasonOpen(false)}>Mantener cita</Btn>
              <Btn
                variant="outline"
                disabled={!cancelReason.trim()}
                onClick={() => setConfirmOpen(true)}
              >
                Continuar con la cancelación
              </Btn>
            </div>
          </Dialog>

          <ConfirmDialog
            open={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            title="Cancelar cita"
            message={"¿Confirmas cancelar la cita de " + appointment.child + "? El motivo no se enviará a la API."}
            confirmLabel="Cancelar cita"
            cancelLabel="Volver al motivo"
            tone="danger"
            busy={busy}
            onConfirm={onConfirmCancel}
          />
        </>
      )}
    </>
  );
}
