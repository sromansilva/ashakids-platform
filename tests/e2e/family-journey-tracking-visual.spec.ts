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
    id_reserva: 801,
    id_paciente: 7101,
    id_tratamiento: 501,
    tipo_cita: 'TERAPIA',
    estado_reserva: 'CONFIRMADA',
    fecha_hora_inicio: '2026-12-10T15:00:00.000Z',
    fecha_hora_fin: '2026-12-10T15:45:00.000Z',
    terapeuta_nombre: 'Lic. Sofía Mendoza',
  },
];

const syntheticSessions = [
  {
    id_sesion: 9001,
    id_paciente: 7101,
    id_tratamiento: 501,
    estado_sesion: 'FINALIZADA',
    asistencia: 'ASISTIO',
    fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
    fecha_hora_fin: '2026-11-20T15:45:00.000Z',
    cita: {
      id_reserva: 800,
      tipo_cita: 'TERAPIA',
      fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
      fecha_hora_fin: '2026-11-20T15:45:00.000Z',
    },
  },
];

const ROUTES = [
  { id: 'PAD-04', path: '/padre/recorrido' },
  { id: 'PAD-06', path: '/padre/seguimiento' },
] as const;

const VIEWPORTS = [
  { label: '360x800', width: 360, height: 800 },
  { label: '390x844', width: 390, height: 844 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '1440x900', width: 1440, height: 900 },
] as const;

async function setupReadOnlyRoutes(page: Page) {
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

    if (apiPath === '/sesiones') {
      await route.fulfill({
        status: 200,
        headers: { 'x-total-count': String(syntheticSessions.length) },
        json: syntheticSessions,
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

    if (/^\/sesiones\/\d+\/reporte$/.test(apiPath)) {
      await route.fulfill({
        status: 200,
        json: {
          id_sesion: 9001,
          resumen_familiar: 'Buen avance en articulación inicial.',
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
  };
}

for (const routeItem of ROUTES) {
  for (const viewport of VIEWPORTS) {
    test(`${routeItem.id} headed visual audit for ${routeItem.path} at ${viewport.label}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const { getWriteRequestsCount, getUnknownGetRequests } = await setupReadOnlyRoutes(page);

      await page.goto(routeItem.path, { waitUntil: 'networkidle' });

      const heading = page.getByRole('heading', { level: 1, name: /Mi camino ASHA/i });
      await expect(heading).toBeVisible();

      const journeyRegion = page.getByRole('region', { name: 'Camino terapéutico de Mateo' });
      await expect(journeyRegion).toBeVisible();

      const primaryCta = page.getByRole('button', { name: /Ver mis observaciones/i });
      await expect(primaryCta).toBeVisible();

      const primaryCtaBox = await primaryCta.boundingBox();
      expect(primaryCtaBox).not.toBeNull();
      expect(primaryCtaBox!.height).toBeGreaterThanOrEqual(44);

      const refreshButton = page.getByRole('button', { name: /Actualizar el camino/i });
      await expect(refreshButton).toBeVisible();
      const refreshBox = await refreshButton.boundingBox();
      expect(refreshBox).not.toBeNull();
      expect(refreshBox!.height).toBeGreaterThanOrEqual(44);
      expect(refreshBox!.width).toBeGreaterThanOrEqual(44);

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(hasHorizontalOverflow).toBe(false);

      await page.screenshot({
        path: testInfo.outputPath(`${routeItem.id}-${viewport.label}.png`),
        fullPage: true,
      });

      expect(getUnknownGetRequests()).toEqual([]);
      expect(getWriteRequestsCount()).toBe(0);
    });
  }
}
