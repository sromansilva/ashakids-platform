import { expect, test, type Page } from '@playwright/test';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const VIEWPORTS = [
  { name: 'mobile-360x800', width: 360, height: 800 },
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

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

const syntheticTherapists = [
  {
    id_terapeuta: 301,
    nombres: 'Sofía',
    apellidos: 'Mendoza',
    especialidad: 'Terapia de lenguaje infantil',
    descripcion_profesional: 'Especialista en articulación, vocabulario expresivo y juego simbólico.',
    foto_perfil_url: null,
  },
  {
    id_terapeuta: 302,
    nombres: 'Carlos',
    apellidos: 'Vega',
    especialidad: 'Fluidez y motricidad orofacial',
    descripcion_profesional: 'Acompañamiento cercano para ritmo del habla y coordinación orofacial.',
    foto_perfil_url: null,
  },
  {
    id_terapeuta: 303,
    nombres: 'Lucía',
    apellidos: 'Rojas',
    especialidad: 'Comunicación temprana',
    descripcion_profesional: 'Intervención centrada en la familia para niños de 2 a 6 años.',
    foto_perfil_url: null,
  },
];

type MockMode = 'normal' | 'empty' | 'error-then-recover';

async function setupReadOnlyFamilyTherapistMocks(page: Page, mode: MockMode = 'normal') {
  let writeRequestsCount = 0;
  let therapistsCallCount = 0;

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

    if (apiPath === '/terapeutas') {
      therapistsCallCount += 1;
      if (mode === 'error-then-recover' && therapistsCallCount === 1) {
        await route.fulfill({
          status: 500,
          json: { error: 'Simulated read-only error for retry verification' },
        });
        return;
      }

      const payload = mode === 'empty' ? [] : syntheticTherapists;
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(payload.length) },
        json: payload,
      });
      return;
    }

    if (
      apiPath === '/notificaciones' ||
      apiPath === '/mensajes' ||
      /^\/pacientes\/\d+\/tratamientos$/.test(apiPath) ||
      apiPath === '/tratamientos' ||
      /^\/terapeutas\/\d+\/horarios$/.test(apiPath) ||
      /^\/agenda\//.test(apiPath)
    ) {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': '0' },
        json: [],
      });
      return;
    }

    if (/^\/pacientes\/\d+\/recorrido$/.test(apiPath)) {
      await route.fulfill({ status: 200, json: {} });
      return;
    }

    await route.fulfill({
      status: 404,
      json: { error: `Unhandled read-only GET route: ${apiPath}` },
    });
  });

  return {
    getWriteRequestsCount: () => writeRequestsCount,
  };
}

test.describe('PAD-10 /padre/psicologos — Visual & Responsive Read-Only', () => {
  for (const viewport of VIEWPORTS) {
    test(`renderiza directorio de terapeutas sin overflow ni controles pequeños en ${viewport.name}`, async ({ page }, testInfo) => {
      const tracker = await setupReadOnlyFamilyTherapistMocks(page, 'normal');
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto('/padre/psicologos', { waitUntil: 'networkidle' });

      await expect(page.getByRole('heading', { name: 'Encuentra a tu terapeuta' })).toBeVisible();
      const introText = page.getByText('Elige a tu profesional y revisa sus horarios al reservar.', { exact: true });
      await expect(introText).toBeVisible();
      await expect(introText).not.toHaveClass(/\bline-clamp-2\b/);

      for (const therapist of syntheticTherapists) {
        await expect(page.getByRole('heading', { name: `${therapist.nombres} ${therapist.apellidos}` })).toBeVisible();
      }

      const bookingButtons = page.getByRole('button', { name: /Ver horarios y agendar cita/i });
      await expect(bookingButtons).toHaveCount(syntheticTherapists.length);

      const buttonCount = await bookingButtons.count();
      for (let i = 0; i < buttonCount; i += 1) {
        const btn = bookingButtons.nth(i);
        await expect(btn).toBeVisible();
        const box = await btn.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow).toBe(false);

      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`pad-10-${viewport.name}`, {
        body: screenshot,
        contentType: 'image/png',
      });

      expect(tracker.getWriteRequestsCount()).toBe(0);
    });
  }

  test('muestra estado vacío cuando no hay profesionales activos', async ({ page }, testInfo) => {
    const tracker = await setupReadOnlyFamilyTherapistMocks(page, 'empty');
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/padre/psicologos', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Encuentra a tu terapeuta' })).toBeVisible();
    await expect(
      page.getByText('Por ahora no hay profesionales activos disponibles en el directorio.'),
    ).toBeVisible();

    const screenshot = await page.screenshot({ fullPage: true });
    await testInfo.attach('pad-10-empty-state', {
      body: screenshot,
      contentType: 'image/png',
    });

    expect(tracker.getWriteRequestsCount()).toBe(0);
  });

  test('muestra error con opción de reintento y recupera el directorio al reintentar', async ({ page }) => {
    const tracker = await setupReadOnlyFamilyTherapistMocks(page, 'error-then-recover');
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/padre/psicologos', { waitUntil: 'networkidle' });

    await expect(page.getByRole('alert')).toBeVisible();
    const retryButton = page.getByRole('button', { name: 'Reintentar' });
    await expect(retryButton).toBeVisible();

    await retryButton.click();

    await expect(page.getByRole('heading', { name: 'Sofía Mendoza' })).toBeVisible();
    expect(tracker.getWriteRequestsCount()).toBe(0);
  });

  test('abre el diálogo de agendar desde una tarjeta y lo cierra sin confirmar ni crear cita', async ({ page }) => {
    const tracker = await setupReadOnlyFamilyTherapistMocks(page, 'normal');
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/padre/psicologos', { waitUntil: 'networkidle' });

    const firstBookingButton = page.getByRole('button', { name: /Ver horarios y agendar cita/i }).first();
    await expect(firstBookingButton).toBeVisible();
    await firstBookingButton.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    expect(tracker.getWriteRequestsCount()).toBe(0);
  });
});
