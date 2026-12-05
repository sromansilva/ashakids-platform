import { expect, test } from "@playwright/test";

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

const syntheticChild = {
  id_paciente: 501,
  id_padre: 3,
  nombres_paciente: "Mateo",
  apellidos_paciente: "Mendoza",
  fecha_nacimiento: "2020-05-10",
  edad: 6,
  activo: true,
  avatar: "ashi",
};

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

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
  ],
};

const familyRoutes = [
  "/padre",
  "/padre/ayuda",
  "/padre/recorrido",
  "/padre/consentimiento",
  "/padre/seguimiento",
  "/padre/evaluacion",
  "/padre/reportes",
  "/padre/config",
  "/padre/psicologos",
  "/padre/recompensas",
  "/padre/incidencias",
  "/padre/perfil",
  "/mundo-asha/laberinto",
  "/mundo-asha/retos",
  "/mundo-asha/insignias",
  "/mundo-asha/perfil",
] as const;

const listPathFragments = [
  "/pacientes",
  "/citas",
  "/reservas",
  "/reportes",
  "/incidencias",
  "/notificaciones",
  "/terapeutas",
  "/psicologos",
  "/evaluaciones",
  "/consentimientos",
  "/recorrido",
  "/seguimiento",
  "/retos",
  "/insignias",
  "/juegos",
  "/mensajes",
];

test.describe("Route smoke PADRE y Mundo ASHA", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/*", async (route) => {
      const request = route.request();
      const method = request.method().toUpperCase();
      const parsedUrl = new URL(request.url());

      if (!LOOPBACK_HOSTS.has(parsedUrl.hostname)) {
        await route.abort();
        return;
      }

      const { pathname } = parsedUrl;

      if (!pathname.startsWith("/api/")) {
        await route.continue();
        return;
      }

      const apiPath = pathname.replace(/^\/api\/v1/, "").replace(/^\/api/, "");

      if (method !== "GET" && method !== "HEAD") {
        await route.fulfill(jsonResponse({ ok: true }));
        return;
      }

      if (apiPath === "/auth/me") {
        await route.fulfill(jsonResponse(parentUser));
        return;
      }

      if (apiPath === "/pacientes/501/juegos") {
        await route.fulfill(jsonResponse(gameProgressFixture));
        return;
      }

      if (apiPath === "/pacientes") {
        await route.fulfill(
          jsonResponse([syntheticChild], 200, {
            "X-Total-Count": "1",
          }),
        );
        return;
      }

      if (listPathFragments.some((fragment) => apiPath.includes(fragment))) {
        await route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
        return;
      }

      await route.fulfill(jsonResponse({}));
    });
  });

  for (const routePath of familyRoutes) {
    test(`renderiza ${routePath} sin errores`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => {
        pageErrors.push(err.message);
      });

      const response = await page.goto(routePath, {
        waitUntil: "domcontentloaded",
      });

      expect(response?.status(), `HTTP status para ${routePath}`).toBeLessThan(
        400,
      );
      await expect(page.locator("body")).not.toContainText("Application error");
      await expect(page.locator("body")).not.toContainText(
        "Cannot read properties",
      );
      await expect(page.locator("body")).not.toContainText(
        "Something went wrong",
      );
      expect(pageErrors, `pageerror en ${routePath}`).toEqual([]);
    });
  }
});
