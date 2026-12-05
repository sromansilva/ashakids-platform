import { expect, test } from '@playwright/test';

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

test('la navegación familiar expone las secciones secundarias en móvil y mantiene activo el destino', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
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

    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');
    if (apiPath === '/auth/me') {
      await route.fulfill({ json: parentUser });
      return;
    }
    if (apiPath === '/conversaciones') {
      await route.fulfill({ json: { items: [], next_before_id: null } });
      return;
    }
    await route.fulfill({ json: [] });
  });

  await page.goto('/padre/mensajes', { waitUntil: 'domcontentloaded' });
  const trigger = page.getByRole('button', { name: /Más opciones de navegación familiar/ });
  await expect(trigger).toBeVisible();
  const box = await trigger.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  await trigger.click();
  const menu = page.getByRole('navigation', { name: 'Navegación móvil familiar' });
  await expect(menu).toBeVisible();
  const links = ['Para mi familia', 'Agenda y citas', 'Mensajes', 'Terapeutas', 'Reportes', 'Configuración', 'Mis incidencias'];
  for (const label of links) await expect(menu.getByRole('button', { name: label })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Mensajes' })).toHaveAttribute('aria-current', 'page');

  await menu.getByRole('button', { name: 'Terapeutas' }).click();
  await expect(page).toHaveURL(/\/padre\/psicologos$/);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toHaveAttribute('aria-label', /sección actual: Terapeutas/);
  await expect(page.locator('body')).not.toContainText('No pudimos cargar esta pantalla');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
