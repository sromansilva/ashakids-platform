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
  "public-content",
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

async function expectNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

async function captureIfNeeded(page: Page, slug: string, vpName: string) {
  if (vpName !== "mobile" && vpName !== "mobile-390" && vpName !== "desktop") return;
  fs.mkdirSync(screenshotDir, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotDir, `${slug}-${vpName}.png`),
    fullPage: true,
  });
}

test.describe("PUB-12 /recursos", () => {
  for (const vp of VIEWPORTS) {
    test(`filtros por teclado/clic, categorías coherentes, ficha y sin overflow en ${vp.name}`, async ({
      page,
    }) => {
      const unexpectedTraffic = await setupLoopbackGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/recursos", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { level: 1, name: /Centro de Recursos/i }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const filterGroup = page.getByRole("group", { name: "Filtrar recursos" });
      const btnTodos = filterGroup.getByRole("button", { name: "Todos" });
      const btnArticulos = filterGroup.getByRole("button", { name: "Artículos" });
      const btnGuias = filterGroup.getByRole("button", { name: "Guías" });
      const btnFichas = filterGroup.getByRole("button", { name: "Fichas" });
      const cards = page.locator(".asha-card-interactive");

      await expect(btnTodos).toHaveAttribute("aria-pressed", "true");
      await expect(cards).toHaveCount(6);

      // Operable por teclado
      await btnArticulos.focus();
      await page.keyboard.press("Enter");
      await expect(btnArticulos).toHaveAttribute("aria-pressed", "true");
      await expect(btnTodos).toHaveAttribute("aria-pressed", "false");
      await expect(cards).toHaveCount(2);

      // Operable por clic
      await btnGuias.click();
      await expect(btnGuias).toHaveAttribute("aria-pressed", "true");
      await expect(cards).toHaveCount(2);

      await btnFichas.click();
      await expect(btnFichas).toHaveAttribute("aria-pressed", "true");
      await expect(cards).toHaveCount(2);

      await btnTodos.click();
      await expect(btnTodos).toHaveAttribute("aria-pressed", "true");
      await expect(cards).toHaveCount(6);

      // Abrir y cerrar una ficha
      await page
        .getByRole("button", { name: /Cómo apoyar el lenguaje de tu hijo en casa/i })
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);

      await captureIfNeeded(page, "recursos", vp.name);
      expect(unexpectedTraffic).toEqual([]);
    });
  }
});

test.describe("PUB-13 /ashi", () => {
  for (const vp of VIEWPORTS) {
    test(`ejemplos ilustrativos sin interacción en tiempo real y sin overflow en ${vp.name}`, async ({
      page,
    }) => {
      const unexpectedTraffic = await setupLoopbackGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/ashi", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { level: 1, name: /ASHI Intelligence en ASHAKids/i }),
      ).toBeVisible();
      await expect(
        page.getByText(/Ejemplos ilustrativos para explicar cómo acompaña ASHI/i),
      ).toBeVisible();
      await expect(page.getByText("Ejemplos ilustrativos", { exact: true })).toBeVisible();
      await expect(page.getByText("Sin datos reales", { exact: true })).toBeVisible();

      // Sin interacción en tiempo real (sin formularios ni campos de chat)
      await expect(page.locator("form")).toHaveCount(0);
      await expect(page.getByRole("textbox")).toHaveCount(0);

      await expectNoHorizontalOverflow(page);
      await captureIfNeeded(page, "ashi", vp.name);
      expect(unexpectedTraffic).toEqual([]);
    });
  }
});

test.describe("PUB-14 /sobre-nosotros", () => {
  for (const vp of VIEWPORTS) {
    test(`título, contenido principal y layout responsivo en ${vp.name}`, async ({ page }) => {
      const unexpectedTraffic = await setupLoopbackGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/sobre-nosotros", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", {
          level: 1,
          name: /Nuestra misión es acompañar a cada niño/i,
        }),
      ).toBeVisible();
      await expect(page.getByText(/ASHAKids nació en 2024/i)).toBeVisible();

      await expectNoHorizontalOverflow(page);
      await captureIfNeeded(page, "sobre-nosotros", vp.name);
      expect(unexpectedTraffic).toEqual([]);
    });
  }
});

test.describe("PUB-15 /ayuda", () => {
  for (const vp of VIEWPORTS) {
    test(`búsqueda, acordeón teclado/clic, estado vacío y copy de aprobación en ${vp.name}`, async ({
      page,
    }) => {
      const unexpectedTraffic = await setupLoopbackGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/ayuda", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { level: 1, name: /Centro de Ayuda/i }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // Copy de aprobación si se solicita cuenta
      const accountFaqBtn = page.getByRole("button", {
        name: /¿Cómo solicito una cuenta familiar en ASHAKids\?/i,
      });
      await accountFaqBtn.click();
      await expect(accountFaqBtn).toHaveAttribute("aria-expanded", "true");
      await expect(
        page.getByText(/únicamente si el equipo aprueba la solicitud/i),
      ).toBeVisible();

      // Buscar "sesion" encuentra la pregunta con sesiones
      const searchInput = page.getByRole("searchbox", {
        name: "Buscar preguntas frecuentes",
      });
      await searchInput.fill("sesion");
      const virtualFaqBtn = page.getByRole("button", {
        name: /¿Cómo funcionan las sesiones virtuales\?/i,
      });
      await expect(virtualFaqBtn).toBeVisible();

      // Acordeón por teclado
      await virtualFaqBtn.focus();
      await page.keyboard.press("Enter");
      await expect(virtualFaqBtn).toHaveAttribute("aria-expanded", "true");

      // Estado sin resultados
      await searchInput.fill("zzzz-sin-coincidencias");
      await expect(
        page.getByText(/No encontramos resultados para «zzzz-sin-coincidencias»/i),
      ).toBeVisible();

      await searchInput.fill("");
      await captureIfNeeded(page, "ayuda", vp.name);
      expect(unexpectedTraffic).toEqual([]);
    });
  }
});

test.describe("PUB-16 /contacto", () => {
  for (const vp of VIEWPORTS) {
    test(`copy condicionado a aprobación, link WhatsApp seguro y botón a /ayuda en ${vp.name}`, async ({
      page,
    }) => {
      const unexpectedTraffic = await setupLoopbackGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/contacto", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { level: 1, name: /Conversemos por WhatsApp/i }),
      ).toBeVisible();
      await expect(
        page.getByText(/Si el equipo aprueba la solicitud, el personal autorizado crea la cuenta/i),
      ).toBeVisible();

      // Inspeccionar CTA de WhatsApp sin abrirlo
      const whatsappLink = page.getByRole("link", {
        name: /Solicitar información por WhatsApp/i,
      });
      await expect(whatsappLink).toBeVisible();
      await expect(whatsappLink).toHaveAttribute("href", /^https:\/\/wa\.me\//);
      await expect(whatsappLink).toHaveAttribute("target", "_blank");
      await expect(whatsappLink).toHaveAttribute("rel", /noopener/);
      await expect(whatsappLink).toHaveAttribute("rel", /noreferrer/);

      await expectNoHorizontalOverflow(page);
      await captureIfNeeded(page, "contacto", vp.name);

      // Botón interno de ayuda llega a /ayuda
      await page.getByRole("button", { name: /Ver Centro de Ayuda/i }).click();
      await expect(page).toHaveURL(/\/ayuda$/);
      await expect(
        page.getByRole("heading", { level: 1, name: /Centro de Ayuda/i }),
      ).toBeVisible();

      expect(unexpectedTraffic).toEqual([]);
    });
  }
});
