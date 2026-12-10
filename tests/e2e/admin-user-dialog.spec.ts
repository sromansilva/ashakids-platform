import { expect, test, type Page, type Route } from "@playwright/test";

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

const adminUser = {
  id_usuario: 1,
  codigo_usuario: "ADM-001",
  email: "admin@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN",
  roles: ["ADMIN"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const syntheticUser = {
  id_usuario: 42,
  codigo_usuario: "USR-042",
  email: "lucia.mendez@example.test",
  nombres: "Lucía",
  apellidos: "Méndez",
  rol: "TERAPEUTA",
  roles: ["TERAPEUTA"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

async function setupSyntheticAdminUsersApi(page: Page) {
  await page.route("**/*", async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const { hostname, pathname } = url;
    const method = req.method();

    if (!LOOPBACK_HOSTS.has(hostname)) {
      return route.abort("blockedbyclient");
    }

    if (!pathname.startsWith("/api/v1/")) {
      return route.continue();
    }

    if (method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE") {
      return route.fulfill(
        jsonResponse({ detail: `Blocked mutating request ${method} ${pathname}` }, 405),
      );
    }

    if (method === "GET") {
      if (pathname.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (pathname.endsWith("/usuarios")) {
        return route.fulfill(
          jsonResponse([syntheticUser], 200, { "X-Total-Count": "1" }),
        );
      }
      if (pathname.endsWith(`/usuarios/${syntheticUser.id_usuario}`)) {
        return route.fulfill(jsonResponse(syntheticUser));
      }
      if (pathname.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      return route.fulfill(jsonResponse([]));
    }

    return route.fulfill(jsonResponse({ detail: `Unhandled ${method} ${pathname}` }, 404));
  });
}

async function assertDialogFitsViewport(page: Page, viewport: { width: number; height: number }) {
  const dialog = page.locator('[role="dialog"][aria-modal="true"]');
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeVisible();

  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
  }

  const hasHorizontalOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
}

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

test.describe("Admin /admin/usuarios modal lifecycle", () => {
  for (const vp of VIEWPORTS) {
    test(`opens single dialog for view and edit without orphans (${vp.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupSyntheticAdminUsersApi(page);

      await page.goto("/admin/usuarios");

      const fullName = `${syntheticUser.nombres} ${syntheticUser.apellidos}`;
      const viewTrigger = page.getByRole("button", { name: `Ver usuario ${fullName}` });
      const editTrigger = page.getByRole("button", { name: `Editar datos de ${fullName}` });

      await expect(viewTrigger).toBeVisible();
      await expect(editTrigger).toBeVisible();

      // 1. Open "Ver usuario" -> exactly one dialog with details title
      await viewTrigger.dblclick();
      const dialogs = page.locator('[role="dialog"][aria-modal="true"]');
      await expect(dialogs).toHaveCount(1);
      await expect(dialogs.getByRole("heading", { name: "Detalles del usuario" })).toBeVisible();
      await page.waitForTimeout(450);
      await expect(dialogs).toHaveCount(1);
      await assertDialogFitsViewport(page, vp);
      await page.screenshot({ path: testInfo.outputPath(`admin-usuarios-ver-${vp.name}.png`) });

      // 2. Escape closes "Ver usuario" and restores focus to the trigger
      await page.keyboard.press("Escape");
      await expect(dialogs).toHaveCount(0);
      await expect(viewTrigger).toBeFocused();

      // 3. Open "Editar datos" -> exactly one dialog with edit form
      await editTrigger.dblclick();
      await expect(dialogs).toHaveCount(1);
      await expect(dialogs.getByRole("heading", { name: "Editar usuario" })).toBeVisible();
      await page.waitForTimeout(450);
      await expect(dialogs).toHaveCount(1);
      await expect(dialogs.getByRole("textbox", { name: /Nombres/i })).toHaveValue(syntheticUser.nombres);
      await expect(dialogs.getByRole("textbox", { name: /Apellidos/i })).toHaveValue(syntheticUser.apellidos);
      await expect(dialogs.getByRole("textbox", { name: /Correo electrónico/i })).toHaveValue(syntheticUser.email);
      await assertDialogFitsViewport(page, vp);
      await page.screenshot({ path: testInfo.outputPath(`admin-usuarios-editar-${vp.name}.png`) });

      // 4. Cancelar closes the edit dialog and restores the list with no orphan dialogs
      await dialogs.getByRole("button", { name: "Cancelar" }).click();
      await expect(dialogs).toHaveCount(0);
      await expect(viewTrigger).toBeVisible();
      await expect(editTrigger).toBeVisible();
    });
  }
});
