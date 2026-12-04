import { Btn } from "@/shared/presentation/components/common/Btn";

// ─── Shared micro components ──────────────────────────────────────────────────
import { Modal } from "@/modules/padre/presentation/Padre/Modal";

export function ConfirmModal({ title, desc, onConfirm, onClose, danger = false }: {
  title: string; desc: string; onConfirm: () => void; onClose: () => void; danger?: boolean;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="p-6">
        <div className="flex items-center justify-center mb-5">
          <div className={`w-16 h-16 rounded-3xl flex items-center justify-center text-3xl ${danger ? "bg-danger-soft" : "bg-warn-soft"}`}>
            {danger ? "🗑️" : "⚠️"}
          </div>
        </div>
        <p className="text-sm text-ink-3 font-medium text-center mb-6 leading-relaxed">{desc}</p>
        <div className="flex gap-3">
          <Btn variant="outline" className="flex-1 justify-center" onClick={onClose}>Cancelar</Btn>
          <Btn variant={danger ? "danger" : "cta"} className="flex-1 justify-center" onClick={onConfirm}>
            {danger ? "Sí, eliminar" : "Confirmar"}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
