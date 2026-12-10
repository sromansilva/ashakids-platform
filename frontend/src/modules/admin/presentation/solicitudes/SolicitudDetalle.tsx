import { CheckCircle2, Info, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Av } from "@/shared/presentation/components/common/Av";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import type { SolicitudAcceso } from "@/modules/admin/infrastructure/adminService";
import { DniVerificacionBadge } from "./DniVerificacionBadge";
import { AVISO_TEXTO, fecha, iniciales, nombreCompleto, TEXTO_RETENCION_DEPURADA, type DniFeedback } from "./solicitudesFormat";

interface SolicitudDetalleProps {
  s: SolicitudAcceso;
  dniFeedback?: DniFeedback;
  confirmingAprobar: boolean;
  busy: boolean;
  verificandoDni: boolean;
  onAskAprobar: () => void;
  onCancelAprobar: () => void;
  onConfirmAprobar: () => void;
  onOpenRejectDialog: () => void;
  onVerificarDni: () => void;
  onReenviar: () => void;
  reenviando: boolean;
}

export function SolicitudDetalle({
  s,
  dniFeedback,
  confirmingAprobar,
  busy,
  verificandoDni,
  onAskAprobar,
  onCancelAprobar,
  onConfirmAprobar,
  onOpenRejectDialog,
  onVerificarDni,
  onReenviar,
  reenviando,
}: SolicitudDetalleProps) {
  const campos = [
    { l: "Nombres", v: s.nombres ?? TEXTO_RETENCION_DEPURADA },
    { l: "Apellidos", v: s.apellidos ?? TEXTO_RETENCION_DEPURADA },
    { l: "Correo", v: s.email ?? TEXTO_RETENCION_DEPURADA },
    { l: "Teléfono (WhatsApp)", v: s.telefono ?? TEXTO_RETENCION_DEPURADA },
    { l: "Fecha de solicitud", v: fecha(s.creado_en) },
  ];

  const estadoDni = dniFeedback?.estado ?? s.dni_verificacion_estado;
  const fechaDni = dniFeedback?.verificado_en ?? s.dni_verificado_en;
  const nombreReniecDni = dniFeedback?.nombre_reniec;

  const estadoBadgeColor =
    s.estado === "APROBADA"
      ? "green"
      : s.estado === "RECHAZADA"
        ? "red"
        : s.estado === "PROCESANDO"
          ? "violet"
          : "orange";

  return (
    <Crd className="p-5">
      <div className="mb-5 flex items-start gap-4">
        <Av initials={iniciales(s)} color="var(--color-violet-600)" size="xl" />
        <div className="min-w-0">
          <h2 className="font-display break-words text-xl font-semibold text-ink">
            {nombreCompleto(s)}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-ink-2">
            <span>Solicitud #{s.id_solicitud} ·</span>
            <Bdg color={estadoBadgeColor}>
              {s.estado === "PROCESANDO"
                ? "Procesando"
                : s.estado.charAt(0) + s.estado.slice(1).toLowerCase()}
            </Bdg>
          </div>
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        {/* Campo DNI con botón de verificación e insignia */}
        <div className="min-w-0 rounded-2xl bg-surface-2 p-3 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-ink-3">DNI</p>
              <p className="text-base font-extrabold text-ink">{s.dni ?? TEXTO_RETENCION_DEPURADA}</p>
            </div>
            {s.estado === "PENDIENTE" && (
              <Btn
                type="button"
                variant="outline"
                size="sm"
                disabled={verificandoDni}
                onClick={onVerificarDni}
              >
                {verificandoDni ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={14} />}
                {verificandoDni ? "Verificando DNI…" : "Verificar DNI"}
              </Btn>
            )}
          </div>
          {estadoDni && (
            <div className="mt-2.5 border-t border-line pt-2" aria-live="polite">
              <DniVerificacionBadge estado={estadoDni} verificadoEn={fechaDni} nombreReniec={nombreReniecDni} />
            </div>
          )}
        </div>

        {campos.map((c) => (
          <div
            key={c.l}
            className={`min-w-0 rounded-2xl bg-surface-2 p-3 ${c.l === "Correo" ? "sm:col-span-2" : ""}`}
          >
            <p className="text-xs font-bold text-ink-3">{c.l}</p>
            <p className="break-words text-sm font-bold text-ink">{c.v}</p>
          </div>
        ))}
      </div>

      {s.estado === "PENDIENTE" && !confirmingAprobar && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Btn
            type="button"
            variant="primary"
            size="md"
            onClick={onAskAprobar}
            className="flex-1"
          >
            Aprobar
          </Btn>
          <Btn
            type="button"
            variant="danger"
            size="md"
            onClick={onOpenRejectDialog}
            className="flex-1"
          >
            Rechazar
          </Btn>
        </div>
      )}

      {s.estado === "PENDIENTE" && confirmingAprobar && (
        <div
          role="alertdialog"
          aria-label="Confirmar aprobación"
          className="rounded-2xl border-2 border-line bg-surface-2 p-4"
        >
          <p className="mb-1 flex items-center gap-2 text-sm font-extrabold text-ink">
            <Info size={16} className="text-violet-600" />
            ¿Aprobar la solicitud de {s.nombres ?? "esta familia"}?
          </p>
          <p className="mb-3 text-sm font-medium text-ink-2">
            Se creará la cuenta familiar y se enviará el enlace de activación al correo registrado.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Btn
              type="button"
              variant="primary"
              size="md"
              disabled={busy}
              onClick={onConfirmAprobar}
              className="flex-1"
            >
              {busy && <Loader2 size={14} className="animate-spin" />}
              Confirmar aprobación
            </Btn>
            <Btn
              type="button"
              variant="outline"
              size="md"
              disabled={busy}
              onClick={onCancelAprobar}
              className="flex-1"
            >
              Volver
            </Btn>
          </div>
        </div>
      )}

      {s.estado === "PROCESANDO" && (
        <p className="rounded-2xl bg-surface-2 p-3 text-sm font-bold text-ink-2">
          Otra revisión está procesando esta solicitud. Actualiza en unos segundos.
        </p>
      )}

      {s.estado === "APROBADA" && (
        <div className="space-y-3 rounded-2xl border border-ok/30 bg-ok-soft p-4 text-sm font-semibold text-ok-ink">
          <p className="flex items-center gap-2 font-extrabold text-ok-ink">
            <CheckCircle2 size={16} /> Aprobada el {fecha(s.revisado_en)}
          </p>
          {s.correo_estado === "ENVIADO" ? (
            <p className="text-xs text-ok-ink">El enlace de activación se envió al correo.</p>
          ) : (
            <div className="rounded-2xl border border-warn/30 bg-warn-soft p-3 text-xs text-warn-ink">
              <p className="font-bold">El correo de activación no salió ({s.correo_estado ?? "sin dato"}).</p>
              <p className="mt-0.5">Usa el reenvío de activación para enviar el enlace a la familia.</p>
            </div>
          )}
          {s.id_usuario_creado && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Btn
                type="button"
                variant={s.correo_estado !== "ENVIADO" ? "primary" : "outline"}
                size="sm"
                disabled={reenviando}
                onClick={onReenviar}
              >
                {reenviando && <Loader2 size={13} className="animate-spin" />}
                {reenviando ? "Enviando..." : "Reenviar activación"}
              </Btn>
              {s.correo_estado !== "ENVIADO" && (
                <Bdg color="violet">
                  Acción recomendada
                </Bdg>
              )}
            </div>
          )}
          {s.aviso_whatsapp_estado && (
            <p className="text-xs text-ink-2">
              {AVISO_TEXTO[s.aviso_whatsapp_estado] ?? `Aviso por WhatsApp: ${s.aviso_whatsapp_estado}.`}
            </p>
          )}
        </div>
      )}

      {s.estado === "RECHAZADA" && (
        <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm font-semibold text-danger-ink">
          <p className="flex items-center gap-2 font-extrabold text-danger-ink">
            <XCircle size={16} /> Rechazada el {fecha(s.revisado_en)}
          </p>
          {s.motivo_rechazo && (
            <div className="rounded-2xl border border-danger/30 bg-white/80 p-3 text-sm">
              <p className="text-xs font-bold text-danger-ink">Motivo del rechazo</p>
              <p className="mt-0.5 text-sm font-bold text-ink">{s.motivo_rechazo}</p>
            </div>
          )}
          {s.aviso_whatsapp_estado && (
            <p className="text-xs text-danger-ink">
              {AVISO_TEXTO[s.aviso_whatsapp_estado] ?? `Aviso por WhatsApp: ${s.aviso_whatsapp_estado}.`}
            </p>
          )}
        </div>
      )}
    </Crd>
  );
}
