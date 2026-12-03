import { useEffect, useId } from "react";
import { X } from "lucide-react";

export function Modal({ title, onClose, children, wide = false }: {
  title: string; onClose: () => void; children: React.ReactNode; wide?: boolean;
}) {
  const titleId = useId();
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative asha-card w-full overflow-hidden flex flex-col max-h-[90vh] ${wide ? "max-w-2xl" : "max-w-md"}`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-line flex-shrink-0">
          <h2 id={titleId} className="font-display font-bold text-ink text-lg">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="min-h-11 min-w-11 grid place-items-center p-2 rounded-2xl hover:bg-violet-50 transition-colors text-ink-4 focus-visible:ring-2 focus-visible:ring-violet-300"><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
