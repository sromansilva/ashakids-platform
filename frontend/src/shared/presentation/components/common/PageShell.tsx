import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 p-[clamp(16px,2vw,32px)]">{children}</div>;
}
