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

const syntheticParentAccount = {
  id_usuario: 77,
  codigo_usuario: "FAM-077",
  email: "clara.rojas@example.test",
  nombres: "Clara",
  apellidos: "Rojas",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
  estado_cuenta: "ACTIVA",
  fecha_creacion: "2026-01-15T10:00:00Z",
  tutor: {
    id_tutor: 17,
    parentesco: "Madre",
    telefono: "999888777",
    direccion: "Av. Los Olivos 123",
    cantidad_hijos: 1,
  },
};

const syntheticTherapistAccount = {
  id_usuario: 88,
  codigo_usuario: "TER-088",
  email: "lucia.mendez@example.test",
  nombres: "Lucía",
  apellidos: "Méndez",
  rol: "TERAPEUTA",
  roles: ["TERAPEUTA"],
  activo: true,
  estado_cuenta: "ACTIVA",
  fecha_creacion: "2026-01-20T09:00:00Z",
  terapeuta: {
    id_terapeuta: 28,
    especialidad: "Terapia de lenguaje",
    anios_experiencia: 7,
    idiomas: "Español, Quechua",
    descripcion_profesional: "Especialista en intervención temprana y habla infantil.",
  },
};

const syntheticChildren = [
  {
    id_paciente: 501,
    codigo_paciente: "PAC-501",
    nombres_paciente: "Mateo",
    apellidos_paciente: "Rojas",
    fecha_nacimiento: "2020-05-10",
    activo: true,
    avatar: "ashi-1",
  },
];

async function setupSyntheticAdminAccountsApi(page: Page) {
  const updateRequests: Array<{ method: string; payload: Record<string, unknown> }> = [];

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

    if (
      (method === "PUT" || method === "PATCH") &&
      pathname.endsWith(`/admin/cuentas/${syntheticTherapistAccount.id_usuario}`)
    ) {
      const payload = (req.postDataJSON() ?? {}) as Record<string, unknown>;
      updateRequests.push({ method, payload });
      return route.fulfill(
        jsonResponse(
          {
            message: "Cuenta actualizada correctamente.",
            cuenta: {
              ...syntheticTherapistAccount,
              nombres: typeof payload.nombres === "string" ? payload.nombres : syntheticTherapistAccount.nombres,
              apellidos: typeof payload.apellidos === "string" ? payload.apellidos : syntheticTherapistAccount.apellidos,
              email: typeof payload.email === "string" ? payload.email : syntheticTherapistAccount.email,
              terapeuta: {
                ...syntheticTherapistAccount.terapeuta,
                especialidad:
                  typeof payload.especialidad === "string"
                    ? payload.especialidad
                    : syntheticTherapistAccount.terapeuta.especialidad,
                anios_experiencia:
                  typeof payload.anios_experiencia === "number"
                    ? payload.anios_experiencia
                    : syntheticTherapistAccount.terapeuta.anios_experiencia,
                idiomas:
                  typeof payload.idiomas === "string"
                    ? payload.idiomas
                    : syntheticTherapistAccount.terapeuta.idiomas,
              },
            },
          },
          200,
        ),
      );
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
      if (pathname.endsWith("/admin/cuentas")) {
        return route.fulfill(
          jsonResponse({
            items: [syntheticParentAccount, syntheticTherapistAccount],
            total: 2,
            page: 1,
            page_size: 20,
          }),
        );
      }
      if (pathname.endsWith(`/admin/cuentas/${syntheticTherapistAccount.id_usuario}`)) {
        return route.fulfill(jsonResponse(syntheticTherapistAccount));
      }
      if (pathname.endsWith(`/admin/cuentas/padres/${syntheticParentAccount.id_usuario}/hijos`)) {
        return route.fulfill(
          jsonResponse({
            items: syntheticChildren,
            total: syntheticChildren.length,
          }),
        );
      }
      if (pathname.endsWith("/admin/solicitudes-baja")) {
        return route.fulfill(jsonResponse({ items: [], total: 0 }));
      }
      if (pathname.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      return route.fulfill(jsonResponse([]));
    }

    return route.fulfill(jsonResponse({ detail: `Unhandled ${method} ${pathname}` }, 404));
  });

  return {
    getUpdateRequests: () => updateRequests,
  };
}

async function assertSingleVisibleDialog(page: Page, viewport: { width: number; height: number }) {
  const visibleDialogs = page.locator('[role="dialog"][aria-modal="true"]:visible');
  await expect(visibleDialogs).toHaveCount(1);
  const dialog = visibleDialogs.first();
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

  return dialog;
}

const VIEWPORTS = [
  { name: "mobile-360x800", width: 360, height: 800 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "desktop-1440x900", width: 1440, height: 900 },
] as const;

test.describe("Admin /admin/cuentas single-dialog flow", () => {
  for (const vp of VIEWPORTS) {
    test(`switches between detail, edit, and children without simultaneous dialogs (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupSyntheticAdminAccountsApi(page);

      await page.goto("/admin/cuentas");

      const subtitle = page.getByText("Administra cuentas y accesos de familias, terapeutas y Soporte Técnico.");
      await expect(subtitle).toBeVisible();
      const subtitleTruncated = await subtitle.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
      expect(subtitleTruncated).toBe(false);

      for (const label of ["Familias", "Terapeutas", "Total activas", "Suspendidas"]) {
        const labelEl = page.getByText(label, { exact: true }).first();
        await expect(labelEl).toBeVisible();
        const labelMetrics = await labelEl.evaluate((el) => {
          const style = window.getComputedStyle(el);
          return {
            textOverflow: style.textOverflow,
            whiteSpace: style.whiteSpace,
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
          };
        });
        expect(labelMetrics.textOverflow).not.toBe("ellipsis");
        expect(labelMetrics.whiteSpace).not.toBe("nowrap");
        expect(labelMetrics.scrollWidth).toBeLessThanOrEqual(labelMetrics.clientWidth + 1);
      }

      const editAccountButton = page.getByRole("button", {
        name: `Editar cuenta de ${syntheticParentAccount.nombres} ${syntheticParentAccount.apellidos}`,
      });
      await expect(editAccountButton).toBeVisible();
      const editBox = await editAccountButton.boundingBox();
      expect(editBox).not.toBeNull();
      if (editBox) {
        expect(editBox.x).toBeGreaterThanOrEqual(0);
        expect(editBox.x + editBox.width).toBeLessThanOrEqual(vp.width + 1);
      }

      const accountButton = page.getByRole("button", {
        name: `Ver detalle de ${syntheticParentAccount.nombres} ${syntheticParentAccount.apellidos}`,
      });
      await expect(accountButton).toBeVisible();
      const viewBox = await accountButton.boundingBox();
      expect(viewBox).not.toBeNull();
      if (viewBox) {
        expect(viewBox.x).toBeGreaterThanOrEqual(0);
        expect(viewBox.x + viewBox.width).toBeLessThanOrEqual(vp.width + 1);
      }

      // 1. Open detail modal -> exactly 1 visible dialog
      await accountButton.click();
      let dialog = await assertSingleVisibleDialog(page, vp);
      await expect(dialog.getByText(syntheticParentAccount.codigo_usuario)).toBeVisible();

      const dialogBox = await dialog.boundingBox();
      const editBtn = dialog.getByRole("button", { name: /Editar datos/i });
      const suspendBtn = dialog.getByRole("button", { name: /Suspender/i });
      const deleteBtn = dialog.getByRole("button", { name: /Eliminar cuenta permanentemente/i });
      for (const btn of [editBtn, suspendBtn, deleteBtn]) {
        const btnBox = await btn.boundingBox();
        expect(btnBox).not.toBeNull();
        if (btnBox && dialogBox) {
          expect(btnBox.height).toBeGreaterThanOrEqual(44);
          expect(btnBox.x + btnBox.width).toBeLessThanOrEqual(dialogBox.x + dialogBox.width + 1);
        }
      }
      const editBtnBox = await editBtn.boundingBox();
      if (editBtnBox) {
        expect(editBtnBox.height).toBeLessThanOrEqual(52);
      }

      // 2. Switch from detail to edit -> still exactly 1 visible dialog
      await dialog.getByRole("button", { name: /Editar datos/i }).click();
      dialog = await assertSingleVisibleDialog(page, vp);
      await expect(dialog.getByRole("heading", { name: new RegExp(`Editar cuenta ${syntheticParentAccount.codigo_usuario}`, "i") })).toBeVisible();
      await expect(dialog.getByLabel("Parentesco")).toHaveValue(syntheticParentAccount.tutor.parentesco);
      await expect(dialog.getByLabel("Teléfono")).toHaveValue(syntheticParentAccount.tutor.telefono);
      await expect(dialog.getByLabel("Dirección")).toHaveValue(syntheticParentAccount.tutor.direccion);

      // 3. Close edit -> returns to detail (still 1 visible dialog)
      await dialog.getByRole("button", { name: "Cancelar" }).click();
      dialog = await assertSingleVisibleDialog(page, vp);
      await expect(dialog.getByRole("button", { name: /Ver hijos/i })).toBeVisible();

      // 4. Switch from detail to children with dblclick -> still exactly 1 visible dialog
      await dialog.getByRole("button", { name: /Ver hijos/i }).dblclick();
      dialog = await assertSingleVisibleDialog(page, vp);
      await expect(dialog.getByRole("heading", { name: new RegExp(`Hijos de ${syntheticParentAccount.nombres}`, "i") })).toBeVisible();

      // 5. Close children -> returns to detail (still 1 visible dialog)
      await dialog.getByRole("button", { name: "Cerrar" }).first().click();
      dialog = await assertSingleVisibleDialog(page, vp);
      await expect(dialog.getByRole("button", { name: /Editar datos/i })).toBeVisible();

      // 6. Close detail via Escape -> 0 visible dialogs and focus restored reasonably
      await page.keyboard.press("Escape");
      await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
      const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
      expect(activeTag).not.toBe("");
    });
  }

  test("edits TERAPEUTA account without sending descripcion_profesional (desktop-1440x900)", async ({ page }) => {
    const desktopViewport = { width: 1440, height: 900 };
    await page.setViewportSize(desktopViewport);
    const { getUpdateRequests } = await setupSyntheticAdminAccountsApi(page);

    await page.goto("/admin/cuentas");

    const therapistsTab = page
      .getByRole("tab", { name: /Terapeutas/i })
      .or(page.getByRole("button", { name: /Terapeutas/i }))
      .first();
    await therapistsTab.click();

    const therapistButton = page.getByRole("button", {
      name: `Ver detalle de ${syntheticTherapistAccount.nombres} ${syntheticTherapistAccount.apellidos}`,
    });
    await expect(therapistButton).toBeVisible();

    await therapistButton.click();
    let dialog = await assertSingleVisibleDialog(page, desktopViewport);
    await expect(dialog.getByText(syntheticTherapistAccount.codigo_usuario)).toBeVisible();

    await dialog.getByRole("button", { name: /Editar datos/i }).click();
    dialog = await assertSingleVisibleDialog(page, desktopViewport);
    await expect(
      dialog.getByRole("heading", { name: new RegExp(`Editar cuenta ${syntheticTherapistAccount.codigo_usuario}`, "i") }),
    ).toBeVisible();

    await expect(dialog.getByLabel("Especialidad")).toHaveValue(syntheticTherapistAccount.terapeuta.especialidad);
    await expect(dialog.getByLabel("Años de experiencia")).toHaveValue(
      String(syntheticTherapistAccount.terapeuta.anios_experiencia),
    );
    await expect(dialog.getByLabel("Idiomas")).toHaveValue(syntheticTherapistAccount.terapeuta.idiomas);

    await dialog.getByRole("button", { name: /Guardar cambios/i }).click();

    await expect(page.locator('[role="dialog"][aria-modal="true"]:visible')).toHaveCount(0);
    await expect(page.getByText("Cuenta actualizada correctamente.")).toBeVisible();

    const updateRequests = getUpdateRequests();
    expect(updateRequests).toHaveLength(1);
    expect(updateRequests[0].method).toBe("PUT");
    const payload = updateRequests[0].payload;
    expect(payload).toMatchObject({
      especialidad: syntheticTherapistAccount.terapeuta.especialidad,
      anios_experiencia: syntheticTherapistAccount.terapeuta.anios_experiencia,
      idiomas: syntheticTherapistAccount.terapeuta.idiomas,
    });
    expect(Object.prototype.hasOwnProperty.call(payload, "descripcion_profesional")).toBe(false);
  });
});
