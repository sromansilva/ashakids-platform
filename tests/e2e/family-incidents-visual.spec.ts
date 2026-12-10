import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const OUTPUT_DIR = path.join(
  repoRoot,
  'frontend',
  'output',
  'playwright',
  'family-incidents',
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

const syntheticChild = {
  id_paciente: 7101,
  nombres_paciente: 'Mateo',
  apellidos_paciente: 'Prado',
  fecha_nacimiento: '2020-05-14',
  avatar_nombre: 'ashi',
  activo: true,
};

const syntheticTherapist = {
  id_terapeuta: 301,
  nombres: 'Lucía',
  apellidos: 'Mendoza',
  especialidad: 'Lenguaje y habla',
};

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'tablet-768x1024', width: 768, height: 1024 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`PAD-14 responsive visual & form check for /padre/incidencias at ${viewport.label}`, async ({
    page,
  }, testInfo) => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    let writeRequestsCount = 0;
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
        await route.fulfill({ json: syntheticParent });
        return;
      }

      if (apiPath === '/pacientes') {
        await route.fulfill({
          status: 200,
          headers: { 'x-total-count': '1' },
          json: [syntheticChild],
        });
        return;
      }

      if (apiPath === '/notificaciones') {
        await route.fulfill({ json: { items: [], total: 0, no_leidas: 0 } });
        return;
      }

      if (apiPath === '/incidencias/terapeutas-relacionados') {
        await route.fulfill({
          json: { previos: [syntheticTherapist], disponibles: [] },
        });
        return;
      }

      if (apiPath === '/incidencias/mis-incidencias') {
        await route.fulfill({ json: { items: [], total: 0 } });
        return;
      }

      unknownGetRequests.push(`${method} ${apiPath}`);
      await route.fulfill({
        status: 404,
        json: { error: `Unhandled synthetic GET ${apiPath}` },
      });
    });

    await page.goto('/padre/incidencias', { waitUntil: 'networkidle' });

    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();

    const categorySelect = page.locator('#incident-category');
    await expect(categorySelect).toBeVisible();
    await categorySelect.selectOption('Problemas de información');

    const typeSelect = page.locator('#incident-type');
    await expect(typeSelect).toBeVisible();
    await typeSelect.selectOption({ label: 'Datos de mis hijos' });

    const destinationInput = page.locator('#incident-destination-area');
    await expect(destinationInput).toBeVisible();
    await expect(destinationInput).toHaveValue('Terapeuta relacionado');

    const titleInput = page.locator('#incident-title');
    const descriptionInput = page.locator('#incident-description');
    await expect(titleInput).toBeVisible();
    await expect(descriptionInput).toBeVisible();
    await expect(descriptionInput).toHaveAttribute('maxlength', '600');
    await expect(
      page.getByText(/Evita incluir contraseñas o información clínica/i),
    ).toBeVisible();

    await titleInput.fill('Actualización de datos de contacto');
    await descriptionInput.fill(
      'Necesitamos corregir el teléfono de contacto asociado a la ficha familiar.',
    );

    const submitButton = page.getByRole('button', { name: /Enviar solicitud/i });
    await expect(submitButton).toBeEnabled();
    const box = await submitButton.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    // Never click submit in this read-only visual test.
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    const screenshotPath = path.join(
      OUTPUT_DIR,
      `family-incidents-${viewport.label}.png`,
    );
    await page.screenshot({ path: screenshotPath, fullPage: true });
    await testInfo.attach(`family-incidents-${viewport.label}`, {
      path: screenshotPath,
      contentType: 'image/png',
    });

    expect(unknownGetRequests).toEqual([]);
    expect(writeRequestsCount).toBe(0);
  });
}

test('PAD-14 history tab error state, retry, and empty recovery', async ({
  page,
}, testInfo) => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });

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
      await route.fulfill({ json: syntheticParent });
      return;
    }

    if (apiPath === '/pacientes') {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': '1' },
        json: [syntheticChild],
      });
      return;
    }

    if (apiPath === '/notificaciones') {
      await route.fulfill({ json: { items: [], total: 0, no_leidas: 0 } });
      return;
    }

    if (apiPath === '/incidencias/terapeutas-relacionados') {
      await route.fulfill({
        json: { previos: [syntheticTherapist], disponibles: [] },
      });
      return;
    }

    if (apiPath === '/incidencias/mis-incidencias') {
      historyAttempts += 1;
      if (historyAttempts === 1) {
        await route.fulfill({
          status: 500,
          json: { error: 'Simulated history fetch failure' },
        });
        return;
      }
      await route.fulfill({ json: { items: [], total: 0 } });
      return;
    }

    unknownGetRequests.push(`${method} ${apiPath}`);
    await route.fulfill({
      status: 404,
      json: { error: `Unhandled synthetic GET ${apiPath}` },
    });
  });

  await page.goto('/padre/incidencias', { waitUntil: 'networkidle' });

  const historyTab = page
    .getByRole('main')
    .getByRole('button', { name: 'Mis incidencias' });
  await expect(historyTab).toBeVisible();
  await historyTab.click();

  const retryButton = page.getByRole('button', { name: /Reintentar|Intentar de nuevo/i });
  await expect(retryButton).toBeVisible();

  await retryButton.click();
  await expect(retryButton).toBeHidden();

  const screenshotPath = path.join(OUTPUT_DIR, 'family-incidents-history-empty.png');
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach('family-incidents-history-empty', {
    path: screenshotPath,
    contentType: 'image/png',
  });

  expect(historyAttempts).toBeGreaterThanOrEqual(2);
  expect(unknownGetRequests).toEqual([]);
  expect(writeRequestsCount).toBe(0);
});
