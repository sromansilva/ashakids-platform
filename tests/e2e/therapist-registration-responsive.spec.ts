import { test, expect } from "@playwright/test";

test.use({ headless: false });

const ROUTES = [
  { id: "PUB-07", path: "/register/terapeuta" },
  { id: "PUB-08", path: "/register/terapeuta/landing" },
  { id: "PUB-09", path: "/register/terapeuta/success" },
] as const;

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
] as const;

test.describe("Therapist registration responsive audit (PUB-07, PUB-08, PUB-09)", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const isLocalHost =
        url.hostname === "localhost" ||
        url.hostname === "127.0.0.1" ||
        url.hostname === "::1";

      if (!isLocalHost) {
        await route.abort();
        return;
      }

      if (url.pathname.startsWith("/api/v1/")) {
        const method = request.method().toUpperCase();
        if (method !== "GET" && method !== "HEAD") {
          await route.fulfill({
            status: 405,
            contentType: "application/json",
            body: JSON.stringify({ detail: "Method Not Allowed" }),
          });
          return;
        }

        if (url.pathname.endsWith("/auth/me")) {
          await route.fulfill({
            status: 401,
            contentType: "application/json",
            body: JSON.stringify({ detail: "Not authenticated" }),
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

  for (const routeInfo of ROUTES) {
    for (const viewport of VIEWPORTS) {
      test(`${routeInfo.id} (${routeInfo.path}) renders cleanly at ${viewport.width}x${viewport.height}`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto(routeInfo.path, { waitUntil: "domcontentloaded" });

        const heading = page.getByRole("heading", {
          name: /acceso a ashakids/i,
        });
        await expect(heading).toBeVisible();

        const whatsappLink = page.getByRole("link", {
          name: /solicitar acceso por whatsapp/i,
        });
        await expect(whatsappLink).toBeVisible();

        const loginButton = page.getByRole("button", {
          name: /ir al inicio de sesión/i,
        });
        await expect(loginButton).toBeVisible();

        const backButton = page.getByRole("button", {
          name: "Volver al inicio",
          exact: true,
        });
        await expect(backButton).toBeVisible();

        for (const locator of [whatsappLink, loginButton, backButton]) {
          const box = await locator.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.height).toBeGreaterThanOrEqual(44);
        }

        if (viewport.width >= 1024) {
          await expect(
            page.getByRole("heading", {
              name: /terapia de lenguaje infantil, virtual y acompañada/i,
            })
          ).toBeVisible();
        }

        const hasHorizontalScroll = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(hasHorizontalScroll).toBe(false);

        await page.screenshot({
          path: testInfo.outputPath(
            `${routeInfo.id.toLowerCase()}-${viewport.width}x${viewport.height}.png`
          ),
          fullPage: true,
        });
      });
    }
  }
});
