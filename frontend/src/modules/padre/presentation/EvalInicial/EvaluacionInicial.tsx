import { AlertTriangle, CalendarDays, ClipboardCheck, ShieldCheck } from "lucide-react";
import type { View } from "@/shared/domain/types/navigation";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";

export function EvaluacionInicial({ go }: { go: (view: View) => void }) {
  return (
    <PageShell>
      <PageHeader
        title="Evaluación inicial"
        description="El terapeuta realiza y revisa las actividades clínicas durante la sesión. Si se propone una muestra de voz, el tutor puede decidir si autoriza su procesamiento; la transcripción automática es tentativa y requiere revisión profesional."
        clampDescription={false}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr_0.85fr] items-start">
        <Crd tone="plain" className="p-6 sm:p-7 space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-warn/30 bg-warn-soft p-4" role="status">
            <AlertTriangle className="mt-0.5 shrink-0 text-warn-ink" size={20} aria-hidden="true" />
            <div>
              <p className="font-extrabold text-warn-ink">La evaluación se realiza durante una sesión con el terapeuta</p>
              <p className="mt-1 text-sm text-warn-ink">
                Esta página no aplica pruebas, no genera resultados y no guarda información clínica.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Btn variant="cta" size="lg" className="flex-1 min-w-[200px] justify-center" onClick={() => go("padre/agenda")}>
              Ir a la agenda
            </Btn>
            <Btn variant="ghost" size="md" onClick={() => go("padre")}>
              Volver al inicio familiar
            </Btn>
          </div>
        </Crd>

        <Crd tone="violet" className="p-6 sm:p-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">Cómo funciona la sesión</h2>
          <div className="grid gap-3">
            <div className="flex items-start gap-3 rounded-2xl bg-surface p-4 border border-line">
              <CalendarDays className="mt-0.5 shrink-0 text-violet-600" size={20} aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-ink">Agenda una sesión</p>
                <p className="mt-0.5 text-xs text-ink-2">Elige profesional y horario disponible.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-surface p-4 border border-line">
              <ShieldCheck className="mt-0.5 shrink-0 text-violet-600" size={20} aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-ink">Tú decides</p>
                <p className="mt-0.5 text-xs text-ink-2">La autorización de voz es opcional y revocable.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-surface p-4 border border-line">
              <ClipboardCheck className="mt-0.5 shrink-0 text-violet-600" size={20} aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-ink">Revisión del terapeuta</p>
                <p className="mt-0.5 text-xs text-ink-2">Los resultados se confirman antes del reporte.</p>
              </div>
            </div>
          </div>
        </Crd>
      </div>
    </PageShell>
  );
}
