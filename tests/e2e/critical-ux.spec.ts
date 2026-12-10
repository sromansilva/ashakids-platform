import { expect, test, type Page } from "@playwright/test";

type Role = "PADRE" | "TERAPEUTA" | "ADMIN";

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

function userFixture(role: Role) {
  return {
    id_usuario: role === "ADMIN" ? 1 : role === "TERAPEUTA" ? 2 : 3,
    codigo_usuario: `qa-${role.toLowerCase()}`,
    email: `${role.toLowerCase()}@example.test`,
    nombres: role === "ADMIN" ? "Admin" : role === "TERAPEUTA" ? "Lucía" : "Sofía",
    apellidos: "Prueba",
    rol: role,
    roles: [role],
    activo: true,
    estado_cuenta: "ACTIVA",
  };
}

const adminAccountsFixture = [
  {
    id_usuario: 101,
    codigo_usuario: "FAM-101",
    email: "familia.prueba@example.test",
    nombres: "Sofía",
    apellidos: "Mendoza",
    rol: "PADRE",
    roles: ["PADRE"],
    activo: true,
    estado_cuenta: "ACTIVA",
    parentesco: "Madre",
    telefono: "999888777",
    direccion: "Av. Prueba 123",
    tipo_documento: "DNI",
    numero_documento: "12345678",
    fecha_creacion: "2026-11-01T10:00:00.000Z",
    total_hijos: 1,
  },
];

const adminChildrenFixture = [
  {
    id_paciente: 501,
    id_padre: 101,
    nombres_paciente: "Mateo",
    apellidos_paciente: "Mendoza",
    fecha_nacimiento: "2020-05-10",
    edad: 6,
    activo: true,
    avatar: "ashi",
  },
];

interface AppointmentFixtureOptions {
  id?: number;
  id_sesion?: number;
  modalidad?: "VIRTUAL" | "PRESENCIAL";
  estado_reserva?: "CONFIRMADA" | "PENDIENTE" | "CANCELADA" | "COMPLETADA";
  estado_sesion?: "NO_INICIADA" | "EN_CURSO" | "FINALIZADA";
  meet_url?: string | null;
  fecha_hora_inicio?: string;
  fecha_hora_fin?: string;
}

function appointmentFixture(opts: AppointmentFixtureOptions = {}) {
  const id = opts.id ?? 77;
  return {
    id_reserva: id,
    ...(opts.id_sesion !== undefined ? { id_sesion: opts.id_sesion } : {}),
    id_paciente: 501,
    paciente_nombre: "Mateo Mendoza",
    id_terapeuta: 2,
    terapeuta_nombre: "Lucía Prueba",
    fecha: "2026-12-05",
    hora_inicio: "10:00",
    hora_fin: "10:45",
    ...(opts.fecha_hora_inicio !== undefined ? { fecha_hora_inicio: opts.fecha_hora_inicio } : {}),
    ...(opts.fecha_hora_fin !== undefined ? { fecha_hora_fin: opts.fecha_hora_fin } : {}),
    modalidad: opts.modalidad ?? "VIRTUAL",
    estado_reserva: opts.estado_reserva ?? "CONFIRMADA",
    estado_sesion: opts.estado_sesion ?? "NO_INICIADA",
    meet_url: opts.meet_url === undefined ? "https://meet.google.com/abc-defg-hij" : opts.meet_url,
    motivo: "Seguimiento de lenguaje",
  };
}

const conversationFixture = {
  id_conversacion: 301,
  id_padre: 3,
  id_terapeuta: 2,
  id_usuario_tutor: 3,
  id_usuario_terapeuta: 2,
  tutor_nombre: "Sofía Mendoza",
  terapeuta_nombre: "Lucía Prueba",
  asunto: "Seguimiento semanal",
  estado: "ABIERTA",
  ultima_actividad: "2026-12-04T15:00:00.000Z",
  puede_enviar: true,
  otro_usuario: {
    id_usuario: 2,
    nombres: "Lucía",
    apellidos: "Prueba",
    rol: "TERAPEUTA",
  },
  ultimo_mensaje: {
    id_mensaje: 9001,
    contenido: "Hola, ¿cómo va Mateo?",
    fecha_envio: "2026-12-04T15:00:00.000Z",
    remitente_id: 2,
  },
  no_leidos: 0,
  archivada: false,
  fecha_actualizacion: "2026-12-04T15:00:00.000Z",
};

const messagesFixture = [
  {
    id_mensaje: 9001,
    id_conversacion: 301,
    id_usuario_emisor: 2,
    texto_mensaje: "Hola, ¿cómo va Mateo?",
    fecha_envio: "2026-12-04T15:00:00.000Z",
    adjuntos: [
      {
        id_adjunto: 8001,
        nombre_archivo: "ficha-semanal.pdf",
        mime_type: "application/pdf",
        tamano_bytes: 1024,
        duracion_segundos: null,
      },
      {
        id_adjunto: 8002,
        nombre_archivo: "nota.txt",
        mime_type: "text/plain",
        tamano_bytes: 256,
        duracion_segundos: null,
      },
    ],
  },
];

const auditFixture = [
  {
    id_auditoria: 7101,
    actor: "Admin Prueba (qa-admin)",
    nombre_tabla: "usuarios",
    nombre_entidad: "101",
    accion: "UPDATE",
    fecha_evento: "2026-12-04T15:00:00.000Z",
  },
];

function adminIncidentFixture(id: number) {
  return {
    id_incidencia: id,
    id_usuario_reporta: 101,
    reportado_por: "Sofía Mendoza",
    rol_reporta: "PADRE",
    area_destino: "ADMIN",
    categoria: "Información",
    tipo: "Sesiones y Citas",
    titulo: `Incidencia sintética #${id}`,
    descripcion: `Detalle sintético ${id}`,
    estado: "ABIERTA",
    fecha_creacion: "2026-12-04T15:00:00.000Z",
    fecha_actualizacion: "2026-12-04T15:00:00.000Z",
  };
}

const gameProgressFixture = {
  id_paciente: 501,
  version: "1.0.0",
  experiencia: 120,
  nivel: 2,
  intentos_totales: 4,
  experiencia_siguiente_nivel: 200,
  medallas: [],
  mundos: [
    {
      id: "HABLA",
      version: "1.0.0",
      name: "Mundo del Habla",
      description: "Sonidos y pronunciación",
      levels: [
        { number: 1, title: "Nivel 1", prompt: "Repite", choices: ["A", "B"], sequence: false },
        { number: 2, title: "Nivel 2", prompt: "Repite", choices: ["A", "B"], sequence: false },
        { number: 3, title: "Nivel 3", prompt: "Repite", choices: ["A", "B"], sequence: false },
      ],
      asignado: true,
      recomendado_esta_semana: false,
      completados: [1],
      intentos: 2,
      medalla: false,
    },
    {
      id: "LENGUAJE",
      version: "1.0.0",
      name: "Mundo del Lenguaje",
      description: "Palabras y frases",
      levels: [
        { number: 1, title: "Nivel 1", prompt: "Elige", choices: ["A", "B"], sequence: false },
        { number: 2, title: "Nivel 2", prompt: "Elige", choices: ["A", "B"], sequence: false },
      ],
      asignado: true,
      recomendado_esta_semana: false,
      completados: [],
      intentos: 0,
      medalla: false,
    },
    {
      id: "FLUIDEZ",
      version: "1.0.0",
      name: "Mundo de la Fluidez",
      description: "Ritmo y respiración",
      levels: [
        { number: 1, title: "Nivel 1", prompt: "Respira", choices: ["A", "B"], sequence: false },
        { number: 2, title: "Nivel 2", prompt: "Respira", choices: ["A", "B"], sequence: false },
        { number: 3, title: "Nivel 3", prompt: "Respira", choices: ["A", "B"], sequence: false },
      ],
      asignado: true,
      recomendado_esta_semana: true,
      completados: [1],
      intentos: 2,
      medalla: false,
    },
    {
      id: "VOZ",
      version: "1.0.0",
      name: "Mundo de la Voz",
      description: "Tono y volumen",
      levels: [{ number: 1, title: "Nivel 1", prompt: "Canta", choices: ["A", "B"], sequence: false }],
      asignado: false,
      recomendado_esta_semana: false,
      completados: [],
      intentos: 0,
      medalla: false,
    },
    {
      id: "OROFACIAL",
      version: "1.0.0",
      name: "Mundo Orofacial",
      description: "Movilidad y fuerza",
      levels: [{ number: 1, title: "Nivel 1", prompt: "Sopla", choices: ["A", "B"], sequence: false }],
      asignado: false,
      recomendado_esta_semana: false,
      completados: [],
      intentos: 0,
      medalla: false,
    },
  ],
};

const adminIncidentsFixture = Array.from({ length: 60 }, (_, idx) => adminIncidentFixture(1001 + idx));

async function installSyntheticApi(
  page: Page,
  role: Role,
  overrides?: {
    appointment?: AppointmentFixtureOptions;
    onPostRequest?: (path: string) => void;
    failIncidentsLoadMore?: boolean;
  },
) {
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/\/api\/v1(?=\/|$)/, "");
    const method = request.method();

    if (method === "POST") {
      overrides?.onPostRequest?.(path);
    }

    if (path === "/auth/me") {
      await route.fulfill(jsonResponse(userFixture(role)));
      return;
    }

    if (path === "/notificaciones" || path === "/notificaciones/no-leidas") {
      await route.fulfill(jsonResponse({ items: [], total: 0, no_leidas: 0 }));
      return;
    }

    // Admin accounts routes
    if (path === "/admin/cuentas" && method === "GET") {
      await route.fulfill(jsonResponse({ items: adminAccountsFixture, total: adminAccountsFixture.length }));
      return;
    }
    if (path === "/admin/solicitudes-baja" && method === "GET") {
      await route.fulfill(jsonResponse({ items: [], total: 0 }));
      return;
    }
    if (path === "/admin/auditoria" && method === "GET") {
      await route.fulfill(jsonResponse({ items: auditFixture, total: auditFixture.length }));
      return;
    }
    if (path === "/admin/incidencias" && method === "GET") {
      const offset = Number(url.searchParams.get("offset") ?? "0");
      if (offset > 0 && overrides?.failIncidentsLoadMore) {
        await route.fulfill(jsonResponse({ message: "Error al cargar más incidencias" }, 500));
        return;
      }
      const slice = adminIncidentsFixture.slice(offset, offset + 50);
      await route.fulfill(jsonResponse({ items: slice, total: adminIncidentsFixture.length }));
      return;
    }
    if (path.match(/^\/admin\/cuentas\/\d+$/) && method === "PATCH") {
      await route.fulfill(jsonResponse({ ...adminAccountsFixture[0], telefono: "999000111" }));
      return;
    }
    if (path.match(/^\/admin\/cuentas\/\d+\/hijos$/) && method === "GET") {
      await route.fulfill(jsonResponse({ items: adminChildrenFixture, total: adminChildrenFixture.length }));
      return;
    }

    // Therapist session routes
    if ((path === "/citas" || path === "/agenda/citas") && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "0" },
        body: "[]",
      });
      return;
    }
    if (path.match(/^\/(?:agenda\/)?citas\/\d+$/) && method === "GET") {
      await route.fulfill(jsonResponse(appointmentFixture(overrides?.appointment)));
      return;
    }
    if (path === "/sesiones" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "1" },
        body: JSON.stringify([
          {
            id_sesion: 77,
            id_reserva: 71,
            estado_sesion: "FINALIZADA",
            asistencia: "ASISTIO",
            reporte_disponible: false,
            puede_editar: true,
            hora_inicio_real: "2026-12-04T15:00:00.000Z",
            hora_fin_real: "2026-12-04T15:45:00.000Z",
            cita: {
              id_reserva: 71,
              id_paciente: 501,
              id_terapeuta: 2,
              id_tratamiento: null,
              paciente_nombre: "Mateo Rojas",
              terapeuta_nombre: "Dra. Valeria Ruiz",
              fecha_hora_inicio: "2026-12-04T15:00:00.000Z",
              fecha_hora_fin: "2026-12-04T15:45:00.000Z",
              tipo_cita: "INTRODUCTORIA",
              modalidad: "VIRTUAL",
              estado_reserva: "COMPLETADA",
              fecha_creacion: "2026-12-01T10:00:00.000Z",
            },
          },
        ]),
      });
      return;
    }
    if (path.match(/^\/sesiones\/\d+\/evaluaciones/) && method === "GET") {
      await route.fulfill(jsonResponse({ items: [] }));
      return;
    }
    if (
      (path.match(/^\/sesiones\/\d+\/seguimiento-articulacion$/) ||
        path.match(/^\/clinica\/evaluaciones-fonologicas\/\d+$/)) &&
      method === "GET"
    ) {
      await route.fulfill(jsonResponse([]));
      return;
    }
    if (path === "/sesiones/77" && method === "GET") {
      await route.fulfill(
        jsonResponse({
          id_sesion: 77,
          asistencia: null,
          estado_sesion: "EN_CURSO",
          reporte_disponible: false,
          puede_editar: true,
          cita: {
            id_reserva: 71,
            id_paciente: 501,
            paciente_nombre: "Mateo Mendoza",
            id_terapeuta: 2,
            terapeuta_nombre: "Lucía Prueba",
            fecha: "2026-12-05",
            hora_inicio: "10:00",
            hora_fin: "10:45",
            modalidad: "PRESENCIAL",
            estado_reserva: "CONFIRMADA",
            estado_sesion: "EN_CURSO",
            tipo_cita: "INTRODUCTORIA",
          },
        }),
      );
      return;
    }
    if (path.match(/^\/sesiones\/\d+\/(?:plan|reporte)$/) && method === "GET") {
      await route.fulfill(jsonResponse(null));
      return;
    }

    // Parent messages & games routes
    if (path === "/pacientes" && method === "GET") {
      await route.fulfill(jsonResponse(adminChildrenFixture));
      return;
    }
    if (path === "/pacientes/501/juegos" && method === "GET") {
      await route.fulfill(jsonResponse(gameProgressFixture));
      return;
    }
    if (path === "/conversaciones/contactos" && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "0" },
        body: "[]",
      });
      return;
    }
    if (path === "/conversaciones" && method === "GET") {
      await route.fulfill(jsonResponse({ items: [conversationFixture], next_before_id: null }));
      return;
    }
    if (path === "/conversaciones/301" && method === "GET") {
      await route.fulfill(jsonResponse(conversationFixture));
      return;
    }
    if (path === "/conversaciones/301/mensajes" && method === "POST") {
      const body = request.postDataJSON() as { texto_mensaje?: unknown };
      await route.fulfill(jsonResponse({
        id_mensaje: 9002,
        id_conversacion: 301,
        id_usuario_emisor: userFixture(role).id_usuario,
        texto_mensaje: typeof body.texto_mensaje === "string" ? body.texto_mensaje : "",
        fecha_envio: "2026-12-05T16:00:00.000Z",
        adjuntos: [],
      }, 201));
      return;
    }
    if (path.match(/^\/conversaciones\/\d+\/mensajes$/) && method === "GET") {
      await route.fulfill(jsonResponse({ items: messagesFixture, next_before_id: null }));
      return;
    }

    // Safe fallback for any other API call so nothing reaches PostgreSQL/Google/Meta
    if (method === "GET") {
      await route.fulfill(jsonResponse({ items: [], total: 0 }));
      return;
    }
    await route.fulfill(jsonResponse({ ok: true }));
  });
}

test.describe("Critical UX fixes (fully intercepted synthetic API)", () => {
  test("1. /admin/cuentas: single modal at a time across detail, edit, and children; closing children returns to detail", async ({
    page,
  }) => {
    await installSyntheticApi(page, "ADMIN");
    await page.goto("/admin/cuentas");

    const accountDetails = page.getByRole("button", { name: "Ver detalle de Sofía Mendoza" });
    await expect(accountDetails).toBeVisible();
    await accountDetails.dblclick();

    const dialogs = page.locator('[role="dialog"][aria-modal="true"]');
    await expect(dialogs).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Detalle de cuenta" })).toBeVisible();
    await page.waitForTimeout(450);
    await expect(dialogs).toHaveCount(1);

    // Open Edit modal -> still only 1 modal visible
    await page.getByRole("button", { name: "Editar datos", exact: true }).click();
    await expect(dialogs).toHaveCount(1);

    // Return to Detail modal
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(dialogs).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Detalle de cuenta" })).toBeVisible();

    // Open Children modal with dblclick -> still only 1 modal visible after protection window
    await page.getByRole("button", { name: "Ver hijos", exact: true }).dblclick();
    await expect(dialogs).toHaveCount(1);
    await expect(page.getByRole("heading", { name: /Hijos de Sofía Mendoza/i })).toBeVisible();
    await page.waitForTimeout(450);
    await expect(dialogs).toHaveCount(1);
    await expect(page.getByRole("heading", { name: /Hijos de Sofía Mendoza/i })).toBeVisible();

    // Close Children modal -> returns to Detail modal
    await page.getByRole("button", { name: "Cerrar", exact: true }).last().click();
    await expect(dialogs).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Detalle de cuenta" })).toBeVisible();

    // Backdrop closes Detail modal after the 400 ms protection window
    await page.waitForTimeout(450);
    await page.mouse.click(8, 8);
    await expect(dialogs).toHaveCount(0);
  });

  test("2a. /terapeuta/sesion/:id hides Abrir Google Meet for completed, cancelled, pending, or missing URL", async ({
    page,
  }) => {
    const hiddenCases: AppointmentFixtureOptions[] = [
      { id: 71, modalidad: "VIRTUAL", estado_reserva: "COMPLETADA", estado_sesion: "FINALIZADA" },
      { id: 72, modalidad: "VIRTUAL", estado_reserva: "CANCELADA", estado_sesion: "NO_INICIADA" },
      { id: 73, modalidad: "VIRTUAL", estado_reserva: "PENDIENTE", estado_sesion: "NO_INICIADA" },
      { id: 74, modalidad: "VIRTUAL", estado_reserva: "CONFIRMADA", estado_sesion: "NO_INICIADA", meet_url: null },
    ];

    for (const scenario of hiddenCases) {
      await installSyntheticApi(page, "TERAPEUTA", { appointment: scenario });
      await page.goto(`/terapeuta/sesion/${scenario.id}`);
      await expect(page.getByRole("heading", { name: "Panel de sesión activa" })).toBeVisible();
      await expect(page.getByRole("link", { name: /^Abrir .*Google Meet$/i })).toHaveCount(0);
    }
  });

  test("2b. /terapeuta/sesion/:id shows Abrir Google Meet for VIRTUAL + CONFIRMADA + valid URL without sending POST", async ({
    page,
  }) => {
    const postPaths: string[] = [];
    // Keep the headed browser away from a real Meet room while still testing
    // that the app opens the validated link in a separate tab.
    await page.route("https://meet.google.com/**", async (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<title>Meet test fixture</title>" }),
    );
    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: {
        id: 77,
        modalidad: "VIRTUAL",
        estado_reserva: "CONFIRMADA",
        estado_sesion: "NO_INICIADA",
        meet_url: "https://meet.google.com/abc-defg-hij",
      },
      onPostRequest: (path) => postPaths.push(path),
    });

    await page.goto("/terapeuta/sesion/77");
    const meetLink = page.getByRole("link", { name: /^Abrir .*Google Meet$/i });
    await expect(meetLink).toHaveCount(1);
    await expect(meetLink).toBeVisible();
    await expect(meetLink).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
    await expect(meetLink).toHaveAttribute("target", "_blank");

    const popupPromise = page.waitForEvent("popup").catch(() => null);
    await meetLink.click();
    const popup = await popupPromise;
    if (popup) await popup.close();

    const forbiddenPosts = postPaths.filter((p) => p.includes("/sesiones") || p.includes("/notificaciones"));
    expect(forbiddenPosts).toEqual([]);
  });

  test("2c. /terapeuta/sesion hides Abrir Google Meet when GET /citas/:id returns meet_url=null even if session list has a URL", async ({
    page,
  }) => {
    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: {
        id: 78,
        modalidad: "VIRTUAL",
        estado_reserva: "CONFIRMADA",
        estado_sesion: "EN_CURSO",
        meet_url: null,
      },
    });
    await page.route("**/api/v1/sesiones**", async (route) => {
      const req = route.request();
      const pathname = new URL(req.url()).pathname;
      if (req.method() !== "GET" || pathname !== "/api/v1/sesiones") {
        return route.fallback();
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "1" },
        body: JSON.stringify([
          {
            id_sesion: 780,
            id_reserva: 78,
            estado_sesion: "EN_CURSO",
            cita: {
              id_reserva: 78,
              paciente_nombre: "Lucía Prueba",
              modalidad: "VIRTUAL",
              estado_reserva: "CONFIRMADA",
              estado_sesion: "EN_CURSO",
              meet_url: "https://meet.google.com/abc-defg-hij",
            },
          },
        ]),
      });
    });

    await page.goto("/terapeuta/sesion");
    await expect(page.getByRole("heading", { name: /Panel de sesión activa/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Abrir .*Google Meet$/i })).toHaveCount(0);
    await expect(page.getByText(/Esta cita todavía no tiene un enlace de Meet disponible/i)).toBeVisible();
  });

  test("2d. /terapeuta/sesion/:id hides Meet at fecha_hora_fin for unstarted appointments but keeps it when EN_CURSO", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-05T10:44:00-05:00") });

    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: {
        id: 79,
        modalidad: "VIRTUAL",
        estado_reserva: "CONFIRMADA",
        estado_sesion: "NO_INICIADA",
        fecha_hora_inicio: "2026-12-05T10:00:00-05:00",
        fecha_hora_fin: "2026-12-05T10:45:00-05:00",
        meet_url: "https://meet.google.com/abc-defg-hij",
      },
    });

    await page.goto("/terapeuta/sesion/79");
    const meetLink = page.getByRole("link", { name: /^Abrir .*Google Meet$/i });
    await expect(meetLink).toHaveCount(1);
    await expect(meetLink).toBeVisible();
    await expect(meetLink).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");

    // Advance exactly to fecha_hora_fin (10:45:00-05:00) without starting the session.
    await page.clock.runFor(60_000);
    await expect(page.getByRole("link", { name: /^Abrir .*Google Meet$/i })).toHaveCount(0);

    // Advance 1 s past fecha_hora_fin (10:45:01-05:00) and confirm it remains hidden.
    await page.clock.runFor(1_000);
    await expect(page.getByRole("link", { name: /^Abrir .*Google Meet$/i })).toHaveCount(0);

    // An EN_CURSO session keeps the Meet link accessible even after fecha_hora_fin.
    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: {
        id: 80,
        modalidad: "VIRTUAL",
        estado_reserva: "CONFIRMADA",
        estado_sesion: "EN_CURSO",
        fecha_hora_inicio: "2026-12-05T10:00:00-05:00",
        fecha_hora_fin: "2026-12-05T10:45:00-05:00",
        meet_url: "https://meet.google.com/abc-defg-hij",
      },
    });

    await page.goto("/terapeuta/sesion/80");
    const activeMeetLink = page.getByRole("link", { name: /^Abrir .*Google Meet$/i });
    await expect(activeMeetLink).toHaveCount(1);
    await expect(activeMeetLink).toBeVisible();
    await expect(activeMeetLink).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
  });

  test("2e. /padre/agenda keeps Entrar after fecha_hora_fin when EN_CURSO and hides it when NO_INICIADA", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-05T10:46:00-05:00") });

    const enCursoFixture = appointmentFixture({
      id: 81,
      modalidad: "VIRTUAL",
      estado_reserva: "CONFIRMADA",
      estado_sesion: "EN_CURSO",
      fecha_hora_inicio: "2026-12-05T10:00:00-05:00",
      fecha_hora_fin: "2026-12-05T10:45:00-05:00",
      meet_url: "https://meet.google.com/abc-defg-hij",
    });

    await installSyntheticApi(page, "PADRE", { appointment: enCursoFixture });
    await page.route(
      (url) => url.pathname === "/api/v1/citas",
      async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "1" },
        body: JSON.stringify([enCursoFixture]),
      });
    },
    );

    await page.goto("/padre/agenda");
    const joinLink = page.getByRole("link", { name: "Entrar", exact: true });
    await expect(joinLink).toBeVisible();
    await expect(joinLink).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");

    const noIniciadaFixture = appointmentFixture({
      id: 82,
      modalidad: "VIRTUAL",
      estado_reserva: "CONFIRMADA",
      estado_sesion: "NO_INICIADA",
      fecha_hora_inicio: "2026-12-05T10:00:00-05:00",
      fecha_hora_fin: "2026-12-05T10:45:00-05:00",
      meet_url: "https://meet.google.com/abc-defg-hij",
    });

    await installSyntheticApi(page, "PADRE", { appointment: noIniciadaFixture });
    await page.route(
      (url) => url.pathname === "/api/v1/citas",
      async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "X-Total-Count": "1" },
        body: JSON.stringify([noIniciadaFixture]),
      });
    },
    );

    await page.goto("/padre/agenda");
    await expect(page.getByRole("link", { name: "Entrar", exact: true })).toHaveCount(0);
  });

  test("3. /padre/mensajes: emoji inserts at cursor, preserves text, outer focus only, and >=44px tool buttons", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installSyntheticApi(page, "PADRE");
    await page.goto("/padre/mensajes");

    await expect(page.getByText("Lucía Prueba").first()).toBeVisible();
    await page.getByText("Lucía Prueba").first().click();

    const emojiBtn = page.getByRole("button", { name: "Insertar emoji" });
    const attachBtn = page.getByRole("button", { name: "Adjuntar archivo" });
    await expect(emojiBtn).toBeVisible();
    await expect(attachBtn).toBeVisible();
    await expect(page.getByRole("list", { name: "Archivos compartidos" })).toBeVisible();
    await expect(page.getByText("ficha-semanal.pdf").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Descargar archivo nota.txt (mensaje)" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Descargar archivo nota.txt (archivos compartidos)" })).toBeVisible();

    const emojiBox = await emojiBtn.boundingBox();
    const attachBox = await attachBtn.boundingBox();
    expect(emojiBox).not.toBeNull();
    expect(attachBox).not.toBeNull();
    expect(emojiBox!.width).toBeGreaterThanOrEqual(44);
    expect(emojiBox!.height).toBeGreaterThanOrEqual(44);
    expect(attachBox!.width).toBeGreaterThanOrEqual(44);
    expect(attachBox!.height).toBeGreaterThanOrEqual(44);

    await emojiBtn.focus();
    await emojiBtn.press("Enter");
    const firstEmojiOption = page.locator('[role="dialog"] button').first();
    await expect(firstEmojiOption).toBeVisible();
    await expect(firstEmojiOption).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator('[role="dialog"]')).toBeHidden();
    await expect(emojiBtn).toBeFocused();

    const composer = page.locator("textarea, input[type='text']").last();
    await composer.fill("Hola mundo");
    await composer.evaluate((el: HTMLTextAreaElement | HTMLInputElement) => {
      el.focus();
      el.setSelectionRange(5, 5);
    });

    await emojiBtn.click();
    await expect(firstEmojiOption).toBeVisible();
    const emojiChar = (await firstEmojiOption.textContent())?.trim() ?? "";
    await firstEmojiOption.click();

    const value = await composer.inputValue();
    expect(value.startsWith("Hola ")).toBe(true);
    expect(value.endsWith("mundo")).toBe(true);
    if (emojiChar) {
      expect(value).toContain(emojiChar);
    }

    // The composer owns the single focus ring via its 2px violet border; no outer box-shadow or inner outline.
    await composer.focus();
    const focusStyles = await composer.evaluate((el) => {
      const bar = el.closest(".message-composer-bar");
      const textarea = window.getComputedStyle(el);
      const barStyle = bar ? window.getComputedStyle(bar) : textarea;
      const probe = document.createElement("span");
      probe.style.color = "var(--color-violet-600)";
      document.body.appendChild(probe);
      const violetColor = window.getComputedStyle(probe).color;
      probe.remove();
      return {
        textareaOutline: textarea.outlineStyle,
        barShadow: barStyle.boxShadow,
        barBorderWidth: barStyle.borderTopWidth,
        barBorderColor: barStyle.borderTopColor,
        violetColor,
      };
    });
    expect(focusStyles.textareaOutline).toBe("none");
    expect(focusStyles.barShadow).toBe("none");
    expect(focusStyles.barBorderWidth).toBe("2px");
    await expect
      .poll(
        () =>
          composer.evaluate((el) => {
            const bar = el.closest(".message-composer-bar");
            return bar ? window.getComputedStyle(bar).borderTopColor : window.getComputedStyle(el).borderTopColor;
          }),
        { timeout: 1000 },
      )
      .toBe(focusStyles.violetColor);
  });

  for (const scenario of [
    { role: "PADRE" as const, path: "/padre/mensajes", counterpart: "Lucía Prueba" },
    { role: "TERAPEUTA" as const, path: "/terapeuta/mensajes", counterpart: "Sofía Mendoza" },
  ]) {
    test(`${scenario.role} · mobile message composer stays usable and posts the text`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await installSyntheticApi(page, scenario.role);
      await page.goto(scenario.path);

      const conversation = page.getByRole("button", { name: new RegExp(scenario.counterpart) }).first();
      await expect(conversation).toBeVisible();
      await conversation.click();

      const composer = page.getByRole("textbox", { name: "Escribir mensaje" });
      const sendButton = page.getByRole("button", { name: "Enviar mensaje" });
      await expect(composer).toBeVisible();
      await expect(composer).toBeEnabled();
      await expect(sendButton).toBeVisible();
      await expect(sendButton).toBeDisabled();
      await expect(composer).toBeInViewport();
      await expect(sendButton).toBeInViewport();

      const horizontalOverflow = await page.evaluate(() =>
        Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth,
      );
      expect(horizontalOverflow).toBeLessThanOrEqual(0);

      const text = `Mensaje móvil ${scenario.role}`;
      await composer.fill(text);
      await expect(sendButton).toBeEnabled();
      const postRequestPromise = page.waitForRequest((request) => {
        const url = new URL(request.url());
        return request.method() === "POST" && url.pathname === "/api/v1/conversaciones/301/mensajes";
      });
      await sendButton.click();
      const postRequest = await postRequestPromise;
      expect(postRequest.postDataJSON()).toEqual({ texto_mensaje: text });
      await expect(page.getByRole("status").filter({ hasText: "Mensaje guardado en el servidor." })).toBeVisible();
    });
  }

  test("4. /admin/auditoria: mobile detail moves focus in and restores it to the opening row", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installSyntheticApi(page, "ADMIN");
    await page.goto("/admin/auditoria");

    const detailButton = page.getByRole("button", { name: "Ver detalle" }).first();
    await expect(detailButton).toBeVisible();
    await detailButton.click();

    const backButton = page.getByRole("button", { name: "Volver a auditoría" });
    await expect(backButton).toBeVisible();
    await expect(backButton).toBeFocused();
    await expect(page.getByRole("complementary", { name: "Detalle del evento de auditoría" })).toBeVisible();

    await backButton.click();
    await expect(detailButton).toBeFocused();
  });

  test("5. /admin/operacion: shows 50 of 60 incidencias and Cargar más appends remaining 10 without duplicates or hiding errors", async ({
    page,
  }) => {
    await installSyntheticApi(page, "ADMIN");
    await page.goto("/admin/operacion");

    const incident1001 = page.locator("button:visible").filter({ hasText: "Incidencia sintética #1001" });
    const incident1051 = page.locator("button:visible").filter({ hasText: "Incidencia sintética #1051" });
    const incident1060 = page.locator("button:visible").filter({ hasText: "Incidencia sintética #1060" });

    await expect(page.getByText("Mostrando 50 de 60 incidencias")).toBeVisible();
    await expect(incident1001).toHaveCount(1);
    await expect(incident1001).toBeVisible();
    await expect(incident1051).toHaveCount(0);

    const loadMoreBtn = page.getByRole("button", { name: "Cargar más" });
    await expect(loadMoreBtn).toBeVisible();
    await loadMoreBtn.click();

    await expect(page.getByText("Mostrando 60 de 60 incidencias")).toBeVisible();
    await expect(incident1051).toHaveCount(1);
    await expect(incident1051).toBeVisible();
    await expect(incident1060).toHaveCount(1);
    await expect(incident1060).toBeVisible();
    await expect(incident1001).toHaveCount(1);

    // Error state on Cargar más is surfaced to the user instead of being swallowed
    await installSyntheticApi(page, "ADMIN", { failIncidentsLoadMore: true });
    await page.goto("/admin/operacion");
    await expect(page.getByText("Mostrando 50 de 60 incidencias")).toBeVisible();
    await page.getByRole("button", { name: "Cargar más" }).click();
    await expect(page.getByText(/No se pudieron cargar más incidencias|Error al cargar más incidencias/i)).toBeVisible();
  });

  test("6. PADRE: world card announces niveles básicos, adaptive note explains no levels/XP, and WorldMap preserves visible state/recommendation in accessible name", async ({
    page,
  }) => {
    await installSyntheticApi(page, "PADRE");
    await page.goto("/padre?section=world");

    await expect(
      page.getByText("Las actividades adaptativas se registran aparte y no suman niveles básicos ni XP."),
    ).toBeVisible();
    await expect(page.getByText(/\d+ de \d+ niveles básicos/).first()).toBeVisible();

    await page.goto("/mundo-asha");
    const worldList = page.getByRole("list", { name: "Los cinco mundos de ASHA" });
    await expect(worldList).toBeVisible();
    const recommendedWorldBtn = worldList.getByRole("button", { name: /Mundo de la Fluidez/i });
    await expect(recommendedWorldBtn).toBeVisible();
    await expect(recommendedWorldBtn).toHaveAccessibleName(/1\/3 niveles.*Recomendado esta semana/i);
  });

  test("7. /terapeuta/reportes: SessionPlan modal traps Tab/Shift+Tab focus and restores focus to Plan de continuidad on Escape", async ({
    page,
  }) => {
    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: { id: 71, modalidad: "VIRTUAL", estado_reserva: "COMPLETADA", estado_sesion: "FINALIZADA" },
    });
    await page.goto("/terapeuta/reportes");

    const trigger = page.getByRole("button", { name: "Plan de continuidad" });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.click();

    const dialog = page.locator('[role="dialog"][aria-modal="true"]');
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const closeBtn = dialog.getByRole("button", { name: "Cerrar", exact: true });
    await expect(closeBtn).toBeFocused();

    // Shift+Tab from the first control wraps to the last focusable control inside the dialog
    await page.keyboard.press("Shift+Tab");
    const lastControlIsFocused = await dialog.evaluate((el) => {
      const focusable = Array.from(
        el.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => {
        if (node.matches(":disabled") || node.getAttribute("aria-hidden") === "true" || node.tabIndex < 0) return false;
        const style = window.getComputedStyle(node);
        return style.display !== "none" && style.visibility !== "hidden" && (node.offsetWidth > 0 || node.offsetHeight > 0 || node.getClientRects().length > 0);
      });
      return focusable.length > 0 && document.activeElement === focusable[focusable.length - 1];
    });
    expect(lastControlIsFocused).toBe(true);

    // Tab from the last control wraps back to the first control (Cerrar)
    await page.keyboard.press("Tab");
    await expect(closeBtn).toBeFocused();

    // Escape closes and returns focus to the trigger button
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("8. /terapeuta/sesion/71: wide SessionActions replaces inline plan with compact card CTA, opens SessionPlan modal, and restores focus on Escape", async ({
    page,
  }) => {
    await installSyntheticApi(page, "TERAPEUTA", {
      appointment: { id: 71, id_sesion: 77, modalidad: "PRESENCIAL", estado_reserva: "CONFIRMADA", estado_sesion: "EN_CURSO" },
    });
    await page.goto("/terapeuta/sesion/71");

    const trigger = page.getByRole("button", { name: "Ver plan en vista amplia" });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

    await trigger.click();

    const dialog = page.locator('[role="dialog"][aria-modal="true"]');
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  for (const viewport of [
    { label: "desktop", width: 1280, height: 800 },
    { label: "mobile", width: 360, height: 800 },
  ]) {
    test(`9. /admin/cuentas (${viewport.label}): direct row edit opens single modal with visible form, no horizontal scroll, and restores focus on Cancel`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await installSyntheticApi(page, "ADMIN");
      await page.goto("/admin/cuentas");

      const editTrigger = page
        .getByRole("button", { name: "Editar cuenta de Sofía Mendoza" })
        .and(page.locator(":visible"));
      await expect(editTrigger).toBeVisible();
      await editTrigger.click();

      const dialogs = page.locator('[role="dialog"][aria-modal="true"]');
      await expect(dialogs).toHaveCount(1);
      await expect(dialogs.first()).toBeVisible();
      await expect(dialogs.locator("form")).toBeVisible();

      const hasHorizontalScroll = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasHorizontalScroll).toBe(false);

      await dialogs.getByRole("button", { name: "Cancelar", exact: true }).click();
      await expect(dialogs).toHaveCount(0);
      await expect(editTrigger).toBeFocused();
    });
  }
});
