import { expect, test, type Page } from "@playwright/test";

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
      ],
      asignado: true,
      recomendado_esta_semana: false,
      completados: [1],
      intentos: 2,
      medalla: false,
    },
  ],
};

async function installPadreApiMocks(page: Page): Promise<string[]> {
  const writeRequests: string[] = [];

  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method().toUpperCase();

    if (method !== "GET" && method !== "HEAD") {
      writeRequests.push(`${method} ${pathname}`);
      return route.abort();
    }

    if (pathname === "/api/v1/auth/me" && method === "GET") {
      return route.fulfill(jsonResponse(parentUser));
    }
    if (pathname === "/api/v1/pacientes" && method === "GET") {
      return route.fulfill(
        jsonResponse([syntheticChild], 200, { "X-Total-Count": "1" }),
      );
    }
    if (pathname.startsWith("/api/v1/mundo-asha/progreso/") && method === "GET") {
      return route.fulfill(jsonResponse(gameProgressFixture));
    }
    if (pathname === "/api/v1/notificaciones" && method === "GET") {
      return route.fulfill(jsonResponse({ items: [], total_no_leidas: 0 }));
    }
    if (pathname === "/api/v1/comunicacion/mensajes/no-leidos" && method === "GET") {
      return route.fulfill(jsonResponse({ total_no_leidos: 0 }));
    }
    if (pathname.startsWith("/api/v1/")) {
      return route.fulfill(jsonResponse({ ok: true, items: [] }));
    }

    return route.abort();
  });

  return writeRequests;
}

const ROUTE_ALIASES: Array<{ alias: string; expectedPathWithSearch: string }> = [
  { alias: "/nosotros", expectedPathWithSearch: "/sobre-nosotros" },
  { alias: "/padre/camino", expectedPathWithSearch: "/padre?section=journey" },
  { alias: "/padre/hijos", expectedPathWithSearch: "/padre?section=journey" },
  { alias: "/padre/progreso", expectedPathWithSearch: "/padre?section=journey" },
  { alias: "/padre/pacientes", expectedPathWithSearch: "/padre?section=journey" },
  { alias: "/padre/mi-camino", expectedPathWithSearch: "/padre?section=journey" },
  { alias: "/padre/dashboard", expectedPathWithSearch: "/padre/welcome" },
  { alias: "/mundo-asha/cuentos", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/canciones", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/trabalenguas", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/adivinanzas", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/juegos", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/isla", expectedPathWithSearch: "/mundo-asha" },
  { alias: "/mundo-asha/academia", expectedPathWithSearch: "/mundo-asha" },
];

test.describe("AppRouter route aliases and redirects", () => {
  let writeRequests: string[] = [];

  test.beforeEach(async ({ page }) => {
    writeRequests = await installPadreApiMocks(page);
  });

  test.afterEach(() => {
    expect(
      writeRequests,
      "No write requests to /api/v1/** should be attempted during redirect tests",
    ).toEqual([]);
  });

  for (const { alias, expectedPathWithSearch } of ROUTE_ALIASES) {
    test(`redirects ${alias} -> ${expectedPathWithSearch}`, async ({ page }) => {
      await page.goto(alias, { waitUntil: "domcontentloaded" });

      await expect
        .poll(() => {
          const url = new URL(page.url());
          return `${url.pathname}${url.search}`;
        })
        .toBe(expectedPathWithSearch);
    });
  }

  test("preserves explicit query params on journey aliases", async ({ page }) => {
    await page.goto("/padre/camino?child=501&tab=history", {
      waitUntil: "domcontentloaded",
    });

    await expect
      .poll(() => {
        const url = new URL(page.url());
        return `${url.pathname}${url.search}`;
      })
      .toBe("/padre?section=journey&child=501&tab=history");
  });
});
