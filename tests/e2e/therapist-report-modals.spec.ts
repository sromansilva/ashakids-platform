import { expect, test } from '@playwright/test';

test.use({ headless: false });

const SYNTHETIC_USER = {
  id_usuario: 901,
  codigo_usuario: 'TER-901',
  email: 'terapeuta.demo@example.test',
  nombres: 'Terapeuta',
  apellidos: 'Demo',
  rol: 'TERAPEUTA',
  roles: ['TERAPEUTA'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const SYNTHETIC_SESSIONS = [
  {
    id_sesion: 101,
    id_reserva: 501,
    estado_sesion: 'FINALIZADA',
    asistencia: 'ASISTIO',
    reporte_disponible: true,
    fecha_hora_inicio_real: '2026-04-10T15:00:00.000Z',
    fecha_hora_fin_real: '2026-04-10T15:45:00.000Z',
    cita: {
      id_reserva: 501,
      id_paciente: 301,
      id_terapeuta: 901,
      id_tratamiento: 401,
      fecha_hora_inicio: '2026-04-10T15:00:00.000Z',
      fecha_hora_fin: '2026-04-10T15:45:00.000Z',
      tipo_cita: 'TERAPIA',
      modalidad: 'PRESENCIAL',
      estado_reserva: 'COMPLETADA',
      paciente_nombre: 'Paciente Sintético Uno',
      terapeuta_nombre: 'Terapeuta Demo',
      fecha_creacion: '2026-04-09T10:00:00.000Z',
    },
  },
  {
    id_sesion: 102,
    id_reserva: 502,
    estado_sesion: 'FINALIZADA',
    asistencia: 'ASISTIO',
    reporte_disponible: false,
    fecha_hora_inicio_real: '2026-04-11T16:00:00.000Z',
    fecha_hora_fin_real: '2026-04-11T16:45:00.000Z',
    cita: {
      id_reserva: 502,
      id_paciente: 302,
      id_terapeuta: 901,
      id_tratamiento: 402,
      fecha_hora_inicio: '2026-04-11T16:00:00.000Z',
      fecha_hora_fin: '2026-04-11T16:45:00.000Z',
      tipo_cita: 'TERAPIA',
      modalidad: 'VIRTUAL',
      estado_reserva: 'COMPLETADA',
      paciente_nombre: 'Paciente Sintético Dos',
      terapeuta_nombre: 'Terapeuta Demo',
      fecha_creacion: '2026-04-10T10:00:00.000Z',
    },
  },
];

const SYNTHETIC_REPORT = {
  id_reporte_sesion: 701,
  id_sesion: 101,
  observaciones_iniciales: 'Observaciones iniciales sintéticas.',
  objetivos_trabajados: 'Articulación y fluidez.',
  nivel_ayuda: 'Ayuda alta',
  proximos_pasos: 'Reforzar ejercicios en casa.',
  fecha_creacion: '2026-04-10T16:00:00.000Z',
  estado_reporte: 'BORRADOR',
  id_usuario_firma: null,
  fecha_firma: null,
  firmado_por: null,
};

test.describe('TerapeutaReportes modal focus and keyboard trap', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    let shouldFailSessionsOnce =
      testInfo.title === 'shows error state on initial 503 and recovers on retry';

    await page.route('**/api/v1/**', async (route) => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());
      const path = url.pathname;

      if (method !== 'GET') {
        await route.abort();
        throw new Error(`Unexpected ${method} request to ${path}`);
      }

      if (path.endsWith('/auth/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(SYNTHETIC_USER),
        });
      }

      if (path.endsWith('/sesiones')) {
        if (shouldFailSessionsOnce) {
          shouldFailSessionsOnce = false;
          return route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ message: 'Servicio temporalmente no disponible' }),
          });
        }

        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'X-Total-Count': String(SYNTHETIC_SESSIONS.length),
            'Access-Control-Expose-Headers': 'X-Total-Count',
          },
          body: JSON.stringify(SYNTHETIC_SESSIONS),
        });
      }

      if (/\/sesiones\/\d+\/reporte$/.test(path)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(SYNTHETIC_REPORT),
        });
      }

      if (/\/sesiones\/\d+\/seguimiento-articulacion$/.test(path)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      }

      if (/\/clinica\/evaluaciones-fonologicas\/\d+$/.test(path)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      }

      if (/\/sesiones\/\d+\/plan$/.test(path)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(null),
        });
      }

      if (/\/pacientes\/\d+\/tratamientos$/.test(path)) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'X-Total-Count': '0',
            'Access-Control-Expose-Headers': 'X-Total-Count',
          },
          body: JSON.stringify([]),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });
  });

  test('moves initial focus, traps Tab/Shift+Tab, and restores focus on close for both dialogs', async ({
    page,
  }) => {
    await page.goto('/terapeuta/reportes');

    // 1. Nuevo reporte dialog
    const newReportTrigger = page.getByRole('button', { name: /Nuevo reporte/i });
    await expect(newReportTrigger).toBeVisible();
    await newReportTrigger.click();

    const newReportDialog = page.getByRole('dialog', { name: 'Nuevo reporte' });
    await expect(newReportDialog).toBeVisible();
    await expect(page.locator('#new-report-modal-title')).toBeFocused();

    // Tab from title -> first focusable (Cerrar X)
    await page.keyboard.press('Tab');
    const closeNewBtn = newReportDialog.getByRole('button', { name: 'Cerrar' });
    await expect(closeNewBtn).toBeFocused();

    // Shift+Tab from first focusable wraps to last enabled focusable (Cancelar)
    await page.keyboard.press('Shift+Tab');
    const cancelBtn = newReportDialog.getByRole('button', { name: 'Cancelar' });
    await expect(cancelBtn).toBeFocused();

    // Tab from last enabled focusable wraps back to first focusable (Cerrar X)
    await page.keyboard.press('Tab');
    await expect(closeNewBtn).toBeFocused();

    // Close with Escape and verify focus returns to trigger
    await page.keyboard.press('Escape');
    await expect(newReportDialog).toBeHidden();
    await expect(newReportTrigger).toBeFocused();

    // 2. Vista previa dialog
    const previewTrigger = page.getByRole('button', { name: /Vista previa/i });
    await expect(previewTrigger).toBeVisible();
    await previewTrigger.click();

    const previewDialog = page.getByRole('dialog', { name: 'Reporte de sesión #101' });
    await expect(previewDialog).toBeVisible();
    await expect(page.locator('#preview-report-modal-title')).toBeFocused();

    // Tab moves to first focusable inside preview dialog and stays trapped
    await page.keyboard.press('Tab');
    const closePreviewBtn = previewDialog.getByRole('button', { name: 'Cerrar' });
    await expect(closePreviewBtn).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    const isInsidePreview = await page.evaluate(() => {
      const dialog = document.querySelector('[aria-labelledby="preview-report-modal-title"]');
      return Boolean(dialog && dialog.contains(document.activeElement));
    });
    expect(isInsidePreview).toBe(true);

    // Close via X button and verify focus returns to trigger
    await closePreviewBtn.click();
    await expect(previewDialog).toBeHidden();
    await expect(previewTrigger).toBeFocused();
  });

  test('filtering by patient updates detail panel to visible session', async ({ page }) => {
    await page.goto('/terapeuta/reportes');

    await expect(page.getByRole('heading', { name: 'Reportes', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toBeVisible();

    const searchInput = page.getByRole('textbox', { name: 'Buscar por paciente' });
    await searchInput.fill('Dos');

    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 900 },
      { width: 1440, height: 900 },
    ];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await expect(page.getByRole('heading', { name: 'Reporte de sesión #102' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toHaveCount(0);

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasHorizontalOverflow).toBe(false);
    }
  });

  test('filtering by EN_CURSO shows empty state, clears filters, and FINALIZADA keeps report #101', async ({
    page,
  }) => {
    await page.goto('/terapeuta/reportes');

    await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toBeVisible();

    const statusSelect = page.getByLabel('Estado de sesión');
    await statusSelect.selectOption('EN_CURSO');

    await expect(page.getByText('No hay resultados con estos filtros')).toBeVisible();
    const clearFiltersBtn = page.getByRole('button', { name: 'Limpiar filtros' });
    await expect(clearFiltersBtn).toBeVisible();

    await clearFiltersBtn.click();
    await expect(statusSelect).toHaveValue('');
    await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toBeVisible();

    await statusSelect.selectOption('FINALIZADA');
    await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toBeVisible();
  });

  test('shows error state on initial 503 and recovers on retry', async ({ page }) => {
    await page.goto('/terapeuta/reportes');

    await expect(page.getByText('No se pudieron cargar las sesiones.')).toBeVisible();
    const retryBtn = page.getByRole('button', { name: 'Reintentar' });
    await expect(retryBtn).toBeVisible();

    await retryBtn.click();
    await expect(page.getByRole('heading', { name: 'Reporte de sesión #101' })).toBeVisible();
  });
});
