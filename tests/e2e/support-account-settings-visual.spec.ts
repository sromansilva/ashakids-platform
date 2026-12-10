import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

const supportUser = {
  id_usuario: 3,
  codigo_usuario: "qa-soporte",
  email: "soporte@example.test",
  nombres: "Carlos",
  apellidos: "Soporte",
  rol: "SOPORTE_TECNICO" as const,
  roles: ["SOPORTE_TECNICO"] as const,
  activo: true,
  estado_cuenta: "ACTIVA" as const,
};

const SYNTHETIC_QR_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#ffffff"/><rect x="20" y="20" width="40" height="40" fill="#1C1135"/><rect x="100" y="20" width="40" height="40" fill="#1C1135"/><rect x="20" y="100" width="40" height="40" fill="#1C1135"/><rect x="70" y="70" width="20" height="20" fill="#6B46FE"/></svg>',
  );

const SYNTHETIC_MANUAL_CODE = "SYNTHETIC-2FA-SETUP-0000";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");

const screenshotDir = path.join(
  REPO_ROOT,
  "frontend/output/playwright/support-account-settings",
);

async function saveAndAttachScreenshot(page: Page, testInfo: TestInfo, filename: string) {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const filePath = path.join(screenshotDir, filename);
  await page.screenshot({ path: filePath, fullPage: true });
  await testInfo.attach(filename, { path: filePath, contentType: "image/png" });
}

async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth + 1;
  });
  expect(hasOverflow).toBe(false);
}

interface SupportSettingsMockOptions {
  failFirstStatus?: boolean;
  initialTwoFactorEnabled?: boolean;
}

async function setupSupportSettingsMocks(page: Page, options: SupportSettingsMockOptions = {}) {
  let statusCalls = 0;
  let twoFactorEnabled = options.initialTwoFactorEnabled ?? false;
  let changePasswordCalls = 0;
  let setupCalls = 0;
  let verifySetupCalls = 0;
  let disableCalls = 0;
  const unexpectedRequests: string[] = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";

    if (!isLocalOrigin) {
      unexpectedRequests.push(`EXTERNAL:${req.method()} ${url.href}`);
      return route.abort("blockedbyclient");
    }

    const pathname = url.pathname;
    const method = req.method();

    if (!pathname.startsWith("/api/")) {
      if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
        return route.continue();
      }
      unexpectedRequests.push(`NON_API_MUTATION:${method} ${pathname}`);
      return route.fulfill(jsonResponse({ message: "Método no permitido fuera de /api." }, 405));
    }

    if (method === "GET" && pathname === "/api/v1/auth/me") {
      return route.fulfill(jsonResponse(supportUser));
    }

    if (method === "GET" && pathname === "/api/v1/auth/2fa/status") {
      statusCalls += 1;
      if (options.failFirstStatus && statusCalls === 1) {
        return route.fulfill(
          jsonResponse({ message: "No se pudo consultar el estado 2FA." }, 500),
        );
      }
      return route.fulfill(jsonResponse({ totp_activado: twoFactorEnabled }));
    }

    if (method === "POST" && pathname === "/api/v1/auth/change-password") {
      changePasswordCalls += 1;
      return route.fulfill(jsonResponse({ message: "Contraseña actualizada." }));
    }

    if (method === "POST" && pathname === "/api/v1/auth/2fa/setup") {
      setupCalls += 1;
      return route.fulfill(
        jsonResponse({
          qr_code: SYNTHETIC_QR_SVG,
          manual_code: SYNTHETIC_MANUAL_CODE,
        }),
      );
    }

    if (method === "POST" && pathname === "/api/v1/auth/2fa/verify-setup") {
      verifySetupCalls += 1;
      let code = "";
      try {
        const body = req.postDataJSON() as { code?: string } | null;
        code = body?.code ?? "";
      } catch {
        code = "";
      }

      if (code !== "123456") {
        return route.fulfill(
          jsonResponse({ message: "Código de verificación inválido." }, 400),
        );
      }

      twoFactorEnabled = true;
      return route.fulfill(
        jsonResponse({
          message: "Autenticación en dos pasos activada.",
          totp_activado: true,
        }),
      );
    }

    if (method === "POST" && pathname === "/api/v1/auth/2fa/disable") {
      disableCalls += 1;
      twoFactorEnabled = false;
      return route.fulfill(
        jsonResponse({
          message: "Autenticación en dos pasos desactivada.",
          totp_activado: false,
        }),
      );
    }

    unexpectedRequests.push(`UNKNOWN_API:${method} ${pathname}`);
    const status = method === "GET" || method === "HEAD" || method === "OPTIONS" ? 404 : 405;
    return route.fulfill(jsonResponse({ message: "Ruta o método no permitido en QA sintético." }, status));
  });

  return {
    getCounts: () => ({
      statusCalls,
      changePasswordCalls,
      setupCalls,
      verifySetupCalls,
      disableCalls,
      twoFactorEnabled,
    }),
    getUnexpectedRequests: () => [...unexpectedRequests],
  };
}

const viewports = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

test.describe("SOP-03 · Perfil y seguridad (/soporte/config) sintético", () => {
  test("estado 2FA desactivado, fallo de GET status y reintento que recupera", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupSupportSettingsMocks(page, {
      failFirstStatus: true,
      initialTwoFactorEnabled: false,
    });

    await page.goto("/soporte/config");

    await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Autenticación en dos pasos" })).toBeVisible();

    const statusAlert = page.getByRole("alert").filter({ hasText: /estado 2FA|No se pudo/i });
    await expect(statusAlert).toBeVisible();
    await expect(page.getByText("Estado: no disponible")).toBeVisible();

    const retryButton = page.getByRole("button", { name: "Reintentar" });
    await expect(retryButton).toBeVisible();
    await saveAndAttachScreenshot(page, testInfo, "sop-03-status-error-1440x900.png");

    await retryButton.click();
    await expect(page.getByText("Estado: desactivada")).toBeVisible();
    await expect(page.getByRole("button", { name: "Activar 2FA" })).toBeVisible();
    expect(mocks.getCounts().statusCalls).toBe(2);
    expect(mocks.getUnexpectedRequests()).toEqual([]);
  });

  test("cambio de contraseña con mismatch bloqueado y éxito simulado con limpieza de campos", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupSupportSettingsMocks(page, { initialTwoFactorEnabled: false });

    await page.goto("/soporte/config");
    await expect(page.getByText("Estado: desactivada")).toBeVisible();

    const currentInput = page.getByLabel("Contraseña actual");
    const newInput = page.getByLabel("Nueva contraseña");
    const confirmInput = page.getByLabel("Confirmar contraseña");
    const submitButton = page.getByRole("button", { name: "Actualizar contraseña" });

    await currentInput.fill("SinteticaActual#2026");
    await newInput.fill("SinteticaNueva#2026A");
    await confirmInput.fill("SinteticaNueva#2026B");

    await submitButton.click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Las contraseñas nuevas no coinciden." }),
    ).toBeVisible();
    expect(mocks.getCounts().changePasswordCalls).toBe(0);

    await confirmInput.fill("SinteticaNueva#2026A");
    await submitButton.click();

    await expect(
      page.getByRole("status").filter({ hasText: "Contraseña actualizada." }),
    ).toBeVisible();
    await expect(currentInput).toHaveValue("");
    await expect(newInput).toHaveValue("");
    await expect(confirmInput).toHaveValue("");
    expect(mocks.getCounts().changePasswordCalls).toBe(1);
    expect(mocks.getUnexpectedRequests()).toEqual([]);
  });

  test("desactivación de 2FA desde estado activado con confirmación de contraseña", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupSupportSettingsMocks(page, { initialTwoFactorEnabled: true });

    await page.goto("/soporte/config");
    await expect(page.getByText("Estado: activada")).toBeVisible();

    await page.getByLabel("Confirma con tu contraseña").fill("SinteticaActual#2026");
    await page.getByRole("button", { name: "Desactivar 2FA" }).click();

    await expect(page.getByText("Estado: desactivada")).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Autenticación en dos pasos desactivada." }),
    ).toBeVisible();
    expect(mocks.getCounts().disableCalls).toBe(1);
    expect(mocks.getCounts().twoFactorEnabled).toBe(false);
    expect(mocks.getUnexpectedRequests()).toEqual([]);
  });

  test("configuración 2FA sintética, error accesible con código inválido y confirmación exitosa", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mocks = await setupSupportSettingsMocks(page, { initialTwoFactorEnabled: false });

    await page.goto("/soporte/config");
    await expect(page.getByText("Estado: desactivada")).toBeVisible();

    await page.getByLabel("Contraseña para confirmar el 2FA").fill("SinteticaActual#2026");
    await page.getByRole("button", { name: "Activar 2FA" }).click();

    await expect(
      page.getByRole("img", { name: "Código QR para configurar autenticación en dos pasos" }),
    ).toBeVisible();
    await expect(page.getByText(SYNTHETIC_MANUAL_CODE)).toBeVisible();

    const codeInput = page.getByLabel("Código de 6 dígitos");
    await codeInput.fill("000000");
    await page.getByRole("button", { name: "Confirmar y activar" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Código de verificación inválido." }),
    ).toBeVisible();
    await saveAndAttachScreenshot(page, testInfo, "sop-03-2fa-invalid-code-1440x900.png");

    await codeInput.fill("123456");
    await page.getByRole("button", { name: "Confirmar y activar" }).click();

    await expect(page.getByText("Estado: activada")).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: /activada/i }),
    ).toBeVisible();
    await saveAndAttachScreenshot(page, testInfo, "sop-03-2fa-enabled-1440x900.png");

    expect(mocks.getCounts().setupCalls).toBe(1);
    expect(mocks.getCounts().verifySetupCalls).toBe(2);
    expect(mocks.getCounts().twoFactorEnabled).toBe(true);
    expect(mocks.getUnexpectedRequests()).toEqual([]);
  });

  for (const vp of viewports) {
    test(`responsive, sin overflow horizontal y foco utilizable en ${vp.name}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupSupportSettingsMocks(page, { initialTwoFactorEnabled: false });

      await page.goto("/soporte/config");

      await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Cambiar contraseña" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Autenticación en dos pasos" })).toBeVisible();
      await expect(page.getByText("Estado: desactivada")).toBeVisible();

      const currentPasswordInput = page.getByLabel("Contraseña actual");
      await currentPasswordInput.focus();
      await expect(currentPasswordInput).toBeFocused();

      const updatePasswordBtn = page.getByRole("button", { name: "Actualizar contraseña" });
      await updatePasswordBtn.focus();
      await expect(updatePasswordBtn).toBeFocused();

      const activate2faBtn = page.getByRole("button", { name: "Activar 2FA" });
      await activate2faBtn.focus();
      await expect(activate2faBtn).toBeFocused();

      if (vp.name === "360x800") {
        const headerTitle = page.getByRole("banner").getByText("Perfil", { exact: true });
        await expect(headerTitle).toBeVisible();
        const isNotTruncated = await headerTitle.evaluate(
          (el) => el.scrollWidth <= el.clientWidth,
        );
        expect(isNotTruncated).toBe(true);
      }

      await assertNoHorizontalOverflow(page);
      await saveAndAttachScreenshot(page, testInfo, `sop-03-config-${vp.name}.png`);

      expect(mocks.getUnexpectedRequests()).toEqual([]);
    });
  }
});
