import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const SCREENSHOT_DIR = path.join(
  REPO_ROOT,
  "frontend",
  "output",
  "playwright",
  "therapist-session-workspace",
);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "768x900", width: 768, height: 900 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const SYNTHETIC_THERAPIST = {
  id_usuario: 901,
  codigo_usuario: "TER-901",
  email: "terapeuta.demo@example.test",
  nombres: "Terapeuta",
  apellidos: "Demo",
  rol: "TERAPEUTA" as const,
  roles: ["TERAPEUTA" as const],
  activo: true,
  estado_cuenta: "ACTIVA",
};

function buildActiveAppointmentFixture(now: number) {
  return {
    id_reserva: 501,
    id_sesion: 701,
    id_paciente: 301,
    paciente_nombre: "Lucía Antícona",
    terapeuta_nombre: "Terapeuta Demo",
    estado_reserva: "CONFIRMADA",
    estado_sesion: "EN_CURSO",
    fecha_hora_inicio: new Date(now - 10 * 60 * 1000).toISOString(),
    fecha_hora_fin: new Date(now + 35 * 60 * 1000).toISOString(),
    modalidad: "VIRTUAL",
    meet_url: "https://meet.google.com/abc-defg-hij",
  };
}

function buildActiveSessionFixture(appointment: ReturnType<typeof buildActiveAppointmentFixture>) {
  return {
    id_sesion: 701,
    id_reserva: appointment.id_reserva,
    id_paciente: appointment.id_paciente,
    estado_sesion: "EN_CURSO",
    asistencia: null,
    reporte_disponible: false,
    consentimiento_voz_vigente: true,
    cita: appointment,
  };
}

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

async function setupTherapistSessionReadOnlyRoutes(page: Page) {
  const appointment = buildActiveAppointmentFixture(Date.now());
  const session = buildActiveSessionFixture(appointment);
  const writes: Array<{ method: string; url: string }> = [];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      return route.abort("blockedbyclient");
    }

    const pathname = url.pathname;
    if (!pathname.startsWith("/api/")) {
      return route.continue();
    }

    const method = req.method();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      writes.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked write ${method} ${pathname}` }, 405),
      );
    }

    if (method === "HEAD") {
      return route.fulfill({ status: 200 });
    }

    if (method === "GET") {
      if (pathname.endsWith("/auth/me") || pathname.endsWith("/auth/session")) {
        return route.fulfill(jsonResponse(SYNTHETIC_THERAPIST));
      }

      if (/\/citas\/\d+$/.test(pathname)) {
        return route.fulfill(jsonResponse(appointment));
      }

      if (pathname.includes("/citas")) {
        return route.fulfill(
          jsonResponse([appointment], 200, { "X-Total-Count": "1" }),
        );
      }

      if (/\/sesiones\/\d+\/reporte$/.test(pathname)) {
        return route.fulfill(jsonResponse(null, 404));
      }

      if (/\/sesiones\/\d+$/.test(pathname)) {
        return route.fulfill(jsonResponse(session));
      }

      if (pathname.includes("/sesiones")) {
        return route.fulfill(
          jsonResponse([session], 200, { "X-Total-Count": "1" }),
        );
      }

      return route.fulfill(
        jsonResponse([], 200, { "X-Total-Count": "0" }),
      );
    }

    return route.fulfill(jsonResponse({ detail: "Method not allowed" }, 405));
  });

  return { writes };
}

async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

test.describe("Therapist session workspace visual & read-only audit (/terapeuta/sesion)", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  for (const vp of VIEWPORTS) {
    test(`renders active session workspace, safety/consent affordances, and passes layout checks at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const { writes } = await setupTherapistSessionReadOnlyRoutes(page);

      await page.goto("/terapeuta/sesion", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByRole("heading", { name: /Panel de sesión activa/i }),
      ).toBeVisible();
      await expect(page.getByText(/Sesión en curso/i)).toBeVisible();
      await expect(page.getByText(/Lucía Antícona/i).first()).toBeVisible();

      // Safety & consent affordances
      await expect(
        page.getByText(
          /Transcripción tentativa con consentimiento y revisión del terapeuta/i,
        ),
      ).toBeVisible();
      await expect(page.getByText(/Sin sesión registrada/i)).toBeHidden();
      await expect(
        page.getByRole("button", { name: /Iniciar sesión/i }),
      ).toBeHidden();

      // Primary controls reachable without clicking/triggering writes or Meet
      const meetLink = page.getByRole("link", { name: /^Abrir .*Google Meet$/i });
      await expect(meetLink).toHaveCount(1);
      await expect(meetLink).toBeVisible();
      const meetBox = await meetLink.boundingBox();
      expect(meetBox).not.toBeNull();
      expect(meetBox!.width).toBeGreaterThan(0);
      expect(meetBox!.height).toBeGreaterThan(0);

      const finalizeBtn = page.getByRole("button", {
        name: /Finalizar sesión/i,
      });
      await expect(finalizeBtn).toBeVisible();
      await expect(finalizeBtn).toBeEnabled();
      const finalizeBox = await finalizeBtn.boundingBox();
      expect(finalizeBox).not.toBeNull();
      expect(finalizeBox!.width).toBeGreaterThan(0);
      expect(finalizeBox!.height).toBeGreaterThan(0);

      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `terapeuta-sesion-${vp.name}.png`),
        fullPage: true,
      });

      expect(writes).toEqual([]);
    });
  }
});
