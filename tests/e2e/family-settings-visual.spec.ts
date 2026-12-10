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
  'family-settings',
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

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`PAD-09 read-only visual audit for /padre/config at ${viewport.label}`, async ({
    page,
  }) => {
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

      if (apiPath === '/auth/2fa/status') {
        await route.fulfill({ json: { enabled: false, two_factor_enabled: false } });
        return;
      }

      if (apiPath === '/padres/me') {
        await route.fulfill({
          json: {
            user: syntheticParent,
            perfil_tutor: {
              telefono: '999000111',
              direccion: 'Lima',
            },
          },
        });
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

      if (apiPath === '/notificaciones/preferencias') {
        await route.fulfill({
          json: {
            recordatorios_citas: true,
            reportes_clinicos: true,
            mensajes: true,
            resumen_semanal: false,
          },
        });
        return;
      }

      if (apiPath.startsWith('/notificaciones')) {
        await route.fulfill({ json: { items: [], no_leidas: 0 } });
        return;
      }

      if (/^\/clinica\/consentimientos\/\d+$/.test(apiPath)) {
        const idPaciente = Number(apiPath.split('/').pop() ?? '7101');
        await route.fulfill({
          json: {
            id_paciente: idPaciente,
            consentido: true,
            estado: 'CONCEDIDO',
            tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
          },
        });
        return;
      }

      unknownGetRequests.push(apiPath);
      await route.fulfill({
        status: 404,
        json: { error: `Unknown GET/HEAD API in read-only test: ${apiPath}` },
      });
    });

    const assertNoHorizontalOverflow = async () => {
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasOverflow).toBe(false);
    };

    // 1. Cuenta (via query param)
    await page.goto('/padre/config?tab=cuenta', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'Datos de la cuenta' }),
    ).toBeVisible();
    await expect(page.getByRole('main').getByText('Valeria Prado')).toBeVisible();
    await expect(page.getByText('familia.sintetica@example.test')).toBeVisible();
    await expect(page.getByText('familia-sintetica-901')).toBeVisible();
    await assertNoHorizontalOverflow();
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-cuenta-${viewport.label}.png`),
      fullPage: true,
    });

    // 2. Hijos (via click)
    await page.getByRole('button', { name: /Mis hijos/i }).click();
    await expect(page).toHaveURL(/tab=hijos/);
    await expect(page.getByText('Mateo Prado')).toBeVisible();
    await assertNoHorizontalOverflow();
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-hijos-${viewport.label}.png`),
      fullPage: true,
    });

    // 2b. Modal Añadir hijo: capa por encima de .landing-assistant-dock y cierre sin mutaciones
    await page.getByRole('button', { name: /Agregar hijo|Añadir hijo/i }).first().click();
    const addChildDialog = page.getByRole('dialog', { name: 'Añadir hijo' });
    await expect(addChildDialog).toBeVisible();
    const layerCheck = await page.evaluate(() => {
      const modalRoot = document
        .querySelector('[role="dialog"][aria-label="Añadir hijo"]')
        ?.closest('.fixed');
      const dock = document.querySelector('.landing-assistant-dock');
      const modalZ = modalRoot
        ? Number.parseInt(getComputedStyle(modalRoot).zIndex || '0', 10)
        : 0;
      const dockZ = dock
        ? Number.parseInt(getComputedStyle(dock).zIndex || '0', 10)
        : 0;
      return {
        hasModalRoot: Boolean(modalRoot),
        hasDock: Boolean(dock),
        modalZ,
        dockZ,
      };
    });
    expect(layerCheck.hasModalRoot).toBe(true);
    expect(layerCheck.modalZ).toBeGreaterThanOrEqual(80);
    if (layerCheck.hasDock) {
      expect(layerCheck.modalZ).toBeGreaterThan(layerCheck.dockZ);
    }
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-hijos-modal-${viewport.label}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Cerrar formulario de hijo' }).click();
    await expect(addChildDialog).toBeHidden();

    // 2c. Modal Editar hijo: capa por encima de .landing-assistant-dock y cierre sin mutaciones
    await page.getByRole('button', { name: 'Editar' }).first().click();
    const editChildDialog = page.getByRole('dialog', { name: /Editar a/i });
    await expect(editChildDialog).toBeVisible();
    const editLayerCheck = await page.evaluate(() => {
      const modalRoot = document
        .querySelector('[role="dialog"][aria-label^="Editar a"]')
        ?.closest('.fixed');
      const dock = document.querySelector('.landing-assistant-dock');
      const modalZ = modalRoot
        ? Number.parseInt(getComputedStyle(modalRoot).zIndex || '0', 10)
        : 0;
      const dockZ = dock
        ? Number.parseInt(getComputedStyle(dock).zIndex || '0', 10)
        : 0;
      return {
        hasModalRoot: Boolean(modalRoot),
        hasDock: Boolean(dock),
        modalZ,
        dockZ,
      };
    });
    expect(editLayerCheck.hasModalRoot).toBe(true);
    expect(editLayerCheck.modalZ).toBeGreaterThanOrEqual(80);
    if (editLayerCheck.hasDock) {
      expect(editLayerCheck.modalZ).toBeGreaterThan(editLayerCheck.dockZ);
    }
    const editActionsBox = await editChildDialog.evaluate((dialog) => {
      const dialogRect = dialog.getBoundingClientRect();
      const buttons = Array.from(dialog.querySelectorAll('button'));
      const cancelBtn = buttons.find((b) => b.textContent?.trim() === 'Cancelar');
      const saveBtn = buttons.find((b) => b.textContent?.trim() === 'Guardar');
      const cancelRect = cancelBtn?.getBoundingClientRect();
      const saveRect = saveBtn?.getBoundingClientRect();
      return {
        dialogTop: dialogRect.top,
        dialogBottom: dialogRect.bottom,
        viewportHeight: window.innerHeight,
        cancelTop: cancelRect?.top ?? -1,
        cancelBottom: cancelRect?.bottom ?? -1,
        saveTop: saveRect?.top ?? -1,
        saveBottom: saveRect?.bottom ?? -1,
      };
    });
    expect(editActionsBox.cancelTop).toBeGreaterThanOrEqual(editActionsBox.dialogTop);
    expect(editActionsBox.cancelBottom).toBeLessThanOrEqual(editActionsBox.dialogBottom);
    expect(editActionsBox.cancelBottom).toBeLessThanOrEqual(editActionsBox.viewportHeight);
    expect(editActionsBox.saveTop).toBeGreaterThanOrEqual(editActionsBox.dialogTop);
    expect(editActionsBox.saveBottom).toBeLessThanOrEqual(editActionsBox.dialogBottom);
    expect(editActionsBox.saveBottom).toBeLessThanOrEqual(editActionsBox.viewportHeight);
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-hijos-modal-editar-${viewport.label}.png`),
      fullPage: true,
    });
    await editChildDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(editChildDialog).toBeHidden();

    // 2d. Modal Dar de baja hijo: abrir y cancelar sin ejecutar la baja
    await page.getByRole('button', { name: /Dar de baja a/i }).first().click();
    const deleteChildDialog = page.getByRole('dialog', { name: /Dar de baja a/i });
    await expect(deleteChildDialog).toBeVisible();
    const deleteLayerCheck = await page.evaluate(() => {
      const modalRoot = document
        .querySelector('[role="dialog"][aria-label^="Dar de baja a"]')
        ?.closest('.fixed');
      const dock = document.querySelector('.landing-assistant-dock');
      const modalZ = modalRoot
        ? Number.parseInt(getComputedStyle(modalRoot).zIndex || '0', 10)
        : 0;
      const dockZ = dock
        ? Number.parseInt(getComputedStyle(dock).zIndex || '0', 10)
        : 0;
      return {
        hasModalRoot: Boolean(modalRoot),
        hasDock: Boolean(dock),
        modalZ,
        dockZ,
      };
    });
    expect(deleteLayerCheck.hasModalRoot).toBe(true);
    expect(deleteLayerCheck.modalZ).toBeGreaterThanOrEqual(80);
    if (deleteLayerCheck.hasDock) {
      expect(deleteLayerCheck.modalZ).toBeGreaterThan(deleteLayerCheck.dockZ);
    }
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-hijos-modal-baja-${viewport.label}.png`),
      fullPage: true,
    });
    await deleteChildDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(deleteChildDialog).toBeHidden();

    // 3. Notificaciones (via click)
    await page
      .getByRole('navigation', { name: 'Secciones de configuración' })
      .getByRole('button', { name: 'Notificaciones', exact: true })
      .click();
    await expect(page).toHaveURL(/tab=notificaciones/);
    await expect(
      page.getByRole('heading', { name: /Notificaciones/i }).first(),
    ).toBeVisible();
    await assertNoHorizontalOverflow();

    // 4. Privacidad (via click)
    await page.getByRole('button', { name: /Privacidad/i }).click();
    await expect(page).toHaveURL(/tab=privacidad/);
    await expect(
      page.getByText(/Consentimiento|Privacidad|VOZ_IA|voz/i).first(),
    ).toBeVisible();
    await expect(page.getByText('Autorización activa')).toBeVisible();
    await assertNoHorizontalOverflow();
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-privacidad-${viewport.label}.png`),
      fullPage: true,
    });

    // 4b. Confirmación de revocación: abrir y cancelar sin cambiar estado ni enviar POST
    await page.getByRole('button', { name: 'Revocar autorización' }).click();
    const revokeDialog = page.getByRole('dialog', { name: /Revocar autorización/i });
    await expect(revokeDialog).toBeVisible();
    await page.screenshot({
      path: path.join(OUTPUT_DIR, `pad09-privacidad-modal-revocar-${viewport.label}.png`),
      fullPage: true,
    });
    await revokeDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(revokeDialog).toBeHidden();
    await expect(page.getByText('Autorización activa')).toBeVisible();
    expect(writeRequestsCount).toBe(0);

    // 5. Seguridad (via query param)
    await page.goto('/padre/config?tab=seguridad', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/tab=seguridad/);
    await expect(
      page.getByText(/Contraseña|Seguridad|Autenticación/i).first(),
    ).toBeVisible();
    await assertNoHorizontalOverflow();

    expect(unknownGetRequests).toEqual([]);
    expect(writeRequestsCount).toBe(0);
  });
}
