import { useState } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";

export function PadreAyuda({ go }: { go: (v: View) => void }) {
  const [open, setOpen] = useState<number | null>(0);
  const items = [
    ["¿Cómo funcionan las terapias virtuales?", "Agendas la cita y eliges la modalidad virtual. El día de la cita, cuando el terapeuta inicia la sesión, aparece el botón «Entrar a la reunión» dentro de esa cita en Agenda. No enviamos el enlace por correo ni antes de que la sesión comience."],
    ["¿Dónde veo mis próximas citas?", "En Agenda encontrarás los horarios de cada cita. En las citas virtuales, el botón «Entrar a la reunión» se muestra cuando el terapeuta inicia la sesión. Si pasó la hora y aún no aparece, escríbele por Mensajes."],
    ["¿Cómo reviso el progreso de mi hijo?", "Mi camino ASHA reúne los reportes y avances que el terapeuta comparte con tu familia. Un reporte aparece cuando el profesional lo firma y autoriza compartirlo."],
    ["¿Debo autorizar la prueba de voz para agendar?", "No. La prueba de voz es opcional y no afecta tu cita. Puedes decidir, y cambiar tu decisión, cuando quieras en Privacidad y consentimientos."],
  ];
  return (
    <PageShell>
      <PageHeader
        eyebrow="Centro familiar"
        title="¿Cómo podemos ayudarte?"
        description="Encuentra orientación para usar tu panel sin salir de tu espacio familiar."
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_0.9fr] items-start pb-[calc(7rem_+_env(safe-area-inset-bottom))] sm:pb-0">
        <Crd className="p-5 sm:p-6">
          <h2 className="font-display font-bold text-xl text-ink mb-4">Preguntas frecuentes</h2>
          <div className="divide-y divide-line">
            {items.map(([question, answer], index) => {
              const buttonId = `faq-question-${index}`;
              const panelId = `faq-panel-${index}`;
              const isOpen = open === index;
              return (
                <div key={question}>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : index)}
                    className="w-full min-h-11 flex justify-between items-center text-left py-4 gap-4 font-extrabold text-sm text-ink cursor-pointer"
                  >
                    <span>{question}</span>
                    <ChevronDown size={17} className={`shrink-0 text-violet-600 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div id={panelId} role="region" aria-labelledby={buttonId}>
                      <p className="pb-4 max-w-[75ch] text-sm font-medium leading-relaxed text-ink-2">{answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Crd>
        <Crd tone="violet" className="p-5 sm:p-6">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface text-violet-600 border border-line">
            <MessageCircle size={24} aria-hidden="true" />
          </span>
          <h2 className="font-display font-bold text-lg text-ink mt-3 mb-2">Accesos rápidos</h2>
          <p className="text-sm text-ink-2 font-medium leading-relaxed mb-5">Ve directamente a la sección que necesitas.</p>
          <div className="flex flex-col gap-3">
            <Btn variant="primary" onClick={() => go("padre/agenda")} className="justify-center">Ver agenda</Btn>
            <Btn variant="outline" onClick={() => go("padre/mensajes")} className="justify-center">Abrir mensajes</Btn>
            <Btn variant="outline" onClick={() => go("padre/incidencias")} className="justify-center">Reportar incidencia</Btn>
          </div>
        </Crd>
      </div>
    </PageShell>
  );
}
