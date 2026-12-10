import { expect, test } from "@playwright/test";

test.use({ timezoneId: "America/Lima" });

const SYNTHETIC_MEET_URL = "https://meet.google.com/abc-defg-hij";
const RESERVATION_ID = 501;
const NOTIFICATION_ID = 901;
const PATIENT_ID = 301;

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
    id_paciente: PATIENT_ID,
    id_padre: 3,
    nombres_paciente: "Mateo",
    apellidos_paciente: "Mendoza",
    fecha_nacimiento: "2020-05-10",
    edad: 6,
    activo: true,
    avatar: "ashi",
  },
];

const activeAppointment = {
  id_reserva: RESERVATION_ID,
  id_paciente: PATIENT_ID,
  paciente_nombre: "Mateo Mendoza",
  terapeuta_nombre: "Lucía Paredes",
  fecha_hora_inicio: "2026-12-08T23:30:00-05:00",
  fecha_hora_fin: "2026-12-09T00:15:00-05:00",
  estado_reserva: "CONFIRMADA",
  modalidad: "VIRTUAL",
  estado_sesion: "EN_CURSO",
  meet_url: SYNTHETIC_MEET_URL,
  meet_estado: "LISTO",
  meet_origen: "AUTOMATICA",
};

const sessionNotification = {
  id_notificacion: NOTIFICATION_ID,
  tipo: "SESION_INICIADA",
  titulo: "Tu sesión virtual ha iniciado",
  texto: "Lucía Paredes inició la sesión de Mateo.",
  id_reserva: RESERVATION_ID,
  id_conversacion: null,
  id_solicitud: null,
  fecha_creacion: "2026-12-08T23:31:00-05:00",
  leida_en: null,
  meet_url: SYNTHETIC_MEET_URL,
  sesion_en_curso: true,
};

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: "application/json",
    headers,
    body: JSON.stringify(body),
  };
}

for (const viewport of [
  { width: 360, height: 800, label: "360x800" },
  { width: 1440, height: 900, label: "1440x900" },
]) {
  test(`flujo familiar desde aviso SESION_INICIADA hasta CTA Meet en agenda (${viewport.label})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.clock.install({ time: new Date("2026-12-08T23:45:00-05:00") });

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    let mutationCount = 0;
    const unexpectedRequests: string[] = [];

    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());

      if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname)) {
        await route.abort();
        return;
      }

      if (!url.pathname.startsWith("/api/")) {
        await route.continue();
        return;
      }

      const method = request.method().toUpperCase();
      const apiPath = url.pathname.replace(/^\/api\/v1/, "").replace(/^\/api/, "");

      if (method !== "GET") {
        mutationCount += 1;
        unexpectedRequests.push(`${method} ${apiPath}`);
        await route.abort();
        return;
      }

      if (apiPath === "/auth/me") {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }

      if (apiPath === "/notificaciones") {
        await route.fulfill(
          jsonResponse({
            items: [sessionNotification],
            total: 1,
            sin_leer: 1,
          }),
        );
        return;
      }

      if (apiPath === "/pacientes") {
        await route.fulfill(
          jsonResponse(childrenFixture, 200, {
            "X-Total-Count": String(childrenFixture.length),
          }),
        );
        return;
      }

      if (apiPath === "/citas") {
        await route.fulfill(
          jsonResponse([activeAppointment], 200, {
            "X-Total-Count": "1",
          }),
        );
        return;
      }

      if (apiPath === `/citas/${RESERVATION_ID}`) {
        await route.fulfill(jsonResponse(activeAppointment));
        return;
      }

      if (apiPath === "/conversaciones") {
        await route.fulfill(jsonResponse({ items: [], next_before_id: null }));
        return;
      }

      if (apiPath === "/conversaciones/contactos") {
        await route.fulfill(
          jsonResponse([], 200, {
            "X-Total-Count": "0",
          }),
        );
        return;
      }

      if (apiPath === `/clinica/consentimientos/${PATIENT_ID}`) {
        await route.fulfill(
          jsonResponse({
            id_paciente: PATIENT_ID,
            consentido: false,
            estado: "NO_SOLICITADO",
            tipo_consentimiento: "EVALUACION_FONOLOGICA_IA",
            fecha_concesion: null,
          }),
        );
        return;
      }

      unexpectedRequests.push(`${method} ${apiPath}`);
      await route.abort();
    });

    await page.goto("/padre/mensajes", { waitUntil: "domcontentloaded" });

    const bellButton = page.getByRole("button", { name: /Notificaciones/ });
    await expect(bellButton).toBeVisible();
    await bellButton.click();

    const notificationMeetLink = page.getByRole("link", { name: "Entrar a la reunión" });
    await expect(notificationMeetLink).toBeVisible();
    await expect(notificationMeetLink).toHaveAttribute("href", SYNTHETIC_MEET_URL);
    await expect(notificationMeetLink).toHaveAttribute("target", "_blank");
    await expect(notificationMeetLink).toHaveAttribute("rel", /noopener/);
    await expect(notificationMeetLink).toHaveAttribute("rel", /noreferrer/);

    const verCitaButton = page.getByRole("button", { name: "Ver cita" });
    await expect(verCitaButton).toBeVisible();
    await verCitaButton.click();

    await expect(page).toHaveURL(new RegExp(`/padre/agenda\\?cita=${RESERVATION_ID}$`));

    const meetLink = page.getByRole("link", { name: "Entrar a la reunión" });
    await expect(meetLink).toBeVisible();
    await expect(meetLink).toHaveAttribute("href", SYNTHETIC_MEET_URL);
    await expect(meetLink).toHaveAttribute("target", "_blank");
    await expect(meetLink).toHaveAttribute("rel", /noopener/);
    await expect(meetLink).toHaveAttribute("rel", /noreferrer/);

    expect(mutationCount).toBe(0);
    expect(unexpectedRequests).toEqual([]);
    expect(pageErrors).toEqual([]);

    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(noHorizontalOverflow).toBe(true);
  });
}
