import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ headless: false });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "admin-operation");
fs.mkdirSync(screenshotDir, { recursive: true });

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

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
  email: "admin.sintetico@example.test",
  nombres: "Admin",
  apellidos: "Sintético",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const syntheticIncidents = [
  {
    id_incidencia: 101,
    codigo: "INC-00101",
    ticket: "INC-00101",
    titulo: "Audio intermitente en sala virtual",
    tipo: "Técnica",
    categoria: "Audio",
    descripcion: "Reporte sintético de prueba para validar la vista de operación.",
    estado: "RECIBIDA",
    prioridad: "MEDIA",
    area_destino: "ADMINISTRACION",
    rol_reportante: "TERAPEUTA",
    nombre_reportante: "Terapeuta Sintético",
    fecha_creacion: "2026-12-07T10:00:00Z",
  },
  {
    id_incidencia: 102,
    codigo: "INC-00102",
    ticket: "INC-00102",
    titulo: "Consulta sobre horario de sesión",
    tipo: "Operativa",
    categoria: "Agenda",
    descripcion: "Segundo reporte sintético en atención.",
    estado: "EN ATENCIÓN",
    prioridad: "BAJA",
    area_destino: "ADMINISTRACION",
    rol_reportante: "PADRE",
    nombre_reportante: "Familia Sintética",
    fecha_creacion: "2026-12-06T15:30:00Z",
  },
];

interface TerapeutaOption {
  id_terapeuta: number;
  nombre: string;
  especialidad: string;
}

interface MockOptions {
  terapeutas?: TerapeutaOption[];
}

async function setupAdminOperationMocks(page: Page, options: MockOptions = {}) {
  let mutationCount = 0;
  const unknownGetRequests: string[] = [];
  const terapeutas = options.terapeutas ?? [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLoopback =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";

    if (!isLoopback) {
      return route.abort("blockedbyclient");
    }

    const method = req.method().toUpperCase();
    if (method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE") {
      mutationCount += 1;
      return route.fulfill(
        jsonResponse({ detail: `Method ${method} not allowed in read-only test` }, 405),
      );
    }

    if (method !== "GET" && method !== "HEAD") {
      return route.fulfill(jsonResponse({ detail: `Method ${method} not allowed` }, 405));
    }

    const pathname = url.pathname;
    if (!pathname.startsWith("/api/")) {
      return route.continue();
    }

    if (pathname.endsWith("/auth/me")) {
      return route.fulfill(jsonResponse(adminUser));
    }

    if (pathname.endsWith("/notificaciones")) {
      return route.fulfill(jsonResponse([]));
    }

    if (pathname.endsWith("/admin/solicitudes-acceso")) {
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (pathname.endsWith("/admin/incidencias") || pathname.endsWith("/incidencias/recibidas/admin")) {
      return route.fulfill(jsonResponse({ items: syntheticIncidents, total: syntheticIncidents.length }));
    }

    if (pathname.endsWith("/incidencias/mis-incidencias")) {
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (/\/incidencias\/\d+\/notas$/.test(pathname)) {
      return route.fulfill(jsonResponse({ items: [] }));
    }

    if (pathname.endsWith("/incidencias/terapeutas-relacionados")) {
      return route.fulfill(jsonResponse({ previos: [], disponibles: terapeutas }));
    }

    unknownGetRequests.push(`${pathname}${url.search}`);
    return route.fulfill(jsonResponse({ detail: `Unmocked GET ${pathname}` }, 404));
  });

  return {
    getMutationCount: () => mutationCount,
    getUnknownGetRequests: () => unknownGetRequests,
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

async function assertTouchTarget(locator: Locator, label: string) {
  const box = await locator.boundingBox();
  expect(box, `Bounding box missing for ${label}`).not.toBeNull();
  if (box) {
    expect(box.width, `${label} width >= 44`).toBeGreaterThanOrEqual(44);
    expect(box.height, `${label} height >= 44`).toBeGreaterThanOrEqual(44);
  }
}

test.describe("ADM-08 /admin/operacion read-only headed coverage", () => {
  for (const vp of VIEWPORTS) {
    test(`renders list and incident modal cleanly at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupAdminOperationMocks(page);

      await page.goto("/admin/operacion", { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { name: "Incidencias y soporte" })).toBeVisible();
      const incidentTrigger = page.locator("button:visible").filter({ hasText: /INC-00101|Ver detalle/i }).first();
      await expect(incidentTrigger).toBeVisible();

      await assertNoHorizontalOverflow(page);

      const tabRecibidas = page.getByRole("button", { name: /Incidencias recibidas/i });
      const filterTodas = page.getByRole("button", { name: "Todas", exact: true });
      await assertTouchTarget(tabRecibidas, "Tab Incidencias recibidas");
      await assertTouchTarget(filterTodas, "Filter Todas");

      const listShot = path.join(screenshotDir, `admin-operacion-list-${vp.name}.png`);
      await page.screenshot({ path: listShot, fullPage: true });
      await testInfo.attach(`admin-operacion-list-${vp.name}`, {
        path: listShot,
        contentType: "image/png",
      });

      await incidentTrigger.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await assertNoHorizontalOverflow(page);

      const modalShot = path.join(screenshotDir, `admin-operacion-modal-${vp.name}.png`);
      await page.screenshot({ path: modalShot, fullPage: true });
      await testInfo.attach(`admin-operacion-modal-${vp.name}`, {
        path: modalShot,
        contentType: "image/png",
      });

      expect(mocks.getUnknownGetRequests()).toEqual([]);
      expect(mocks.getMutationCount()).toBe(0);
    });
  }

  test("updates aria-pressed for tabs and status filters", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminOperationMocks(page);

    await page.goto("/admin/operacion", { waitUntil: "networkidle" });

    const tabRecibidas = page.getByRole("button", { name: /Incidencias recibidas/i });
    const tabEnviar = page.getByRole("button", { name: /Reportar a Soporte Técnico/i });
    const tabHistorial = page.getByRole("button", { name: /Reportes que envié a Soporte/i });

    await expect(tabRecibidas).toHaveAttribute("aria-pressed", "true");
    await expect(tabEnviar).toHaveAttribute("aria-pressed", "false");
    await expect(tabHistorial).toHaveAttribute("aria-pressed", "false");

    const filterTodas = page.getByRole("button", { name: "Todas", exact: true });
    const filterRecibidas = page.getByRole("button", { name: "Recibidas", exact: true });
    const filterEnAtencion = page.getByRole("button", { name: "En atención", exact: true });
    const filterResueltas = page.getByRole("button", { name: "Resueltas", exact: true });

    await expect(filterTodas).toHaveAttribute("aria-pressed", "true");
    await expect(filterRecibidas).toHaveAttribute("aria-pressed", "false");

    await filterRecibidas.click();
    await expect(filterTodas).toHaveAttribute("aria-pressed", "false");
    await expect(filterRecibidas).toHaveAttribute("aria-pressed", "true");

    await filterEnAtencion.click();
    await expect(filterRecibidas).toHaveAttribute("aria-pressed", "false");
    await expect(filterEnAtencion).toHaveAttribute("aria-pressed", "true");

    await filterResueltas.click();
    await expect(filterEnAtencion).toHaveAttribute("aria-pressed", "false");
    await expect(filterResueltas).toHaveAttribute("aria-pressed", "true");

    await tabEnviar.click();
    await expect(tabRecibidas).toHaveAttribute("aria-pressed", "false");
    await expect(tabEnviar).toHaveAttribute("aria-pressed", "true");

    await tabHistorial.click();
    await expect(tabEnviar).toHaveAttribute("aria-pressed", "false");
    await expect(tabHistorial).toHaveAttribute("aria-pressed", "true");

    expect(mocks.getUnknownGetRequests()).toEqual([]);
    expect(mocks.getMutationCount()).toBe(0);
  });

  test("redirection to TERAPEUTA disables confirm when therapist list is empty and labels both selects", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminOperationMocks(page, { terapeutas: [] });

    await page.goto("/admin/operacion", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Ver detalle/i }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: /Redirigir/i }).click();

    const areaSelect = dialog.getByLabel("Área de destino");
    await expect(areaSelect).toBeVisible();
    await areaSelect.selectOption("TERAPEUTA");

    const therapistSelect = dialog.getByLabel("Seleccionar Terapeuta");
    await expect(therapistSelect).toBeVisible();
    await expect(therapistSelect).toContainText("No hay terapeutas disponibles");

    const confirmBtn = dialog.getByRole("button", { name: /Confirmar redirección/i });
    await expect(confirmBtn).toBeDisabled();

    expect(mocks.getUnknownGetRequests()).toEqual([]);
    expect(mocks.getMutationCount()).toBe(0);
  });

  test("redirection to TERAPEUTA enables confirm when an active therapist is available without submitting", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminOperationMocks(page, {
      terapeutas: [
        {
          id_terapeuta: 12,
          nombre: "Lic. Elena Vargas",
          especialidad: "Lenguaje",
        },
      ],
    });

    await page.goto("/admin/operacion", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Ver detalle/i }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: /Redirigir/i }).click();

    const areaSelect = dialog.getByLabel("Área de destino");
    await expect(areaSelect).toBeVisible();
    await areaSelect.selectOption("TERAPEUTA");

    const therapistSelect = dialog.getByLabel("Seleccionar Terapeuta");
    await expect(therapistSelect).toBeVisible();
    await expect(therapistSelect).toBeEnabled();
    await expect(therapistSelect).toContainText("Lic. Elena Vargas (Lenguaje)");

    const confirmBtn = dialog.getByRole("button", { name: /Confirmar redirección/i });
    await expect(confirmBtn).toBeEnabled();

    expect(mocks.getUnknownGetRequests()).toEqual([]);
    expect(mocks.getMutationCount()).toBe(0);
  });
});
