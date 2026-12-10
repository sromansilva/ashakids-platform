import { ArrowLeft, KeyRound, MessageCircle, UserRound } from "lucide-react";
import type { View } from "@/shared/domain/types/navigation";
import { AuthShell } from "./AuthShell";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";
import { getAshaKidsWhatsAppUrl } from "@/shared/domain/contact";

type Mode = "registration" | "recovery" | "verification";
/** These routes explain the available account flow; they never simulate an API write. */
export function AccountAccessInfo({ go, mode = "registration", audience }: {
  go: (view: View) => void; mode?: Mode; audience?: "familia" | "terapeuta";
}) {
  const recovery = mode === "recovery";
  const verification = mode === "verification";
  const whatsappUrl = getAshaKidsWhatsAppUrl(recovery
    ? "Hola AshaKids, necesito ayuda para recuperar el acceso a mi cuenta."
    : verification
      ? "Hola AshaKids, no recibí el enlace de activación de mi cuenta."
      : "Hola AshaKids, quisiera solicitar información sobre una cuenta.");
  const title = recovery ? "¿Olvidaste tu contraseña?" : verification ? "Verificación de correo" : "Acceso a AshaKids";
  return <AuthShell><section className="w-full max-w-md text-ink" aria-labelledby="access-title">
    <button className="flex items-center gap-2 mb-8 font-display font-bold focus-visible:outline-violet-700 cursor-pointer" onClick={() => go("landing")} aria-label="Volver al inicio de AshaKids"><Isotipo size={40} /> AshaKids</button>
    {recovery ? <KeyRound className="text-violet-700 mb-4" size={36} /> : <UserRound className="text-violet-700 mb-4" size={36} />}
    <h1 id="access-title" className="font-display text-2xl font-semibold mb-4">{title}</h1>
    <p className="text-base text-ink-2 leading-relaxed mb-5">{recovery
      ? "La recuperación por correo todavía no está disponible. Contacta al equipo de AshaKids por WhatsApp para recuperar el acceso."
      : verification
        ? "Revisa tu correo y pulsa Crear mi contraseña. El enlace vence en dos horas. Si no llegó, solicita otro enlace en la página de creación de contraseña."
        : `Las cuentas${audience ? ` de ${audience}` : " de familias y terapeutas"} requieren aprobación previa. Solicita acceso por WhatsApp; una persona autorizada revisará tu solicitud y, si la aprueba, creará la cuenta y te enviará el enlace de activación.`}</p>
    <div className="rounded-3xl bg-violet-50 border-2 border-violet-100 p-5 mb-6 text-base leading-relaxed">
      <h2 className="font-display font-semibold mb-2">Cómo continuar</h2>
      <ol className="list-decimal pl-5 space-y-2 text-ink-2">
        <li>{recovery ? "Escríbenos por WhatsApp para recuperar el acceso." : verification ? "Abre el enlace de un solo uso que recibiste en tu correo." : "Escríbenos por WhatsApp para solicitar una cuenta."}</li>
        <li>{recovery ? "Solicita el restablecimiento por el canal acordado con el equipo." : verification ? "Crea tu contraseña; el enlace vence en dos horas." : "Una persona autorizada revisa tu solicitud y, si la aprueba, crea la cuenta y te envía el enlace de activación."}</li>
        <li>{verification ? "Si no recibiste el correo, pide ayuda por WhatsApp." : "Inicia sesión con tu código de usuario y contraseña."}</li>
      </ol>
    </div>
    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-2xl bg-ok hover:bg-ok-ink px-5 py-3 font-extrabold text-white mb-3 asha-press [--edge:var(--color-ok-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2">
      <MessageCircle size={18} /> {verification ? "Pedir ayuda por WhatsApp" : recovery ? "Contactar por WhatsApp" : "Solicitar acceso por WhatsApp"}
    </a>
    <Btn className="w-full mb-3" size="lg" onClick={() => go("login")}>Ir al inicio de sesión</Btn>
    <Btn variant="ghost" className="w-full" onClick={() => go("landing")}><ArrowLeft size={16} /> Volver al inicio</Btn>
  </section></AuthShell>;
}
