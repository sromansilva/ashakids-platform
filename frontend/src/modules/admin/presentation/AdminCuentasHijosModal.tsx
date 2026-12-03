import { useEffect } from "react";
import { Loader2, Power, X } from "lucide-react";
import { PacienteItem } from "@/modules/pacientes/domain/pacientes";
import { CuentaItem } from "@/modules/auth/domain/auth";
import { getAvatarInfo } from "@/core/config/avatars";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

interface AdminCuentasHijosModalProps {
  modalHijos: boolean;
  selected: CuentaItem | null;
  loadingHijos: boolean;
  errorHijos: string | null;
  hijosPadre: PacienteItem[];
  hijoAReactivar: PacienteItem | null;
  reactivando: boolean;
  onClose: () => void;
  onSelectReactivar: (hijo: PacienteItem) => void;
  onCancelReactivar: () => void;
  onConfirmReactivar: () => void;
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
  onSelectReactivar,
  onCancelReactivar,
  onConfirmReactivar,
}: AdminCuentasHijosModalProps) {
  useEffect(() => {
    if (!modalHijos || !selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (hijoAReactivar && !reactivando) onCancelReactivar();
        else if (!hijoAReactivar) onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalHijos, selected, hijoAReactivar, reactivando, onCancelReactivar, onClose]);

  if (!modalHijos || !selected) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} />
        <Crd role="dialog" aria-modal="true" aria-labelledby="family-children-modal-title" className="relative w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-line">
            <div>
              <h2 id="family-children-modal-title" className="font-display font-semibold text-lg text-ink">
                Hijos de {selected.nombres} {selected.apellidos}
              </h2>
              <p className="text-xs text-ink-3 font-semibold mt-0.5">
                Cuenta: {selected.codigo_usuario} · Total: {hijosPadre.length}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="min-h-11 min-w-11 flex items-center justify-center rounded-2xl hover:bg-violet-50 text-ink-4 hover:text-ink transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-3">
            {loadingHijos ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-violet-600" size={28} />
                <p className="text-sm font-bold text-ink-3">Cargando hijos del padre...</p>
              </div>
            ) : errorHijos ? (
              <div className="p-4 rounded-2xl bg-danger-soft border border-danger/30 text-danger-ink text-sm font-bold">
                {errorHijos}
              </div>
            ) : hijosPadre.length === 0 ? (
              <div className="py-12 text-center text-ink-3">
                <span className="text-4xl block mb-2">👧</span>
                <p className="font-extrabold text-sm text-ink">Sin hijos registrados</p>
                <p className="text-xs text-ink-3 mt-1">Este tutor aún no tiene hijos asociados.</p>
              </div>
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

      {/* Modal Confirmar Reactivación */}
      {hijoAReactivar && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => !reactivando && onCancelReactivar()} />
          <Crd role="dialog" aria-modal="true" aria-labelledby="reactivate-child-title" className="relative w-full max-w-sm p-6">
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
                {reactivando && <Loader2 size={13} className="animate-spin" />}
                Sí, reactivar
              </Btn>
            </div>
          </Crd>
        </div>
      )}
    </>
  );
}
