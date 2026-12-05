import { expect, test, type Page } from "@playwright/test";

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

const supportUser = {
  id_usuario: 3,
  codigo_usuario: "qa-soporte",
  email: "soporte@example.test",
  nombres: "Carlos",
  apellidos: "Soporte",
  rol: "SOPORTE_TECNICO" as const,
  roles: ["SOPORTE_TECNICO"] as const,
  activo: true,
  estado_cuenta: "ACTIVA" as const,
};

const adminUser = {
  id_usuario: 1,
  codigo_usuario: "qa-admin",
  email: "admin@example.test",
  nombres: "Admin",
  apellidos: "Prueba",
  rol: "ADMIN" as const,
  roles: ["ADMIN"] as const,
  activo: true,
  estado_cuenta: "ACTIVA" as const,
};

const technicalTicketFixture = {
  id_incidencia: 101,
  ticket: "INC-00101",
  tipo: "Audio / Micrófono",
  titulo: "Fallo de micrófono en sesión",
  descripcion: "El micrófono local no responde en el navegador.",
  estado: "RECIBIDA",
  prioridad: 2,
  fecha_creacion: "2026-12-01T09:00:00Z",
  solicitante_nombre: "Dra. Elena Prueba",
  rol_solicitante: "TERAPEUTA",
};

const ownEscalationFixture = {
  id_incidencia: 202,
  ticket: "INC-00202",
  tipo: "Cuentas y Permisos",
  titulo: "Cuentas y Permisos",
  descripcion: "Solicitud de habilitación de acceso para nuevo especialista.",
  estado: "RECIBIDA",
  prioridad: 2,
  fecha_creacion: "2026-12-02T11:30:00Z",
  fecha_actualizacion: "2026-12-02T11:30:00Z",
  rol: "SOPORTE_TECNICO",
  rol_solicitante: "SOPORTE_TECNICO",
  area_destino: "ADMINISTRACION",
  solicitante_nombre: "Carlos Soporte",
};

const escalationNotesFixture = [
  {
    id_nota: 1,
    contenido: "Hemos enviado los datos del especialista para validación.",
    interna: false,
    autor_nombre: "Carlos Soporte",
    autor_rol: "SOPORTE_TECNICO",
    fecha_creacion: "2026-12-02T11:35:00Z",
  },
  {
    id_nota: 2,
    contenido: "Nota interna confidencial que no debe mostrarse en escalamientos.",
    interna: true,
    autor_nombre: "Admin Prueba",
    autor_rol: "ADMIN",
    fecha_creacion: "2026-12-02T11:40:00Z",
  },
];

async function setupSupportMocks(page: Page) {
  const postedReplies: Array<{ url: string; body: unknown }> = [];
  const statePatches: Array<{ url: string; body: unknown }> = [];
  let notes = [...escalationNotesFixture];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (method === "GET") {
      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(supportUser));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      if (path.endsWith("/soporte/incidencias")) {
        return route.fulfill(jsonResponse({ items: [technicalTicketFixture], total: 1 }));
      }
      if (path.endsWith("/soporte/escalamientos")) {
        return route.fulfill(jsonResponse({ items: [ownEscalationFixture], total: 1 }));
      }
      if (path.endsWith(`/soporte/escalamientos/${ownEscalationFixture.id_incidencia}`)) {
        return route.fulfill(jsonResponse(ownEscalationFixture));
      }
      if (path.endsWith(`/soporte/escalamientos/${ownEscalationFixture.id_incidencia}/notas`)) {
        return route.fulfill(jsonResponse({ items: notes }));
      }
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (method === "POST" && path.endsWith(`/soporte/escalamientos/${ownEscalationFixture.id_incidencia}/notas`)) {
      const body = req.postDataJSON();
      postedReplies.push({ url: path, body });
      const createdNote = {
        id_nota: 99,
        contenido: typeof body?.contenido === "string" ? body.contenido : "",
        interna: false,
        autor_nombre: "Carlos Soporte",
        autor_rol: "SOPORTE_TECNICO",
        fecha_creacion: "2026-12-02T12:00:00Z",
      };
      notes = [...notes, createdNote];
      return route.fulfill(jsonResponse(createdNote, 201));
    }

    if (method === "PATCH" && path.includes("/estado")) {
      statePatches.push({ url: path, body: req.postDataJSON() });
      return route.fulfill(jsonResponse({ detail: "Unexpected state patch" }, 405));
    }

    return route.fulfill(jsonResponse({ detail: `Blocked ${method} ${path}` }, 405));
  });

  return { postedReplies, statePatches };
}

async function setupAdminMocks(page: Page) {
  const postedAdminNotes: Array<{ url: string; body: unknown }> = [];
  const unexpectedMutations: Array<{ method: string; url: string }> = [];
  let notes = [
    {
      id_nota: 1,
      contenido: "Hemos enviado los datos del especialista para validación.",
      interna: false,
      autor_nombre: "Carlos Soporte",
      autor_rol: "SOPORTE_TECNICO",
      fecha_creacion: "2026-12-02T11:35:00Z",
    },
  ];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const isLocalOrigin =
      url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";

    if (!isLocalOrigin) {
      return route.abort("blockedbyclient");
    }

    const path = url.pathname;
    const method = req.method();

    if (!path.startsWith("/api/")) {
      return route.continue();
    }

    if (method === "GET") {
      if (path.endsWith("/auth/me")) {
        return route.fulfill(jsonResponse(adminUser));
      }
      if (path.endsWith("/notificaciones")) {
        return route.fulfill(jsonResponse([]));
      }
      if (path.endsWith("/incidencias")) {
        return route.fulfill(jsonResponse({ items: [ownEscalationFixture], total: 1 }));
      }
      if (path.endsWith("/incidencias/enviadas")) {
        return route.fulfill(jsonResponse({ items: [], total: 0 }));
      }
      if (path.endsWith(`/incidencias/${ownEscalationFixture.id_incidencia}/notas`)) {
        return route.fulfill(jsonResponse({ items: notes }));
      }
      return route.fulfill(jsonResponse({ items: [], total: 0 }));
    }

    if (method === "POST" && path.endsWith(`/incidencias/${ownEscalationFixture.id_incidencia}/notas`)) {
      const body = req.postDataJSON();
      postedAdminNotes.push({ url: path, body });
      const createdNote = {
        id_nota: 100,
        contenido: typeof body?.contenido === "string" ? body.contenido : "",
        interna: false,
        autor_nombre: "Admin Prueba",
        autor_rol: "ADMIN",
        fecha_creacion: "2026-12-02T12:15:00Z",
      };
      notes = [...notes, createdNote];
      return route.fulfill(jsonResponse(createdNote, 201));
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      unexpectedMutations.push({ method, url: path });
      return route.fulfill(jsonResponse({ detail: `Blocked ${method} ${path}` }, 405));
    }

    return route.fulfill(jsonResponse({ items: [], total: 0 }));
  });

  return { postedAdminNotes, unexpectedMutations };
}

test.describe("Flujo de escalamientos SOPORTE_TECNICO <-> ADMINISTRACION", () => {
  test("Soporte consulta su escalamiento, oculta notas internas y responde públicamente sin cambiar estado", async ({
    page,
  }) => {
    const { postedReplies, statePatches } = await setupSupportMocks(page);

    await page.goto("/soporte/incidencias");

    // La bandeja técnica sigue disponible inicialmente
    await expect(page.getByText(technicalTicketFixture.ticket)).toBeVisible();

    // Cambiar a la pestaña "Solicitudes a Administración"
    await page.getByRole("tab", { name: /Solicitudes a Administración/i }).click();

    // Abrir el escalamiento propio sintético
    const escalationRow = page.getByRole("button", { name: new RegExp(ownEscalationFixture.ticket) });
    await expect(escalationRow).toBeVisible();
    await escalationRow.click();

    // Se muestran las respuestas públicas y se ocultan las notas internas
    await expect(page.getByText(escalationNotesFixture[0].contenido)).toBeVisible();
    await expect(page.getByText(escalationNotesFixture[1].contenido)).toHaveCount(0);

    // No existe control de nota interna ni control de cambio de estado
    await expect(page.getByLabel(/Nota interna/i)).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: /estado/i })).toHaveCount(0);

    // Enviar respuesta pública y verificar contrato exacto { contenido }
    const replyText = "Adjuntamos confirmación del área técnica para su revisión.";
    await page.getByRole("textbox", { name: /Mensaje/i }).fill(replyText);
    await page.getByRole("button", { name: /Enviar/i }).click();

    await expect(page.getByText(replyText)).toBeVisible();
    expect(postedReplies).toHaveLength(1);
    expect(postedReplies[0].body).toEqual({ contenido: replyText });
    expect(statePatches).toHaveLength(0);
  });

  test("Admin abre el escalamiento recibido en /admin/operacion y responde públicamente", async ({
    page,
  }) => {
    const { postedAdminNotes, unexpectedMutations } = await setupAdminMocks(page);

    await page.goto("/admin/operacion");

    // Abrir detalle de la incidencia escalada SOPORTE_TECNICO -> ADMINISTRACION
    const escalationRow = page.getByRole("row", { name: new RegExp(ownEscalationFixture.ticket) });
    await expect(escalationRow).toBeVisible();
    await escalationRow.getByRole("button", { name: /Ver detalle/i }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(ownEscalationFixture.descripcion)).toBeVisible();

    // Enviar respuesta pública desde el modal de administración
    const adminReply = "Acceso habilitado para el especialista solicitado.";
    await dialog.getByRole("textbox", { name: /Responder a soporte técnico/i }).fill(adminReply);
    await dialog.getByRole("button", { name: /Enviar respuesta/i }).click();

    await expect(dialog.getByText(adminReply)).toBeVisible();
    expect(postedAdminNotes).toHaveLength(1);
    expect(postedAdminNotes[0].url).toBe(`/api/v1/incidencias/${ownEscalationFixture.id_incidencia}/notas`);
    expect(postedAdminNotes[0].body).toEqual({ contenido: adminReply });
    expect(unexpectedMutations).toHaveLength(0);
  });
});
