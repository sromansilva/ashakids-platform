import type { CSSProperties, ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Btn } from "./Btn";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  illustration?: `/illustrations/${string}`;
  compact?: boolean;
}

export function EmptyState({ title, description, action, illustration, compact = false }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center rounded-ak-card border border-ak-border-subtle bg-ak-surface-card text-center ${compact ? "p-4" : "p-6 sm:p-10"}`}>
      {illustration && <img src={illustration} alt="" className={`object-contain ${compact ? "mb-3 h-20 w-20" : "mb-4 h-32 w-32"}`} />}
      <h3 className="text-ak-subtitle text-ak-text">{title}</h3>
      {description && <p className="mt-1 max-w-md text-ak-body text-ak-text-2">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({ title, description, onRetry, retrying = false }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-3 rounded-ak-card border border-ak-danger-border bg-ak-surface-card p-4 text-ak-text">
      <CircleAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-ak-danger-fg" />
      <div className="min-w-0 flex-1">
        <p className="text-ak-subtitle">{title}</p>
        {description && <p className="mt-1 text-ak-body text-ak-text-2">{description}</p>}
      </div>
      {onRetry && <Btn variant="outline" onClick={onRetry} disabled={retrying}>{retrying ? "Reintentando…" : "Reintentar"}</Btn>}
    </div>
  );
}

export interface SkeletonProps {
  variant?: "line" | "block" | "circle";
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  className?: string;
}

export function Skeleton({ variant = "line", width, height, className = "" }: SkeletonProps) {
  const shape = { line: "h-4 w-full rounded-ak-pill", block: "h-20 w-full rounded-ak-control", circle: "h-10 w-10 rounded-full" }[variant];
  return <div aria-hidden="true" style={{ width, height }} className={`bg-ak-surface-sunken animate-pulse motion-reduce:animate-none ${shape} ${className}`} />;
}

export interface SkeletonListProps {
  count?: number;
  label?: string;
}

export function SkeletonList({ count = 3, label = "Cargando contenido…" }: SkeletonListProps) {
  return (
    <div role="status" className="space-y-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: Math.max(0, Math.floor(count)) }, (_, index) => (
        <div key={index} aria-hidden="true" className="flex h-[var(--ak-row-h)] items-center gap-3 rounded-ak-control border border-ak-border-subtle px-[var(--ak-cell-px)]">
          <Skeleton variant="circle" width={32} height={32} />
          <Skeleton width="45%" />
        </div>
      ))}
    </div>
  );
}
