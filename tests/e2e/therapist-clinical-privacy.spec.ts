import { expect, test, type Page, type Route } from "@playwright/test";

interface TherapistUserFixture {
  id_usuario: number;
  codigo_usuario: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: "TERAPEUTA";
  roles: ["TERAPEUTA"];
  activo: boolean;
  estado_cuenta: "ACTIVA";
}

interface PatientFixture {
  id_paciente: number;
  nombres_paciente: string;
  apellidos_paciente: string;
  fecha_nacimiento: string;
  edad: number;
  activo: boolean;
  avatar: string;
}

interface SessionFixture {
  id_sesion: number;
  id_reserva: number;
  estado_sesion: string;
  reporte_disponible: boolean;
  cita: {
    id_reserva: number;
    id_paciente: number;
    paciente_nombre: string;
    terapeuta_nombre: string;
    fecha_hora_inicio: string;
    fecha_hora_fin: string;
    modalidad: string;
    estado_reserva: string;
  };
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>) {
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

const therapistUser: TherapistUserFixture = {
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

const patientsFixture: PatientFixture[] = [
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

const sessionsFixture: SessionFixture[] = [
  {
    id_sesion: 9001,
    id_reserva: 7001,
    estado_sesion: "COMPLETADA",
    reporte_disponible: true,
    cita: {
      id_reserva: 7001,
      id_paciente: 501,
      paciente_nombre: "Mateo Mendoza",
      terapeuta_nombre: "Lucía Prueba",
      fecha_hora_inicio: "2026-12-01T15:00:00.000Z",
      fecha_hora_fin: "2026-12-01T15:45:00.000Z",
      modalidad: "VIRTUAL",
      estado_reserva: "COMPLETADA",
    },
  },
  {
    id_sesion: 9002,
    id_reserva: 7002,
    estado_sesion: "COMPLETADA",
    reporte_disponible: true,
    cita: {
      id_reserva: 7002,
      id_paciente: 502,
      paciente_nombre: "Valentina Ríos",
      terapeuta_nombre: "Lucía Prueba",
      fecha_hora_inicio: "2026-12-02T16:00:00.000Z",
      fecha_hora_fin: "2026-12-02T16:45:00.000Z",
      modalidad: "VIRTUAL",
      estado_reserva: "COMPLETADA",
    },
  },
];

async function mockTherapistApi(page: Page, recordedSessionUrls: string[]): Promise<void> {
  await page.route("**/api/v1/**", async (route: Route) => {
    const request = route.request();
    if (request.method() !== "GET") {
      return route.abort();
    }

    const url = new URL(request.url());
    const path = url.pathname;

    if (path.endsWith("/auth/me")) {
      return route.fulfill(jsonResponse(therapistUser));
    }

    if (/\/pacientes\/\d+\/tratamientos$/.test(path)) {
      return route.fulfill(paginatedResponse([]));
    }

    if (path.endsWith("/pacientes")) {
      return route.fulfill(paginatedResponse(patientsFixture));
    }

    if (path.endsWith("/citas")) {
      return route.fulfill(paginatedResponse([]));
    }

    if (path.endsWith("/sesiones")) {
      recordedSessionUrls.push(request.url());
      // Deliberately return sessions for BOTH patients (501 and 502) even when id_paciente is provided,
      // to verify defense-in-depth local filtering in PatientClinicalHistory.
      return route.fulfill(paginatedResponse(sessionsFixture));
    }

    return route.fulfill(paginatedResponse([]));
  });
}

test.describe("Therapist clinical history privacy (P1)", () => {
  test("filters sessions by patientId locally and announces accordion state", async ({ page }) => {
    const recordedSessionUrls: string[] = [];
    await mockTherapistApi(page, recordedSessionUrls);

    await page.goto("/terapeuta/pacientes");

    await expect(page.getByText("Mateo Mendoza")).toBeVisible();
    await page.getByRole("button", { name: /Abrir expediente/i }).first().click();

    await page.getByRole("button", { name: /Ver sesiones/i }).click();

    await expect(page.getByText(/Sesión #9001/)).toBeVisible();
    await expect(page.getByText(/Sesión #9002/)).toHaveCount(0);

    expect(recordedSessionUrls.some(u => u.includes("id_paciente=501"))).toBe(true);

    const accordionButton = page.locator("button[aria-controls='session-panel-9001']");
    await expect(accordionButton).toHaveAttribute("aria-expanded", "false");

    await accordionButton.click();
    await expect(accordionButton).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#session-panel-9001")).toBeVisible();

    await accordionButton.click();
    await expect(accordionButton).toHaveAttribute("aria-expanded", "false");
  });
});
