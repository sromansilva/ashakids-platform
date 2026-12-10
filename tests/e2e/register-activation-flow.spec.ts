import { expect, test } from '@playwright/test';

const SYNTHETIC_PASSWORD = 'ClaveSinteticaSegura2026!';

test.describe('PUB-06: Flujo de activación pública y verificación de token', () => {
  test('PUB-06 (/register/verify) muestra guía de verificación y navega sin llamadas API', async ({ page }) => {
    const apiRequests: string[] = [];

    await page.route('**/api/v1/**', async (route) => {
      apiRequests.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'No autenticado' }),
      });
    });

    await page.goto('/register/verify?token=token-sintetico-ignorado');
    await expect(page.getByRole('heading', { name: 'Verificación de correo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cómo continuar' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pedir ayuda por WhatsApp' })).toBeVisible();

    // No abrir enlaces externos; validar navegación interna segura
    await page.getByRole('button', { name: 'Ir al inicio de sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/register/verify');
    await page.getByRole('button', { name: 'Volver al inicio', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    expect(apiRequests.filter((req) => req.startsWith('POST '))).toEqual([]);
  });

  test('token válido en /crear-contrasena completa activación con API simulada local', async ({ page }) => {
    const postRequests: Array<{ pathname: string; body: Record<string, unknown> }> = [];

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      expect(['localhost', '127.0.0.1']).toContain(url.hostname);

      if (req.method() === 'POST' && url.pathname === '/api/v1/auth/create-password') {
        const body = req.postDataJSON() as Record<string, unknown>;
        postRequests.push({ pathname: url.pathname, body });
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, message: 'Contraseña creada con éxito.' }),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'No autenticado' }),
      });
    });

    await page.goto('/crear-contrasena?token=token-valido-sintetico');
    await expect(page.getByRole('heading', { name: 'Crea tu contraseña' })).toBeVisible();

    await page.locator('input[type="password"]').nth(0).fill(SYNTHETIC_PASSWORD);
    await page.locator('input[type="password"]').nth(1).fill(SYNTHETIC_PASSWORD);
    await page.getByRole('button', { name: 'Crear mi contraseña', exact: true }).click();

    await expect(page.getByRole('heading', { name: '¡Contraseña Creada!' })).toBeVisible();
    await expect(page.getByText('Contraseña creada con éxito.')).toBeVisible();

    expect(postRequests).toHaveLength(1);
    expect(postRequests[0].pathname).toBe('/api/v1/auth/create-password');
    expect(postRequests[0].body.token).toBe('token-valido-sintetico');
  });

  test('token vencido muestra error y permite reenviar activación de forma sintética', async ({ page }) => {
    const postRequests: string[] = [];

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      expect(['localhost', '127.0.0.1']).toContain(url.hostname);

      if (req.method() === 'POST' && url.pathname === '/api/v1/auth/create-password') {
        postRequests.push(url.pathname);
        await route.fulfill({
          status: 410,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'El enlace de activación ha vencido. Solicita uno nuevo.' }),
        });
        return;
      }

      if (req.method() === 'POST' && url.pathname === '/api/v1/auth/resend-activation') {
        postRequests.push(url.pathname);
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, message: 'Si está pendiente, recibirás un enlace en tu correo.' }),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'No autenticado' }),
      });
    });

    await page.goto('/crear-contrasena?token=token-vencido-sintetico');
    await page.locator('input[type="password"]').nth(0).fill(SYNTHETIC_PASSWORD);
    await page.locator('input[type="password"]').nth(1).fill(SYNTHETIC_PASSWORD);
    await page.getByRole('button', { name: 'Crear mi contraseña', exact: true }).click();

    await expect(page.getByRole('alert')).toContainText('El enlace de activación ha vencido. Solicita uno nuevo.');

    await page.getByPlaceholder(/código/i).fill('FAM-SINTETICO-01');
    await page.getByRole('button', { name: 'Reenviar activación' }).click();

    await expect(page.getByText('Si está pendiente, recibirás un enlace en tu correo.')).toBeVisible();
    expect(postRequests).toEqual(['/api/v1/auth/create-password', '/api/v1/auth/resend-activation']);
  });

  test('token reutilizado muestra error sintético sin modificar estado real', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      expect(['localhost', '127.0.0.1']).toContain(url.hostname);

      if (req.method() === 'POST' && url.pathname === '/api/v1/auth/create-password') {
        await route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Este enlace de activación ya fue utilizado.' }),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'No autenticado' }),
      });
    });

    await page.goto('/crear-contrasena?token=token-reutilizado-sintetico');
    await page.locator('input[type="password"]').nth(0).fill(SYNTHETIC_PASSWORD);
    await page.locator('input[type="password"]').nth(1).fill(SYNTHETIC_PASSWORD);
    await page.getByRole('button', { name: 'Crear mi contraseña', exact: true }).click();

    await expect(page.getByRole('alert')).toContainText('Este enlace de activación ya fue utilizado.');
  });
});
