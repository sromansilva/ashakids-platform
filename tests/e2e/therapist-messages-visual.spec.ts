import { expect, test, type Locator, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-360x800', width: 360, height: 800 },
  { name: '768x900', width: 768, height: 900 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return {
    status,
    contentType: 'application/json',
    headers,
    body: JSON.stringify(body),
  };
}

const therapistUser = {
  id_usuario: 21,
  codigo_usuario: 'qa-terapeuta',
  email: 'terapeuta@example.test',
  nombres: 'Dra. Valeria',
  apellidos: 'Paredes',
  rol: 'TERAPEUTA',
  roles: ['TERAPEUTA'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const sampleContacts: unknown[] = [];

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
  ultima_actividad: '2026-12-06T10:15:00.000Z',
  ultimo_mensaje: 'Revisamos los ejercicios de articulación de esta semana.',
};

const sampleConversations = {
  items: [
    {
      id_conversacion: 10,
      id_tutor: 1,
      id_terapeuta: 2,
      id_usuario_tutor: 3,
      id_usuario_terapeuta: 21,
      tutor_nombre: 'Sofía Mendoza',
      terapeuta_nombre: 'Dra. Valeria Paredes',
      estado: 'ACTIVA',
      ultima_actividad: '2026-12-06T10:15:00.000Z',
      puede_enviar: true,
      ultimo_mensaje: 'Revisamos los ejercicios de articulación de esta semana.',
    },
  ],
  next_before_id: null,
};

const sampleMessages = {
  items: [
    {
      id_mensaje: 1,
      id_conversacion: 10,
      id_usuario_emisor: 3,
      texto_mensaje: 'Buenos días doctora, Mateo practicó las sílabas con /r/ ayer.',
      fecha_envio: '2026-12-06T09:50:00.000Z',
      adjuntos: [],
    },
    {
      id_mensaje: 2,
      id_conversacion: 10,
      id_usuario_emisor: 21,
      texto_mensaje: '¡Excelente! Revisamos los ejercicios de articulación de esta semana.',
      fecha_envio: '2026-12-06T10:15:00.000Z',
      adjuntos: [],
    },
  ],
  next_before_id: null,
};

async function assertReachableControl(locator: Locator, viewportWidth: number, viewportHeight: number) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(0);
  expect(box!.height).toBeGreaterThan(0);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewportHeight + 1);
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > doc.clientWidth;
  });
  expect(overflow).toBe(false);
}

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

test.describe('Therapist messages visual audit (mobile-360x800, 768x900 & 1440x900)', () => {
  for (const vp of VIEWPORTS) {
    test(`renders /terapeuta/mensajes cleanly at ${vp.name} with zero writes`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      let writeRequestCount = 0;

      await page.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());

        if (!LOOPBACK_HOSTS.has(url.hostname)) {
          await route.abort();
          return;
        }

        if (!url.pathname.startsWith('/api/')) {
          await route.continue();
          return;
        }

        const method = request.method().toUpperCase();
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
          writeRequestCount += 1;
          await route.fulfill(jsonResponse({ detail: 'Read-only visual audit' }, 405));
          return;
        }

        if (!['GET', 'HEAD'].includes(method)) {
          await route.abort();
          return;
        }

        const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

        if (apiPath === '/auth/me') {
          await route.fulfill(jsonResponse(therapistUser));
          return;
        }

        if (apiPath === '/conversaciones/contactos') {
          await route.fulfill(
            jsonResponse(sampleContacts, 200, {
              'X-Total-Count': String(sampleContacts.length),
            }),
          );
          return;
        }

        if (apiPath === '/conversaciones') {
          await route.fulfill(jsonResponse(sampleConversations));
          return;
        }

        if (apiPath === '/conversaciones/10') {
          await route.fulfill(jsonResponse(sampleConversationDetail));
          return;
        }

        if (apiPath === '/conversaciones/10/mensajes') {
          await route.fulfill(jsonResponse(sampleMessages));
          return;
        }

        if (apiPath === '/comunicacion/mensajes/no-leidos') {
          await route.fulfill(jsonResponse({ unread: 0 }));
          return;
        }

        await route.fulfill(jsonResponse([]));
      });

      await page.goto('/terapeuta/mensajes', { waitUntil: 'domcontentloaded' });

      const contactCard = page.locator('.messages-contact-card').first();
      await expect(contactCard).toBeVisible();
      await assertNoHorizontalOverflow(page);

      // 1. Initial empty/welcome state before selecting a conversation
      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-mensajes-empty-${vp.name}.png`),
        fullPage: false,
      });

      // 2. Select family conversation
      await contactCard.click();

      const threadHeading = page.locator('.message-thread-heading');
      await expect(threadHeading).toBeVisible();
      const threadTitle = threadHeading.getByRole('heading', { name: 'Sofía Mendoza' });
      await expect(threadTitle).toBeVisible();

      if (vp.width < 1024) {
        const titleBox = await threadTitle.boundingBox();
        expect(titleBox).not.toBeNull();
        expect(titleBox!.width).toBeGreaterThanOrEqual(100);
        expect(titleBox!.height).toBeLessThanOrEqual(60);

        const personBox = await threadHeading.locator('.message-thread-person').boundingBox();
        const actionsBox = await threadHeading.locator('.message-thread-actions').boundingBox();
        expect(personBox).not.toBeNull();
        expect(actionsBox).not.toBeNull();
        expect(boxesOverlap(personBox!, actionsBox!)).toBe(false);

        const detailsBtn = threadHeading.getByRole('button', { name: 'Detalles' });
        const refreshBtn = threadHeading.getByRole('button', { name: 'Actualizar' });
        for (const btn of [detailsBtn, refreshBtn]) {
          await assertReachableControl(btn, vp.width, vp.height);
          const btnBox = await btn.boundingBox();
          expect(btnBox!.width).toBeGreaterThanOrEqual(44);
          expect(btnBox!.height).toBeGreaterThanOrEqual(44);
        }
      }

      const history = page.locator('.message-history');
      await expect(history).toBeVisible();
      if (vp.width < 1024) {
        const historyBox = await history.boundingBox();
        expect(historyBox).not.toBeNull();
        expect(historyBox!.height).toBeGreaterThanOrEqual(120);
        expect(historyBox!.width).toBeGreaterThanOrEqual(200);
      }
      await expect(history.getByText('Buenos días doctora, Mateo practicó las sílabas con /r/ ayer.')).toBeVisible();
      await expect(history.getByText('¡Excelente! Revisamos los ejercicios de articulación de esta semana.')).toBeVisible();

      const composer = page.locator('.message-composer');
      const composerInput = page.locator('.message-composer-input');
      const sendBtn = composer.locator('button[type="submit"]');
      const emojiBtn = page.getByRole('button', { name: 'Insertar emoji' });
      const attachBtn = page.getByRole('button', { name: 'Adjuntar archivo' });

      await assertReachableControl(composerInput, vp.width, vp.height);
      await assertReachableControl(emojiBtn, vp.width, vp.height);
      await assertReachableControl(attachBtn, vp.width, vp.height);
      await assertReachableControl(sendBtn, vp.width, vp.height);

      // Touch targets >= 44px
      for (const control of [emojiBtn, attachBtn, sendBtn]) {
        const box = await control.boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }

      // Textarea dimensions & placeholder visibility (no vertical clipping)
      const inputMetrics = await composerInput.evaluate((el) => {
        const ta = el as HTMLTextAreaElement;
        return {
          clientHeight: ta.clientHeight,
          scrollHeight: ta.scrollHeight,
          height: ta.getBoundingClientRect().height,
        };
      });
      expect(inputMetrics.height).toBeGreaterThanOrEqual(44);
      if (vp.width < 1024) {
        expect(inputMetrics.height).toBeGreaterThanOrEqual(60);
      }
      expect(inputMetrics.scrollHeight).toBeLessThanOrEqual(inputMetrics.clientHeight + 2);

      // Non-overlap between Ashi dock and composer region / sidebar nav controls
      const dock = page.locator('.landing-assistant-dock');
      if (await dock.isVisible()) {
        const dockBox = await dock.boundingBox();
        const composerBox = await composer.boundingBox();
        expect(dockBox).not.toBeNull();
        expect(composerBox).not.toBeNull();
        expect(boxesOverlap(dockBox!, composerBox!)).toBe(false);

        const navControls = page.locator('aside nav a, aside nav button');
        const navCount = await navControls.count();
        for (let i = 0; i < navCount; i += 1) {
          const navItem = navControls.nth(i);
          if (await navItem.isVisible()) {
            const navBox = await navItem.boundingBox();
            if (navBox) {
              expect(boxesOverlap(dockBox!, navBox)).toBe(false);
            }
          }
        }
      }

      // Blank send must be disabled
      await expect(composerInput).toHaveValue('');
      await expect(sendBtn).toBeDisabled();

      await assertNoHorizontalOverflow(page);

      // 3. Selected family conversation screenshot
      await page.screenshot({
        path: testInfo.outputPath(`terapeuta-mensajes-selected-${vp.name}.png`),
        fullPage: false,
      });

      // 4. Open and close emoji dialog without sending
      await emojiBtn.click();
      const emojiDialog = page.locator('[role="dialog"]').first();
      await expect(emojiDialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(emojiDialog).toBeHidden();

      // 5. Open and close attachment dialog without uploading/sending
      await attachBtn.click();
      const attachDialog = page.locator('[role="dialog"]').first();
      await expect(attachDialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(attachDialog).toBeHidden();

      // 6. Synthetic attachment selection and removal without sending/uploading
      await page.locator('input[type="file"]').first().setInputFiles({
        name: 'ejercicio-casa.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('contenido de prueba'),
      });
      const removeFileBtn = page.getByRole('button', { name: 'Quitar archivo' });
      await expect(removeFileBtn).toBeVisible();
      const removeFileBox = await removeFileBtn.boundingBox();
      expect(removeFileBox).not.toBeNull();
      expect(removeFileBox!.width).toBeGreaterThanOrEqual(44);
      expect(removeFileBox!.height).toBeGreaterThanOrEqual(44);
      if (vp.name === '768x900') {
        await page.screenshot({
          path: testInfo.outputPath(`terapeuta-mensajes-attachment-pill-${vp.name}.png`),
          fullPage: false,
        });
      }
      await removeFileBtn.click();
      await expect(removeFileBtn).toBeHidden();

      await assertNoHorizontalOverflow(page);
      expect(writeRequestCount).toBe(0);
    });
  }
});
