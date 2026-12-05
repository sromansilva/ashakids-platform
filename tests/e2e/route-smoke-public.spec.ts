import { expect, test } from "@playwright/test";

const publicAuthRoutes = [
  "/crear-contrasena",
  "/reset-password",
  "/register",
  "/register/padre",
  "/register/verify",
  "/register/terapeuta",
  "/register/terapeuta/landing",
  "/register/terapeuta/success",
  "/onboarding",
  "/forgot-password",
  "/recursos",
  "/ashi",
  "/sobre-nosotros",
  "/ayuda",
  "/contacto",
];

test.describe("rutas públicas y auth sin cobertura previa", () => {
  test.beforeEach(async ({ page }) => {
    const allowedHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

    await page.route("**/*", async (route) => {
      const { hostname, pathname } = new URL(route.request().url());
      if (!allowedHosts.has(hostname)) {
        await route.abort();
        return;
      }

      if (pathname.startsWith("/api/")) {
        if (pathname.endsWith("/auth/me")) {
          await route.fulfill({
            status: 401,
            contentType: "application/json",
            body: JSON.stringify({ error: "No autenticado" }),
          });
          return;
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({}),
        });
        return;
      }

      await route.continue();
    });
  });

  for (const route of publicAuthRoutes) {
    test(`renderiza ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `respuesta HTTP para ${route}`).toBeLessThan(400);
      await expect(page.locator("body")).toBeVisible();
      await expect(page.locator("body")).not.toContainText("Application error");
      await expect(page.locator("body")).not.toContainText("Cannot read properties");
    });
  }
});
