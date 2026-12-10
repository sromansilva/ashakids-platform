import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";

const SPEC_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SPEC_DIR, "../..");
const SCREENSHOT_DIR = path.join(
  REPO_ROOT,
  "frontend/output/playwright/admin-pacientes",
);

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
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

async function mockAdminPatientsApi(page: Page) {
  let reactivateCalls = 0;
  const patientFixture = {
    id_paciente: 501,
    id_tutor: 3,
    nombres_paciente: "Nina",
    apellidos_paciente: "Prueba",
    fecha_nacimiento: "2019-08-15",
    sexo: "Femenino",
    activo: false,
    tutor_nombre: "Sofía Prueba",
  };

  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      return route.abort("blockedbyclient");
    }
    return route.continue();
  });

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (method === "GET") {
      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (path.endsWith("/pacientes")) {
        return route.fulfill(
          jsonResponse([patientFixture], 200, { "X-Total-Count": "1" }),
        );
      }
      if (path.endsWith("/tratamientos")) {
        return route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      return route.fulfill(jsonResponse([]));
    }

    if (method === "PATCH" && path.endsWith("/admin/pacientes/501/reactivar")) {
      reactivateCalls += 1;
      patientFixture.activo = true;
      return route.fulfill(
        jsonResponse({ ok: true, id_paciente: 501, activo: true }),
      );
    }

    return route.fulfill(
      jsonResponse({ detail: `Unhandled ${method} ${path}` }, 404),
    );
  });

  return {
    getReactivateCalls: () => reactivateCalls,
  };
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasNoOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(hasNoOverflow).toBe(true);
}

async function expectVisibleInViewport(locator: Locator, page: Page) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  }
}

test.describe("Admin patient reactivation", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  for (const vp of VIEWPORTS) {
    test(`visual inspection and reactivation at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const api = await mockAdminPatientsApi(page);

      await page.goto("/admin/pacientes");
      const headerDescription = page.getByText(
        "Registrar paciente es para una familia que ya tiene cuenta. Para crear una familia y sus hijos a la vez, ve a Gestión de cuentas.",
        { exact: true },
      );
      await expect(headerDescription).toBeVisible();
      await expect(headerDescription).not.toHaveClass(/line-clamp-2/);
      const patientRecord =
        vp.width < 640
          ? page.getByRole("article").filter({ hasText: "Nina Prueba" })
          : page.getByRole("row", { name: /Nina Prueba/i });
      await expect(patientRecord.getByText("Nina Prueba")).toBeVisible();
      await expect(
        page.getByText("1 paciente registrado", { exact: true }),
      ).toBeVisible();
      const inactiveBadge = patientRecord.getByText("Inactivo", { exact: true });
      await expect(inactiveBadge).toBeVisible();
      await expect(inactiveBadge).toHaveClass(/bg-surface-2/);

      const detailButton = page.getByRole("button", {
        name: "Ver detalle de Nina Prueba",
      });
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("alertdialog")).toHaveCount(0);
      await expectVisibleInViewport(detailButton, page);
      await expectNoHorizontalOverflow(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `admin-pacientes-${vp.name}-01-lista.png`),
      });

      await detailButton.click();
      await expect(page.getByText("Perfil del paciente")).toBeVisible();

      const reactivateButton = page.getByRole("button", {
        name: /Reactivar paciente/i,
      });
      await expect(page.getByRole("dialog")).toHaveCount(1);
      await expect(page.getByRole("alertdialog")).toHaveCount(0);
      await expectVisibleInViewport(reactivateButton, page);
      await expectNoHorizontalOverflow(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `admin-pacientes-${vp.name}-02-perfil.png`),
      });

      await reactivateButton.click();
      const confirmation = page.getByRole("alertdialog", {
        name: "Confirmar reactivación",
      });
      await expect(confirmation).toBeVisible();
      const confirmButton = confirmation.getByRole("button", {
        name: "Confirmar reactivación",
      });
      await expect(page.getByRole("alertdialog")).toHaveCount(1);
      await expectVisibleInViewport(confirmButton, page);
      await expectNoHorizontalOverflow(page);
      await page.screenshot({
        path: path.join(
          SCREENSHOT_DIR,
          `admin-pacientes-${vp.name}-03-confirmacion.png`,
        ),
      });

      await confirmButton.click();

      await expect.poll(() => api.getReactivateCalls()).toBe(1);
      await expect(page.getByText("Perfil del paciente")).toBeHidden();
      const activeBadge = patientRecord.getByText("Activo", { exact: true });
      await expect(activeBadge).toBeVisible();
      await expect(activeBadge).toHaveClass(/bg-ok-soft/);
    });
  }
});
