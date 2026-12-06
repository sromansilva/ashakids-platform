import { expect, test } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:5174";
const appOrigin = new URL(baseURL).origin;
const publicWorldCatalog = [
  {
    id: "HABLA",
    version: "basica-1",
    name: "Taller de los Sonidos",
    description: "Habla y articulación: identifica palabras y sonidos en actividades básicas.",
    levels: [{ number: 1 }],
  },
  {
    id: "LENGUAJE",
    version: "basica-1",
    name: "La Isla de las Palabras",
    description: "Comprensión y expresión: resuelve pistas y ordena una historia.",
    levels: [{ number: 1 }],
  },
  {
    id: "FLUIDEZ",
    version: "basica-1",
    name: "Ritmo de las Palabras",
    description: "Fluidez: reconoce pausas y turnos de conversación.",
    levels: [{ number: 1 }],
  },
  {
    id: "VOZ",
    version: "basica-1",
    name: "El Estudio de la Voz",
    description: "Voz y habla: practica frases con dificultad progresiva.",
    levels: [{ number: 1 }],
  },
  {
    id: "OROFACIAL",
    version: "basica-1",
    name: "Laboratorio de los Gestos",
    description: "Motricidad orofacial: reconoce labios y lengua en preguntas ilustrativas.",
    levels: [{ number: 1 }],
  },
];

test("landing: Ashi abre al pulsar y no tapa el paso 03 a 1440x900", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== appOrigin) {
      await route.abort("blockedbyclient");
      return;
    }

    if (url.pathname.startsWith("/api/v1/")) {
      const authRequest = url.pathname === "/api/v1/auth/me";
      const catalogRequest = url.pathname === "/api/v1/juegos/catalogo";
      const therapistDirectoryRequest = url.pathname === "/api/v1/terapeutas";
      const status = authRequest ? 401 : catalogRequest || therapistDirectoryRequest ? 200 : 404;
      const body = authRequest
        ? { error: "No autenticado" }
        : catalogRequest
          ? publicWorldCatalog
          : therapistDirectoryRequest
            ? []
            : { error: "Ruta API sin fixture en esta prueba" };
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
      return;
    }

    await route.continue();
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });

  const step03 = page.locator(
    "#landing-steps .landing-step-list > li:nth-child(3) .landing-step-marker > span",
  );
  const dock = page.locator(".asha-landing .landing-assistant-dock");
  const trigger = page.getByRole("button", { name: "Abrir asistente Ashi" });

  await expect(step03).toHaveText("03");
  await expect(dock).toBeVisible();
  await expect(trigger).toBeVisible();

  const [badgeBounds, dockBounds] = await Promise.all([
    step03.boundingBox(),
    dock.boundingBox(),
  ]);
  expect(badgeBounds, "the 03 badge is in the viewport").not.toBeNull();
  expect(dockBounds, "the assistant dock is in the viewport").not.toBeNull();

  const badge = badgeBounds!;
  const floatingDock = dockBounds!;
  const sharesBadgeColumn =
    badge.x < floatingDock.x + floatingDock.width &&
    badge.x + badge.width > floatingDock.x;
  const overlaps =
    sharesBadgeColumn &&
    badge.y < floatingDock.y + floatingDock.height &&
    badge.y + badge.height > floatingDock.y;
  expect(sharesBadgeColumn, "at 1440px the dock should stay outside the 03 badge's column").toBe(false);
  expect(overlaps, "the floating dock must leave the 03 badge unobstructed").toBe(false);

  const touchAction = await trigger.evaluate((element) => getComputedStyle(element).touchAction);
  expect(touchAction, "landing trigger should keep normal pointer gestures").not.toBe("none");

  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hola, soy Ashi" })).toBeVisible();
  expect(new URL(page.url()).origin).toBe(appOrigin);
});
