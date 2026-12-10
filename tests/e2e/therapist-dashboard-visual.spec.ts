import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const SCREENSHOT_DIR = path.join(
  REPO_ROOT,
  "frontend",
  "output",
  "playwright",
  "therapist-dashboard",
);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const SYNTHETIC_THERAPIST = {
  id_usuario: 901,
  codigo_usuario: "TER-901",
  email: "terapeuta.demo@example.test",
  nombres: "Terapeuta",
  apellidos: "Demo",
  rol: "TERAPEUTA" as const,
  roles: ["TERAPEUTA" as const],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const SYNTHETIC_PATIENTS = [
  {
    id_paciente: 301,
    codigo_paciente: "PAC-301",
    nombres_paciente: "Lucía",
    apellidos_paciente: "Antícona",
    fecha_nacimiento: "2018-05-12",
    edad: 7,
    activo: true,
    estado_tratamiento: "ACTIVO",
  },
  {
    id_paciente: 302,
    codigo_paciente: "PAC-302",
    nombres_paciente: "Mateo",
    apellidos_paciente: "Quispe",
    fecha_nacimiento: "2019-09-20",
    edad: 6,
    activo: true,
    estado_tratamiento: "ACTIVO",
  },
];

function buildAppointmentsFixture(now: number) {
  return [
    {
      id_reserva: 501,
      id_paciente: 301,
      paciente_nombre: "Lucía Antícona",
      terapeuta_nombre: "Terapeuta Demo",
      estado_reserva: "CONFIRMADA",
      fecha_hora_inicio: new Date(now - 10 * 60 * 1000).toISOString(),
      fecha_hora_fin: new Date(now + 20 * 60 * 1000).toISOString(),
      modalidad: "VIRTUAL",
    },
    {
      id_reserva: 502,
      id_paciente: 302,
      paciente_nombre: "Mateo Quispe",
      terapeuta_nombre: "Terapeuta Demo",
      estado_reserva: "CONFIRMADA",
      fecha_hora_inicio: new Date(now + 30 * 60 * 1000).toISOString(),
      fecha_hora_fin: new Date(now + 75 * 60 * 1000).toISOString(),
      modalidad: "PRESENCIAL",
    },
  ];
}

function jsonResponse(
  body: unknown,
  status = 200,
  headers?: Record<string, string>,
) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function boxesIntersect(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

async function setupTherapistReadOnlyRoutes(
  page: Page,
  options: {
    patients?: unknown[];
    appointments?: unknown[];
    sessions?: unknown[];
  } = {},
) {
  const patients = options.patients ?? SYNTHETIC_PATIENTS;
  const appointments = options.appointments ?? [];
  const sessions = options.sessions ?? [];
  const writes: Array<{ method: string; url: string }> = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      return route.abort("blockedbyclient");
    }

    const pathname = url.pathname;
    if (!pathname.startsWith("/api/")) {
      return route.continue();
    }

    const method = req.method();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      writes.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked write ${method} ${pathname}` }, 405),
      );
    }

    if (method === "HEAD") {
      return route.fulfill({ status: 200 });
    }

    if (method === "GET") {
      if (pathname.endsWith("/auth/me") || pathname.endsWith("/auth/session")) {
        return route.fulfill(jsonResponse(SYNTHETIC_THERAPIST));
      }

      if (pathname.includes("/pacientes")) {
        return route.fulfill(
          jsonResponse(patients, 200, {
            "X-Total-Count": String(patients.length),
          }),
        );
      }

      if (pathname.includes("/citas")) {
        return route.fulfill(
          jsonResponse(appointments, 200, {
            "X-Total-Count": String(appointments.length),
          }),
        );
      }

      if (pathname.includes("/sesiones")) {
        return route.fulfill(
          jsonResponse(sessions, 200, {
            "X-Total-Count": String(sessions.length),
          }),
        );
      }

      return route.fulfill(
        jsonResponse([], 200, { "X-Total-Count": "0" }),
      );
    }

    return route.fulfill(jsonResponse({ detail: "Method not allowed" }, 405));
  });

  return { writes };
}

async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

const QUICK_ACTION_DESCRIPTIONS = [
  "Gestiona la información de tus pacientes.",
  "Revisa tus citas y sesiones programadas.",
  "Registra y consulta reportes de atención.",
] as const;

async function assertQuickActionDescriptionsNotTruncated(page: Page) {
  for (const descText of QUICK_ACTION_DESCRIPTIONS) {
    const desc = page.locator(".operational-dashboard__actions").getByText(descText, { exact: true });
    await expect(desc).toBeVisible();
    const styles = await desc.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return {
        textOverflow: cs.textOverflow,
        whiteSpace: cs.whiteSpace,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    });
    expect(styles.textOverflow).not.toBe("ellipsis");
    expect(styles.whiteSpace).not.toBe("nowrap");
    expect(styles.scrollWidth).toBeLessThanOrEqual(styles.clientWidth);
  }
}

async function assertPrimaryControlsReachable(page: Page) {
  const controls = [
    page.getByRole("button", { name: /Actualizar panel/i }),
    page.getByRole("button", { name: /Ver pacientes/i }),
    page.getByRole("button", { name: /Consultar agenda/i }),
    page.getByRole("button", { name: /Ver reportes/i }),
  ];

  for (const control of controls) {
    await expect(control).toBeVisible();
    await expect(control).toBeEnabled();
    const box = await control.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);
  }
}

async function assertAshiDockDoesNotOverlap(page: Page) {
  const dock = page.locator(".landing-assistant-dock");
  const dockCount = await dock.count();
  if (dockCount === 0) return;

  const isDockVisible = await dock.first().isVisible();
  if (!isDockVisible) return;

  const dockBox = await dock.first().boundingBox();
  expect(dockBox).not.toBeNull();

  const protectedTargets = page.locator(
    "header a, header button, aside nav a, aside nav button, .operational-dashboard__actions button, .operational-dashboard__workspace button",
  );
  const count = await protectedTargets.count();

  for (let i = 0; i < count; i += 1) {
    const target = protectedTargets.nth(i);
    if (!(await target.isVisible())) continue;
    const targetBox = await target.boundingBox();
    if (!targetBox) continue;
    expect(boxesIntersect(dockBox!, targetBox)).toBe(false);
  }
}

test.describe("Therapist dashboard visual & read-only audit (/terapeuta)", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  for (const vp of VIEWPORTS) {
    test(`renders upcoming appointment, excludes started one, and passes layout checks at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const appointments = buildAppointmentsFixture(Date.now());
      const { writes } = await setupTherapistReadOnlyRoutes(page, {
        appointments,
        sessions: [],
      });

      await page.goto("/terapeuta", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { name: "¡Hola, Terapeuta Demo!" }),
      ).toBeVisible();

      const upcomingCard = page
        .locator("section.operational-dashboard .operational-dashboard__workspace > div")
        .nth(1);
      await expect(upcomingCard.getByText("Mateo Quispe")).toBeVisible();
      await expect(upcomingCard.getByText("Lucía Antícona")).toHaveCount(0);

      await assertPrimaryControlsReachable(page);
      await assertQuickActionDescriptionsNotTruncated(page);
      await assertAshiDockDoesNotOverlap(page);
      if (vp.width === 768) {
        const quickActions = page.locator(".operational-dashboard__actions > button");
        const firstArrowBox = await quickActions.nth(0).locator("> div").nth(1).boundingBox();
        const secondIconBox = await quickActions
          .nth(1)
          .locator("> div")
          .nth(0)
          .locator("> div")
          .nth(0)
          .boundingBox();
        expect(firstArrowBox).not.toBeNull();
        expect(secondIconBox).not.toBeNull();
        expect(boxesIntersect(firstArrowBox!, secondIconBox!)).toBe(false);
        expect(firstArrowBox!.x + firstArrowBox!.width).toBeLessThanOrEqual(secondIconBox!.x);
      }
      if (vp.width <= 639) {
        const dock = page.locator(".landing-assistant-dock");
        await expect(dock).toBeVisible();
        await expect(page.locator(".mobile-topbar-brand")).toBeHidden();
        const dockBox = await dock.boundingBox();
        const headerBox = await page
          .locator("header:has(.mobile-topbar-brand)")
          .boundingBox();
        expect(dockBox).not.toBeNull();
        expect(headerBox).not.toBeNull();
        expect(dockBox!.y).toBeGreaterThanOrEqual(headerBox!.y);
        expect(dockBox!.y + dockBox!.height).toBeLessThanOrEqual(
          headerBox!.y + headerBox!.height,
        );
      }
      await assertNoHorizontalOverflow(page);

      expect(writes).toHaveLength(0);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `therapist-dashboard-${vp.name}.png`),
        fullPage: false,
      });
    });
  }

  test("renders compact empty state cleanly at 1440x900 with zero writes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const { writes } = await setupTherapistReadOnlyRoutes(page, {
      patients: [],
      appointments: [],
      sessions: [],
    });

    await page.goto("/terapeuta", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: "¡Hola, Terapeuta Demo!" }),
    ).toBeVisible();
    await expect(page.getByText("No tienes sesiones en curso.")).toBeVisible();
    await expect(
      page.getByText("No hay próximas citas registradas."),
    ).toBeVisible();

    await assertPrimaryControlsReachable(page);
    await assertAshiDockDoesNotOverlap(page);
    await assertNoHorizontalOverflow(page);

    expect(writes).toHaveLength(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "therapist-dashboard-empty-1440x900.png"),
      fullPage: false,
    });
  });
});
