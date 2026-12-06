import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/modules/auth/application/useAuth";
import { notificationsService } from "@/modules/comunicacion/infrastructure/notificationsService";
import { useSelectedFamilyPatient } from "@/modules/padre/application/useSelectedFamilyPatient";
import { useAppointments } from "@/shared/application/hooks/useAppointments";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { appointmentsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { View } from "@/shared/domain/types/navigation";



// ─── Shared micro components ──────────────────────────────────────────────────

import { getDaysInMonth } from "@/modules/padre/presentation/Padre/getDaysInMonth";
import { getFirstDayOfWeek } from "@/modules/padre/presentation/Padre/getFirstDayOfWeek";

export function usePadreAgenda({ go }: { go: (v: View) => void }) {
const { user } = useAuth();
const queryClient = useQueryClient();
const { query: appointmentsQuery, appointments: liveAppointments } = useAppointments();
const { patients: patientsQuery, children, patient, selectPatient } = useSelectedFamilyPatient();
const [showAllFamily, setShowAllFamily] = useState(false);
const hasMultipleChildren = children.length > 1;
const allowed = new Set((appointmentsQuery.data ?? []).filter(a => a.id_paciente === patient?.id_paciente).map(a => a.id_reserva));
const apts = appointmentsQuery.error || patientsQuery.error
  ? []
  : (showAllFamily ? liveAppointments : liveAppointments.filter(a => allowed.has(a.id)));
const liveSessionById = useMemo(
  () => new Map((appointmentsQuery.data ?? []).map(a => [a.id_reserva, { estado_sesion: a.estado_sesion, meet_url: a.meet_url }])),
  [appointmentsQuery.data],
);
const today = new Date();
const [year, setYear]     = useState(today.getFullYear());
const [month, setMonth]   = useState(today.getMonth());
const [selDay, setSelDay] = useState<number | null>(today.getDate());

const [searchParams, setSearchParams] = useSearchParams();
const autoBooking = searchParams.get('booking') === 'true' || searchParams.get('reservar') === 'true';
const [showNew, setShowNewState] = useState(autoBooking);

useEffect(() => {
  if (autoBooking && !showNew) {
    setShowNewState(true);
  }
}, [autoBooking]);

const setShowNew = (open: boolean) => {
  setShowNewState(open);
  if (!open && (searchParams.has('booking') || searchParams.has('reservar'))) {
    const next = new URLSearchParams(searchParams);
    next.delete('booking');
    next.delete('reservar');
    setSearchParams(next, { replace: true });
  }
};
const [cancelId, setCancelId] = useState<number | null>(null);
const [toast, setToast]   = useState("");
const [expandedReservationIds, setExpandedReservationIds] = useState<number[]>([]);
useEffect(() => { setExpandedReservationIds([]); setCancelId(null); }, [patient?.id_paciente]);
const daysInMonth = getDaysInMonth(year, month);
const firstDay    = getFirstDayOfWeek(year, month);
const SHORT_MONTHS = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const aptDays = new Set(
    apts
      .filter(a => { const p = a.date.split(" "); return p[1] === SHORT_MONTHS[month] && parseInt(p[2]) === year; })
      .map(a => parseInt(a.date.split(" ")[0]))
  );
const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
    setSelDay(null);
  };
const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
    setSelDay(null);
  };
// Enlace desde un aviso (?cita=ID&aviso=ID): abre el día de esa cita, la expande y marca el aviso leído solo si se resolvió.
const requestedCita = Number(searchParams.get("cita"));
const requestedAviso = Number(searchParams.get("aviso"));
const openedCita = useRef<number | null>(null);
const processedAvisos = useRef<Set<string>>(new Set());
const inFlightAvisos = useRef<Set<string>>(new Set());
const [avisoReadError, setAvisoReadError] = useState<{ citaId: number; avisoId: number } | null>(null);
const [retryingAviso, setRetryingAviso] = useState(false);

const markAvisoRead = (citaId: number, avisoId: number) => {
  const key = `${citaId}:${avisoId}`;
  if (processedAvisos.current.has(key) || inFlightAvisos.current.has(key)) return;
  inFlightAvisos.current.add(key);
  setRetryingAviso(true);
  void notificationsService.read(avisoId)
    .then(() => {
      inFlightAvisos.current.delete(key);
      processedAvisos.current.add(key);
      setAvisoReadError(cur => (cur?.citaId === citaId && cur?.avisoId === avisoId ? null : cur));
      setRetryingAviso(false);
      void queryClient.invalidateQueries({ queryKey: [user?.id_usuario, "notifications"] });
    })
    .catch(() => {
      inFlightAvisos.current.delete(key);
      setRetryingAviso(false);
      setAvisoReadError({ citaId, avisoId });
      setToast("La cita se abrió, pero no se pudo marcar el aviso como leído. Seguirá pendiente.");
    });
};

const retryAvisoRead = () => {
  if (!avisoReadError) return;
  markAvisoRead(avisoReadError.citaId, avisoReadError.avisoId);
};

useEffect(() => {
  if (!Number.isInteger(requestedCita) || requestedCita <= 0) return;
  if (appointmentsQuery.isLoading || patientsQuery.isLoading) return;
  if (appointmentsQuery.error || patientsQuery.error) {
    setToast("No se pudo cargar la cita solicitada. Intenta recargar la agenda.");
    return;
  }
  const rawTarget = (appointmentsQuery.data ?? []).find(a => a.id_reserva === requestedCita);
  if (!rawTarget) {
    openedCita.current = requestedCita;
    setToast("No se encontró la cita solicitada dentro de tus citas autorizadas.");
    return;
  }
  const targetChild = children.find(c => c.id_paciente === rawTarget.id_paciente);
  if (!targetChild) {
    openedCita.current = requestedCita;
    setToast("La cita solicitada no pertenece a los hijos activos de tu familia.");
    return;
  }
  if (!showAllFamily && patient?.id_paciente !== targetChild.id_paciente) {
    selectPatient(targetChild.id_paciente);
    return;
  }
  const target = apts.find(a => a.id === requestedCita);
  if (!target) return;

  if (openedCita.current !== requestedCita) {
    const parts = target.date.split(" ");
    const monthIndex = SHORT_MONTHS.indexOf(parts[1]);
    if (monthIndex < 0) {
      openedCita.current = requestedCita;
      setToast("No se pudo abrir la fecha de la cita solicitada.");
      return;
    }
    openedCita.current = requestedCita;
    setYear(parseInt(parts[2])); setMonth(monthIndex); setSelDay(parseInt(parts[0]));
    setExpandedReservationIds(cur => cur.includes(requestedCita) ? cur : [...cur, requestedCita]);
  }

  if (Number.isInteger(requestedAviso) && requestedAviso > 0) {
    markAvisoRead(requestedCita, requestedAviso);
  }
}, [
  requestedCita,
  requestedAviso,
  appointmentsQuery.isLoading,
  appointmentsQuery.error,
  appointmentsQuery.data,
  patientsQuery.isLoading,
  patientsQuery.error,
  children,
  showAllFamily,
  patient?.id_paciente,
  selectPatient,
  apts,
  queryClient,
  user?.id_usuario,
]);
const selectedApts = selDay
    ? apts.filter(a => { const p = a.date.split(" "); return parseInt(p[0]) === selDay && p[1] === SHORT_MONTHS[month] && parseInt(p[2]) === year; })
    : apts.filter(a => { const p = a.date.split(" "); return p[1] === SHORT_MONTHS[month] && parseInt(p[2]) === year; });
const pendingCount = apts.filter(apt => apt.status === "por confirmar").length;
const confirmedApts = selectedApts.filter((apt) => ["confirmada", "completada", "cancelada"].includes(apt.status));
const waitingApts = selectedApts.filter((apt) => apt.status === "por confirmar");
const cancel = useWrite((id: number) => appointmentsService.state(id, "CANCELADA"), () => { setCancelId(null); void appointmentsQuery.refetch(); setToast("Cita cancelada en el servidor"); });
const cancelApt = (id: number) => { void cancel.submit(id); };
const readError = appointmentsQuery.error || patientsQuery.error;
const isReadLoading =
  !readError &&
  (appointmentsQuery.isPending ||
    patientsQuery.isPending ||
    appointmentsQuery.data === undefined ||
    patientsQuery.data === undefined);
const retryRead = () => {
  if (appointmentsQuery.error) void appointmentsQuery.refetch();
  if (patientsQuery.error) void patientsQuery.refetch();
  if (!appointmentsQuery.error && !patientsQuery.error) {
    void appointmentsQuery.refetch();
    void patientsQuery.refetch();
  }
};
return { patientsQuery, children, patient, selectPatient, appointmentsQuery, cancel, isReadLoading, readError, retryRead, go, apts, today, year, month, selDay, setSelDay, showNew, setShowNew, cancelId, setCancelId, toast, setToast, expandedReservationIds, setExpandedReservationIds, daysInMonth, firstDay, aptDays, prevMonth, nextMonth, selectedApts, pendingCount, confirmedApts, waitingApts, cancelApt, showAllFamily, setShowAllFamily, hasMultipleChildren, childFirstName: patient?.nombres_paciente ?? "", liveSessionById, avisoReadError, retryingAviso, retryAvisoRead };
}
