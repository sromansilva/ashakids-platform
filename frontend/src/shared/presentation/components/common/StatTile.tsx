import type { ReactNode } from "react";

interface StatTileBaseProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  size?: "sm" | "lg";
}
export type StatTileProps = StatTileBaseProps & (
  | { href: string; onClick?: never }
  | { href?: never; onClick: () => void }
  | { href?: never; onClick?: never }
);

export function StatTile({ label, value, hint, icon, size = "sm", href, onClick }: StatTileProps) {
  const content = <>
    <div className="flex items-start justify-between gap-3">
      <span className="text-ak-small text-ak-text-2">{label}</span>
      {icon && <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ak-control bg-ak-accent-soft text-ak-accent-text [&>svg]:h-5 [&>svg]:w-5">{icon}</span>}
    </div>
    <div className={`mt-2 font-bold tabular-nums text-ak-text ${size === "lg" ? "text-ak-display" : "text-ak-title"}`}>{value}</div>
    {hint && <div className="mt-1 text-ak-small text-ak-text-2">{hint}</div>}
  </>;
  const base = "block w-full rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-4 text-left";
  const interactive = " cursor-pointer hover:border-ak-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus";
  if (href !== undefined) return <a href={href} className={base + interactive}>{content}</a>;
  if (onClick) return <button type="button" onClick={onClick} className={base + interactive}>{content}</button>;
  return <div className={base}>{content}</div>;
}
