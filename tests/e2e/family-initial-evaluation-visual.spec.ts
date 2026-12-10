import { expect, test, type Page } from '@playwright/test';

test.use({ headless: false });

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

const VIEWPORTS = [
  { label: '360x800', width: 360, height: 800 },
  { label: '390x844', width: 390, height: 844 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '1440x900', width: 1440, height: 900 },
] as const;

async function setupReadOnlyRoutes(page: Page) {
  let writeRequestsCount = 0;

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
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      writeRequestsCount += 1;
      await route.fulfill({
        status: 405,
        json: { error: 'Method Not Allowed in read-only visual test' },
      });
      return;
    }

    if (!['GET', 'HEAD'].includes(method)) {
      await route.abort();
      return;
    }

    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

    if (apiPath === '/auth/me') {
      await route.fulfill({ status: 200, json: syntheticParent });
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

    if (
      apiPath === '/citas' ||
      apiPath === '/sesiones' ||
      apiPath === '/notificaciones' ||
      apiPath === '/comunicacion/mensajes' ||
      apiPath === '/incidencias' ||
      /^\/pacientes\/\d+\/tratamientos$/.test(apiPath)
    ) {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': '0' },
        json: [],
      });
      return;
    }

    await route.fulfill({ status: 200, json: {} });
  });

  return {
    getWriteRequestsCount: () => writeRequestsCount,
  };
}

test.describe('PAD-07 /padre/evaluacion visual headed (solo lectura)', () => {
  for (const viewport of VIEWPORTS) {
    test(`renderiza evaluación inicial sin overflow ni controles de voz en ${viewport.label}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const { getWriteRequestsCount } = await setupReadOnlyRoutes(page);

      await page.goto('/padre/evaluacion');

      await expect(page.getByRole('heading', { name: 'Evaluación inicial' })).toBeVisible();
      const descriptionEl = page.getByText(
        'El terapeuta realiza y revisa las actividades clínicas durante la sesión. Si se propone una muestra de voz, el tutor puede decidir si autoriza su procesamiento; la transcripción automática es tentativa y requiere revisión profesional.'
      );
      await expect(descriptionEl).toBeVisible();
      const isDescriptionTruncated = await descriptionEl.evaluate(
        (el) => el.scrollHeight > el.clientHeight
      );
      expect(isDescriptionTruncated).toBe(false);

      const statusBanner = page.getByRole('status');
      await expect(statusBanner).toBeVisible();
      await expect(
        statusBanner.getByText('La evaluación se realiza durante una sesión con el terapeuta')
      ).toBeVisible();
      await expect(
        statusBanner.getByText(
          'Esta página no aplica pruebas, no genera resultados y no guarda información clínica.'
        )
      ).toBeVisible();

      await expect(page.getByRole('heading', { name: 'Cómo funciona la sesión' })).toBeVisible();
      await expect(page.getByText('Agenda una sesión')).toBeVisible();
      await expect(page.getByText('Tú decides')).toBeVisible();
      await expect(page.getByText('Revisión del terapeuta')).toBeVisible();

      const goToAgendaBtn = page.getByRole('button', { name: 'Ir a la agenda' });
      await expect(goToAgendaBtn).toBeVisible();
      const agendaBox = await goToAgendaBtn.boundingBox();
      expect(agendaBox).not.toBeNull();
      expect(agendaBox!.width).toBeGreaterThanOrEqual(44);
      expect(agendaBox!.height).toBeGreaterThanOrEqual(44);

      const backHomeBtn = page.getByRole('button', { name: 'Volver al inicio familiar' });
      await expect(backHomeBtn).toBeVisible();

      await expect(page.locator('input[type="file"]')).toHaveCount(0);
      await expect(page.locator('audio')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: /grabar|micrófono|capturar|subir audio|evaluar voz/i })
      ).toHaveCount(0);

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasHorizontalOverflow).toBe(false);

      await page.screenshot({
        path: testInfo.outputPath(`family-initial-evaluation-${viewport.label}.png`),
        fullPage: true,
      });

      expect(getWriteRequestsCount()).toBe(0);
    });
  }
});
