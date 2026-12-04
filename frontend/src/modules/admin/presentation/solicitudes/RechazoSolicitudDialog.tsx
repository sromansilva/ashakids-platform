import { useState } from "react";
import { AlertTriangle, Loader2, MessageCircle, XCircle } from "lucide-react";
import type { SolicitudAcceso } from "@/modules/admin/infrastructure/adminService";
import { AdminFormDialog, adminFormInputClass, adminFormLabelClass } from "../AdminFormDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";

interface RechazoSolicitudDialogProps {
  solicitud: SolicitudAcceso;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (motivo: string) => void;
}

export function RechazoSolicitudDialog({
  solicitud,
  busy,
  error,
  onClose,
  onConfirm,
}: RechazoSolicitudDialogProps) {
  const [motivo, setMotivo] = useState("");
  const motivoTrimmed = motivo.trim();
  const isValidMotivo = motivoTrimmed.length >= 10 && motivoTrimmed.length <= 300;

  return (
    <AdminFormDialog
      ariaLabelledBy="dialog-rechazar-solicitud"
      eyebrow="Solicitud de acceso por WhatsApp"
      title={`Rechazar solicitud de ${solicitud.nombres}`}
      subtitle="Indica el motivo del rechazo para informar a la familia."
      icon={XCircle}
      maxWidth="max-w-xl"
      onClose={onClose}
      footer={
        <>
          <Btn
            type="button"
            variant="outline"
            size="md"
            disabled={busy}
            onClick={onClose}
          >
            Cancelar
          </Btn>
          <Btn
            type="button"
            variant="danger"
            size="md"
            disabled={busy || !isValidMotivo}
            onClick={() => onConfirm(motivoTrimmed)}
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            Rechazar solicitud
          </Btn>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-warn/30 bg-warn-soft p-3.5 text-xs font-semibold text-warn-ink">
          <MessageCircle size={18} className="mt-0.5 shrink-0 text-warn-ink" />
          <p>
            La familia recibirá este motivo por correo y, si escribió en las últimas 24 horas, también por
            WhatsApp.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger-soft p-3 text-sm font-bold text-danger-ink"
          >
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="motivo-rechazo" className={adminFormLabelClass}>
            Motivo del rechazo <span className="text-danger">*</span>
          </label>
          <p className="mt-0.5 text-xs font-medium text-ink-2">
            Mínimo 10 caracteres, máximo 300. Sé claro y respetuoso con la familia.
          </p>
          <textarea
            id="motivo-rechazo"
            required
            rows={4}
            maxLength={300}
            disabled={busy}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ejemplo: No pudimos verificar la identidad con el DNI proporcionado."
            className={`${adminFormInputClass} min-h-[100px] resize-none`}
          />
          <div className="mt-1.5 flex justify-between text-xs font-bold text-ink-3">
            <span>
              {motivoTrimmed.length > 0 && motivoTrimmed.length < 10 && (
                <span className="text-warn-ink">
                  Mínimo 10 caracteres (faltan {10 - motivoTrimmed.length})
                </span>
              )}
            </span>
            <span className={motivo.length > 300 ? "font-black text-danger" : ""}>
              {motivo.length}/300
            </span>
          </div>
        </div>
      </div>
    </AdminFormDialog>
  );
}
