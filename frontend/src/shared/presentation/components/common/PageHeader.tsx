import type { ReactNode } from "react";

export function PageHeader({ title, description, eyebrow, actions, meta, clampDescription = true }: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  clampDescription?: boolean;
}) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm font-bold text-ink-3">{eyebrow}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-semibold text-ink md:text-3xl">{title}</h1>
          {meta}
        </div>
        {description && (
          <p className={`mt-1 ${clampDescription ? "line-clamp-2 " : ""}max-w-[75ch] text-ink-2`}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 md:justify-end">{actions}</div>}
    </header>
  );
}
