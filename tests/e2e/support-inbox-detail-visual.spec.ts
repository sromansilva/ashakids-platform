import { expect, test, type Page } from "@playwright/test";

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

const supportUser = {
  id_usuario: 3,
  codigo_usuario: "qa-soporte",
  email: "soporte@example.test",
  nombres: "Carlos",
  apellidos: "Soporte",
  rol: "SOPORTE_TECNICO" as const,
  roles: ["SOPORTE_TECNICO"] as const,
  activo: true,
  estado_cuenta: "ACTIVA" as const,
};

const ticketsFixture = [
  {
    id_incidencia: 101,
    ticket: "INC-00101",
    tipo: "Audio / Micrófono",
    titulo: "Fallo de micrófono en sesión",
    descripcion: "El micrófono local no responde en el navegador durante la videollamada.",
    rol_solicitante: "TERAPEUTA",
    estado: "RECIBIDA",
    prioridad: 3,
    fecha_creacion: "2026-12-01T09:00:00Z",
    fecha_actualizacion: "2026-12-01T09:00:00Z",
  },
  {
    id_incidencia: 102,
    ticket: "INC-00102",
    tipo: "Acceso / Sesión",
    titulo: "Error al abrir enlace de Meet",
    descripcion: "La terapeuta reporta pantalla en blanco al intentar abrir la sala.",
    rol_solicitante: "TERAPEUTA",
    estado: "EN_REVISION",
    prioridad: 2,
    fecha_creacion: "2026-12-02T14:30:00Z",
    fecha_actualizacion: "2026-12-02T15:00:00Z",
  },
];

const notesFixture = [
  {
    id_nota: 1,
    contenido: "Revisando permisos de audio del navegador.",
    interna: false,
    autor_nombre: "Carlos Soporte",
    autor_rol: "SOPORTE_TECNICO",
    fecha_creacion: "2026-12-01T09:15:00Z",
  },
  {
    id_nota: 2,
    contenido: "Nota interna: verificar versión de Chrome en el equipo.",
    interna: true,
    autor_nombre: "Carlos Soporte",
    autor_rol: "SOPORTE_TECNICO",
    fecha_creacion: "2026-12-01T09:20:00Z",
  },
];

interface MockOptions {
  mode?: "data" | "empty" | "error";
}

async function setupSupportMocks(page: Page, options: MockOptions = {}) {
  const mode = options.mode ?? "data";

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      return route.fulfill(jsonResponse({ message: "Method Not Allowed" }, 405));
    }

    if (path === "/api/v1/auth/me") {
      return route.fulfill(jsonResponse(supportUser));
    }

    if (path === "/api/v1/soporte/incidencias") {
      if (mode === "error") {
        return route.fulfill(jsonResponse({ message: "Error simulado al cargar la bandeja." }, 500));
      }
      if (mode === "empty") {
        return route.fulfill(jsonResponse({ items: [], total: 0 }));
      }
      return route.fulfill(jsonResponse({ items: ticketsFixture, total: ticketsFixture.length }));
    }

    const detailMatch = path.match(/^\/api\/v1\/soporte\/incidencias\/(\d+)$/);
    if (detailMatch) {
      const id = Number(detailMatch[1]);
      const ticket = ticketsFixture.find((item) => item.id_incidencia === id);
      if (!ticket) {
        return route.fulfill(jsonResponse({ message: "Incidencia no encontrada." }, 404));
      }
      return route.fulfill(jsonResponse(ticket));
    }

    const notesMatch = path.match(/^\/api\/v1\/soporte\/incidencias\/(\d+)\/notas$/);
    if (notesMatch) {
      return route.fulfill(jsonResponse({ items: notesFixture }));
    }

    if (path === "/api/v1/soporte/escalamientos") {
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (path === "/api/v1/notificaciones") {
      return route.fulfill(jsonResponse({ items: [], total_no_leidas: 0 }));
    }

    return route.fulfill(jsonResponse({ items: [], total: 0 }));
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
}

async function assertMinTouchTarget(page: Page, selector: string) {
  const locator = page.locator(selector).first();
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThanOrEqual(44);
}

const viewports = [
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1440x900", width: 1440, height: 900 },
];

test.describe("SOP-01 bandeja y SOP-02 detalle visual", () => {
  test("estados vacío y error en bandeja /soporte/incidencias", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    await setupSupportMocks(page, { mode: "empty" });
    await page.goto("/soporte/incidencias");
    await expect(page.getByText("Aún no hay incidencias técnicas")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath("sop-01-empty-1440x900.png") });

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await setupSupportMocks(page, { mode: "error" });
    await page.reload();
    await expect(page.getByText("Error simulado al cargar la bandeja.")).toBeVisible();
    await assertMinTouchTarget(page, 'button:has-text("Reintentar")');
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath("sop-01-error-1440x900.png") });
  });

  for (const vp of viewports) {
    test(`bandeja, navegación lista-detalle-retorno y foco en ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupSupportMocks(page, { mode: "data" });

      await page.goto("/soporte/incidencias");
      const headerTitle = page.locator("header").getByText("Casos", { exact: true });
      await expect(headerTitle).toBeVisible();
      if (vp.name === "360x800") {
        const titleOverflow = await headerTitle.evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(titleOverflow).toBeLessThanOrEqual(0);
      }
      await expect(page.getByRole("heading", { name: "Incidencias técnicas" })).toBeVisible();
      await expect(page.getByText("INC-00101")).toBeVisible();
      await expect(page.getByText("Fallo de micrófono en sesión")).toBeVisible();

      // Verificar foco en pestaña principal y controles >= 44px
      const technicalTab = page.getByRole("tab", { name: "Bandeja técnica" });
      await technicalTab.focus();
      await expect(technicalTab).toBeFocused();
      await assertMinTouchTarget(page, 'button[role="tab"]');
      await assertMinTouchTarget(page, 'button:has-text("Actualizar")');
      await assertMinTouchTarget(page, 'button:has-text("INC-00101")');
      await assertNoHorizontalOverflow(page);

      await page.screenshot({ path: testInfo.outputPath(`sop-01-inbox-${vp.name}.png`) });

      // Abrir detalle en panel y navegar a vista completa /soporte/incidencias/101
      await page.getByRole("button", { name: /INC-00101/ }).click();
      const openFullLink = page.getByRole("link", { name: "Abrir en vista completa" });
      await expect(openFullLink).toBeVisible();
      await assertMinTouchTarget(page, 'a[aria-label="Abrir en vista completa"]');
      await openFullLink.click();

      await expect(page).toHaveURL(/\/soporte\/incidencias\/101$/);
      await expect(page.getByRole("heading", { name: "Detalle de incidencia" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Fallo de micrófono en sesión" })).toBeVisible();
      await expect(page.getByText("Revisando permisos de audio del navegador.")).toBeVisible();

      await assertMinTouchTarget(page, 'a:has-text("Volver a incidencias")');
      await assertMinTouchTarget(page, 'select[aria-label="Estado"]');
      await assertNoHorizontalOverflow(page);

      await page.screenshot({ path: testInfo.outputPath(`sop-02-detail-${vp.name}.png`) });

      // Retorno a bandeja
      await page.getByRole("link", { name: /Volver a incidencias/ }).click();
      await expect(page).toHaveURL(/\/soporte\/incidencias$/);
      await expect(page.getByText("INC-00101")).toBeVisible();
    });
  }
});
