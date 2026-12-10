import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: '360x800', width: 360, height: 800 },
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

const therapistProfile = {
  user: therapistUser,
  perfil_terapeuta: {
    id_terapeuta: 11,
    id_usuario: 21,
    especialidad: 'Terapia de Lenguaje',
    anios_experiencia: 7,
    idiomas: 'Español, Inglés',
    descripcion_profesional: 'Especialista en intervención temprana.',
    telefono: '987654321',
    cedula_profesional: 'CMP-12345',
    foto_perfil_url: null,
  },
};

const syntheticAvailability = {
  turnos: [
    { dia: 1, hora: 9 },
    { dia: 1, hora: 10 },
    { dia: 3, hora: 14 },
  ],
  bloqueos: [],
  duracion_minutos: 45,
};

const syntheticNotificationPreferences = {
  nueva_cita: true,
  cancelacion: true,
  reprogramacion: true,
  recordatorio: true,
  mensajes: true,
};

const syntheticNotificationsInbox = {
  items: [],
  total: 0,
  sin_leer: 0,
};

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth;
  });
  expect(overflow).toBe(false);
}

async function setupSettingsRoutes(page: Page) {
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

      if (url.pathname.endsWith('/notificaciones/preferencias')) {
        await route.fulfill(jsonResponse(syntheticNotificationPreferences));
        return;
      }

      if (url.pathname.endsWith('/notificaciones')) {
        await route.fulfill(jsonResponse(syntheticNotificationsInbox));
        return;
      }

      if (url.pathname.endsWith('/terapeutas/me')) {
        await route.fulfill(jsonResponse(therapistProfile));
        return;
      }

      if (/\/terapeutas\/\d+\/disponibilidad$/.test(url.pathname)) {
        await route.fulfill(jsonResponse(syntheticAvailability));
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

test.describe('TER-11 /terapeuta/config visual & tab audit (read-only)', () => {
  for (const vp of VIEWPORTS) {
    test(`audits Perfil, Disponibilidad, Notificaciones and Seguridad tabs without overflow or writes at ${vp.name}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const { writeAttempts, unknownGetRequests } = await setupSettingsRoutes(page);

      await page.goto('/terapeuta/config', { waitUntil: 'networkidle' });

      await expect(page.getByRole('heading', { name: 'Configuración' })).toBeVisible();

      const profilePanel = page.locator('.therapist-settings-panel');

      // 1. Perfil tab (default)
      await expect(profilePanel.getByText('Dra. Valeria Paredes')).toBeVisible();
      await expect(profilePanel.getByLabel('Correo electrónico')).toHaveValue('terapeuta@example.test');
      await expect(profilePanel.getByLabel('Correo electrónico')).toBeVisible();
      await expect(profilePanel.getByText('Terapia de Lenguaje')).toBeVisible();
      await expect(profilePanel.getByLabel('Idiomas')).toHaveValue('Español, Inglés');
      await expect(profilePanel.getByLabel('Idiomas')).toBeVisible();
      await expect(profilePanel.getByLabel('Sobre mí')).toHaveValue('Especialista en intervención temprana.');
      await expect(profilePanel.getByLabel('Sobre mí')).toBeVisible();
      await expect(profilePanel.getByLabel('Teléfono')).toHaveValue('987654321');
      await expect(profilePanel.getByLabel('Teléfono')).toBeVisible();
      await expect(profilePanel.getByLabel('Cédula profesional')).toHaveValue('CMP-12345');
      await expect(profilePanel.getByLabel('Cédula profesional')).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-config-perfil-${vp.name}.png`),
        fullPage: true,
      });

      const settingsNav = page.locator('nav[aria-label="Configuración"]');

      // 2. Disponibilidad tab
      const disponibilidadBtn = settingsNav.getByRole('button', { name: /Disponibilidad/i });
      await disponibilidadBtn.click();
      await expect(disponibilidadBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(settingsNav.locator('button[aria-pressed="true"]')).toHaveCount(1);
      await expect(page.getByRole('heading', { name: 'Disponibilidad' })).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-config-disponibilidad-${vp.name}.png`),
        fullPage: true,
      });

      // 3. Notificaciones tab (do not toggle switches)
      const notificacionesBtn = settingsNav.getByRole('button', { name: 'Notificaciones', exact: true });
      await notificacionesBtn.click();
      await expect(notificacionesBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(settingsNav.locator('button[aria-pressed="true"]')).toHaveCount(1);
      await expect(page.getByRole('heading', { name: 'Notificaciones' })).toBeVisible();
      await expect(page.getByRole('switch').first()).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-config-notificaciones-${vp.name}.png`),
        fullPage: true,
      });

      // 4. Seguridad tab (do not submit password form)
      const seguridadBtn = settingsNav.getByRole('button', { name: /Seguridad/i });
      await seguridadBtn.click();
      await expect(seguridadBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(settingsNav.locator('button[aria-pressed="true"]')).toHaveCount(1);
      await expect(page.getByRole('heading', { name: /Seguridad|Contraseña/i }).first()).toBeVisible();
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-config-seguridad-${vp.name}.png`),
        fullPage: true,
      });

      expect(unknownGetRequests).toEqual([]);
      expect(writeAttempts).toEqual([]);
    });
  }
});
