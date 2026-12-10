import { expect, test } from "@playwright/test";

test.use({ timezoneId: "America/Lima" });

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

test.describe("Padre agenda UX y accesibilidad", () => {
  test("encabezado mensual tras Ver todas y nombres accesibles en botones de día", async ({
    page,
  }) => {
    await page.clock.install({
      time: new Date("2026-12-04T15:00:00-05:00"),
    });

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

    const childrenFixture = [
      {
        id_paciente: 501,
        id_padre: 3,
        nombres_paciente: "Mateo",
        apellidos_paciente: "Mendoza",
        fecha_nacimiento: "2020-05-10",
        edad: 6,
        activo: true,
        avatar: "ashi",
      },
    ];

    const appointmentsFixture = [
      {
        id_reserva: 901,
        id_paciente: 501,
        paciente_nombre: "Mateo Mendoza",
        terapeuta_nombre: "Lucía Paredes",
        fecha_hora_inicio: "2026-12-04T10:00:00-05:00",
        fecha_hora_fin: "2026-12-04T10:45:00-05:00",
        estado_reserva: "CONFIRMADA",
        modalidad: "VIRTUAL",
        estado_sesion: "PROGRAMADA",
        meet_url: null,
      },
      {
        id_reserva: 902,
        id_paciente: 501,
        paciente_nombre: "Mateo Mendoza",
        terapeuta_nombre: "Lucía Paredes",
        fecha_hora_inicio: "2026-12-18T11:00:00-05:00",
        fecha_hora_fin: "2026-12-18T11:45:00-05:00",
        estado_reserva: "CONFIRMADA",
        modalidad: "PRESENCIAL",
        estado_sesion: "PROGRAMADA",
        meet_url: null,
      },
    ];

    await page.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;

      if (path.endsWith("/auth/me")) {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }
      if (path.includes("/pacientes")) {
        await route.fulfill(
          jsonResponse(childrenFixture, 200, {
            "X-Total-Count": String(childrenFixture.length),
          }),
        );
        return;
      }
      if (path.includes("/citas") || path.includes("/reservas")) {
        await route.fulfill(
          jsonResponse(appointmentsFixture, 200, {
            "X-Total-Count": String(appointmentsFixture.length),
          }),
        );
        return;
      }
      if (path.includes("/notificaciones")) {
        await route.fulfill(jsonResponse([]));
        return;
      }

      await route.fulfill(jsonResponse([]));
    });

    await page.goto("/padre/agenda");

    await expect(
      page.getByRole("heading", { name: "Citas del 4 de diciembre (1)" }),
    ).toBeVisible();

    const todayBtn = page.getByRole("button", {
      name: /4 de diciembre de 2026, Hoy, Seleccionado, con citas/i,
    });
    await expect(todayBtn).toBeVisible();
    await expect(todayBtn).toHaveAttribute("aria-pressed", "true");

    const day18Btn = page.getByRole("button", {
      name: /18 de diciembre de 2026(?:, Seleccionado)?, con citas/i,
    });
    await day18Btn.click();

    await expect(
      page.getByRole("heading", { name: "Citas del 18 de diciembre (1)" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /18 de diciembre de 2026, Seleccionado, con citas/i,
      }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Ver todas" }).click();

    await expect(
      page.getByRole("heading", { name: "Citas de diciembre 2026 (2)" }),
    ).toBeVisible();

    const todayAfterVerTodas = page.getByRole("button", {
      name: /4 de diciembre de 2026, Hoy, con citas/i,
    });
    await expect(todayAfterVerTodas).toBeVisible();
    await expect(todayAfterVerTodas).toHaveAttribute("aria-pressed", "false");
    await expect(todayAfterVerTodas).toHaveAttribute("aria-current", "date");

    for (const dayName of [
      "Lunes",
      "Martes",
      "Miércoles",
      "Jueves",
      "Viernes",
      "Sábado",
      "Domingo",
    ]) {
      await expect(
        page.getByRole("columnheader", { name: dayName }),
      ).toBeVisible();
    }

    for (const width of [360, 375]) {
      await page.setViewportSize({ width, height: 800 });

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasHorizontalOverflow).toBe(false);

      const box = await day18Btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("foco visible por teclado en botón Volver al inicio en 360, 375, 767 y desktop", async ({
    page,
  }) => {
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

    const childrenFixture = [
      {
        id_paciente: 501,
        id_padre: 3,
        nombres_paciente: "Mateo",
        apellidos_paciente: "Mendoza",
        fecha_nacimiento: "2020-05-10",
        edad: 6,
        activo: true,
        avatar: "ashi",
      },
    ];

    await page.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;

      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(parentUser));
      }
      if (path.endsWith("/pacientes")) {
        return route.fulfill(jsonResponse(childrenFixture));
      }
      if (path.endsWith("/citas")) {
        return route.fulfill(jsonResponse([]));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      return route.fulfill(jsonResponse([]));
    });

    const viewports = [
      { width: 360, height: 800 },
      { width: 375, height: 800 },
      { width: 767, height: 900 },
      { width: 1280, height: 800 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto("/padre/agenda");

      const brandBtn = page.getByRole("button", { name: "Volver al inicio" });
      await expect(brandBtn).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(brandBtn).toBeFocused();

      const focusStyles = await brandBtn.evaluate((el) => {
        const s = window.getComputedStyle(el);
        return {
          outlineStyle: s.outlineStyle,
          outlineWidth: parseFloat(s.outlineWidth),
          outlineColor: s.outlineColor,
        };
      });

      expect(focusStyles.outlineStyle).not.toBe("none");
      expect(focusStyles.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(focusStyles.outlineColor).not.toBe("rgba(0, 0, 0, 0)");
    }
  });

  test("mantiene diálogo de cancelación abierto con error accesible y permite reintentar o cerrar", async ({
    page,
  }) => {
    await page.clock.install({
      time: new Date("2026-12-04T15:00:00-05:00"),
    });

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

    const childrenFixture = [
      {
        id_paciente: 501,
        id_padre: 3,
        nombres_paciente: "Mateo",
        apellidos_paciente: "Mendoza",
        fecha_nacimiento: "2020-05-10",
        edad: 6,
        activo: true,
        avatar: "ashi",
      },
    ];

    let appointmentState = "CONFIRMADA";
    let cancelAttempts = 0;

    const buildAppointment = () => ({
      id_reserva: 901,
      id_paciente: 501,
      id_terapeuta: 12,
      paciente_nombre: "Mateo Mendoza",
      terapeuta_nombre: "Lucía Paredes",
      fecha_hora_inicio: "2026-12-04T10:00:00-05:00",
      fecha_hora_fin: "2026-12-04T10:45:00-05:00",
      estado_reserva: appointmentState,
      modalidad: "VIRTUAL",
      estado_sesion: "PROGRAMADA",
      meet_url: null,
    });

    await page.route("**/api/v1/**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method();

      if (path.endsWith("/auth/me")) {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }
      if (path.includes("/pacientes")) {
        await route.fulfill(
          jsonResponse(childrenFixture, 200, {
            "X-Total-Count": String(childrenFixture.length),
          }),
        );
        return;
      }
      if (method !== "GET" && /\/citas\/901/.test(path)) {
        cancelAttempts += 1;
        if (cancelAttempts === 1) {
          await route.fulfill(
            jsonResponse(
              { detail: "No se pudo cancelar la cita en este momento." },
              500,
            ),
          );
          return;
        }
        appointmentState = "CANCELADA";
        await route.fulfill(jsonResponse(buildAppointment()));
        return;
      }
      if (method === "GET" && /\/citas\/901$/.test(path)) {
        await route.fulfill(jsonResponse(buildAppointment()));
        return;
      }
      if (path.includes("/citas") || path.includes("/reservas")) {
        const list = [buildAppointment()];
        await route.fulfill(
          jsonResponse(list, 200, {
            "X-Total-Count": String(list.length),
          }),
        );
        return;
      }
      await route.fulfill(jsonResponse([]));
    });

    await page.goto("/padre/agenda");

    const aptButton = page
      .getByRole("button", { name: /Lucía Paredes.*Mateo Mendoza/i })
      .first();
    await expect(aptButton).toBeVisible();
    await aptButton.click();

    await page.getByRole("button", { name: /Cancelar cita/i }).click();

    const confirmDialog = page.getByRole("dialog", { name: "Cancelar cita" });
    await expect(confirmDialog).toBeVisible();

    await confirmDialog.getByRole("button", { name: "Confirmar" }).click();

    await expect(confirmDialog).toBeVisible();
    const errorAlert = confirmDialog.getByRole("alert");
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(
      "No se pudo cancelar la cita en este momento.",
    );

    await confirmDialog.getByRole("button", { name: "Confirmar" }).click();
    await expect(confirmDialog).toBeHidden();
    await expect(page.getByText("Cita cancelada en el servidor")).toBeVisible();
  });

  test("política de 24 horas en detalle de cita: bloqueado (puede_editar=false) vs permitido (puede_editar=true)", async ({
    page,
  }) => {
    await page.clock.install({
      time: new Date("2026-12-04T15:00:00-05:00"),
    });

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

    const childrenFixture = [
      {
        id_paciente: 501,
        id_padre: 3,
        nombres_paciente: "Mateo",
        apellidos_paciente: "Mendoza",
        fecha_nacimiento: "2020-05-10",
        edad: 6,
        activo: true,
        avatar: "ashi",
      },
    ];

    const blockedAppointment = {
      id_reserva: 910,
      id_paciente: 501,
      paciente_nombre: "Mateo Mendoza",
      terapeuta_nombre: "Lucía Paredes",
      fecha_hora_inicio: "2026-12-04T18:00:00-05:00",
      fecha_hora_fin: "2026-12-04T18:45:00-05:00",
      estado_reserva: "CONFIRMADA",
      modalidad: "VIRTUAL",
      estado_sesion: "PROGRAMADA",
      id_sesion: null,
      meet_url: null,
      puede_editar: false,
    };

    const editableAppointment = {
      id_reserva: 911,
      id_paciente: 501,
      paciente_nombre: "Mateo Mendoza",
      terapeuta_nombre: "Carlos Vega",
      fecha_hora_inicio: "2026-12-05T20:00:00-05:00",
      fecha_hora_fin: "2026-12-05T20:45:00-05:00",
      estado_reserva: "CONFIRMADA",
      modalidad: "PRESENCIAL",
      estado_sesion: "PROGRAMADA",
      id_sesion: null,
      meet_url: null,
      puede_editar: true,
    };

    let writeRequests = 0;

    await page.route("**/api/v1/**", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
        await route.abort();
        return;
      }

      if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method())) {
        writeRequests += 1;
        await route.fulfill(jsonResponse({ detail: "Write blocked in test" }, 405));
        return;
      }

      const path = url.pathname;
      if (path.endsWith("/auth/me")) {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }
      if (path.includes("/pacientes")) {
        await route.fulfill(
          jsonResponse(childrenFixture, 200, {
            "X-Total-Count": String(childrenFixture.length),
          }),
        );
        return;
      }
      if (path.endsWith("/citas/910") || path.endsWith("/reservas/910")) {
        await route.fulfill(jsonResponse(blockedAppointment));
        return;
      }
      if (path.endsWith("/citas/911") || path.endsWith("/reservas/911")) {
        await route.fulfill(jsonResponse(editableAppointment));
        return;
      }
      if (path.includes("/citas") || path.includes("/reservas")) {
        const list = [blockedAppointment, editableAppointment];
        await route.fulfill(
          jsonResponse(list, 200, {
            "X-Total-Count": String(list.length),
          }),
        );
        return;
      }

      await route.fulfill(jsonResponse([]));
    });

    await page.goto("/padre/agenda");

    // Caso bloqueado: puede_editar === false
    const blockedBtn = page
      .getByRole("button", { name: /Lucía Paredes.*Mateo Mendoza/i })
      .first();
    await expect(blockedBtn).toBeVisible();
    await blockedBtn.click();

    const policyNote = page.getByRole("note");
    await expect(policyNote).toBeVisible();
    await expect(policyNote).toContainText(/24 horas/i);
    await expect(policyNote).toContainText(/Mensajes/i);
    await expect(page.getByRole("button", { name: /Reprogramar cita/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Cancelar cita/i })).toHaveCount(0);

    // Seleccionar el 5 de diciembre de 2026 (con citas) para ver la cita editable
    const day5Btn = page.getByRole("button", {
      name: /5 de diciembre de 2026(?:, Seleccionado)?, con citas/i,
    });
    await expect(day5Btn).toBeVisible();
    await day5Btn.click();
    await expect(
      page.getByRole("heading", { name: "Citas del 5 de diciembre (1)" }),
    ).toBeVisible();

    // Caso permitido: puede_editar === true
    const editableBtn = page
      .getByRole("button", { name: /Carlos Vega.*Mateo Mendoza/i })
      .first();
    await expect(editableBtn).toBeVisible();
    await editableBtn.click();

    await expect(page.getByRole("button", { name: /Reprogramar cita/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Cancelar cita/i })).toBeVisible();
    await expect(page.getByRole("note")).toHaveCount(0);

    expect(writeRequests).toBe(0);
  });
});
