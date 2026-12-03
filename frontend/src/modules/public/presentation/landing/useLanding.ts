import { useEffect, useState } from "react";
import { B } from "@/shared/presentation/theme/brand/B";
import { View } from "@/shared/domain/types/navigation";
import { apiClient, ApiError } from "@/core/api/client";

export function useLanding({ go }: { go: (v: View) => void }) {
const [faqOpen, setFaqOpen] = useState<number | null>(null);
const [email, setEmail] = useState("");
const [newsletterConsent, setNewsletterConsent] = useState(false);
const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
const [newsletterMessage, setNewsletterMessage] = useState<string | null>(null);
const [newsletterError, setNewsletterError] = useState<string | null>(null);

useEffect(() => {
  const result = new URLSearchParams(window.location.search).get("newsletter");
  if (result === "confirmada") setNewsletterMessage("Suscripción confirmada. Gracias por acompañarnos.");
  if (result === "baja") setNewsletterMessage("Tu suscripción fue cancelada correctamente.");
  if (result === "invalida") setNewsletterError("El enlace ya venció o no es válido.");
}, []);

const submitNewsletter = async () => {
  setNewsletterMessage(null);
  setNewsletterError(null);
  if (!newsletterConsent) {
    setNewsletterError("Acepta el consentimiento para recibir el boletín.");
    return;
  }
  setNewsletterSubmitting(true);
  try {
    const result = await apiClient.post<{ message: string }>("/newsletter/suscripciones", {
      email,
      consent: newsletterConsent,
    });
    setNewsletterMessage(result.message || "Revisa tu correo para confirmar la suscripción.");
  } catch (err: unknown) {
    setNewsletterError(err instanceof ApiError ? err.message : "No se pudo enviar la solicitud. Inténtalo nuevamente.");
  } finally {
    setNewsletterSubmitting(false);
  }
};
const services = [
    {
      icon: "🗣️",
      title: "Terapia del Lenguaje",
      desc: "Mejora la comunicación verbal, pronunciación y comprensión lingüística desde los 3 años. Nuestros especialistas certificados diseñan planes personalizados para cada niño, integrando tecnología y actividades lúdicas que hacen del aprendizaje una aventura.",
      color: B.violet,
      bg: B.violetLight,
    },
  ];
const steps = [
    {
      n: "01",
      icon: "📝",
      title: "Solicita acceso",
      desc: "Escríbenos por WhatsApp. Administración revisará tu solicitud y, si la aprueba, creará tu cuenta y te enviará un enlace temporal para activar tu acceso.",
    },
    {
      n: "02",
      icon: "🔍",
      title: "Elige tu terapeuta",
      desc: "Explora perfiles de especialistas certificados y encuentra el ideal para tu hijo.",
    },
    {
      n: "03",
      icon: "🎯",
      title: "Agenda tu cita y conecta",
      desc: "Agenda citas virtuales y comienza el camino hacia el desarrollo.",
    },
  ];
const familyJourney = [
    {
      step: "01",
      title: "Agenda desde tu panel",
      desc: "Elige al especialista y el horario disponible para programar la cita virtual de tu hijo sin llamadas.",
    },
    {
      step: "02",
      title: "Conecta por Google Meet",
      desc: "Cuando el terapeuta inicia la sesión, el enlace se habilita en tu portal y luego puedes revisar el reporte clínico.",
    },
    {
      step: "03",
      title: "Practica en Mundo ASHA",
      desc: "Acompaña a tu hijo entre sesiones con los juegos asignados por su terapeuta según su plan.",
    },
  ];
const faqs = [
    {
      q: "¿A partir de qué edad atienden a los niños?",
      a: "Trabajamos con niños desde los 3 años. Nuestros especialistas adaptan cada terapia a la etapa del desarrollo de tu hijo.",
    },
    {
      q: "¿Cómo funcionan las sesiones virtuales?",
      a: "Las sesiones virtuales se realizan por Google Meet. El enlace estará disponible en tu cuenta cuando el terapeuta inicie la sesión. AshaKids registra la cita y los reportes clínicos.",
    },
    {
      q: "¿Cuántas sesiones necesita mi hijo?",
      a: "En la evaluación inicial el terapeuta diseñará un plan personalizado con la frecuencia recomendada según las necesidades de tu hijo. Cada sesión tiene una duración de 40 minutos.",
    },
    {
      q: "¿Por qué es importante acompañar el lenguaje de mi hijo?",
      a: "El lenguaje forma parte de cómo tu hijo expresa sus ideas y se relaciona con los demás. La terapia ofrece un espacio para trabajar la comunicación con un profesional y orientar a la familia según las necesidades de cada niño.",
    },
    {
      q: "¿Puedo ver el progreso de mi hijo?",
      a: "Sí. Tras cada sesión el terapeuta escribe notas clínicas visibles desde tu panel, con el historial completo.",
    },
  ];
return { go, faqOpen, setFaqOpen, email, setEmail, newsletterConsent, setNewsletterConsent,
  newsletterSubmitting, newsletterMessage, newsletterError, submitNewsletter,
  services, steps, familyJourney, faqs };
}
