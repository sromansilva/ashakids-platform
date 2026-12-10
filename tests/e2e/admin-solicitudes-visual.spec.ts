import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const SCREENSHOT_DIR = path.join(
  REPO_ROOT,
  "frontend",
  "output",
  "playwright",
  "admin-solicitudes",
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
  email: "admin.prueba@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const pendingSolicitudesFixture = [
  {
    id_solicitud: 501,
    telefono: "+51999000111",
    nombres: "Camila",
    apellidos: "Ejemplo Uno",
    dni: "00000111",
    email: "camila.ejemplo@example.test",
    estado: "PENDIENTE",
    consentimiento_en: "2026-12-01T10:00:00Z",
    id_usuario_creado: null,
    revisado_por: null,
    revisado_en: null,
    correo_estado: null,
    aviso_whatsapp_estado: null,
    motivo_rechazo: null,
    dni_verificacion_estado: null,
    dni_verificado_en: null,
    ultimo_mensaje_en: "2026-12-01T10:05:00Z",
    creado_en: "2026-12-01T10:00:00Z",
  },
  {
    id_solicitud: 502,
    telefono: "+51999000222",
    nombres: "Mateo",
    apellidos: "Ejemplo Dos",
    dni: "00000222",
    email: "mateo.ejemplo@example.test",
    estado: "PENDIENTE",
    consentimiento_en: "2026-12-02T11:00:00Z",
    id_usuario_creado: null,
    revisado_por: null,
    revisado_en: null,
    correo_estado: null,
    aviso_whatsapp_estado: null,
    motivo_rechazo: null,
    dni_verificacion_estado: null,
    dni_verificado_en: null,
    ultimo_mensaje_en: "2026-12-02T11:10:00Z",
    creado_en: "2026-12-02T11:00:00Z",
  },
];

async function setupAdminSolicitudesMocks(page: Page) {
  const mutations: Array<{ method: string; url: string }> = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const reqPath = url.pathname;
    const method = req.method();

    if (!reqPath.startsWith("/api/")) {
      return route.continue();
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      mutations.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked mutation ${method} ${reqPath}` }, 405),
      );
    }

    if (method === "GET") {
      if (reqPath.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (reqPath.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      if (reqPath.endsWith("/admin/solicitudes-acceso")) {
        return route.fulfill(
          jsonResponse({
            items: pendingSolicitudesFixture,
            total: pendingSolicitudesFixture.length,
          }),
        );
      }
      return route.fulfill(jsonResponse({}));
    }

    return route.fulfill(jsonResponse({ detail: "Method not allowed" }, 405));
  });

  return { mutations };
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

const VIEWPORTS = [
  { name: "mobile-360x800", width: 360, height: 800, isSplitView: false },
  { name: "tablet-768x900", width: 768, height: 900, isSplitView: false },
  { name: "desktop-1440x900", width: 1440, height: 900, isSplitView: true },
] as const;

test.describe("Admin Solicitudes Visual Audit (Read-Only)", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  for (const vp of VIEWPORTS) {
    test(`lista y detalle de solicitud pendiente en ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { mutations } = await setupAdminSolicitudesMocks(page);

      await page.goto("/admin/solicitudes", { waitUntil: "domcontentloaded" });

      // Validar título, filtros/totales, lista visible y 0 dialogs
      await expect(page.getByRole("heading", { name: /solicitudes/i }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: /pendientes/i })).toBeVisible();
      await expect(page.getByRole("button", { name: /aprobadas/i })).toBeVisible();
      await expect(page.getByRole("button", { name: /rechazadas/i })).toBeVisible();
      await expect(page.getByText("Camila Ejemplo Uno")).toBeVisible();
      await expect(page.getByText("Mateo Ejemplo Dos")).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);

      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `solicitudes-lista-${vp.name}.png`),
        fullPage: false,
      });

      // Seleccionar una solicitud sin pulsar aprobar/rechazar/verificar/reenvío
      await page.getByRole("button", { name: /Camila Ejemplo Uno/i }).click();

      // Validar detalle, campos, aviso de retención 30 días y acciones visibles
      const detail = page.getByRole("complementary", { name: "Detalle de la solicitud" });
      await expect(detail).toBeVisible();
      await expect(detail.getByText("camila.ejemplo@example.test")).toBeVisible();
      await expect(detail.getByText("00000111")).toBeVisible();
      await expect(
        page.getByRole("note").getByText(
          "Las solicitudes pendientes se conservan hasta su revisión. En las solicitudes aprobadas, los nombres, apellidos y correo se depuran 30 días después de la revisión.",
        ),
      ).toBeVisible();
      await expect(detail.getByRole("button", { name: /aprobar/i })).toBeVisible();
      await expect(detail.getByRole("button", { name: /rechazar/i })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);

      if (vp.width >= 640) {
        const dniCard = detail.locator("div.rounded-2xl", { hasText: "00000111" }).first();
        const correoCard = detail
          .locator("div.rounded-2xl", { hasText: "camila.ejemplo@example.test" })
          .first();
        const dniBox = await dniCard.boundingBox();
        const correoBox = await correoCard.boundingBox();
        expect(dniBox).not.toBeNull();
        expect(correoBox).not.toBeNull();
        expect(correoBox!.width).toBeCloseTo(dniBox!.width, 0);
      }

      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `solicitudes-detalle-${vp.name}.png`),
        fullPage: false,
      });

      // En móvil/tablet comprobar "Volver a solicitudes" y el regreso a lista
      if (!vp.isSplitView) {
        const backBtn = page.getByRole("button", { name: /volver a solicitudes/i });
        await expect(backBtn).toBeVisible();
        await backBtn.click();
        await expect(page.getByText("Mateo Ejemplo Dos")).toBeVisible();
      }

      // Verificar que no se ejecutó ninguna mutación
      expect(mutations).toHaveLength(0);
    });
  }
});
