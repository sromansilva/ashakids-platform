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

function currentMondayIso(): string {
  const now = new Date();
  const dow = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

test.describe('TerapeutaAgenda mobile responsive', () => {
  test('muestra 6 días operativos sin scroll horizontal a 360px y permite seleccionar día y abrir cita', async ({ page }) => {
    const mondayIso = currentMondayIso();
    const tuesdayIso = addDaysIso(mondayIso, 1);

    const syntheticAppointments = [
      {
        id_reserva: 501,
        fecha_hora_inicio: `${mondayIso}T09:00:00-05:00`,
        fecha_hora_fin: `${mondayIso}T09:45:00-05:00`,
        modalidad: 'PRESENCIAL',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Mateo Quispe',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
      {
        id_reserva: 502,
        fecha_hora_inicio: `${tuesdayIso}T11:00:00-05:00`,
        fecha_hora_fin: `${tuesdayIso}T11:45:00-05:00`,
        modalidad: 'VIRTUAL',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Valentina Rojas',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
    ];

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

      if (path.includes('/citas') || path.includes('/reservas')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(syntheticAppointments),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/terapeuta/agenda');

    const mobileWeek = page.getByTestId('agenda-mobile-week');
    await expect(mobileWeek).toBeVisible();

    // Sin scroll horizontal en 360px
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // 6 días operativos con área táctil >= 44px
    const dayButtons = mobileWeek.locator('button[aria-pressed]');
    await expect(dayButtons).toHaveCount(6);
    for (let i = 0; i < 6; i++) {
      const box = await dayButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Seleccionar lunes (índice 0) y verificar cita de Mateo Quispe con >= 44px
    await dayButtons.nth(0).click();
    const mateoCard = mobileWeek.getByRole('button', { name: /Mateo Quispe/i });
    await expect(mateoCard).toBeVisible();
    const cardBox = await mateoCard.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(cardBox!.height).toBeGreaterThanOrEqual(44);

    // Abrir detalle de la cita
    await mateoCard.click();
    await expect(page.getByText('Detalle de la atención')).toBeVisible();
    await page.keyboard.press('Escape');

    // Seleccionar miércoles (índice 2) y verificar estado vacío
    await dayButtons.nth(2).click();
    await expect(mobileWeek.getByText('Sin citas este día')).toBeVisible();
  });

  test('sin desbordamiento horizontal a 375px', async ({ page }) => {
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
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/terapeuta/agenda');

    await expect(page.getByTestId('agenda-mobile-week')).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
