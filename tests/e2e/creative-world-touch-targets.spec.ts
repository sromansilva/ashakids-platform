import { expect, test, type Page } from '@playwright/test';

const TARGETS = ['Tocar Orejas', 'Tocar Ojos', 'Tocar Nariz', 'Tocar Boca'] as const;
const ROUND_ORDER = ['Tocar Ojos', 'Tocar Nariz', 'Tocar Orejas', 'Tocar Boca'] as const;

type Box = { x: number; y: number; width: number; height: number };

function jsonResponse(body: unknown, status = 200) {
  return {
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  };
}

function rectsIntersect(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

const padreUserFixture = {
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

const childFixture = {
  id_paciente: 501,
  id_padre: 3,
  nombres_paciente: 'Mateo',
  apellidos_paciente: 'Mendoza',
  fecha_nacimiento: '2020-05-10',
  edad: 6,
  activo: true,
  avatar: 'ashi',
};

const gameProgressFixture = {
  id_paciente: 501,
  version: '1.0.0',
  experiencia: 40,
  nivel: 1,
  intentos_totales: 0,
  experiencia_siguiente_nivel: 100,
  medallas: [],
  mundos: [
    {
      id: 'OROFACIAL',
      version: '1.0.0',
      name: 'Orofacial',
      description: 'Juegos de motricidad orofacial',
      asignado: true,
      recomendado_esta_semana: true,
      completados: [],
      intentos: 0,
      medalla: false,
      levels: [
        {
          number: 1,
          title: 'Nivel 1: Detectives de la carita',
          prompt: 'Toca la parte indicada',
          choices: ['Ojos', 'Nariz', 'Orejas', 'Boca'],
          sequence: false,
        },
      ],
    },
  ],
};

async function setupSyntheticPadreApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path.endsWith('/auth/me')) {
      await route.fulfill(jsonResponse(padreUserFixture));
      return;
    }

    if (path.endsWith('/pacientes')) {
      await route.fulfill(jsonResponse([childFixture]));
      return;
    }

    if (path.endsWith('/pacientes/501/juegos')) {
      await route.fulfill(jsonResponse(gameProgressFixture));
      return;
    }

    if (path.includes('/pacientes/501/juegos/OROFACIAL/') && route.request().method() === 'POST') {
      await route.fulfill(jsonResponse({ ok: true, xp_ganado: 10 }));
      return;
    }

    if (path.includes('/notificaciones') || path.includes('/mensajes')) {
      await route.fulfill(jsonResponse([]));
      return;
    }

    await route.fulfill(jsonResponse({}));
  });
}

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`Detectives de la carita touch targets (${viewport.width}x${viewport.height})`, () => {
    test.use({ viewport });

    test('áreas transparentes >= 44x44 CSS px, sin intersección y secuencia completa de rondas', async ({ page }) => {
      await setupSyntheticPadreApi(page);
      await page.goto('/mundo-asha?world=OROFACIAL');

      await page.getByRole('button', { name: /Jugar Detectives de la carita/i }).click();
      await page.getByRole('button', { name: /¡Vamos a jugar!/i }).click();

      const hitboxesByPart: Record<string, Box[]> = {};

      for (const label of TARGETS) {
        const btn = page.getByRole('button', { name: label });
        await expect(btn).toBeVisible();

        const rects = btn.locator('rect[fill="transparent"]');
        const count = await rects.count();
        expect(count, `${label} debe tener rectángulos transparentes`).toBe(
          label === 'Tocar Orejas' ? 2 : 1
        );

        const boxes: Box[] = [];
        for (let i = 0; i < count; i++) {
          const box = await rects.nth(i).boundingBox();
          expect(box, `Bounding box faltante para ${label} rect #${i}`).not.toBeNull();
          expect(box!.width, `${label} rect #${i} width >= 44`).toBeGreaterThanOrEqual(44);
          expect(box!.height, `${label} rect #${i} height >= 44`).toBeGreaterThanOrEqual(44);
          boxes.push(box!);
        }
        hitboxesByPart[label] = boxes;
      }

      for (let i = 0; i < TARGETS.length; i++) {
        for (let j = i + 1; j < TARGETS.length; j++) {
          const partA = TARGETS[i];
          const partB = TARGETS[j];
          for (const boxA of hitboxesByPart[partA]) {
            for (const boxB of hitboxesByPart[partB]) {
              expect(
                rectsIntersect(boxA, boxB),
                `Los hitboxes de ${partA} y ${partB} no deben intersectarse`
              ).toBe(false);
            }
          }
        }
      }

      // Ronda 1: Ojos (teclado Enter)
      await page.getByRole('button', { name: ROUND_ORDER[0] }).focus();
      await page.keyboard.press('Enter');
      await expect(page.getByText('¡Muy bien! Encontraste la respuesta.')).toBeVisible();
      await page.getByRole('button', { name: /Siguiente/i }).click();

      // Ronda 2: Nariz (clic en el rect transparente concreto)
      await page.getByRole('button', { name: ROUND_ORDER[1] }).locator('rect[fill="transparent"]').first().click();
      await expect(page.getByText('¡Muy bien! Encontraste la respuesta.')).toBeVisible();
      await page.getByRole('button', { name: /Siguiente/i }).click();

      // Ronda 3: Orejas (teclado Space)
      await page.getByRole('button', { name: ROUND_ORDER[2] }).focus();
      await page.keyboard.press('Space');
      await expect(page.getByText('¡Muy bien! Encontraste la respuesta.')).toBeVisible();
      await page.getByRole('button', { name: /Siguiente/i }).click();

      // Ronda 4: Boca (clic en el rect transparente concreto)
      await page.getByRole('button', { name: ROUND_ORDER[3] }).locator('rect[fill="transparent"]').first().click();
      await expect(page.getByText('¡Muy bien! Encontraste la respuesta.')).toBeVisible();
    });
  });
}
