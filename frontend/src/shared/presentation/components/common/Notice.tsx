import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";

export interface NoticeProps {
  tone: "success" | "warning" | "danger" | "info" | "neutral";
  variant: "inline" | "banner";
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
}

const tones = {
  success: { icon: CircleCheck, className: "bg-ak-success-bg border-ak-success-border text-ak-success-fg" },
  warning: { icon: TriangleAlert, className: "bg-ak-warning-bg border-ak-warning-border text-ak-warning-fg" },
  danger: { icon: CircleAlert, className: "bg-ak-danger-bg border-ak-danger-border text-ak-danger-fg" },
  info: { icon: Info, className: "bg-ak-info-bg border-ak-info-border text-ak-info-fg" },
  neutral: { icon: Info, className: "bg-ak-neutral-bg border-ak-neutral-border text-ak-neutral-fg" },
};

export function Notice({ tone, variant, title, children, action, onDismiss }: NoticeProps) {
  const { icon: Icon, className } = tones[tone];
  return (
    <div role={tone === "warning" || tone === "danger" ? "alert" : "status"} className={`flex items-start gap-3 border ${variant === "banner" ? "rounded-ak-card p-4" : "rounded-ak-control p-3"} ${className}`}>
      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 text-ak-body">
        {title && <p className="font-bold">{title}</p>}
        <div>{children}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onDismiss && <button type="button" aria-label="Cerrar aviso" onClick={onDismiss} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ak-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus"><X aria-hidden="true" className="h-5 w-5" /></button>}
    </div>
  );
}
