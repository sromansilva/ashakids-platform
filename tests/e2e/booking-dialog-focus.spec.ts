import { expect, test, type Page } from "@playwright/test";

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

const parentUser = {
  id_usuario: 3,
  codigo_usuario: "qa-padre",
  email: "padre@example.test",
  nombres: "Sofía",
  apellidos: "Prueba",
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

const slotInicio = "2026-12-10T15:00:00.000Z";
const slotFin = "2026-12-10T15:40:00.000Z";

async function mockFamilyBookingApi(page: Page) {
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (method === "GET") {
      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(parentUser));
      }
      if (path.endsWith("/padres/me")) {
        return route.fulfill(jsonResponse({ user: parentUser, perfil_tutor: null }));
      }
      if (path.endsWith("/pacientes")) {
        return route.fulfill(jsonResponse([childFixture], 200, { "X-Total-Count": "1" }));
      }
      if (path.endsWith("/terapeutas")) {
        return route.fulfill(jsonResponse([therapistFixture], 200, { "X-Total-Count": "1" }));
      }
      if (/\/pacientes\/\d+\/recorrido$/.test(path)) {
        return route.fulfill(
          jsonResponse({
            introduccion_pendiente: false,
            introduccion_atendida: true,
            terapia_habilitada: true,
          })
        );
      }
      if (/\/pacientes\/\d+\/tratamientos$/.test(path)) {
        return route.fulfill(
          jsonResponse([{ id_tratamiento: 88, estado_tratamiento: "ACTIVO" }], 200, {
            "X-Total-Count": "1",
          })
        );
      }
      if (/\/terapeutas\/\d+\/turnos$/.test(path)) {
        return route.fulfill(
          jsonResponse([
            {
              inicio: slotInicio,
              fin: slotFin,
              disponible: true,
              motivo: "Disponible",
            },
          ])
        );
      }
      if (path.includes("/notificaciones")) {
        return route.fulfill(jsonResponse({ items: [], unreadCount: 0 }));
      }
      if (path.endsWith("/citas")) {
        return route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
      }
      return route.abort();
    }

    if (method === "POST" && path.endsWith("/citas")) {
      return route.fulfill(
        jsonResponse(
          {
            id_reserva: 999,
            id_paciente: 501,
            id_terapeuta: 12,
            id_tratamiento: 88,
            fecha_hora_inicio: slotInicio,
            fecha_hora_fin: slotFin,
            modalidad: "PRESENCIAL",
            estado_reserva: "CONFIRMADA",
            estado_sesion: "NO_INICIADA",
          },
          201
        )
      );
    }

    return route.abort();
  });
}

test.describe("BookingDialog confirmation focus & Tab trap", () => {
  test("moves focus to confirmation, traps Tab/Shift+Tab, and restores trigger focus on close", async ({ page }) => {
    await mockFamilyBookingApi(page);
    await page.goto("/padre/agenda");

    const trigger = page.getByRole("button", { name: /Agendar cita|Nueva cita/i }).first();
    await expect(trigger).toBeVisible();
    await trigger.focus();
    await trigger.click();

    const formDialog = page.getByRole("dialog", { name: /Agendar cita/i });
    await expect(formDialog).toBeVisible();
    await expect(formDialog).toHaveAttribute("aria-modal", "true");

    // Select the mocked available slot
    const slotButton = formDialog.locator("button").filter({ hasText: /10:00/ }).first();
    await expect(slotButton).toBeVisible();
    await slotButton.click();

    // Advance to review step, then submit synthetic booking
    await formDialog.getByRole("button", { name: /Continuar|Revisar/i }).click();
    const confirmBtn = formDialog.getByRole("button", { name: /Confirmar cita/i });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    // Verify transition to confirmation dialog
    const confirmedDialog = page.getByRole("dialog");
    await expect(confirmedDialog).toBeVisible();
    await expect(confirmedDialog).toHaveAttribute("aria-modal", "true");
    const confirmedHeading = confirmedDialog.locator("#booking-confirmed-title");
    await expect(confirmedHeading).toBeVisible();
    await expect(confirmedHeading).toBeFocused();

    // Tab moves into the first action ("Cerrar") and stays inside the dialog
    await page.keyboard.press("Tab");
    const closeBtn = confirmedDialog.getByRole("button", { name: "Cerrar" });
    await expect(closeBtn).toBeFocused();

    // Tab moves to "Ver mi agenda"
    await page.keyboard.press("Tab");
    const agendaBtn = confirmedDialog.getByRole("button", { name: "Ver mi agenda" });
    await expect(agendaBtn).toBeFocused();

    // Tab wraps back to "Cerrar" without escaping
    await page.keyboard.press("Tab");
    await expect(closeBtn).toBeFocused();

    // Shift+Tab wraps back to "Ver mi agenda" without escaping
    await page.keyboard.press("Shift+Tab");
    await expect(agendaBtn).toBeFocused();

    // Escape closes the dialog and restores focus to the original trigger
    await page.keyboard.press("Escape");
    await expect(confirmedDialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("keeps modality selector for new booking and locks modality when rescheduling", async ({ page }) => {
    await mockFamilyBookingApi(page);
    await page.goto("/padre/agenda");

    // New booking preserves modality selector
    const newBookingTrigger = page.getByRole("button", { name: /Agendar cita|Nueva cita/i }).first();
    await newBookingTrigger.click();
    const newDialog = page.getByRole("dialog", { name: /Agendar cita/i });
    await expect(newDialog.getByRole("radiogroup", { name: "Modalidad" })).toBeVisible();
    await expect(newDialog.getByRole("radio", { name: /Presencial/i })).toBeVisible();
    await expect(newDialog.getByRole("radio", { name: /Virtual/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(newDialog).toBeHidden();

    // Rescheduling hides modality selector and explains preservation
    const rescheduledAppointment = {
      id_reserva: 777,
      id_paciente: 501,
      id_terapeuta: 12,
      id_tratamiento: 88,
      paciente_nombre: "Mateo Mendoza",
      terapeuta_nombre: "Lucía Gómez",
      tipo_cita: "TERAPIA",
      fecha_hora_inicio: slotInicio,
      fecha_hora_fin: slotFin,
      modalidad: "VIRTUAL",
      estado_reserva: "CONFIRMADA",
      estado_sesion: "NO_INICIADA",
    };

    await page.route(/\/api\/v1\/citas\/777(?:\?.*)?$/, async (route) => {
      if (route.request().method() === "GET") {
        return route.fulfill(jsonResponse(rescheduledAppointment));
      }
      return route.fallback();
    });

    await page.route("**/api/v1/citas*", async (route) => {
      if (route.request().method() === "GET") {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith("/citas")) {
          return route.fulfill(
            jsonResponse([rescheduledAppointment], 200, { "X-Total-Count": "1" })
          );
        }
      }
      return route.fallback();
    });

    await page.reload();
    const dec10Btn = page.getByRole("button", { name: /10 de diciembre de 2026/i }).first();
    await expect(dec10Btn).toBeVisible();
    await dec10Btn.click();

    const eventBtn = page.getByRole("button", { name: /Lucía Gómez.*Mateo Mendoza/i }).first();
    await expect(eventBtn).toBeVisible();
    await eventBtn.click();

    const rescheduleBtn = page.getByRole("button", { name: /Reprogramar/i }).first();
    await expect(rescheduleBtn).toBeVisible();
    await rescheduleBtn.click();

    const rescheduleDialog = page.getByRole("dialog", { name: /Reprogramar cita/i });
    await expect(rescheduleDialog).toBeVisible();
    await expect(rescheduleDialog.getByRole("radiogroup", { name: "Modalidad" })).toHaveCount(0);
    await expect(rescheduleDialog.getByText(/Modalidad:\s*Virtual/i)).toBeVisible();
    await expect(rescheduleDialog.getByText("La modalidad y el lugar se conservarán al reprogramar.")).toBeVisible();
  });

  test("shows 409 conflict error on failed POST /citas and clears it when choosing a different slot", async ({
    page,
  }) => {
    const secondSlotInicio = "2026-12-10T16:00:00.000Z";
    const secondSlotFin = "2026-12-10T16:40:00.000Z";

    await mockFamilyBookingApi(page);

    // Override /turnos to expose two slots and POST /citas to return 409 Conflict
    await page.route(/\/api\/v1\/terapeutas\/\d+\/turnos(?:\?.*)?$/, async (route) => {
      if (route.request().method() === "GET") {
        return route.fulfill(
          jsonResponse([
            {
              inicio: slotInicio,
              fin: slotFin,
              disponible: true,
              motivo: "Disponible",
            },
            {
              inicio: secondSlotInicio,
              fin: secondSlotFin,
              disponible: true,
              motivo: "Disponible",
            },
          ])
        );
      }
      return route.fallback();
    });

    await page.route("**/api/v1/citas", async (route) => {
      if (route.request().method() === "POST") {
        return route.fulfill(
          jsonResponse(
            {
              detail: "El horario seleccionado ya no está disponible.",
            },
            409
          )
        );
      }
      return route.fallback();
    });

    await page.goto("/padre/agenda");

    const trigger = page.getByRole("button", { name: /Agendar cita|Nueva cita/i }).first();
    await expect(trigger).toBeVisible();
    await trigger.click();

    const formDialog = page.getByRole("dialog", { name: /Agendar cita/i });
    await expect(formDialog).toBeVisible();

    // Select first slot, advance to review, and submit
    const firstSlotBtn = formDialog.locator("button").filter({ hasText: /10:00/ }).first();
    await expect(firstSlotBtn).toBeVisible();
    await firstSlotBtn.click();

    await formDialog.getByRole("button", { name: /Continuar|Revisar/i }).click();
    const confirmBtn = formDialog.getByRole("button", { name: /Confirmar cita/i });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    // Assert the 409 error appears
    const errorAlert = formDialog.getByRole("alert");
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(/El horario seleccionado ya no está disponible/i);

    // Return to slot selection, then choose a different slot
    await formDialog.getByRole("button", { name: "Editar selección" }).click();

    const secondSlotBtn = formDialog.locator("button").filter({ hasText: /11:00/ }).first();
    await expect(secondSlotBtn).toBeVisible();
    await secondSlotBtn.click();

    // Assert the previous error clears
    await expect(errorAlert).toBeHidden();
  });

  test("renders consent revocation modal above BookingDialog overlay and cancels without writes", async ({ page }) => {
    let writeRequestsCount = 0;

    await page.route("**/api/v1/**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method().toUpperCase();

      if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        writeRequestsCount += 1;
        return route.fulfill(jsonResponse({ error: "Write not allowed in read-only test" }, 405));
      }

      if (method === "GET") {
        if (path.endsWith("/auth/me")) {
          return route.fulfill(jsonResponse(parentUser));
        }
        if (path.endsWith("/pacientes")) {
          return route.fulfill(jsonResponse([childFixture], 200, { "X-Total-Count": "1" }));
        }
        if (path.endsWith("/terapeutas")) {
          return route.fulfill(jsonResponse([therapistFixture], 200, { "X-Total-Count": "1" }));
        }
        if (/\/pacientes\/\d+\/recorrido$/.test(path)) {
          return route.fulfill(
            jsonResponse({
              introduccion_pendiente: false,
              introduccion_atendida: false,
              terapia_habilitada: false,
            })
          );
        }
        if (/\/pacientes\/\d+\/tratamientos$/.test(path)) {
          return route.fulfill(
            jsonResponse([], 200, {
              "X-Total-Count": "0",
            })
          );
        }
        if (/\/terapeutas\/\d+\/turnos$/.test(path)) {
          return route.fulfill(
            jsonResponse([
              {
                inicio: slotInicio,
                fin: slotFin,
                disponible: true,
                motivo: "Disponible",
              },
            ])
          );
        }
        if (/\/clinica\/consentimientos\/\d+$/.test(path)) {
          return route.fulfill(
            jsonResponse({
              id_paciente: 501,
              consentido: true,
              estado: "CONCEDIDO",
              tipo_consentimiento: "EVALUACION_FONOLOGICA_IA",
            })
          );
        }
        if (path.includes("/notificaciones")) {
          return route.fulfill(jsonResponse({ items: [], unreadCount: 0 }));
        }
        if (path.endsWith("/citas")) {
          return route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
        }
      }

      return route.abort();
    });

    await page.goto("/padre/agenda");

    const trigger = page.getByRole("button", { name: /Agendar cita|Nueva cita/i }).first();
    await expect(trigger).toBeVisible();
    await trigger.click();

    const formDialog = page.getByRole("dialog", { name: /Agendar cita/i });
    await expect(formDialog).toBeVisible();

    const slotButton = formDialog.locator("button").filter({ hasText: /10:00/ }).first();
    await expect(slotButton).toBeVisible();
    await slotButton.click();

    await formDialog.getByRole("button", { name: /Continuar|Revisar/i }).click();
    await expect(formDialog.getByText("Autorización activa")).toBeVisible();

    await formDialog.getByRole("button", { name: "Revocar autorización" }).click();
    const revokeDialog = page.getByRole("dialog", { name: /Revocar autorización/i });
    await expect(revokeDialog).toBeVisible();
    await expect(revokeDialog).toHaveAttribute("aria-modal", "true");

    const layerCheck = await page.evaluate(() => {
      const getDialogName = (el: Element): string => {
        const ariaLabel = el.getAttribute("aria-label");
        if (ariaLabel) return ariaLabel;
        const labelledBy = el.getAttribute("aria-labelledby");
        if (!labelledBy) return "";
        return labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ")
          .trim();
      };

      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'));
      const bookingEl = dialogs.find((el) => getDialogName(el).includes("Agendar cita")) ?? null;
      const revokeEl = dialogs.find((el) => getDialogName(el).includes("Revocar autorización")) ?? null;

      const bookingOverlay = bookingEl?.closest(".booking-dialog-overlay, [style*='z-index'], .fixed") ?? null;
      const revokeOverlay = revokeEl?.closest(".fixed") ?? null;

      const bookingZ = bookingOverlay
        ? Number.parseInt(getComputedStyle(bookingOverlay).zIndex || "0", 10)
        : 0;
      const revokeZ = revokeOverlay
        ? Number.parseInt(getComputedStyle(revokeOverlay).zIndex || "0", 10)
        : 0;

      const rect = revokeEl?.getBoundingClientRect();
      const topEl = rect
        ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        : null;

      return {
        bookingZ,
        revokeZ,
        isTopElementInsideRevokeDialog: Boolean(revokeEl && topEl && revokeEl.contains(topEl)),
      };
    });

    expect(layerCheck.revokeZ).toBeGreaterThan(layerCheck.bookingZ);
    expect(layerCheck.isTopElementInsideRevokeDialog).toBe(true);

    // Cancelar con Escape mantiene el consentimiento activo y 0 escrituras
    await page.keyboard.press("Escape");
    await expect(revokeDialog).toBeHidden();
    await expect(formDialog.getByText("Autorización activa")).toBeVisible();
    expect(writeRequestsCount).toBe(0);
  });
});
