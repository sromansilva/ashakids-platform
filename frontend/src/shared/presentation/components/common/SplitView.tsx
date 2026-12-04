import type { ReactNode } from "react";

const COLUMNS = {
  default: "xl:grid-cols-[minmax(0,1fr)_minmax(420px,480px)]",
  wide: "xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]",
} as const;

export function SplitView({ list, detail, detailLabel = "Detalle", detailWidth = "default" }: {
  list: ReactNode;
  detail?: ReactNode;
  detailLabel?: string;
  /** "wide" da más espacio al detalle (p. ej. editores de reporte). */
  detailWidth?: keyof typeof COLUMNS;
}) {
  return (
    <div className={detail ? `grid min-w-0 gap-6 ${COLUMNS[detailWidth]} xl:items-start` : "min-w-0"}>
      <div className={detail ? "min-w-0 xl:max-h-[calc(100dvh-136px)] xl:overflow-y-auto" : "min-w-0"}>{list}</div>
      {detail && <aside aria-label={detailLabel} className="min-w-0 xl:sticky xl:top-0 xl:max-h-[calc(100dvh-136px)] xl:overflow-y-auto">{detail}</aside>}
    </div>
  );
}
