import { useEffect, useRef, useState } from "react";
import { adminService } from "@/modules/admin/infrastructure/adminService";
import {
  CheckCircle,
  Loader2,
  Pencil,
  Power,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { CuentaItem } from "@/modules/auth/domain/auth";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

interface AdminCuentasDetalleModalProps {
  modal: "nueva" | "detail" | "editar" | "suspender" | "activar" | "eliminar" | null;
  selected: CuentaItem | null;
  errorBanner: string | null;
  submitting: boolean;
  formatDate: (iso?: string | null) => string;
  onClose: () => void;
  onOpenEditar: (item: CuentaItem) => void;
  onOpenHijos: (idUsuario: number) => void;
  onSetModal: (modal: "nueva" | "detail" | "editar" | "suspender" | "activar" | "eliminar" | null) => void;
  onConfirmSuspender: () => void;
  onConfirmActivar: () => void;
  onConfirmEliminar: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true");

const ROL_LABELS: Record<string, string> = {
  PADRE: "Familia",
  TERAPEUTA: "Terapeuta",
  ADMIN: "Administración",
  SOPORTE_TECNICO: "Soporte técnico",
};

export function AdminCuentasDetalleModal({
  modal,
  selected,
  errorBanner,
  submitting,
  formatDate,
  onClose,
  onOpenEditar,
  onOpenHijos,
  onSetModal,
  onConfirmSuspender,
  onConfirmActivar,
  onConfirmEliminar,
}: AdminCuentasDetalleModalProps) {
  const [reenviando, setReenviando] = useState(false);
  const [mensajeReenvio, setMensajeReenvio] = useState('');
  const [devActivationUrl, setDevActivationUrl] = useState<string | null>(null);
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const backdropPointerDownRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onSetModalRef = useRef(onSetModal);
  const submittingRef = useRef(submitting);

  useEffect(() => {
    onCloseRef.current = onClose;
    onSetModalRef.current = onSetModal;
    submittingRef.current = submitting;
  });

  async function reenviarActivacion() {
    if (!selected) return;
    setReenviando(true);
    setMensajeReenvio('');
    setDevActivationUrl(null);
    setEnlaceCopiado(false);
    try {
      const result = await adminService.reenviarActivacion(selected.id_usuario);
      if (result.correo_estado === 'ENVIADO') {
        setMensajeReenvio('Correo de activación enviado exitosamente.');
      } else if (result.correo_estado === 'NO_CONFIGURADO') {
        setMensajeReenvio('Modo desarrollo/simulado (correo no configurado en backend).');
      } else {
        setMensajeReenvio('El token de Gmail OAuth ha expirado o no se pudo enviar el correo.');
      }
      if (result.activation_url) {
        setDevActivationUrl(result.activation_url);
      }
    } catch (error) {
      setMensajeReenvio(error instanceof Error ? error.message : 'No se pudo reenviar la activación.');
    } finally {
      setReenviando(false);
    }
  }
  const isActiveModal = Boolean(
    modal && selected && modal !== "nueva" && modal !== "editar"
  );

  useEffect(() => {
    if (!isActiveModal) {
      const prev = previousFocusRef.current;
      if (prev && document.contains(prev)) {
        prev.focus();
      }
      previousFocusRef.current = null;
      return;
    }

    if (!previousFocusRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }

    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      (focusables[0] ?? container).focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (submittingRef.current) return;
        event.preventDefault();
        if (modal === "detail") {
          onCloseRef.current();
        } else {
          onSetModalRef.current("detail");
        }
        return;
      }
      if (event.key !== "Tab") return;
      const container = dialogRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isActiveModal, modal]);

  useEffect(() => {
    return () => {
      const prev = previousFocusRef.current;
      if (prev && document.contains(prev)) {
        prev.focus();
      }
      previousFocusRef.current = null;
    };
  }, []);

  if (!modal || !selected) return null;

  return (
    <>
      {/* ── Modal: Detalle de Cuenta ── */}
      {modal === "detail" && (
        <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onPointerDown={(e) => {
              backdropPointerDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              const shouldClose =
                backdropPointerDownRef.current &&
                e.target === e.currentTarget &&
                e.detail <= 1;
              backdropPointerDownRef.current = false;
              if (shouldClose) onClose();
            }}
          />
          <Crd role="dialog" aria-modal="true" aria-labelledby="account-detail-title" className="relative w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-line">
              <div className="flex items-center gap-2">
                <Shield size={18} className="text-violet-600" />
                <h2 id="account-detail-title" className="font-display font-semibold text-base text-ink">Detalle de cuenta</h2>
              </div>
              <Btn
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                aria-label="Cerrar"
                className="min-h-11 min-w-11 !px-0 text-ink-3 hover:text-ink"
              >
                <X size={18} />
              </Btn>
            </div>

            <div className="px-6 py-5 flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg text-white flex-shrink-0 ${
                    selected.rol === "PADRE" ? "bg-violet-600" : "bg-teal-600"
                  }`}
                >
                  {`${selected.nombres[0] || ""}${selected.apellidos[0] || ""}`.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-black text-ink text-base truncate">
                    {selected.nombres} {selected.apellidos}
                  </p>
                  <p className="text-xs text-ink-3 font-medium truncate">{selected.email}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-surface-2 border border-line text-ink">
                      {selected.codigo_usuario}
                    </span>
                    <Bdg color={selected.activo ? "green" : "red"}>
                      {selected.activo ? "Activa" : "Suspendida"}
                    </Bdg>
                  </div>
                </div>
              </div>

              {/* Ficha de datos */}
              <div className="bg-surface-2 border border-line rounded-2xl p-4 flex flex-col gap-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-ink-3 font-bold">Rol en el sistema</span>
                  <span className="font-extrabold text-ink">{ROL_LABELS[selected.rol] ?? selected.rol}</span>
                </div>
                {selected.rol === "PADRE" && (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Parentesco</span>
                      <span className="font-extrabold text-ink">
                        {selected.tutor?.parentesco || "No especificado"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Teléfono de contacto</span>
                      <span className="font-extrabold text-ink">
                        {selected.tutor?.telefono || "No especificado"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Dirección</span>
                      <span className="font-extrabold text-ink truncate max-w-[200px]">
                        {selected.tutor?.direccion || "No especificada"}
                      </span>
                    </div>
                  </>
                )}
                {selected.rol === "TERAPEUTA" && (
                  <>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Especialidad</span>
                      <span className="font-extrabold text-ink">
                        {selected.terapeuta?.especialidad || "No especificada"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Años de experiencia</span>
                      <span className="font-extrabold text-ink">
                        {selected.terapeuta?.anios_experiencia ?? "No especificado"} años
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-3 font-bold">Idiomas</span>
                      <span className="font-extrabold text-ink">
                        {selected.terapeuta?.idiomas || "Español"}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between gap-2 border-t border-line pt-2">
                  <span className="text-ink-3 font-bold">Fecha de registro</span>
                  <span className="font-extrabold text-ink">
                    {formatDate(selected.creado_en ?? selected.fecha_creacion)}
                  </span>
                </div>
              </div>

              <Btn type="button" variant="outline" size="sm" disabled={reenviando} onClick={() => void reenviarActivacion()} className="w-full min-h-11 text-violet-700">
                {reenviando ? 'Enviando...' : 'Reenviar activación'}
              </Btn>
              {mensajeReenvio && <p role="status" className="text-sm font-semibold text-ink-2">{mensajeReenvio}</p>}
              {devActivationUrl && (
                <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 p-3 flex flex-col gap-2">
                  <p className="text-xs font-bold text-violet-900">Enlace de activación (Modo desarrollo):</p>
                  <Btn
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(devActivationUrl);
                      setEnlaceCopiado(true);
                      setTimeout(() => setEnlaceCopiado(false), 3000);
                    }}
                    className="w-full min-h-11"
                  >
                    {enlaceCopiado ? '¡Enlace copiado al portapapeles!' : 'Copiar enlace directo de activación'}
                  </Btn>
                </div>
              )}
              {/* Botonera de acciones */}
              <div className="flex flex-col gap-2.5 pt-2">
                {selected.rol === "PADRE" && (
                  <Btn
                    variant="primary"
                    onClick={() => onOpenHijos(selected.id_usuario)}
                    className="w-full"
                  >
                    <Users size={15} className="shrink-0" /> Ver hijos
                  </Btn>
                )}
                <div className="flex gap-2">
                  <Btn
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenEditar(selected)}
                    className="flex-1 px-3 whitespace-nowrap"
                  >
                    <Pencil size={15} className="shrink-0" /> Editar datos
                  </Btn>
                  <Btn
                    variant="outline"
                    size="sm"
                    onClick={() => onSetModal(selected.activo ? "suspender" : "activar")}
                    className={`flex-1 px-3 whitespace-nowrap ${
                      selected.activo
                        ? "border-warn/40 bg-warn-soft text-warn-ink hover:bg-warn-soft"
                        : "border-ok/40 bg-ok-soft text-ok-ink hover:bg-ok-soft"
                    }`}
                  >
                    <Power size={15} className="shrink-0" />
                    {selected.activo ? "Suspender" : "Activar"}
                  </Btn>
                </div>
                <Btn
                  variant="danger"
                  size="sm"
                  onClick={() => onSetModal("eliminar")}
                  className="w-full py-2.5 px-4 leading-snug text-center"
                >
                  <Trash2 size={15} className="shrink-0" /> Eliminar cuenta permanentemente
                </Btn>
              </div>
            </div>
          </Crd>
        </div>
      )}

      {/* ── Modal de Confirmación: Suspender Cuenta ── */}
      {modal === "suspender" && (
        <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => !submitting && onSetModal("detail")} />
          <Crd role="dialog" aria-modal="true" aria-labelledby="suspend-account-title" className="relative w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-warn-soft text-warn-ink flex items-center justify-center mx-auto mb-4 border border-warn/30">
              <Power size={28} />
            </div>
            <h3 id="suspend-account-title" className="font-display font-semibold text-lg text-ink">¿Suspender esta cuenta?</h3>
            <p className="text-xs text-ink-2 font-medium mt-2 leading-relaxed">
              Vas a suspender la cuenta de{" "}
              <strong className="text-ink">
                {selected.nombres} ({selected.codigo_usuario})
              </strong>
              . Sus sesiones activas serán revocadas de inmediato y no podrá ingresar a la plataforma hasta que sea reactivada.
            </p>
            {errorBanner && (
              <div className="mt-3 bg-danger-soft text-danger-ink text-xs font-bold p-2.5 rounded-xl text-left">
                {errorBanner}
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <Btn
                variant="outline"
                onClick={() => onSetModal("detail")}
                disabled={submitting}
                className="flex-1"
              >
                Cancelar
              </Btn>
              <Btn
                variant="cta"
                onClick={onConfirmSuspender}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> : "Sí, suspender"}
              </Btn>
            </div>
          </Crd>
        </div>
      )}

      {/* ── Modal de Confirmación: Activar Cuenta ── */}
      {modal === "activar" && (
        <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => !submitting && onSetModal("detail")} />
          <Crd role="dialog" aria-modal="true" aria-labelledby="activate-account-title" className="relative w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-ok-soft text-ok-ink flex items-center justify-center mx-auto mb-4 border border-ok/30">
              <CheckCircle size={28} />
            </div>
            <h3 id="activate-account-title" className="font-display font-semibold text-lg text-ink">¿Reactivar esta cuenta?</h3>
            <p className="text-xs text-ink-2 font-medium mt-2 leading-relaxed">
              Vas a reactivar la cuenta de{" "}
              <strong className="text-ink">
                {selected.nombres} ({selected.codigo_usuario})
              </strong>
              . El usuario podrá iniciar sesión nuevamente con sus credenciales habituales.
            </p>
            {errorBanner && (
              <div className="mt-3 bg-danger-soft text-danger-ink text-xs font-bold p-2.5 rounded-xl text-left">
                {errorBanner}
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <Btn
                variant="outline"
                onClick={() => onSetModal("detail")}
                disabled={submitting}
                className="flex-1"
              >
                Cancelar
              </Btn>
              <Btn
                variant="teal"
                onClick={onConfirmActivar}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> : "Sí, reactivar"}
              </Btn>
            </div>
          </Crd>
        </div>
      )}

      {/* ── Modal de Confirmación: Eliminar Cuenta Permanentemente ── */}
      {modal === "eliminar" && (
        <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => !submitting && onSetModal("detail")} />
          <Crd role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="relative w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-danger-soft text-danger-ink flex items-center justify-center mx-auto mb-4 border border-danger/30">
              <Trash2 size={28} />
            </div>
            <h3 id="delete-account-title" className="font-display font-semibold text-lg text-ink">¿Eliminar permanentemente?</h3>
            <p className="text-xs text-ink-2 font-medium mt-2 leading-relaxed">
              Esta acción no se puede deshacer. Se eliminará la cuenta de{" "}
              <strong className="text-ink">
                {selected.nombres} ({selected.codigo_usuario})
              </strong>
              . Si la cuenta posee pacientes, tratamientos o historial relacionado, el sistema rechazará la eliminación por integridad clínica.
            </p>
            {errorBanner && (
              <div className="mt-3 bg-danger-soft text-danger-ink text-xs font-bold p-2.5 rounded-xl text-left">
                {errorBanner}
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <Btn
                variant="outline"
                onClick={() => onSetModal("detail")}
                disabled={submitting}
                className="flex-1"
              >
                Cancelar
              </Btn>
              <Btn
                variant="danger"
                onClick={onConfirmEliminar}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? <Loader2 size={16} className="animate-spin motion-reduce:animate-none" /> : "Confirmar eliminación"}
              </Btn>
            </div>
          </Crd>
        </div>
      )}
    </>
  );
}
