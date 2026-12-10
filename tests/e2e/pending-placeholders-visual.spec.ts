import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: false });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "pending-placeholders");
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

const parentUser = {
  id_usuario: 2,
  codigo_usuario: "qa-padre",
  email: "padre.sintetico@example.test",
  nombres: "Padre",
  apellidos: "Sintético",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

async function setupReadOnlyMocks(page: Page, user: typeof adminUser | typeof parentUser) {
  let mutationCount = 0;
  const unknownGetRequests: string[] = [];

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
    if (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE") {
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
      return route.fulfill(jsonResponse(user));
    }

    if (pathname.endsWith("/notificaciones")) {
      return route.fulfill(jsonResponse([]));
    }

    if (user.rol === "ADMIN" && pathname.endsWith("/admin/solicitudes-acceso")) {
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (user.rol === "PADRE") {
      if (pathname.endsWith("/pacientes/mis-hijos") || pathname.endsWith("/padre/hijos")) {
        return route.fulfill(jsonResponse([]));
      }
    }

    if (method === "GET" || method === "HEAD") {
      unknownGetRequests.push(`${method} ${pathname}${url.search}`);
      return route.fulfill(jsonResponse({ detail: `Unmocked ${method} ${pathname}` }, 404));
    }

    return route.fulfill(jsonResponse({ detail: `Unhandled ${method} ${pathname}` }, 404));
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

async function assertTouchTargets(page: Page) {
  const smallTargets = await page.evaluate(() => {
    const selectors = "button, a[href], input, select, textarea, [role='button']";
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selectors));
    const violations: string[] = [];

    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        continue;
      }
      if (rect.width < 44 || rect.height < 44) {
        const label = (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40);
        violations.push(`${el.tagName}(${Math.round(rect.width)}x${Math.round(rect.height)}): ${label}`);
      }
    }

    return violations;
  });

  expect(smallTargets).toEqual([]);
}

test.describe("Pending placeholders visual & read-only audit", () => {
  for (const vp of VIEWPORTS) {
    test(`ADMIN /admin/contenido placeholder at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupReadOnlyMocks(page, adminUser);

      await page.goto("/admin/contenido", { waitUntil: "networkidle" });

      await expect(page.getByRole("heading", { name: "Catálogo de contenido", exact: true })).toBeVisible();
      await expect(page.getByText(/llegará en una próxima versión/i)).toBeVisible();

      const bodyText = (await page.locator("body").innerText()).toLowerCase();
      expect(bodyText).not.toMatch(/puedes crear|crear contenido|publicar ahora|nuevo contenido/);

      await assertNoHorizontalOverflow(page);
      await assertTouchTargets(page);

      const screenshotPath = path.join(screenshotDir, `admin-contenido-${vp.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      await testInfo.attach(`admin-contenido-${vp.name}`, { path: screenshotPath, contentType: "image/png" });

      expect(mocks.getMutationCount()).toBe(0);
    });

    test(`PADRE /mundo-asha/retos placeholder at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupReadOnlyMocks(page, parentUser);

      await page.goto("/mundo-asha/retos", { waitUntil: "networkidle" });

      await expect(page.getByRole("heading", { name: "Retos", exact: true })).toBeVisible();
      await expect(page.getByText("Próximamente", { exact: true })).toBeVisible();
      await expect(page.getByText("Este juego todavía no está disponible")).toBeVisible();

      const backButton = page.getByRole("button", { name: "Volver a los mundos" });
      await expect(backButton).toBeVisible();

      await assertNoHorizontalOverflow(page);
      await assertTouchTargets(page);

      const screenshotPath = path.join(screenshotDir, `mundo-asha-retos-${vp.name}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      await testInfo.attach(`mundo-asha-retos-${vp.name}`, { path: screenshotPath, contentType: "image/png" });

      await backButton.click();
      await expect(page).toHaveURL(/\/mundo-asha(?:\?.*)?$/);

      expect(mocks.getMutationCount()).toBe(0);
    });
  }
});
