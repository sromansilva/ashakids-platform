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
];

test.describe('TerapeutaPacientes accent-insensitive search', () => {
  test('buscar Lucia encuentra a Lucía Antícona', async ({ page }) => {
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

      if (path.includes('/citas') || path.includes('/sesiones')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'X-Total-Count': '0' },
          body: JSON.stringify([]),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], data: [] }),
      });
    });

    await page.goto('/terapeuta/pacientes');

    const searchInput = page.getByRole('textbox', { name: 'Buscar paciente por nombre' });
    await expect(searchInput).toBeVisible();
    await expect(page.getByText('Lucía Antícona')).toBeVisible();

    await searchInput.fill('Lucia');
    await expect(page.getByText('Lucía Antícona')).toBeVisible();
  });
});
