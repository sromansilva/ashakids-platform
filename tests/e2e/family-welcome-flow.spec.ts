import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const screenshotDir = path.join(repoRoot, 'frontend', 'output', 'playwright', 'padre-welcome');

function getScreenshotPath(filename: string): string {
  fs.mkdirSync(screenshotDir, { recursive: true });
  return path.join(screenshotDir, filename);
}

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
  {
    id_paciente: 7202,
    nombres_paciente: 'Camila',
    apellidos_paciente: 'Prado',
    avatar_nombre: 'ashi',
    activo: true,
  },
];

const syntheticProgressByChild: Record<number, {
  id_paciente: number;
  mundos: Array<{ id: string; name: string; asignado: boolean; completado: number; total: number }>;
  medallas: Array<{ codigo: string; nombre: string; fecha: string }>;
}> = {
  7101: {
    id_paciente: 7101,
    mundos: [
      { id: 'LENGUAJE', name: 'Mundo del Lenguaje', asignado: true, completado: 2, total: 5 },
    ],
    medallas: [],
  },
  7202: {
    id_paciente: 7202,
    mundos: [
      { id: 'HABLA', name: 'Mundo del Habla', asignado: true, completado: 4, total: 5 },
    ],
    medallas: [],
  },
};

type RouteOptions = {
  patientsHandler?: () => { status?: number; json: unknown };
  progressHandler?: (patientId: number) => { status?: number; json: unknown };
};

async function setupSyntheticWelcomeApi(page: Page, options: RouteOptions = {}) {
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

    if (!['GET', 'HEAD'].includes(request.method().toUpperCase())) {
      await route.abort();
      return;
    }

    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

    if (apiPath === '/auth/me') {
      await route.fulfill({ json: syntheticParent });
      return;
    }

    if (apiPath === '/pacientes') {
      const response = options.patientsHandler
        ? options.patientsHandler()
        : { status: 200, json: syntheticChildren };
      const total = Array.isArray(response.json) ? response.json.length : 0;
      await route.fulfill({
        status: response.status ?? 200,
        headers: { 'X-Total-Count': String(total) },
        json: response.json,
      });
      return;
    }

    const gamesMatch = apiPath.match(/^\/pacientes\/(\d+)\/juegos$/);
    if (gamesMatch) {
      const patientId = Number(gamesMatch[1]);
      if (options.progressHandler) {
        const response = options.progressHandler(patientId);
        await route.fulfill({
          status: response.status ?? 200,
          json: response.json,
        });
        return;
      }
      await route.fulfill({
        json: syntheticProgressByChild[patientId] ?? { id_paciente: patientId, mundos: [], medallas: [] },
      });
      return;
    }

    if (apiPath === '/conversaciones') {
      await route.fulfill({ json: { items: [], next_before_id: null } });
      return;
    }

    if (apiPath === '/citas' || apiPath === '/sesiones') {
      await route.fulfill({
        headers: { 'X-Total-Count': '0' },
        json: [],
      });
      return;
    }

    await route.fulfill({ json: [] });
  });
}

test('permite cambiar al segundo hijo en escritorio y móvil actualizando saludo, progreso y sessionStorage', async ({ page }) => {
  await setupSyntheticWelcomeApi(page);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/padre/welcome', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: '¡Hola, Mateo!' })).toBeVisible();
  await expect(page.getByText('Mundo del Lenguaje')).toBeVisible();

  await page.locator('summary[aria-label="Elegir perfil: Mateo Prado"]').click();
  await page.getByRole('button', { name: /Camila Prado/i }).click();

  await expect(page.getByRole('heading', { name: '¡Hola, Camila!' })).toBeVisible();
  await expect(page.getByText('Mundo del Habla')).toBeVisible();
  const storedAfterDesktop = await page.evaluate(
    (userId) => sessionStorage.getItem(`ashakids:selected-patient:${userId}`),
    syntheticParent.id_usuario,
  );
  expect(storedAfterDesktop).toBe(String(syntheticChildren[1].id_paciente));

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: '¡Hola, Camila!' })).toBeVisible();
  await page.locator('summary[aria-label="Elegir perfil: Camila Prado"]').click();
  await page.getByRole('button', { name: /Mateo Prado/i }).click();

  await expect(page.getByRole('heading', { name: '¡Hola, Mateo!' })).toBeVisible();
  await expect(page.getByText('Mundo del Lenguaje')).toBeVisible();
  const storedAfterMobile = await page.evaluate(
    (userId) => sessionStorage.getItem(`ashakids:selected-patient:${userId}`),
    syntheticParent.id_usuario,
  );
  expect(storedAfterMobile).toBe(String(syntheticChildren[0].id_paciente));
});

test('muestra el estado sin hijos con el CTA Registrar hijo hacia /padre/config?tab=hijos', async ({ page }) => {
  await setupSyntheticWelcomeApi(page, {
    patientsHandler: () => ({ status: 200, json: [] }),
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/padre/welcome', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: '¡Hola!' })).toBeVisible();
  const registerCta = page.getByRole('button', { name: /Registrar hijo/i });
  await expect(registerCta).toBeVisible();
  await page.screenshot({ path: getScreenshotPath('padre-welcome-empty-1440x900.png'), fullPage: true });
  await registerCta.click();

  await expect(page).toHaveURL(/\/padre\/config\?tab=hijos$/);
});

test('muestra error inicial de /pacientes y se recupera al reintentar', async ({ page }) => {
  let shouldFailPatients = true;
  await setupSyntheticWelcomeApi(page, {
    patientsHandler: () => {
      if (shouldFailPatients) {
        return { status: 500, json: { message: 'Fallo sintético al cargar pacientes' } };
      }
      return { status: 200, json: syntheticChildren };
    },
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/padre/welcome', { waitUntil: 'domcontentloaded' });

  const patientsErrorCard = page
    .locator('[role="alert"], .asha-state, section, div')
    .filter({ hasText: 'Fallo sintético al cargar pacientes' })
    .last();
  const retryButton = patientsErrorCard.getByRole('button', { name: 'Reintentar', exact: true });
  await expect(retryButton).toBeVisible();

  shouldFailPatients = false;
  await retryButton.click();

  await expect(page.getByRole('heading', { name: '¡Hola, Mateo!' })).toBeVisible();
  await expect(page.getByText('Mundo del Lenguaje')).toBeVisible();
});

test('muestra error de progreso sin botón Jugar y se recupera al reintentar', async ({ page }) => {
  let shouldFailProgress = true;
  await setupSyntheticWelcomeApi(page, {
    progressHandler: (patientId) => {
      if (shouldFailProgress) {
        return { status: 500, json: { message: 'Fallo sintético al cargar progreso' } };
      }
      return {
        status: 200,
        json: syntheticProgressByChild[patientId] ?? { id_paciente: patientId, mundos: [], medallas: [] },
      };
    },
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/padre/welcome', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: '¡Hola, Mateo!' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Jugar/i })).toHaveCount(0);

  const progressErrorCard = page
    .locator('[role="alert"], .asha-state, section, div')
    .filter({ hasText: 'Fallo sintético al cargar progreso' })
    .last();
  const retryButton = progressErrorCard.getByRole('button', { name: 'Reintentar', exact: true });
  await expect(retryButton).toBeVisible();
  await retryButton.scrollIntoViewIfNeeded();
  await page.screenshot({ path: getScreenshotPath('padre-welcome-progress-error-1440x900.png'), fullPage: true });

  shouldFailProgress = false;
  await retryButton.click();

  await expect(page.getByText('Mundo del Lenguaje')).toBeVisible();
  await expect(page.getByRole('button', { name: /Jugar/i })).toBeVisible();
  await page.getByText('Mundo del Lenguaje').scrollIntoViewIfNeeded();
  await page.screenshot({ path: getScreenshotPath('padre-welcome-progress-recovered-1440x900.png'), fullPage: true });
});

for (const width of [390, 768, 1440]) {
  test(`mantiene el contenido principal visible y sin overflow horizontal en ${width}px`, async ({ page }) => {
    await setupSyntheticWelcomeApi(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/padre/welcome', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: '¡Hola, Mateo!' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Mi mundo' })).toBeVisible();

    const hasNoHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(hasNoHorizontalOverflow).toBe(true);
    await page.screenshot({ path: getScreenshotPath(`padre-welcome-${width}x900.png`), fullPage: true });
  });
}
