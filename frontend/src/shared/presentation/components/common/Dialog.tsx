import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Btn } from "./Btn";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "sheet";
  initialFocusRef?: RefObject<HTMLElement>;
  closeLabel?: string;
  dismissible?: boolean;
  dataRole?: string;
}

const openDialogs: HTMLElement[] = [];
let originalOverflow = "";
const focusableSelector = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function focusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => !element.closest('[hidden], [inert], [aria-hidden="true"]') && element.tabIndex >= 0 && getComputedStyle(element).visibility !== "hidden" && getComputedStyle(element).display !== "none",
  );
}

export function Dialog({ open, onClose, title, description, children, footer, size = "md", initialFocusRef, closeLabel = "Cerrar", dismissible = true, dataRole }: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  const [inheritedRole, setInheritedRole] = useState<string>();
  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;

  useLayoutEffect(() => {
    if (!open || !dialogRef.current) return;
    const dialog = dialogRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setInheritedRole(previous?.closest("[data-role]")?.getAttribute("data-role") ?? undefined);
    if (openDialogs.length === 0) {
      originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openDialogs.push(dialog);
    const target = initialFocusRef?.current;
    const requested = target?.matches(focusableSelector) ? target : target?.querySelector<HTMLElement>(focusableSelector);
    const initial = requested && dialog.contains(requested) && !requested.matches(":disabled") ? requested : focusableElements(dialog)[0];
    (initial ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== dialog) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        if (dismissibleRef.current) { event.preventDefault(); onCloseRef.current(); }
        return;
      }
      if (event.key !== "Tab") return;
      const controls = focusableElements(dialog);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) { event.preventDefault(); dialog.focus(); }
      else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      const index = openDialogs.indexOf(dialog);
      const wasTop = index === openDialogs.length - 1;
      if (index !== -1) openDialogs.splice(index, 1);
      if (openDialogs.length === 0) document.body.style.overflow = originalOverflow;
      if (wasTop && previous?.isConnected) previous.focus();
    };
  }, [open, initialFocusRef]);

  if (!open || typeof document === "undefined") return null;
  const widths = { sm: "sm:max-w-sm", md: "sm:max-w-lg", lg: "sm:max-w-3xl", sheet: "sm:max-w-xl" };
  return createPortal(
    <div data-role={dataRole ?? inheritedRole} className={`fixed inset-0 z-(--ak-z-dialog) flex bg-ak-surface-overlay ${size === "sheet" ? "items-end justify-end sm:items-stretch" : "items-center justify-center p-4"}`} onClick={(event) => { if (event.target === event.currentTarget && dismissible && openDialogs[openDialogs.length - 1] === dialogRef.current) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1} className={`relative flex w-full flex-col overflow-hidden bg-ak-surface-card text-ak-text shadow-ak-pop transition-[opacity,transform] duration-(--ak-dur) ease-(--ak-ease) starting:scale-95 starting:opacity-0 motion-reduce:transition-none ${widths[size]} ${size === "sheet" ? "h-[100dvh] rounded-t-ak-card sm:h-full sm:rounded-l-ak-card sm:rounded-tr-none" : "max-h-[calc(100dvh-2rem)] rounded-ak-panel"}`}>
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-ak-border-subtle px-6 py-4">
          <div><h2 id={titleId} className="text-ak-title">{title}</h2>{description && <p id={descriptionId} className="mt-1 text-ak-body text-ak-text-2">{description}</p>}</div>
          <button type="button" aria-label={closeLabel} onClick={onClose} className="flex h-(--ak-hit) w-(--ak-hit) shrink-0 items-center justify-center rounded-ak-control text-ak-text-2 hover:bg-ak-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus"><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-ak-border-subtle px-6 py-4">{footer}</footer>}
      </div>
    </div>, document.body,
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  busy?: boolean;
  dataRole?: string;
}

export function ConfirmDialog({ open, onClose, title, message, confirmLabel, cancelLabel = "Cancelar", tone = "default", onConfirm, busy = false, dataRole }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLSpanElement>(null);
  return <Dialog open={open} onClose={onClose} title={title} description={message} size="sm" dataRole={dataRole} dismissible={!busy} initialFocusRef={tone === "danger" ? cancelRef : undefined} footer={<><span ref={cancelRef}><Btn variant="outline" onClick={onClose} disabled={busy}>{cancelLabel}</Btn></span><Btn variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} disabled={busy}>{confirmLabel}</Btn></>}><span className="sr-only" aria-live="polite">{busy ? "Procesando…" : ""}</span></Dialog>;
}

