import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const OUTPUT_DIR = path.join(
  repoRoot,
  'frontend',
  'output',
  'playwright',
  'messages-padre',
);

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
  items: Array.from({ length: 12 }, (_, index) => ({
    id_mensaje: index + 1,
    id_conversacion: 10,
    id_usuario_emisor: index % 2 === 0 ? 21 : 3,
    texto_mensaje: `Mensaje de seguimiento #${index + 1} para auditoría visual de mensajería familiar.`,
    fecha_envio: `2026-12-06T10:${String(index).padStart(2, '0')}:00.000Z`,
    adjuntos: [],
  })),
  next_before_id: null,
};

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`auditoría visual de /padre/mensajes en ${viewport.label}`, async ({ page }) => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    let writeRequestsCount = 0;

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

      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        writeRequestsCount += 1;
        await route.fulfill({
          status: 405,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Method Not Allowed in visual audit' }),
        });
        return;
      }

      const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

      if (apiPath === '/auth/me') {
        await route.fulfill({ json: parentUser });
        return;
      }

      if (apiPath === '/conversaciones/contactos' || apiPath === '/contactos') {
        await route.fulfill({
          status: 200,
          headers: {
            'X-Total-Count': String(sampleContacts.length),
          },
          json: sampleContacts,
        });
        return;
      }

      if (apiPath === '/conversaciones') {
        await route.fulfill({ json: sampleConversations });
        return;
      }

      if (apiPath === '/conversaciones/10') {
        await route.fulfill({ json: sampleConversationDetail });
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

    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${viewport.label}-list.png`),
      fullPage: false,
    });

    await contactCard.click();

    await expect(
      page.locator('.message-thread-heading').getByText('Dra. Valeria Paredes'),
    ).toBeVisible();

    const history = page.locator('.message-history');
    const composer = page.locator('.message-composer');
    await expect(history).toBeVisible();
    if (viewport.label === 'mobile-360x800') {
      const historyBox = await history.boundingBox();
      expect(historyBox).not.toBeNull();
      expect(historyBox!.height).toBeGreaterThanOrEqual(140);
      expect(historyBox!.height).toBeLessThanOrEqual(180);

      for (const notice of [
        composer.getByText('Hasta 10 MB · JPG, PNG, PDF, audio o video'),
        composer.getByText('Los mensajes y adjuntos se eliminan tras 30 días.'),
      ]) {
        await expect(notice).toBeVisible();
        const noticeBox = await notice.boundingBox();
        expect(noticeBox).not.toBeNull();
        expect(noticeBox!.y).toBeGreaterThanOrEqual(0);
        expect(noticeBox!.y + noticeBox!.height).toBeLessThanOrEqual(viewport.height + 1);
      }
    }
    await expect(
      history.getByText('Mensaje de seguimiento #1 para auditoría visual de mensajería familiar.'),
    ).toBeVisible();

    const composerInput = page.locator('.message-composer-input');
    const emojiButton = page.getByRole('button', { name: 'Insertar emoji' });
    const attachButton = page.getByRole('button', { name: 'Adjuntar archivo' });
    const sendButton = page.locator('.message-composer-send');

    await expect(composer).toBeVisible();
    await expect(composerInput).toBeVisible();
    await expect(composerInput).toBeEnabled();
    await expect(emojiButton).toBeVisible();
    await expect(emojiButton).toBeEnabled();
    await expect(attachButton).toBeVisible();
    await expect(attachButton).toBeEnabled();
    await expect(sendButton).toBeVisible();

    // Send button stays disabled for blank text
    await composerInput.fill('');
    await expect(sendButton).toBeDisabled();
    await composerInput.fill('   ');
    await expect(sendButton).toBeDisabled();
    await composerInput.fill('');

    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${viewport.label}-conversation.png`),
      fullPage: false,
    });

    // Emoji picker opens and closes without sending
    await emojiButton.click();
    await expect(emojiButton).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    if ((await emojiButton.getAttribute('aria-expanded')) === 'true') {
      await emojiButton.click();
    }
    await expect(emojiButton).toHaveAttribute('aria-expanded', 'false');

    // Attachment dialog opens and closes without uploading
    await attachButton.click();
    await expect(attachButton).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    if ((await attachButton.getAttribute('aria-expanded')) === 'true') {
      const closeDialogBtn = page
        .getByRole('dialog')
        .getByRole('button', { name: /cerrar|cancelar/i })
        .first();
      if (await closeDialogBtn.isVisible()) {
        await closeDialogBtn.click();
      } else {
        await attachButton.click();
      }
    }
    await expect(attachButton).toHaveAttribute('aria-expanded', 'false');

    // No horizontal overflow
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Interactive controls remain reachable within viewport bounds
    for (const control of [composerInput, emojiButton, attachButton, sendButton]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box?.width ?? 0).toBeGreaterThan(0);
      expect(box?.height ?? 0).toBeGreaterThan(0);
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport.width + 1);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewport.height + 1);
    }

    // Tool targets meet minimum 44x44 touch target
    for (const toolControl of [emojiButton, attachButton, sendButton]) {
      const box = await toolControl.boundingBox();
      expect(box).not.toBeNull();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    // Synthetic attachment selection and removal without sending/uploading
    await page.locator('input[type="file"]').first().setInputFiles({
      name: 'ejercicio-casa.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('contenido de prueba'),
    });
    const removeFileButton = page.getByRole('button', { name: 'Quitar archivo' });
    await expect(removeFileButton).toBeVisible();
    const removeFileBox = await removeFileButton.boundingBox();
    expect(removeFileBox).not.toBeNull();
    expect(removeFileBox!.width).toBeGreaterThanOrEqual(44);
    expect(removeFileBox!.height).toBeGreaterThanOrEqual(44);
    if (viewport.label === 'mobile-360x800') {
      await page.screenshot({
        path: path.join(OUTPUT_DIR, `${viewport.label}-attachment-pill.png`),
        fullPage: false,
      });
    }
    await removeFileButton.click();
    await expect(removeFileButton).toBeHidden();

    expect(writeRequestsCount).toBe(0);
  });
}
