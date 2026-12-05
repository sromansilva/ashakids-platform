import { expect, test, type Page } from "@playwright/test";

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

test.describe("Admin patient reactivation", () => {
  test("reactivates an inactive patient from the admin profile dialog", async ({
    page,
  }) => {
    const api = await mockAdminPatientsApi(page);

    await page.goto("/admin/pacientes");
    const table = page.getByRole("table");
    await expect(table.getByText("Nina Prueba")).toBeVisible();

    await page.getByRole("button", { name: "Ver detalle de Nina Prueba" }).click();
    await expect(page.getByText("Perfil del paciente")).toBeVisible();

    const reactivateButton = page.getByRole("button", {
      name: /Reactivar paciente/i,
    });
    await expect(reactivateButton).toBeVisible();

    await reactivateButton.click();
    const confirmation = page.getByRole("alertdialog", {
      name: "Confirmar reactivación",
    });
    await expect(confirmation).toBeVisible();
    await confirmation.getByRole("button", { name: "Confirmar reactivación" }).click();

    await expect.poll(() => api.getReactivateCalls()).toBe(1);
    await expect(page.getByText("Perfil del paciente")).toBeHidden();
    await expect(table.getByText("Activo", { exact: true })).toBeVisible();
  });
});
