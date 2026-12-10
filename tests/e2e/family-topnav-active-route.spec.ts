import { expect, test, type Page } from '@playwright/test';

const parentUser = {
  id_usuario: 3,
  codigo_usuario: 'qa-padre',
  email: 'padre@example.test',
  nombres: 'Sofía',
  apellidos: 'Mendoza',
  rol: 'PADRE',
  roles: ['PADRE'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const samplePatients = [
  {
    id_paciente: 11,
    nombres_paciente: 'Mateo',
    apellidos_paciente: 'Mendoza',
    avatar_nombre: 'ashi-hero-v1',
  },
];

async function setupSyntheticRoutes(page: Page) {
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)) {
      await route.abort();
      return;
    }
    if (!url.pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
      await route.fulfill({ status: 405, json: { message: 'Method Not Allowed' } });
      return;
    }

    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');
    if (apiPath === '/auth/me') {
      await route.fulfill({ json: parentUser });
      return;
    }
    if (apiPath === '/pacientes') {
      await route.fulfill({ json: samplePatients });
      return;
    }
    if (apiPath === '/conversaciones') {
      await route.fulfill({ json: { items: [], next_before_id: null } });
      return;
    }
    await route.fulfill({ json: [] });
  });
}

async function expectActivePill(page: Page, activeLabel: 'Mi Mundo' | 'Mi Camino ASHA' | 'Para mi familia') {
  const labels: Array<'Mi Mundo' | 'Mi Camino ASHA' | 'Para mi familia'> = [
    'Mi Mundo',
    'Mi Camino ASHA',
    'Para mi familia',
  ];

  for (const label of labels) {
    const btn = page.getByRole('button', { name: `Ir a ${label}` });
    await expect(btn).toBeVisible();
    if (label === activeLabel) {
      await expect(btn).toHaveAttribute('aria-current', 'page');
      await expect(btn).toHaveClass(/ftn-nav-btn--active/);
    } else {
      await expect(btn).not.toHaveAttribute('aria-current', 'page');
      await expect(btn).not.toHaveClass(/ftn-nav-btn--active/);
    }
  }
}

for (const viewport of [
  { width: 360, height: 800 },
  { width: 1440, height: 900 },
]) {
  test(`FamilyTopNav activa Mi Camino ASHA en /padre/recorrido y /padre/seguimiento, y Para mi familia en /padre/agenda (${viewport.width}x${viewport.height})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await setupSyntheticRoutes(page);

    await page.goto('/padre/recorrido', { waitUntil: 'domcontentloaded' });
    await expectActivePill(page, 'Mi Camino ASHA');

    await page.goto('/padre/seguimiento', { waitUntil: 'domcontentloaded' });
    await expectActivePill(page, 'Mi Camino ASHA');

    await page.goto('/padre/agenda', { waitUntil: 'domcontentloaded' });
    await expectActivePill(page, 'Para mi familia');
  });
}
