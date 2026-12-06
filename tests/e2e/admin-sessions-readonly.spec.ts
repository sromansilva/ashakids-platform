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

const reportFixture = {
  id_reporte: 701,
  id_sesion: 901,
  estado_reporte: "FIRMADO",
  fecha_firma: "2026-12-01T16:00:00Z",
  observaciones_iniciales: "Paciente colaboró activamente en ejercicios de articulación /r/.",
  objetivos_trabajados: "Producción de fonema /r/ en posición inicial.",
  nivel_ayuda: "2",
  proximos_pasos: "Practicar tarjetas 10 minutos al día.",
};

const reportIndexFixture = {
  id_sesion: 901,
  paciente_nombre: "Lucía Prueba",
  fecha_sesion: "2026-12-01T15:00:00Z",
  estado_reporte: "FIRMADO",
};

async function setupAdminSessionsMocks(page: Page) {
  const mutations: Array<{ method: string; url: string }> = [];
  const reads: string[] = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      mutations.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked mutation ${method} ${path}` }, 405),
      );
    }

    if (method === "GET") {
      reads.push(path);
      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      if (path.endsWith("/sesiones/reportes/admin")) {
        return route.fulfill(
          jsonResponse([reportIndexFixture], 200, { "X-Total-Count": "1" }),
        );
      }
      if (path.endsWith("/sesiones/901/reporte")) {
        return route.fulfill(jsonResponse(reportFixture));
      }
      if (path.endsWith("/sesiones/901/reporte/pdf")) {
        return route.fulfill({
          status: 200,
          contentType: "application/pdf",
          body: Buffer.from("%PDF-1.4\n%Mock\n%%EOF\n"),
        });
      }
    }

    return route.fulfill(
      jsonResponse({ detail: `Unexpected ${method} ${path}` }, 404),
    );
  });

  return {
    getMutations: () => mutations,
    getReads: () => reads,
  };
}

test.describe("Admin sessions read-only policy", () => {
  test("ADMIN session and Meet deep links return to the report-only page", async ({ page }) => {
    const api = await setupAdminSessionsMocks(page);

    for (const path of ["/admin/sesion/301", "/admin/sesion/espera/301/meet"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/sesiones$/);
      await expect(page.getByRole("heading", { name: "Reportes clínicos" })).toBeVisible();
      await expect(page.getByRole("link", { name: /Meet|Reunión/i })).toHaveCount(0);
    }

    expect(api.getReads()).not.toContain("/api/v1/citas/301");
    expect(api.getMutations()).toEqual([]);
  });

  test("ADMIN views saved report only in /admin/sesiones without operational session data or write controls", async ({
    page,
  }) => {
    const api = await setupAdminSessionsMocks(page);

    await page.goto("/admin/sesiones");

    await expect(page.getByRole("heading", { name: "Reportes clínicos" })).toBeVisible();
    await expect(page.getByText("Lucía Prueba")).toBeVisible();
    await page.getByRole("button", { name: "Ver reporte clínico de Lucía Prueba" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Reporte clínico" })).toBeVisible();

    await expect(
      dialog.getByText("Paciente colaboró activamente en ejercicios de articulación /r/."),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Descargar reporte PDF" }),
    ).toBeVisible();

    const forbiddenButtons = [
      /Iniciar sesi[oó]n/i,
      /Finalizar sesi[oó]n/i,
      /Meet/i,
      /Reuni[oó]n/i,
      /Audio/i,
      /Micr[oó]fono/i,
      /Firmar/i,
      /Editor/i,
      /Publicar plan/i,
    ];

    for (const pattern of forbiddenButtons) {
      await expect(dialog.getByRole("button", { name: pattern })).toHaveCount(0);
    }

    await expect(dialog.getByText(/Plan cl[ií]nico/i)).toHaveCount(0);
    await expect(dialog.getByText("Asistencia")).toHaveCount(0);
    await expect(dialog.getByText("Modalidad")).toHaveCount(0);
    expect(api.getReads()).toContain("/api/v1/sesiones/reportes/admin");
    expect(api.getReads()).toContain("/api/v1/sesiones/901/reporte");
    expect(api.getReads()).not.toContain("/api/v1/sesiones");
    expect(api.getReads()).not.toContain("/api/v1/sesiones/901");
    expect(api.getReads()).not.toContain("/api/v1/citas/301");
    expect(api.getMutations()).toEqual([]);
  });

  test("ADM-05: refresh failure keeps loaded reports and open modal visible and recovers on retry", async ({
    page,
  }) => {
    const api = await setupAdminSessionsMocks(page);

    await page.goto("/admin/sesiones");

    await expect(page.getByRole("heading", { name: "Reportes clínicos" })).toBeVisible();
    await expect(page.getByText("Lucía Prueba")).toBeVisible();

    let failIndexRefresh = true;
    let signalRefreshStarted!: () => void;
    const refreshStarted = new Promise<void>((resolve) => {
      signalRefreshStarted = resolve;
    });
    let releaseRefresh!: () => void;
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });

    await page.route("**/api/v1/sesiones/reportes/admin*", async (route) => {
      if (!failIndexRefresh) {
        return route.fallback();
      }
      signalRefreshStarted();
      await refreshGate;
      return route.fulfill(
        jsonResponse({ detail: "Servicio temporalmente no disponible" }, 503),
      );
    });

    await page.getByRole("button", { name: "Actualizar" }).click();
    await refreshStarted;

    await page.getByRole("button", { name: "Ver reporte clínico de Lucía Prueba" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText("Paciente colaboró activamente en ejercicios de articulación /r/."),
    ).toBeVisible();

    releaseRefresh();

    const retryButton = page.getByRole("button", { name: "Reintentar" });
    await expect(retryButton).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Cerrar reporte clínico de Lucía Prueba/ }),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText("Paciente colaboró activamente en ejercicios de articulación /r/."),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Cerrar" }).click();
    await expect(dialog).toHaveCount(0);

    failIndexRefresh = false;
    await retryButton.click();

    await expect(retryButton).toHaveCount(0);
    await expect(page.getByText("Lucía Prueba")).toBeVisible();
    expect(api.getMutations()).toEqual([]);
  });
});
