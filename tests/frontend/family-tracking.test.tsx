import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderRoute } from "./helpers";
import { buildJourneyBookSlots, familyDate, summarizeFamily } from "@/modules/padre/application/familyTracking";
import type { Appointment, Patient, Report, Session, Treatment } from "@/modules/clinica/domain/clinical";

const now = Date.parse("2026-10-09T12:00:00Z");
const patient: Patient = { id_paciente: 1, id_tutor: 1, nombres_paciente: "Alex", apellidos_paciente: "Primero", fecha_nacimiento: "2020-01-01", sexo: "Otro", activo: true, fecha_registro: "2026-01-01" };
const sibling: Patient = { ...patient, id_paciente: 2, apellidos_paciente: "Segundo" };
const appointment: Appointment = { id_reserva: 1, id_paciente: 1, id_tratamiento: 1, id_terapeuta: 1, paciente_nombre: "Alex Primero", terapeuta_nombre: "Profesional Uno", fecha_hora_inicio: "2099-10-10T14:00:00Z", fecha_hora_fin: "2099-10-10T14:45:00Z", modalidad: "VIRTUAL", localizacion: null, estado_reserva: "CONFIRMADA", fecha_creacion: "2026-01-01", id_sesion: 1 };
const session: Session = { id_sesion: 1, id_reserva: 1, cita: { ...appointment, estado_reserva: "COMPLETADA", fecha_hora_inicio: "2026-10-09T10:00:00Z" }, estado_sesion: "FINALIZADA", asistencia: "ASISTIO", reporte_disponible: true, fecha_hora_inicio_real: "2026-10-09T10:00:00Z", fecha_hora_fin_real: "2026-10-09T10:45:00Z" };
const treatment: Treatment = { id_tratamiento: 1, id_expediente: 1, id_paciente: 1, id_terapeuta: 1, nombre_tratamiento: "Plan persistente", paciente_nombre: "Alex Primero", terapeuta_nombre: "Profesional Uno", estado_tratamiento: "ACTIVO", fecha_fin: null };
const report: Report = { id_sesion: 1, id_reporte_sesion: 1, fecha_creacion: "2026-10-09", observaciones_iniciales: "Observación real del servidor", objetivos_trabajados: "Objetivo registrado", nivel_ayuda: "Apoyo registrado", proximos_pasos: "Recomendación persistente", estado_reporte: "FIRMADO", id_usuario_firma: 7, fecha_firma: "2026-10-09", firmado_por: "Profesional Uno" };
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "X-Total-Count": String(Array.isArray(body) ? body.length : 1) } });

beforeEach(() => sessionStorage.clear());
function api(options: { patients?: Patient[]; appointments?: Appointment[]; error?: boolean; emptyReport?: boolean; reportError?: boolean; pending?: boolean } = {}) {
  vi.mocked(fetch).mockImplementation(async input => {
    const path = new URL(String(input), "http://localhost").pathname.replace(/^\/api\/v1/, "");
    if (options.pending) return new Promise<Response>(() => {});
    if (options.error && path === "/pacientes") throw new TypeError("Failed to fetch");
    if (path === "/pacientes") return response(options.patients ?? [patient, sibling]);
    if (path.endsWith('/juegos')) return response({id_paciente:Number(path.split('/')[2]),mundos:[],experiencia:0,nivel:1,medallas:[],intentos_totales:0,experiencia_siguiente_nivel:200});
    if (path === "/citas") return response(options.appointments ?? [appointment, session.cita]);
    if (path === "/sesiones") return response([{ ...session, reporte_disponible: !options.emptyReport }]);
    if (path === "/pacientes/1/tratamientos") return response([treatment]);
    if (path === "/sesiones/1/reporte") return options.reportError ? response({ detail: "Reporte no disponible" }, 503) : response(report);
    return response([]);
  });
}

it("Scopes identical first names by ID and excludes completed, cancelled and expired appointments", () => {
  const other = { ...appointment, id_paciente: 2, id_reserva: 2 };
  const completed = { ...appointment, id_reserva: 3, estado_reserva: "COMPLETADA" as const };
  const cancelled = { ...appointment, id_reserva: 4, estado_reserva: "CANCELADA" as const };
  const expired = { ...appointment, id_reserva: 5, fecha_hora_fin: "2020-01-01T00:00:00Z" };
  const result = summarizeFamily(patient, [other, completed, cancelled, expired, appointment], [session, { ...session, cita: other }], [treatment], now);
  expect(result.next?.id_reserva).toBe(1);
  expect(result.attended).toHaveLength(1);
  expect(result.reportSessions).toHaveLength(1);
});

it("Counts only finalised attended sessions and uses the Lima month boundary", () => {
  const lastMonth = { ...session, id_sesion: 2, fecha_hora_inicio_real: "2026-10-01T02:00:00Z" };
  const absent = { ...session, asistencia: "NO_ASISTIO" as const };
  const running = { ...session, estado_sesion: "EN_CURSO" as const };
  const result = summarizeFamily(patient, [], [session, lastMonth, absent, running], [], now);
  expect(result.attended).toHaveLength(2);
  expect(result.thisMonth).toBe(1);
  expect(result.next).toEqual(running.cita);
});

it("Has no upcoming appointment after completing the only session", () => {
  const result = summarizeFamily(patient, [session.cita], [session], [treatment], now);
  expect(result.next).toBeUndefined();
});

it("Does not mark reservation, therapy, attendance or report milestones without records", () => {
  const result = summarizeFamily(patient, [{ ...appointment, estado_reserva: "CANCELADA" }], [], [], now);
  expect(result.milestones.filter(m => m.done).map(m => m.title)).toEqual(["Perfil del hijo"]);
});

it("Builds the route from the active recommendation and advances only attended sessions", () => {
  const plan = { ...treatment, sesiones_recomendadas: 4 };
  const missed = { ...session, id_sesion: 2, id_reserva: 2, cita: { ...session.cita, id_sesion: 2, id_reserva: 2 }, asistencia: "NO_ASISTIO" as const };
  const scheduledAppointment = { ...appointment, id_reserva: 3, id_sesion: 3, fecha_hora_inicio: "2099-10-11T14:00:00Z", fecha_hora_fin: "2099-10-11T14:45:00Z" };
  const scheduled = { ...session, id_sesion: 3, id_reserva: 3, cita: scheduledAppointment, estado_sesion: "PROGRAMADA" as const, asistencia: null, reporte_disponible: false };
  const result = buildJourneyBookSlots(plan, [scheduledAppointment], [session, missed, scheduled], now);
  expect(result.recommended).toBe(4);
  expect(result.attended).toEqual([session]);
  expect(result.books.map(book => book.state)).toEqual(["completed", "current", "pending", "pending"]);
  expect(result.books[1].appointment?.id_reserva).toBe(3);
  expect(buildJourneyBookSlots({ ...plan, sesiones_recomendadas: 6 }, [], [session], now).books).toHaveLength(6);
});

it("The secondary family area presents persisted reports without invented progress", async () => {
  api(); renderRoute("/padre?section=family", "PADRE");
  expect(await screen.findByText("Recomendación persistente")).toBeInTheDocument();
  expect(screen.getByLabelText('Elegir perfil: Alex Primero')).toBeInTheDocument();
  expect(screen.queryByLabelText('Registros del hijo seleccionado')).not.toBeInTheDocument();
  expect(screen.queryByText(/Dra. Ana Ruiz|78%|8\/10|Racha 7|Paso 7|Mateo/)).not.toBeInTheDocument();
});

it("Switches siblings with identical names and retains selection after a new route mount", async () => {
  api(); const first = renderRoute("/padre?section=family", "PADRE");
  await screen.findByText("Recomendación persistente");
  fireEvent.click(screen.getByLabelText('Elegir perfil: Alex Primero'));
  fireEvent.click(screen.getByRole('button',{name:'Alex Segundo'}));
  await screen.findByText("Todavía no hay reportes guardados para este hijo.");
  expect(screen.queryByText("Recomendación persistente")).not.toBeInTheDocument();
  first.unmount(); renderRoute("/padre/seguimiento", "PADRE");
  expect(await screen.findByRole('heading',{name:'¡Vamos, Alex!'})).toBeInTheDocument();
  expect(vi.mocked(fetch).mock.calls.some(([url])=>String(url).includes('/pacientes/2/tratamientos'))).toBe(true);
});

it("Shows empty family state without falling back to fictional children", async () => {
  api({ patients: [] }); renderRoute("/padre/seguimiento", "PADRE");
  expect(await screen.findByText("Aún no hay un perfil infantil")).toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  expect(screen.queryByText(/Mateo|Gómez|78%|Dra. Ana Ruiz/)).not.toBeInTheDocument();
});

it("Shows loading instead of synthetic or zero-value metrics", async () => {
  api({ pending: true }); renderRoute("/padre", "PADRE");
  expect(await screen.findByText("Cargando datos…")).toBeInTheDocument();
  expect(screen.queryByLabelText("Registros del hijo seleccionado")).not.toBeInTheDocument();
});

it("Keeps server failures visible and retries a read", async () => {
  api({ error: true }); renderRoute("/padre", "PADRE");
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("No hay conexión con el servidor. Comprueba tu conexión e inténtalo nuevamente.");
  expect(alert).not.toHaveTextContent("Servidor de seguimiento no disponible");
  expect(screen.queryByLabelText("Registros del hijo seleccionado")).not.toBeInTheDocument();
  api(); fireEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
  fireEvent.click(await screen.findByRole('button',{name:/^Ir a Para mi familia$|^Para mi familia$/}));
  expect(await screen.findByText("Recomendación persistente")).toBeInTheDocument();
});

it("Shows the active treatment and loads signed observations from the session report API", async () => {
  api(); renderRoute("/padre/seguimiento", "PADRE");
  expect(await screen.findByText("Plan persistente")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Sesión 1, Sesión completada/ }));
  expect(await screen.findByText("Recomendación persistente")).toBeInTheDocument();
  expect(screen.getByText("Observación real del servidor")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Descargar informe PDF" })).toBeInTheDocument();
});

it("Reports without rows do not invent recommendations", async () => {
  api({ emptyReport: true }); renderRoute("/padre?section=family", "PADRE");
  expect(await screen.findByText("Todavía no hay reportes guardados para este hijo.")).toBeInTheDocument();
  expect(screen.queryByText("Recomendación persistente")).not.toBeInTheDocument();
});

it("A failed report read offers retry without presenting a made-up report", async () => {
  api({ reportError: true }); renderRoute("/padre/seguimiento", "PADRE");
  fireEvent.click(await screen.findByRole("button", { name: /Sesión 1, Sesión completada/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar las observaciones.");
  expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  expect(screen.queryByText("Recomendación persistente")).not.toBeInTheDocument();
});

it("Shows the nearest upcoming introductory appointment (+2 days) instead of the furthest (+7 days)", async () => {
  const baseMs = Date.now();
  const in2Days = new Date(baseMs + 2 * 24 * 60 * 60 * 1000);
  const in7Days = new Date(baseMs + 7 * 24 * 60 * 60 * 1000);
  const intro2: Appointment = {
    ...appointment,
    id_reserva: 102,
    id_sesion: null,
    tipo_cita: "INTRODUCTORIA",
    estado_reserva: "CONFIRMADA",
    fecha_hora_inicio: in2Days.toISOString(),
    fecha_hora_fin: new Date(in2Days.getTime() + 45 * 60 * 1000).toISOString(),
  };
  const intro7: Appointment = {
    ...appointment,
    id_reserva: 107,
    id_sesion: null,
    tipo_cita: "INTRODUCTORIA",
    estado_reserva: "PENDIENTE",
    fecha_hora_inicio: in7Days.toISOString(),
    fecha_hora_fin: new Date(in7Days.getTime() + 45 * 60 * 1000).toISOString(),
  };
  api({ appointments: [intro7, intro2] });
  renderRoute("/padre/seguimiento", "PADRE");
  fireEvent.click(await screen.findByRole("button", { name: /Reunión inicial/i }));
  const dialog = await screen.findByRole("dialog");
  const date2 = familyDate(intro2.fecha_hora_inicio);
  const date7 = familyDate(intro7.fecha_hora_inicio);
  expect(dialog).toHaveTextContent(date2);
  if (date2 !== date7) {
    expect(dialog).not.toHaveTextContent(date7);
  }
});
