import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AudioLines,
  BarChart3,
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  ChevronRight,
  FileText,
  LockKeyhole,
  MessageCircle,
  Play,
  Puzzle,
  Star,
  Target,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { ApiError } from "@/core/api/client";
import { sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import type { Report } from "@/modules/clinica/domain/clinical";
import {
  familyDate,
  familyTime,
  type JourneyBookSlot,
} from "@/modules/padre/application/familyTracking";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import type { View } from "@/shared/domain/types/navigation";

const journeyAssets = "/illustrations/mi-camino-asha";
const bookAssets: Record<JourneyBookSlot["state"], string> = {
  completed: `${journeyAssets}/libro-completado-3d-v1.webp`,
  current: `${journeyAssets}/libro-actual-3d-v1.webp`,
  pending: `${journeyAssets}/libro-pendiente-3d-v1.webp`,
};
const reportFields: Array<[keyof Pick<Report, "observaciones_iniciales" | "objetivos_trabajados" | "proximos_pasos">, string]> = [
  ["objetivos_trabajados", "Actividades y objetivos trabajados"],
  ["observaciones_iniciales", "Observaciones que comparte tu terapeuta"],
  ["proximos_pasos", "Recomendaciones para casa"],
];
const sessionIcons = [Users, MessageCircle, Puzzle, Brain, BarChart3, BookOpen, Activity, AudioLines, Target, Trophy];

export type JourneyPosition = { x: number; y: number; row: number; column: number; tilt: number };
type JourneyCssVars = CSSProperties & {
  "--book-x": string;
  "--book-y": string;
  "--book-tilt": string;
};
type JourneyBookProps = {
  slot: JourneyBookSlot;
  title: string;
  go: (view: View) => void;
  recommendedCount: number | null;
  attendedCount: number;
  position?: JourneyPosition;
  intro?: boolean;
};

function journeyStyle(position: JourneyPosition): JourneyCssVars {
  return {
    "--book-x": `${position.x}%`,
    "--book-y": `${position.y}%`,
    "--book-tilt": `${position.tilt}deg`,
  };
}

export function JourneyBookCard({
  slot,
  title,
  go,
  recommendedCount,
  attendedCount,
  position,
  intro = false,
}: JourneyBookProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const session = slot.session;
  const completed = slot.state === "completed" && !!session;
  const canOpen = completed || slot.state === "current";
  const sessionId = session?.id_sesion;
  const report = useRemote(
    ["journey-session-report", sessionId],
    (signal) => sessionsService.report(sessionId!, signal),
    dialogOpen && completed && !!session?.reporte_disponible,
  );
  const appointment = slot.appointment ?? session?.cita;
  const dateTime = appointment?.fecha_hora_inicio;
  const statusLabel = slot.state === "completed"
    ? "Sesión completada"
    : slot.state === "current"
      ? session?.estado_sesion === "EN_CURSO"
        ? "En curso"
        : appointment?.estado_reserva === "CONFIRMADA"
          ? "Próxima sesión"
          : appointment?.estado_reserva === "PENDIENTE"
            ? "En coordinación"
            : "Siguiente paso"
      : "Por venir";
  const modalId = `asha-book-dialog-${slot.number}-${sessionId ?? "next"}`;
  const Wrapper = intro ? "div" : "li";

  useEffect(() => {
    if (!dialogOpen) return;
    closeRef.current?.focus();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialogOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      triggerRef.current?.focus();
    };
  }, [dialogOpen]);

  async function downloadReport() {
    if (!sessionId) return;
    setDownloadError(null);
    setDownloading(true);
    try {
      const blob = await sessionsService.reportPdf(sessionId);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `reporte-sesion-${sessionId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setDownloadError("No se pudo descargar el informe. Inténtalo de nuevo.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Wrapper
      className={`asha-journey-book-item is-${slot.state}${intro ? " is-intro" : ""}${position ? " is-positioned" : ""}`}
      style={position ? journeyStyle(position) : undefined}
    >
      {intro && <span className="asha-journey-intro-label">Tu punto de partida</span>}
      {canOpen ? (
        <button
          ref={triggerRef}
          type="button"
          className="asha-journey-book"
          aria-haspopup="dialog"
          aria-label={`${title}, ${statusLabel}. Consultar detalles`}
          onClick={() => setDialogOpen(true)}
        >
          <BookCover slot={slot} title={title} statusLabel={statusLabel} />
        </button>
      ) : (
        <div className="asha-journey-book" aria-label={`${title}, ${statusLabel}`} aria-disabled="true">
          <BookCover slot={slot} title={title} statusLabel={statusLabel} />
        </div>
      )}

      {dialogOpen && createPortal(
        <div
          className="asha-journey-dialog-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDialogOpen(false);
          }}
        >
          <section className="asha-journey-dialog" role="dialog" aria-modal="true" aria-labelledby={`${modalId}-title`}>
            <button ref={closeRef} className="asha-journey-dialog-close" type="button" aria-label="Cerrar detalles" onClick={() => setDialogOpen(false)}>
              <X size={20} aria-hidden="true" />
            </button>
            <div className={`asha-journey-dialog-icon is-${slot.state}`} aria-hidden="true">
              {completed ? <Check size={24} strokeWidth={3} /> : <CalendarDays size={23} />}
            </div>
            <p className="asha-journey-dialog-kicker">{intro ? "Tu punto de partida" : `Sesión ${slot.number}`}</p>
            <h2 id={`${modalId}-title`}>{title}</h2>
            <p className="asha-journey-dialog-status">{statusLabel}</p>
            <div className="asha-journey-dialog-meta">
              {dateTime && <p><CalendarDays size={17} aria-hidden="true" /> {familyDate(dateTime)} · {familyTime(dateTime)}</p>}
              {completed && !intro && recommendedCount && (
                <p><Target size={17} aria-hidden="true" /> { `Recorrido: ${Math.min(slot.number, attendedCount)} de ${recommendedCount} sesiones realizadas` }</p>
              )}
              {appointment?.terapeuta_nombre && <p><Users size={17} aria-hidden="true" /> Con {appointment.terapeuta_nombre}</p>}
            </div>

            {completed ? (
              <div className="asha-journey-dialog-report">
                <div className="asha-journey-report-heading">
                  <FileText size={18} aria-hidden="true" />
                  <h3>Lo que tu terapeuta comparte</h3>
                </div>
                {session?.reporte_disponible && report.isPending && <p role="status">Cargando el informe firmado…</p>}
                {session?.reporte_disponible && report.error && (
                  report.error instanceof ApiError && report.error.status === 404
                    ? <p>El informe aparecerá aquí cuando esté firmado y autorizado para compartir.</p>
                    : <div role="alert" className="asha-journey-report-error">
                        <p>No pudimos cargar las observaciones.</p>
                        <button type="button" onClick={() => void report.refetch()}>Reintentar</button>
                      </div>
                )}
                {session && !session.reporte_disponible && <p>El informe aparecerá aquí cuando esté firmado y autorizado para compartir.</p>}
                {report.data?.estado_reporte === "FIRMADO" && <ReportDetails report={report.data} />}
                {report.data?.estado_reporte === "FIRMADO" && (
                  <button type="button" className="asha-journey-pdf" onClick={() => void downloadReport()} disabled={downloading}>
                    <FileText size={16} aria-hidden="true" />
                    {downloading ? "Preparando informe…" : "Descargar informe PDF"}
                  </button>
                )}
                {downloadError && <p role="alert" className="asha-journey-download-error">{downloadError}</p>}
              </div>
            ) : (
              <div className="asha-journey-next-detail">
                <p>Esta es tu sesión actual. Puedes consultar su horario desde tu agenda familiar.</p>
                {appointment?.modalidad && <span>{appointment.modalidad === "VIRTUAL" ? "Sesión virtual" : "Sesión presencial"}</span>}
              </div>
            )}

            <div className="asha-journey-dialog-actions">
              {!completed && (
                <button type="button" className="asha-journey-dialog-agenda" onClick={() => go("padre/agenda")}>
                  Ver mi agenda <ChevronRight size={17} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="asha-journey-dialog-dismiss" onClick={() => setDialogOpen(false)}>Cerrar</button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </Wrapper>
  );
}

function BookCover({ slot, title, statusLabel }: { slot: JourneyBookSlot; title: string; statusLabel: string }) {
  const SessionIcon = slot.number === 0 ? CalendarDays : sessionIcons[(slot.number - 1) % sessionIcons.length];
  return (
    <>
      <img className="asha-journey-book-art" src={bookAssets[slot.state]} alt="" draggable="false" />
      <span className="asha-journey-book-number">{slot.number === 0 ? <Star size={15} fill="currentColor" /> : slot.number}</span>
      <span className="asha-journey-book-icon" aria-hidden="true"><SessionIcon size={26} strokeWidth={2.5} /></span>
      <span className="asha-journey-book-title">{title}</span>
      <span className="asha-journey-book-status">{statusLabel}</span>
      <span className="asha-journey-book-state" aria-hidden="true">
        {slot.state === "completed" ? <Check size={18} strokeWidth={3} /> : slot.state === "current" ? <Play size={15} fill="currentColor" /> : <LockKeyhole size={15} />}
      </span>
      <span className="asha-journey-book-marker" aria-hidden="true">
        {slot.state === "completed" ? <Check size={17} strokeWidth={3} /> : slot.state === "current" ? <Play size={13} fill="currentColor" /> : <LockKeyhole size={13} />}
      </span>
    </>
  );
}

function ReportDetails({ report }: { report: Report }) {
  const available = reportFields.filter(([key]) => Boolean(report[key]?.trim()));
  if (!available.length) return <p>El informe está firmado. Tu terapeuta no agregó observaciones para compartir en estos apartados.</p>;
  return (
    <dl className="asha-journey-report-fields">
      {available.map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{report[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

