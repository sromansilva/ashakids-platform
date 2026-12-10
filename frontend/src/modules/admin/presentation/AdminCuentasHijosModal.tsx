import { useEffect, useRef } from "react";
import { Loader2, Power, X } from "lucide-react";
import { PacienteItem } from "@/modules/pacientes/domain/pacientes";
import { CuentaItem } from "@/modules/auth/domain/auth";
import { getAvatarInfo } from "@/core/config/avatars";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { StateView } from "@/shared/presentation/components/common/StateView";

interface AdminCuentasHijosModalProps {
  modalHijos: boolean;
  selected: CuentaItem | null;
  loadingHijos: boolean;
  errorHijos: string | null;
  hijosPadre: PacienteItem[];
  hijoAReactivar: PacienteItem | null;
  reactivando: boolean;
  onClose: () => void;
  onRetry?: () => void;
  onSelectReactivar: (hijo: PacienteItem) => void;
  onCancelReactivar: () => void;
  onConfirmReactivar: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getVisibleFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0
  );
}

export function AdminCuentasHijosModal({
  modalHijos,
  selected,
  loadingHijos,
  errorHijos,
  hijosPadre,
  hijoAReactivar,
  reactivando,
  onClose,
  onRetry,
  onSelectReactivar,
  onCancelReactivar,
  onConfirmReactivar,
}: AdminCuentasHijosModalProps) {
  const listDialogRef = useRef<HTMLDivElement>(null);
  const confirmDialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const backdropPointerDownRef = useRef(false);
  const lastReactivarIdRef = useRef<number | null>(null);

  useEffect(() => {
    const isOpen = Boolean(modalHijos && selected);
    if (isOpen && !wasOpenRef.current) {
      backdropPointerDownRef.current = false;
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      wasOpenRef.current = true;
      requestAnimationFrame(() => {
        if (!hijoAReactivar) {
          const closeBtn =
            listDialogRef.current?.querySelector<HTMLElement>('[data-modal-close="true"]') ??
            getVisibleFocusable(listDialogRef.current)[0];
          closeBtn?.focus();
        }
      });
      return;
    }

    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      lastReactivarIdRef.current = null;
      requestAnimationFrame(() => {
        if (prev && document.contains(prev) && (prev.offsetParent !== null || prev.getClientRects().length > 0)) {
          prev.focus();
          return;
        }
        const verHijosBtn = Array.from(document.querySelectorAll<HTMLButtonElement>("button:not([disabled])")).find(
          (btn) =>
            btn.textContent?.includes("Ver hijos") &&
            (btn.offsetParent !== null || btn.getClientRects().length > 0)
        );
        if (verHijosBtn) {
          verHijosBtn.focus();
          return;
        }
        const fallback = getVisibleFocusable(document.querySelector("main") ?? document.body)[0];
        fallback?.focus();
      });
    }
  }, [modalHijos, selected, hijoAReactivar]);

  useEffect(() => {
    if (!modalHijos || !selected) return;
    if (hijoAReactivar) {
      lastReactivarIdRef.current = hijoAReactivar.id_paciente;
      requestAnimationFrame(() => {
        const cancelBtn =
          confirmDialogRef.current?.querySelector<HTMLElement>('[data-cancel-reactivar="true"]') ??
          getVisibleFocusable(confirmDialogRef.current)[0];
        cancelBtn?.focus();
      });
    } else if (lastReactivarIdRef.current !== null) {
      const targetId = lastReactivarIdRef.current;
      lastReactivarIdRef.current = null;
      requestAnimationFrame(() => {
        const reactivarBtn = listDialogRef.current?.querySelector<HTMLElement>(
          `[data-reactivar-id="${targetId}"]`
        );
        if (reactivarBtn && (reactivarBtn.offsetParent !== null || reactivarBtn.getClientRects().length > 0)) {
          reactivarBtn.focus();
        } else {
          const closeBtn =
            listDialogRef.current?.querySelector<HTMLElement>('[data-modal-close="true"]') ??
            getVisibleFocusable(listDialogRef.current)[0];
          closeBtn?.focus();
        }
      });
    }
  }, [modalHijos, selected, hijoAReactivar]);

  useEffect(() => {
    if (!modalHijos || !selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (hijoAReactivar && !reactivando) onCancelReactivar();
        else if (!hijoAReactivar) onClose();
        return;
      }

      if (event.key === "Tab") {
        const activeContainer = hijoAReactivar ? confirmDialogRef.current : listDialogRef.current;
        const focusables = getVisibleFocusable(activeContainer);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !activeContainer?.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || !activeContainer?.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalHijos, selected, hijoAReactivar, reactivando, onCancelReactivar, onClose]);

  if (!modalHijos || !selected) return null;

  return (
    <>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${hijoAReactivar ? "hidden" : ""}`}
        aria-hidden={Boolean(hijoAReactivar)}
      >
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
        <div ref={listDialogRef} className="relative w-full max-w-lg">
          <Crd role="dialog" aria-modal="true" aria-labelledby="family-children-modal-title" className="w-full overflow-hidden flex flex-col max-h-[90vh]">
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-line">
            <div>
              <h2 id="family-children-modal-title" className="font-display font-semibold text-lg text-ink">
                Hijos de {selected.nombres} {selected.apellidos}
              </h2>
              <p className="text-xs text-ink-3 font-semibold mt-0.5">
                Cuenta: {selected.codigo_usuario} · Total: {hijosPadre.length}
              </p>
            </div>
            <Btn
              type="button"
              variant="ghost"
              size="sm"
              data-modal-close="true"
              onClick={onClose}
              aria-label="Cerrar"
              className="min-h-11 min-w-11 !px-0 text-ink-3 hover:text-ink"
            >
              <X size={18} />
            </Btn>
          </div>

          <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-3">
            {loadingHijos ? (
              <StateView variant="loading" text="Cargando hijos del padre…" />
            ) : errorHijos ? (
              <StateView variant="error" message={errorHijos} onRetry={onRetry ?? (() => {})} />
            ) : hijosPadre.length === 0 ? (
              <StateView
                variant="empty"
                title="Sin hijos registrados"
                description="Este tutor aún no tiene hijos asociados."
              />
            ) : (
              hijosPadre.map((hijo) => {
                const av = getAvatarInfo(hijo.avatar_nombre);
                return (
                  <div
                    key={hijo.id_paciente}
                    className="p-4 rounded-2xl border-2 border-line bg-surface-2 flex items-center justify-between gap-3 hover:border-violet-200 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ background: av.bgColor, border: `1.5px solid ${av.color}40` }}
                      >
                        {av.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-black text-sm text-ink truncate">
                            {hijo.nombres_paciente} {hijo.apellidos_paciente}
                          </p>
                          <Bdg color={hijo.activo ? "green" : "red"}>
                            {hijo.activo ? "Activo" : "Inactivo"}
                          </Bdg>
                        </div>
                        <p className="text-xs text-ink-3 font-medium mt-0.5">
                          {hijo.edad} años · {hijo.sexo} · Avatar: {av.name}
                        </p>
                        <p className="text-xs text-ink-3">
                          Nacimiento: {hijo.fecha_nacimiento}
                        </p>
                      </div>
                    </div>

                    {!hijo.activo && (
                      <Btn
                        variant="outline"
                        size="sm"
                        data-reactivar-id={hijo.id_paciente}
                        onClick={() => onSelectReactivar(hijo)}
                        className="min-h-11 border-ok/30 bg-ok-soft text-ok-ink hover:bg-ok-soft flex-shrink-0"
                      >
                        <Power size={13} /> Reactivar
                      </Btn>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="px-6 py-4 border-t border-line bg-surface-2 flex justify-end">
            <Btn variant="outline" onClick={onClose}>
              Cerrar
            </Btn>
          </div>
        </Crd>
        </div>
      </div>

      {/* Modal Confirmar Reactivación */}
      {hijoAReactivar && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => !reactivando && onCancelReactivar()} />
          <div ref={confirmDialogRef} className="relative w-full max-w-sm">
          <Crd role="dialog" aria-modal="true" aria-labelledby="reactivate-child-title" className="w-full p-6">
            <div className="w-12 h-12 rounded-2xl bg-ok-soft text-ok-ink flex items-center justify-center mx-auto mb-4">
              <Power size={24} />
            </div>
            <h3 id="reactivate-child-title" className="font-display font-semibold text-lg text-center text-ink mb-2">
              Reactivar a {hijoAReactivar.nombres_paciente}
            </h3>
            <p className="text-xs text-center text-ink-2 font-medium leading-relaxed mb-5">
              El paciente volverá a figurar como <strong>Activo</strong> y estará disponible nuevamente en los listados y selectores del tutor. Todo su historial clínico se conservará.
            </p>
            <div className="flex gap-2">
              <Btn
                variant="outline"
                disabled={reactivando}
                data-cancel-reactivar="true"
                onClick={onCancelReactivar}
                className="flex-1"
              >
                Cancelar
              </Btn>
              <Btn
                variant="teal"
                disabled={reactivando}
                onClick={onConfirmReactivar}
                className="flex-1"
              >
                {reactivando && <Loader2 size={13} className="animate-spin motion-reduce:animate-none" />}
                Sí, reactivar
              </Btn>
            </div>
          </Crd>
          </div>
        </div>
      )}
    </>
  );
}
