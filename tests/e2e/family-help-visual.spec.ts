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
  'family-help',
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
  test(`PAD-03 FAQ accordion, keyboard/focus, and Reportar incidencia link for /padre/ayuda at ${viewport.label}`, async ({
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

    await page.goto('/padre/ayuda', { waitUntil: 'networkidle' });

    const heading = page.getByRole('heading', {
      level: 1,
      name: /¿Cómo podemos ayudarte\?/i,
    });
    await expect(heading).toBeVisible();

    await expect(
      page.getByRole('heading', { level: 2, name: /Preguntas frecuentes/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 2, name: /Accesos rápidos/i }),
    ).toBeVisible();

    // Initial FAQ state: item 0 is expanded, items 1..3 are collapsed.
    const faqBtn0 = page.locator('#faq-question-0');
    const faqPanel0 = page.locator('#faq-panel-0');
    const faqBtn1 = page.locator('#faq-question-1');
    const faqPanel1 = page.locator('#faq-panel-1');

    await expect(faqBtn0).toHaveAttribute('aria-expanded', 'true');
    await expect(faqBtn0).toHaveAttribute('aria-controls', 'faq-panel-0');
    await expect(faqPanel0).toHaveAttribute('role', 'region');
    await expect(faqPanel0).toHaveAttribute('aria-labelledby', 'faq-question-0');
    await expect(faqPanel0).toBeVisible();

    await expect(faqBtn1).toHaveAttribute('aria-expanded', 'false');
    await expect(faqBtn1).toHaveAttribute('aria-controls', 'faq-panel-1');
    await expect(faqPanel1).toBeHidden();

    // Keyboard & focus: collapse item 0 with Enter, Tab to item 1, expand with Enter.
    await faqBtn0.focus();
    await expect(faqBtn0).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(faqBtn0).toHaveAttribute('aria-expanded', 'false');
    await expect(faqPanel0).toBeHidden();

    await page.keyboard.press('Tab');
    await expect(faqBtn1).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(faqBtn1).toHaveAttribute('aria-expanded', 'true');
    await expect(faqPanel1).toHaveAttribute('role', 'region');
    await expect(faqPanel1).toHaveAttribute('aria-labelledby', 'faq-question-1');
    await expect(faqPanel1).toBeVisible();

    const hasHorizontalOverflowOnHelp = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflowOnHelp).toBe(false);

    if (viewport.width < 640) {
      const faqBtn3 = page.locator('#faq-question-3');
      await faqBtn3.scrollIntoViewIfNeeded();
      await expect(faqBtn3).toBeVisible();

      const ashiLauncher = page.getByRole('button', {
        name: /Abrir asistente ASHI/i,
      });
      await expect(ashiLauncher).toBeVisible();

      const faqBounds = await faqBtn3.boundingBox();
      const launcherBounds = await ashiLauncher.boundingBox();
      expect(faqBounds).not.toBeNull();
      expect(launcherBounds).not.toBeNull();

      if (faqBounds && launcherBounds) {
        const overlaps =
          faqBounds.x < launcherBounds.x + launcherBounds.width &&
          faqBounds.x + faqBounds.width > launcherBounds.x &&
          faqBounds.y < launcherBounds.y + launcherBounds.height &&
          faqBounds.y + faqBounds.height > launcherBounds.y;
        expect(overlaps).toBe(false);
      }
    }

    const screenshotPath = path.join(
      OUTPUT_DIR,
      `family-help-${viewport.label}.png`,
    );
    await page.screenshot({ path: screenshotPath, fullPage: true });
    await testInfo.attach(`family-help-${viewport.label}`, {
      path: screenshotPath,
      contentType: 'image/png',
    });

    // Quick link "Reportar incidencia" -> /padre/incidencias (without submitting).
    const reportIncidentBtn = page.getByRole('button', {
      name: /Reportar incidencia/i,
    });
    await expect(reportIncidentBtn).toBeVisible();
    await expect(reportIncidentBtn).toBeEnabled();
    await reportIncidentBtn.click();

    await expect(page).toHaveURL(/\/padre\/incidencias$/);
    await expect(page.locator('#incident-category')).toBeVisible();

    const hasHorizontalOverflowOnIncidents = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflowOnIncidents).toBe(false);

    expect(unknownGetRequests).toEqual([]);
    expect(writeRequestsCount).toBe(0);
  });
}
