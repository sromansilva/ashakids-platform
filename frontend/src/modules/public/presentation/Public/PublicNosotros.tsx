import { View } from "@/shared/domain/types/navigation";
import { Av } from "@/shared/presentation/components/common/Av";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PublicPageShell } from "./PublicPageShell";

const team = [
  { name: "Ing. Amparito Maximiliano", role: "CEO & Fundadora", av: "AM", color: "var(--color-violet-600)" },
  { name: "Ing. Sergio Roman", role: "Director del Proyecto", av: "SR", color: "var(--color-teal-500)" },
  { name: "Nicolás Lavado", role: "Desarrollador Backend", av: "NL", color: "var(--color-violet-700)" },
  { name: "Piero Anticona", role: "Desarrollador Frontend", av: "PA", color: "var(--color-pink-world)" },
  { name: "Fabricio del Castillo", role: "Arquitectura y datos", av: "FC", color: "var(--color-orange-500)" },
];

const pillars = [
  { v: "🗣️", l: "Terapia de lenguaje", tone: "violet" as const },
  { v: "🎯", l: "Seguimiento personalizado", tone: "orange" as const },
  { v: "🌎", l: "Atención virtual", tone: "teal" as const },
  { v: "🔒", l: "Privacidad familiar", tone: "pink" as const },
];

const values = [
  { icon: "❤️", title: "Calidez", desc: "Cada interacción debe sentirse humana y cercana", tone: "pink" as const },
  { icon: "🔬", title: "Evidencia", desc: "Todo lo que hacemos tiene base científica", tone: "violet" as const },
  { icon: "🌱", title: "Crecimiento", desc: "Creemos en el potencial de cada niño", tone: "green" as const },
  { icon: "🔐", title: "Privacidad", desc: "Los datos de las familias son sagrados", tone: "teal" as const },
  { icon: "🤝", title: "Confianza", desc: "Construimos relaciones a largo plazo", tone: "orange" as const },
  { icon: "✨", title: "Innovación", desc: "La tecnología al servicio del bienestar", tone: "violet" as const },
];

export function PublicNosotros({ go }: { go: (v: View) => void }) {
  return (
    <PublicPageShell go={go} cur="public/nosotros">
      <section className="asha-public-hero">
        <div className="landing-container asha-public-hero-inner">
          <span className="asha-public-eyebrow">Sobre Nosotros</span>
          <h1>
            Nuestra misión es <span>acompañar a cada niño</span>
          </h1>
          <p className="asha-public-lead">
            ASHAKids nació en 2024 con una idea simple: los niños que necesitan apoyo terapéutico deberían tener acceso
            a los mejores especialistas, sin importar dónde vivan.
          </p>
        </div>
      </section>

      <section className="asha-public-section">
        <div className="landing-container">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {pillars.map((s) => (
              <Crd key={s.l} tone={s.tone} className="p-5 text-center">
                <p className="text-3xl mb-2" aria-hidden="true">
                  {s.v}
                </p>
                <p className="text-sm font-extrabold text-ink">{s.l}</p>
              </Crd>
            ))}
          </div>
        </div>
      </section>

      <section className="asha-public-section asha-public-section--tinted">
        <div className="landing-container">
          <div className="landing-section-heading text-center mb-10">
            <h2>
              Nuestros <span>valores</span>
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {values.map((v) => (
              <Crd key={v.title} tone={v.tone} className="p-6">
                <span className="text-3xl block mb-3" aria-hidden="true">
                  {v.icon}
                </span>
                <h3 className="font-display text-lg font-semibold text-ink mb-1.5">{v.title}</h3>
                <p className="text-sm text-ink-2 font-medium">{v.desc}</p>
              </Crd>
            ))}
          </div>
        </div>
      </section>

      <section className="asha-public-section">
        <div className="landing-container">
          <div className="landing-section-heading text-center mb-10">
            <h2>
              Equipo <span>fundador</span>
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto justify-items-center">
            {team.map((t) => (
              <Crd
                key={t.name}
                className="p-6 w-full max-w-xs min-h-[196px] flex flex-col items-center justify-center text-center"
              >
                <div className="flex w-full justify-center mb-4">
                  <Av initials={t.av} color={t.color} size="xl" />
                </div>
                <h3 className="font-display w-full text-base font-semibold text-ink leading-snug">{t.name}</h3>
                <p className="w-full text-sm text-ink-2 font-medium mt-1">{t.role}</p>
              </Crd>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
