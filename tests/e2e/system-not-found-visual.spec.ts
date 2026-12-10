import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

type Role = "PADRE" | "TERAPEUTA" | "ADMIN" | "SOPORTE_TECNICO";

const ROLE_CASES: Array<{ role: Role; expectedPath: string; nombres: string }> = [
  { role: "PADRE", expectedPath: "/padre/welcome", nombres: "Lucía" },
  { role: "TERAPEUTA", expectedPath: "/terapeuta", nombres: "Elena" },
  { role: "ADMIN", expectedPath: "/admin", nombres: "Marco" },
  { role: "SOPORTE_TECNICO", expectedPath: "/soporte", nombres: "Carlos" },
];

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

test.use({ headless: false });

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

async function setupLoopbackMocks(page: Page, role: Role | null, nombres = "Invitado") {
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
      if (!role) {
        return route.fulfill(jsonResponse({ error: "No autenticado" }, 401));
      }
      return route.fulfill(
        jsonResponse({
          id_usuario: 99,
          codigo_usuario: `qa-${role.toLowerCase()}`,
          email: `${role.toLowerCase()}@example.test`,
          nombres,
          apellidos: "Prueba",
          rol: role,
          roles: [role],
          activo: true,
          estado_cuenta: "ACTIVA",
        }),
      );
    }

    if (path === "/api/v1/notificaciones" || path === "/api/v1/mensajes/no-leidos") {
      return route.fulfill(jsonResponse({ items: [], total: 0, no_leidos: 0 }));
    }

    return route.fulfill(jsonResponse({ error: "Not Found" }, 404));
  });
}

test.describe("SYS-01 Página no encontrada (404)", () => {
  test("sesión anónima conserva retorno público a /", async ({ page }) => {
    await setupLoopbackMocks(page, null);
    await page.goto("/ruta-inexistente-sys01", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Página no encontrada" })).toBeVisible();

    const returnLink = page.getByRole("link", { name: "Volver al inicio" });
    await expect(returnLink).toBeVisible();
    await expect(returnLink).toHaveAttribute("href", "/");

    await returnLink.focus();
    await expect(returnLink).toBeFocused();

    await returnLink.click();
    await expect(page).toHaveURL(/\/$/);
  });

  for (const { role, expectedPath, nombres } of ROLE_CASES) {
    test(`rol ${role} retorna a ${expectedPath}`, async ({ page }) => {
      await setupLoopbackMocks(page, role, nombres);
      await page.goto("/ruta-inexistente-sys01", { waitUntil: "domcontentloaded" });

      await expect(page.getByRole("heading", { level: 1, name: "Página no encontrada" })).toBeVisible();

      const returnLink = page.getByRole("link", { name: "Ir a mi panel" });
      await expect(returnLink).toBeVisible();
      await expect(returnLink).toHaveAttribute("href", expectedPath);

      await returnLink.focus();
      await expect(returnLink).toBeFocused();

      await returnLink.click();
      await expect(page).toHaveURL(new RegExp(`${expectedPath.replace("/", "\\/")}$`));
    });
  }

  for (const vp of VIEWPORTS) {
    test(`sin overflow horizontal y objetivo táctil accesible en ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupLoopbackMocks(page, null);
      await page.goto("/ruta-inexistente-sys01", { waitUntil: "domcontentloaded" });

      const returnLink = page.getByRole("link", { name: "Volver al inicio" });
      await expect(returnLink).toBeVisible();

      const box = await returnLink.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);

      const screenshotDir = path.join(repoRoot, "frontend", "output", "playwright", "system-not-found");
      fs.mkdirSync(screenshotDir, { recursive: true });
      const screenshotPath = path.join(screenshotDir, `not-found-${vp.name}.png`);
      const buffer = await page.screenshot({ path: screenshotPath, fullPage: true });
      await testInfo.attach(`not-found-${vp.name}`, {
        body: buffer,
        contentType: "image/png",
      });
    });
  }
});
