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

const mateoFixture = {
  id_paciente: 501,
  id_padre: 3,
  nombres_paciente: "Mateo",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2020-05-10",
  edad: 6,
  activo: true,
  avatar: "ashi",
};

const luciaFixture = {
  id_paciente: 502,
  id_padre: 3,
  nombres_paciente: "Lucía",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2022-03-14",
  edad: 4,
  activo: true,
  avatar: "ashi",
};

interface ConsentPostRecord {
  id_paciente: number;
  tipo_consentimiento?: string;
  estado: string;
}

async function setupSyntheticConsentApi(page: Page) {
  const consentByPatient: Record<number, boolean> = {
    501: false,
    502: false,
  };
  const getCallsByPatient: Record<number, number> = {
    501: 0,
    502: 0,
  };
  const postBodies: ConsentPostRecord[] = [];
  let luciaFailedOnce = false;

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());
    const path = url.pathname;

    if (path.endsWith("/auth/me")) {
      await route.fulfill(jsonResponse(padreUserFixture));
      return;
    }

    if (path.endsWith("/pacientes") && method === "GET") {
      await route.fulfill(jsonResponse([mateoFixture, luciaFixture]));
      return;
    }

    const consentGetMatch = path.match(/\/clinica\/consentimientos\/(\d+)$/);
    if (consentGetMatch && method === "GET") {
      const patientId = Number(consentGetMatch[1]);
      getCallsByPatient[patientId] = (getCallsByPatient[patientId] ?? 0) + 1;

      if (patientId === 502 && !luciaFailedOnce) {
        luciaFailedOnce = true;
        await route.fulfill(
          jsonResponse({ error: "Servicio temporalmente no disponible" }, 503),
        );
        return;
      }

      const granted = Boolean(consentByPatient[patientId]);
      await route.fulfill(
        jsonResponse({
          id_paciente: patientId,
          consentido: granted,
          estado: granted ? "CONCEDIDO" : "NO_SOLICITADO",
        }),
      );
      return;
    }

    if (path.endsWith("/clinica/consentimientos") && method === "POST") {
      const payload = request.postDataJSON() as ConsentPostRecord;
      postBodies.push(payload);

      const granted = payload.estado === "CONCEDIDO";
      consentByPatient[payload.id_paciente] = granted;

      await route.fulfill(
        jsonResponse({
          id_paciente: payload.id_paciente,
          consentido: granted,
          estado: payload.estado,
        }),
      );
      return;
    }

    if (method !== "GET") {
      await route.fulfill(
        jsonResponse({ error: `Mutación inesperada bloqueada: ${method} ${path}` }, 500),
      );
      return;
    }

    await route.fulfill(jsonResponse([]));
  });

  return {
    getCallsByPatient,
    postBodies,
  };
}

test.describe("PAD-05 Aislamiento de consentimientos por hijo", () => {
  test("aísla error/reintento de Lucía y mutaciones de consentimiento solo en Mateo", async ({ page }) => {
    const tracker = await setupSyntheticConsentApi(page);

    await page.goto("/padre/consentimiento");

    const infoToggle = page.getByRole("button", { name: /Cómo usamos el audio/i });
    const infoPanel = page.locator("#consent-audio-info");
    await expect(infoToggle).toHaveAttribute("aria-controls", "consent-audio-info");
    await expect(infoToggle).toHaveAttribute("aria-expanded", "false");
    await expect(infoPanel).toBeAttached();
    await expect(infoPanel).toBeHidden();
    await infoToggle.click();
    await expect(infoToggle).toHaveAttribute("aria-expanded", "true");
    await expect(infoPanel).toBeVisible();

    const mateoCard = page.locator(".asha-card").filter({ hasText: "Mateo Mendoza" });
    const luciaCard = page.locator(".asha-card").filter({ hasText: "Lucía Mendoza" });

    await expect(mateoCard).toBeVisible();
    await expect(luciaCard).toBeVisible();

    await expect(mateoCard).toContainText("Sin autorización");
    await expect(luciaCard).toContainText("No pudimos consultar el permiso");
    await expect(luciaCard.getByRole("alert")).toContainText(
      "No pudimos consultar el permiso. Tu decisión no ha cambiado; vuelve a intentarlo para verla.",
    );

    const mateoGetsBeforeRetry = tracker.getCallsByPatient[501];
    await luciaCard.getByRole("button", { name: "Reintentar" }).click();

    await expect(luciaCard).toContainText("Sin autorización");
    expect(tracker.getCallsByPatient[502]).toBe(2);
    expect(tracker.getCallsByPatient[501]).toBe(mateoGetsBeforeRetry);

    await mateoCard.getByRole("button", { name: "Autorizar uso de IA fonológica" }).click();
    await expect(mateoCard).toContainText("Autorización activa");
    await expect(luciaCard).toContainText("Sin autorización");

    await mateoCard.getByRole("button", { name: "Revocar autorización" }).click();
    const confirmDialog = page.getByRole("dialog", { name: /Revocar autorización de Mateo Mendoza/i });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmDialog).toBeHidden();
    expect(tracker.postBodies).toHaveLength(1);
    await expect(mateoCard).toContainText("Autorización activa");

    await mateoCard.getByRole("button", { name: "Revocar autorización" }).click();
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Confirmar revocación" }).click();
    await expect(mateoCard).toContainText("Sin autorización");
    await expect(luciaCard).toContainText("Sin autorización");

    expect(tracker.postBodies).toHaveLength(2);
    expect(tracker.postBodies[0]).toMatchObject({
      id_paciente: 501,
      estado: "CONCEDIDO",
    });
    expect(tracker.postBodies[1]).toMatchObject({
      id_paciente: 501,
      estado: "REVOCADO",
    });
  });
});
