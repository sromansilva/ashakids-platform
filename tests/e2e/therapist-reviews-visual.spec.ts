import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: 'application/json',
    headers,
    body: JSON.stringify(body),
  };
}

const therapistUser = {
  id_usuario: 21,
  codigo_usuario: 'qa-terapeuta',
  email: 'terapeuta@example.test',
  nombres: 'Dra. Valeria',
  apellidos: 'Paredes',
  rol: 'TERAPEUTA',
  roles: ['TERAPEUTA'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const twoSyntheticReviews = [
  {
    id_valoracion: 101,
    id_sesion: 501,
    calificacion: 5,
    comentario: 'Excelente paciencia y claridad con los ejercicios de pronunciación.',
    fecha_creacion: '2026-12-05T16:30:00.000Z',
    autor_nombre: 'Sofía Mendoza',
    fecha_sesion: '2026-12-05T15:00:00.000Z',
  },
  {
    id_valoracion: 102,
    id_sesion: 502,
    calificacion: 4,
    comentario: 'Muy buena sesión, nos dio pautas prácticas para casa.',
    fecha_creacion: '2026-12-03T18:00:00.000Z',
    autor_nombre: 'Carlos Quispe',
    fecha_sesion: '2026-12-03T16:30:00.000Z',
  },
];

const oneSyntheticReview = [twoSyntheticReviews[0]];

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth;
  });
  expect(overflow).toBe(false);
}

async function setupReviewsRoutes(
  page: Page,
  reviewsHandler: () => { status: number; body: unknown; headers?: Record<string, string> },
) {
  const writeAttempts: Array<{ method: string; url: string }> = [];
  const unknownGetRequests: Array<{ method: string; url: string }> = [];

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      await route.abort();
      return;
    }

    const method = request.method().toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      writeAttempts.push({ method, url: request.url() });
      await route.fulfill(jsonResponse({ detail: 'Method Not Allowed in visual test' }, 405));
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      if (url.pathname.endsWith('/auth/me')) {
        await route.fulfill(jsonResponse(therapistUser));
        return;
      }

      if (url.pathname.endsWith('/notificaciones')) {
        await route.fulfill(jsonResponse([], 200, { 'X-Total-Count': '0' }));
        return;
      }

      if (url.pathname.endsWith('/valoraciones')) {
        const res = reviewsHandler();
        await route.fulfill(jsonResponse(res.body, res.status, res.headers));
        return;
      }

      unknownGetRequests.push({ method, url: request.url() });
      await route.fulfill(jsonResponse({ detail: 'Unknown API endpoint in visual test' }, 404));
      return;
    }

    await route.continue();
  });

  return { writeAttempts, unknownGetRequests };
}

test.describe('TER-10 /terapeuta/valoraciones visual & state coverage', () => {
  for (const vp of VIEWPORTS) {
    test(`renders average summary, cards, comments and dates without overflow at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { writeAttempts, unknownGetRequests } = await setupReviewsRoutes(page, () => ({
        status: 200,
        body: twoSyntheticReviews,
        headers: { 'X-Total-Count': String(twoSyntheticReviews.length) },
      }));

      await page.goto('/terapeuta/valoraciones', { waitUntil: 'networkidle' });

      await expect(page.getByRole('heading', { name: 'Valoraciones' })).toBeVisible();
      await expect(page.getByText('2 valoraciones')).toBeVisible();

      const summary = page.getByRole('region', { name: 'Resumen de valoraciones' });
      await expect(summary).toBeVisible();
      await expect(summary.getByText('4.5')).toBeVisible();
      await expect(summary.getByText('/ 5')).toBeVisible();

      const opinions = page.getByRole('region', { name: 'Opiniones recibidas' });
      await expect(opinions).toBeVisible();
      await expect(opinions.getByText('Sofía Mendoza')).toBeVisible();
      await expect(opinions.getByText('Carlos Quispe')).toBeVisible();
      await expect(opinions.getByText(/Excelente paciencia y claridad/)).toBeVisible();
      await expect(opinions.getByText(/Muy buena sesión, nos dio pautas prácticas/)).toBeVisible();
      await expect(opinions.getByText(/Sesión del /).first()).toBeVisible();
      await expect(opinions.getByText(/Enviada el /).first()).toBeVisible();

      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-valoraciones-${vp.name}.png`),
        fullPage: true,
      });

      expect(writeAttempts).toEqual([]);
      expect(unknownGetRequests).toEqual([]);
    });
  }

  test('renders empty state when no reviews exist', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const { writeAttempts, unknownGetRequests } = await setupReviewsRoutes(page, () => ({
      status: 200,
      body: [],
      headers: { 'X-Total-Count': '0' },
    }));

    await page.goto('/terapeuta/valoraciones', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Todavía no tienes valoraciones' })).toBeVisible();
    await expect(page.getByText('Aparecerán aquí cuando una familia califique una sesión atendida.')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: testInfo.outputPath('terapeuta-valoraciones-empty.png'),
      fullPage: true,
    });

    expect(writeAttempts).toEqual([]);
    expect(unknownGetRequests).toEqual([]);
  });

  test('shows 500 error with retry and recovers to one rating', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    let attempt = 0;
    const { writeAttempts, unknownGetRequests } = await setupReviewsRoutes(page, () => {
      attempt += 1;
      if (attempt === 1) {
        return {
          status: 500,
          body: { detail: 'Internal Server Error' },
        };
      }
      return {
        status: 200,
        body: oneSyntheticReview,
        headers: { 'X-Total-Count': String(oneSyntheticReview.length) },
      };
    });

    await page.goto('/terapeuta/valoraciones', { waitUntil: 'networkidle' });

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    const retryBtn = alert.getByRole('button', { name: 'Reintentar' });
    await expect(retryBtn).toBeVisible();

    await page.screenshot({
      path: testInfo.outputPath('terapeuta-valoraciones-error-500.png'),
      fullPage: true,
    });

    await retryBtn.click();

    await expect(page.getByText('1 valoración')).toBeVisible();
    const summary = page.getByRole('region', { name: 'Resumen de valoraciones' });
    await expect(summary.getByText('5.0')).toBeVisible();
    await expect(page.getByText('Sofía Mendoza')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.screenshot({
      path: testInfo.outputPath('terapeuta-valoraciones-recovered.png'),
      fullPage: true,
    });

    expect(writeAttempts).toEqual([]);
    expect(unknownGetRequests).toEqual([]);
  });
});
