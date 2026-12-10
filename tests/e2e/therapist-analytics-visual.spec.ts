import { test, expect, type Page, type Route } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SCREENSHOT_DIR = path.join(REPO_ROOT, 'frontend', 'output', 'playwright', 'therapist-analytics');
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

const CURRENT_YEAR = new Date().getUTCFullYear();

const SESSIONS_FIXTURE = [
  {
    id_sesion: 9101,
    estado_sesion: 'FINALIZADA',
    asistencia: 'ASISTIO',
    cita: {
      id_cita: 8101,
      id_paciente: 7101,
      paciente_nombre: 'Mateo Ríos',
      fecha_hora_inicio: `${CURRENT_YEAR}-03-10T15:00:00Z`,
    },
  },
  {
    id_sesion: 9102,
    estado_sesion: 'FINALIZADA',
    asistencia: 'ASISTIO',
    cita: {
      id_cita: 8102,
      id_paciente: 7101,
      paciente_nombre: 'Mateo Ríos',
      fecha_hora_inicio: `${CURRENT_YEAR}-04-12T15:00:00Z`,
    },
  },
  {
    id_sesion: 9103,
    estado_sesion: 'FINALIZADA',
    asistencia: 'NO_ASISTIO',
    cita: {
      id_cita: 8103,
      id_paciente: 7102,
      paciente_nombre: 'Sofía Vargas',
      fecha_hora_inicio: `${CURRENT_YEAR}-04-18T16:00:00Z`,
    },
  },
];

const EVOLUTION_FIXTURE_7101 = {
  id_paciente: 7101,
  limitado: false,
  limite: 100,
  sesiones: [
    {
      id_sesion: 9101,
      fecha_hora_inicio: `${CURRENT_YEAR}-03-10T15:00:00Z`,
      porcentaje_alcanzado: 50,
      alcanzados: 2,
      total: 4,
    },
    {
      id_sesion: 9102,
      fecha_hora_inicio: `${CURRENT_YEAR}-04-12T15:00:00Z`,
      porcentaje_alcanzado: 75,
      alcanzados: 3,
      total: 4,
    },
  ],
};

const EVOLUTION_EMPTY_FIXTURE_7101 = {
  id_paciente: 7101,
  limitado: false,
  limite: 100,
  sesiones: [],
};

test.use({ timezoneId: 'UTC' });

async function setupApiMocks(
  page: Page,
  options: {
    evolutionMode?: 'normal' | 'empty' | 'failOnce';
  } = {},
) {
  let mutationCount = 0;
  let evolutionCalls = 0;
  let sawSoloMiasTrue = false;
  let sawPaginationParams = false;
  const evolutionMode = options.evolutionMode ?? 'normal';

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

    if (apiPath === '/sesiones') {
      const soloMias = url.searchParams.get('solo_mias');
      const limit = url.searchParams.get('limit');
      const offset = url.searchParams.get('offset');
      if (soloMias === 'true') {
        sawSoloMiasTrue = true;
      }
      if (limit !== null && offset !== null) {
        sawPaginationParams = true;
      }
      if (soloMias !== 'true') {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'solo_mias=true es obligatorio' }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'X-Total-Count': String(SESSIONS_FIXTURE.length),
          'Access-Control-Expose-Headers': 'X-Total-Count',
        },
        body: JSON.stringify(SESSIONS_FIXTURE),
      });
      return;
    }

    if (apiPath === '/pacientes/7101/analiticas/evolucion-fonologica') {
      evolutionCalls += 1;
      if (evolutionMode === 'failOnce' && evolutionCalls === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Error simulado al cargar evolución fonológica' }),
        });
        return;
      }

      const payload =
        evolutionMode === 'empty' ? EVOLUTION_EMPTY_FIXTURE_7101 : EVOLUTION_FIXTURE_7101;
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
    getSawSoloMiasTrue: () => sawSoloMiasTrue,
    getSawPaginationParams: () => sawPaginationParams,
  };
}

const VIEWPORTS = [
  { name: '360x800', width: 360, height: 800 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

test.describe('TER-09 /terapeuta/analiticas — visual & contract audit', () => {
  for (const vp of VIEWPORTS) {
    test(`renders KPIs, filters, phonological evolution and no horizontal overflow at ${vp.name}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const mocks = await setupApiMocks(page, { evolutionMode: 'normal' });

      await page.goto('/terapeuta/analiticas', { waitUntil: 'networkidle' });

      await expect(page.getByRole('heading', { name: 'Analítica clínica' })).toBeVisible();

      expect(mocks.getSawSoloMiasTrue()).toBe(true);
      expect(mocks.getSawPaginationParams()).toBe(true);
      expect(mocks.getMutationCount()).toBe(0);

      // KPIs
      const attendedCard = page.locator('.asha-card', { hasText: 'Sesiones atendidas' }).first();
      await expect(attendedCard).toContainText('2');

      const patientsCard = page.locator('.asha-card', { hasText: 'Pacientes atendidos' }).first();
      await expect(patientsCard).toContainText('1');

      const missedCard = page.locator('.asha-card', { hasText: 'Inasistencias' }).first();
      await expect(missedCard).toContainText('1');

      // Año, Mes y selector de Paciente
      await expect(page.locator('#analytics-year')).toHaveValue(String(CURRENT_YEAR));
      await expect(page.locator('#analytics-month')).toHaveValue('0');
      await expect(page.locator('#evolution-patient')).toHaveValue('7101');
      await expect(page.locator('#evolution-patient option', { hasText: 'Mateo Ríos' })).toHaveCount(1);

      // Curva de evolución fonológica (dos evaluaciones)
      const evolutionList = page.getByRole('list', { name: 'Evolución fonológica por sesión' });
      await expect(evolutionList).toBeVisible();
      await expect(evolutionList.getByRole('listitem')).toHaveCount(2);
      await expect(evolutionList).toContainText('50 %');
      await expect(evolutionList).toContainText('(2/4)');
      await expect(evolutionList).toContainText('75 %');
      await expect(evolutionList).toContainText('(3/4)');

      // Sin overflow horizontal
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);

      const screenshotPath = path.join(SCREENSHOT_DIR, `therapist-analytics-${vp.name}.png`);
      await page.screenshot({
        path: screenshotPath,
        fullPage: true,
      });
      await testInfo.attach(`therapist-analytics-${vp.name}`, {
        path: screenshotPath,
        contentType: 'image/png',
      });
    });
  }

  test('shows empty state and error+retry state for phonological evolution', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Empty state
    const emptyMocks = await setupApiMocks(page, { evolutionMode: 'empty' });
    await page.goto('/terapeuta/analiticas', { waitUntil: 'networkidle' });
    await expect(page.getByText('Sin evaluaciones confirmadas')).toBeVisible();
    expect(emptyMocks.getSawSoloMiasTrue()).toBe(true);
    expect(emptyMocks.getMutationCount()).toBe(0);

    // Error + retry state
    const retryMocks = await setupApiMocks(page, { evolutionMode: 'failOnce' });
    await page.goto('/terapeuta/analiticas', { waitUntil: 'networkidle' });
    await expect(
      page.getByText('No pudimos cargar la evolución fonológica. Intenta nuevamente.'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Reintentar' }).click();
    const evolutionList = page.getByRole('list', { name: 'Evolución fonológica por sesión' });
    await expect(evolutionList).toBeVisible();
    await expect(evolutionList).toContainText('50 %');
    await expect(evolutionList).toContainText('75 %');
    expect(retryMocks.getSawSoloMiasTrue()).toBe(true);
    expect(retryMocks.getMutationCount()).toBe(0);
  });
});
