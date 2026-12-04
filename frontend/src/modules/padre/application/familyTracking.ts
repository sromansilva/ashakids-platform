import type { Appointment, Patient, Session, Treatment } from "@/modules/clinica/domain/clinical";

export const familyDate = (value: string) => new Date(value).toLocaleDateString("es-PE", { timeZone: "America/Lima" });
export const familyTime = (value: string) => new Date(value).toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" });
const month = (value: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit" }).format(value);

export interface JourneyBookSlot {
  number: number;
  state: "completed" | "current" | "pending";
  session?: Session;
  appointment?: Appointment;
}

/** Builds the family-facing route from the active plan and real attendance records. */
export function buildJourneyBookSlots(
  treatment: Treatment | undefined,
  appointments: Appointment[],
  sessions: Session[],
  now = Date.now(),
) {
  if (!treatment) return { recommended: null, attended: [] as Session[], currentSession: undefined, books: [] as JourneyBookSlot[] };

  const planSessions = sessions
    .filter((session) => session.cita.id_tratamiento === treatment.id_tratamiento)
    .sort((a, b) => Date.parse(a.cita.fecha_hora_inicio) - Date.parse(b.cita.fecha_hora_inicio));
  const attended = planSessions.filter((session) => session.estado_sesion === "FINALIZADA" && session.asistencia === "ASISTIO");
  const inProgress = planSessions.find((session) => session.estado_sesion === "EN_CURSO");
  const scheduledSession = planSessions.find((session) =>
    session.estado_sesion === "PROGRAMADA" &&
    ["PENDIENTE", "CONFIRMADA"].includes(session.cita.estado_reserva) &&
    Date.parse(session.cita.fecha_hora_fin) > now,
  );
  const representedReservations = new Set(planSessions.map((session) => session.id_reserva));
  const nextAppointment = appointments
    .filter((appointment) =>
      appointment.id_tratamiento === treatment.id_tratamiento &&
      ["PENDIENTE", "CONFIRMADA"].includes(appointment.estado_reserva) &&
      Date.parse(appointment.fecha_hora_fin) > now &&
      !representedReservations.has(appointment.id_reserva),
    )
    .sort((a, b) => Date.parse(a.fecha_hora_inicio) - Date.parse(b.fecha_hora_inicio))[0];
  const currentSession = inProgress ?? scheduledSession;
  const currentAppointment = currentSession?.cita ?? nextAppointment;
  const rawRecommendation = treatment.sesiones_recomendadas;
  const recommended = typeof rawRecommendation === "number" && Number.isFinite(rawRecommendation) && rawRecommendation > 0
    ? Math.floor(rawRecommendation)
    : null;
  const complete = !!recommended && attended.length >= recommended && !currentSession && !currentAppointment;
  // Missed or pending appointments do not consume a recommended session;
  // only finalized attendance advances the path.
  const bookCount = complete
    ? Math.max(recommended ?? 0, attended.length, 1)
    : Math.max(recommended ?? 0, attended.length + 1, 1);
  const books = Array.from({ length: bookCount }, (_, index): JourneyBookSlot => {
    const number = index + 1;
    if (index < attended.length) return { number, state: "completed", session: attended[index] };
    if (!complete && index === attended.length) {
      return {
        number,
        state: "current",
        ...(currentSession ? { session: currentSession } : {}),
        ...(currentAppointment ? { appointment: currentAppointment } : {}),
      };
    }
    return { number, state: "pending" };
  });

  return { recommended, attended, currentSession, complete, books };
}

/** Identity comes from patient IDs. Appointment counts never measure clinical improvement. */
export function summarizeFamily(patient: Patient, appointments: Appointment[], sessions: Session[], treatments: Treatment[], now = Date.now()) {
  const ownAppointments = appointments.filter(a => a.id_paciente === patient.id_paciente);
  const ownSessions = sessions.filter(s => s.cita.id_paciente === patient.id_paciente)
    .sort((a, b) => Date.parse(b.cita.fecha_hora_inicio) - Date.parse(a.cita.fecha_hora_inicio));
  const attended = ownSessions.filter(s => s.estado_sesion === "FINALIZADA" && s.asistencia === "ASISTIO");
  const running = ownSessions.find(s => s.estado_sesion === "EN_CURSO");
  const upcoming = ownAppointments.filter(a => ["PENDIENTE", "CONFIRMADA"].includes(a.estado_reserva) && Date.parse(a.fecha_hora_fin) > now)
    .sort((a, b) => Date.parse(a.fecha_hora_inicio) - Date.parse(b.fecha_hora_inicio))[0];
  const reportSessions = ownSessions.filter(s => s.reporte_disponible);
  const milestones = [
    { title: "Perfil del hijo", done: true, detail: "Perfil registrado" },
    { title: "Introducción", done: attended.some(s => s.cita.tipo_cita === "INTRODUCTORIA"), detail: "Introducción finalizada con asistencia" },
    { title: "Reporte", done: reportSessions.length > 0, detail: "Disponible para la familia" },
    { title: "Plan profesional", done: treatments.some(t => !!t.id_sesion_origen), detail: "Plan publicado desde una atención" },
    { title: "Terapia", done: ownAppointments.some(a => a.tipo_cita === "TERAPIA" && a.estado_reserva !== "CANCELADA"), detail: "Sesión de terapia reservada" },
  ];
  return { appointments: ownAppointments, sessions: ownSessions, attended,
    thisMonth: attended.filter(s => month(Date.parse(s.fecha_hora_inicio_real ?? s.cita.fecha_hora_inicio)) === month(now)).length,
    next: running?.cita ?? upcoming, reportSessions, latestReportSession: reportSessions[0], milestones };
}
