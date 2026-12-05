import { test, expect } from "@playwright/test";

test.describe("Login mobile layout hierarchy", () => {
  test.beforeEach(async ({ page }) => {
    // Bloquear hosts externos y responder sintéticamente a /api/v1/**
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      const isLocalHost =
        url.hostname === "localhost" ||
        url.hostname === "127.0.0.1" ||
        url.hostname === "::1";

      if (!isLocalHost) {
        await route.abort();
        return;
      }

      if (url.pathname.startsWith("/api/v1/")) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Not authenticated" }),
        });
        return;
      }

      await route.continue();
    });
  });

  test("prioritizes login form above the fold at 390x844 without vertical or horizontal scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const usernameInput = page.locator('input[autocomplete="username"]');
    const passwordInput = page.getByLabel("Contraseña", { exact: true });
    const submitButton = page.getByRole("button", { name: /iniciar sesión/i });

    await expect(usernameInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute("autocomplete", "current-password");
    await expect(submitButton).toBeVisible();

    const submitBox = await submitButton.boundingBox();
    expect(submitBox).not.toBeNull();
    expect(submitBox!.y + submitBox!.height).toBeLessThanOrEqual(844);

    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalScroll).toBe(false);
  });

  test("has no horizontal scroll at 360px width", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const submitButton = page.getByRole("button", { name: /iniciar sesión/i });
    await expect(submitButton).toBeVisible();

    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalScroll).toBe(false);
  });
});
