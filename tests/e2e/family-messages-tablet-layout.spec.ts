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

const sampleConversationDetail = {
  id_conversacion: 10,
  id_tutor: 1,
  id_terapeuta: 2,
  id_usuario_tutor: 3,
  id_usuario_terapeuta: 21,
  tutor_nombre: 'Sofía Mendoza',
  terapeuta_nombre: 'Dra. Valeria Paredes',
  estado: 'ACTIVA',
  puede_enviar: true,
  ultima_actividad: '2026-12-06T10:00:00.000Z',
  ultimo_mensaje: 'Revisamos los ejercicios de esta semana.',
};

const sampleConversations = {
  items: [
    {
      id_conversacion: 10,
      id_usuario_tutor: 3,
      id_usuario_terapeuta: 21,
      tutor_nombre: 'Sofía Mendoza',
      terapeuta_nombre: 'Dra. Valeria Paredes',
      estado: 'ACTIVA',
      ultima_actividad: '2026-12-06T10:00:00.000Z',
      puede_enviar: true,
      ultimo_mensaje: 'Revisamos los ejercicios de esta semana.',
    },
  ],
  next_before_id: null,
};

const sampleMessages = {
  items: Array.from({ length: 20 }, (_, index) => ({
    id_mensaje: index + 1,
    id_conversacion: 10,
    id_usuario_emisor: index % 2 === 0 ? 21 : 3,
    texto_mensaje: `Mensaje de seguimiento #${index + 1} para verificar el scroll interno del historial en tableta.`,
    fecha_envio: `2026-12-06T10:${String(index).padStart(2, '0')}:00.000Z`,
    adjuntos: [],
  })),
  next_before_id: null,
};

test('en tableta (768x900) /padre/mensajes reserva el compositor completo y mantiene scroll interno en el historial', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 768, height: 900 });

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
    if (!['GET', 'HEAD'].includes(request.method())) {
      await route.abort();
      return;
    }

    if (url.pathname === '/api/v1/conversaciones/10') {
      await route.fulfill({ json: sampleConversationDetail });
      return;
    }

    const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');
    if (apiPath === '/auth/me') {
      await route.fulfill({ json: parentUser });
      return;
    }
    if (apiPath === '/conversaciones') {
      await route.fulfill({ json: sampleConversations });
      return;
    }
    if (apiPath === '/conversaciones/10/mensajes') {
      await route.fulfill({ json: sampleMessages });
      return;
    }
    await route.fulfill({ json: [] });
  });

  await page.goto('/padre/mensajes', { waitUntil: 'domcontentloaded' });

  const contactCard = page.locator('.messages-contact-card').first();
  await expect(contactCard).toBeVisible();
  await contactCard.click();

  const composer = page.locator('.message-composer');
  const composerInput = page.locator('.message-composer-input');
  const composerMeta = page.locator('.message-composer-meta');
  const history = page.locator('.message-history');

  await expect(composer).toBeVisible();
  await expect(page.locator('.message-thread-heading').getByText('Asignación activa')).toBeVisible();
  await expect(composerInput).toBeVisible();
  await expect(composerInput).toBeEnabled();
  await expect(composerMeta).toBeVisible();

  const placeholder = await composerInput.getAttribute('placeholder');
  expect(placeholder?.trim().length).toBeGreaterThan(0);

  const metaText = (await composerMeta.innerText()).trim();
  expect(metaText.length).toBeGreaterThan(0);

  const inputBox = await composerInput.boundingBox();
  const metaBox = await composerMeta.boundingBox();
  expect(inputBox).not.toBeNull();
  expect(metaBox).not.toBeNull();
  expect((inputBox?.y ?? 0) + (inputBox?.height ?? 0)).toBeLessThanOrEqual(900);
  expect((metaBox?.y ?? 0) + (metaBox?.height ?? 0)).toBeLessThanOrEqual(900);

  const assistantDock = page.locator('.landing-assistant-dock');
  if (await assistantDock.isVisible()) {
    const dockBox = await assistantDock.boundingBox();
    expect(dockBox).not.toBeNull();
    if (dockBox && metaBox) {
      const tolerancePx = 2;
      const overlapX =
        Math.min(dockBox.x + dockBox.width, metaBox.x + metaBox.width) -
        Math.max(dockBox.x, metaBox.x);
      const overlapY =
        Math.min(dockBox.y + dockBox.height, metaBox.y + metaBox.height) -
        Math.max(dockBox.y, metaBox.y);
      const intersects = overlapX > tolerancePx && overlapY > tolerancePx;
      expect(
        intersects,
        `El dock de Ashi (.landing-assistant-dock) intersecta .message-composer-meta (overlapX=${overlapX}px, overlapY=${overlapY}px, tolerancia=${tolerancePx}px)`,
      ).toBe(false);
    }
  }

  // Historial con scroll interno sin mover el compositor fuera de pantalla
  const historyScrollMetrics = await history.evaluate((el) => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(historyScrollMetrics.scrollHeight).toBeGreaterThan(historyScrollMetrics.clientHeight);

  const composerBeforeScroll = await composer.boundingBox();
  await history.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const composerAfterScroll = await composer.boundingBox();
  expect(composerAfterScroll?.y).toBeCloseTo(composerBeforeScroll?.y ?? 0, 1);
  expect((composerAfterScroll?.y ?? 0) + (composerAfterScroll?.height ?? 0)).toBeLessThanOrEqual(900);

  // Sin overflow horizontal
  const noHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(noHorizontalOverflow).toBe(true);

  // Borde/foco único en el compositor (input sin outline/box-shadow propio)
  await composerInput.focus();
  const inputFocusStyles = await composerInput.evaluate((el) => {
    const styles = window.getComputedStyle(el);
    return {
      outlineStyle: styles.outlineStyle,
      outlineWidth: styles.outlineWidth,
      boxShadow: styles.boxShadow,
    };
  });
  expect(inputFocusStyles.outlineWidth === '0px' || inputFocusStyles.outlineStyle === 'none').toBe(true);
  expect(inputFocusStyles.boxShadow).toBe('none');

  await page.screenshot({
    path: testInfo.outputPath('family-messages-tablet-768x900.png'),
  });
});
