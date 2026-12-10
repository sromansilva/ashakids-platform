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
  avatar_nombre: "ashi",
};

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const gameProgressFixture = {
  id_paciente: 501,
  version: "1.0.0",
  experiencia: 120,
  nivel: 2,
  intentos_totales: 4,
  experiencia_siguiente_nivel: 200,
  medallas: [
    {
      codigo: "INSIGNIA_PRUEBA",
      nombre: "Medalla del Habla",
      fecha: "2026-05-01T12:00:00Z",
    },
  ],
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

  test("evidencia visual responsive de Insignias y Perfil de jugador", async ({
    page,
  }) => {
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 900 },
      { width: 1440, height: 900 },
    ] as const;

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);

      await page.goto("/mundo-asha/insignias", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1, name: "Insignias" }),
      ).toBeVisible();
      await expect(page.getByText("Medalla del Habla")).toBeVisible();
      await expect(page.getByText("1/5/2026")).toBeVisible();
      await expect(page.locator("body")).not.toContainText("INSIGNIA_PRUEBA");
      const insigniasFitsViewport = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      );
      expect(
        insigniasFitsViewport,
        `Sin overflow horizontal en /mundo-asha/insignias (${viewport.width}x${viewport.height})`,
      ).toBe(true);
      await page.screenshot({
        path: test
          .info()
          .outputPath(`insignias-${viewport.width}x${viewport.height}.png`),
        fullPage: true,
      });

      await page.goto("/mundo-asha/perfil", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1, name: "Perfil de jugador" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: "Mateo Mendoza" }),
      ).toBeVisible();
      await expect(
        page.getByText("Nivel 2 · Próximo nivel: 200 puntos"),
      ).toBeVisible();
      await expect(page.getByText("120 puntos")).toBeVisible();
      await expect(page.getByText("Intentos")).toBeVisible();
      const perfilFitsViewport = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      );
      expect(
        perfilFitsViewport,
        `Sin overflow horizontal en /mundo-asha/perfil (${viewport.width}x${viewport.height})`,
      ).toBe(true);
      await page.screenshot({
        path: test
          .info()
          .outputPath(`perfil-${viewport.width}x${viewport.height}.png`),
        fullPage: true,
      });
    }
  });

  test("el dock de Ashi no tapa controles ni texto en /mundo-asha/perfil móvil y es accesible", async ({
    page,
  }) => {
    const mobileViewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
    ] as const;

    for (const viewport of mobileViewports) {
      await page.setViewportSize(viewport);
      await page.goto("/mundo-asha/perfil", { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1, name: "Perfil de jugador" }),
      ).toBeVisible();

      const ashiButton = page.getByRole("button", {
        name: "Abrir asistente ASHI",
      });
      await expect(ashiButton).toBeVisible();

      const fitsViewport = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      );
      expect(
        fitsViewport,
        `Sin overflow horizontal en /mundo-asha/perfil (${viewport.width}x${viewport.height})`,
      ).toBe(true);

      const medallasText = page.getByText("Medallas", { exact: true }).first();
      await expect(medallasText).toBeVisible();
      const scrollContainer = page
        .locator("main > div")
        .filter({ has: page.locator(".family-content.assistant-safe-content") })
        .first();
      const [dockBox, medallasBox, scrollContainerBox] = await Promise.all([
        page.locator(".landing-assistant-dock").boundingBox(),
        medallasText.boundingBox(),
        scrollContainer.boundingBox(),
      ]);
      expect(dockBox).not.toBeNull();
      expect(medallasBox).not.toBeNull();
      expect(scrollContainerBox).not.toBeNull();
      if (dockBox && scrollContainerBox) {
        expect(
          scrollContainerBox.y + scrollContainerBox.height,
          `El área desplazable debe terminar por encima del dock en ${viewport.width}x${viewport.height}`,
        ).toBeLessThanOrEqual(dockBox.y);
      }
      if (dockBox && medallasBox) {
        const overlapsMedallas = !(
          medallasBox.x + medallasBox.width <= dockBox.x ||
          medallasBox.x >= dockBox.x + dockBox.width ||
          medallasBox.y + medallasBox.height <= dockBox.y ||
          medallasBox.y >= dockBox.y + dockBox.height
        );
        expect(
          overlapsMedallas,
          `El dock de Ashi no debe solapar el texto "Medallas" en ${viewport.width}x${viewport.height}`,
        ).toBe(false);
      }

      const overlappingControls = await page.evaluate(() => {
        const dock = document.querySelector(".landing-assistant-dock");
        if (!dock) return ["missing-dock"];
        const dockRect = dock.getBoundingClientRect();
        const controls = Array.from(
          document.querySelectorAll(
            'main a, main button, main input, main select, main textarea, main [role="button"]',
          ),
        );
        return controls
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            return !(
              rect.right <= dockRect.left ||
              rect.left >= dockRect.right ||
              rect.bottom <= dockRect.top ||
              rect.top >= dockRect.bottom
            );
          })
          .map((el) => el.textContent?.trim() || el.tagName);
      });
      expect(
        overlappingControls,
        `El dock de Ashi no debe solapar controles en ${viewport.width}x${viewport.height}`,
      ).toEqual([]);

      await ashiButton.focus();
      await expect(ashiButton).toBeFocused();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      const inputBox = dialog.getByLabel("Escribe tu pregunta para Ashi");
      await expect(inputBox).toBeFocused();

      const focusables = dialog
        .locator(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        .filter({ visible: true });
      const firstFocusable = focusables.first();
      const lastFocusable = focusables.last();
      await firstFocusable.focus();
      await expect(firstFocusable).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(lastFocusable).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(firstFocusable).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(ashiButton).toBeFocused();
      await ashiButton.click();
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(ashiButton).toBeFocused();
    }
  });

  test("evidencia visual responsive de Consentimiento, Agenda y Mensajes PADRE", async ({
    page,
  }) => {
    await page.clock.install({
      time: new Date("2026-12-04T15:00:00-05:00"),
    });

    const syntheticAppointments = [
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
    ];

    const syntheticConversation = {
      id_conversacion: 301,
      id_tutor: 3,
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

    const syntheticMessages = [
      {
        id_mensaje: 9001,
        id_conversacion: 301,
        id_usuario_emisor: 2,
        texto_mensaje: "Hola, ¿cómo va Mateo?",
        fecha_envio: "2026-12-04T15:00:00.000Z",
        adjuntos: [],
      },
      ...Array.from({ length: 12 }, (_, idx) => ({
        id_mensaje: 9002 + idx,
        id_conversacion: 301,
        id_usuario_emisor: idx % 2 === 0 ? 101 : 2,
        texto_mensaje: `Seguimiento ${idx + 1}: Mateo practicó los ejercicios de respiración y pronunciación en casa.`,
        fecha_envio: `2026-12-04T15:${String(idx + 1).padStart(2, "0")}:00.000Z`,
        adjuntos: [],
      })),
    ];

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
        await route.fallback();
        return;
      }

      const apiPath = pathname.replace(/^\/api\/v1/, "").replace(/^\/api/, "");

      if (method === "GET" && apiPath === "/clinica/consentimientos/501") {
        await route.fulfill(
          jsonResponse({
            id_paciente: 501,
            consentido: true,
            estado: "CONCEDIDO",
          }),
        );
        return;
      }

      if (
        method === "GET" &&
        (apiPath === "/citas" || apiPath === "/reservas")
      ) {
        await route.fulfill(
          jsonResponse(syntheticAppointments, 200, { "X-Total-Count": "1" }),
        );
        return;
      }

      if (method === "GET" && apiPath === "/conversaciones/contactos") {
        await route.fulfill(jsonResponse([], 200, { "X-Total-Count": "0" }));
        return;
      }

      if (method === "GET" && apiPath === "/conversaciones") {
        await route.fulfill(
          jsonResponse({
            items: [syntheticConversation],
            next_before_id: null,
          }),
        );
        return;
      }

      if (method === "GET" && apiPath === "/conversaciones/301") {
        await route.fulfill(jsonResponse(syntheticConversation));
        return;
      }

      if (method === "GET" && apiPath === "/conversaciones/301/mensajes") {
        await route.fulfill(
          jsonResponse({
            items: syntheticMessages,
            next_before_id: null,
          }),
        );
        return;
      }

      await route.fallback();
    });

    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 900 },
      { width: 1440, height: 900 },
    ] as const;

    const assertMinTouchTarget = async (
      locator: ReturnType<typeof page.locator>,
      label: string,
    ) => {
      await expect(locator, `${label} visible`).toBeVisible();
      const box = await locator.boundingBox();
      expect(box, `${label} boundingBox`).not.toBeNull();
      expect(box!.width, `${label} width >= 44`).toBeGreaterThanOrEqual(44);
      expect(box!.height, `${label} height >= 44`).toBeGreaterThanOrEqual(44);
    };

    const assertNoOverflowAndCapture = async (
      routeKey: string,
      viewport: { width: number; height: number },
    ) => {
      const fitsViewport = await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      );
      expect(
        fitsViewport,
        `Sin overflow horizontal en ${routeKey} (${viewport.width}x${viewport.height})`,
      ).toBe(true);
      await page.screenshot({
        path: test
          .info()
          .outputPath(`${routeKey}-${viewport.width}x${viewport.height}.png`),
        fullPage: true,
      });
    };

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);

      await page.goto("/padre/consentimiento", {
        waitUntil: "domcontentloaded",
      });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByText(/CONCEDIDO|Consentimiento/i).first(),
      ).toBeVisible();
      const consentPrimaryBtn = page.locator("main button:visible").first();
      if ((await consentPrimaryBtn.count()) > 0) {
        await assertMinTouchTarget(
          consentPrimaryBtn,
          `consentimiento-primary-${viewport.width}x${viewport.height}`,
        );
      }
      await assertNoOverflowAndCapture("padre-consentimiento", viewport);

      await page.goto("/padre/agenda", { waitUntil: "domcontentloaded" });
      await expect(page.getByText("Lucía Paredes").first()).toBeVisible();
      await assertMinTouchTarget(
        page.getByRole("button", { name: /4 de diciembre de 2026/i }).first(),
        `agenda-day-${viewport.width}x${viewport.height}`,
      );
      await assertNoOverflowAndCapture("padre-agenda", viewport);

      await page.goto("/padre/mensajes", { waitUntil: "domcontentloaded" });
      const convItem = page.getByText("Lucía Prueba").first();
      await expect(convItem).toBeVisible();
      await convItem.click();
      await expect(
        page.getByText("Hola, ¿cómo va Mateo?").first(),
      ).toBeVisible();
      await assertMinTouchTarget(
        page.getByRole("button", { name: "Insertar emoji" }),
        `mensajes-emoji-${viewport.width}x${viewport.height}`,
      );
      await assertMinTouchTarget(
        page.getByRole("button", { name: "Adjuntar archivo" }),
        `mensajes-attach-${viewport.width}x${viewport.height}`,
      );
      if (viewport.width === 360 || viewport.width === 390) {
        const contentRect = await page
          .locator(".family-content")
          .first()
          .evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
          });
        const composerControls = [
          {
            label: "composer-bar",
            locator: page.locator(".message-composer-bar"),
          },
          {
            label: "composer-input",
            locator: page.locator(".message-composer-input"),
          },
          {
            label: "composer-emoji",
            locator: page.getByRole("button", { name: "Insertar emoji" }),
          },
          {
            label: "composer-attach",
            locator: page.getByRole("button", { name: "Adjuntar archivo" }),
          },
          {
            label: "composer-send",
            locator: page.locator(".message-composer-send"),
          },
          {
            label: "composer-meta",
            locator: page.locator(".message-composer-meta"),
          },
        ];
        for (const control of composerControls) {
          await expect(control.locator, `${control.label} visible`).toBeVisible();
          const box = await control.locator.boundingBox();
          expect(box, `${control.label} boundingBox`).not.toBeNull();
          expect(
            box!.x,
            `${control.label} dentro de .family-content (izq)`,
          ).toBeGreaterThanOrEqual(contentRect.x);
          expect(
            box!.y,
            `${control.label} dentro de .family-content (sup)`,
          ).toBeGreaterThanOrEqual(contentRect.y);
          expect(
            box!.x + box!.width,
            `${control.label} dentro de .family-content (der)`,
          ).toBeLessThanOrEqual(contentRect.right);
          expect(
            box!.y + box!.height,
            `${control.label} dentro de .family-content (inf)`,
          ).toBeLessThanOrEqual(contentRect.bottom);
        }

        const inputHeightCheck = await page
          .locator(".message-composer-input")
          .evaluate((el) => ({
            clientHeight: el.clientHeight,
            scrollHeight: el.scrollHeight,
          }));
        expect(
          inputHeightCheck.clientHeight,
          "composer-input sin recorte vertical del placeholder en móvil",
        ).toBeGreaterThanOrEqual(inputHeightCheck.scrollHeight);

        const historyScrollCheck = await page
          .locator(".message-history")
          .evaluate((el) => {
            const style = window.getComputedStyle(el);
            const canScroll = el.scrollHeight > el.clientHeight;
            el.scrollTop = 40;
            return {
              overflowY: style.overflowY,
              canScroll,
              scrollTop: el.scrollTop,
            };
          });
        expect(historyScrollCheck.overflowY).toBe("auto");
        expect(historyScrollCheck.canScroll).toBe(true);
        expect(historyScrollCheck.scrollTop).toBeGreaterThan(0);

        await page.locator(".message-history").evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
      }
      if (viewport.width === 768) {
        const inputEl = page.locator(".message-composer-input");
        const sendBtn = page.locator(".message-composer-send");
        const ashiBtn = page.getByRole("button", {
          name: "Abrir asistente ASHI",
        });
        await expect(inputEl, "composer-input visible en 768px").toBeVisible();
        await expect(sendBtn, "composer-send visible en 768px").toBeVisible();
        await expect(ashiBtn, "Ashi flotante visible en 768px").toBeVisible();
        const inputBox = await inputEl.boundingBox();
        const sendBox = await sendBtn.boundingBox();
        const ashiBox = await ashiBtn.boundingBox();
        expect(inputBox, "composer-input boundingBox en 768px").not.toBeNull();
        expect(
          inputBox!.width,
          "composer-input ancho visible >= 120px en 768px",
        ).toBeGreaterThanOrEqual(120);
        await assertMinTouchTarget(
          sendBtn,
          `mensajes-send-${viewport.width}x${viewport.height}`,
        );
        expect(sendBox, "composer-send boundingBox en 768px").not.toBeNull();
        expect(ashiBox, "Ashi flotante boundingBox en 768px").not.toBeNull();
        const intersects = !(
          sendBox!.x + sendBox!.width <= ashiBox!.x ||
          ashiBox!.x + ashiBox!.width <= sendBox!.x ||
          sendBox!.y + sendBox!.height <= ashiBox!.y ||
          ashiBox!.y + ashiBox!.height <= sendBox!.y
        );
        expect(
          intersects,
          "composer-send y botón flotante Ashi no deben intersectarse en 768px",
        ).toBe(false);

        expect(
          inputBox!.height,
          "composer-input alto mínimo táctil >= 44px en 768px",
        ).toBeGreaterThanOrEqual(44);
        const inputHeightCheck768 = await inputEl.evaluate((el) => ({
          clientHeight: el.clientHeight,
          scrollHeight: el.scrollHeight,
        }));
        expect(
          inputHeightCheck768.clientHeight,
          "composer-input sin recorte vertical del placeholder en 768px",
        ).toBeGreaterThanOrEqual(inputHeightCheck768.scrollHeight);

        const metaEl = page.locator(".message-composer-meta");
        const barEl = page.locator(".message-composer-bar");
        await expect(metaEl, "composer-meta visible en 768px").toBeVisible();
        const metaBox = await metaEl.boundingBox();
        const barBox = await barEl.boundingBox();
        const contentRect768 = await page
          .locator(".family-content")
          .first()
          .evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
          });
        expect(metaBox, "composer-meta boundingBox en 768px").not.toBeNull();
        expect(barBox, "composer-bar boundingBox en 768px").not.toBeNull();
        expect(
          metaBox!.y,
          "composer-meta debajo de composer-bar sin solapamiento en 768px",
        ).toBeGreaterThanOrEqual(barBox!.y + barBox!.height);
        expect(
          metaBox!.y + metaBox!.height,
          "composer-meta dentro del área visible inferior en 768px",
        ).toBeLessThanOrEqual(contentRect768.bottom);
        const metaIntersectsAshi = !(
          metaBox!.x + metaBox!.width <= ashiBox!.x ||
          ashiBox!.x + ashiBox!.width <= metaBox!.x ||
          metaBox!.y + metaBox!.height <= ashiBox!.y ||
          ashiBox!.y + ashiBox!.height <= metaBox!.y
        );
        expect(
          metaIntersectsAshi,
          "composer-meta y botón flotante Ashi no deben intersectarse en 768px",
        ).toBe(false);
      }
      await assertNoOverflowAndCapture("padre-mensajes", viewport);
    }
  });
});
