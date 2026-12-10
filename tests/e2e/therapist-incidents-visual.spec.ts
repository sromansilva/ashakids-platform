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
  'terapeuta-incidents',
);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const syntheticTherapistUser = {
  id_usuario: 401,
  codigo_usuario: 'terapeuta-sintetico-401',
  email: 'terapeuta.sintetico@example.test',
  nombres: 'Elena',
  apellidos: 'Navarro',
  rol: 'TERAPEUTA' as const,
  roles: ['TERAPEUTA'] as const,
  activo: true,
  estado_cuenta: 'ACTIVA' as const,
};

const receivedIncidentsFixture = [
  {
    id_incidencia: 201,
    ticket: 'INC-00201',
    tipo: 'Sesiones y Citas',
    titulo: 'Consulta sobre horario de sesión semanal',
    descripcion: 'La familia consulta si es posible ajustar el bloque de los martes.',
    estado: 'RECIBIDA',
    prioridad: 2,
    area_destino: 'TERAPEUTA',
    fecha_creacion: '2026-12-03T10:00:00Z',
    fecha_actualizacion: '2026-12-03T10:00:00Z',
    usuario: 'Valeria Prado',
    rol: 'PADRE',
  },
];

const sentIncidentsFixture = [
  {
    id_incidencia: 202,
    ticket: 'INC-00202',
    tipo: 'Fallo funcional',
    titulo: 'Demora al cargar historial clínico',
    descripcion: 'Al abrir el expediente desde la vista de pacientes tarda varios segundos.',
    estado: 'EN_REVISION',
    prioridad: 3,
    area_destino: 'SOPORTE_TECNICO',
    fecha_creacion: '2026-12-04T09:30:00Z',
    fecha_actualizacion: '2026-12-04T11:00:00Z',
  },
];

const notesFixture = [
  {
    id_nota: 11,
    contenido: 'Revisando disponibilidad en la agenda para confirmar el cambio.',
    interna: false,
    autor_nombre: 'Elena Navarro',
    autor_rol: 'TERAPEUTA',
    fecha_creacion: '2026-12-03T10:20:00Z',
  },
];

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'tablet-768x1024', width: 768, height: 1024 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

interface RouteTracker {
  getWriteCount: () => number;
  getUnknownGets: () => string[];
  getHistoryAttempts: () => number;
}

async function setupTherapistIncidentMocks(
  page: Page,
  options: {
    receivedItems?: typeof receivedIncidentsFixture;
    sentMode?: 'data' | 'empty' | 'error-then-empty';
  } = {},
): Promise<RouteTracker> {
  const receivedItems = options.receivedItems ?? receivedIncidentsFixture;
  const sentMode = options.sentMode ?? 'data';

  let writeRequestsCount = 0;
  let historyAttempts = 0;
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
      await route.fulfill({ json: syntheticTherapistUser });
      return;
    }

    if (apiPath === '/notificaciones') {
      await route.fulfill({ json: { items: [], total: 0, no_leidas: 0 } });
      return;
    }

    if (apiPath === '/incidencias/recibidas/terapeuta') {
      await route.fulfill({
        json: { items: receivedItems, total: receivedItems.length },
      });
      return;
    }

    if (apiPath === '/incidencias/mis-incidencias') {
      historyAttempts += 1;
      if (sentMode === 'error-then-empty' && historyAttempts === 1) {
        await route.fulfill({
          status: 500,
          json: { error: 'Simulated history fetch failure' },
        });
        return;
      }
      if (sentMode === 'empty' || sentMode === 'error-then-empty') {
        await route.fulfill({ json: { items: [], total: 0 } });
        return;
      }
      await route.fulfill({
        json: { items: sentIncidentsFixture, total: sentIncidentsFixture.length },
      });
      return;
    }

    const notesMatch = apiPath.match(/^\/incidencias\/(\d+)\/notas$/);
    if (notesMatch) {
      const id = Number(notesMatch[1]);
      if (id === 201) {
        await route.fulfill({ json: { items: notesFixture } });
        return;
      }
      await route.fulfill({ json: { items: [] } });
      return;
    }

    unknownGetRequests.push(`${method} ${apiPath}`);
    await route.fulfill({
      status: 404,
      json: { error: `Unhandled synthetic GET ${apiPath}` },
    });
  });

  return {
    getWriteCount: () => writeRequestsCount,
    getUnknownGets: () => unknownGetRequests,
    getHistoryAttempts: () => historyAttempts,
  };
}

for (const viewport of VIEWPORTS) {
  test(`TER-13 received incidents panel, detail, and notes at ${viewport.label}`, async ({
    page,
  }, testInfo) => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    const tracker = await setupTherapistIncidentMocks(page, {
      receivedItems: receivedIncidentsFixture,
    });

    await page.goto('/terapeuta/incidencias', { waitUntil: 'networkidle' });

    const heading = page.getByRole('heading', { level: 1, name: 'Incidencias' });
    await expect(heading).toBeVisible();

    const receivedTab = page.getByRole('button', { name: /Incidencias recibidas/i });
    await expect(receivedTab).toHaveAttribute('aria-pressed', 'true');

    const searchInput = page.getByRole('textbox', { name: 'Buscar incidencias' });
    await expect(searchInput).toBeVisible();

    const rowButton = page.getByRole('button', {
      name: /Consulta sobre horario de sesión semanal/i,
    });
    await expect(rowButton).toBeVisible();

    const rowBox = await rowButton.boundingBox();
    expect(rowBox).not.toBeNull();
    expect(rowBox!.height).toBeGreaterThanOrEqual(44);

    const hasHorizontalOverflowList = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflowList).toBe(false);

    const listScreenshotPath = path.join(
      OUTPUT_DIR,
      `therapist-incidents-received-${viewport.label}.png`,
    );
    await page.screenshot({ path: listScreenshotPath, fullPage: true });
    await testInfo.attach(`therapist-incidents-received-${viewport.label}`, {
      path: listScreenshotPath,
      contentType: 'image/png',
    });

    await rowButton.click();

    const detailPanel = page.getByRole('complementary', { name: /Detalle/i });
    await expect(detailPanel).toBeVisible();
    const backButton = detailPanel.getByRole('button', { name: 'Volver a incidencias' });
    if (viewport.width < 1280) {
      await expect(heading).toBeHidden();
      await expect(receivedTab).toBeHidden();
      await expect(searchInput).toBeHidden();
      await expect(backButton).toBeVisible();
      await expect(backButton).toBeFocused();
    } else {
      await expect(heading).toBeVisible();
      await expect(receivedTab).toBeVisible();
      await expect(searchInput).toBeVisible();
      await expect(backButton).toBeHidden();
    }
    await expect(
      detailPanel.getByRole('heading', {
        level: 3,
        name: 'Consulta sobre horario de sesión semanal',
      }),
    ).toBeVisible();
    await expect(
      detailPanel.getByText('Revisando disponibilidad en la agenda para confirmar el cambio.'),
    ).toBeVisible();

    const closeButton = detailPanel.getByRole('button', { name: 'Cerrar', exact: true });
    await expect(closeButton).toBeVisible();
    const closeBox = await closeButton.boundingBox();
    expect(closeBox).not.toBeNull();
    expect(closeBox!.width).toBeGreaterThanOrEqual(44);
    expect(closeBox!.height).toBeGreaterThanOrEqual(44);

    const detailScreenshotPath = path.join(
      OUTPUT_DIR,
      `therapist-incidents-detail-${viewport.label}.png`,
    );
    await page.screenshot({ path: detailScreenshotPath, fullPage: true });
    await testInfo.attach(`therapist-incidents-detail-${viewport.label}`, {
      path: detailScreenshotPath,
      contentType: 'image/png',
    });

    await closeButton.click();
    await expect(heading).toBeVisible();
    await expect(receivedTab).toBeVisible();
    await expect(searchInput).toBeVisible();
    await expect(rowButton).toBeVisible();
    await expect(rowButton).toBeFocused();

    expect(tracker.getUnknownGets()).toEqual([]);
    expect(tracker.getWriteCount()).toBe(0);
  });
}

test('TER-13 history tab with synthetic fixture, error/retry, and empty recovery', async ({
  page,
}, testInfo) => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  const tracker = await setupTherapistIncidentMocks(page, {
    sentMode: 'error-then-empty',
  });

  await page.goto('/terapeuta/incidencias', { waitUntil: 'networkidle' });

  const historyTab = page.getByRole('button', { name: /Mis incidencias/i });
  await expect(historyTab).toBeVisible();
  await historyTab.click();
  await expect(historyTab).toHaveAttribute('aria-pressed', 'true');

  const retryButton = page.getByRole('button', { name: /Reintentar|Intentar de nuevo/i });
  await expect(retryButton).toBeVisible();

  await retryButton.click();
  await expect(retryButton).toBeHidden();
  await expect(page.getByText('No has enviado ninguna incidencia todavía.')).toBeVisible();

  const screenshotPath = path.join(OUTPUT_DIR, 'therapist-incidents-history-empty.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach('therapist-incidents-history-empty', {
    path: screenshotPath,
    contentType: 'image/png',
  });

  expect(tracker.getHistoryAttempts()).toBeGreaterThanOrEqual(2);
  expect(tracker.getUnknownGets()).toEqual([]);
  expect(tracker.getWriteCount()).toBe(0);
});

test('TER-13 report form routes technical functional issue to Soporte Técnico without submitting', async ({
  page,
}, testInfo) => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  const tracker = await setupTherapistIncidentMocks(page);

  await page.goto('/terapeuta/incidencias', { waitUntil: 'networkidle' });

  const reportTab = page.getByRole('button', { name: /Reportar un problema/i });
  await expect(reportTab).toBeVisible();
  await reportTab.click();

  const categorySelect = page.locator('#incident-category');
  await expect(categorySelect).toBeVisible();
  await categorySelect.selectOption('Problemas técnicos');

  const typeSelect = page.locator('#incident-type');
  await expect(typeSelect).toBeVisible();
  await typeSelect.selectOption({ index: 1 });

  const destinationInput = page.locator('#incident-destination-area');
  await expect(destinationInput).toBeVisible();
  await expect(destinationInput).toHaveValue('Soporte Técnico');

  const titleInput = page.locator('#incident-title');
  const descriptionInput = page.locator('#incident-description');
  await expect(titleInput).toBeVisible();
  await expect(descriptionInput).toBeVisible();
  await expect(descriptionInput).toHaveAttribute('maxlength', '600');
  await expect(
    page.getByText(/Evita incluir contraseñas o información clínica/i),
  ).toBeVisible();

  await titleInput.fill('Error al abrir panel de sesiones');
  await descriptionInput.fill(
    'Al intentar abrir el detalle de la sesión en el navegador, la vista no responde.',
  );

  const submitButton = page.getByRole('button', { name: /Enviar solicitud/i });
  await expect(submitButton).toBeEnabled();
  const submitBox = await submitButton.boundingBox();
  expect(submitBox).not.toBeNull();
  expect(submitBox!.width).toBeGreaterThanOrEqual(44);
  expect(submitBox!.height).toBeGreaterThanOrEqual(44);

  // Never click submit in this read-only visual test.
  const screenshotPath = path.join(OUTPUT_DIR, 'therapist-incidents-form-desktop.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach('therapist-incidents-form-desktop', {
    path: screenshotPath,
    contentType: 'image/png',
  });

  expect(tracker.getUnknownGets()).toEqual([]);
  expect(tracker.getWriteCount()).toBe(0);
});
