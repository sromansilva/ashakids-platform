import { useEffect, useState } from "react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import type { View } from "@/shared/domain/types/navigation";
import type { Appointment } from "@/modules/clinica/domain/clinical";
import { agendaService, appointmentsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useAppointments } from "@/shared/application/hooks/useAppointments";
import { useRemote, useWrite } from "@/shared/application/hooks/useRemoteData";
import { useRoleProfile } from "@/shared/application/hooks/useRoleProfile";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { ErrorState, EmptyState, Skeleton } from "@/shared/presentation/components/common/StateViews";
import { StatusBadge } from "@/shared/presentation/components/common/StatusBadge";
import { reservationStatusTone } from "@/shared/presentation/components/common/statusTone";
import { TabPanel, Tabs } from "@/shared/presentation/components/common/Tabs";
import { AgendaDayList } from "./agenda/AgendaDayList";
import { AgendaWeekGrid } from "./agenda/AgendaWeekGrid";
import { AppointmentSheet } from "./agenda/AppointmentSheet";
import { formatAgendaPeriod, getAppointmentDateKey, getDateKey, getWeekDays } from "./agenda/agendaLayout";

type AgendaView = "dia" | "semana";
type AppointmentUpdate = { id: number; state: "CONFIRMADA" | "CANCELADA" };

function statusFor(status: AppointmentRequest["status"]) {
  const backendStatus: Record<AppointmentRequest["status"], string> = {
    "por confirmar": "PENDIENTE",
    confirmada: "CONFIRMADA",
    cancelada: "CANCELADA",
    rechazada: "CANCELADA",
    completada: "COMPLETADA",
  };
  return reservationStatusTone(backendStatus[status]);
}

function fullDate(date: Date): string {
  const value = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  return value.charAt(0).toLocaleUpperCase("es-CO") + value.slice(1);
}

function selectedDayLabels(date: Date) {
  const weekday = new Intl.DateTimeFormat("es-CO", { weekday: "long" }).format(date).toLocaleLowerCase("es-CO");
  const month = new Intl.DateTimeFormat("es-CO", { month: "long" }).format(date).toLocaleLowerCase("es-CO");
  const day = String(date.getDate());
  return {
    visible: "Ver " + weekday + " " + day,
    ariaLabel: "Ver la agenda del " + weekday + " " + day + " de " + month,
  };
}

export function TerapeutaAgenda({
  go,
}: {
  go: (view: View) => void;
  requests?: AppointmentRequest[];
  onRequestUpdate?: (id: number, status: "confirmada" | "rechazada") => void;
}) {
  const { query, appointments } = useAppointments();
  const profile = useRoleProfile();
  const therapistId = profile.data && "perfil_terapeuta" in profile.data
    ? profile.data.perfil_terapeuta?.id_terapeuta
    : undefined;
  const availabilityQuery = useRemote(
    ["availability", therapistId],
    (signal) => agendaService.availability(therapistId!, signal),
    Boolean(therapistId),
  );

  const [agView, setAgView] = useState<AgendaView>("semana");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [now, setNow] = useState(() => new Date());
  const [requestNotice, setRequestNotice] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentRequest | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const update = useWrite(
    ({ id, state }: AppointmentUpdate) => appointmentsService.state(id, state),
    () => {
      setRequestNotice("Estado actualizado en el servidor.");
      void query.refetch();
      setSelectedAppointment(null);
    },
  );

  const pendingRequests = appointments.filter((appointment) => appointment.status === "por confirmar");
  const confirmedAppointments = appointments.filter((appointment) =>
    appointment.status === "confirmada" || appointment.status === "completada",
  );
  const weekDays = getWeekDays(selectedDate);
  const weekKeys = new Set(weekDays.map(getDateKey));
  const weekAppointments = confirmedAppointments.filter((appointment) => {
    const dateKey = getAppointmentDateKey(appointment.date);
    return dateKey !== null && weekKeys.has(dateKey);
  });
  const dayAppointments = confirmedAppointments.filter((appointment) => {
    return getAppointmentDateKey(appointment.date) === getDateKey(selectedDate);
  });
  const visibleAppointments = agView === "semana" ? weekAppointments : dayAppointments;
  const rawAppointments: Appointment[] = query.data ?? [];
  const selectedRawAppointment = rawAppointments.find((appointment) => appointment.id_reserva === selectedAppointment?.id);
  const canCancel = Boolean(
    selectedRawAppointment &&
    ["PENDIENTE", "CONFIRMADA"].includes(selectedRawAppointment.estado_reserva) &&
    !selectedRawAppointment.id_sesion,
  );
  const weekLabel = agView === "semana" ? formatAgendaPeriod(weekDays) : fullDate(selectedDate);
  const loading = query.isPending || profile.isPending || (Boolean(therapistId) && availabilityQuery.isPending);
  const error = query.error || profile.error || (therapistId ? availabilityQuery.error : null);
  const retrying = query.isFetching || profile.isFetching || availabilityQuery.isFetching;

  function retryAgenda() {
    void query.refetch();
    void profile.refetch();
    if (therapistId) void availabilityQuery.refetch();
  }

  function navigate(direction: -1 | 1) {
    setSelectedDate((date) => {
      const next = new Date(date);
      next.setDate(date.getDate() + direction * (agView === "semana" ? 7 : 1));
      return next;
    });
  }

  function requestState(appointment: AppointmentRequest, state: "CONFIRMADA" | "CANCELADA") {
    void update.submit({ id: appointment.id, state });
  }

  const calendarControls = (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1 rounded-ak-control border border-ak-border-subtle bg-ak-surface-card p-1">
        <Btn
          iconOnly
          variant="ghost"
          size="md"
          className="!h-11 !w-11"
          aria-label={agView === "semana" ? "Semana anterior" : "Día anterior"}
          leadingIcon={<ChevronLeft size={18} />}
          onClick={() => navigate(-1)}
        />
        <Btn variant="outline" size="md" className="min-h-11" onClick={() => setSelectedDate(new Date())}>Hoy</Btn>
        <Btn
          iconOnly
          variant="ghost"
          size="md"
          className="!h-11 !w-11"
          aria-label={agView === "semana" ? "Semana siguiente" : "Día siguiente"}
          leadingIcon={<ChevronRight size={18} />}
          onClick={() => navigate(1)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {agView === "semana" && (
          <Btn
            variant="outline"
            size="md"
            className="min-h-11"
            aria-label={selectedDayLabels(selectedDate).ariaLabel}
            onClick={() => setAgView("dia")}
          >
            {selectedDayLabels(selectedDate).visible}
          </Btn>
        )}
        <Btn
          variant="outline"
          size="md"
          className="min-h-11"
          leadingIcon={<Clock3 size={16} />}
          onClick={() => go("terapeuta/config")}
        >
          Horarios
        </Btn>
      </div>
    </div>
  );

  if (loading) {
    return (
      <main data-role="terapeuta" aria-busy="true" className="min-w-0 space-y-4 px-4 py-4 text-ak-text sm:px-6 sm:py-5 xl:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton width="120px" />
            <Skeleton width="240px" />
          </div>
          <Skeleton variant="block" width="320px" height="44px" />
        </header>
        <Skeleton variant="block" height="620px" />
      </main>
    );
  }

  if (error) {
    return (
      <main data-role="terapeuta" className="min-w-0 space-y-4 px-4 py-4 text-ak-text sm:px-6 sm:py-5 xl:px-8">
        <h1 className="text-ak-display">Agenda</h1>
        <ErrorState
          title="No se pudo cargar la agenda"
          description="No se pudieron consultar las citas o los horarios publicados. Reintenta para revisar la semana."
          onRetry={retryAgenda}
          retrying={retrying}
        />
      </main>
    );
  }

  return (
    <main data-role="terapeuta" className="min-w-0 max-w-full space-y-5 overflow-x-hidden px-4 py-4 text-ak-text sm:px-6 sm:py-5 xl:px-8">
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-x-5 gap-y-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-ak-small text-ak-text-2">
            <Clock3 size={14} aria-hidden="true" />
            Hora local
          </p>
          <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-ak-display text-ak-text">Agenda</h1>
            <p className="text-ak-body font-bold text-ak-text-2">{weekLabel}</p>
            <span className="inline-flex items-center gap-1.5 rounded-ak-pill border border-ak-border-subtle bg-ak-surface-card px-3 py-1 text-ak-small tabular-nums text-ak-text-2">
              <CalendarDays size={14} aria-hidden="true" />
              {visibleAppointments.length === 1 ? "1 cita" : visibleAppointments.length + " citas"}
            </span>
          </div>
        </div>
      </header>

      {requestNotice && <p role="status" className="rounded-ak-control border border-ak-success-border bg-ak-success-bg px-4 py-3 text-ak-small text-ak-success-fg">{requestNotice}</p>}
      {update.error && (
        <p role="alert" className="rounded-ak-control border border-ak-danger-border bg-ak-danger-bg px-4 py-3 text-ak-small text-ak-danger-fg">
          No se pudo actualizar el estado. Vuelve a intentarlo desde la cita.
        </p>
      )}

      {pendingRequests.length > 0 && (
        <section aria-labelledby="pending-appointments-title" className="space-y-3 rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="pending-appointments-title" className="text-ak-title">Citas pendientes del flujo anterior</h2>
              <p className="mt-1 text-ak-small text-ak-text-2">Revisa estas solicitudes. Las reservas nuevas se confirman al guardar.</p>
            </div>
            <StatusBadge tone="warning" size="sm">{String(pendingRequests.length) + " pendientes"}</StatusBadge>
          </header>
          <ul className="divide-y divide-ak-border-subtle">
            {pendingRequests.map((appointment) => {
              const state = statusFor(appointment.status);
              return (
                <li key={appointment.id} className="grid min-w-0 grid-cols-1 gap-3 py-3 first:pt-0 last:pb-0 sm:flex sm:flex-wrap sm:items-center">
                  <div className="min-w-0 sm:flex-1">
                    <p className="break-words text-ak-subtitle text-ak-text">{appointment.child}</p>
                    <p className="mt-1 text-ak-small text-ak-text-2">
                      Cita solicitada por {appointment.parent ?? "la familia"} para el {appointment.date} a las <span className="tabular-nums">{appointment.time}</span>.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge tone={state.tone} size="sm">{state.label}</StatusBadge>
                      <span className="text-ak-small text-ak-text-2">{appointment.type === "presencial" ? "Presencial" : "Virtual"}</span>
                    </div>
                  </div>
                  <div role="group" aria-label={"Acciones para " + appointment.child} className="flex min-w-0 flex-wrap items-center gap-3 sm:shrink-0">
                    <Btn size="md" variant="ghost" disabled={update.isPending} onClick={() => go("terapeuta/mensajes")}>Más información</Btn>
                    <Btn size="md" variant="outline" disabled={update.isPending} onClick={() => requestState(appointment, "CANCELADA")}>Rechazar</Btn>
                    <Btn size="md" variant="primary" loading={update.isPending} onClick={() => requestState(appointment, "CONFIRMADA")}>Aceptar</Btn>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Tabs
        ariaLabel="Vista de agenda"
        items={[
          { value: "dia", label: "Día" },
          { value: "semana", label: "Semana" },
        ]}
        value={agView}
        onValueChange={(value) => {
          if (value === "dia" || value === "semana") setAgView(value);
        }}
        variant="segmented"
        className="min-w-0"
      >
        <TabPanel value="semana" className="min-w-0 space-y-4">
          {calendarControls}
          {weekAppointments.length === 0 && (
            <EmptyState
              compact
              title="No tienes citas esta semana"
              description="Puedes revisar o publicar tus horarios de atención."
              action={<Btn variant="outline" onClick={() => go("terapeuta/config")}>Configurar horarios</Btn>}
            />
          )}
          <div className="hidden min-w-0 xl:block">
            <AgendaWeekGrid
              weekDays={weekDays}
              selectedDate={selectedDate}
              appointments={weekAppointments}
              availability={availabilityQuery.data}
              now={now}
              onSelectDay={setSelectedDate}
              onOpenAppointment={setSelectedAppointment}
            />
          </div>
          <div className="min-w-0 xl:hidden">
            <AgendaDayList
              days={weekDays}
              selectedDate={selectedDate}
              appointments={weekAppointments}
              rawAppointments={rawAppointments}
              availability={availabilityQuery.data}
              now={now}
              weekMode
              onSelectDate={setSelectedDate}
              onOpenAppointment={setSelectedAppointment}
              onOpenSchedules={() => go("terapeuta/config")}
            />
          </div>
        </TabPanel>

        <TabPanel value="dia" className="min-w-0 space-y-4">
          {calendarControls}
          <AgendaDayList
            days={[selectedDate]}
            selectedDate={selectedDate}
            appointments={dayAppointments}
            rawAppointments={rawAppointments}
            availability={availabilityQuery.data}
            now={now}
            onSelectDate={setSelectedDate}
            onOpenAppointment={setSelectedAppointment}
            onOpenSchedules={() => go("terapeuta/config")}
          />
        </TabPanel>
      </Tabs>

      <AppointmentSheet
        appointment={selectedAppointment}
        canCancel={canCancel}
        busy={update.isPending}
        cancelError={update.error}
        onClose={() => setSelectedAppointment(null)}
        onConfirmCancel={() => {
          if (selectedAppointment) void update.submit({ id: selectedAppointment.id, state: "CANCELADA" });
        }}
        onGoToReports={() => {
          setSelectedAppointment(null);
          go("terapeuta/reportes");
        }}
      />
    </main>
  );
}
