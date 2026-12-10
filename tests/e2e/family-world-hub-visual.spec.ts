import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const OUTPUT_DIR = path.join(
  REPO_ROOT,
  'frontend',
  'output',
  'playwright',
  'family-world-hub',
);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const syntheticParent = {
  id_usuario: 913,
  codigo_usuario: 'familia-sintetica-913',
  email: 'familia.mundos@example.test',
  nombres: 'Valeria',
  apellidos: 'Prado',
  rol: 'PADRE',
  roles: ['PADRE'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const syntheticChildren = [
  {
    id_paciente: 7101,
    nombres_paciente: 'Mateo',
    apellidos_paciente: 'Prado',
    fecha_nacimiento: '2020-05-14',
    avatar_nombre: 'ashi',
    activo: true,
  },
  {
    id_paciente: 7202,
    nombres_paciente: 'Camila',
    apellidos_paciente: 'Prado',
    fecha_nacimiento: '2018-09-22',
    avatar_nombre: 'ashi',
    activo: true,
  },
];

type SyntheticWorld = {
  id: 'HABLA' | 'LENGUAJE' | 'FLUIDEZ' | 'VOZ' | 'OROFACIAL';
  name: string;
  description: string;
  asignado: boolean;
  recomendado_esta_semana: boolean;
  fonemas_recomendados?: string[];
  levels: Array<{
    number: number;
    title: string;
    prompt: string;
    choices: string[];
    sequence: string[];
  }>;
  completados: number[];
};

type SyntheticProgress = {
  id_paciente: number;
  version: string;
  experiencia: number;
  nivel: number;
  experiencia_siguiente_nivel: number;
  intentos_totales: number;
  mundos: SyntheticWorld[];
  medallas: Array<{ codigo: string; nombre: string; fecha: string }>;
};

function makeLevel(number: number) {
  return {
    number,
    title: `Nivel ${number}`,
    prompt: `Repite la palabra ${number}`,
    choices: ['sol', 'luna'],
    sequence: ['sol'],
  };
}

const syntheticProgressByChild: Record<number, SyntheticProgress> = {
  7101: {
    id_paciente: 7101,
    version: '1.0',
    experiencia: 140,
    nivel: 2,
    experiencia_siguiente_nivel: 200,
    intentos_totales: 5,
    mundos: [
      {
        id: 'HABLA',
        name: 'Mundo del Habla',
        description: 'Juegos de sonidos cotidianos.',
        asignado: true,
        recomendado_esta_semana: true,
        levels: [makeLevel(1), makeLevel(2), makeLevel(3)],
        completados: [1],
      },
      {
        id: 'LENGUAJE',
        name: 'Mundo del Lenguaje',
        description: 'Historias y palabras nuevas.',
        asignado: true,
        recomendado_esta_semana: false,
        levels: [makeLevel(1), makeLevel(2)],
        completados: [1, 2],
      },
      {
        id: 'FLUIDEZ',
        name: 'Mundo de la Fluidez',
        description: 'Ritmo suave al hablar.',
        asignado: true,
        recomendado_esta_semana: false,
        levels: [makeLevel(1), makeLevel(2), makeLevel(3)],
        completados: [1],
      },
      {
        id: 'VOZ',
        name: 'Mundo de la Voz',
        description: 'Respiración y tono tranquilo.',
        asignado: false,
        recomendado_esta_semana: false,
        levels: [makeLevel(1)],
        completados: [],
      },
      {
        id: 'OROFACIAL',
        name: 'Mundo Orofacial',
        description: 'Movimientos suaves de boca.',
        asignado: false,
        recomendado_esta_semana: false,
        levels: [makeLevel(1)],
        completados: [],
      },
    ],
    medallas: [
      {
        codigo: 'EXPLORADOR_1',
        nombre: 'Primera estrella',
        fecha: '2026-11-10T15:00:00.000Z',
      },
    ],
  },
  7202: {
    id_paciente: 7202,
    version: '1.0',
    experiencia: 320,
    nivel: 4,
    experiencia_siguiente_nivel: 400,
    intentos_totales: 11,
    mundos: [
      {
        id: 'LENGUAJE',
        name: 'Mundo del Lenguaje',
        description: 'Historias y palabras nuevas.',
        asignado: true,
        recomendado_esta_semana: true,
        levels: [makeLevel(1), makeLevel(2), makeLevel(3)],
        completados: [1, 2],
      },
      {
        id: 'VOZ',
        name: 'Mundo de la Voz',
        description: 'Respiración y tono tranquilo.',
        asignado: true,
        recomendado_esta_semana: false,
        levels: [makeLevel(1), makeLevel(2)],
        completados: [1],
      },
      {
        id: 'OROFACIAL',
        name: 'Mundo Orofacial',
        description: 'Movimientos suaves de boca.',
        asignado: true,
        recomendado_esta_semana: false,
        levels: [makeLevel(1), makeLevel(2)],
        completados: [],
      },
      {
        id: 'HABLA',
        name: 'Mundo del Habla',
        description: 'Juegos de sonidos cotidianos.',
        asignado: false,
        recomendado_esta_semana: false,
        levels: [makeLevel(1)],
        completados: [],
      },
      {
        id: 'FLUIDEZ',
        name: 'Mundo de la Fluidez',
        description: 'Ritmo suave al hablar.',
        asignado: false,
        recomendado_esta_semana: false,
        levels: [makeLevel(1)],
        completados: [],
      },
    ],
    medallas: [
      {
        codigo: 'EXPLORADOR_1',
        nombre: 'Primera estrella',
        fecha: '2026-11-05T15:00:00.000Z',
      },
      {
        codigo: 'CONSTANCIA_5',
        nombre: 'Cinco aventuras',
        fecha: '2026-11-18T15:00:00.000Z',
      },
    ],
  },
};

type GuardOptions = {
  children?: typeof syntheticChildren;
  failProgress?: boolean;
  emptyMedals?: boolean;
};

async function installWorldHubGuards(page: Page, options: GuardOptions = {}) {
  const externalRequests: string[] = [];
  const blockedMutations: string[] = [];
  const unexpectedGets: string[] = [];
  const requestedProgressIds: number[] = [];

  const childrenFixture = options.children ?? syntheticChildren;

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method().toUpperCase();

    if (!LOOPBACK_HOSTS.has(url.hostname.toLowerCase())) {
      externalRequests.push(`${method} ${request.url()}`);
      await route.abort();
      return;
    }

    const pathname = url.pathname;
    if (!pathname.startsWith('/api/')) {
      await route.continue();
      return;
    }

    const apiPath = pathname.replace(/^\/api\/v1/, '');

    if (method !== 'GET') {
      blockedMutations.push(`${method} ${pathname}`);
      await route.fulfill({
        status: 405,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Method Not Allowed in visual test' }),
      });
      return;
    }

    if (apiPath === '/auth/me') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(syntheticParent),
      });
      return;
    }

    if (apiPath === '/pacientes') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'X-Total-Count': String(childrenFixture.length),
        },
        body: JSON.stringify(childrenFixture),
      });
      return;
    }

    const progressMatch = apiPath.match(/^\/pacientes\/(\d+)\/juegos$/);
    if (progressMatch) {
      const id = Number(progressMatch[1]);
      requestedProgressIds.push(id);
      if (options.failProgress && requestedProgressIds.length === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Error simulado al cargar mundos' }),
        });
        return;
      }
      const data = syntheticProgressByChild[id] ?? syntheticProgressByChild[7101];
      const progress = options.emptyMedals ? { ...data, medallas: [] } : data;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(progress),
      });
      return;
    }

    if (apiPath === '/notificaciones') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ notificaciones: [], no_leidas: 0 }),
      });
      return;
    }

    if (apiPath === '/mensajes/no-leidos') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ total: 0 }),
      });
      return;
    }

    unexpectedGets.push(pathname);
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Not Found in visual test' }),
    });
  });

  return {
    externalRequests,
    blockedMutations,
    unexpectedGets,
    requestedProgressIds,
  };
}

async function waitForWorldMapBackground(page: Page): Promise<void> {
  const map = page.locator('.asha-world-map');
  await expect(map).toBeVisible();

  const backgroundImage = await map.evaluate((el) => {
    return window.getComputedStyle(el).backgroundImage;
  });

  const match = backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
  if (!match || !match[1] || !match[1].includes('asha-map-v70.webp')) {
    throw new Error(
      `Expected .asha-world-map CSS background-image to reference asha-map-v70.webp, got: ${backgroundImage}`,
    );
  }

  const imageUrl = match[1];
  await page.evaluate(async (url) => {
    const resolved = new URL(url, window.location.href);
    if (resolved.origin !== window.location.origin) {
      throw new Error(`Unexpected external background-image origin: ${resolved.origin}`);
    }

    const img = new Image();
    img.src = resolved.href;
    if (!img.complete) {
      await new Promise<void>((resolve, reject) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener(
          'error',
          () => reject(new Error(`Failed to load .asha-world-map background image: ${resolved.href}`)),
          { once: true },
        );
      });
    }
    if (img.naturalWidth === 0) {
      throw new Error(`Loaded .asha-world-map background image has naturalWidth === 0: ${resolved.href}`);
    }
    if (typeof img.decode === 'function') {
      await img.decode();
    }
  }, imageUrl);
}

test.describe('PAD-13 Mundo ASHA familiar / rewards hub visual & functional', () => {
  test.beforeAll(() => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  });

  for (const viewport of [
    { name: 'mobile-360', width: 360, height: 800 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'desktop-1440', width: 1440, height: 900 },
  ]) {
    test(`renders world hub cleanly on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      const guards = await installWorldHubGuards(page);

      await page.goto('/mundo-asha', { waitUntil: 'domcontentloaded' });

      await expect(
        page.getByRole('heading', { name: 'Mundo ASHA' }),
      ).toBeVisible();
      await expect(
        page.getByRole('heading', { name: 'Elige tu mundo, Mateo' }),
      ).toBeVisible();

      const worldList = page.getByRole('list', {
        name: 'Los cinco mundos de ASHA',
      });
      await expect(worldList.locator('li')).toHaveCount(5);

      const assignedBtn = page.getByRole('button', {
        name: /Abrir Mundo del Habla/i,
      });
      const pendingBtn = page.getByRole('button', {
        name: /Sin asignar: Mundo de la Voz/i,
      });
      await expect(assignedBtn).toBeEnabled();
      await expect(pendingBtn).toBeDisabled();

      await expect(page.getByText('Recomendado esta semana')).toBeVisible();
      await expect(
        page.getByText('Nivel 2 · 140 puntos de práctica · 1 medalla'),
      ).toBeVisible();

      await waitForWorldMapBackground(page);

      await page.screenshot({
        path: path.join(OUTPUT_DIR, `world-hub-${viewport.name}.png`),
        fullPage: true,
      });

      await assignedBtn.focus();
      await expect(assignedBtn).toBeFocused();

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

      expect(guards.externalRequests).toEqual([]);
      expect(guards.blockedMutations).toEqual([]);
      expect(guards.unexpectedGets).toEqual([]);
    });
  }

  test('switches active child without mutations and renders insignia view on /padre/recompensas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await installWorldHubGuards(page);

    await page.goto('/mundo-asha', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Elige tu mundo, Mateo' }),
    ).toBeVisible();

    const childSelect = page.getByLabel('Hijo o hija');
    await childSelect.selectOption('7202');

    await expect(
      page.getByRole('heading', { name: 'Elige tu mundo, Camila' }),
    ).toBeVisible();
    await expect(
      page.getByText('Nivel 4 · 320 puntos de práctica · 2 medallas'),
    ).toBeVisible();
    expect(guards.requestedProgressIds).toContain(7202);

    await page.goto('/padre/recompensas', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Insignias' }),
    ).toBeVisible();
    await expect(
      page.getByRole('list', { name: 'Los cinco mundos de ASHA' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('list', { name: 'Medallas obtenidas' }).locator('li'),
    ).toHaveCount(2);

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.screenshot({
      path: path.join(OUTPUT_DIR, 'rewards-insignias-desktop.png'),
      fullPage: true,
    });

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

    expect(guards.externalRequests).toEqual([]);
    expect(guards.blockedMutations).toEqual([]);
    expect(guards.unexpectedGets).toEqual([]);
  });

  test('explains how medals are earned when the empty reward state is shown', async ({ page }) => {
    const guards = await installWorldHubGuards(page, { emptyMedals: true });

    for (const viewport of [
      { name: 'mobile-360', width: 360, height: 800 },
      { name: 'desktop-1440', width: 1440, height: 900 },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/padre/recompensas', { waitUntil: 'domcontentloaded' });

      await expect(
        page.getByRole('heading', { name: 'Aún no hay medallas para Mateo' }),
      ).toBeVisible();
      await expect(
        page.getByText(
          'Las medallas se obtienen al completar todos los niveles de un mundo con progreso. Algunas actividades solo registran participación y no otorgan medallas.',
        ),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Explorar mundos' })).toBeVisible();

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

      await page.screenshot({
        path: path.join(OUTPUT_DIR, `rewards-empty-${viewport.name}.png`),
        fullPage: true,
      });
    }

    expect(guards.externalRequests).toEqual([]);
    expect(guards.blockedMutations).toEqual([]);
    expect(guards.unexpectedGets).toEqual([]);
  });

  test('renders empty state when no children and retry on GET error', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const emptyGuards = await installWorldHubGuards(page, { children: [] });

    await page.goto('/mundo-asha', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { name: 'Aún no tienes hijos registrados' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Ir a Mis hijos' }),
    ).toBeVisible();

    expect(emptyGuards.externalRequests).toEqual([]);
    expect(emptyGuards.blockedMutations).toEqual([]);
    expect(emptyGuards.unexpectedGets).toEqual([]);

    const errorGuards = await installWorldHubGuards(page, {
      failProgress: true,
    });
    await page.goto('/mundo-asha', { waitUntil: 'domcontentloaded' });
    const retryBtn = page.getByRole('button', { name: /Reintentar/i });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();

    await expect(
      page.getByRole('heading', { name: 'Elige tu mundo, Mateo' }),
    ).toBeVisible();
    await expect(
      page.getByRole('list', { name: 'Los cinco mundos de ASHA' }).locator('li'),
    ).toHaveCount(5);

    expect(errorGuards.requestedProgressIds).toHaveLength(2);
    expect(errorGuards.externalRequests).toEqual([]);
    expect(errorGuards.blockedMutations).toEqual([]);
    expect(errorGuards.unexpectedGets).toEqual([]);
  });
});
