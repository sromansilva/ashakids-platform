import { useState } from "react";
import { Search, Sparkles, ChevronDown, ArrowRight } from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { PublicPageShell } from "./PublicPageShell";

const faqs = [
  {
    q: "¿Cómo agendo mi primera sesión?",
    a: "Desde tu panel familiar, ingresa a la sección 'Agenda', elige al terapeuta que prefieras, selecciona el horario disponible y confirma tu cita. Recibirás un correo de confirmación.",
    cat: "Citas",
  },
  {
    q: "¿Cómo funcionan las sesiones virtuales?",
    a: "Las sesiones virtuales duran 40 minutos y se realizan mediante Google Meet desde el enlace habilitado por tu terapeuta al iniciar la sesión. No necesitas instalaciones complejas.",
    cat: "Tecnología",
  },
  {
    q: "¿Cómo veo el progreso de mi hijo?",
    a: "En el Centro Familiar, sección 'Mi Camino ASHA' y 'Reportes', encontrarás el seguimiento, los informes publicados por el terapeuta y los próximos objetivos.",
    cat: "Seguimiento",
  },
  {
    q: "¿Puedo cancelar o reprogramar una cita?",
    a: "Sí. Puedes cancelar o reprogramar una cita con al menos 24 horas de anticipación desde la sección 'Agenda' en tu panel familiar.",
    cat: "Citas",
  },
  {
    q: "¿Cómo solicito una cuenta familiar en ASHAKids?",
    a: "Las cuentas familiares se gestionan a través de nuestro equipo de administración. Puedes solicitar acceso desde nuestra sección de Contacto por WhatsApp; la cuenta y el enlace de activación se entregan únicamente si el equipo aprueba la solicitud.",
    cat: "Acceso",
  },
];

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function PublicAyuda({ go }: { go: (v: View) => void }) {
  const [search, setSearch] = useState("");
  const [faqOpen, setFaqOpen] = useState<string | null>(faqs[0].q);

  const normalizedSearch = normalizeText(search);
  const filtered = faqs.filter(
    (f) =>
      normalizeText(f.q).includes(normalizedSearch) ||
      normalizeText(f.a).includes(normalizedSearch) ||
      normalizeText(f.cat).includes(normalizedSearch)
  );

  return (
    <PublicPageShell go={go} cur="public/ayuda">
      <section className="asha-public-hero">
        <div className="landing-container asha-public-hero-inner">
          <span className="asha-public-eyebrow">Soporte</span>
          <h1>
            Centro de <span>Ayuda</span>
          </h1>
          <p className="asha-public-lead">Encuentra respuestas rápidas a las preguntas más frecuentes sobre ASHAKids.</p>
          <div className="asha-public-search">
            <Search size={18} className="text-violet-600 shrink-0" aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar en el centro de ayuda…"
              aria-label="Buscar preguntas frecuentes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="asha-public-section asha-public-section--tinted">
        <div className="landing-container max-w-3xl">
          {filtered.length === 0 ? (
            <div className="asha-card text-center mb-10">
              <p className="font-extrabold text-ink mb-1">No encontramos resultados para «{search}»</p>
              <p className="text-sm text-ink-2">Intenta con otras palabras o escríbenos desde Contacto.</p>
            </div>
          ) : (
            <div className="landing-faq-list mb-10">
              {filtered.map((faq, i) => {
                const isOpen = faqOpen === faq.q;
                return (
                  <div key={faq.q} className={`landing-faq-item ${isOpen ? "is-open" : ""}`}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`help-faq-${i}`}
                        onClick={() => setFaqOpen(isOpen ? null : faq.q)}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800">
                            {faq.cat}
                          </span>
                          <span>{faq.q}</span>
                        </span>
                        <ChevronDown size={20} />
                      </button>
                    </h3>
                    {isOpen && (
                      <div id={`help-faq-${i}`} className="landing-faq-answer">
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="asha-public-cta-banner">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-white text-violet-600">
                <Sparkles size={22} aria-hidden="true" />
              </div>
              <div>
                <p className="font-display font-semibold text-ink text-lg">¿No encontraste lo que buscabas?</p>
                <p className="text-sm font-medium text-ink-2">
                  Escríbenos directamente y nuestro equipo te orientará con gusto.
                </p>
              </div>
            </div>
            <button type="button" className="asha-btn asha-btn--sm" onClick={() => go("public/contacto")}>
              Ir a Contacto <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
