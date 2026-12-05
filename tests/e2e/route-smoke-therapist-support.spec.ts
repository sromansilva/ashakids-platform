import { expect, test, type Page } from "@playwright/test";

type RoleFixture = "TERAPEUTA" | "SOPORTE_TECNICO";

interface UserFixture {
  id_usuario: number;
  codigo_usuario: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: RoleFixture;
  roles: [RoleFixture];
  activo: boolean;
  estado_cuenta: "ACTIVA";
}

const therapistUser: UserFixture = {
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

const supportUser: UserFixture = {
  id_usuario: 3,
  codigo_usuario: "qa-soporte",
  email: "soporte@example.test",
  nombres: "Carlos",
  apellidos: "Soporte",
  rol: "SOPORTE_TECNICO",
  roles: ["SOPORTE_TECNICO"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const therapistProfileFixture = {
  id_terapeuta: 201,
  id_usuario: 2,
  nombres: "Lucía",
  apellidos: "Prueba",
  especialidad: "Fonoaudiología",
  colegiatura: "COL-0001",
  activo: true,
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
];

const syntheticIncidentFixture = {
  id_incidencia: 1,
  codigo_incidencia: "INC-0001",
  titulo: "Incidencia de prueba",
  descripcion: "Descripción sintética para smoke test",
  estado: "ABIERTA",
  prioridad: "MEDIA",
  categoria: "TECNICA",
  fecha_creacion: "2026-12-01T10:00:00Z",
  solicitante_nombre: "Usuario Prueba",
  notas: [],
  respuestas: [],
};

const syntheticAppointmentFixture = {
  id_reserva: 1,
  id_sesion: 1,
  id_paciente: 501,
  id_terapeuta: 201,
  paciente_nombre: "Mateo Mendoza",
  terapeuta_nombre: "Lucía Prueba",
  modalidad: "VIRTUAL",
  fecha_hora_inicio: "2026-12-05T10:00:00Z",
  fecha_hora_fin: "2026-12-05T10:45:00Z",
  estado: "CONFIRMADA",
  estado_reserva: "CONFIRMADA",
};

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

async function setupRoleMocks(page: Page, user: UserFixture) {
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    const method = req.method();
    if (method !== "GET") {
      return route.fulfill(jsonResponse({ ok: true, synthetic: true }, 200));
    }

    if (path.endsWith("/auth/me")) {
      return route.fulfill(jsonResponse(user));
    }

    if (path.endsWith("/terapeutas/me")) {
      return route.fulfill(jsonResponse(therapistProfileFixture));
    }

    if (path.endsWith("/pacientes")) {
      return route.fulfill(
        jsonResponse(patientsFixture, 200, {
          "X-Total-Count": String(patientsFixture.length),
          "Access-Control-Expose-Headers": "X-Total-Count",
        }),
      );
    }

    if (path.endsWith("/conversaciones/contactos")) {
      return route.fulfill(jsonResponse([]));
    }

    if (path.endsWith("/conversaciones")) {
      return route.fulfill(
        jsonResponse({
          items: [],
          next_before_id: null,
        }),
      );
    }

    const phonemeAnalyticsMatch = path.match(/\/pacientes\/(\d+)\/analiticas\/fonemas$/);
    if (phonemeAnalyticsMatch) {
      const idPaciente = Number(phonemeAnalyticsMatch[1]);
      const periodoDiasParam = Number(url.searchParams.get("periodo_dias"));
      const periodoDias = Number.isFinite(periodoDiasParam) && periodoDiasParam > 0 ? periodoDiasParam : 30;
      return route.fulfill(
        jsonResponse({
          id_paciente: idPaciente,
          periodo_dias: periodoDias,
          resultados_clinicos: [],
          practica_ludica: [],
          actividades_adaptativas: [],
        }),
      );
    }

    if (path.endsWith("/soporte/incidencias/1")) {
      return route.fulfill(jsonResponse(syntheticIncidentFixture));
    }

    if (path.endsWith("/agenda/citas/1") || path.endsWith("/citas/1")) {
      return route.fulfill(jsonResponse(syntheticAppointmentFixture));
    }

    return route.fulfill(jsonResponse([]));
  });
}

async function assertRouteRendersCleanly(page: Page, routePath: string) {
  const pageErrors: string[] = [];
  const onPageError = (error: Error) => {
    pageErrors.push(error.message);
  };
  page.on("pageerror", onPageError);

  try {
    await page.goto(routePath, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle").catch(() => {});

    await expect(page.locator("body")).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.trim().length, `La ruta ${routePath} debe renderizar contenido`).toBeGreaterThan(0);
    expect(bodyText, `La ruta ${routePath} no debe mostrar error boundary`).not.toMatch(
      /Algo salió mal|Ha ocurrido un error inesperado/i,
    );
    expect(pageErrors, `La ruta ${routePath} no debe lanzar pageerror`).toEqual([]);
  } finally {
    page.off("pageerror", onPageError);
  }
}

const THERAPIST_ROUTES = [
  "/terapeuta/sesion",
  "/terapeuta/sesion/espera/1/panel",
  "/terapeuta/agenda",
  "/terapeuta/mensajes",
  "/terapeuta/analiticas",
  "/terapeuta/valoraciones",
  "/terapeuta/config",
  "/terapeuta/datos-actividad",
  "/terapeuta/incidencias",
] as const;

const SUPPORT_ROUTES = [
  "/soporte",
  "/soporte/incidencias/1",
  "/soporte/config",
] as const;

test.describe("Route smoke: TERAPEUTA", () => {
  for (const routePath of THERAPIST_ROUTES) {
    test(`renders ${routePath} without pageerror`, async ({ page }) => {
      await setupRoleMocks(page, therapistUser);
      await assertRouteRendersCleanly(page, routePath);
    });
  }
});

test.describe("Route smoke: SOPORTE_TECNICO", () => {
  for (const routePath of SUPPORT_ROUTES) {
    test(`renders ${routePath} without pageerror`, async ({ page }) => {
      await setupRoleMocks(page, supportUser);
      await assertRouteRendersCleanly(page, routePath);
    });
  }
});
