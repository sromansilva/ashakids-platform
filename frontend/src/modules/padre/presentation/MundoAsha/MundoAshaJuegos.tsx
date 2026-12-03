import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { VozAventuraGame } from "@/modules/padre/presentation/MundoAsha/VozAventuraGame";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Bdg } from "@/shared/presentation/components/common/Bdg";

export function MundoAshaJuegos({ go }: { go: (v: View) => void }) {
  const [misterioModal, setMisterioModal] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <div className="relative overflow-hidden px-4 sm:px-8 pt-8 pb-6 bg-teal-600 rounded-b-[32px]">
        <div className="absolute -top-10 -right-10 w-52 h-52 rounded-full bg-white/10" />
        <button
          onClick={() => go("mundo-asha")}
          className="min-h-11 flex items-center gap-1.5 text-sm font-bold text-teal-100 hover:text-white mb-4 transition-colors cursor-pointer"
        >
          <ChevronLeft size={16} /> Mapa del Mundo
        </button>
        <div className="flex items-center gap-5 max-w-5xl mx-auto">
          <span className="text-6xl sm:text-7xl">🧠</span>
          <div>
            <p className="text-sm font-bold text-teal-100 mb-1">Juegos</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">Laboratorio de Juegos</h1>
            <p className="text-teal-50 text-sm font-medium mt-1">Mini juegos interactivos para aprender</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7">
        {/* Game card */}
        <Crd className="overflow-hidden flex flex-col" style={{ height: "80vh" }}>
          {/* Game navbar */}
          <div className="flex items-center gap-2 p-3 border-b border-line flex-shrink-0 bg-surface-2">
            <button
              onClick={() => setMisterioModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-2xl text-sm font-extrabold bg-white text-ink-2 border-2 border-line-strong asha-press asha-press-light cursor-pointer"
            >
              🚀 Misterio Espacial
              <Bdg color="violet">En desarrollo</Bdg>
            </button>
          </div>

          {/* Game area */}
          <div className="flex-1 overflow-hidden relative p-4">
            <VozAventuraGame />
          </div>
        </Crd>
      </div>

      {/* Misterio Espacial modal */}
      {misterioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50">
          <div className="text-center p-8 rounded-[32px] w-full max-w-sm bg-violet-900 border-2 border-violet-700 shadow-[0_var(--press)_0_var(--color-violet-800)]">
            <div className="text-6xl mb-4">🚀</div>
            <h2 className="font-display text-2xl font-semibold text-white mb-2">Misterio Espacial</h2>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-violet-200 border border-violet-400 mb-4">En desarrollo</span>
            <p className="text-sm text-violet-100 font-medium leading-relaxed mb-6">
              Un juego de vocabulario galáctico donde descubrirás palabras en el cosmos. ¡Muy pronto disponible!
            </p>
            <Btn variant="secondary" className="w-full" onClick={() => setMisterioModal(false)}>
              Cerrar
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
