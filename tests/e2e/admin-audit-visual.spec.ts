import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "admin-auditoria");
fs.mkdirSync(screenshotDir, { recursive: true });

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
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
  email: "admin@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const HIDDEN_EMAIL_VALUE = "privado.familia@example.test";
const HIDDEN_CLINICAL_VALUE = "Detalle clinico reservado sin exposicion";

const auditItemsFixture = [
  {
    id_auditoria: 1001,
    fecha_evento: "2026-12-07T10:15:00Z",
    accion: "UPDATE",
    nombre_tabla: "usuarios",
    nombre_entidad: "412",
    actor: "Admin Prueba",
    email: HIDDEN_EMAIL_VALUE,
    detalle_clinico: HIDDEN_CLINICAL_VALUE,
    cambios_seguros: [
      {
        campo: "nombres",
        etiqueta: "Nombres",
        anterior: null,
        nuevo: null,
        solo_campo_modificado: true,
      },
      {
        campo: "email",
        etiqueta: "Correo electrónico",
        anterior: null,
        nuevo: null,
        solo_campo_modificado: true,
      },
    ],
  },
  {
    id_auditoria: 1002,
    fecha_evento: "2026-12-07T09:30:00Z",
    accion: "UPDATE",
    nombre_tabla: "pacientes",
    nombre_entidad: "205",
    actor: "Lic. Valeria Paredes",
    email: HIDDEN_EMAIL_VALUE,
    detalle_clinico: HIDDEN_CLINICAL_VALUE,
    cambios_seguros: [
      {
        campo: "activo",
        etiqueta: "Estado activo",
        anterior: false,
        nuevo: true,
      },
    ],
  },
  {
    id_auditoria: 1003,
    fecha_evento: "2026-12-06T16:45:00Z",
    accion: "INSERT",
    nombre_tabla: "sesiones",
    nombre_entidad: "890",
    actor: "Admin Prueba",
    cambios_seguros: [],
  },
];

interface AuditMockOptions {
  failFirstAuditCall?: boolean;
  emptyAudit?: boolean;
}

async function setupAdminAuditMocks(page: Page, options: AuditMockOptions = {}) {
  let mutationCount = 0;
  let auditCalls = 0;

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
    if (method !== "GET" && method !== "HEAD") {
      mutationCount += 1;
      return route.fulfill(
        jsonResponse({ detail: `Method ${method} not allowed in read-only audit test` }, 405),
      );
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

    if (pathname.endsWith("/admin/auditoria")) {
      auditCalls += 1;
      if (options.failFirstAuditCall && auditCalls === 1) {
        return route.fulfill(jsonResponse({ detail: "Error temporal de auditoría" }, 500));
      }
      if (options.emptyAudit) {
        return route.fulfill(jsonResponse({ items: [], total: 0, hasMore: false }));
      }
      return route.fulfill(
        jsonResponse({
          items: auditItemsFixture,
          total: auditItemsFixture.length,
          hasMore: false,
        }),
      );
    }

    return route.fulfill(jsonResponse({ detail: `Unmocked GET ${pathname}` }, 404));
  });

  return {
    getMutationCount: () => mutationCount,
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("ADMIN /admin/auditoria read-only visual & interaction audit", () => {
  for (const vp of VIEWPORTS) {
    test(`renders and interacts cleanly at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupAdminAuditMocks(page);

      await page.goto("/admin/auditoria", { waitUntil: "networkidle" });

      await expect(page.getByRole("heading", { name: "Auditoría y seguridad" })).toBeVisible();
      await assertNoHorizontalOverflow(page);

      // Etiquetas KPI responsivas y nombre accesible del grupo
      for (const fullLabel of ["Total de eventos", "Creaciones", "Actualizaciones", "Eliminaciones"]) {
        await expect(page.getByRole("group", { name: new RegExp(`^${fullLabel}:`) })).toBeVisible();
      }
      if (vp.width < 640) {
        for (const shortLabel of ["Eventos", "Creados", "Cambios", "Bajas"]) {
          await expect(page.getByText(shortLabel, { exact: true })).toBeVisible();
        }
        for (const fullLabel of ["Total de eventos", "Creaciones", "Actualizaciones", "Eliminaciones"]) {
          await expect(page.getByText(fullLabel, { exact: true })).toBeHidden();
        }
        await expect(page.getByText("En el sistema", { exact: true })).toBeHidden();
      } else {
        for (const fullLabel of ["Total de eventos", "Creaciones", "Actualizaciones", "Eliminaciones"]) {
          await expect(page.getByText(fullLabel, { exact: true })).toBeVisible();
        }
        await expect(page.getByText("En el sistema", { exact: true })).toBeVisible();
      }

      // Categorías visibles
      await expect(page.getByRole("button", { name: /^Todos \d+$/ })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Usuarios \d+$/ })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Pacientes \d+$/ })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Otros módulos \d+$/ })).toBeVisible();

      await page.screenshot({
        path: path.join(screenshotDir, `admin-auditoria-list-${vp.name}.png`),
        fullPage: true,
      });

      // Filtrado por categoría
      await page.getByRole("button", { name: /^Pacientes \d+$/ }).click();
      await expect(page.getByText(/1 evento visible/)).toBeVisible();

      // Volver a Todos y usar búsqueda
      await page.getByRole("button", { name: /^Todos \d+$/ }).click();
      const searchInput = page.getByRole("textbox").first();
      await searchInput.fill("412");
      await expect(page.getByText(/1 evento visible/)).toBeVisible();
      await searchInput.fill("");
      await expect(page.getByText(/3 eventos visibles/)).toBeVisible();

      // Abrir detalle en SplitView
      await page.getByRole("button", { name: "Ver detalle" }).first().click();
      const detailRegion = page.getByLabel("Detalle del evento de auditoría");
      await expect(detailRegion).toBeVisible();
      await expect(detailRegion.getByText("ID Evento")).toBeVisible();
      await expect(detailRegion.getByText("Actor")).toBeVisible();
      await expect(detailRegion.getByText("Tabla y registro")).toBeVisible();
      await expect(detailRegion.getByText("Acción técnica")).toBeVisible();
      await expect(detailRegion.getByText("Fecha y hora")).toBeVisible();
      await expect(detailRegion.getByText("Cambios operativos")).toBeVisible();
      await expect(detailRegion.getByText("Nombres", { exact: true })).toBeVisible();
      await expect(detailRegion.getByText("Correo electrónico", { exact: true })).toBeVisible();
      await expect(detailRegion.getByText("Campo actualizado")).toHaveCount(2);
      await expect(detailRegion.getByText("Campo actualizado").first()).toBeVisible();

      // Verificar que campos extra sintéticos de email y detalle clínico no aparecen en el DOM
      await expect(page.locator("body")).not.toContainText(HIDDEN_EMAIL_VALUE);
      await expect(page.locator("body")).not.toContainText(HIDDEN_CLINICAL_VALUE);
      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(screenshotDir, `admin-auditoria-detail-${vp.name}.png`),
        fullPage: true,
      });

      // Botón Volver a auditoría en mobile/tablet si está visible
      const backBtn = page.getByRole("button", { name: /Volver a auditoría/i });
      if (await backBtn.isVisible()) {
        await backBtn.click();
        await expect(detailRegion).toBeHidden();
      }

      expect(mocks.getMutationCount()).toBe(0);
    });
  }

  test("handles initial error with retry and empty state", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminAuditMocks(page, { failFirstAuditCall: true });

    await page.goto("/admin/auditoria", { waitUntil: "networkidle" });
    await expect(page.getByText(/No se pudo cargar el registro/i)).toBeVisible();

    await page.screenshot({
      path: path.join(screenshotDir, "admin-auditoria-error-1440x900.png"),
      fullPage: true,
    });

    await page.getByRole("button", { name: /Reintentar/i }).click();
    await expect(page.getByText(/3 eventos visibles/)).toBeVisible();
    expect(mocks.getMutationCount()).toBe(0);
  });

  test("renders empty state when there are no audit events", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminAuditMocks(page, { emptyAudit: true });

    await page.goto("/admin/auditoria", { waitUntil: "networkidle" });
    await expect(page.getByText("Todavía no hay operaciones registradas")).toBeVisible();

    await page.screenshot({
      path: path.join(screenshotDir, "admin-auditoria-empty-1440x900.png"),
      fullPage: true,
    });

    expect(mocks.getMutationCount()).toBe(0);
  });
});
