import { expect, test, type Page } from "@playwright/test";

test.use({ timezoneId: "America/Lima" });

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

const FIXED_NOW = new Date("2026-12-06T08:30:00-05:00");

const parentUser = {
  id_usuario: 3,
  codigo_usuario: "qa-padre",
  email: "padre@example.test",
  nombres: "Sofía",
  apellidos: "Mendoza",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
  estado_cuenta: "ACTIVA",
};

const childFixture = {
  id_paciente: 501,
  id_padre: 3,
  nombres_paciente: "Mateo",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2020-05-10",
  edad: 6,
  activo: true,
  avatar: "ashi",
};

const therapistFixture = {
  id_terapeuta: 12,
  nombres: "Lucía",
  apellidos: "Gómez",
  especialidad: "Lenguaje",
  activo: true,
};

const slot10 = {
  inicio: "2026-12-06T15:00:00.000Z", // 10:00 America/Lima
  fin: "2026-12-06T15:40:00.000Z", // 10:40 America/Lima
  disponible: true,
  motivo: "Disponible",
};

const slot11 = {
  inicio: "2026-12-06T16:00:00.000Z", // 11:00 America/Lima
  fin: "2026-12-06T16:40:00.000Z", // 11:40 America/Lima
  disponible: true,
  motivo: "Disponible",
};

interface BookingMockOptions {
  slots: Array<{ inicio: string; fin: string; disponible: boolean; motivo?: string }>;
  onCreateAppointment?: (
    body: Record<string, unknown>,
    attempt: number,
  ) => { status: number; body: unknown };
}

async function setupIsolatedFamilyAgendaMocks(page: Page, options: BookingMockOptions) {
  let createAttempts = 0;
  const capturedCreatePayloads: Array<Record<string, unknown>> = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const host = url.hostname.toLowerCase();
    const isLoopback =
      host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";

    if (!isLoopback) {
      await route.abort();
      return;
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/v1/")) {
      await route.continue();
      return;
    }

    if (method === "GET") {
      if (path.endsWith("/auth/me")) {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }
      if (path.endsWith("/pacientes")) {
        await route.fulfill(jsonResponse([childFixture], 200, { "X-Total-Count": "1" }));
        return;
      }
      if (path.endsWith("/citas")) {
        await route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
        return;
      }
      if (path.includes("/notificaciones")) {
        await route.fulfill(jsonResponse({ items: [], unreadCount: 0 }));
        return;
      }
      if (path.endsWith("/terapeutas")) {
        await route.fulfill(jsonResponse([therapistFixture], 200, { "X-Total-Count": "1" }));
        return;
      }
      if (/\/pacientes\/\d+\/recorrido$/.test(path)) {
        await route.fulfill(
          jsonResponse({
            introduccion_pendiente: false,
            introduccion_atendida: true,
            terapia_habilitada: true,
          }),
        );
        return;
      }
      if (/\/pacientes\/\d+\/tratamientos$/.test(path)) {
        await route.fulfill(
          jsonResponse(
            [
              {
                id_tratamiento: 88,
                nombre_tratamiento: "Plan de Lenguaje",
                estado_tratamiento: "ACTIVO",
              },
            ],
            200,
            { "X-Total-Count": "1" },
          ),
        );
        return;
      }
      if (/\/terapeutas\/\d+\/turnos$/.test(path)) {
        await route.fulfill(jsonResponse(options.slots));
        return;
      }

      await route.fulfill(jsonResponse([]));
      return;
    }

    if (method === "POST" && path.endsWith("/citas")) {
      createAttempts += 1;
      const body = (req.postDataJSON() ?? {}) as Record<string, unknown>;
      capturedCreatePayloads.push(body);

      if (options.onCreateAppointment) {
        const custom = options.onCreateAppointment(body, createAttempts);
        await route.fulfill(jsonResponse(custom.body, custom.status));
        return;
      }

      await route.fulfill(
        jsonResponse(
          {
            id_reserva: 990 + createAttempts,
            ...body,
            estado_reserva: "CONFIRMADA",
            estado_sesion: "PROGRAMADA",
          },
          201,
        ),
      );
      return;
    }

    // Bloquear cualquier otro método de escritura no simulado
    await route.abort();
  });

  return {
    getCapturedPayloads: () => capturedCreatePayloads,
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

const VIEWPORTS = [
  { name: "mobile 360x800", width: 360, height: 800 },
  { name: "mobile 390x844", width: 390, height: 844 },
  { name: "desktop 1440x900", width: 1440, height: 900 },
] as const;

test.describe("Padre agenda - flujo de reserva PAD-11", () => {
  for (const vp of VIEWPORTS) {
    test(`disponibilidad con reserva satisfactoria (${vp.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.clock.install({ time: FIXED_NOW });

      const { getCapturedPayloads } = await setupIsolatedFamilyAgendaMocks(page, {
        slots: [slot10],
      });

      await page.goto("/padre/agenda");
      await assertNoHorizontalOverflow(page);

      await page
        .getByRole("main")
        .locator("header")
        .getByRole("button", { name: "Agendar cita", exact: true })
        .click();

      await expect(page.getByRole("dialog")).toHaveCount(1);
      const dialog = page.getByRole("dialog", { name: /Agendar cita/i });
      await expect(dialog).toBeVisible();
      await assertNoHorizontalOverflow(page);

      const slotBtn = dialog.getByRole("button", { name: /10:00 · Disponible/i });
      await expect(slotBtn).toBeVisible();
      await slotBtn.click();
      await expect(slotBtn).toHaveAttribute("aria-pressed", "true");

      const reviewBtn = dialog.getByRole("button", { name: /Revisar cita/i });
      await expect(reviewBtn).toBeEnabled();
      await reviewBtn.click();

      const summary = dialog.getByRole("region", { name: /Resumen de la cita/i });
      await expect(summary).toBeVisible();
      await expect(summary.getByText("Mateo Mendoza")).toBeVisible();
      await expect(summary.getByText("Lucía Gómez")).toBeVisible();
      await expect(summary.getByText(/06\/12\/2026 · 10:00–10:40/)).toBeVisible();

      await dialog.getByRole("button", { name: /Confirmar cita/i }).click();

      const confirmedDialog = page.getByRole("dialog", {
        name: /Cita confirmada para el 06\/12\/2026 a las 10:00/i,
      });
      await expect(confirmedDialog).toBeVisible();
      await expect(
        confirmedDialog.getByText(/También la encontrarás en tu agenda y recibirás un aviso\./i),
      ).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath("booking-confirmed.png") });

      const payloads = getCapturedPayloads();
      expect(payloads).toHaveLength(1);
      expect(payloads[0]).toMatchObject({
        id_paciente: 501,
        id_terapeuta: 12,
        id_tratamiento: 88,
        tipo_cita: "TERAPIA",
        fecha_hora_inicio: slot10.inicio,
        fecha_hora_fin: slot10.fin,
      });
    });

    test(`ausencia de horarios disponibles (${vp.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.clock.install({ time: FIXED_NOW });

      await setupIsolatedFamilyAgendaMocks(page, {
        slots: [],
      });

      await page.goto("/padre/agenda");
      await assertNoHorizontalOverflow(page);

      await page
        .getByRole("main")
        .locator("header")
        .getByRole("button", { name: "Agendar cita", exact: true })
        .click();

      await expect(page.getByRole("dialog")).toHaveCount(1);
      const dialog = page.getByRole("dialog", { name: /Agendar cita/i });
      await expect(dialog).toBeVisible();
      await assertNoHorizontalOverflow(page);

      const footerStatus = dialog.locator("#booking-footer-status");
      const reviewBtn = dialog.getByRole("button", { name: /Revisar cita/i });
      await expect(footerStatus).toBeVisible();
      await expect(footerStatus).toHaveText("No hay horarios disponibles para esta fecha. Elige otra fecha para continuar.");
      await expect(footerStatus).toBeInViewport();
      await expect(reviewBtn).toBeDisabled();
      await expect(reviewBtn).toBeInViewport();
      await expect(reviewBtn).toHaveAttribute("aria-describedby", "booking-footer-status");

      const noSlotsHeading = dialog.getByText("No hay horarios para este día");
      await noSlotsHeading.scrollIntoViewIfNeeded();
      await expect(noSlotsHeading).toBeVisible();
      await expect(dialog.getByText("Prueba con otra fecha para ver más opciones.")).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath("booking-no-slots.png") });
    });

    test(`conflicto 409 con recuperación y reintento (${vp.name})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.clock.install({ time: FIXED_NOW });

      const { getCapturedPayloads } = await setupIsolatedFamilyAgendaMocks(page, {
        slots: [slot10, slot11],
        onCreateAppointment: (body, attempt) => {
          if (attempt === 1) {
            return {
              status: 409,
              body: {
                message: "El horario seleccionado ya fue reservado por otra familia.",
              },
            };
          }
          return {
            status: 201,
            body: {
              id_reserva: 992,
              ...body,
              estado_reserva: "CONFIRMADA",
              estado_sesion: "PROGRAMADA",
            },
          };
        },
      });

      await page.goto("/padre/agenda");
      await assertNoHorizontalOverflow(page);

      await page
        .getByRole("main")
        .locator("header")
        .getByRole("button", { name: "Agendar cita", exact: true })
        .click();

      await expect(page.getByRole("dialog")).toHaveCount(1);
      const dialog = page.getByRole("dialog", { name: /Agendar cita/i });
      await expect(dialog).toBeVisible();

      await dialog.getByRole("button", { name: /10:00 · Disponible/i }).click();
      await dialog.getByRole("button", { name: /Revisar cita/i }).click();
      await dialog.getByRole("button", { name: /Confirmar cita/i }).click();

      const footer = dialog.locator(".booking-dialog-footer");
      const conflictAlert = footer
        .getByRole("alert")
        .filter({ hasText: /El horario seleccionado ya fue reservado por otra familia\./i });
      await expect(conflictAlert).toBeVisible();

      const alertBox = await conflictAlert.boundingBox();
      expect(alertBox).not.toBeNull();
      expect(alertBox!.x).toBeGreaterThanOrEqual(0);
      expect(alertBox!.y).toBeGreaterThanOrEqual(0);
      expect(alertBox!.x + alertBox!.width).toBeLessThanOrEqual(vp.width);
      expect(alertBox!.y + alertBox!.height).toBeLessThanOrEqual(vp.height);

      const footerHint = footer.locator("> p");
      const editBtn = footer.getByRole("button", { name: "Editar selección", exact: true });
      const confirmBtn = footer.getByRole("button", { name: "Confirmar cita", exact: true });

      await expect(footerHint).toContainText(/horario ya se ocupó/i);
      await expect(editBtn).toBeEnabled();
      await expect(confirmBtn).toBeDisabled();

      for (const el of [footerHint, editBtn, confirmBtn]) {
        await expect(el).toBeVisible();
        const itemBox = await el.boundingBox();
        expect(itemBox).not.toBeNull();
        expect(itemBox!.x).toBeGreaterThanOrEqual(0);
        expect(itemBox!.y).toBeGreaterThanOrEqual(0);
        expect(itemBox!.x + itemBox!.width).toBeLessThanOrEqual(vp.width);
        expect(itemBox!.y + itemBox!.height).toBeLessThanOrEqual(vp.height);

        const intersects =
          alertBox!.x < itemBox!.x + itemBox!.width &&
          alertBox!.x + alertBox!.width > itemBox!.x &&
          alertBox!.y < itemBox!.y + itemBox!.height &&
          alertBox!.y + alertBox!.height > itemBox!.y;
        expect(intersects).toBe(false);
      }

      await page.screenshot({ path: testInfo.outputPath("booking-conflict-409.png") });

      // Recuperación: editar selección, elegir otro horario y reintentar
      await dialog.getByRole("button", { name: /Editar selección/i }).click();

      const slot11Btn = dialog.getByRole("button", { name: /11:00 · Disponible/i });
      await expect(slot11Btn).toBeVisible();
      await slot11Btn.click();

      await dialog.getByRole("button", { name: /Revisar cita/i }).click();
      const summary = dialog.getByRole("region", { name: /Resumen de la cita/i });
      await expect(summary.getByText(/06\/12\/2026 · 11:00–11:40/)).toBeVisible();
      await expect(footer.getByRole("alert")).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: /Confirmar cita/i })).toBeEnabled();

      await dialog.getByRole("button", { name: /Confirmar cita/i }).click();

      const confirmedDialog = page.getByRole("dialog", {
        name: /Cita confirmada para el 06\/12\/2026 a las 11:00/i,
      });
      await expect(confirmedDialog).toBeVisible();

      const payloads = getCapturedPayloads();
      expect(payloads).toHaveLength(2);
      expect(payloads[0].fecha_hora_inicio).toBe(slot10.inicio);
      expect(payloads[1].fecha_hora_inicio).toBe(slot11.inicio);
      expect(payloads[1].fecha_hora_fin).toBe(slot11.fin);
    });
  }
});
