import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Btn } from "./Btn";

const COLUMNS = {
  default: "xl:grid-cols-[minmax(0,1fr)_minmax(420px,480px)]",
  wide: "xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]",
} as const;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SplitView({
  list,
  detail,
  detailLabel = "Detalle",
  detailWidth = "default",
  onCloseDetail,
  backLabel = "Volver a la lista",
  detailKey,
}: {
  list: ReactNode;
  detail?: ReactNode;
  detailLabel?: string;
  /** "wide" da más espacio al detalle (p. ej. editores de reporte). */
  detailWidth?: keyof typeof COLUMNS;
  onCloseDetail?: () => void;
  backLabel?: string;
  detailKey?: string | number | null;
}) {
  const hideListOnMobile = Boolean(detail && onCloseDetail);
  const isDetailOpen = detailKey !== undefined ? detailKey !== null : Boolean(detail && onCloseDetail);

  const listRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const backContainerRef = useRef<HTMLDivElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (isDetailOpen) {
      const active = document.activeElement as HTMLElement | null;
      if (active && listRef.current?.contains(active)) {
        lastTriggerRef.current = active;
      }
      wasOpenRef.current = true;

      const rafId = requestAnimationFrame(() => {
        const backButton = backContainerRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])");
        if (backButton && backButton.offsetParent !== null) {
          backButton.focus();
          return;
        }
        const headingOrControl = detailRef.current?.querySelector<HTMLElement>(
          `h1, h2, h3, ${FOCUSABLE_SELECTOR}`,
        );
        if (headingOrControl) {
          if (!headingOrControl.hasAttribute("tabindex") && /^H[1-3]$/.test(headingOrControl.tagName)) {
            headingOrControl.setAttribute("tabindex", "-1");
          }
          headingOrControl.focus();
        } else {
          detailRef.current?.focus();
        }
      });
      return () => cancelAnimationFrame(rafId);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const rafId = requestAnimationFrame(() => {
        const trigger = lastTriggerRef.current;
        if (trigger && trigger.isConnected && trigger.offsetParent !== null) {
          trigger.focus();
          return;
        }
        const fallback = listRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        if (fallback && fallback.offsetParent !== null) {
          fallback.focus();
        } else {
          listRef.current?.focus();
        }
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [isDetailOpen, detailKey]);

  return (
    <div className={detail ? `grid min-w-0 gap-6 ${COLUMNS[detailWidth]} xl:items-start` : "min-w-0"}>
      <div
        ref={listRef}
        tabIndex={-1}
        className={`${hideListOnMobile ? "hidden xl:block " : ""}${detail ? "min-w-0 xl:max-h-[calc(100dvh-136px)] xl:overflow-y-auto" : "min-w-0"} focus:outline-none`}
      >
        {list}
      </div>
      {detail && (
        <aside
          ref={detailRef}
          tabIndex={-1}
          aria-label={detailLabel}
          className="min-w-0 xl:sticky xl:top-0 xl:max-h-[calc(100dvh-136px)] xl:overflow-y-auto focus:outline-none"
        >
          {onCloseDetail && (
            <div ref={backContainerRef} className="mb-3 xl:hidden">
              <Btn type="button" variant="outline" size="sm" onClick={onCloseDetail}>
                <ArrowLeft size={16} aria-hidden="true" />
                {backLabel}
              </Btn>
            </div>
          )}
          {detail}
        </aside>
      )}
    </div>
  );
}
