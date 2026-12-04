import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  HeartPulse,
  MapPin,
  RefreshCw,
  Sparkles,
  Target,
  User,
  Users,
  Video,
} from "lucide-react";
import { areaLabels } from "./planLabels";
import { IntroductionStatus } from "./IntroductionStatus";
import { useFamilyTracking } from "@/modules/padre/application/useFamilyTracking";
import { familyDate, familyTime } from "@/modules/padre/application/familyTracking";
import { Ashi } from "@/shared/presentation/components/illustrations/Ashi";
import { PublicIllustration } from "@/shared/presentation/components/illustrations/PublicIllustration";
import type { View } from "@/shared/domain/types/navigation";
import { reservationStatusLabel } from "@/shared/domain/statusLabels";
import { Btn } from "./Btn";
import { Crd } from "./Crd";
import { PageHeader } from "./PageHeader";
import { PageShell } from "./PageShell";
import { dotPatternStyle, History, Milestones, PlanNarrative, ReadError, ReportSummary } from "./FamilyTrackingSections";

const tabs = ["Resumen", "Planes", "Sesiones", "Reportes"] as const;

function formatPlanMonth(dateStr?: string | null) {
  if (!dateStr) return "Sin fecha";
  const parsed = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "America/Lima" }).format(parsed);
}

export function FamilyTrackingPanel({
  mode,
  go,
  familyName = "Familia",
  embedded = false,
}: {
  mode: "home" | "journey";
  go: (view: View) => void;
  familyName?: string;
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const data = useFamilyTracking();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Resumen");
  const { patient, summary } = data;
  const activeTreatment = data.treatments.find((t) => t.estado_tratamiento === "ACTIVO");
  const totalRec = activeTreatment?.sesiones_recomendadas;
  const attendedCount = summary
    ? activeTreatment
      ? summary.attended.filter((session) => session.cita.id_tratamiento === activeTreatment.id_tratamiento).length
      : summary.attended.length
    : 0;
  const clinicalProgress =
    totalRec != null && totalRec > 0
      ? `${attendedCount} de ${totalRec} sesiones`
      : attendedCount > 0
        ? `${attendedCount} realizadas`
        : "Sin medición";

  const metrics = summary
    ? [
        { label: "Sesiones realizadas", value: summary.attended.length, icon: CalendarDays, tone: "text-violet-700 bg-violet-100" },
        { label: "Este mes", value: summary.thisMonth, icon: HeartPulse, tone: "text-teal-700 bg-teal-100" },
        { label: "Reportes disponibles", value: summary.reportSessions.length, icon: FileText, tone: "text-orange-700 bg-orange-100" },
        { label: "Progreso clínico", value: clinicalProgress, icon: Target, tone: "text-teal-700 bg-teal-100" },
      ]
    : [];

  const refreshAction = (
    <Btn variant="outline" size="sm" disabled={data.refreshing} onClick={data.retry}>
      <RefreshCw size={15} aria-hidden="true" className={data.refreshing ? "animate-spin" : ""} /> Actualizar
    </Btn>
  );

  const content = (
    <div className={`family-panel ${mode === "journey" ? "family-journey" : ""} space-y-4`}>
      {embedded ? (
        <div className="flex items-center gap-3">
          <PublicIllustration
            src="/illustrations/family-ashi-wave-v88.png"
            alt=""
            width={44}
            height={48}
            className="h-12 w-11 shrink-0 object-contain"
          />
          <div className="min-w-0 flex-1">
            <PageHeader
              title="Para mi familia"
              description="El acompañamiento de tu familia, en un solo lugar."
              actions={refreshAction}
            />
          </div>
        </div>
      ) : (
        <PageHeader
          eyebrow={mode === "home" ? "Centro familiar" : "Seguimiento familiar"}
          title={mode === "home" ? "Centro familiar" : "Mi camino ASHA"}
          description={
            mode === "home"
              ? `Hola, ${familyName}. Consulta las citas y el seguimiento de tu familia.`
              : "Acompaña cada paso del desarrollo de tu hijo con información clara y cercana."
          }
          actions={refreshAction}
        />
      )}

      {!embedded && !!data.children.length && (
        <div className="family-child-picker asha-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-100 text-violet-700" aria-hidden="true">
              <User size={20} />
            </span>
            <div>
              <p className="text-xs font-bold text-violet-700">Perfil que estás viendo</p>
              <p className="text-sm text-ink-2">Selecciona un hijo para ver su recorrido.</p>
            </div>
          </div>
          <label className="block text-sm font-extrabold text-ink sm:min-w-64">
            Hijo o hija
            <select
              aria-label="Hijo o hija"
              value={patient?.id_paciente ?? ""}
              onChange={(e) => data.selectPatient(Number(e.target.value))}
              className="mt-1.5 block min-h-11 w-full rounded-2xl border-2 border-line bg-surface px-4 py-3 text-base font-bold text-ink outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            >
              {data.children.map((p) => (
                <option key={p.id_paciente} value={p.id_paciente}>
                  {p.nombres_paciente} {p.apellidos_paciente}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {data.error ? (
        <ReadError error={data.error} retry={data.retry} />
      ) : data.pending ? (
        <p role="status" className="py-6 text-ink-2">Cargando seguimiento…</p>
      ) : !patient || !summary ? (
        <Crd className="p-6 space-y-3">
          <Users size={28} className="text-violet-700" aria-hidden="true" />
          <h2 className="font-display font-semibold text-lg text-ink">Aún no tienes hijos registrados</h2>
          <p className="text-ink-2">Añade un perfil para consultar sus tratamientos, citas y reportes.</p>
          <Btn variant="cta" onClick={() => go("padre/config")}>Gestionar hijos</Btn>
        </Crd>
      ) : (
        <>
          {!embedded && (
            <section
              className="family-summary relative isolate overflow-hidden rounded-[32px] bg-violet-900 p-6 text-white sm:p-8"
            >
              <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-36 left-1/3 -z-10 h-72 w-72 rounded-full bg-orange-300/10" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-violet-100">Perfil activo</span>
                    {data.treatments.some((t) => t.estado_tratamiento === "ACTIVO") && (
                      <span className="rounded-full bg-ok-soft/20 px-3 py-1 text-xs font-black text-ok-soft">Plan en curso</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-white/15 text-3xl">
                      {patient.nombres_paciente.charAt(0)}{patient.apellidos_paciente.charAt(0)}
                    </span>
                    <div>
                      <h2 className="font-display break-words text-2xl font-semibold sm:text-3xl">{patient.nombres_paciente} {patient.apellidos_paciente}</h2>
                      <p className="mt-1 text-sm font-semibold text-violet-100">Información guardada por tu equipo de AshaKids.</p>
                    </div>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Btn variant="cta" size="lg" onClick={() => (mode === "home" ? navigate("/padre?section=journey") : go("padre/agenda"))}>
                      {mode === "home" ? "Ver Mi camino ASHA" : "Ir a agenda"}<ArrowRight size={16} />
                    </Btn>
                    <Btn variant="outline" size="lg" className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20" onClick={() => go("padre/config")}>
                      Gestionar hijos
                    </Btn>
                  </div>
                </div>
                <div className="hidden shrink-0 lg:block"><Ashi size={124} mood="happy" /></div>
              </div>
            </section>
          )}

          <IntroductionStatus key={patient.id_paciente} patientId={patient.id_paciente} />

          {mode === "home" && data.treatments.some((t) => t.estado_tratamiento === "ACTIVO" && t.id_sesion_origen) && (
            <section className="family-plan space-y-3">
              <h2 className="font-display text-xl font-semibold text-violet-800">Plan vigente</h2>
              {data.treatments.filter((t) => t.estado_tratamiento === "ACTIVO" && t.id_sesion_origen).map((t) => (
                <Crd key={t.id_tratamiento} className="text-ink-2 space-y-3 p-5 sm:p-6">
                  <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 px-4 py-3.5">
                    <p className="font-extrabold text-ink">{t.nombre_tratamiento} · {t.terapeuta_nombre}</p>
                    <p className="text-sm text-ink-2 mt-1">
                      {t.area && areaLabels[t.area]} · {t.sesiones_recomendadas ? `${t.sesiones_recomendadas} sesiones recomendadas` : "Sesiones según evolución"} · Mes: {formatPlanMonth(t.fecha_inicio)}
                    </p>
                  </div>
                  {!!t.mundos_asignados?.length && (
                    <div className="p-3.5 bg-warn-soft rounded-2xl border-2 border-warn/30">
                      <p className="text-xs font-black text-warn-ink mb-0.5">Mundos asignados en este plan:</p>
                      <p className="text-xs font-bold text-warn-ink">{t.mundos_asignados.map((w) => areaLabels[w]).join(", ")}</p>
                    </div>
                  )}
                  <Btn variant="cta" onClick={() => go("mundo-asha")}>
                    <Sparkles size={16} aria-hidden="true" /> Practicar en Mundo ASHA
                  </Btn>
                </Crd>
              ))}
            </section>
          )}

          {!embedded && (
            <dl aria-label="Registros del hijo seleccionado" className="family-stats grid grid-cols-2 gap-3 lg:grid-cols-4">
              {metrics.map((s) => {
                const Icon = s.icon;
                return (
                  <Crd key={s.label} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`grid h-10 w-10 place-items-center rounded-2xl ${s.tone}`}><Icon size={18} aria-hidden="true" /></span>
                      <span className="text-xs font-black text-ink-3">ASHA</span>
                    </div>
                    <dd className={`font-display mt-4 break-words font-semibold ${typeof s.value === "number" ? "text-2xl" : "text-base"} text-ink`}>{s.value}</dd>
                    <dt className="mt-1 text-xs font-bold text-ink-2">{s.label}</dt>
                  </Crd>
                );
              })}
            </dl>
          )}

          {mode === "journey" && (
            <div role="group" aria-label="Secciones del seguimiento" className="asha-card flex flex-wrap items-center gap-1.5 p-1.5">
              <span className="hidden px-3 text-xs font-bold text-ink-3 lg:block">Explora tu seguimiento</span>
              {tabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                  className={`min-h-11 rounded-2xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 ${
                    tab === t ? "bg-violet-600 text-white asha-press asha-press-violet" : "text-ink-2 hover:bg-violet-50 hover:text-violet-800"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {(mode === "home" || tab === "Resumen") && (
            <>
              {!embedded && <Milestones summary={summary} />}
              <div className="family-workspace grid lg:grid-cols-2 gap-4 items-start">
                <Crd className="relative overflow-hidden p-4 sm:p-5 space-y-3">
                  <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-14 w-18 opacity-45" style={dotPatternStyle} />
                  <div className="relative">
                    <h2 className="font-display text-lg font-semibold text-violet-800 tracking-tight">Próxima cita o sesión en curso</h2>
                    <p className="text-xs font-semibold text-ink-2">Detalle de tu próximo encuentro programado.</p>
                  </div>
                  {summary.next ? (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-violet-800"><User size={13} aria-hidden="true" /> Especialista</p>
                        <p className="mt-0.5 text-sm font-extrabold text-ink break-words">{summary.next.terapeuta_nombre}</p>
                      </div>
                      <div className="rounded-2xl border-2 border-violet-200 bg-violet-50 px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-violet-800"><CheckCircle2 size={13} aria-hidden="true" /> Estado de cita</p>
                        <p className="mt-0.5 text-sm font-bold text-ink-2">{reservationStatusLabel(summary.next.estado_reserva)}</p>
                      </div>
                      <div className="sm:col-span-2 rounded-2xl border-2 border-violet-200 bg-violet-50 px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-violet-800"><Clock size={13} aria-hidden="true" /> Fecha y modalidad</p>
                        <p className="mt-0.5 text-sm font-bold text-ink flex flex-wrap items-center gap-2">
                          <span>{familyDate(summary.next.fecha_hora_inicio)} · {familyTime(summary.next.fecha_hora_inicio)}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-violet-200 px-2.5 py-0.5 text-xs font-extrabold text-violet-800">
                            {summary.next.modalidad === "VIRTUAL" ? <Video size={12} aria-hidden="true" /> : <MapPin size={12} aria-hidden="true" />}
                            {summary.next.modalidad === "VIRTUAL" ? "Virtual" : "Presencial"}
                          </span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-surface-2 p-3.5 text-sm font-medium text-ink-2">
                      No hay próximas citas ni sesiones en curso para este hijo.
                    </div>
                  )}
                  <Btn variant="cta" size="sm" onClick={() => go("padre/agenda")}>
                    <CalendarDays size={15} aria-hidden="true" />
                    {summary.next ? "Consultar o reprogramar en agenda" : "Ir a agenda para agendar"}
                  </Btn>
                </Crd>

                <Crd className="p-4 sm:p-5">
                  <ReportSummary data={data} />
                  <Btn variant="cta" size="sm" className="mt-3.5" onClick={() => go("padre/reportes")}>
                    <FileText size={15} aria-hidden="true" /> Ver reportes de la familia
                  </Btn>
                </Crd>
              </div>
            </>
          )}

          {mode === "journey" && tab === "Planes" && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-violet-800 tracking-tight">Planes de trabajo</h2>
                {data.treatments.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-3 py-1 text-xs font-extrabold text-violet-800">
                    {data.treatments.length} {data.treatments.length === 1 ? "plan" : "planes"}
                  </span>
                )}
              </div>
              {!data.treatments.length && (
                <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-surface p-6 text-sm font-medium text-ink-2">
                  Todavía no hay un plan publicado para este hijo. Primero completa su introducción.
                </div>
              )}
              <div className="space-y-4">
                {data.treatments.map((t) => (
                  <Crd key={t.id_tratamiento} className="relative overflow-hidden p-5 sm:p-6 space-y-4">
                    <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-14 w-20 opacity-45" style={dotPatternStyle} />
                    <div className="relative flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-violet-800 break-words">{t.nombre_tratamiento}</h3>
                        <p className="mt-0.5 text-sm font-semibold text-ink-2 break-words">{t.terapeuta_nombre} · {t.estado_tratamiento}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${t.estado_tratamiento === "ACTIVO" ? "bg-ok-soft text-ok-ink border border-ok/25" : "bg-violet-50 text-violet-800 border border-violet-200"}`}>
                        {t.estado_tratamiento}
                      </span>
                    </div>
                    {t.descripcion && <PlanNarrative description={t.descripcion} />}
                    <div className="flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2">
                        <Target size={13} className="text-violet-600" aria-hidden="true" />
                        {t.area ? areaLabels[t.area] : "Plan anterior al nuevo flujo"} · Mes: {formatPlanMonth(t.fecha_inicio)}{t.id_sesion_origen ? ` · Origen: sesión #${t.id_sesion_origen}` : ""}
                      </span>
                      {t.sesiones_recomendadas != null && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2">
                          <CalendarDays size={13} className="text-violet-600" aria-hidden="true" />
                          Sesiones recomendadas: {t.sesiones_recomendadas}
                        </span>
                      )}
                      {!!t.mundos_asignados?.length && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/30 bg-warn-soft px-3 py-1 text-xs font-bold text-warn-ink">
                          <Sparkles size={13} className="text-warn-ink" aria-hidden="true" />
                          Mundos: {t.mundos_asignados.map((w) => areaLabels[w]).join(", ")}
                        </span>
                      )}
                    </div>
                    {!!t.mundos_asignados?.length && (
                      <div>
                        <Btn variant="cta" onClick={() => go("mundo-asha")}>
                          <Sparkles size={15} aria-hidden="true" /> Practicar en Mundo ASHA
                        </Btn>
                      </div>
                    )}
                  </Crd>
                ))}
              </div>
            </section>
          )}

          {mode === "journey" && (tab === "Sesiones" || tab === "Reportes") && (
            <History key={`${patient.id_paciente}:${tab}`} data={data} reportsOnly={tab === "Reportes"} />
          )}

          <aside className="border-t border-line pt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-2">
              El número de sesiones y el avance del juego no miden mejoría clínica · Las recomendaciones para casa están en el reporte · Mundo ASHA ofrece niveles de demostración.
            </p>
            <Btn variant="cta" size="sm" onClick={() => go("mundo-asha")}>Explorar demostración</Btn>
          </aside>
        </>
      )}
    </div>
  );

  return embedded ? content : <PageShell>{content}</PageShell>;
}
