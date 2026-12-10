import { expect, test } from '@playwright/test';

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

const INCIDENT_TITLE = 'Actualización de datos de contacto';
const INCIDENT_DESCRIPTION =
  'Necesitamos corregir el teléfono de contacto asociado a la ficha familiar.';

test('PAD-14 synthetic submit flow: single POST without area_destino, confirmation, and history', async ({
  page,
}) => {
  const externalRequests: string[] = [];
  const blockedWrites: string[] = [];
  const unknownGetRequests: string[] = [];
  const postBodies: Array<Record<string, unknown>> = [];
  let submittedTicket: Record<string, unknown> | null = null;

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      externalRequests.push(request.url());
      await route.abort();
      return;
    }

    if (!url.pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    const method = request.method().toUpperCase();
    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

    if (method === 'POST' && apiPath === '/incidencias') {
      const body = request.postDataJSON() as Record<string, unknown>;
      postBodies.push(body);

      // Controlled delay to verify double-click / in-flight guard sends only one request
      await new Promise((resolve) => setTimeout(resolve, 150));

      submittedTicket = {
        id_incidencia: 14,
        ticket: 'INC-E2E-14',
        codigo: 'INC-E2E-14',
        tipo: body.tipo,
        titulo: body.titulo,
        descripcion: body.descripcion,
        estado: 'PENDIENTE',
        area_destino: 'Terapeuta relacionado',
        fecha_creacion: '2026-12-08T15:00:00.000Z',
      };

      await route.fulfill({
        status: 201,
        json: submittedTicket,
      });
      return;
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      blockedWrites.push(`${method} ${apiPath}`);
      await route.fulfill({
        status: 405,
        json: { error: `Blocked write in synthetic test: ${method} ${apiPath}` },
      });
      return;
    }

    if (!['GET', 'HEAD'].includes(method)) {
      await route.abort();
      return;
    }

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
      const items = submittedTicket ? [submittedTicket] : [];
      await route.fulfill({ json: { items, total: items.length } });
      return;
    }

    unknownGetRequests.push(`${method} ${apiPath}`);
    await route.fulfill({
      status: 404,
      json: { error: `Unhandled synthetic GET ${apiPath}` },
    });
  });

  await page.goto('/padre/incidencias', { waitUntil: 'networkidle' });

  await page.locator('#incident-category').selectOption('Problemas de información');
  await page.locator('#incident-type').selectOption({ label: 'Datos de mis hijos' });
  await page.locator('#incident-title').fill(INCIDENT_TITLE);
  await page.locator('#incident-description').fill(INCIDENT_DESCRIPTION);

  const submitButton = page.locator('form button[type="submit"]');
  await expect(submitButton).toBeEnabled();

  // Double-click to verify in-flight guard prevents duplicate POSTs
  await submitButton.dblclick();

  await expect(page.getByText(/INC-E2E-14/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Enviar otro reporte/i })).toBeVisible();

  expect(postBodies).toHaveLength(1);
  expect(typeof postBodies[0].envio_id).toBe('string');
  expect((postBodies[0].envio_id as string).length).toBeGreaterThan(0);
  expect(postBodies[0].titulo).toBe(INCIDENT_TITLE);
  expect(postBodies[0].descripcion).toBe(INCIDENT_DESCRIPTION);
  expect(postBodies[0]).not.toHaveProperty('area_destino');

  await page.locator('button[aria-pressed]', { hasText: /Mis incidencias/i }).click();

  await expect(page.getByText('INC-E2E-14')).toBeVisible();
  await expect(page.getByText(INCIDENT_TITLE)).toBeVisible();

  expect(externalRequests).toEqual([]);
  expect(blockedWrites).toEqual([]);
  expect(unknownGetRequests).toEqual([]);
});

test('PAD-14 synthetic error/retry flow: 503 preserves draft and second submit succeeds', async ({
  page,
}) => {
  const externalRequests: string[] = [];
  const blockedWrites: string[] = [];
  let postAttempts = 0;

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      externalRequests.push(request.url());
      await route.abort();
      return;
    }

    if (!url.pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    const method = request.method().toUpperCase();
    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

    if (method === 'POST' && apiPath === '/incidencias') {
      postAttempts += 1;
      const body = request.postDataJSON() as Record<string, unknown>;

      if (postAttempts === 1) {
        await route.fulfill({
          status: 503,
          json: { error: 'Servicio temporalmente no disponible' },
        });
        return;
      }

      await route.fulfill({
        status: 201,
        json: {
          id_incidencia: 14,
          ticket: 'INC-E2E-14',
          codigo: 'INC-E2E-14',
          tipo: body.tipo,
          titulo: body.titulo,
          descripcion: body.descripcion,
          estado: 'PENDIENTE',
          area_destino: 'Terapeuta relacionado',
        },
      });
      return;
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      blockedWrites.push(`${method} ${apiPath}`);
      await route.fulfill({
        status: 405,
        json: { error: `Blocked write in synthetic test: ${method} ${apiPath}` },
      });
      return;
    }

    if (!['GET', 'HEAD'].includes(method)) {
      await route.abort();
      return;
    }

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

    await route.fulfill({
      status: 404,
      json: { error: `Unhandled synthetic GET ${apiPath}` },
    });
  });

  await page.goto('/padre/incidencias', { waitUntil: 'networkidle' });

  await page.locator('#incident-category').selectOption('Problemas de información');
  await page.locator('#incident-type').selectOption({ label: 'Datos de mis hijos' });
  await page.locator('#incident-title').fill(INCIDENT_TITLE);
  await page.locator('#incident-description').fill(INCIDENT_DESCRIPTION);

  const submitButton = page.locator('form button[type="submit"]');
  await submitButton.click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('#incident-title')).toHaveValue(INCIDENT_TITLE);
  await expect(page.locator('#incident-description')).toHaveValue(INCIDENT_DESCRIPTION);

  await submitButton.click();

  await expect(page.getByText(/INC-E2E-14/)).toBeVisible();
  expect(postAttempts).toBe(2);
  expect(externalRequests).toEqual([]);
  expect(blockedWrites).toEqual([]);
});
