import { useEffect, useRef, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";

export const adminFormInputClass =
  "mt-1.5 block min-h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-white px-4 py-3 text-sm font-semibold text-ink outline-none transition placeholder:text-ink-4 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-violet-100 disabled:text-ink-2";

export const adminFormLabelClass = "block min-w-0 text-sm font-extrabold text-ink";

interface AdminFormDialogProps {
  ariaLabelledBy: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  maxWidth?: string;
}

export function AdminFormDialog({ ariaLabelledBy, eyebrow, title, subtitle, icon: Icon, onClose, children, footer, maxWidth = "max-w-3xl" }: AdminFormDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusableElements = () => {
      const container = dialogRef.current;
      if (!container) return [];
      const selector =
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true",
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key === "Tab") {
        const focusables = getFocusableElements();
        if (focusables.length === 0) {
          event.preventDefault();
          dialogRef.current?.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !dialogRef.current?.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current?.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    closeButton.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-3 backdrop-blur-md sm:p-6">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={ariaLabelledBy} className={`flex max-h-[95dvh] w-full ${maxWidth} flex-col overflow-hidden rounded-3xl border-2 border-line bg-white outline-none`}>
        <header className="flex items-start justify-between border-b border-line px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 sm:h-14 sm:w-14"><Icon size={26} strokeWidth={2.4} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="mb-1 text-xs font-bold text-violet-600">{eyebrow}</p>
              <h2 id={ariaLabelledBy} className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h2>
              <p className="mt-1 text-sm font-medium text-ink-2">{subtitle}</p>
            </div>
          </div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Cerrar formulario" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-50 text-ink-2 transition hover:bg-violet-100 hover:text-violet-700 cursor-pointer"><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6"><div className="rounded-3xl bg-violet-50 p-4 sm:p-5">{children}</div></div>
        <footer className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">{footer}</footer>
      </div>
    </div>
  );
}
