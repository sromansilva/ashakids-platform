import { expect, test, type Page } from "@playwright/test";

test.use({ headless: false });

const VIEWPORTS = [
  { name: "mobile-360x800", width: 360, height: 800 },
  { name: "mobile-390x844", width: 390, height: 844 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "desktop-1440x900", width: 1440, height: 900 },
] as const;

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
) {
  return {
    status,
    contentType: "application/json",
    headers: extraHeaders,
    body: JSON.stringify(body),
  };
}

function paginatedResponse<T>(items: T[], total = items.length) {
  return jsonResponse(items, 200, {
    "X-Total-Count": String(total),
    "Access-Control-Expose-Headers": "X-Total-Count",
  });
}

// --- Synthetic fixtures reused from existing specs ---

const padreUserFixture = {
  id_usuario: 3,
  codigo_usuario: "qa-padre",
  email: "padre@example.test",
  nombres: "Sofía",
  apellidos: "Mendoza",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const mateoFixture = {
  id_paciente: 501,
  id_padre: 3,
  nombres_paciente: "Mateo",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2020-05-10",
  edad: 6,
  activo: true,
  avatar: "ashi",
};

const luciaFixture = {
  id_paciente: 502,
  id_padre: 3,
  nombres_paciente: "Lucía",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2022-03-14",
  edad: 4,
  activo: true,
  avatar: "ashi",
};

const therapistUserFixture = {
  id_usuario: 2,
  codigo_usuario: "qa-terapeuta",
  email: "terapeuta@example.test",
  nombres: "Lucía",
  apellidos: "Prueba",
  rol: "TERAPEUTA",
  roles: ["TERAPEUTA"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const ter03AppointmentFixture = {
  id_reserva: 77,
  id_sesion: 77,
  id_paciente: 501,
  paciente_nombre: "Mateo Mendoza",
  id_terapeuta: 2,
  terapeuta_nombre: "Lucía Prueba",
  fecha: "2026-12-05",
  hora_inicio: "10:00",
  hora_fin: "10:45",
  fecha_hora_inicio: "2026-12-05T15:00:00.000Z",
  fecha_hora_fin: "2026-12-05T15:45:00.000Z",
  modalidad: "VIRTUAL",
  estado_reserva: "CONFIRMADA",
  estado_sesion: "EN_CURSO",
  tipo_cita: "INTRODUCTORIA",
  meet_url: "https://meet.google.com/abc-defg-hij",
};

const ter03SessionFixture = {
  id_sesion: 77,
  id_reserva: 77,
  asistencia: null,
  estado_sesion: "EN_CURSO",
  reporte_disponible: false,
  puede_editar: true,
  fecha_hora_inicio_real: "2026-12-05T15:00:00.000Z",
  cita: ter03AppointmentFixture,
};

const patientsFixture = [
  {
    id_paciente: 501,
    nombres_paciente: "Mateo",
    apellidos_paciente: "Mendoza",
    fecha_nacimiento: "2020-05-10",
    edad: 6,
    activo: true,
    avatar: "ashi",
  },
  {
    id_paciente: 502,
    nombres_paciente: "Valentina",
    apellidos_paciente: "Ríos",
    fecha_nacimiento: "2019-08-14",
    edad: 7,
    activo: true,
    avatar: "ashi",
  },
];

const ter06AppointmentFixture = {
  id_reserva: 7001,
  id_sesion: 9001,
  id_paciente: 501,
  paciente_nombre: "Mateo Mendoza",
  id_terapeuta: 2,
  terapeuta_nombre: "Lucía Prueba",
  fecha_hora_inicio: "2026-12-01T15:00:00.000Z",
  fecha_hora_fin: "2026-12-01T15:45:00.000Z",
  modalidad: "VIRTUAL",
  estado_reserva: "COMPLETADA",
  estado_sesion: "FINALIZADA",
};

const ter06SessionDetailFixture = {
  id_sesion: 9001,
  id_reserva: 7001,
  estado_sesion: "FINALIZADA",
  asistencia: "ASISTIO",
  reporte_disponible: true,
  fecha_hora_inicio_real: "2026-12-01T15:00:00.000Z",
  fecha_hora_fin_real: "2026-12-01T15:45:00.000Z",
  cita: ter06AppointmentFixture,
};

const privacySessionsFixture = [
  {
    id_sesion: 9001,
    id_reserva: 7001,
    estado_sesion: "FINALIZADA",
    asistencia: "ASISTIO",
    reporte_disponible: true,
    cita: ter06AppointmentFixture,
  },
];

const reportSessionsFixture = [
  {
    id_sesion: 101,
    id_reserva: 501,
    estado_sesion: "FINALIZADA",
    asistencia: "ASISTIO",
    reporte_disponible: true,
    fecha_hora_inicio_real: "2026-04-10T15:00:00.000Z",
    fecha_hora_fin_real: "2026-04-10T15:45:00.000Z",
    cita: {
      id_reserva: 501,
      id_paciente: 301,
      id_terapeuta: 2,
      id_tratamiento: 401,
      fecha_hora_inicio: "2026-04-10T15:00:00.000Z",
      fecha_hora_fin: "2026-04-10T15:45:00.000Z",
      tipo_cita: "TERAPIA",
      modalidad: "PRESENCIAL",
      estado_reserva: "COMPLETADA",
      paciente_nombre: "Paciente Sintético Uno",
      terapeuta_nombre: "Lucía Prueba",
      fecha_creacion: "2026-04-09T10:00:00.000Z",
    },
  },
  {
    id_sesion: 102,
    id_reserva: 502,
    estado_sesion: "FINALIZADA",
    asistencia: "ASISTIO",
    reporte_disponible: false,
    fecha_hora_inicio_real: "2026-04-11T16:00:00.000Z",
    fecha_hora_fin_real: "2026-04-11T16:45:00.000Z",
    cita: {
      id_reserva: 502,
      id_paciente: 302,
      id_terapeuta: 2,
      id_tratamiento: 402,
      fecha_hora_inicio: "2026-04-11T16:00:00.000Z",
      fecha_hora_fin: "2026-04-11T16:45:00.000Z",
      tipo_cita: "TERAPIA",
      modalidad: "VIRTUAL",
      estado_reserva: "COMPLETADA",
      paciente_nombre: "Paciente Sintético Dos",
      terapeuta_nombre: "Lucía Prueba",
      fecha_creacion: "2026-04-10T10:00:00.000Z",
    },
  },
];

const therapistReportFixture = {
  id_reporte_sesion: 701,
  id_sesion: 101,
  observaciones_iniciales: "Observaciones iniciales sintéticas.",
  objetivos_trabajados: "Articulación y fluidez.",
  nivel_ayuda: "Ayuda alta",
  proximos_pasos: "Reforzar ejercicios en casa.",
  fecha_creacion: "2026-04-10T16:00:00.000Z",
  estado_reporte: "BORRADOR",
  id_usuario_firma: null,
  fecha_firma: null,
  firmado_por: null,
};

const adminUserFixture = {
  id_usuario: 1,
  codigo_usuario: "qa-admin",
  email: "admin@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const adminReportIndexFixture = {
  id_sesion: 901,
  paciente_nombre: "Lucía Prueba",
  fecha_sesion: "2026-12-01T15:00:00Z",
  estado_reporte: "FIRMADO",
};

const adminReportFixture = {
  id_reporte: 701,
  id_sesion: 901,
  estado_reporte: "FIRMADO",
  fecha_firma: "2026-12-01T16:00:00Z",
  observaciones_iniciales: "Paciente colaboró activamente en ejercicios de articulación /r/.",
  objetivos_trabajados: "Producción de fonema /r/ en posición inicial.",
  nivel_ayuda: "2",
  proximos_pasos: "Practicar tarjetas 10 minutos al día.",
};

type ApiHandler = (path: string) => ReturnType<typeof jsonResponse> | null;

async function installReadonlyLoopbackApi(page: Page, handler: ApiHandler) {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLoopback =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLoopback) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (method !== "GET" && method !== "HEAD") {
      return route.fulfill(
        jsonResponse({ detail: `Blocked ${method} ${path} in readonly audit` }, 405),
      );
    }

    if (path.endsWith("/notificaciones")) {
      return route.fulfill(jsonResponse([]));
    }

    const handled = handler(path);
    if (handled) {
      return route.fulfill(handled);
    }

    return route.fulfill(jsonResponse([]));
  });

  return {
    assertNoPageErrors: () => {
      expect(pageErrors).toEqual([]);
    },
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1;
  });
  expect(overflow).toBe(false);
}

test.describe("Critical P0 visual audit (headed, synthetic, read-only)", () => {
  for (const viewport of VIEWPORTS) {
    test(`PAD-05 consentimiento familiar (${viewport.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const tracker = await installReadonlyLoopbackApi(page, (path) => {
        if (path.endsWith("/auth/me")) return jsonResponse(padreUserFixture);
        if (path.endsWith("/pacientes")) return jsonResponse([mateoFixture, luciaFixture]);
        const consentMatch = path.match(/\/clinica\/consentimientos\/(\d+)$/);
        if (consentMatch) {
          return jsonResponse({
            id_paciente: Number(consentMatch[1]),
            consentido: true,
            estado: "CONCEDIDO",
          });
        }
        return null;
      });

      await page.goto("/padre/consentimiento");
      await expect(page.getByText(/Mateo/i).first()).toBeVisible();
      const revokeButton = page.getByRole("button", { name: /Revocar autorización/i }).first();
      await expect(revokeButton).toBeVisible();
      await expect(revokeButton).toHaveCSS("background-color", "rgb(254, 226, 226)");
      await expect(revokeButton).toHaveCSS("color", "rgb(185, 28, 28)");
      await assertNoHorizontalOverflow(page);
      tracker.assertNoPageErrors();
      await page.screenshot({
        path: testInfo.outputPath(`PAD-05-${viewport.name}.png`),
        fullPage: true,
      });
    });

    test(`TER-03 sesión clínica activa (${viewport.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const tracker = await installReadonlyLoopbackApi(page, (path) => {
        if (path.endsWith("/auth/me")) return jsonResponse(therapistUserFixture);
        if (path.endsWith("/citas/77")) return jsonResponse(ter03AppointmentFixture);
        if (path.endsWith("/sesiones/77")) return jsonResponse(ter03SessionFixture);
        if (/\/sesiones\/\d+\/(?:plan|reporte)$/.test(path)) return jsonResponse(null);
        return null;
      });

      await page.goto("/terapeuta/sesion/77");
      await expect(page.getByRole("link", { name: /Abrir reunión de Google Meet/i })).toBeVisible();
      await expect(page.getByText(/Hora no disponible/i)).toHaveCount(0);
      await expect(page.getByText(/Tiempo programado no disponible/i)).toHaveCount(0);
      await assertNoHorizontalOverflow(page);
      tracker.assertNoPageErrors();
      await page.screenshot({
        path: testInfo.outputPath(`TER-03-${viewport.name}.png`),
        fullPage: true,
      });
    });

    test(`TER-06 expediente de pacientes (${viewport.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const tracker = await installReadonlyLoopbackApi(page, (path) => {
        if (path.endsWith("/auth/me")) return jsonResponse(therapistUserFixture);
        if (/\/pacientes\/\d+\/tratamientos$/.test(path)) return paginatedResponse([]);
        if (path.endsWith("/pacientes")) return paginatedResponse(patientsFixture);
        if (path.endsWith("/citas/7001")) return jsonResponse(ter06AppointmentFixture);
        if (path.endsWith("/citas")) return paginatedResponse([]);
        if (path.endsWith("/sesiones/9001")) return jsonResponse(ter06SessionDetailFixture);
        if (path.endsWith("/sesiones/9001/reporte")) {
          return jsonResponse({ ...therapistReportFixture, id_sesion: 9001 });
        }
        if (path.endsWith("/sesiones")) return paginatedResponse(privacySessionsFixture);
        return null;
      });

      await page.goto("/terapeuta/pacientes");
      await expect(page.getByText("Mateo Mendoza")).toBeVisible();

      const openFileBtn = page.getByRole("button", { name: /Abrir expediente/i }).first();
      await expect(openFileBtn).toBeVisible();
      await openFileBtn.click();

      const sessionsBtn = page.getByRole("button", { name: /Ver sesiones/i });
      await expect(sessionsBtn).toBeVisible();
      await sessionsBtn.click();

      const accordionBtn = page.getByRole("button", { name: /Sesión #9001/i });
      await expect(accordionBtn).toBeVisible();
      await accordionBtn.click();

      await expect(page.getByText(/Sesión #9001/i).first()).toBeVisible();
      await expect(page.getByText(/Sin sesión registrada/i)).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Iniciar sesión/i })).toHaveCount(0);

      await assertNoHorizontalOverflow(page);
      tracker.assertNoPageErrors();
      await page.screenshot({
        path: testInfo.outputPath(`TER-06-${viewport.name}.png`),
        fullPage: true,
      });
    });

    test(`TER-08 reportes clínicos (${viewport.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const tracker = await installReadonlyLoopbackApi(page, (path) => {
        if (path.endsWith("/auth/me")) return jsonResponse(therapistUserFixture);
        if (path.endsWith("/sesiones")) return paginatedResponse(reportSessionsFixture);
        if (/\/sesiones\/\d+\/reporte$/.test(path)) return jsonResponse(therapistReportFixture);
        return null;
      });

      await page.goto("/terapeuta/reportes");
      const openReportBtn = page.getByRole("button", {
        name: /Reporte #101 — Paciente Sintético Uno/i,
      });
      await expect(openReportBtn).toBeVisible();
      await openReportBtn.click();

      await assertNoHorizontalOverflow(page);
      tracker.assertNoPageErrors();
      await page.screenshot({
        path: testInfo.outputPath(`TER-08-${viewport.name}.png`),
        fullPage: true,
      });
    });

    test(`ADM-05 reportes ADMIN (${viewport.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const tracker = await installReadonlyLoopbackApi(page, (path) => {
        if (path.endsWith("/auth/me")) return jsonResponse(adminUserFixture);
        if (path.endsWith("/sesiones/reportes/admin")) {
          return paginatedResponse([adminReportIndexFixture]);
        }
        if (path.endsWith("/sesiones/901/reporte")) {
          return jsonResponse(adminReportFixture);
        }
        return null;
      });

      await page.goto("/admin/sesiones");
      await expect(page.getByRole("heading", { name: "Reportes clínicos" })).toBeVisible();

      const viewReportBtn = page.getByRole("button", { name: /Ver reporte/i }).first();
      await expect(viewReportBtn).toBeVisible();
      await viewReportBtn.click();

      await assertNoHorizontalOverflow(page);
      tracker.assertNoPageErrors();
      await page.screenshot({
        path: testInfo.outputPath(`ADM-05-${viewport.name}.png`),
        fullPage: true,
      });
    });
  }
});
