import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: false });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "admin-config");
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

interface MockOptions {
  failFirst2faStatus?: boolean;
}

async function setupAdminConfigMocks(page: Page, options: MockOptions = {}) {
  let mutationCount = 0;
  const unknownGetRequests: string[] = [];
  let twoFactorStatusCalls = 0;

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

    if (pathname.endsWith("/auth/2fa/status")) {
      twoFactorStatusCalls += 1;
      if (options.failFirst2faStatus && twoFactorStatusCalls === 1) {
        return route.fulfill(
          jsonResponse({ detail: "Error temporal al consultar el segundo factor" }, 500),
        );
      }
      return route.fulfill(jsonResponse({ totp_activado: false }));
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

test.describe("ADMIN /admin/config read-only visual & 2FA status audit", () => {
  for (const vp of VIEWPORTS) {
    test(`renders config and system info cleanly at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupAdminConfigMocks(page);

      await page.goto("/admin/config", { waitUntil: "networkidle" });

      await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
      await expect(page.getByRole("definition").getByText("Admin Sintético")).toBeVisible();
      await expect(page.getByText("Autenticación en dos pasos")).toBeVisible();
      await expect(page.getByText("Estado: desactivada")).toBeVisible();

      const systemInfoSummary = page.getByText("Información del sistema");
      await expect(systemInfoSummary).toBeVisible();
      await systemInfoSummary.click();

      await expect(page.getByText("AWS EC2 (Docker y Caddy)")).toBeVisible();
      await expect(page.getByText(/Contenedores Docker detrás de Caddy/i)).toBeVisible();
      await expect(page.getByText(/GitHub Actions y AWS SSM/i)).toBeVisible();
      await expect(
        page.getByText("Esta pantalla es informativa y no muestra estado de despliegue en vivo"),
      ).toBeVisible();
      await expect(page.locator("body")).not.toContainText(/render/i);

      await assertNoHorizontalOverflow(page);

      const screenshotPath = path.join(screenshotDir, `admin-config-${vp.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      await testInfo.attach(`admin-config-${vp.name}`, {
        path: screenshotPath,
        contentType: "image/png",
      });

      expect(mocks.getMutationCount()).toBe(0);
      expect(mocks.getUnknownGetRequests()).toEqual([]);
    });
  }

  test("handles 2FA status 500 error and recovers on retry", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupAdminConfigMocks(page, { failFirst2faStatus: true });

    await page.goto("/admin/config", { waitUntil: "networkidle" });

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText("Estado: no disponible")).toBeVisible();
    const retryBtn = page.getByRole("button", { name: "Reintentar" });
    await expect(retryBtn).toBeVisible();

    const errorScreenshotPath = path.join(screenshotDir, "admin-config-2fa-error-1440x900.png");
    await page.screenshot({ path: errorScreenshotPath, fullPage: true });
    await testInfo.attach("admin-config-2fa-error-1440x900", {
      path: errorScreenshotPath,
      contentType: "image/png",
    });

    await retryBtn.click();

    await expect(page.getByText("Estado: desactivada")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);

    await assertNoHorizontalOverflow(page);

    expect(mocks.getMutationCount()).toBe(0);
    expect(mocks.getUnknownGetRequests()).toEqual([]);
  });
});
