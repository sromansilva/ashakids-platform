import { Mic, Target, Globe, Lock } from "lucide-react";
import { AshaKidsLogo } from "@/shared/presentation/components/illustrations/AshaKidsLogo";

// ─── Shared auth shell ─────────────────────────────────────────────────────────

export function AuthShell({ children, side }: { children: React.ReactNode; side?: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col items-center justify-center p-12 relative overflow-hidden bg-violet-900">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-violet-400/15" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-violet-600/25" />
        {side || (
          <div className="relative z-10 text-white text-center max-w-xs">
            <div className="flex justify-center mb-10">
              <AshaKidsLogo variant="auth" textColor="white" />
            </div>
            <div className="rounded-3xl p-6 mb-8 bg-white/10 border-2 border-white/15">
              <Mic size={56} className="mx-auto mb-4 text-white" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold mb-2">Terapia de lenguaje infantil, virtual y acompañada</h2>
              <p className="text-sm font-medium text-violet-200">Conectamos familias con especialistas en lenguaje infantil y seguimiento personalizado.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[{ Icon: Target, l: "Seguimiento" }, { Icon: Globe, l: "Virtual" }, { Icon: Lock, l: "Seguro" }].map(s => (
                <div key={s.l} className="rounded-2xl py-2.5 px-2 bg-white/10 border border-white/15">
                  <s.Icon size={20} className="mx-auto mb-1 text-white" aria-hidden="true" />
                  <p className="text-xs font-medium text-violet-200">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-canvas overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
