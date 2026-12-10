import { useEffect, useMemo, useState, type RefObject } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Play,
  RefreshCw,
  Star,
  Target,
} from "lucide-react";
import type { Patient, Treatment } from "@/modules/clinica/domain/clinical";
import { useFamilyTracking } from "@/modules/padre/application/useFamilyTracking";
import { buildJourneyBookSlots, type JourneyBookSlot } from "@/modules/padre/application/familyTracking";
import { JourneyBookCard, type JourneyPosition } from "@/modules/padre/presentation/journey/camino/JourneyBookCard";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import type { View } from "@/shared/domain/types/navigation";
import "./mi-camino-asha.css";

const journeyAssets = "/illustrations/mi-camino-asha";

function useJourneyColumns() {
  const [columns, setColumns] = useState(() => {
    if (typeof window === "undefined") return 5;
    return window.innerWidth <= 680 ? 1 : window.innerWidth <= 920 ? 2 : window.innerWidth <= 1180 ? 3 : 5;
  });

  useEffect(() => {
    const update = () => {
      const next = window.innerWidth <= 680 ? 1 : window.innerWidth <= 920 ? 2 : window.innerWidth <= 1180 ? 3 : 5;
      setColumns((current) => current === next ? current : next);
    };
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);

  return columns;
}

function buildJourneyLayout(count: number, columns: number, includeIntro = false, includeChapterNav = false) {
  const firstRow = columns === 5
    ? [31, 42, 53, 65, 77]
    : columns === 3
      ? [30, 50, 70]
      : columns === 2
        ? [28, 72]
        : [50];
  const secondRow = columns === 5
    ? [24, 35, 47, 58, 70]
    : firstRow;
  const firstRowTop = columns === 5
    ? 29
    : columns === 1
      ? includeIntro ? (includeChapterNav ? 504 : 444) : includeChapterNav ? 280 : 220
      : includeIntro ? (includeChapterNav ? 500 : 444) : includeChapterNav ? 280 : 220;
  const rowStep = columns === 5 ? 27 : columns === 3 ? 248 : columns === 2 ? 238 : 224;
  const rows = Math.max(1, Math.ceil(count / columns));
  const rowHeight = columns === 1 ? 204 : 192;
  const bottomRoom = 225;
  const height = columns === 5
    ? 900
    : Math.max(920, firstRowTop + (rows - 1) * rowStep + rowHeight + bottomRoom);
  const positions: JourneyPosition[] = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const centers = row === 1 ? secondRow : firstRow;
    const visualColumn = column;
    return {
      x: centers[visualColumn] ?? 50,
      y: columns === 5
        ? (row === 0 ? 27.7 : 56)
        : ((firstRowTop + row * rowStep) / height) * 100,
      row,
      column: visualColumn,
      tilt: [-3, 2, -1, 2, -2][visualColumn] ?? 0,
    };
  });
  const intro = columns === 5
    ? { x: 10, y: 67 }
    : columns === 1
      ? { x: 50, y: ((includeChapterNav ? 260 : 220) / height) * 100 }
      : includeIntro
        ? { x: 50, y: ((includeChapterNav ? 260 : 220) / height) * 100 }
      : { x: 9, y: ((firstRowTop + (rows - 1) * rowStep) / height) * 100 };
  return { positions, rows, height, intro, firstRowTop, rowStep };
}

function JourneyPlanSummary({
  activeTreatment,
  recommendedCount,
  attendedCount,
  progress,
  patient,
  refreshing,
  retry,
}: {
  activeTreatment?: Treatment;
  recommendedCount: number | null;
  attendedCount: number;
  progress: number;
  patient?: Patient;
  refreshing: boolean;
  retry: () => void;
}) {
  return (
    <section className="asha-journey-plan" aria-label="Resumen del plan de terapia">
      <div className="asha-journey-plan-name">
        <span className="asha-journey-plan-icon" aria-hidden="true"><CalendarDays size={22} /></span>
        <div>
          <span className="asha-journey-plan-eyebrow">Plan de terapia</span>
          <strong>{activeTreatment?.nombre_tratamiento ?? "Camino por preparar"}</strong>
          <span>{activeTreatment?.terapeuta_nombre ? `Con ${activeTreatment.terapeuta_nombre}` : "Según la reunión inicial"}</span>
        </div>
      </div>
      <div className="asha-journey-plan-stat">
        <Target size={21} aria-hidden="true" />
        <div>
          <strong>{recommendedCount ? `${recommendedCount} sesiones` : activeTreatment ? "Según evolución" : "Por definir"}</strong>
          <span>{activeTreatment ? "Recomendadas en el plan" : "El terapeuta preparará el plan"}</span>
        </div>
      </div>
      <div className="asha-journey-plan-stat asha-journey-plan-stat--attendance">
        <Check size={21} aria-hidden="true" />
        <div>
          <strong>{recommendedCount && attendedCount <= recommendedCount ? `${attendedCount}/${recommendedCount}` : attendedCount}</strong>
          <span>{recommendedCount && attendedCount > recommendedCount ? "Realizadas · plan actualizado" : "Sesiones realizadas"}</span>
        </div>
      </div>
      {activeTreatment && recommendedCount && (
        <div className="asha-journey-progress" role="progressbar" aria-label="Sesiones realizadas del plan" aria-valuemin={0} aria-valuemax={recommendedCount} aria-valuenow={Math.min(attendedCount, recommendedCount)}>
          <span style={{ width: `${progress}%` }} />
        </div>
      )}
      {patient && (
        <button type="button" className="asha-journey-refresh min-h-[44px] min-w-[44px]" onClick={retry} disabled={refreshing} aria-label="Actualizar el camino">
          <RefreshCw size={16} className={refreshing ? "is-spinning" : ""} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

export function MiCaminoAsha({ go, embedded = false, titleRef }: { go: (view: View) => void; embedded?: boolean; titleRef?: RefObject<HTMLHeadingElement | null> }) {
  const headingRef = titleRef as RefObject<HTMLHeadingElement> | undefined;
  const data = useFamilyTracking();
  const columns = useJourneyColumns();
  const { patient, summary } = data;
  const activeTreatment = data.treatments.find((treatment) => treatment.estado_tratamiento === "ACTIVO");
  const path = summary && activeTreatment
    ? buildJourneyBookSlots(activeTreatment, summary.appointments, summary.sessions)
    : null;
  const books = path?.books ?? [];
  const chapterSize = 10;
  const chapterCount = Math.max(1, Math.ceil(books.length / chapterSize));
  const [chapterIndex, setChapterIndex] = useState(0);
  const visibleBooks = books.slice(chapterIndex * chapterSize, (chapterIndex + 1) * chapterSize);
  const attendedCount = path?.attended.length ?? 0;
  const recommendedCount = path?.recommended ?? null;
  const progress = recommendedCount ? Math.min(100, Math.round((attendedCount / recommendedCount) * 100)) : 0;
  const goalReached = path?.complete ?? false;
  const introSession = summary
    ? activeTreatment?.id_sesion_origen
      ? summary.sessions.find((session) => session.id_sesion === activeTreatment.id_sesion_origen)
      : summary.sessions.find((session) => session.cita.tipo_cita === "INTRODUCTORIA")
    : undefined;
  const introAppointment = summary?.appointments
    .filter((appointment) =>
      appointment.tipo_cita === "INTRODUCTORIA" &&
      ["PENDIENTE", "CONFIRMADA"].includes(appointment.estado_reserva) &&
      Date.parse(appointment.fecha_hora_fin) > Date.now(),
    )
    .sort((a, b) => Date.parse(a.fecha_hora_inicio) - Date.parse(b.fecha_hora_inicio))[0];
  const showIntro = !!(introSession || introAppointment);
  const layout = useMemo(() => buildJourneyLayout(visibleBooks.length, columns, showIntro && chapterIndex === 0, chapterCount > 1), [visibleBooks.length, columns, showIntro, chapterIndex, chapterCount]);
  const initialAttended = introSession?.estado_sesion === "FINALIZADA" && introSession.asistencia === "ASISTIO";
  const introSlot: JourneyBookSlot = {
    number: 0,
    state: initialAttended ? "completed" : "current",
    ...(initialAttended && introSession ? { session: introSession } : {}),
    ...(introAppointment && !initialAttended ? { appointment: introAppointment } : {}),
  };

  useEffect(() => {
    setChapterIndex((current) => Math.min(current, chapterCount - 1));
  }, [chapterCount]);

  useEffect(() => {
    setChapterIndex(0);
  }, [patient?.id_paciente, activeTreatment?.id_tratamiento]);

  return (
    <main className={`asha-journey${embedded ? " asha-journey--embedded" : ""}`} aria-busy={data.refreshing}>
      <section className={`asha-journey-map${goalReached ? " is-goal-reached" : ""}`} style={columns === 5 ? undefined : { height: `${layout.height}px` }} aria-label={patient ? `Camino terapéutico de ${patient.nombres_paciente}` : "Mi Camino ASHA"}>
          <img className="asha-journey-scenery" src={`${journeyAssets}/paisaje-integrado-3d-v2.webp`} alt="" aria-hidden="true" loading="eager" />
          <div className="asha-journey-overview">
            <header className="asha-journey-titlebar">
              <img className="asha-journey-title-art" src="/illustrations/optimized/family-storybook-v88-640-384ae4ef06.webp" alt="" width="116" height="108" />
              <div>
                <h1 ref={headingRef} className="font-display">Mi camino ASHA</h1>
                <p>Sigue el camino de tus sesiones de terapia.<br />Cada librito guarda los avances y observaciones de {patient?.nombres_paciente ?? "tu hijo"}.</p>
              </div>
            </header>
            <JourneyPlanSummary activeTreatment={activeTreatment} recommendedCount={recommendedCount} attendedCount={attendedCount} progress={progress} patient={patient} refreshing={data.refreshing} retry={data.retry} />
          </div>
          <RemoteFeedback pending={data.pending} error={data.error} retry={data.retry} />

          {!data.pending && !data.error && !patient && (
            <section className="asha-journey-empty">
              <BookOpen size={38} aria-hidden="true" />
              <h2 className="font-display">Aún no hay un perfil infantil</h2>
              <p>Cuando registres a tu hijo o hija, aquí podrás seguir su camino terapéutico.</p>
              <button type="button" onClick={() => go("padre/config")}>Gestionar perfiles <ArrowRight size={16} /></button>
            </section>
          )}

          {patient && summary && !data.error && !data.pending && (
          <>
          <div className="asha-journey-sparkles" aria-hidden="true">
            <Star className="asha-journey-sparkle asha-journey-sparkle--one" />
            <Star className="asha-journey-sparkle asha-journey-sparkle--two" />
            <Star className="asha-journey-sparkle asha-journey-sparkle--three" />
          </div>

          <div className="asha-journey-greeting">
            <img src="/illustrations/optimized/family-ashi-wave-v88-640-7b2299d9a4.webp" alt="" width="210" height="235" />
            <div>
              <h2 className="font-display">¡Vamos, {patient.nombres_paciente}!</h2>
              <p>Aquí encontrarás tus sesiones, avances y logros con tu terapeuta.</p>
            </div>
          </div>

          {chapterCount > 1 && (
            <nav className="asha-journey-chapters" aria-label="Tramos de sesiones">
              <button type="button" onClick={() => setChapterIndex((current) => Math.max(0, current - 1))} disabled={chapterIndex === 0} aria-label="Ver tramo anterior">
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <span>Tramo {chapterIndex + 1} · Sesiones {chapterIndex * chapterSize + 1}–{Math.min((chapterIndex + 1) * chapterSize, books.length)}</span>
              <button type="button" onClick={() => setChapterIndex((current) => Math.min(chapterCount - 1, current + 1))} disabled={chapterIndex === chapterCount - 1} aria-label="Ver tramo siguiente">
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </nav>
          )}

          {showIntro && chapterIndex === 0 && (
            <JourneyBookCard
              slot={introSlot}
              title="Reunión inicial"
              go={go}
              recommendedCount={recommendedCount}
              attendedCount={attendedCount}
              position={{ x: layout.intro.x, y: layout.intro.y, row: -1, column: -1, tilt: -3 }}
              intro
            />
          )}

          {books.length > 0 && (
            <ol className={`asha-journey-books asha-journey-books--${columns}-columns`} aria-label="Sesiones recomendadas en el plan activo">
              {visibleBooks.map((slot, index) => (
                <JourneyBookCard
                  key={`book-${slot.number}`}
                  slot={slot}
                  title={`Sesión ${slot.number}`}
                  go={go}
                  recommendedCount={recommendedCount}
                  attendedCount={attendedCount}
                  position={layout.positions[index]}
                />
              ))}
            </ol>
          )}

          {(!showIntro || chapterIndex > 0) && <div className="asha-journey-session-sign" aria-label={recommendedCount ? `${recommendedCount} sesiones recomendadas` : "Plan flexible"}>
            <CalendarDays size={31} aria-hidden="true" />
            <strong>{recommendedCount ?? "✦"}</strong>
            <span>{recommendedCount ? "Sesiones de terapia" : activeTreatment ? "Plan flexible" : "Sesiones por definir"}</span>
          </div>}

          <div className="asha-journey-finish-house">
            <span>{goalReached ? "¡Meta alcanzada!" : "¡Seguimos en camino!"}</span>
          </div>

          {activeTreatment ? (
            <div className="asha-journey-legend" aria-label="Estados del camino. Las sesiones por venir son parte del proceso y no significan un fracaso.">
              <span><i className="is-completed"><Check size={13} aria-hidden="true" /></i> Sesión completada</span>
              <span><i className="is-current"><Play size={11} fill="currentColor" aria-hidden="true" /></i> Sesión actual</span>
              <span><i className="is-pending"><LockKeyhole size={11} aria-hidden="true" /></i> Por venir</span>
            </div>
          ) : (
            <div className="asha-journey-no-plan">
              <div className="asha-journey-no-plan-icon"><CalendarDays size={28} aria-hidden="true" /></div>
              <div>
                <h2>{initialAttended ? "Tu reunión inicial ya está registrada" : "Tu camino empezará con la reunión inicial"}</h2>
                <p>Después de conocer las necesidades de {patient.nombres_paciente}, el terapeuta compartirá un plan. Las sesiones aparecerán aquí cuando esté listo.</p>
                <p className="asha-journey-reassurance">Todavía no hay sesiones pendientes ni logros por completar.</p>
              </div>
            </div>
          )}

          <div className="asha-journey-actions">
            <button type="button" className="asha-journey-action-primary" onClick={() => go("padre/reportes")}>
              <BookOpen size={23} aria-hidden="true" /> Ver mis observaciones <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
          </>
          )}
      </section>
    </main>
  );
}
