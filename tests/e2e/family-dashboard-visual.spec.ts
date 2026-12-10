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
  'family-dashboard',
);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const syntheticParent = {
  id_usuario: 901,
  codigo_usuario: 'familia-sintetica-901',
  email: 'familia.sintetica@example.test',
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
    avatar_nombre: 'ashi',
    activo: true,
  },
  {
    id_paciente: 7202,
    nombres_paciente: 'Camila',
    apellidos_paciente: 'Prado',
    avatar_nombre: 'ashi',
    activo: true,
  },
];

const syntheticProgressByChild: Record<
  number,
  {
    id_paciente: number;
    version: number;
    experiencia: number;
    nivel: number;
    experiencia_siguiente_nivel: number;
    intentos_totales: number;
    mundos: Array<{
      id: string;
      name: string;
      asignado: boolean;
      completado: number;
      total: number;
    }>;
    medallas: Array<{ codigo: string; nombre: string; fecha: string }>;
  }
> = {
  7101: {
    id_paciente: 7101,
    version: 1,
    experiencia: 120,
    nivel: 2,
    experiencia_siguiente_nivel: 200,
    intentos_totales: 4,
    mundos: [
      {
        id: 'LENGUAJE',
        name: 'Mundo del Lenguaje',
        asignado: true,
        completado: 2,
        total: 5,
      },
    ],
    medallas: [],
  },
  7202: {
    id_paciente: 7202,
    version: 1,
    experiencia: 240,
    nivel: 3,
    experiencia_siguiente_nivel: 300,
    intentos_totales: 7,
    mundos: [
      {
        id: 'HABLA',
        name: 'Mundo del Habla',
        asignado: true,
        completado: 4,
        total: 5,
      },
    ],
    medallas: [],
  },
};

const VIEWPORTS = [
  { label: 'mobile-360x800', width: 360, height: 800 },
  { label: 'tablet-768x900', width: 768, height: 900 },
  { label: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`PAD-01 read-only visual audit for /padre at ${viewport.label}`, async ({ page }) => {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    let writeRequestsCount = 0;
    const unknownGetRequests: string[] = [];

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
        writeRequestsCount += 1;
        await route.fulfill({
          status: 405,
          json: { error: 'Method Not Allowed in read-only visual test' },
        });
        return;
      }

      if (!['GET', 'HEAD'].includes(method)) {
        await route.abort();
        return;
      }

      const apiPath = url.pathname.replace(/^\/api\/v1/, '').replace(/^\/api/, '');

      if (apiPath === '/auth/me') {
        await route.fulfill({ json: syntheticParent });
        return;
      }

      if (apiPath === '/pacientes') {
        await route.fulfill({
          status: 200,
          headers: { 'x-total-count': String(syntheticChildren.length) },
          json: syntheticChildren,
        });
        return;
      }

      if (apiPath.startsWith('/mundo-asha/progreso')) {
        const idPaciente = Number(url.searchParams.get('id_paciente') ?? '7101');
        const payload = syntheticProgressByChild[idPaciente] ?? syntheticProgressByChild[7101];
        await route.fulfill({ json: payload });
        return;
      }

      if (/^\/pacientes\/\d+\/juegos$/.test(apiPath)) {
        const idPaciente = Number(apiPath.split('/')[2] ?? '7101');
        const payload = syntheticProgressByChild[idPaciente] ?? syntheticProgressByChild[7101];
        await route.fulfill({ json: payload });
        return;
      }

      if (apiPath.startsWith('/notificaciones')) {
        await route.fulfill({ json: { items: [], no_leidas: 0 } });
        return;
      }

      if (apiPath === '/citas') {
        await route.fulfill({
          status: 200,
          headers: { 'x-total-count': '0' },
          json: [],
        });
        return;
      }

      if (/^\/pacientes\/\d+\/recorrido$/.test(apiPath)) {
        await route.fulfill({
          json: {
            evaluacion: null,
            citas: [],
            reportes: [],
          },
        });
        return;
      }

      if (/^\/clinica\/consentimientos\/\d+$/.test(apiPath)) {
        const idPaciente = Number(apiPath.split('/').pop() ?? '7101');
        await route.fulfill({
          json: {
            id_paciente: idPaciente,
            consentido: false,
            estado: 'NO_SOLICITADO',
            tipo_consentimiento: 'VOZ_IA',
          },
        });
        return;
      }

      unknownGetRequests.push(apiPath);
      await route.fulfill({
        status: 404,
        json: { error: `Unmocked GET endpoint in read-only visual test: ${apiPath}` },
      });
    });

    await page.goto('/padre', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/padre\/welcome/);

    // Verify greeting and child context
    const heading = page.locator('h1.fc-welcome-title');
    await expect(heading).toBeVisible();
    await expect(heading).toContainText('¡Hola, Mateo!');
    await expect(page.getByText('¿Qué te gustaría explorar?')).toBeVisible();

    // Verify primary family cards / CTAs are visible and reachable
    const playCta = page.getByRole('button', { name: /Jugar/i });
    const journeyCta = page.getByRole('button', { name: /Ver mi camino/i });
    await expect(playCta).toBeVisible();
    await expect(journeyCta).toBeVisible();

    // Verify primary family navigation / agenda CTA is visible or reachable
    if (viewport.width < 768) {
      const mobileMenuBtn = page.getByRole('button', { name: /menú|navegación|abrir/i }).first();
      if (await mobileMenuBtn.isVisible().catch(() => false)) {
        await expect(mobileMenuBtn).toBeEnabled();
      }
    } else {
      const agendaNav = page.getByRole('button', { name: /Agenda/i }).or(
        page.getByRole('link', { name: /Agenda/i }),
      ).first();
      await expect(agendaNav).toBeVisible();
    }

    // Verify no horizontal overflow
    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);

    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${viewport.label}.png`),
      fullPage: true,
    });

    expect(unknownGetRequests).toEqual([]);
    expect(writeRequestsCount).toBe(0);
  });
}
