import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: false });

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const screenshotDir = path.join(
  repoRoot,
  "frontend",
  "output",
  "playwright",
  "public-onboarding",
);

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

async function setupLoopbackGuard(page: Page) {
  const unexpectedTraffic: string[] = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";

    const reqPath = url.pathname;
    const method = req.method();
    const isReadMethod = method === "GET" || method === "HEAD" || method === "OPTIONS";

    if (!isLocalOrigin) {
      unexpectedTraffic.push(`EXTERNAL ${method} ${url.origin}${reqPath}`);
      return route.abort("blockedbyclient");
    }

    if (reqPath === "/api/v1/auth/me" && (method === "GET" || method === "HEAD")) {
      return route.fulfill(jsonResponse({ error: "No autenticado" }, 401));
    }

    if (reqPath.startsWith("/api/")) {
      unexpectedTraffic.push(`${method} ${reqPath}`);
      return route.fulfill(
        jsonResponse(
          { error: isReadMethod ? "Not Found" : "Method Not Allowed" },
          isReadMethod ? 404 : 405,
        ),
      );
    }

    if (!isReadMethod) {
      unexpectedTraffic.push(`${method} ${reqPath}`);
      return route.fulfill(jsonResponse({ error: "Method Not Allowed" }, 405));
    }

    return route.continue();
  });

  return unexpectedTraffic;
}

test.describe("PUB-10 /onboarding (acceso familiar informativo)", () => {
  for (const vp of VIEWPORTS) {
    test(`renderiza contenido informativo, CTA WhatsApp seguro, foco visible y sin overflow en ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      fs.mkdirSync(screenshotDir, { recursive: true });
      const unexpectedTraffic = await setupLoopbackGuard(page);

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/onboarding", { waitUntil: "domcontentloaded" });

      await expect(page.getByRole("heading", { level: 1, name: "Acceso a AshaKids" })).toBeVisible();
      await expect(
        page.getByText(
          "Las cuentas de familias y terapeutas requieren aprobación previa. Solicita acceso por WhatsApp; una persona autorizada revisará tu solicitud y, si la aprueba, creará la cuenta y te enviará el enlace de activación.",
        ),
      ).toBeVisible();

      await expect(page.getByRole("heading", { level: 2, name: "Cómo continuar" })).toBeVisible();
      await expect(
        page.getByText("Escríbenos por WhatsApp para solicitar una cuenta."),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Una persona autorizada revisa tu solicitud y, si la aprueba, crea la cuenta y te envía el enlace de activación.",
        ),
      ).toBeVisible();
      await expect(
        page.getByText(/el personal autorizado crea tu cuenta y envía un enlace seguro de activación/i),
      ).toHaveCount(0);
      await expect(
        page.getByText("Inicia sesión con tu código de usuario y contraseña."),
      ).toBeVisible();

      // Inspección del CTA de WhatsApp sin navegar ni abrir WhatsApp real
      const whatsappLink = page.getByRole("link", { name: "Solicitar acceso por WhatsApp" });
      await expect(whatsappLink).toBeVisible();
      await expect(whatsappLink).toHaveAttribute("href", /^https:\/\/wa\.me\//);
      await expect(whatsappLink).toHaveAttribute("target", "_blank");
      await expect(whatsappLink).toHaveAttribute("rel", /noopener/);
      await expect(whatsappLink).toHaveAttribute("rel", /noreferrer/);

      // Ausencia de formularios, textboxes y mensajes falsos de registro/éxito
      await expect(page.locator("form")).toHaveCount(0);
      await expect(page.getByRole("textbox")).toHaveCount(0);
      await expect(page.locator("input, textarea, select")).toHaveCount(0);
      await expect(page.getByText(/cuenta creada|registro exitoso/i)).toHaveCount(0);

      // Foco visible en controles interactivos
      await whatsappLink.focus();
      await expect(whatsappLink).toBeFocused();

      const loginBtn = page.getByRole("button", { name: "Ir al inicio de sesión" });
      await expect(loginBtn).toBeVisible();
      await loginBtn.focus();
      await expect(loginBtn).toBeFocused();

      const homeBtn = page.getByRole("button", { name: "Volver al inicio", exact: true });
      await expect(homeBtn).toBeVisible();
      await homeBtn.focus();
      await expect(homeBtn).toBeFocused();

      // Sin overflow horizontal
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasHorizontalOverflow).toBe(false);

      await page.screenshot({
        path: path.join(screenshotDir, `public-onboarding-${vp.name}.png`),
        fullPage: true,
      });

      expect(unexpectedTraffic).toEqual([]);
    });
  }

  test('botón "Ir al inicio de sesión" navega a /login sin tráfico inesperado', async ({ page }) => {
    const unexpectedTraffic = await setupLoopbackGuard(page);

    await page.goto("/onboarding", { waitUntil: "domcontentloaded" });
    const loginBtn = page.getByRole("button", { name: "Ir al inicio de sesión" });
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    await expect(page).toHaveURL(/\/login$/);
    expect(unexpectedTraffic).toEqual([]);
  });

  test('botón "Volver al inicio" navega a / sin tráfico inesperado', async ({ page }) => {
    const unexpectedTraffic = await setupLoopbackGuard(page);

    await page.goto("/onboarding", { waitUntil: "domcontentloaded" });
    const homeBtn = page.getByRole("button", { name: "Volver al inicio", exact: true });
    await expect(homeBtn).toBeVisible();
    await homeBtn.click();

    await expect(page).toHaveURL(/\/$/);
    expect(unexpectedTraffic).toEqual([]);
  });
});

for (const routeCase of [
  {
    id: "PUB-04",
    path: "/register",
    slug: "public-register",
    approvalCopy:
      "Las cuentas de familias y terapeutas requieren aprobación previa. Solicita acceso por WhatsApp; una persona autorizada revisará tu solicitud y, si la aprueba, creará la cuenta y te enviará el enlace de activación.",
  },
  {
    id: "PUB-05",
    path: "/register/padre",
    slug: "public-register-padre",
    approvalCopy:
      "Las cuentas de familia requieren aprobación previa. Solicita acceso por WhatsApp; una persona autorizada revisará tu solicitud y, si la aprueba, creará la cuenta y te enviará el enlace de activación.",
  },
] as const) {
  test.describe(`${routeCase.id} ${routeCase.path} (acceso informativo)`, () => {
    for (const vp of VIEWPORTS) {
      test(`renderiza contenido informativo, CTA WhatsApp seguro, botón de login y sin overflow en ${vp.name} (${vp.width}x${vp.height})`, async ({
        page,
      }) => {
        fs.mkdirSync(screenshotDir, { recursive: true });
        const unexpectedTraffic = await setupLoopbackGuard(page);

        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(routeCase.path, { waitUntil: "domcontentloaded" });

        await expect(page.getByRole("heading", { level: 1, name: "Acceso a AshaKids" })).toBeVisible();
        await expect(page.getByText(routeCase.approvalCopy)).toBeVisible();

        const whatsappLink = page.getByRole("link", { name: "Solicitar acceso por WhatsApp" });
        await expect(whatsappLink).toBeVisible();
        await expect(whatsappLink).toHaveAttribute("href", /^https:\/\/wa\.me\//);
        await expect(whatsappLink).toHaveAttribute("target", "_blank");
        await expect(whatsappLink).toHaveAttribute("rel", /noopener/);
        await expect(whatsappLink).toHaveAttribute("rel", /noreferrer/);

        await expect(page.locator("form")).toHaveCount(0);
        await expect(page.getByRole("textbox")).toHaveCount(0);
        await expect(page.locator("input, textarea, select")).toHaveCount(0);

        const loginBtn = page.getByRole("button", { name: "Ir al inicio de sesión" });
        await expect(loginBtn).toBeVisible();

        const hasHorizontalOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(hasHorizontalOverflow).toBe(false);

        await page.screenshot({
          path: path.join(screenshotDir, `${routeCase.slug}-${vp.name}.png`),
          fullPage: true,
        });

        expect(unexpectedTraffic).toEqual([]);
      });
    }
  });
}

