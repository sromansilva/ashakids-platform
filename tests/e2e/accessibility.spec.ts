import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

type Role = "PADRE" | "TERAPEUTA" | "ADMIN" | "SOPORTE_TECNICO";
type ViewportName = "escritorio" | "movil";
type Scenario = "datos" | "vacio" | "error";

const patientFixture = {
  id_paciente: 501,
  nombres_paciente: "Nina",
  apellidos_paciente: "Prueba",
  activo: true,
};

const supportTicketFixture = {
  id_incidencia: 901,
  ticket: "QA-0901",
  tipo: "Seguridad y Acceso",
  titulo: "Acceso de prueba",
  descripcion: "Solicitud sintética para la auditoría de accesibilidad.",
  rol_solicitante: "TERAPEUTA",
  estado: "RECIBIDA",
  prioridad: 2,
  fecha_creacion: "2026-12-01T10:00:00.000Z",
  fecha_actualizacion: "2026-12-01T10:00:00.000Z",
};

const roleCases: Array<{
  role: Role;
  path: string;
  heading: RegExp;
  scenario: Scenario;
  control: RegExp;
}> = [
  {
    role: "PADRE",
    path: "/padre/welcome",
    heading: /¡Hola, Nina!/,
    scenario: "datos",
    control: /Jugar/,
  },
  {
    role: "TERAPEUTA",
    path: "/terapeuta",
    heading: /¡Hola,/,
    scenario: "vacio",
    control: /Actualizar panel/,
  },
  {
    role: "ADMIN",
    path: "/admin",
    heading: /Panel de administración/,
    scenario: "error",
    control: /Actualizar panel/,
  },
  {
    role: "SOPORTE_TECNICO",
    path: "/soporte/incidencias",
    heading: /Incidencias técnicas/,
    scenario: "datos",
    control: /Solicitar permisos a Administración/,
  },
];

const viewports: Array<{ name: ViewportName; width: number; height: number }> = [
  { name: "escritorio", width: 1440, height: 900 },
  { name: "movil", width: 390, height: 844 },
];

function userFixture(role: Role) {
  return {
    id_usuario: 700 + role.length,
    codigo_usuario: `qa-${role.toLowerCase()}`,
    email: `a11y-${role.toLowerCase()}@example.test`,
    nombres: role === "TERAPEUTA" ? "Terapeuta" : "Cuenta",
    apellidos: "Prueba",
    rol: role,
    roles: [role],
    activo: true,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

async function installSyntheticApi(page: Page, role: Role, scenario: Scenario) {
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/\/api\/v1(?=\/|$)/, "");

    if (path === "/auth/me") {
      await route.fulfill(jsonResponse(userFixture(role)));
      return;
    }

    if (path === "/pacientes") {
      if (role === "PADRE" && scenario === "error") {
        await route.fulfill(jsonResponse({ detail: "Error sintético de accesibilidad." }, 500));
      } else {
        await route.fulfill(jsonResponse(role === "PADRE" && scenario === "datos" ? [patientFixture] : []));
      }
      return;
    }

    if (path === "/pacientes/501/juegos") {
      await route.fulfill(jsonResponse({ id_paciente: 501, version: "fixture", mundos: [], medallas: [] }));
      return;
    }

    if (path === "/soporte/incidencias") {
      if (scenario === "error") {
        await route.fulfill(jsonResponse({ detail: "Error sintético de accesibilidad." }, 500));
      } else if (scenario === "vacio") {
        await route.fulfill(jsonResponse({ items: [], total: 0 }));
      } else {
        await route.fulfill(jsonResponse({ items: [supportTicketFixture], total: 1 }));
      }
      return;
    }

    if (path === "/usuarios" && role === "ADMIN" && scenario === "error") {
      await route.fulfill(jsonResponse({ detail: "Error sintético de accesibilidad." }, 500));
      return;
    }

    // Las listas del dashboard usan apiClient.page, que espera un arreglo JSON.
    // El resto de GETs se mantiene vacío para que la vista tenga datos sintéticos y previsibles.
    if (request.method() === "GET") {
      await route.fulfill(jsonResponse([]));
      return;
    }

    await route.fulfill(jsonResponse({}));
  });
}

async function installPublicSyntheticApi(page: Page) {
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/\/api\/v1(?=\/|$)/, "");

    if (path === "/auth/me") {
      await route.fulfill(jsonResponse({ detail: "Sesión no autenticada para la prueba pública." }, 401));
      return;
    }

    await route.fulfill(jsonResponse(request.method() === "GET" ? [] : {}));
  });
}

async function auditAxe(page: Page, testInfo: TestInfo, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  await testInfo.attach(`axe-${label}.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });

  // Se conserva el umbral de bloqueo de los checks públicos existentes; el adjunto
  // deja visibles también las infracciones serias, moderadas y menores para su triage.
  const critical = results.violations.filter((violation) => violation.impact === "critical");
  expect(critical, critical.map((violation) => violation.id).join(", ")).toEqual([]);
}

async function assertKeyboardFocus(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });

  let reachedByKeyboard = false;
  for (let index = 0; index < 60; index += 1) {
    await page.keyboard.press("Tab");
    if (await control.evaluate((element) => element === document.activeElement)) {
      reachedByKeyboard = true;
      break;
    }
  }

  expect(reachedByKeyboard, "El control principal debe alcanzarse con Tab.").toBe(true);
  const focusIndicator = await control.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0 || style.boxShadow !== "none";
  });
  expect(focusIndicator, "El foco de teclado debe tener un indicador visible.").toBe(true);
}

for (const viewport of viewports) {
  for (const roleCase of roleCases) {
    test(`${roleCase.role} · ${viewport.name} · estado ${roleCase.scenario}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await installSyntheticApi(page, roleCase.role, roleCase.scenario);
      await page.goto(roleCase.path, { waitUntil: "domcontentloaded" });

      await expect(page.getByRole("heading", { name: roleCase.heading }).first()).toBeVisible();

      if (roleCase.role === "PADRE") {
        await expect(page.getByRole("button", { name: roleCase.control })).toBeVisible();
      } else if (roleCase.role === "TERAPEUTA") {
        await expect(page.getByText("No tienes sesiones en curso.")).toBeVisible();
        await expect(page.getByText("No hay próximas citas registradas.")).toBeVisible();
      } else if (roleCase.role === "ADMIN") {
        await expect(page.getByText("No pudimos actualizar los registros.")).toBeVisible();
      } else {
        await expect(page.getByText("Acceso de prueba")).toBeVisible();
      }

      await auditAxe(page, testInfo, `${roleCase.role}-${viewport.name}-${roleCase.scenario}`);
      await assertKeyboardFocus(page, page.getByRole("button", { name: roleCase.control }).first());
      await testInfo.attach(`pantalla-${roleCase.role}-${viewport.name}.png`, {
        body: await page.screenshot({ fullPage: true, type: "png" }),
        contentType: "image/png",
      });
    });
  }
}

for (const viewport of viewports) {
  for (const scenario of ["vacio", "error"] as const) {
    test(`SOPORTE_TECNICO · ${viewport.name} · estado ${scenario}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await installSyntheticApi(page, "SOPORTE_TECNICO", scenario);
      await page.goto("/soporte/incidencias", { waitUntil: "domcontentloaded" });

      await expect(page.getByRole("heading", { name: /Incidencias técnicas/ }).first()).toBeVisible();
      if (scenario === "vacio") {
        await expect(page.getByText("Aún no hay incidencias técnicas")).toBeVisible();
      } else {
        await expect(page.getByText("Error sintético de accesibilidad.")).toBeVisible();
      }

      await auditAxe(page, testInfo, `SOPORTE_TECNICO-${viewport.name}-${scenario}`);
      await assertKeyboardFocus(page, page.getByRole("button", { name: /Solicitar permisos a Administración/ }));
    });
  }
}

test("landing pública no tiene violaciones críticas de accesibilidad", async ({ page }, testInfo) => {
  await installPublicSyntheticApi(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await auditAxe(page, testInfo, "landing-publica");
});

test("login pública no tiene violaciones críticas de accesibilidad", async ({ page }, testInfo) => {
  await installPublicSyntheticApi(page);
  await page.goto("/login", { waitUntil: "networkidle" });
  await auditAxe(page, testInfo, "login-publica");
});
