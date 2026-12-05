import { expect, test, type Page } from "@playwright/test";

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

const adminUser = {
  id_usuario: 1,
  codigo_usuario: "qa-admin",
  email: "admin@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const ADMIN_ROUTES = [
  "/admin/usuarios",
  "/admin/citas",
  "/admin/sesiones",
  "/admin/solicitudes",
  "/admin/sesion/1",
  "/admin/sesion/espera/1/sesion",
  "/admin/dashboard",
  "/admin/contenido",
  "/admin/ml",
  "/admin/config",
] as const;

async function setupAdminApiMocks(page: Page) {
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    const method = req.method();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      return route.fulfill(jsonResponse({ ok: true }));
    }

    if (path === "/api/v1/auth/me") {
      return route.fulfill(jsonResponse(adminUser));
    }

    if (path === "/api/v1/clinica/tratamientos/pronostico-estado") {
      return route.fulfill(jsonResponse({ disponible: false }));
    }

    return route.fulfill(jsonResponse([]));
  });
}

test.describe("Admin route smoke tests", () => {
  for (const routePath of ADMIN_ROUTES) {
    test(`renders ${routePath} without generic error or pageerror`, async ({ page }) => {
      const pageErrors: Error[] = [];
      page.on("pageerror", (err) => {
        pageErrors.push(err);
      });

      await setupAdminApiMocks(page);
      await page.goto(routePath, { waitUntil: "domcontentloaded" });

      await expect(page.locator("body")).toBeVisible();
      await expect(page.locator("body")).not.toBeEmpty();

      await expect(
        page.getByText(/Algo salió mal|Error inesperado|Application error/i),
      ).toHaveCount(0);

      expect(pageErrors).toEqual([]);
    });
  }
});
