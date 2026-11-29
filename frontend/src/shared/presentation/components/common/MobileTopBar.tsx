import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";

export function MobileTopBar({ title, onMenu, menuOpen, rightSlot }: { title: string; onMenu: () => void; menuOpen: boolean; rightSlot?: ReactNode }) {
  return <header className="md:hidden shrink-0 bg-white pt-[env(safe-area-inset-top)] in-data-[role=terapeuta]:relative in-data-[role=terapeuta]:border-b in-data-[role=terapeuta]:border-ak-border-subtle">
    <div className="grid h-14 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 px-3 in-data-[role=terapeuta]:grid-cols-[44px_minmax(0,1fr)_auto]">
      <button type="button" onClick={onMenu} className="flex h-11 w-11 items-center justify-center rounded-xl text-[#7C6F9A] hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500 in-data-[role=terapeuta]:focus-visible:ring-ak-focus" aria-label="Abrir menú de navegación" aria-expanded={menuOpen}><Menu size={19} /></button>
      <p className="min-w-0 truncate text-center text-sm font-bold text-[#7C6F9A] in-data-[role=terapeuta]:text-ak-text">{title}</p>
      {rightSlot ? (
        <div className="flex min-h-11 min-w-11 items-center justify-end">
          {rightSlot}
        </div>
      ) : (
        <div className="flex h-11 w-11 items-center justify-center"><Isotipo size={34} /></div>
      )}
    </div>
  </header>;
}
