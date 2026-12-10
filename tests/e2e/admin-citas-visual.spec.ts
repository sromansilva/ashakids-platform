import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "admin-citas");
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

const appointmentFixture = {
  id_reserva: 501,
  id_paciente: 101,
  id_terapeuta: 201,
  id_tratamiento: 301,
  id_sesion: 901,
  tipo_cita: "TERAPIA",
  paciente_nombre: "Mateo Rivera",
  terapeuta_nombre: "Lic. Valeria Paredes",
  fecha_hora_inicio: "2026-12-10T15:00:00Z",
  fecha_hora_fin: "2026-12-10T15:45:00Z",
  modalidad: "VIRTUAL",
  localizacion: null,
  estado_reserva: "CONFIRMADA",
  estado_sesion: "FINALIZADA",
  fecha_creacion: "2026-12-01T10:00:00Z",
  puede_editar: false,
  meet_url: null,
  meet_origen: "AUTOMATICA",
  meet_automatico_configurado: true,
  meet_estado: "LISTO",
  puede_reconciliar_meet: false,
  reunion_disponible: false,
  modo_prueba_disponible: false,
};

const reportFixture = {
  id_reporte: 701,
  id_sesion: 901,
  estado_reporte: "FIRMADO",
  fecha_firma: "2026-12-10T16:00:00Z",
  firmado_por: "Lic. Valeria Paredes",
  observaciones_iniciales: "Paciente colaboró activamente en ejercicios de articulación /r/.",
  objetivos_trabajados: "Producción de fonema /r/ en posición inicial.",
  nivel_ayuda: "2",
  proximos_pasos: "Practicar tarjetas 10 minutos al día.",
};

async function setupAdminCitasMocks(page: Page) {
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
      return route.fulfill(
        jsonResponse({ detail: `Method ${method} not allowed in read-only visual test` }, 405),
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

    if (pathname.endsWith("/citas")) {
      return route.fulfill(jsonResponse([appointmentFixture], 200, { "X-Total-Count": "1" }));
    }

    if (pathname.endsWith("/sesiones/901/reporte")) {
      return route.fulfill(jsonResponse(reportFixture));
    }

    return route.fulfill(jsonResponse({ detail: `Unmocked GET ${pathname}` }, 404));
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

async function expectInsideViewport(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  }
}

test.describe("Admin citas visual audit (read-only)", () => {
  for (const vp of VIEWPORTS) {
    test(`lista y modal Detalle de cita en ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupAdminCitasMocks(page);

      await page.goto("/admin/citas", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { name: "Citas: reservas programadas" }),
      ).toBeVisible();
      await expect(page.locator('[aria-label="Resumen de citas cargadas"]')).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText: "Mostrando 1 de 1 citas." })).toBeVisible();
      await expect(page.getByText("Mateo Rivera").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Todas" })).toBeVisible();

      const modalitySelect = page.getByLabel("Modalidad");
      await expect(modalitySelect).toBeVisible();
      await expect(modalitySelect).toHaveValue("");
      await expect(modalitySelect.locator("option:checked")).toHaveText("Todas");

      await expect(page.getByRole("dialog")).toHaveCount(0);

      const detalleButton = page.getByRole("button", { name: "Detalle" }).first();
      await expectInsideViewport(page, detalleButton);
      await expectNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(screenshotDir, `admin-citas-list-${vp.name}.png`),
        fullPage: true,
      });

      await detalleButton.click();

      const dialog = page.getByRole("dialog", { name: "Detalle de cita" });
      await expect(page.getByRole("dialog")).toHaveCount(1);
      await expect(dialog).toBeVisible();
      await expectInsideViewport(page, dialog.getByText("Mateo Rivera").first());
      await expectInsideViewport(page, dialog.getByText("Lic. Valeria Paredes").first());
      await expectNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(screenshotDir, `admin-citas-detail-${vp.name}.png`),
        fullPage: true,
      });

      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }
});
