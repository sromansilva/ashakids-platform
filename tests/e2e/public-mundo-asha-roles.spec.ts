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
  "public-mundo-asha",
);

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

type NonFamilyRole = "TERAPEUTA" | "ADMIN" | "SOPORTE_TECNICO";

const CATALOG_FIXTURE = [
  {
    id: "HABLA",
    version: "1.0.0",
    name: "Mundo del Habla",
    description: "Sonidos y articulación clara.",
    levels: [{ number: 1 }, { number: 2 }, { number: 3 }],
  },
  {
    id: "LENGUAJE",
    version: "1.0.0",
    name: "Mundo del Lenguaje",
    description: "Vocabulario y frases cotidianas.",
    levels: [{ number: 1 }, { number: 2 }, { number: 3 }],
  },
  {
    id: "FLUIDEZ",
    version: "1.0.0",
    name: "Mundo de la Fluidez",
    description: "Ritmo pausado al hablar.",
    levels: [{ number: 1 }, { number: 2 }, { number: 3 }],
  },
  {
    id: "VOZ",
    version: "1.0.0",
    name: "Mundo de la Voz",
    description: "Respiración y cuidado vocal.",
    levels: [{ number: 1 }, { number: 2 }, { number: 3 }],
  },
  {
    id: "OROFACIAL",
    version: "1.0.0",
    name: "Mundo Orofacial",
    description: "Praxias y movilidad oral.",
    levels: [{ number: 1 }, { number: 2 }, { number: 3 }],
  },
];

function userFixture(role: NonFamilyRole) {
  const id = role === "TERAPEUTA" ? 21 : role === "ADMIN" ? 1 : 31;
  return {
    id_usuario: id,
    email: `${role.toLowerCase()}@ashakids.test`,
    nombres: "Usuario",
    apellidos: role,
    codigo_usuario: `USR-${id}`,
    rol: role,
    roles: [role],
    activo: true,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

async function setupLoopbackApi(page: Page, role: NonFamilyRole | null) {
  const unexpectedTraffic: string[] = [];
  let writeCount = 0;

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

    if (!isReadMethod) {
      writeCount += 1;
      unexpectedTraffic.push(`${method} ${reqPath}`);
      return route.fulfill(jsonResponse({ error: "Method Not Allowed" }, 405));
    }

    if (reqPath === "/api/v1/auth/me") {
      if (!role) {
        return route.fulfill(jsonResponse({ error: "No autenticado" }, 401));
      }
      return route.fulfill(jsonResponse(userFixture(role), 200));
    }

    if (reqPath === "/api/v1/juegos/catalogo") {
      return route.fulfill(jsonResponse(CATALOG_FIXTURE, 200));
    }

    if (reqPath === "/api/v1/terapeutas" && url.searchParams.get("limit") === "50") {
      return route.fulfill(jsonResponse([], 200));
    }

    if (reqPath.startsWith("/api/")) {
      unexpectedTraffic.push(`${method} ${reqPath}${url.search}`);
      return route.fulfill(jsonResponse({ error: "Not Found" }, 404));
    }

    return route.continue();
  });

  return {
    unexpectedTraffic,
    getWriteCount: () => writeCount,
  };
}

function attachRuntimeErrorListeners(
  page: Page,
  options: { allowExpectedAuth401?: boolean } = {},
) {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (
      options.allowExpectedAuth401 &&
      text.includes("401") &&
      text.includes("Failed to load resource")
    ) {
      try {
        const locUrl = msg.location().url;
        if (locUrl && new URL(locUrl).pathname === "/api/v1/auth/me") {
          return;
        }
      } catch {
        // Si la URL no es válida, registrar como error real.
      }
    }
    errors.push(`console.error: ${text}`);
  });
  return errors;
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

async function captureIfNeeded(page: Page, slug: string, vpName: string) {
  if (vpName !== "mobile" && vpName !== "desktop") return;
  fs.mkdirSync(screenshotDir, { recursive: true });

  const worldsSection = page.locator("#landing-worlds");
  await worldsSection.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(screenshotDir, `${slug}-${vpName}-heading.png`),
  });

  const lastCard = worldsSection.locator(".mundo-card").last();
  await lastCard.scrollIntoViewIfNeeded();
  const lastCardImg = lastCard.locator("img").first();
  await expect(
    lastCardImg,
    `Last .mundo-card img should be visible (${slug}, ${vpName}, ${page.url()})`,
  ).toBeVisible();
  await lastCardImg.evaluate(async (img: HTMLImageElement, ctx) => {
    const deadline = Date.now() + 10_000;
    while (!img.complete || img.naturalWidth <= 0) {
      if (Date.now() > deadline) {
        throw new Error(
          `Last .mundo-card img did not load (${ctx.slug}, ${ctx.vpName}, ${ctx.url}): complete=${img.complete}, naturalWidth=${img.naturalWidth}`,
        );
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    if (typeof img.decode === "function") {
      await img.decode();
    }
  }, { slug, vpName, url: page.url() });
  await page.screenshot({
    path: path.join(screenshotDir, `${slug}-${vpName}-last-card.png`),
  });
}

async function expectFooterAboveDockOnCompactViewports(page: Page, vpName: string) {
  if (vpName !== "mobile" && vpName !== "tablet") return;

  await page.evaluate(() => {
    const root = document.getElementById("root");
    const target =
      root && root.scrollHeight > root.clientHeight
        ? root
        : document.scrollingElement ?? document.documentElement;
    target.scrollTo({ top: target.scrollHeight, behavior: "instant" });
  });

  await page.waitForFunction(() => {
    const root = document.getElementById("root");
    const target =
      root && root.scrollHeight > root.clientHeight
        ? root
        : document.scrollingElement ?? document.documentElement;
    return target.scrollTop + target.clientHeight >= target.scrollHeight - 2;
  });

  const dock = page.locator(".landing-assistant-dock");
  const footerControl = page.locator("footer a, footer button").last();

  await expect(dock).toBeVisible();
  await expect(footerControl).toBeVisible();

  const controlBox = await footerControl.boundingBox();
  const dockBox = await dock.boundingBox();
  expect(controlBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  if (controlBox && dockBox) {
    expect(controlBox.y + controlBox.height).toBeLessThanOrEqual(dockBox.y);
  }
}

test.describe("PUB-17 /mundo-asha público para visitante y roles no familiares", () => {
  for (const vp of VIEWPORTS) {
    test(`visitante en ${vp.name}: redirige a /#landing-worlds, muestra 5 mundos, diálogo accesible y /login`, async ({
      page,
    }) => {
      const { unexpectedTraffic, getWriteCount } = await setupLoopbackApi(page, null);
      const runtimeErrors = attachRuntimeErrorListeners(page, {
        allowExpectedAuth401: true,
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/mundo-asha", { waitUntil: "domcontentloaded" });

      await expect(page).toHaveURL(/\/#landing-worlds$/);

      const worldsSection = page.locator("#landing-worlds");
      await expect(worldsSection).toBeVisible();
      await expect(
        worldsSection.getByRole("heading", { name: /Descubre\s+Mundo ASHA/i }),
      ).toBeVisible();

      const cards = worldsSection.locator(".mundo-card");
      await expect(cards).toHaveCount(5);

      await expectNoHorizontalOverflow(page);
      await captureIfNeeded(page, "visitor-landing-worlds", vp.name);
      await expectFooterAboveDockOnCompactViewports(page, vp.name);

      const firstExploreBtn = cards.first().getByRole("button");
      await firstExploreBtn.focus();
      await firstExploreBtn.click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("heading", { name: "¡Una aventura te espera!" }),
      ).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(firstExploreBtn).toBeFocused();

      await firstExploreBtn.click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Iniciar sesión" }).click();

      await expect(page).toHaveURL(/\/login$/);
      const routerFrom = await page.evaluate(() => {
        const state = window.history.state as
          | { usr?: { from?: { pathname?: string; search?: string } } }
          | null;
        return state?.usr?.from ?? null;
      });
      if (routerFrom) {
        expect(routerFrom.pathname).toBe("/mundo-asha");
        expect(routerFrom.search).toBe("?world=HABLA");
      }

      expect(getWriteCount()).toBe(0);
      expect(unexpectedTraffic).toEqual([]);
      expect(runtimeErrors).toEqual([]);
    });
  }

  for (const role of ["TERAPEUTA", "ADMIN", "SOPORTE_TECNICO"] as const) {
    for (const vp of VIEWPORTS) {
      test(`${role} en ${vp.name}: redirige a /#landing-worlds y muestra aviso reservado a familias`, async ({
        page,
      }) => {
        const { unexpectedTraffic, getWriteCount } = await setupLoopbackApi(page, role);
        const runtimeErrors = attachRuntimeErrorListeners(page);

        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto("/mundo-asha", { waitUntil: "domcontentloaded" });

        await expect(page).toHaveURL(/\/#landing-worlds$/);

        const worldsSection = page.locator("#landing-worlds");
        await expect(worldsSection).toBeVisible();
        const cards = worldsSection.locator(".mundo-card");
        await expect(cards).toHaveCount(5);

        await expect(page.locator(".family-center")).toHaveCount(0);
        await expectNoHorizontalOverflow(page);
        await captureIfNeeded(page, `${role.toLowerCase()}-landing-worlds`, vp.name);
        await expectFooterAboveDockOnCompactViewports(page, vp.name);

        await cards.first().getByRole("button").click();

        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await expect(
          dialog.getByRole("heading", { name: "Este espacio es para familias" }),
        ).toBeVisible();
        await expect(
          dialog.getByRole("button", { name: "Iniciar sesión" }),
        ).toHaveCount(0);

        await dialog.getByRole("button", { name: "Ahora no" }).click();
        await expect(dialog).toBeHidden();

        expect(getWriteCount()).toBe(0);
        expect(unexpectedTraffic).toEqual([]);
        expect(runtimeErrors).toEqual([]);
      });
    }
  }
});
