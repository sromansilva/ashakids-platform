import { useState, useRef, useEffect, useCallback } from "react";
import { PublicIllustration } from "@/shared/presentation/components/illustrations/PublicIllustration";
import { Role } from "@/shared/domain/types/navigation";
import { useAuth } from "@/modules/auth/application/useAuth";
import { ApiError } from "@/core/api/client";
import { queryClient } from "@/core/providers/queryClient";
import { asistenteService } from "@/shared/infrastructure/asistenteService";
import type {
  ChipAsistente,
  ErrorAsistente,
  MensajeAsistente,
  PreguntaAsistentePayload,
  TemaAsistente,
} from "@/shared/domain/asistente";

const MAX_MESSAGES = 20;
const MAX_PREGUNTA_LENGTH = 500;

const PADRE_CHIPS: ChipAsistente[] = [
  { label: "¿Cómo agendo una cita?", prompt: "¿Cómo agendo una cita?", tema: "citas" },
  { label: "¿Dónde veo los reportes?", prompt: "¿Dónde veo los reportes?", tema: "reportes" },
  { label: "¿Qué juegos hay?", prompt: "¿Qué juegos hay?", tema: "actividades" },
  { label: "¿Cómo cambio de hijo?", prompt: "¿Cómo cambio de hijo?", tema: "cuenta" },
];

const TERAPEUTA_CHIPS: ChipAsistente[] = [
  { label: "¿Cómo redacto un reporte?", prompt: "¿Cómo redacto un reporte?", tema: "reportes" },
  { label: "¿Cómo inicio una sesión?", prompt: "¿Cómo inicio una sesión?", tema: "agenda" },
  { label: "¿Dónde está mi agenda?", prompt: "¿Dónde está mi agenda?", tema: "agenda" },
];

const GENERAL_CHIPS: ChipAsistente[] = [
  { label: "¿Qué es AshaKids?", prompt: "¿Qué es AshaKids?", tema: "general" },
  { label: "¿Cómo agendo una cita?", prompt: "¿Cómo agendo una cita?", tema: "citas" },
];

function getFirstName(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return trimmed.split(/\s+/)[0] || null;
}

function getCachedActiveChildFirstName(userId?: number): string | null {
  const keySuffix = userId ?? "anonymous";
  const cached = queryClient.getQueryData<
    Array<{ id_paciente: number; nombres_paciente?: string }>
  >(["family-patients", keySuffix]);
  if (!cached || cached.length === 0) return null;

  let selectedId: number | null = null;
  try {
    selectedId = Number(sessionStorage.getItem(`ashakids:selected-patient:${keySuffix}`)) || null;
  } catch {
    selectedId = null;
  }

  const activeChild = cached.find((p) => p.id_paciente === selectedId) ?? cached[0];
  return getFirstName(activeChild?.nombres_paciente);
}

function formatCurrentTime(): string {
  try {
    return new Date().toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Ahora";
  }
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const ashiCSS = `
  @keyframes ashi-dot{0%,80%,100%{transform:scale(0.6);opacity:.35}40%{transform:scale(1);opacity:1}}
  @keyframes ashi-up{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
  .ashi-up{animation:ashi-up .22s ease-out forwards}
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
  @media (max-width:639px){main > div:has(> .family-content.assistant-safe-content){margin-bottom:calc(80px + env(safe-area-inset-bottom));}.assistant-safe-content.assistant-safe-content{--float-safe-area:calc(128px + env(safe-area-inset-bottom));}.family-content.assistant-safe-content{--float-safe-area:24px;}.landing-assistant-dock{right:8px;bottom:calc(8px + env(safe-area-inset-bottom));gap:8px;}.landing-dock-ashi,.landing-dock-whatsapp{width:48px;height:48px;}.landing-dock-label{display:none;}[data-portal="pro"]:has(.landing-assistant-dock) .mobile-topbar-brand{display:none;}[data-portal="pro"] .assistant-safe-content.assistant-safe-content{--float-safe-area:0px;}[data-portal="pro"] .landing-assistant-dock{right:12px;top:calc(env(safe-area-inset-top) + 6px);bottom:auto!important;gap:0;}[data-portal="pro"] .landing-dock-ashi,[data-portal="pro"] .landing-dock-whatsapp{width:44px;height:44px;}[data-portal="pro"] .landing-dock-ashi img,[data-portal="pro"] .landing-dock-whatsapp svg{width:32px;height:32px;}}
  @media (min-width:768px){
    [data-portal="pro"] .assistant-safe-content.assistant-safe-content{--float-safe-area:0px;}
    [data-portal="pro"] .landing-assistant-dock{left:16px;right:auto;bottom:16px !important;gap:8px;}
    [data-portal="pro"] .landing-dock-ashi,[data-portal="pro"] .landing-dock-whatsapp{width:48px;height:48px;}
    [data-portal="pro"] .landing-dock-ashi img,[data-portal="pro"] .landing-dock-whatsapp svg{width:34px;height:34px;}
    [data-portal="pro"] .landing-dock-label{display:none;}
    [data-portal="pro"]:has(.landing-assistant-dock) aside > nav{margin-bottom:128px;}
  }
  @media (min-width:1440px){.asha-landing.asha-ui .landing-dock-label{display:none;}}
  @media (prefers-reduced-motion: reduce){.ashi-up,.ashi-dot1,.ashi-dot2,.ashi-dot3{animation:none!important}}
`;

export function useAshhiFloat({ role }: { role: Role }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<ErrorAsistente | null>(null);
  const [msgs, setMsgs] = useState<MensajeAsistente[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [btnBottom, setBtnBottom] = useState(24);
  const [isDragging, setIsDragging] = useState(false);
  const [, setChildSyncTick] = useState(0);

  const ashiTriggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dragData = useRef<{ startY: number; startBottom: number } | null>(null);
  const hasMoved = useRef(false);

  const closeAshi = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => ashiTriggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => inputRef.current?.focus());
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAshi();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open, closeAshi]);

  useEffect(() => {
    if (role !== "padre") return;
    const onChildChanged = () => setChildSyncTick((t) => t + 1);
    window.addEventListener("ashakids:patient-changed", onChildChanged);
    window.addEventListener("storage", onChildChanged);
    return () => {
      window.removeEventListener("ashakids:patient-changed", onChildChanged);
      window.removeEventListener("storage", onChildChanged);
    };
  }, [role]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const onBtnPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (open) return;
    hasMoved.current = false;
    dragData.current = { startY: e.clientY, startBottom: btnBottom };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onBtnPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragData.current) return;
    const dy = dragData.current.startY - e.clientY;
    if (Math.abs(dy) > 4) hasMoved.current = true;
    const next = Math.max(12, Math.min(window.innerHeight - 100, dragData.current.startBottom + dy));
    setBtnBottom(next);
  };

  const onBtnPointerUp = () => {
    setIsDragging(false);
    dragData.current = null;
  };

  const onBtnClick = (allowAfterMovement = false) => {
    if (allowAfterMovement || !hasMoved.current) setOpen(true);
  };

  const displayName =
    (role === "padre" ? getCachedActiveChildFirstName(user?.id_usuario) : null) ??
    getFirstName(user?.nombres);

  const greeting = displayName
    ? `¡Hola, ${displayName}! ¿En qué te puedo ayudar hoy?`
    : "¡Hola! ¿En qué te puedo ayudar hoy?";

  const chips: ChipAsistente[] =
    role === "terapeuta"
      ? TERAPEUTA_CHIPS
      : role === "padre"
        ? PADRE_CHIPS
        : role === null
          ? []
          : GENERAL_CHIPS;

  const executeRequest = useCallback(async (payload: PreguntaAsistentePayload) => {
    if (!role) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setThinking(true);

    try {
      const res = await asistenteService.enviarPregunta(payload, controller.signal);
      if (controller.signal.aborted) return;

      const ashiMsg: MensajeAsistente = {
        id: createId(),
        from: "ashi",
        text: res.respuesta,
        time: formatCurrentTime(),
        origen: res.origen,
      };
      setMsgs((prev) => [...prev, ashiMsg].slice(-MAX_MESSAGES));
      setLiveAnnouncement(res.respuesta);
    } catch (err) {
      if ((err instanceof Error || err instanceof DOMException) && err.name === "AbortError") {
        return;
      }
      const isRateLimit = err instanceof ApiError && err.status === 429;
      let message: string;
      if (isRateLimit) {
        const raw = err.message && !err.message.startsWith("Error HTTP") ? err.message : "";
        message = raw
          ? `${raw} Espera un momento antes de volver a intentarlo.`
          : "Has enviado varias consultas seguidas. Espera un momento antes de volver a intentarlo.";
      } else {
        message =
          err instanceof Error && err.message
            ? err.message
            : "No pudimos enviar tu consulta. Inténtalo de nuevo.";
      }
      setError({ message, isRateLimit, retryPayload: payload });
    } finally {
      if (abortRef.current === controller) {
        setThinking(false);
      }
    }
  }, [role]);

  const send = useCallback(
    (text: string, tema?: TemaAsistente) => {
      if (!role || thinking) return;
      const trimmed = text.trim().slice(0, MAX_PREGUNTA_LENGTH);
      if (!trimmed) return;

      const payload: PreguntaAsistentePayload = tema
        ? { pregunta: trimmed, tema }
        : { pregunta: trimmed };

      const userMsg: MensajeAsistente = {
        id: createId(),
        from: "user",
        text: trimmed,
        time: formatCurrentTime(),
      };
      setMsgs((prev) => [...prev, userMsg].slice(-MAX_MESSAGES));
      setInput("");
      void executeRequest(payload);
    },
    [role, thinking, executeRequest],
  );

  const retry = useCallback(() => {
    if (!role || thinking || !error) return;
    void executeRequest(error.retryPayload);
  }, [role, thinking, error, executeRequest]);

  const AshiAvatar = ({ size = 36 }: { size?: number }) => (
    <PublicIllustration
      sizes="88px"
      src="/illustrations/ashi-head-v1.png"
      alt=""
      width={size}
      height={size}
      style={{ objectFit: "contain" }}
    />
  );

  return {
    role,
    ashiCSS,
    open,
    ashiTriggerRef,
    inputRef,
    closeAshi,
    input,
    setInput,
    thinking,
    error,
    btnBottom,
    isDragging,
    onBtnPointerDown,
    onBtnPointerMove,
    onBtnPointerUp,
    onBtnClick,
    msgs,
    greeting,
    chips,
    liveAnnouncement,
    send,
    retry,
    AshiAvatar,
  };
}
