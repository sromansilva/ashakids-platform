import { MessageCircle, Clock, ShieldCheck, ArrowRight } from "lucide-react";
import type { View } from "@/shared/domain/types/navigation";
import { ACCOUNT_REQUEST_WHATSAPP_URL } from "@/shared/domain/contact";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PublicPageShell } from "./PublicPageShell";

export function PublicContacto({ go }: { go: (view: View) => void }) {
  return (
    <PublicPageShell go={go} cur="public/contacto">
      <section className="asha-public-hero">
        <div className="landing-container asha-public-hero-inner">
          <span className="asha-public-eyebrow">Contacto</span>
          <h1>
            Conversemos por <span>WhatsApp</span>
          </h1>
          <p className="asha-public-lead">
            Escríbenos para solicitar información o pedir una cuenta familiar. Si el equipo aprueba la solicitud, el
            personal autorizado crea la cuenta y envía un enlace seguro para activarla.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a
              href={ACCOUNT_REQUEST_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-12 px-7 rounded-2xl bg-ok hover:bg-ok-ink text-white font-display font-extrabold text-base asha-press [--edge:var(--color-ok-ink)] transition-colors"
            >
              <MessageCircle size={20} /> Solicitar información por WhatsApp
            </a>
            <button type="button" className="asha-btn asha-btn--outline asha-btn--lg" onClick={() => go("public/ayuda")}>
              Ver Centro de Ayuda <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      <section className="asha-public-section asha-public-section--tinted">
        <div className="landing-container">
          <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <Crd tone="violet" className="p-6">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-3 bg-violet-100 text-violet-700">
                <Clock size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-ink mb-1.5">Atención personalizada</h3>
              <p className="text-sm text-ink-2 font-medium">
                Te orientamos sobre el proceso de alta familiar, evaluación inicial y sesiones virtuales de 40 minutos.
              </p>
            </Crd>
            <Crd tone="teal" className="p-6">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-3 bg-teal-100 text-teal-700">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-ink mb-1.5">Acceso seguro y verificado</h3>
              <p className="text-sm text-ink-2 font-medium">
                Cada cuenta familiar aprobada se activa mediante un enlace temporal privado enviado directamente a tu
                correo.
              </p>
            </Crd>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
