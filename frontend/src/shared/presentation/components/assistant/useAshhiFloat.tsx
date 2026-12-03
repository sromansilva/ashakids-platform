import { useState, useRef, useEffect } from "react";
import { PublicIllustration } from "@/shared/presentation/components/illustrations/PublicIllustration";
import { Role } from "@/shared/domain/types/navigation";
import { useAuth } from '@/modules/auth/application/useAuth';
import { HelpCircle, Gamepad2, CalendarDays, BarChart3, Stethoscope, MessageSquare, FileText, Target, TrendingUp, type LucideIcon } from "lucide-react";


export function useAshhiFloat({ role }: { role: Role }) {
const { user } = useAuth();
const ashiCSS = `
    @keyframes ashi-breathe{0%,100%{box-shadow:0 0 0 0 var(--color-teal-200)}50%{box-shadow:0 0 0 6px var(--color-teal-100)}}
    @keyframes ashi-dot{0%,80%,100%{transform:scale(0);opacity:.3}40%{transform:scale(1);opacity:1}}
    @keyframes ashi-up{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
    .ashi-breathe{animation:ashi-breathe 3s ease-in-out infinite}
    .ashi-up{animation:ashi-up .28s ease-out forwards}
    .ashi-dot1{animation:ashi-dot 1.4s .0s infinite}
    .ashi-dot2{animation:ashi-dot 1.4s .2s infinite}
    .ashi-dot3{animation:ashi-dot 1.4s .4s infinite}
    .landing-assistant-dock{position:fixed;right:24px;bottom:28px;z-index:50;display:flex;flex-direction:column;gap:10px;user-select:none;}
    .assistant-safe-content.assistant-safe-content{--float-safe-area:calc(200px + env(safe-area-inset-bottom));padding-bottom:var(--float-safe-area);}
    .landing-dock-control{display:flex;flex-direction:column;align-items:center;text-decoration:none;gap:0;background:none;border:none;padding:0;cursor:pointer;outline:none;}
    .landing-dock-control:focus-visible{outline:2px solid var(--color-violet-600);outline-offset:3px;border-radius:9999px;}
    .landing-dock-ashi,.landing-dock-whatsapp{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;}
    .landing-dock-ashi{background:var(--color-violet-600);}
    .landing-dock-ashi img{width:44px;height:44px;object-fit:contain;}
    .landing-dock-whatsapp{color:white;background:#25D366;--edge:#128C4C;}
    .landing-dock-whatsapp svg{width:32px;height:32px;}
    .landing-dock-label{padding:2px 8px;background:var(--color-surface);border:1.5px solid var(--color-line);border-radius:12px;box-shadow:0 2px 0 var(--color-line);font-size:11px;font-weight:800;color:var(--color-ink);margin-top:4px;}
    @media (max-width:1023px){.landing-assistant-dock{right:12px;bottom:16px;}.landing-dock-ashi img,.landing-dock-whatsapp svg{width:34px;height:34px;}}
    @media (max-width:639px){.assistant-safe-content.assistant-safe-content{--float-safe-area:calc(128px + env(safe-area-inset-bottom));}.landing-assistant-dock{gap:8px;}.landing-dock-ashi,.landing-dock-whatsapp{width:48px;height:48px;}.landing-dock-label{display:none;}}
    @media (min-width:1024px){
      [data-portal="pro"] .assistant-safe-content.assistant-safe-content{--float-safe-area:0px;}
      [data-portal="pro"] .landing-assistant-dock{left:20px;right:auto;bottom:16px !important;gap:8px;}
      [data-portal="pro"] .landing-dock-ashi,[data-portal="pro"] .landing-dock-whatsapp{width:48px;height:48px;}
      [data-portal="pro"] .landing-dock-ashi img,[data-portal="pro"] .landing-dock-whatsapp svg{width:34px;height:34px;}
      [data-portal="pro"] .landing-dock-label{display:none;}
      [data-portal="pro"]:has(.landing-assistant-dock) aside > nav{margin-bottom:128px;}
    }
    @media (prefers-reduced-motion: reduce){.ashi-breathe,.ashi-up,.ashi-dot1,.ashi-dot2,.ashi-dot3{animation:none!important}}
  `;
type Msg = {
    from: "ashi" | "user";
    text: string;
    time: string;
    draft?: { id: string; type: "reporte" | "objetivo" };
  };
type DraftState = { content: string; status: "pendiente" | "revisado"; editing: boolean };
type Chip = { label: string; prompt: string };
const [open, setOpen] = useState(false);
const ashiTriggerRef = useRef<HTMLButtonElement>(null);
const closeAshi = () => { setOpen(false); requestAnimationFrame(() => ashiTriggerRef.current?.focus()); };
useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") closeAshi(); };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open]);
const [tab, setTab] = useState<"home" | "chat">("home");
const [input, setInput] = useState("");
const [thinking, setThinking] = useState(false);
const [btnBottom, setBtnBottom] = useState(24);
const [draftStates, setDraftStates] = useState<Record<string, DraftState>>({});
const [isDragging, setIsDragging] = useState(false);
const dragData = useRef<{
    startY: number;
    startBottom: number;
  } | null>(null);
const hasMoved = useRef(false);
const onBtnPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (open) return;
    hasMoved.current = false;
    dragData.current = {
      startY: e.clientY,
      startBottom: btnBottom,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
const onBtnPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (!dragData.current) return;
    const dy = dragData.current.startY - e.clientY;
    if (Math.abs(dy) > 4) hasMoved.current = true;
    const next = Math.max(
      12,
      Math.min(
        window.innerHeight - 100,
        dragData.current.startBottom + dy,
      ),
    );
    setBtnBottom(next);
  };
const onBtnPointerUp = () => {
    setIsDragging(false);
    dragData.current = null;
  };
const onBtnClick = () => {
    if (!hasMoved.current) setOpen(true);
  };
const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: "ashi",
      text: "¡Hola! Soy ASHI, tu asistente de orientación en AshaKids. Estoy aquí para ayudarte en cada paso. ¿En qué te puedo ayudar hoy?",
      time: "Ahora",
    },
  ]);
const roleCtx: Record<"padre" | "terapeuta" | "admin", { name: string; greeting: string; proactive: string[]; actions: { icon: LucideIcon; label: string; prompt: string }[]; chips: Chip[] }> = {
    padre: {
      name: "Laura",
      greeting: "¡Hola, Laura! ¿Cómo puedo ayudarte hoy?",
      proactive: [
        "Mateo tiene sesión mañana a las 09:00 con la Dra. Ana Ruiz",
        "Hay una nota disponible del terapeuta para revisar",
        "Encontré 3 actividades sugeridas para Mateo en Mundo ASHA",
      ],
      actions: [
        {
          icon: HelpCircle,
          label: "Preguntas para el terapeuta",
          prompt:
            "¿Qué preguntas puedo hacer al terapeuta sobre el avance de Mateo?",
        },
        {
          icon: Gamepad2,
          label: "Actividades",
          prompt:
            "¿Qué actividades puedo hacer con Mateo esta semana?",
        },
        {
          icon: CalendarDays,
          label: "Organizar agenda",
          prompt: "Muéstrame la agenda de la próxima semana",
        },
        {
          icon: BarChart3,
          label: "Ver progreso",
          prompt: "¿Cómo va evolucionando Mateo?",
        },
        {
          icon: Stethoscope,
          label: "Buscar terapeuta",
          prompt: "Ayúdame a encontrar un especialista",
        },
        {
          icon: MessageSquare,
          label: "Enviar mensaje",
          prompt: "¿Cómo me comunico con el terapeuta?",
        },
      ],
      chips: [
        { label: "Preguntas para el terapeuta", prompt: "¿Qué preguntas puedo hacer al terapeuta sobre el avance de Mateo?" },
        { label: "Próxima sesión", prompt: "Muéstrame la agenda de la próxima semana" },
        { label: "Actividades para hoy", prompt: "¿Qué actividades puedo hacer con Mateo esta semana?" },
        { label: "Progreso de Mateo", prompt: "¿Cómo va evolucionando Mateo?" },
      ] as Chip[],
    },
    terapeuta: {
      name: "Dra. Ana",
      greeting: "¡Hola, Dra. Ana! Soy tu copiloto profesional.",
      proactive: [
        "Tienes 3 sesiones programadas para hoy",
        "Mateo Gómez no tiene reporte de la sesión anterior",
        "Borrador de objetivo pendiente de revisión para B.R.",
      ],
      actions: [
        {
          icon: FileText,
          label: "Crear borrador con ASHI",
          prompt:
            "Ayúdame a crear un borrador para el reporte de la sesión de hoy",
        },
        {
          icon: Target,
          label: "Crear borrador de objetivos",
          prompt:
            "Ayúdame a crear un borrador de objetivos terapéuticos",
        },
      ],
      chips: [
        { label: "Crear borrador de reporte", prompt: "Crear borrador de reporte" },
        { label: "Crear borrador de objetivos", prompt: "Crear borrador de objetivos" },
      ] as Chip[],
    },
    admin: {
      name: "Admin",
      greeting:
        "¡Hola! Analizo estados operativos y técnicos. No accedo a contenido clínico.",
      proactive: [
        "3 terapeutas nuevos pendientes de verificación",
        "Detecté un pico de cancelaciones los lunes por la mañana",
        "El módulo Mundo ASHA registró alta actividad esta semana",
      ],
      actions: [
        {
          icon: TrendingUp,
          label: "Detectar tendencias",
          prompt:
            "¿Qué tendencias detectas en la plataforma este mes?",
        },
      ],
      chips: [
        { label: "Detectar tendencias", prompt: "¿Qué tendencias detectas en la plataforma este mes?" },
      ] as Chip[],
    },
  };
const exampleCtx =
    role === "terapeuta"
      ? roleCtx.terapeuta
      : role === "admin"
        ? roleCtx.admin
        : roleCtx.padre;
const ctx = { ...exampleCtx, name: user?.nombres ?? 'Visitante',
  greeting: `¡Hola${user?.nombres ? ', ' + user.nombres : ''}! Soy ASHI. Esta conversación es una demostración, no analiza tu expediente ni guarda cambios.` };
const send = (text: string) => {
    if (!text.trim()) return;
    const t = text.trim();
    setMsgs((m) => [
      ...m,
      { from: "user", text: t, time: "Ahora" },
    ]);
    setInput("");
    setTab("chat");
    setThinking(true);

    const DRAFT_REPORT_CONTENT =
      "Sesión del [fecha]. Área: Articulación y Fonología.\n\nObjetivos trabajados:\n• Producción del sonido /r/ en posición inicial de palabra\n• Discriminación auditiva de pares mínimos\n\nActividades realizadas:\n• Lectura guiada con apoyo visual\n• Imitación fonética con espejo\n• Juego de rimas (nivel 2)\n\nObservaciones: [completar con datos de la sesión]\n\nPróximos pasos: [completar]\n\nContenido de demostración. No se guarda en el expediente.";
    const DRAFT_OBJ_CONTENT =
      "Objetivo 1: El/la paciente producirá el sonido /r/ en posición inicial de palabra con ≥80% de precisión en 3 intentos consecutivos.\n\nObjetivo 2: El/la paciente completará secuencias narrativas de 3 pasos con apoyo visual.\n\nObjetivo 3: [Agregar objetivo específico]\n\nContenido de demostración. No se guarda en el expediente.";

    const draftTriggers: Record<string, { type: "reporte" | "objetivo"; content: string }> = {
      "Ayúdame a crear un borrador para el reporte de la sesión de hoy": { type: "reporte", content: DRAFT_REPORT_CONTENT },
      "Crear borrador de reporte": { type: "reporte", content: DRAFT_REPORT_CONTENT },
      "Ayúdame a crear un borrador de objetivos terapéuticos": { type: "objetivo", content: DRAFT_OBJ_CONTENT },
      "Crear borrador de objetivos": { type: "objetivo", content: DRAFT_OBJ_CONTENT },
    };

    const replies: Record<string, string> = {
      "¿Qué preguntas puedo hacer al terapeuta sobre el avance de Mateo?":
        "Sugerencia de navegación de ASHI: Preguntas útiles para tu próxima sesión: ¿Qué actividades refuerzan en casa lo trabajado? ¿Con qué frecuencia debería practicar Mateo? ¿Hay señales de progreso que deba observar? ¿Cuándo revisaremos los objetivos actuales? El terapeuta es quien interpreta el progreso clínico.",
      "¿Qué actividades puedo hacer con Mateo esta semana?":
        "Sugerencia de navegación de ASHI: Encontrarás las actividades asignadas por el terapeuta en Mundo ASHA → Actividades de Mateo. Si tienes dudas sobre cuáles hacer o cómo realizarlas, puedes preguntarle al terapeuta en tu próxima sesión.",
      "Muéstrame la agenda de la próxima semana":
        "Sugerencia de navegación de ASHI: En la sección Agenda de tu panel familiar encontrarás las citas agendadas y podrás agendar nuevas citas con tus especialistas.",
      "¿Cómo va evolucionando Mateo?":
        "Sugerencia de navegación de ASHI: Para revisar el avance de Mateo, consulta los reportes de sesión disponibles en tu panel. El análisis del progreso clínico corresponde únicamente al terapeuta. Si tienes preguntas, puedo ayudarte a prepararlas para tu próxima sesión.",
      "Ayúdame a encontrar un especialista":
        "Sugerencia de navegación de ASHI: Puedes revisar el directorio de especialistas y su disponibilidad desde la sección de Terapeutas en tu panel familiar para agendar tu próxima cita.",
      "¿Cómo me comunico con el terapeuta?":
        "Sugerencia de navegación de ASHI: Puedes comunicarte directamente con tu especialista desde el Centro de Mensajes para coordinar dudas sobre las sesiones o actividades de apoyo.",
      "¿Qué tendencias detectas en la plataforma este mes?":
        "Detecté 3 tendencias operativas en julio: (1) Las sesiones virtuales crecieron un 18% vs. junio. (2) La hora pico de mayor demanda es entre 09:00 y 11:00 AM. (3) Los usuarios con 4+ sesiones tienen mayor continuidad. Recomiendo ampliar disponibilidad matutina.",
    };
    setTimeout(() => {
      setThinking(false);
      const draftSpec = draftTriggers[t];
      if (draftSpec) {
        const id = `draft-${Date.now()}`;
        setDraftStates((prev) => ({
          ...prev,
          [id]: { content: draftSpec.content, status: "pendiente", editing: false },
        }));
        setMsgs((m) => [
          ...m,
          { from: "ashi", text: "", time: "Ahora", draft: { id, type: draftSpec.type } },
        ]);
      } else {
        const isTherapeuticPlan =
          /\bplan(es)?\s+(terap[eé]utico|cl[ií]nico|de\s+tratamiento|de\s+terapia|de\s+intervenci[oó]n)\b/i.test(t) ||
          /\b(terap[eé]utico|cl[ií]nico|de\s+tratamiento|de\s+terapia)\s+plan(es)?\b/i.test(t) ||
          /\b(plan\s+de\s+trabajo|objetivos\s+del\s+plan)\b/i.test(t);

        const isPaymentQuery =
          !isTherapeuticPlan &&
          (/\b(pago|pagos|pagar|cobro|cobros|tarjeta|tarjetas|precio|precios|factura|facturaci[oó]n|costo|costos)\b/i.test(t) ||
           (/\bplan(es)?\b/i.test(t) && /\b(pago|pagos|precio|precios|costo|costos|suscripci[oó]n|suscripciones)\b/i.test(t)));

        let reply = replies[t];
        if (!reply) {
          if (isTherapeuticPlan) {
            reply = "Sugerencia de navegación de ASHI: El plan terapéutico corresponde a los objetivos de intervención clínica definidos por el especialista para el paciente. Puedes revisar los avances y objetivos en el expediente y los reportes de evolución.";
          } else if (isPaymentQuery) {
            reply = "AshaKids es una plataforma de telerehabilitación e intervención clínica y educativa del habla y lenguaje. En este sistema no se gestionan pagos, cobros ni planes de pago.";
          } else {
            reply = "Esta demostración solo responde algunas preguntas. Prueba una de las opciones disponibles en la pestaña Inicio.";
          }
        }
        setMsgs((m) => [
          ...m,
          { from: "ashi", text: reply, time: "Ahora" },
        ]);
      }
    }, 1400);
  };
const AshiAvatar = ({ size = 36 }: { size?: number }) => (
    <PublicIllustration
      sizes="88px"
      src="/illustrations/ashi-head-v1.png"
      alt=""
      width={size}
      height={size}
      style={{ objectFit: 'contain' }}
    />
  );
return { role, ashiCSS, open, ashiTriggerRef, closeAshi, tab, setTab, input, setInput, thinking, btnBottom, draftStates, setDraftStates, isDragging, onBtnPointerDown, onBtnPointerMove, onBtnPointerUp, onBtnClick, msgs, ctx, send, AshiAvatar };
}
