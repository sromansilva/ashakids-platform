import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..", "..");
const screenshotDir = path.join(
  repoRoot,
  "frontend",
  "output",
  "playwright",
  "admin-dashboard",
);

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

const adminUser = {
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

const patientsFixture = [
  {
    id_paciente: 101,
    nombres: "Lucía",
    apellidos: "Prueba",
    fecha_nacimiento: "2020-05-12",
    activo: true,
    id_tutor: 201,
  },
  {
    id_paciente: 102,
    nombres: "Mateo",
    apellidos: "Demo",
    fecha_nacimiento: "2019-09-03",
    activo: true,
    id_tutor: 202,
  },
];

const appointmentsFixture = [
  {
    id_reserva: 301,
    id_paciente: 101,
    id_terapeuta: 11,
    id_tratamiento: 401,
    fecha_hora_inicio: "2099-05-15T15:00:00Z",
    fecha_hora_fin: "2099-05-15T15:45:00Z",
    modalidad: "VIRTUAL",
    estado_reserva: "CONFIRMADA",
    tipo_cita: "TERAPIA",
    meet_estado: "LISTA",
    paciente_nombre: "Lucía Prueba",
    terapeuta_nombre: "Sofía Terapeuta",
    paciente: { id_paciente: 101, nombres: "Lucía", apellidos: "Prueba" },
    terapeuta: { id_usuario: 11, nombres: "Sofía", apellidos: "Terapeuta" },
  },
];

const adminReportsFixture = [
  {
    id_sesion: 901,
    paciente_nombre: "Lucía Prueba",
    fecha_sesion: "2026-12-01T15:00:00Z",
    estado_reporte: "FIRMADO",
  },
];

const accountsFixture = [
  adminUser,
  {
    id_usuario: 11,
    codigo_usuario: "qa-terapeuta",
    email: "terapeuta@example.test",
    nombres: "Sofía",
    apellidos: "Terapeuta",
    rol: "TERAPEUTA",
    roles: ["TERAPEUTA"],
    activo: true,
    estado_cuenta: "ACTIVA",
  },
  {
    id_usuario: 201,
    codigo_usuario: "qa-padre",
    email: "familia@example.test",
    nombres: "Carlos",
    apellidos: "Tutor",
    rol: "PADRE",
    roles: ["PADRE"],
    activo: true,
    estado_cuenta: "ACTIVA",
  },
];

async function setupAdminDashboardMocks(page: Page) {
  const mutations: Array<{ method: string; url: string }> = [];
  const reads: string[] = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      mutations.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked mutation ${method} ${path}` }, 405),
      );
    }

    if (method === "GET" || method === "HEAD") {
      reads.push(path);

      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      if (path.endsWith("/pacientes")) {
        return route.fulfill(
          jsonResponse(patientsFixture, 200, {
            "X-Total-Count": String(patientsFixture.length),
          }),
        );
      }
      if (path.endsWith("/citas")) {
        return route.fulfill(
          jsonResponse(appointmentsFixture, 200, {
            "X-Total-Count": String(appointmentsFixture.length),
          }),
        );
      }
      if (path.endsWith("/sesiones/reportes/admin")) {
        return route.fulfill(
          jsonResponse(adminReportsFixture, 200, {
            "X-Total-Count": String(adminReportsFixture.length),
          }),
        );
      }
      if (path.endsWith("/usuarios")) {
        return route.fulfill(
          jsonResponse(accountsFixture, 200, {
            "X-Total-Count": String(accountsFixture.length),
          }),
        );
      }
    }

    return route.fulfill(
      jsonResponse({ detail: `Unexpected ${method} ${path}` }, 404),
    );
  });

  return {
    mutations,
    reads,
  };
}

const viewports = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

test.describe("ADM-01 Admin dashboard visual read-only", () => {
  for (const vp of viewports) {
    test(`renders /admin cleanly at ${vp.name} without writes or overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { mutations } = await setupAdminDashboardMocks(page);

      await page.goto("/admin", { waitUntil: "networkidle" });

      await expect(
        page.getByRole("heading", { name: "Panel de administración" }),
      ).toBeVisible();

      const summary = page.getByLabel("Resumen de registros");
      await expect(summary).toBeVisible();
      await expect(summary.getByText("Pacientes activos")).toBeVisible();
      await expect(summary.getByText("Citas por comenzar hoy")).toBeVisible();
      await expect(summary.getByText("Reportes guardados")).toBeVisible();
      await expect(summary.getByText("Cuentas activas")).toBeVisible();

      if (vp.width >= 768) {
        await expect(page.locator("aside nav").first()).toBeVisible();
      } else {
        await expect(
          page.getByRole("button", { name: /menú|navegación/i }).first(),
        ).toBeVisible();
      }

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

      await page.screenshot({
        path: path.join(screenshotDir, `admin-dashboard-${vp.name}.png`),
        fullPage: true,
      });

      expect(mutations).toHaveLength(0);
    });
  }

  test("verifies /admin/dashboard renders the same admin dashboard view without writes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { mutations } = await setupAdminDashboardMocks(page);

    await page.goto("/admin/dashboard", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { name: "Panel de administración" }),
    ).toBeVisible();
    await expect(page.getByLabel("Resumen de registros")).toBeVisible();

    expect(mutations).toHaveLength(0);
  });
});
