import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const OUTPUT_DIR = path.join(
  repoRoot,
  'frontend',
  'output',
  'playwright',
  'family-labyrinth',
);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const syntheticParent = {
  id_usuario: 901,
  codigo_usuario: 'familia-sintetica-901',
  email: 'familia.sintetica@example.test',
  nombres: 'Valeria',
  apellidos: 'Prado',
  rol: 'PADRE',
  roles: ['PADRE'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const syntheticChildren = [
  {
    id_paciente: 7101,
    nombres_paciente: 'Mateo',
    apellidos_paciente: 'Prado',
    avatar_nombre: 'ashi',
    activo: true,
  },
];

function buildProgress(options: {
  recommendedThisWeek: boolean;
  recommendedPhonemes: string[];
}) {
  return {
    id_paciente: 7101,
    version: 'basica-1',
    experiencia: 120,
    nivel: 2,
    experiencia_siguiente_nivel: 200,
    intentos_totales: 4,
    mundos: [
      {
        id: 'LENGUAJE',
        version: 'basica-1',
        name: 'Mundo del Lenguaje',
        description: 'Práctica de trabalenguas y secuencias',
        asignado: true,
        recomendado_esta_semana: options.recommendedThisWeek,
        fonemas_recomendados: options.recommendedPhonemes,
        frecuencia_semanal: options.recommendedThisWeek ? 3 : null,
        completados: [],
        intentos: 0,
        medalla: false,
        levels: [],
      },
    ],
    medallas: [],
  };
}

async function installSpeechSynthesisStub(page: Page) {
  await page.addInitScript(() => {
    let activeUtterance: { onstart?: () => void; onend?: () => void } | null = null;

    class StubUtterance {
      text: string;
      lang = 'es-ES';
      rate = 1;
      onstart?: () => void;
      onend?: () => void;
      onerror?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    }

    (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance = StubUtterance;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel: () => {
          activeUtterance = null;
        },
        speak: (utterance: { onstart?: () => void; onend?: () => void }) => {
          activeUtterance = utterance;
          utterance.onstart?.();
        },
      },
    });
    (window as unknown as Record<string, unknown>).__finishSpeech = () => {
      const current = activeUtterance;
      activeUtterance = null;
      current?.onend?.();
    };
  });
}

async function setupLabyrinthMocks(
  page: Page,
  options: {
    recommendedThisWeek: boolean;
    recommendedPhonemes: string[];
    allowAttemptPost?: boolean;
  },
) {
  const progressPayload = buildProgress(options);
  let attemptPostCount = 0;
  let unexpectedMutationCount = 0;
  const unknownGetRequests: string[] = [];

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      await route.abort();
      return;
    }

    if (!url.pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    const method = request.method().toUpperCase();
    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

    if (method === 'POST' && options.allowAttemptPost && apiPath === '/pacientes/7101/juegos/LENGUAJE/intentos') {
      attemptPostCount += 1;
      await route.fulfill({
        status: 200,
        json: {
          id_intento: 9001,
          correcto: true,
          experiencia_otorgada: 10,
          repetido: false,
          resumen: progressPayload,
        },
      });
      return;
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      unexpectedMutationCount += 1;
      await route.fulfill({
        status: 405,
        json: { error: 'Method Not Allowed in synthetic labyrinth test' },
      });
      return;
    }

    if (!['GET', 'HEAD'].includes(method)) {
      await route.abort();
      return;
    }

    if (apiPath === '/auth/me') {
      await route.fulfill({ json: syntheticParent });
      return;
    }

    if (apiPath === '/pacientes') {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(syntheticChildren.length) },
        json: syntheticChildren,
      });
      return;
    }

    if (apiPath === '/pacientes/7101/juegos') {
      await route.fulfill({ json: progressPayload });
      return;
    }

    if (apiPath.startsWith('/notificaciones')) {
      await route.fulfill({ json: { items: [], no_leidas: 0 } });
      return;
    }

    unknownGetRequests.push(apiPath);
    await route.fulfill({ status: 404, json: { error: 'Not Found' } });
  });

  return {
    getAttemptPostCount: () => attemptPostCount,
    getUnexpectedMutationCount: () => unexpectedMutationCount,
    getUnknownGetRequests: () => unknownGetRequests,
  };
}

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'tablet-768x1024', width: 768, height: 1024 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`PAD-15 labyrinth responsive layout without recommendations at ${viewport.label}`, async ({ page }, testInfo) => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await installSpeechSynthesisStub(page);
    const mocks = await setupLabyrinthMocks(page, {
      recommendedThisWeek: false,
      recommendedPhonemes: [],
      allowAttemptPost: false,
    });

    await page.goto('/mundo-asha/laberinto');
    await expect(page.getByRole('heading', { name: 'Trabalenguas nivel 2' })).toBeVisible();
    await expect(page.getByText('Práctica libre · sin registro')).toBeVisible();

    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(noHorizontalOverflow).toBe(true);

    const freeScreenshotPath = path.join(
      OUTPUT_DIR,
      `pad15-laberinto-libre-${viewport.label}.png`,
    );
    await page.screenshot({ path: freeScreenshotPath, fullPage: true });
    await testInfo.attach(`pad15-laberinto-libre-${viewport.label}`, {
      path: freeScreenshotPath,
      contentType: 'image/png',
    });

    // Check phoneme target touch area (>= 44x44), keyboard activation, and visible focus
    const rTarget = page.getByRole('button', { name: /Practicar \/r\// });
    const box = await rTarget.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await rTarget.focus();
    await expect(rTarget).toBeFocused();
    const hasVisibleFocus = await rTarget.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.outlineStyle !== 'none' && style.outlineWidth !== '0px';
    });
    expect(hasVisibleFocus).toBe(true);

    await page.keyboard.press('Enter');
    await expect(rTarget).toHaveAttribute('aria-pressed', 'true');

    // Enter labyrinth and complete 3 stages without persistence
    await page.getByRole('button', { name: 'Entrar al laberinto' }).click();
    await expect(page.getByText('¿Qué animal avanza por el sendero?')).toBeVisible();

    await page.getByRole('button', { name: 'Caracol' }).click();
    await expect(page.getByText('¿Qué prepara María?')).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Una pera' }).click();
    await expect(page.getByText('¿Dónde descansa la mariposa?')).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'En una flor' }).click();

    await expect(page.getByRole('heading', { name: '¡Actividad completada!' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Esta visita no se guarda en el seguimiento.')).toBeVisible();

    expect(mocks.getAttemptPostCount()).toBe(0);
    expect(mocks.getUnexpectedMutationCount()).toBe(0);
    expect(mocks.getUnknownGetRequests()).toEqual([]);
  });
}

test('PAD-15 labyrinth blocks advance during speech synthesis and records single POST when recommended', async ({ page }, testInfo) => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await installSpeechSynthesisStub(page);
  const mocks = await setupLabyrinthMocks(page, {
    recommendedThisWeek: true,
    recommendedPhonemes: ['/r/'],
    allowAttemptPost: true,
  });

  await page.goto('/mundo-asha/laberinto');
  await expect(page.getByText('Recomendada para /r/')).toBeVisible();

  const recommendedScreenshotPath = path.join(
    OUTPUT_DIR,
    'pad15-laberinto-recomendado-desktop-1440x900.png',
  );
  await page.screenshot({ path: recommendedScreenshotPath, fullPage: true });
  await testInfo.attach('pad15-laberinto-recomendado-desktop-1440x900', {
    path: recommendedScreenshotPath,
    contentType: 'image/png',
  });

  await page.getByRole('button', { name: 'Entrar al laberinto' }).click();
  await expect(page.getByText('¿Qué animal avanza por el sendero?')).toBeVisible();

  // Trigger speech synthesis and verify answer options are disabled while speaking (no advance, no POST)
  const caracolOption = page.getByRole('button', { name: 'Caracol' });
  await page.getByRole('button', { name: /Escuchar fragmento/i }).click();
  await expect(caracolOption).toBeDisabled();
  await expect(page.getByText('¿Qué animal avanza por el sendero?')).toBeVisible();
  expect(mocks.getAttemptPostCount()).toBe(0);

  // Finish speech synthesis and verify answering now enables the option, records a single intercepted POST, and advances
  await page.evaluate(() => {
    (window as unknown as { __finishSpeech: () => void }).__finishSpeech();
  });
  await expect(caracolOption).toBeEnabled();
  await caracolOption.click();

  await expect(page.getByText('¿Qué prepara María?')).toBeVisible({ timeout: 5000 });
  expect(mocks.getAttemptPostCount()).toBe(1);
  expect(mocks.getUnexpectedMutationCount()).toBe(0);
  expect(mocks.getUnknownGetRequests()).toEqual([]);
});
