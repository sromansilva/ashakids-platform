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

function buildFutureWindowIso() {
  const start = new Date(Date.now() + 10 * 60_000);
  const end = new Date(start.getTime() + 45 * 60_000);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

function isLocalHostname(hostname: string) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

async function captureGateVisualEvidence(page: Page, stateName: string) {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(
      hasHorizontalOverflow,
      `Overflow horizontal detectado en ${stateName} (${viewport.width}x${viewport.height})`,
    ).toBe(false);
    await page.screenshot({
      path: `test-results/launch-gate-${stateName}-${viewport.width}x${viewport.height}.png`,
      fullPage: true,
    });
  }
}

test.describe('ScheduledSessionLaunchGate', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (!isLocalHostname(url.hostname)) {
        await route.abort('blockedbyclient');
        return;
      }
      if (url.pathname.startsWith('/api/v1/')) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Unauthorized (synthetic fallback)' }),
        });
        return;
      }
      await route.continue();
    });
  });
  test('cita presencial con destination=meet muestra explicación y enlace a agenda sin Meet pendiente ni reintento', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8802*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8802,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'PRESENCIAL',
          localizacion: 'Consultorio 2',
          estado_reserva: 'CONFIRMADA',
          id_sesion: 5502,
          estado_sesion: 'EN_CURSO',
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8802/meet');

    await expect(page.getByRole('heading', { name: 'Esta cita es presencial' })).toBeVisible();
    await expect(page.getByText(/Las citas presenciales no usan Google Meet/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByText('Google Meet sigue preparándose')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
    await captureGateVisualEvidence(page, 'presencial-destination-meet');
  });

  test('cita virtual no iniciada con destination=meet conserva la espera explícita', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8803*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8803,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CONFIRMADA',
          id_sesion: null,
          estado_sesion: null,
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8803/meet');

    await expect(
      page.getByRole('heading', { name: 'Google Meet se abrirá cuando inicies la sesión' }),
    ).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Esperando que inicies la sesión…');
    await captureGateVisualEvidence(page, 'virtual-no-iniciada-espera');
  });

  test('reserva CANCELADA con destination=meet muestra mensaje terminal y enlace a agenda sin espera', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8804*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8804,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CANCELADA',
          id_sesion: null,
          estado_sesion: null,
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8804/meet');

    await expect(page.getByRole('heading', { name: 'La reserva fue cancelada' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByText(/Esperando/i)).toHaveCount(0);
    await expect(page.getByText(/Google Meet/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /grabar|audio|inferencia|reintentar/i })).toHaveCount(0);
    await captureGateVisualEvidence(page, 'reserva-cancelada-terminal');
  });

  test('reserva PENDIENTE con destination=meet muestra mensaje de no confirmada y enlace a agenda sin espera', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8805*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8805,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'PENDIENTE',
          id_sesion: null,
          estado_sesion: null,
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8805/meet');

    await expect(page.getByRole('heading', { name: 'La reserva aún no está confirmada' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByText(/Esperando/i)).toHaveCount(0);
    await expect(page.getByText(/Google Meet/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /grabar|audio|inferencia|reintentar/i })).toHaveCount(0);
    await captureGateVisualEvidence(page, 'reserva-pendiente-no-confirmada');
  });

  test('sesión FINALIZADA con destination=meet muestra mensaje terminal y enlace a agenda sin espera', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8806*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8806,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CONFIRMADA',
          id_sesion: 5506,
          estado_sesion: 'FINALIZADA',
          meet_url: 'https://meet.google.com/abc-defg-hij',
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8806/meet');

    await expect(page.getByRole('heading', { name: 'La sesión ya terminó' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByText(/Esperando/i)).toHaveCount(0);
    await expect(page.getByText(/Google Meet/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /grabar|audio|inferencia|reintentar/i })).toHaveCount(0);
    await captureGateVisualEvidence(page, 'sesion-finalizada-terminal');
  });

  test('reserva COMPLETADA sin estado_sesion terminal muestra mensaje de sesión terminada y enlace a agenda sin espera ni Meet', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8807*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8807,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'COMPLETADA',
          id_sesion: null,
          estado_sesion: null,
          meet_url: 'https://meet.google.com/abc-defg-hij',
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8807/meet');

    await expect(page.getByRole('heading', { name: 'La sesión ya terminó' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByText(/Esperando/i)).toHaveCount(0);
    await expect(page.getByText(/Google Meet/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /grabar|audio|inferencia|reintentar/i })).toHaveCount(0);
    await captureGateVisualEvidence(page, 'reserva-completada-terminal');
  });

  test('sesión virtual CONFIRMADA y EN_CURSO sin enlace muestra espera de Meet, agenda y reintentar sin navegar a Google', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();
    let externalRequestAttempted = false;
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (!isLocalHostname(url.hostname)) {
        externalRequestAttempted = true;
      }
    });

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8808*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8808,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CONFIRMADA',
          id_sesion: 5508,
          estado_sesion: 'EN_CURSO',
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8808/meet');

    await expect(page.getByRole('status')).toHaveText('Sesión iniciada. Abriendo…');
    await expect(page.getByRole('heading', { name: 'Google Meet sigue preparándose' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('link', { name: 'Volver a la agenda' })).toHaveAttribute('href', '/terapeuta/agenda');
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    await expect(page).toHaveURL(/\/terapeuta\/sesion\/espera\/8808\/meet$/);
    expect(externalRequestAttempted).toBe(false);

    await captureGateVisualEvidence(page, 'virtual-en-curso-meet-pendiente');
  });

  test('sesión virtual CONFIRMADA y EN_CURSO con meet.google.com válido redirige y aborta la solicitud externa', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();
    const expectedMeetUrl = 'https://meet.google.com/abc-defg-hij';
    let interceptedMeetUrl: string | null = null;

    await page.route('https://meet.google.com/**', async (route) => {
      interceptedMeetUrl = route.request().url();
      await route.abort('blockedbyclient');
    });

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8809*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8809,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CONFIRMADA',
          id_sesion: 5509,
          estado_sesion: 'EN_CURSO',
          meet_url: expectedMeetUrl,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8809/meet');

    await expect.poll(() => interceptedMeetUrl).toBe(expectedMeetUrl);
  });

  test('destino panel con sesión EN_CURSO e id_sesion válido navega al panel clínico de la cita', async ({
    page,
  }) => {
    const windowIso = buildFutureWindowIso();

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SYNTHETIC_USER),
      });
    });

    await page.route('**/api/v1/citas/8810*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id_reserva: 8810,
          id_paciente: 301,
          id_terapeuta: 901,
          id_tratamiento: 401,
          fecha_hora_inicio: windowIso.start,
          fecha_hora_fin: windowIso.end,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          localizacion: null,
          estado_reserva: 'CONFIRMADA',
          id_sesion: 5510,
          estado_sesion: 'EN_CURSO',
          meet_url: null,
        }),
      });
    });

    await page.goto('/terapeuta/sesion/espera/8810/panel');

    await expect(page).toHaveURL(/\/terapeuta\/sesion\/8810$/);
  });
});
