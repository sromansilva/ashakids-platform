import { expect, test, type Page, type Route } from "@playwright/test";

const LOGIN_VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 900 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

type ApiOverride = (route: Route, url: URL) => Promise<boolean> | boolean;

async function setupSyntheticNetwork(page: Page, override?: ApiOverride) {
  const apiRequests: Array<{ method: string; pathname: string }> = [];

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
      apiRequests.push({
        method: route.request().method(),
        pathname: url.pathname,
      });

      if (override && (await override(route, url))) {
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Not authenticated" }),
      });
      return;
    }

    await route.continue();
  });

  return apiRequests;
}

test.describe("Auth critical flows (PUB-02, PUB-03, PUB-11)", () => {
  test("PUB-02: login responsive layout, no horizontal overflow, and viewport screenshots", async ({
    page,
  }, testInfo) => {
    await setupSyntheticNetwork(page);

    for (const vp of LOGIN_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/login", { waitUntil: "domcontentloaded" });

      const heading = page.getByRole("heading").first();
      const usernameInput = page.locator('input[autocomplete="username"]');
      const passwordInput = page.getByLabel("Contraseña", { exact: true });
      const submitButton = page.getByRole("button", { name: /iniciar sesión/i });

      await expect(heading).toBeVisible();
      await expect(usernameInput).toBeVisible();
      await expect(passwordInput).toBeVisible();
      await expect(submitButton).toBeVisible();

      const hasHorizontalScroll = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasHorizontalScroll, `Horizontal overflow at ${vp.name}`).toBe(false);

      await page.screenshot({
        path: testInfo.outputPath(`pub02-login-${vp.name}.png`),
        fullPage: true,
      });
    }
  });

  test("PUB-02: login 401 shows role=alert error", async ({ page }) => {
    await setupSyntheticNetwork(page, async (route, url) => {
      if (route.request().method() === "POST" && url.pathname.includes("/auth/login")) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Credenciales inválidas (sintético)" }),
        });
        return true;
      }
      return false;
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.locator('input[autocomplete="username"]').fill("p12345");
    await page.getByLabel("Contraseña", { exact: true }).fill("ClaveSintetica123!");
    await page.getByRole("button", { name: /iniciar sesión/i }).click();

    const alert = page.getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/credenciales inválidas|incorrecto|inválid/i);
  });

  test("PUB-02: 2FA challenge initial button state, 6-digit error, and return to form", async ({
    page,
  }) => {
    await setupSyntheticNetwork(page, async (route, url) => {
      if (route.request().method() === "POST" && url.pathname.includes("/auth/login")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            requires_2fa: true,
            mfa_ticket: "mfa-ticket-sintetico",
          }),
        });
        return true;
      }
      if (route.request().method() === "POST" && url.pathname.includes("/auth/")) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Código 2FA inválido (sintético)" }),
        });
        return true;
      }
      return false;
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.locator('input[autocomplete="username"]').fill("t12345");
    await page.getByLabel("Contraseña", { exact: true }).fill("ClaveSintetica123!");
    await page.getByRole("button", { name: /iniciar sesión/i }).click();

    const codeInput = page.getByLabel(/código de seguridad/i);
    const verifyButton = page.getByRole("button", { name: /verificar y acceder/i });

    await expect(codeInput).toBeVisible();
    await expect(verifyButton).toBeDisabled();

    await codeInput.fill("123456");
    await expect(verifyButton).toBeEnabled();
    await verifyButton.click();

    const alert = page.getByRole("alert");
    await expect(alert).toBeVisible();

    await page.getByRole("button", { name: /volver a ingresar contraseña/i }).click();
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
  });

  test("PUB-02: remember me propagates remember=true across login and 2FA verification", async ({
    page,
  }) => {
    let loginPayload: Record<string, unknown> | null = null;
    let verify2faPayload: Record<string, unknown> | null = null;

    await setupSyntheticNetwork(page, async (route, url) => {
      if (route.request().method() === "POST" && url.pathname.endsWith("/auth/login")) {
        loginPayload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            requires_2fa: true,
            mfa_ticket: "mfa-ticket-sintetico",
          }),
        });
        return true;
      }
      if (route.request().method() === "POST" && url.pathname.endsWith("/auth/login/2fa")) {
        verify2faPayload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            message: "Inicio de sesión exitoso",
            user: {
              id_usuario: 2,
              codigo_usuario: "t12345",
              rol: "TERAPEUTA",
              roles: ["TERAPEUTA"],
              nombres: "Terapeuta",
              apellidos: "Sintético",
              email: "terapeuta@sintetico.local",
              activo: true,
            },
          }),
        });
        return true;
      }
      return false;
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.locator('input[autocomplete="username"]').fill("t12345");
    await page.getByLabel("Contraseña", { exact: true }).fill("ClaveSintetica123!");
    await page.getByRole("checkbox", { name: /recordarme/i }).check();
    await page.getByRole("button", { name: /iniciar sesión/i }).click();

    const codeInput = page.getByLabel(/código de seguridad/i);
    await expect(codeInput).toBeVisible();
    await codeInput.fill("123456");
    await page.getByRole("button", { name: /verificar y acceder/i }).click();

    await expect.poll(() => loginPayload?.remember).toBe(true);
    await expect.poll(() => verify2faPayload?.remember).toBe(true);
  });

  test("PUB-03: create password validates mismatch without POST, submits valid match, strips token from URL", async ({
    page,
  }, testInfo) => {
    const apiRequests = await setupSyntheticNetwork(page, async (route, url) => {
      if (route.request().method() === "POST" && url.pathname.startsWith("/api/v1/auth/")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: true, message: "Contraseña creada" }),
        });
        return true;
      }
      return false;
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/crear-contrasena?token=token-sintetico-pub03", {
      waitUntil: "domcontentloaded",
    });

    await expect(page.getByRole("heading", { name: "Crea tu contraseña" })).toBeVisible();
    await expect(page).not.toHaveURL(/token-sintetico-pub03/);

    const newPasswordInput = page.getByLabel("Nueva contraseña", { exact: true });
    const confirmPasswordInput = page.getByLabel("Repite la contraseña", { exact: true });
    const submitButton = page.getByRole("button", { name: /crear mi contraseña/i });

    await newPasswordInput.fill("ClaveSeguraSintetica123!");
    await confirmPasswordInput.fill("ClaveDiferenteSintetica999!");
    await submitButton.click();

    await expect(page.getByRole("alert")).toBeVisible();
    expect(apiRequests.filter((r) => r.method === "POST")).toEqual([]);

    await page.screenshot({
      path: testInfo.outputPath("pub03-create-password-mobile.png"),
      fullPage: true,
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await newPasswordInput.fill("ClaveSeguraSintetica123!");
    await confirmPasswordInput.fill("ClaveSeguraSintetica123!");
    await submitButton.click();

    await expect(page.getByRole("heading", { name: "¡Contraseña Creada!" })).toBeVisible();
    await expect(page).not.toHaveURL(/token-sintetico-pub03/);
    expect(apiRequests.filter((r) => r.method === "POST").length).toBe(1);

    await page.screenshot({
      path: testInfo.outputPath("pub03-create-password-desktop.png"),
      fullPage: true,
    });
  });

  test("PUB-11: recovery empty alert without POST, 200 generic text, 429 and network error recoverable", async ({
    page,
  }, testInfo) => {
    let mode: "200" | "429" | "network-error" = "429";

    const apiRequests = await setupSyntheticNetwork(page, async (route, url) => {
      if (route.request().method() === "POST" && url.pathname.startsWith("/api/v1/auth/")) {
        if (mode === "network-error") {
          await route.abort("failed");
          return true;
        }
        if (mode === "429") {
          await route.fulfill({
            status: 429,
            contentType: "application/json",
            body: JSON.stringify({ detail: "Demasiados intentos. Espera un momento." }),
          });
          return true;
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ok: true }),
        });
        return true;
      }
      return false;
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    const identifierInput = page.getByLabel(/correo o código de usuario/i);
    const submitButton = page.getByRole("button", { name: /enviar enlace de recuperación/i });

    // 1. Empty form shows alert without POST
    await submitButton.click();
    await expect(page.getByRole("alert")).toBeVisible();
    expect(apiRequests.filter((r) => r.method === "POST")).toEqual([]);

    // 2. 429 rate limit shows alert and remains recoverable
    mode = "429";
    await identifierInput.fill("familia@ejemplo.local");
    await submitButton.click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(identifierInput).toBeEnabled();
    await expect(submitButton).toBeEnabled();

    await page.screenshot({
      path: testInfo.outputPath("pub11-recovery-mobile-429.png"),
      fullPage: true,
    });

    // 3. Network error shows alert and remains recoverable
    mode = "network-error";
    await submitButton.click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(identifierInput).toBeEnabled();
    await expect(submitButton).toBeEnabled();

    // 4. 200 response shows generic confirmation text
    await page.setViewportSize({ width: 1440, height: 900 });
    mode = "200";
    await submitButton.click();
    await expect(page.getByText(/Si la cuenta existe/i)).toBeVisible();

    await page.screenshot({
      path: testInfo.outputPath("pub11-recovery-desktop-success.png"),
      fullPage: true,
    });
  });
});
