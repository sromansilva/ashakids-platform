import { expect, test } from '@playwright/test';

test('un enlace de recuperación vencido conduce al flujo de recuperación sin reenviar activación', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/api/v1/**', async (route) => {
    apiRequests.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'No autenticado' }) });
  });

  await page.goto('/crear-contrasena?token=token-sintetico');
  await expect(page.getByRole('heading', { name: 'Crea tu contraseña' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reenviar activación' })).toBeVisible();

  await page.getByRole('link', { name: 'Solicitar enlace de recuperación' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByRole('heading', { name: '¿Olvidaste tu contraseña?' })).toBeVisible();

  expect(apiRequests.filter((request) => request.startsWith('POST '))).toEqual([]);
});
