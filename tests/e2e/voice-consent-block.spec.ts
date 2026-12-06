import { expect, test, type Page } from "@playwright/test";

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

const padreUserFixture = {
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

const gameProgressFixture = {
  id_paciente: 501,
  version: "1.0.0",
  experiencia: 40,
  nivel: 1,
  intentos_totales: 0,
  experiencia_siguiente_nivel: 100,
  medallas: [],
  mundos: [
    {
      id: "VOZ",
      version: "1.0.0",
      name: "Voz",
      description: "Juegos de voz y entonación",
      asignado: true,
      recomendado_esta_semana: true,
      completados: [],
      intentos: 0,
      medalla: false,
      levels: [
        {
          number: 1,
          title: "Nivel 1: Eco suave",
          prompt: "Di la palabra sol con voz clara",
          choices: ["sol", "sal", "mar"],
          sequence: false,
          target_word_id: "sol",
        },
      ],
    },
  ],
};

async function setupSyntheticPadreApi(page: Page) {
  let transcribeCalls = 0;

  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path.endsWith("/educacion/voz/transcribir")) {
      transcribeCalls += 1;
      await route.fulfill(jsonResponse({ error: "No debería llamarse sin consentimiento" }, 403));
      return;
    }

    if (path.endsWith("/auth/me")) {
      await route.fulfill(jsonResponse(padreUserFixture));
      return;
    }

    if (path.endsWith("/pacientes")) {
      await route.fulfill(jsonResponse([childFixture]));
      return;
    }

    if (path.endsWith("/pacientes/501/juegos")) {
      await route.fulfill(jsonResponse(gameProgressFixture));
      return;
    }

    if (path.endsWith("/clinica/consentimientos/501")) {
      await route.fulfill(
        jsonResponse({
          id_paciente: 501,
          consentido: false,
          estado: "PENDIENTE",
        }),
      );
      return;
    }

    if (path.includes("/notificaciones") || path.includes("/mensajes")) {
      await route.fulfill(jsonResponse([]));
      return;
    }

    await route.fulfill(jsonResponse({}));
  });

  return {
    getTranscribeCalls: () => transcribeCalls,
  };
}

test("VOZ game blocks microphone and transcription when voice consent is absent", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const api = await setupSyntheticPadreApi(page);

  await page.addInitScript(() => {
    (window as unknown as { __getUserMediaCalls: number }).__getUserMediaCalls = 0;
    const mockMediaDevices = {
      getUserMedia: async () => {
        (window as unknown as { __getUserMediaCalls: number }).__getUserMediaCalls += 1;
        throw new Error("getUserMedia should not be called without consent");
      },
    };
    Object.defineProperty(navigator, "mediaDevices", {
      value: mockMediaDevices,
      configurable: true,
    });
  });

  await page.goto("/mundo-asha");

  // Seleccionar el mundo VOZ asignado
  await page.getByRole("button", { name: /Voz/i }).first().click();

  // Abrir el disclosure de FamilyCorner y entrar a BasicWorldPlayer
  await page.getByRole("button", { name: /Para la familia/i }).click();
  await page.getByRole("button", { name: "Abrir niveles asignados" }).click();

  // Elegir el nivel 1 del mundo VOZ
  await page.getByRole("button", { name: /Nivel 1/i }).first().click();

  // Comprobar accesibilidad del aviso de micrófono en viewport móvil
  const noticeSummary = page.locator(".family-game-notice summary");
  await expect(noticeSummary).toBeVisible();
  const summaryBox = await noticeSummary.boundingBox();
  expect(summaryBox).not.toBeNull();
  expect(summaryBox!.height).toBeGreaterThanOrEqual(44);
  await noticeSummary.focus();
  await expect(noticeSummary).toBeFocused();

  // Intentar iniciar la grabación de voz
  const recordBtn = page.getByRole("button", { name: /Iniciar grabación de voz/i });
  await expect(recordBtn).toBeVisible();
  await recordBtn.click();

  // Verificar el mensaje accesible de consentimiento bloqueado
  await expect(
    page.getByText(/El tutor debe autorizar el reconocimiento de voz para este niño antes de grabar\./i),
  ).toBeVisible();

  // Verificar que getUserMedia nunca se llamó
  const getUserMediaCalls = await page.evaluate(
    () => (window as unknown as { __getUserMediaCalls: number }).__getUserMediaCalls,
  );
  expect(getUserMediaCalls).toBe(0);

  // Verificar que /educacion/voz/transcribir nunca se solicitó
  expect(api.getTranscribeCalls()).toBe(0);
});
