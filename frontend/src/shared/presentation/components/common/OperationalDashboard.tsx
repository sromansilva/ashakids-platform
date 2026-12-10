import { useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/application/useAuth";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { usersService, patientsService, appointmentsService, sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { familyDate, familyTime } from "@/modules/padre/application/familyTracking";
import type { View } from "@/shared/domain/types/navigation";
import { Btn } from "./Btn";
import { Crd } from "./Crd";
import { PageHeader } from "./PageHeader";
import { PageShell } from "./PageShell";
import { StateView } from "./StateView";
import { CalendarDays, ClipboardList, FileText, Users, ArrowRight, RotateCw, Clock } from "lucide-react";
import { reservationStatusLabel } from '@/shared/domain/statusLabels';

const limaDay = (date: string | number) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));

export function OperationalDashboard({ go, mode }: { go: (view: View) => void; mode: "admin" | "terapeuta" }) {
  const { user } = useAuth();
  const admin = mode === "admin";
  const patients = useRemote(["dashboard-patients"], (signal) =>
    readAllPages((offset) => patientsService.list({ activo: true, limit: 100, offset }, signal), signal)
  );
  const appointments = useRemote(["appointments"], (signal) =>
    readAllPages((offset) => appointmentsService.list({ limit: 100, offset }, signal), signal)
  );
  const sessions = useRemote(["sessions"], (signal) =>
    readAllPages((offset) => sessionsService.list({ limit: 100, offset }, signal), signal),
    !admin
  );
  const adminReports = useRemote(["admin-clinical-reports-dashboard"], (signal) =>
    readAllPages((offset) => sessionsService.adminReports({ limit: 100, offset }, signal), signal),
    admin
  );
  const accounts = useRemote(
    ["accounts"],
    (signal) => readAllPages((offset) => usersService.list({ limit: 100, offset }, signal), signal),
    admin
  );
  const queries = [patients, appointments, admin ? adminReports : sessions, ...(admin ? [accounts] : [])];
  const error = queries.find((query) => query.error)?.error;
  const pending = queries.some((query) => query.isPending);
  const reload = () => {
    queries.forEach((query) => {
      void query.refetch();
    });
  };
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const today = (appointments.data ?? []).filter(
    (a) =>
      ["PENDIENTE", "CONFIRMADA"].includes(a.estado_reserva) &&
      Date.parse(a.fecha_hora_inicio) > now &&
      Date.parse(a.fecha_hora_fin) > now &&
      limaDay(a.fecha_hora_inicio) === limaDay(now)
  );
  const upcoming = (appointments.data ?? [])
    .filter(
      (a) =>
        ["PENDIENTE", "CONFIRMADA"].includes(a.estado_reserva) &&
        Date.parse(a.fecha_hora_inicio) > now &&
        Date.parse(a.fecha_hora_fin) > now
    )
    .sort((a, b) => Date.parse(a.fecha_hora_inicio) - Date.parse(b.fecha_hora_inicio));
  const pendingReports = (sessions.data ?? []).filter(
    (s) => s.estado_sesion === "FINALIZADA" && s.asistencia === "ASISTIO" && !s.reporte_disponible
  );
  const savedReports = adminReports.data?.length ?? 0;
  const attendedPatients = new Set(
    (sessions.data ?? []).filter((s) => s.estado_sesion === "FINALIZADA" && s.asistencia === "ASISTIO").map((s) => s.cita.id_paciente)
  );
  const running = (sessions.data ?? []).filter((s) => s.estado_sesion === "EN_CURSO");

  return (
    <section className={`operational-dashboard ${admin ? "operational-dashboard--admin" : "operational-dashboard--therapist"} text-ink`}>
      <PageShell>
        <PageHeader
          title={
            admin
              ? "Panel de administración"
              : `¡Hola, ${user?.nombres ? `${user.nombres} ${user.apellidos || ""}` : "Especialista"}!`
          }
          description={
            admin
              ? `Hola, ${user?.nombres ? `${user.nombres} ${user.apellidos || ""}` : "Administrador Sistema"}. Consulta los registros de la plataforma.`
              : "Consulta tu agenda y las atenciones registradas."
          }
          actions={
            <Btn
              onClick={reload}
              disabled={queries.some((q) => q.isFetching)}
              variant={admin ? "primary" : "cta"}
              size="sm"
            >
              <RotateCw size={15} className={queries.some((q) => q.isFetching) ? "animate-spin" : ""} />
              Actualizar panel
            </Btn>
          }
        />

      {error ? (
        <StateView
          variant="error"
          message="No pudimos actualizar los registros."
          onRetry={reload}
        />
      ) : pending ? (
        <StateView variant="loading" text="Cargando registros del panel…" />
      ) : (
        <div className="operational-dashboard__body space-y-5">
          {/* Row 1: KPI Metrics Cards */}
          <div aria-label="Resumen de registros" className={`operational-dashboard__metrics grid grid-cols-1 gap-4 sm:grid-cols-2 ${admin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {[
              {
                label: admin ? "Pacientes activos" : "Pacientes atendidos",
                count: admin ? (patients.data?.length ?? 0) : attendedPatients.size,
                icon: Users,
                tone: "violet" as const,
                bg: "bg-violet-100",
                color: "text-violet-600",
                countColor: "text-violet-800",
              },
              {
                label: "Citas por comenzar hoy",
                count: today.length,
                icon: CalendarDays,
                tone: "teal" as const,
                bg: "bg-teal-100",
                color: "text-teal-700",
                countColor: "text-teal-800",
              },
              {
                label: admin ? "Reportes guardados" : "Reportes por registrar",
                count: admin ? savedReports : pendingReports.length,
                icon: FileText,
                tone: "orange" as const,
                bg: "bg-orange-100",
                color: "text-orange-600",
                countColor: "text-orange-800",
              },
              ...(admin
                ? [
                    {
                      label: "Cuentas activas",
                      count: (accounts.data ?? []).filter((a) => a.activo).length,
                      icon: Users,
                      tone: "teal" as const,
                      bg: "bg-teal-100",
                      color: "text-teal-700",
                      countColor: "text-teal-800",
                    },
                  ]
                : []),
            ].map((stat) => (
              <Crd
                key={stat.label}
                tone={stat.tone}
                className="relative flex items-center justify-between overflow-hidden p-4"
              >
                <div className="z-10 flex items-center gap-3.5">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${stat.bg} ${stat.color}`}>
                    <stat.icon size={22} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink-2">{stat.label}</p>
                    <p className={`mt-0.5 font-display text-2xl font-semibold tabular-nums ${stat.countColor}`}>{stat.count}</p>
                  </div>
                </div>
                <div className="pointer-events-none absolute -right-2 -bottom-2 opacity-10">
                  <stat.icon size={72} className={stat.color} />
                </div>
              </Crd>
            ))}
          </div>

          {/* Row 2: Quick Action Cards */}
          {admin ? (
            <div className="operational-dashboard__actions grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Registrar familias y cuentas", view: "admin/cuentas" as View, icon: Users, bg: "bg-violet-50", color: "text-violet-600" },
                { label: "Pacientes", view: "admin/pacientes" as View, icon: ClipboardList, bg: "bg-teal-50", color: "text-teal-700" },
                { label: "Consultar citas", view: "admin/citas" as View, icon: CalendarDays, bg: "bg-orange-50", color: "text-orange-600" },
                { label: "Reportes clínicos", view: "admin/sesiones" as View, icon: FileText, bg: "bg-violet-50", color: "text-violet-600" },
              ].map((item) => (
                <Btn
                  key={item.view}
                  variant="outline"
                  onClick={() => go(item.view)}
                  className="group h-auto w-full justify-between p-3.5 text-left"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.bg} ${item.color}`}>
                      <item.icon size={19} />
                    </div>
                    <span className="text-sm font-extrabold leading-snug text-ink">{item.label}</span>
                  </div>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600 transition-colors group-hover:bg-violet-600 group-hover:text-white">
                    <ArrowRight size={14} />
                  </div>
                </Btn>
              ))}
            </div>
          ) : (
            <div className="operational-dashboard__actions grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: "Ver pacientes",
                  desc: "Gestiona la información de tus pacientes.",
                  view: "terapeuta/pacientes" as View,
                  icon: Users,
                },
                {
                  label: "Consultar agenda",
                  desc: "Revisa tus citas y sesiones programadas.",
                  view: "terapeuta/agenda" as View,
                  icon: CalendarDays,
                },
                {
                  label: "Ver reportes",
                  desc: "Registra y consulta reportes de atención.",
                  view: "terapeuta/reportes" as View,
                  icon: FileText,
                },
              ].map((item) => (
                <Btn
                  key={item.view}
                  variant="outline"
                  onClick={() => go(item.view)}
                  className="group h-auto w-full justify-between p-4 text-left"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
                      <item.icon size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-ink">{item.label}</span>
                      <span className="mt-0.5 block text-xs font-medium leading-snug text-ink-2">{item.desc}</span>
                    </div>
                  </div>
                  <div className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 transition-colors group-hover:bg-violet-600 group-hover:text-white">
                    <ArrowRight size={14} />
                  </div>
                </Btn>
              ))}
            </div>
          )}

          {/* Row 3: Workspace 2 Columns */}
          <div className="operational-dashboard__workspace grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Sesión en curso */}
            <Crd className="flex flex-col justify-between p-5">
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
                    <Clock size={18} />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink">{admin ? "Reportes clínicos" : "Sesión en curso"}</h2>
                    <p className="text-xs text-ink-2">
                      {admin
                        ? `${savedReports} reportes guardados para consulta`
                        : running.length ? `${running.length} en desarrollo` : "No tienes sesiones en curso."}
                    </p>
                  </div>
                </div>
                {admin ? (
                  <div className="flex flex-col items-center justify-center py-4 text-center">
                    <FileText size={34} className="mb-2 text-violet-600" aria-hidden="true" />
                    <p className="max-w-xs text-xs text-ink-2">Consulta aquí los reportes clínicos guardados.</p>
                    <Btn size="sm" variant="outline" className="mt-3" onClick={() => go("admin/sesiones")}>
                      Ver reportes
                    </Btn>
                  </div>
                ) : running.length > 0 && (
                  <ul className="space-y-2.5">
                    {running.map((s) => (
                      <li key={s.id_sesion} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink">{s.cita.paciente_nombre}</p>
                          <p className="truncate text-xs text-ink-2">{s.cita.terapeuta_nombre}</p>
                        </div>
                        <Btn size="sm" variant="outline" onClick={() => go(admin ? "admin/sesiones" : "terapeuta/pacientes")}>
                          Continuar atención
                        </Btn>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
                {!admin && running.length === 0 && (
                <div className="flex flex-col items-center justify-center py-4 text-center">
                  <img
                    src="/illustrations/calendar-in-progress.png"
                    alt="Calendario sin sesión"
                    className="mb-2 h-auto w-36 select-none object-contain"
                  />
                  <p className="max-w-xs text-xs text-ink-2">
                    Cuando tengas una sesión en curso, aparecerá aquí con los detalles.
                  </p>
                </div>
              )}
            </Crd>

            {/* Próximas citas */}
            <Crd className="flex flex-col justify-between p-5">
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                    <CalendarDays size={18} />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink">Próximas citas</h2>
                    <p className="text-xs text-ink-2">
                      {upcoming.length ? `${upcoming.length} programadas` : "No hay próximas citas registradas."}
                    </p>
                  </div>
                </div>
                {upcoming.length > 0 && (
                  <ul className="space-y-2.5">
                    {upcoming.slice(0, 3).map((a) => (
                      <li key={a.id_reserva} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink">{a.paciente_nombre}</p>
                          <p className="truncate text-xs text-ink-2">{a.terapeuta_nombre} · {reservationStatusLabel(a.estado_reserva)}</p>
                          <p className="truncate text-xs text-ink-3">
                            {familyDate(a.fecha_hora_inicio)} · {familyTime(a.fecha_hora_inicio)} · {a.modalidad}
                          </p>
                        </div>
                        <Btn size="sm" variant="outline" onClick={() => go(admin ? "admin/citas" : "terapeuta/agenda")}>
                          Ver en agenda
                        </Btn>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {upcoming.length === 0 && (
                <div className="flex flex-col items-center justify-center py-4 text-center">
                  <div className="mb-2 h-[84px] w-36 overflow-hidden">
                    <img
                      src="/illustrations/calendar-upcoming.png"
                      alt="Calendario próximas citas"
                      className="h-full w-full select-none object-cover object-bottom"
                    />
                  </div>
                  <p className="max-w-xs text-xs text-ink-2">
                    Las próximas citas de tu agenda se mostrarán aquí.
                  </p>
                </div>
              )}
            </Crd>
          </div>
        </div>
      )}
      </PageShell>
    </section>
  );
}
