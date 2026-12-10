import { expect, test, type Page } from '@playwright/test';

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

const SYNTHETIC_PATIENTS = [
  {
    id_paciente: 301,
    codigo_paciente: 'PAC-301',
    nombres_paciente: 'Lucía',
    apellidos_paciente: 'Antícona',
    fecha_nacimiento: '2018-05-12',
    edad: 7,
    activo: true,
    estado_tratamiento: 'ACTIVO',
  },
  {
    id_paciente: 302,
    codigo_paciente: 'PAC-302',
    nombres_paciente: 'Mateo',
    apellidos_paciente: 'Quispe',
    fecha_nacimiento: '2019-09-20',
    edad: 6,
    activo: true,
    estado_tratamiento: 'ACTIVO',
  },
];

async function mockTherapistApi(
  page: Page,
  options: {
    appointments?: unknown[];
    sessions?: unknown[];
  } = {}
) {
  const appointments = options.appointments ?? [];
  const sessions = options.sessions ?? [];

  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path.endsWith('/auth/me') || path.endsWith('/auth/session')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    }

    if (path.includes('/pacientes')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'X-Total-Count': String(SYNTHETIC_PATIENTS.length) },
        body: JSON.stringify(SYNTHETIC_PATIENTS),
      });
    }

    if (path.includes('/citas')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'X-Total-Count': String(appointments.length) },
        body: JSON.stringify(appointments),
      });
    }

    if (path.includes('/sesiones')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'X-Total-Count': String(sessions.length) },
        body: JSON.stringify(sessions),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], data: [] }),
    });
  });
}

test.describe('Therapist dashboard & analytics states', () => {
  test('dashboard excludes already-started CONFIRMADA appointment from Próximas citas and Citas por comenzar hoy', async ({
    page,
  }) => {
    const fixedLimaNow = new Date('2026-04-15T10:00:00-05:00');
    await page.clock.install({ time: fixedLimaNow });
    const now = fixedLimaNow.getTime();
    const ongoingAppointment = {
      id_reserva: 501,
      id_paciente: 301,
      paciente_nombre: 'Lucía Antícona',
      terapeuta_nombre: 'Terapeuta Demo',
      estado_reserva: 'CONFIRMADA',
      fecha_hora_inicio: new Date(now - 10 * 60 * 1000).toISOString(),
      fecha_hora_fin: new Date(now + 20 * 60 * 1000).toISOString(),
      modalidad: 'VIRTUAL',
    };
    const futureAppointment = {
      id_reserva: 502,
      id_paciente: 302,
      paciente_nombre: 'Mateo Quispe',
      terapeuta_nombre: 'Terapeuta Demo',
      estado_reserva: 'CONFIRMADA',
      fecha_hora_inicio: new Date(now + 30 * 60 * 1000).toISOString(),
      fecha_hora_fin: new Date(now + 75 * 60 * 1000).toISOString(),
      modalidad: 'PRESENCIAL',
    };
    const incoherentAppointment = {
      id_reserva: 503,
      id_paciente: 303,
      paciente_nombre: 'Sofía Paredes',
      terapeuta_nombre: 'Terapeuta Demo',
      estado_reserva: 'CONFIRMADA',
      fecha_hora_inicio: new Date(now + 45 * 60 * 1000).toISOString(),
      fecha_hora_fin: new Date(now - 5 * 60 * 1000).toISOString(),
      modalidad: 'VIRTUAL',
    };

    await mockTherapistApi(page, {
      appointments: [ongoingAppointment, futureAppointment, incoherentAppointment],
      sessions: [],
    });

    await page.goto('/terapeuta');

    const upcomingCard = page.locator('section, div').filter({ hasText: 'Próximas citas' }).first();
    await expect(upcomingCard.getByText('Mateo Quispe')).toBeVisible();
    await expect(upcomingCard.getByText('Lucía Antícona')).toHaveCount(0);
    await expect(upcomingCard.getByText('Sofía Paredes')).toHaveCount(0);

    const todayKpiCard = page.locator('[aria-label="Resumen de registros"]').getByText('Citas por comenzar hoy').locator('..');
    await expect(todayKpiCard.getByText('1', { exact: true })).toBeVisible();
  });

  test('dashboard with empty appointments renders empty illustration with 84px crop wrapper', async ({
    page,
  }) => {
    await mockTherapistApi(page, {
      appointments: [],
      sessions: [],
    });

    await page.goto('/terapeuta');

    const emptyIllustration = page.getByAltText('Calendario próximas citas');
    await expect(emptyIllustration).toBeVisible();

    const cropWrapper = emptyIllustration.locator('..');
    await expect(cropWrapper).toHaveCSS('height', '84px');
    await expect(page.getByText('Las próximas citas de tu agenda se mostrarán aquí.')).toBeVisible();
  });

  test('therapist analytics route shows Sin sesiones when GET /sesiones is empty', async ({
    page,
  }) => {
    await mockTherapistApi(page, {
      appointments: [],
      sessions: [],
    });

    await page.goto('/terapeuta/analiticas');

    await expect(page.getByText('Sin sesiones')).toBeVisible();
    await expect(page.getByText('Aún no hay sesiones registradas.')).toBeVisible();
  });
});
