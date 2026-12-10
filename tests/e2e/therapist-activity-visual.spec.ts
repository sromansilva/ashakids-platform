import { test, expect, type Page, type Route } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SCREENSHOT_DIR = path.join(REPO_ROOT, 'frontend', 'output', 'playwright', 'terapeuta-datos-actividad');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

const THERAPIST_USER = {
  id_usuario: 201,
  nombres: 'Lucía',
  apellidos: 'Mendoza',
  email: 'lucia.mendoza@ashakids.test',
  rol: 'TERAPEUTA',
  activo: true,
};

const PATIENTS_FIXTURE = [
  {
    id_paciente: 11,
    nombres_paciente: 'Mateo',
    apellidos_paciente: 'Ríos',
    fecha_nacimiento: '2020-05-14',
    activo: true,
  },
  {
    id_paciente: 12,
    nombres_paciente: 'Sofía',
    apellidos_paciente: 'Vargas',
    fecha_nacimiento: '2019-09-22',
    activo: true,
  },
];

const ANALYTICS_FIXTURE_11 = {
  id_paciente: 11,
  periodo_dias: 30,
  resultados_clinicos: [
    {
      fonema_objetivo: '/r/',
      alcanzado: 3,
      en_proceso: 2,
      requiere_apoyo: 1,
      total: 6,
    },
    {
      fonema_objetivo: '/s/',
      alcanzado: 4,
      en_proceso: 1,
      requiere_apoyo: 0,
      total: 5,
    },
  ],
  practica_ludica: [
    {
      mundo: 'LENGUAJE',
      nivel: 2,
      palabra_objetivo: 'rosa',
      fonema_objetivo: '/r/',
      intentos: 8,
      respuestas_correctas: 6,
      ultima_practica: '2026-10-10T02:30:00Z',
    },
  ],
  actividades_adaptativas: [
    {
      mundo: 'HABLA',
      actividad: 'sound:eco_silabas',
      intentos: 4,
      completadas: 3,
      duracion_segundos: 195,
      ultima_practica: '2026-10-10T02:30:00Z',
    },
    {
      mundo: 'FLUIDEZ',
      actividad: 'fluency:respiracion_pausada',
      intentos: 2,
      completadas: 2,
      duracion_segundos: 125,
      ultima_practica: '2026-10-08T18:00:00Z',
    },
  ],
};

const ANALYTICS_FIXTURE_12 = {
  id_paciente: 12,
  periodo_dias: 30,
  resultados_clinicos: [],
  practica_ludica: [],
  actividades_adaptativas: [],
};

test.use({ timezoneId: 'UTC' });

async function setupApiMocks(
  page: Page,
  options: {
    patients?: typeof PATIENTS_FIXTURE;
    failAnalyticsOnce?: boolean;
  } = {},
) {
  let mutationCount = 0;
  let analyticsCalls = 0;
  const patients = options.patients ?? PATIENTS_FIXTURE;

  await page.route('**/*', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      await route.abort('blockedbyclient');
      return;
    }

    if (!url.pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    const method = req.method().toUpperCase();
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      mutationCount += 1;
      await route.fulfill({
        status: 405,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Method Not Allowed in visual audit' }),
      });
      return;
    }

    const apiPath = url.pathname.replace(/^\/api\/v1/, '');

    if (apiPath === '/auth/me') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(THERAPIST_USER),
      });
      return;
    }

    if (apiPath === '/pacientes') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'X-Total-Count': String(patients.length),
          'Access-Control-Expose-Headers': 'X-Total-Count',
        },
        body: JSON.stringify(patients),
      });
      return;
    }

    if (apiPath.startsWith('/notificaciones')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'X-Total-Count': '0',
          'Access-Control-Expose-Headers': 'X-Total-Count',
        },
        body: JSON.stringify([]),
      });
      return;
    }

    const analyticsMatch = apiPath.match(/^\/pacientes\/(\d+)\/analiticas\/fonemas$/);
    if (analyticsMatch) {
      analyticsCalls += 1;
      if (options.failAnalyticsOnce && analyticsCalls === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Error simulado al cargar analíticas' }),
        });
        return;
      }

      const id = Number(analyticsMatch[1]);
      const payload = id === 12 ? ANALYTICS_FIXTURE_12 : ANALYTICS_FIXTURE_11;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload),
      });
      return;
    }

    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Not Found' }),
    });
  });

  return {
    getMutationCount: () => mutationCount,
  };
}

async function assertNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
}

test.describe('TERAPEUTA /terapeuta/datos-actividad — auditoría visual y funcional', () => {
  test('renderiza separación clínica/juego, zona horaria America/Lima y layout responsive en 390, 768 y 1440', async ({ page }) => {
    const mocks = await setupApiMocks(page);

    // 1. Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/terapeuta/datos-actividad', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Actividad en casa' })).toBeVisible();
    const patientSelect = page.getByRole('combobox').first();
    await expect(patientSelect).toBeVisible();
    await expect(patientSelect).toHaveValue('11');

    // Separación estricta entre Evaluación clínica, Práctica en juegos y Participación en actividades adaptativas
    await expect(page.getByRole('heading', { name: 'Evaluación clínica' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Práctica en juegos' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Participación en actividades adaptativas' })).toBeVisible();
    await expect(
      page.getByText('no se promedian ni determinan un resultado clínico', { exact: false }),
    ).toBeVisible();

    // Validación de zona horaria: 2026-10-10T02:30:00Z en UTC -> 9 oct. 2026 en America/Lima
    await expect(page.getByText('9 oct. 2026').first()).toBeVisible();

    // En escritorio se muestra la tabla y se ocultan las tarjetas móviles
    const adaptiveTable = page.locator('table');
    const adaptiveMobileList = page.locator('ul[aria-label="Participación en actividades adaptativas"]');
    await expect(adaptiveTable).toBeVisible();
    await expect(adaptiveMobileList).toBeHidden();

    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '1440x900.png'),
      fullPage: true,
    });

    // 2. Tablet 768x900
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(adaptiveTable).toBeVisible();
    await expect(adaptiveMobileList).toBeHidden();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '768x900.png'),
      fullPage: true,
    });

    // 3. Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(adaptiveMobileList).toBeVisible();
    await expect(adaptiveTable).toBeHidden();
    await expect(adaptiveMobileList.getByText('9 oct. 2026')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '390x844.png'),
      fullPage: true,
    });

    expect(mocks.getMutationCount()).toBe(0);
  });

  test('muestra error de analíticas y recupera fixture al pulsar Reintentar', async ({ page }) => {
    const mocks = await setupApiMocks(page, { failAnalyticsOnce: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/terapeuta/datos-actividad', { waitUntil: 'networkidle' });

    const retryButton = page.getByRole('button', { name: 'Reintentar' });
    await expect(retryButton).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '1440x900-error-analytics.png'),
      fullPage: true,
    });

    await retryButton.click();
    await expect(page.getByRole('heading', { name: 'Evaluación clínica' })).toBeVisible();
    await expect(page.getByText('9 oct. 2026').first()).toBeVisible();

    expect(mocks.getMutationCount()).toBe(0);
  });

  test('muestra estado vacío cuando no hay pacientes activos vinculados', async ({ page }) => {
    const mocks = await setupApiMocks(page, { patients: [] });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/terapeuta/datos-actividad', { waitUntil: 'networkidle' });

    await expect(
      page.getByText('No hay pacientes activos vinculados a esta cuenta profesional.'),
    ).toBeVisible();
    await expect(page.getByRole('combobox').first()).toBeDisabled();
    await expect(page.getByText(/Cargando datos/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Actividad por fonema' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Participación en actividades adaptativas' })).toHaveCount(0);
    await expect(page.locator('table')).toHaveCount(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '1440x900-sin-pacientes.png'),
      fullPage: true,
    });

    expect(mocks.getMutationCount()).toBe(0);
  });
});
