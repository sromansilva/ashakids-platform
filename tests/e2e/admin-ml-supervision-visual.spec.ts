import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "admin-ml");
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

const mlHealthDisabledFixture = {
  status: "online",
  service: "ashakids-ml",
  dispositivo: "cpu",
  modelo: "wav2vec2-base-es",
  modelo_revision: "synthetic-rev-1",
  modelo_listo: true,
  predictor_listo: false,
};

const mlHealthUnavailableFixture = {
  status: "offline",
  service: "ashakids-ml",
  dispositivo: "cpu",
  modelo: "wav2vec2-base-es",
  modelo_listo: false,
  predictor_listo: false,
};

async function setupAdminMlMocks(
  page: Page,
  options: { healthPayload?: unknown; healthStatus?: number } = {},
) {
  let writeCount = 0;
  const writeAttempts: string[] = [];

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
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      writeCount += 1;
      writeAttempts.push(`${method} ${url.pathname}`);
      return route.fulfill(
        jsonResponse({ detail: `Method ${method} not allowed in read-only visual test` }, 405),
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

    if (pathname.endsWith("/clinica/ml/health")) {
      return route.fulfill(
        jsonResponse(
          options.healthPayload ?? mlHealthDisabledFixture,
          options.healthStatus ?? 200,
        ),
      );
    }

    return route.fulfill(jsonResponse({ detail: `Unmocked GET ${pathname}` }, 404));
  });

  return {
    getWriteCount: () => writeCount,
    getWriteAttempts: () => writeAttempts,
  };
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

async function expectInsideViewport(page: Page, locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  if (!box || !viewport) return;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.width).toBeGreaterThan(0);
  expect(box.height).toBeGreaterThan(0);
}

async function expectNoAudioCaptureOrSubmissionControls(page: Page) {
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.locator("audio, video")).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: /grabar|capturar|subir audio|enviar muestra|iniciar grabaci[oó]n/i,
    }),
  ).toHaveCount(0);
}

test.describe("Admin ML supervision visual & read-only audit", () => {
  for (const vp of VIEWPORTS) {
    test(`renders /admin/ml cleanly at ${vp.name} with zero writes`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const tracker = await setupAdminMlMocks(page);

      await page.goto("/admin/ml", { waitUntil: "domcontentloaded" });

      const mainHeading = page.getByRole("heading", {
        name: "Asistencia con inteligencia artificial",
      });
      await expect(mainHeading).toBeVisible();
      await expect(
        page.getByText("Solo consulta: Administración no captura audio ni activa modelos.")
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const usoClinicoTab = page.getByRole("button", { name: /Uso cl[ií]nico/i });
      const estadoServicioTab = page.getByRole("button", { name: /Estado del servicio/i });
      await expect(usoClinicoTab).toBeVisible();
      await expect(estadoServicioTab).toBeVisible();
      await expectInsideViewport(page, usoClinicoTab);
      await expectInsideViewport(page, estadoServicioTab);

      await expect(page.getByText("Evaluación fonológica en sesión")).toBeVisible();
      await expect(
        page.getByText("El terapeuta captura una muestra breve de 2 a 3 segundos desde su dispositivo."),
      ).toBeVisible();
      await expect(
        page.getByText("El micrófono de este dispositivo captura una muestra breve de 2 a 3 segundos."),
      ).toHaveCount(0);
      await expect(page.getByText("Controles de privacidad y alcance")).toBeVisible();
      await expectNoAudioCaptureOrSubmissionControls(page);

      await estadoServicioTab.click();
      await expect(page.getByRole("heading", { name: "Estado del servicio" })).toBeVisible();
      await expect(page.getByText("Conexión del servicio")).toBeVisible();
      await expect(page.getByText("Transcripción de voz")).toBeVisible();
      await expect(page.getByText("Pronóstico de tratamiento")).toBeVisible();
      await expect(
        page.getByText("Desactivado por diseño. Se activará cuando el equipo apruebe un modelo"),
      ).toBeVisible();

      const refreshBtn = page.getByRole("button", { name: /Actualizar estado/i });
      await expect(refreshBtn).toBeVisible();
      await expectInsideViewport(page, refreshBtn);

      await expectNoHorizontalOverflow(page);
      await expectNoAudioCaptureOrSubmissionControls(page);

      await page.screenshot({
        path: path.join(screenshotDir, `admin-ml-estado-servicio-${vp.name}.png`),
        fullPage: true,
      });

      expect(tracker.getWriteCount(), `Unexpected writes: ${tracker.getWriteAttempts().join(", ")}`).toBe(0);
    });
  }

  test("stays resilient when ML service is offline or unavailable", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const tracker = await setupAdminMlMocks(page, {
      healthPayload: mlHealthUnavailableFixture,
      healthStatus: 200,
    });

    await page.goto("/admin/ml", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /Estado del servicio/i }).click();

    await expect(page.getByText("Sin verificar")).toBeVisible();
    await expect(page.getByText("No disponible por ahora")).toBeVisible();
    await expect(
      page.getByText("Desactivado por diseño. Se activará cuando el equipo apruebe un modelo"),
    ).toBeVisible();
    await expectNoAudioCaptureOrSubmissionControls(page);
    expect(tracker.getWriteCount()).toBe(0);
  });
});
