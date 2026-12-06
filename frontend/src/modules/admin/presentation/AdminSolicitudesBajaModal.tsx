import React, { useEffect, useRef } from "react";
import { CalendarDays, Inbox, Loader2, RefreshCw, User, UserX, X } from "lucide-react";
import type { SolicitudBajaItem } from "@/modules/admin/infrastructure/adminService";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";

interface AdminSolicitudesBajaModalProps {
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  items: SolicitudBajaItem[];
  formatDate: (d?: string | null) => string;
  onClose: () => void;
  onRefresh: () => void;
  onInspectAccount?: (idUsuario: number) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const AdminSolicitudesBajaModal: React.FC<AdminSolicitudesBajaModalProps> = ({
  isOpen,
  loading,
  error,
  items,
  formatDate,
  onClose,
  onRefresh,
  onInspectAccount,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
      );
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
      const prev = previousFocusRef.current;
      if (prev && document.contains(prev)) {
        prev.focus();
      }
      previousFocusRef.current = null;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-solicitudes-baja-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none"
    >
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-xs" onClick={onClose} />
      <div className="asha-card relative w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-line bg-surface-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-danger-soft border border-danger/30 text-danger-ink flex items-center justify-center shrink-0">
              <UserX size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="modal-solicitudes-baja-title"
                className="font-display text-lg sm:text-xl font-semibold text-ink leading-tight"
              >
                Bajas pendientes
              </h2>
              <p className="text-xs sm:text-sm font-medium text-ink-2">
                Solicitudes de desactivación de cuenta enviadas por familias.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Actualizar solicitudes de baja"
              className="w-11 h-11 rounded-2xl border-2 border-line bg-white text-ink-2 hover:bg-violet-50 hover:text-violet-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="w-11 h-11 rounded-2xl border-2 border-line bg-white text-ink-2 hover:bg-violet-50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl bg-danger-soft border border-danger/30 px-4 py-3 text-xs sm:text-sm font-bold text-danger-ink"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-ink-2">
              <Loader2 size={28} className="animate-spin text-violet-600" />
              <p className="text-sm font-bold">Cargando solicitudes de baja…</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center rounded-3xl border-2 border-dashed border-line bg-surface-2">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 mx-auto mb-3 flex items-center justify-center">
                <Inbox size={22} aria-hidden="true" />
              </div>
              <p className="text-base font-extrabold text-ink">No hay solicitudes de baja registradas</p>
              <p className="text-xs sm:text-sm font-medium text-ink-2 mt-1">
                Cuando un padre solicite la desactivación de su cuenta, aparecerá en este listado.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border-2 border-line">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-2 border-b border-line text-xs font-bold text-ink-3">
                    <th className="px-4 py-3">Padre solicitante</th>
                    <th className="px-4 py-3">Fecha de solicitud</th>
                    <th className="px-4 py-3">Estado cuenta</th>
                    {onInspectAccount && <th className="px-4 py-3 text-right">Acción</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {items.map((item) => (
                    <tr key={item.id_solicitud} className="hover:bg-surface-2 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                            <User size={15} aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-ink truncate">{item.padre_nombre}</p>
                            <p className="text-xs font-medium text-ink-2 truncate">
                              {item.codigo_usuario} · {item.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                          <CalendarDays size={14} className="text-violet-600" aria-hidden="true" />
                          {formatDate(item.fecha_solicitud)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Bdg color={item.cuenta_activa ? "orange" : "red"}>
                          {item.cuenta_activa ? "Activa (por revisar)" : "Suspendida"}
                        </Bdg>
                      </td>
                      {onInspectAccount && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <Btn
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => onInspectAccount(item.id_usuario)}
                          >
                            Ver cuenta
                          </Btn>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
