import { useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/application/useAuth";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { usersService, patientsService, appointmentsService, sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { familyDate, familyTime } from "@/modules/padre/application/familyTracking";
import type { View } from "@/shared/domain/types/navigation";
import { Btn } from "./Btn";
import { CalendarDays, ClipboardList, FileText, Users, ArrowRight, RotateCw, Clock } from "lucide-react";
import { reservationStatusLabel } from '@/shared/domain/statusLabels';
import { StatusBadge } from "./StatusBadge";
import { reservationStatusTone } from "./statusTone";
import { EmptyState, Skeleton } from "./StateViews";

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
    readAllPages((offset) => sessionsService.list({ limit: 100, offset }, signal), signal)
  );
  const accounts = useRemote(
    ["accounts"],
    (signal) => readAllPages((offset) => usersService.list({ limit: 100, offset }, signal), signal),
    admin
  );
  const queries = [patients, appointments, sessions, ...(admin ? [accounts] : [])];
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
      Date.parse(a.fecha_hora_fin) > now &&
      limaDay(a.fecha_hora_inicio) === limaDay(now)
  );
  const upcoming = (appointments.data ?? [])
    .filter(
      (a) =>
        ["PENDIENTE", "CONFIRMADA"].includes(a.estado_reserva) &&
        Date.parse(a.fecha_hora_fin) > now
    )
    .sort((a, b) => Date.parse(a.fecha_hora_inicio) - Date.parse(b.fecha_hora_inicio));
  const pendingReports = (sessions.data ?? []).filter(
    (s) => s.estado_sesion === "FINALIZADA" && s.asistencia === "ASISTIO" && !s.reporte_disponible
  );
  const attendedPatients = new Set(
    (sessions.data ?? []).filter((s) => s.estado_sesion === "FINALIZADA" && s.asistencia === "ASISTIO").map((s) => s.cita.id_paciente)
  );
  const running = (sessions.data ?? []).filter((s) => s.estado_sesion === "EN_CURSO");

  return (
    <section className={`operational-dashboard ${admin ? "operational-dashboard--admin text-[#1C1135]" : "operational-dashboard--therapist text-ak-text"} p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto`}>
      {/* Hero Welcome Banner */}
      <div className={`operational-dashboard__hero rounded-3xl p-6 sm:p-8 border shadow-sm mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden ${
        admin ? "bg-white border-[#E8E5F4]" : "bg-ak-surface-card border-ak-border-subtle"
      }`}>
        <div className="max-w-xl z-10">
          <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${admin ? "text-[#1C1135]" : "text-ak-text"}`}>
            {admin
              ? "Panel de administración"
              : `¡Hola, ${user?.nombres ? `${user.nombres} ${user.apellidos || ""}` : "Especialista"}!`}
          </h1>
          <p className={`text-sm sm:text-base mt-2.5 ${admin ? "text-[#615274]" : "text-ak-text-2"}`}>
            {admin
              ? <>Hola, {user?.nombres ? `${user.nombres} ${user.apellidos || ""}` : "Administrador Sistema"}. Consulta los registros de la plataforma.</>
              : "Consulta tu agenda y las atenciones registradas."}
          </p>
          <div className="mt-6">
            {admin ? (
              <button
                onClick={reload}
                disabled={queries.some((q) => q.isFetching)}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-white font-bold text-sm shadow-md transition-all active:scale-[.98] disabled:opacity-50 cursor-pointer bg-ak-accent hover:bg-ak-accent-hover shadow-teal-950/15"
              >
                <RotateCw size={16} className={queries.some((q) => q.isFetching) ? "animate-spin" : ""} />
                Actualizar panel
              </button>
            ) : (
              <Btn
                variant="primary"
                onClick={reload}
                disabled={queries.some((q) => q.isFetching)}
                loading={queries.some((q) => q.isFetching)}
                leadingIcon={<RotateCw size={16} />}
              >
                Actualizar panel
              </Btn>
            )}
          </div>
        </div>
        <div className="hidden md:block w-64 lg:w-72 shrink-0 z-10">
          <img
            src="/illustrations/ashi-hero-v1.png"
            alt="Robot AshaKids"
            className="w-full h-auto object-contain max-h-48 drop-shadow-md"
          />
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-2xl p-5 mb-6 bg-red-50 border border-red-200 in-data-[role=terapeuta]:bg-ak-surface-card in-data-[role=terapeuta]:border-ak-danger-border">
          <p className="font-bold text-red-900 in-data-[role=terapeuta]:text-ak-danger-fg">No pudimos actualizar los registros.</p>
          <p className="mt-1 text-sm text-red-700 in-data-[role=terapeuta]:text-ak-text-2">{error.message}</p>
          <Btn onClick={reload} className="mt-3">
            Reintentar panel
          </Btn>
        </div>
      ) : pending ? (
        admin ? (
          <div className="bg-white rounded-2xl p-8 border border-[#E8E5F4] text-center my-6">
            <p className="text-sm font-bold text-[#615274]">Cargando registros del panel…</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-6" aria-busy="true">
            <Skeleton variant="block" height={100} />
            <Skeleton variant="block" height={100} />
            <Skeleton variant="block" height={100} />
          </div>
        )
      ) : (
        <div className="operational-dashboard__body">
          {/* Row 1: KPI Metrics Cards */}
          {admin ? (
            <div aria-label="Resumen de registros" className="operational-dashboard__metrics grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
              {[
                { label: "Pacientes activos", count: patients.data?.length ?? 0, icon: Users, bg: "bg-ak-accent-soft", color: "text-ak-accent" },
                { label: "Citas por comenzar hoy", count: today.length, icon: CalendarDays, bg: "bg-[#CCFBF1]", color: "text-[#0D9488]" },
                { label: "Reportes por registrar", count: pendingReports.length, icon: FileText, bg: "bg-[#FFEDD5]", color: "text-[#EA580C]" },
                { label: "Cuentas activas", count: (accounts.data ?? []).filter((a) => a.activo).length, icon: Users, bg: "bg-[#E6FFFA]", color: "text-[#00A389]" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-3xl p-6 border border-[#E8E5F4] shadow-sm flex items-center justify-between relative overflow-hidden"
                >
                  <div className="flex items-center gap-4 z-10">
                    <div className={`w-14 h-14 rounded-full ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
                      <stat.icon size={26} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#615274]">{stat.label}</p>
                      <p className="text-3xl font-black text-[#1C1135] mt-1 tabular-nums">{stat.count}</p>
                    </div>
                  </div>
                  <div className="absolute -right-3 -bottom-3 opacity-10 pointer-events-none">
                    <stat.icon size={90} className={stat.color} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div aria-label="Resumen de registros" className="operational-dashboard__metrics grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
              {[
                {
                  label: "Pacientes atendidos",
                  count: attendedPatients.size,
                  icon: Users,
                },
                {
                  label: "Citas por comenzar hoy",
                  count: today.length,
                  icon: CalendarDays,
                },
                {
                  label: "Reportes por registrar",
                  count: pendingReports.length,
                  icon: FileText,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-ak-surface-card rounded-ak-card p-5 border border-ak-border-subtle shadow-sm flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-ak-control bg-ak-accent-soft text-ak-accent-text flex items-center justify-center shrink-0">
                      <stat.icon size={22} />
                    </div>
                    <div>
                      <p className="text-ak-small font-bold text-ak-text-2">{stat.label}</p>
                      <p className="text-3xl font-black text-ak-text mt-1 tabular-nums">{stat.count}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Row 2: Quick Action Cards */}
          {admin ? (
            <div className="operational-dashboard__actions grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: "Registrar familias y cuentas", view: "admin/cuentas" as View, icon: Users, bg: "bg-ak-accent-soft", color: "text-ak-accent" },
                { label: "Pacientes", view: "admin/pacientes" as View, icon: ClipboardList, bg: "bg-[#E6FFFA]", color: "text-[#00A389]" },
                { label: "Consultar citas", view: "admin/citas" as View, icon: CalendarDays, bg: "bg-[#FFF4E5]", color: "text-[#FF8A00]" },
                { label: "Sesiones y reportes", view: "admin/sesiones" as View, icon: FileText, bg: "bg-ak-accent-soft", color: "text-ak-accent" },
              ].map((item) => (
                <button
                  key={item.view}
                  onClick={() => go(item.view)}
                  className="bg-white rounded-2xl p-4 border border-[#E8E5F4] shadow-sm hover:shadow-md hover:border-ak-accent/50 transition-all flex items-center justify-between group text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${item.bg} ${item.color} flex items-center justify-center shrink-0`}>
                      <item.icon size={20} />
                    </div>
                    <span className="text-sm font-extrabold text-[#1C1135] leading-snug">{item.label}</span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-ak-accent-soft group-hover:bg-ak-accent group-hover:text-white text-ak-accent flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight size={14} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="operational-dashboard__actions grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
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
                <button
                  key={item.view}
                  type="button"
                  onClick={() => go(item.view)}
                  className="bg-ak-surface-card rounded-2xl p-5 border border-ak-border-subtle shadow-sm hover:shadow-md hover:border-ak-select-bar transition-all flex items-center justify-between group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-ak-accent-soft text-ak-accent-text flex items-center justify-center shrink-0">
                      <item.icon size={22} />
                    </div>
                    <div>
                      <span className="text-base font-extrabold text-ak-text block">{item.label}</span>
                      <span className="text-xs text-ak-text-2 block mt-0.5">{item.desc}</span>
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-ak-accent-soft group-hover:bg-ak-accent group-hover:text-ak-on-accent text-ak-accent-text flex items-center justify-center shrink-0 transition-colors ml-2">
                    <ArrowRight size={15} />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Row 3: Workspace 2 Columns */}
          {admin ? (
            <div className="operational-dashboard__workspace grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sesión en curso */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E8E5F4] shadow-sm flex flex-col justify-between min-h-[300px]">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-ak-accent-soft text-ak-accent flex items-center justify-center">
                      <Clock size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-[#1C1135]">Sesión en curso</h2>
                      <p className="text-xs text-[#615274]">
                        {running.length ? `${running.length} en desarrollo` : "No tienes sesiones en curso."}
                      </p>
                    </div>
                  </div>
                  {running.length > 0 && (
                    <ul className="space-y-3 mt-4">
                      {running.map((s) => (
                        <li key={s.id_sesion} className="p-4 bg-[#F8F7FC] rounded-2xl border border-[#E8E5F4] flex items-center justify-between">
                          <div>
                            <p className="font-extrabold text-sm text-[#1C1135]">{s.cita.paciente_nombre}</p>
                            <p className="text-xs text-[#615274] mt-0.5">{s.cita.terapeuta_nombre}</p>
                          </div>
                          <Btn variant="outline" onClick={() => go("admin/sesiones")}>
                            Continuar atención
                          </Btn>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {running.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <img
                      src="/illustrations/calendar-in-progress.png"
                      alt="Calendario sin sesión"
                      className="w-48 h-auto object-contain mb-3 drop-shadow-sm"
                    />
                    <p className="text-xs text-[#615274] max-w-xs">
                      Cuando tengas una sesión en curso, aparecerá aquí con los detalles.
                    </p>
                  </div>
                )}
              </div>

              {/* Próximas citas */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E8E5F4] shadow-sm flex flex-col justify-between min-h-[300px]">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-[#CCFBF1] text-[#0D9488] flex items-center justify-center">
                      <CalendarDays size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-[#1C1135]">Próximas citas</h2>
                      <p className="text-xs text-[#615274]">
                        {upcoming.length ? `${upcoming.length} programadas` : "No hay próximas citas registradas."}
                      </p>
                    </div>
                  </div>
                  {upcoming.length > 0 && (
                    <ul className="space-y-3 mt-4">
                      {upcoming.slice(0, 3).map((a) => (
                        <li key={a.id_reserva} className="p-3.5 bg-[#F8F7FC] rounded-2xl border border-[#E8E5F4] flex items-center justify-between">
                          <div>
                            <p className="font-extrabold text-sm text-[#1C1135]">{a.paciente_nombre}</p>
                            <p className="text-xs text-[#615274] mt-0.5">{a.terapeuta_nombre} · {reservationStatusLabel(a.estado_reserva)}</p>
                            <p className="text-xs text-[#9E95B7]">
                              {familyDate(a.fecha_hora_inicio)} · {familyTime(a.fecha_hora_inicio)} · {a.modalidad}
                            </p>
                          </div>
                          <Btn variant="outline" onClick={() => go("admin/citas")}>
                            Ver en agenda
                          </Btn>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {upcoming.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <img
                      src="/illustrations/calendar-upcoming.png"
                      alt="Calendario próximas citas"
                      className="w-48 h-auto object-contain mb-3 drop-shadow-sm"
                    />
                    <p className="text-xs text-[#615274] max-w-xs">
                      Las próximas citas de tu agenda se mostrarán aquí.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="operational-dashboard__workspace grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sesión en curso */}
              <div className="bg-ak-surface-card rounded-3xl p-6 sm:p-7 border border-ak-border-subtle shadow-sm flex flex-col justify-between min-h-[300px]">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-ak-accent-soft text-ak-accent-text flex items-center justify-center">
                      <Clock size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-ak-text">Sesión en curso</h2>
                      <p className="text-xs text-ak-text-2">
                        {running.length ? `${running.length} en desarrollo` : "No tienes sesiones en curso."}
                      </p>
                    </div>
                  </div>
                  {running.length > 0 ? (
                    <ul className="space-y-3">
                      {running.map((s) => (
                        <li key={s.id_sesion} className="p-4 bg-ak-surface rounded-2xl border border-ak-border-subtle flex items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-extrabold text-sm text-ak-text">{s.cita.paciente_nombre}</p>
                              <StatusBadge tone="info" size="sm">En curso</StatusBadge>
                            </div>
                            <p className="text-xs text-ak-text-2 mt-0.5">{s.cita.terapeuta_nombre}</p>
                          </div>
                          <Btn variant="primary" size="sm" onClick={() => go("terapeuta/sesion")}>
                            Continuar atención
                          </Btn>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState
                      title="No tienes sesiones en curso"
                      description="Cuando inicies una sesión programada, los detalles y controles de atención aparecerán aquí."
                      illustration="/illustrations/calendar-in-progress.png"
                      compact
                    />
                  )}
                </div>
              </div>

              {/* Próximas citas */}
              <div className="bg-ak-surface-card rounded-3xl p-6 sm:p-7 border border-ak-border-subtle shadow-sm flex flex-col justify-between min-h-[300px]">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-ak-accent-soft text-ak-accent-text flex items-center justify-center">
                      <CalendarDays size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-ak-text">Próximas citas</h2>
                      <p className="text-xs text-ak-text-2">
                        {upcoming.length ? `${upcoming.length} programadas` : "No hay próximas citas registradas."}
                      </p>
                    </div>
                  </div>
                  {upcoming.length > 0 ? (
                    <ul className="space-y-3">
                      {upcoming.slice(0, 3).map((a) => {
                        const toneResult = reservationStatusTone(a.estado_reserva);
                        return (
                          <li key={a.id_reserva} className="p-3.5 bg-ak-surface rounded-2xl border border-ak-border-subtle flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-extrabold text-sm text-ak-text truncate">{a.paciente_nombre}</p>
                                <StatusBadge tone={toneResult.tone} size="sm">
                                  {toneResult.label}
                                </StatusBadge>
                              </div>
                              <p className="text-xs text-ak-text-2 mt-0.5">
                                {a.terapeuta_nombre} · {reservationStatusLabel(a.estado_reserva)}
                              </p>
                              <p className="text-xs text-ak-text-muted tabular-nums">
                                {familyDate(a.fecha_hora_inicio)} · {familyTime(a.fecha_hora_inicio)} · {a.modalidad}
                              </p>
                            </div>
                            <Btn variant="outline" size="sm" onClick={() => go("terapeuta/agenda")}>
                              Ver en agenda
                            </Btn>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <EmptyState
                      title="No hay próximas citas registradas"
                      description="Las próximas citas de tu agenda se mostrarán aquí con sus horarios y modalidad."
                      illustration="/illustrations/calendar-upcoming.png"
                      compact
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
