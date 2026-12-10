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
  {
    id_paciente: 7102,
    nombres_paciente: 'Lucía',
    apellidos_paciente: 'Prado',
    avatar_nombre: 'ashi',
    activo: true,
  },
];

const syntheticTreatments = [
  {
    id_tratamiento: 501,
    id_paciente: 7101,
    nombre_tratamiento: 'Plan de Lenguaje Inicial',
    estado_tratamiento: 'ACTIVO',
    sesiones_recomendadas: 4,
    terapeuta_nombre: 'Lic. Sofía Mendoza',
    fecha_inicio: '2026-11-01T10:00:00.000Z',
  },
];

const syntheticAppointments = [
  {
    id_reserva: 800,
    id_sesion: 9001,
    id_paciente: 7101,
    id_tratamiento: 501,
    tipo_cita: 'TERAPIA',
    estado_reserva: 'ATENDIDA',
    fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
    fecha_hora_fin: '2026-11-20T15:45:00.000Z',
    terapeuta_nombre: 'Lic. Sofía Mendoza',
  },
];

const mateoSession = {
  id_sesion: 9001,
  id_reserva: 800,
  id_paciente: 7101,
  id_tratamiento: 501,
  estado_sesion: 'FINALIZADA',
  asistencia: 'ASISTIO',
  reporte_disponible: true,
  fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
  fecha_hora_fin: '2026-11-20T15:45:00.000Z',
  cita: {
    id_reserva: 800,
    id_paciente: 7101,
    tipo_cita: 'TERAPIA',
    terapeuta_nombre: 'Lic. Sofía Mendoza',
    fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
    fecha_hora_fin: '2026-11-20T15:45:00.000Z',
  },
};

const otherChildSession = {
  id_sesion: 9002,
  id_reserva: 802,
  id_paciente: 7102,
  id_tratamiento: 502,
  estado_sesion: 'FINALIZADA',
  asistencia: 'ASISTIO',
  reporte_disponible: true,
  fecha_hora_inicio: '2026-11-21T16:00:00.000Z',
  fecha_hora_fin: '2026-11-21T16:45:00.000Z',
  cita: {
    id_reserva: 802,
    id_paciente: 7102,
    tipo_cita: 'PRESENCIAL',
    terapeuta_nombre: 'Lic. Carlos Vega',
    fecha_hora_inicio: '2026-11-21T16:00:00.000Z',
    fecha_hora_fin: '2026-11-21T16:45:00.000Z',
  },
};

const syntheticSignedReport = {
  id_reporte: 3001,
  id_sesion: 9001,
  estado_reporte: 'FIRMADO',
  observaciones_iniciales: 'Buen avance en articulación inicial y seguimiento de consignas.',
  objetivos_trabajados: 'Articulación de fonemas iniciales y atención conjunta.',
  nivel_ayuda: 2,
  proximos_pasos: 'Practicar 10 minutos diarios con tarjetas ilustradas.',
  firmado_por: 'Lic. Sofía Mendoza',
  fecha_firma: '2026-11-20T17:00:00.000Z',
};

const VIEWPORTS = [
  { label: '360x800', width: 360, height: 800 },
  { label: '390x844', width: 390, height: 844 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '1440x900', width: 1440, height: 900 },
] as const;

type RouteMode = 'default' | 'empty' | 'error-then-recover';

async function setupReadOnlyRoutes(page: Page, mode: RouteMode = 'default') {
  let writeRequestsCount = 0;
  let sessionsCallCount = 0;
  const planRequests: string[] = [];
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
        headers: { 'x-total-count': String(syntheticChildren.length) },
        json: syntheticChildren,
      });
      return;
    }

    if (apiPath === '/citas') {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(syntheticAppointments.length) },
        json: syntheticAppointments,
      });
      return;
    }

    if (/^\/citas\/\d+$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        json: syntheticAppointments[0],
      });
      return;
    }

    if (apiPath === '/sesiones') {
      sessionsCallCount += 1;
      if (mode === 'error-then-recover' && sessionsCallCount === 1) {
        await route.fulfill({
          status: 500,
          json: { error: 'Simulated read-only error for retry verification' },
        });
        return;
      }

      const payload = mode === 'empty' ? [] : [mateoSession, otherChildSession];
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(payload.length) },
        json: payload,
      });
      return;
    }

    if (/^\/sesiones\/por-cita\/\d+$/.test(apiPath) || /^\/sesiones\/\d+$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        json: mateoSession,
      });
      return;
    }

    if (/^\/sesiones\/\d+\/reporte$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        json: syntheticSignedReport,
      });
      return;
    }

    if (/^\/sesiones\/\d+\/plan$/.test(apiPath)) {
      planRequests.push(apiPath);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: 'null',
      });
      return;
    }

    if (/^\/sesiones\/\d+\/valoracion$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        json: null,
      });
      return;
    }

    if (/^\/pacientes\/\d+\/tratamientos$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(syntheticTreatments.length) },
        json: syntheticTreatments,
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
          consentido: false,
          estado: 'NO_SOLICITADO',
          tipo_consentimiento: 'VOZ_IA',
        },
      });
      return;
    }

    unknownGetRequests.push(apiPath);
    await route.fulfill({
      status: 404,
      json: { error: `Unmocked GET endpoint in read-only visual test: ${apiPath}` },
    });
  });

  return {
    getWriteRequestsCount: () => writeRequestsCount,
    getUnknownGetRequests: () => unknownGetRequests,
    getPlanRequests: () => planRequests,
  };
}

for (const viewport of VIEWPORTS) {
  test(`PAD-08 headed visual audit for /padre/reportes at ${viewport.label}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const { getWriteRequestsCount, getUnknownGetRequests, getPlanRequests } = await setupReadOnlyRoutes(page, 'default');

    await page.goto('/padre/reportes', { waitUntil: 'networkidle' });

    const heading = page.getByRole('heading', { level: 1, name: /Reportes de sesiones/i });
    await expect(heading).toBeVisible();

    await expect(page.getByText(/Sesiones de Mateo Prado:\s*1/i)).toBeVisible();

    const mateoRow = page.getByRole('button', { name: /Lic\. Sofía Mendoza/i });
    await expect(mateoRow).toBeVisible();
    await expect(mateoRow).toContainText(/con Lic\. Sofía Mendoza/i);
    await expect(mateoRow).toContainText(/Reporte disponible/i);

    if (viewport.width <= 768) {
      const therapistNotTruncated = await mateoRow.evaluate((row) => {
        const spans = Array.from(row.querySelectorAll('span'));
        const therapistSpan = spans.find((el) => /Lic\. Sofía Mendoza/i.test(el.textContent ?? ''));
        if (!therapistSpan) return false;
        return therapistSpan.scrollWidth <= therapistSpan.clientWidth + 1;
      });
      expect(therapistNotTruncated).toBe(true);

      const dateLayout = await mateoRow.evaluate((row) => {
        const spans = Array.from(row.querySelectorAll('span'));
        const dateSpan = spans.find(
          (el) => el.classList.contains('font-extrabold') && /·/.test(el.textContent ?? ''),
        );
        if (!dateSpan) return { valid: false, reason: 'date span missing' };
        const rowRect = row.getBoundingClientRect();
        const textRange = document.createRange();
        textRange.selectNodeContents(dateSpan);
        const dateTextRect = textRange.getBoundingClientRect();
        const dateTextWithinRow =
          dateTextRect.left >= rowRect.left - 1 && dateTextRect.right <= rowRect.right + 1;

        let clippedByAncestor = false;
        let ancestor: HTMLElement | null = dateSpan;
        while (ancestor && ancestor !== row) {
          const style = getComputedStyle(ancestor);
          if (style.overflowX === 'hidden' || style.overflowX === 'clip') {
            const rect = ancestor.getBoundingClientRect();
            if (dateTextRect.left < rect.left - 1 || dateTextRect.right > rect.right + 1) {
              clippedByAncestor = true;
              break;
            }
          }
          ancestor = ancestor.parentElement;
        }

        const otherElements = Array.from(row.querySelectorAll('span')).filter(
          (el) =>
            el !== dateSpan &&
            !dateSpan.contains(el) &&
            !el.contains(dateSpan) &&
            !el.classList.contains('sr-only') &&
            el.getAttribute('aria-hidden') !== 'true' &&
            Boolean(el.textContent?.trim()),
        );

        const overlaps = otherElements.flatMap((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return [];
          const overlapsDate =
            dateTextRect.left < r.right - 1 &&
            dateTextRect.right > r.left + 1 &&
            dateTextRect.top < r.bottom - 1 &&
            dateTextRect.bottom > r.top + 1;
          return overlapsDate
            ? [{ text: el.textContent?.trim(), className: el.className, bounds: { x: r.x, y: r.y, width: r.width, height: r.height } }]
            : [];
        });
        return {
          valid: dateTextWithinRow && !clippedByAncestor && overlaps.length === 0,
          reason: !dateTextWithinRow ? 'date text outside row' : clippedByAncestor ? 'date text clipped by ancestor' : overlaps.length ? 'overlap detected' : 'clear',
          text: dateSpan.textContent?.trim(),
          dateBounds: { x: dateTextRect.x, y: dateTextRect.y, width: dateTextRect.width, height: dateTextRect.height },
          overlaps,
        };
      });
      expect(dateLayout.valid, JSON.stringify(dateLayout)).toBe(true);
    }

    // Other child's session must remain hidden for the selected child (Mateo)
    await expect(page.getByText(/Lic\. Carlos Vega/i)).toHaveCount(0);

    const rowBox = await mateoRow.boundingBox();
    expect(rowBox).not.toBeNull();
    expect(rowBox!.height).toBeGreaterThanOrEqual(44);

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);

    await page.screenshot({
      path: testInfo.outputPath(`PAD-08-${viewport.label}.png`),
      fullPage: true,
    });

    // Open accessible detail modal and verify signed report content
    await mateoRow.click();
    const dialog = page.getByRole('dialog').filter({
      hasText: syntheticSignedReport.observaciones_iniciales,
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(syntheticSignedReport.observaciones_iniciales)).toBeVisible();
    await expect(dialog.getByText(syntheticSignedReport.objetivos_trabajados)).toBeVisible();
    await expect.poll(() => getPlanRequests().length).toBeGreaterThan(0);
    await expect(dialog.getByText(/Aún no hay un plan de trabajo publicado para esta sesión\./i)).toBeVisible();
    await expect(dialog.getByText(/^Nombre:/i)).toHaveCount(0);
    await expect(dialog.getByText(/^Área:/i)).toHaveCount(0);

    await page.screenshot({
      path: testInfo.outputPath(`PAD-08-modal-${viewport.label}.png`),
      fullPage: true,
    });

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    expect(getUnknownGetRequests()).toEqual([]);
    expect(getWriteRequestsCount()).toBe(0);
  });
}

test('PAD-08 empty state for /padre/reportes at 1440x900', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { getWriteRequestsCount, getUnknownGetRequests } = await setupReadOnlyRoutes(page, 'empty');

  await page.goto('/padre/reportes', { waitUntil: 'networkidle' });

  await expect(page.getByRole('heading', { level: 1, name: /Reportes de sesiones/i })).toBeVisible();
  await expect(page.getByText('Sesiones de Mateo Prado: 0')).toBeVisible();
  await expect(page.getByText(/Aún no hay sesiones de Mateo/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /Ir a la agenda/i })).toBeVisible();

  await page.screenshot({
    path: testInfo.outputPath('PAD-08-empty-1440x900.png'),
    fullPage: true,
  });

  expect(getUnknownGetRequests()).toEqual([]);
  expect(getWriteRequestsCount()).toBe(0);
});

test('PAD-08 error and retry recovery for /padre/reportes at 1440x900', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { getWriteRequestsCount, getUnknownGetRequests } = await setupReadOnlyRoutes(page, 'error-then-recover');

  await page.goto('/padre/reportes', { waitUntil: 'networkidle' });

  await expect(page.getByText(/No pudimos cargar los reportes\. Intenta nuevamente\./i)).toBeVisible();
  const retryButton = page.getByRole('button', { name: /Reintentar/i });
  await expect(retryButton).toBeVisible();

  await retryButton.click();

  await expect(page.getByRole('button', { name: /Lic\. Sofía Mendoza/i })).toBeVisible();
  await expect(page.getByText(/Reporte disponible/i)).toBeVisible();

  await page.screenshot({
    path: testInfo.outputPath('PAD-08-retry-recovered-1440x900.png'),
    fullPage: true,
  });

  expect(getUnknownGetRequests()).toEqual([]);
  expect(getWriteRequestsCount()).toBe(0);
});
