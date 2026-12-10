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
  "pro-dock",
);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

type Role = "ADMIN" | "SOPORTE_TECNICO";

interface RoleUserFixture {
  id_usuario: number;
  codigo_usuario: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: Role;
  roles: Role[];
  activo: boolean;
  estado_cuenta: string;
}

const ROLE_USERS: Record<Role, RoleUserFixture> = {
  ADMIN: {
    id_usuario: 1,
    codigo_usuario: "qa-admin",
    email: "admin@example.test",
    nombres: "Admin",
    apellidos: "Prueba",
    rol: "ADMIN",
    roles: ["ADMIN"],
    activo: true,
    estado_cuenta: "ACTIVA",
  },
  SOPORTE_TECNICO: {
    id_usuario: 2,
    codigo_usuario: "qa-soporte",
    email: "soporte@example.test",
    nombres: "Soporte",
    apellidos: "Prueba",
    rol: "SOPORTE_TECNICO",
    roles: ["SOPORTE_TECNICO"],
    activo: true,
    estado_cuenta: "ACTIVA",
  },
};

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

async function setupProDockMocks(page: Page, role: Role) {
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

    if (method === "GET") {
      if (pathname.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(ROLE_USERS[role]));
      }

      if (pathname.endsWith("/soporte/incidencias")) {
        return route.fulfill(
          jsonResponse({ items: [], total: 0 }, 200, { "X-Total-Count": "0" }),
        );
      }

      if (
        pathname.endsWith("/sesiones/reportes/admin") ||
        pathname.endsWith("/incidencias/enviadas") ||
        pathname.endsWith("/notificaciones")
      ) {
        return route.fulfill(
          jsonResponse([], 200, { "X-Total-Count": "0" }),
        );
      }

      return route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
    }

    return route.fulfill(jsonResponse({ detail: "Method not allowed" }, 405));
  });

  return { writes };
}

async function assertTabletLayoutAndNoDock(page: Page) {
  await expect(page.locator(".landing-assistant-dock")).toHaveCount(0);

  const navControls = page.locator(
    "aside nav a, aside nav button, header a, header button, main h1",
  );
  const count = await navControls.count();
  let visibleCount = 0;
  for (let i = 0; i < count; i += 1) {
    const el = navControls.nth(i);
    if (await el.isVisible()) {
      visibleCount += 1;
      const box = await el.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeGreaterThan(0);
    }
  }
  expect(visibleCount).toBeGreaterThan(0);

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
}

test.describe("Shared professional Ashi-dock tablet regression (768x900)", () => {
  test("ADMIN /admin/sesiones: dock absent, controls reachable, no overflow, zero writes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    const { writes } = await setupProDockMocks(page, "ADMIN");

    await page.goto("/admin/sesiones", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Reportes clínicos", exact: true }),
    ).toBeVisible();

    await assertTabletLayoutAndNoDock(page);
    expect(writes).toHaveLength(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "admin-sesiones-768x900.png"),
      fullPage: false,
    });
  });

  test("SOPORTE_TECNICO /soporte/incidencias: dock absent, controls reachable, no overflow, zero writes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    const { writes } = await setupProDockMocks(page, "SOPORTE_TECNICO");

    await page.goto("/soporte/incidencias", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Incidencias técnicas", exact: true }),
    ).toBeVisible();

    await assertTabletLayoutAndNoDock(page);
    expect(writes).toHaveLength(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "soporte-incidencias-768x900.png"),
      fullPage: false,
    });
  });
});
