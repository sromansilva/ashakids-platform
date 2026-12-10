import { expect, test, type Page } from '@playwright/test';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const SYNTHETIC_USER = {
  id_usuario: 901,
  codigo_usuario: 'TER-901',
  email: 'terapeuta.demo@example.test',
  nombres: 'Terapeuta',
  apellidos: 'Demo',
  rol: 'TERAPEUTA' as const,
  roles: ['TERAPEUTA' as const],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

const LONG_NARRATIVE =
  'Objetivo clínico extendido para intervención de habla y lenguaje infantil: ' +
  'trabajar discriminación auditiva de fonemas fricativos y oclusivos en posición inicial e intervocálica, ' +
  'con apoyo de modelado directo, pistas táctiles y refuerzo positivo continuo durante toda la sesión. '.repeat(6);

function currentMondayIso(): string {
  const now = new Date();
  const dow = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const d = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function jsonResponse(
  body: unknown,
  status = 200,
  headers?: Record<string, string>,
) {
  return {
    status,
    contentType: 'application/json',
    headers,
    body: JSON.stringify(body),
  };
}

async function mockTherapistAgendaReadOnlyApi(page: Page) {
  const now = Date.now();
  const mondayIso = currentMondayIso();
  const writes: Array<{ method: string; url: string }> = [];

  const syntheticAppointment = {
    id_reserva: 501,
    id_sesion: 701,
    id_paciente: 301,
    paciente_nombre: 'Mateo Quispe',
    terapeuta_nombre: 'Terapeuta Demo',
    estado_reserva: 'CONFIRMADA',
    estado_sesion: 'EN_CURSO',
    tipo_cita: 'TERAPIA',
    modalidad: 'PRESENCIAL',
    fecha_hora_inicio: new Date(now - 10 * 60 * 1000).toISOString(),
    fecha_hora_fin: new Date(now + 35 * 60 * 1000).toISOString(),
    puede_editar: true,
  };

  const syntheticSession = {
    id_sesion: 701,
    id_reserva: 501,
    id_paciente: 301,
    estado_sesion: 'EN_CURSO',
    asistencia: null,
    reporte_disponible: false,
    puede_editar: true,
    cita: syntheticAppointment,
  };

  const syntheticPlan = {
    id_tratamiento: 801,
    id_paciente: 301,
    id_terapeuta: 901,
    nombre_tratamiento: 'Plan de intervención de habla y lenguaje',
    descripcion: `[OBJETIVOS DEL PLAN]\n${LONG_NARRATIVE}`,
    sesiones_recomendadas: 12,
    area: 'LENGUAJE',
    mundos_asignados: ['LENGUAJE'],
    id_sesion_origen: 701,
    estado_tratamiento: 'ACTIVO',
    paciente_nombre: 'Mateo Quispe',
    terapeuta_nombre: 'Terapeuta Demo',
    fecha_inicio: mondayIso,
    fecha_fin: null,
  };

  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());

    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      return route.abort('blockedbyclient');
    }

    const pathname = url.pathname;
    if (!pathname.startsWith('/api/')) {
      return route.continue();
    }

    const method = req.method();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      writes.push({ method, url: req.url() });
      return route.fulfill(
        jsonResponse({ detail: `Blocked write ${method} ${pathname}` }, 405),
      );
    }

    if (method === 'HEAD') {
      return route.fulfill({ status: 200 });
    }

    if (method === 'GET') {
      if (pathname.endsWith('/auth/me') || pathname.endsWith('/auth/session')) {
        return route.fulfill(jsonResponse(SYNTHETIC_USER));
      }

      if (/\/citas\/\d+$/.test(pathname)) {
        return route.fulfill(jsonResponse(syntheticAppointment));
      }

      if (pathname.includes('/citas')) {
        return route.fulfill(
          jsonResponse([syntheticAppointment], 200, { 'X-Total-Count': '1' }),
        );
      }

      if (/\/sesiones\/\d+\/plan$/.test(pathname)) {
        return route.fulfill(jsonResponse(syntheticPlan));
      }

      if (/\/sesiones\/\d+\/reporte$/.test(pathname)) {
        return route.fulfill(jsonResponse(null, 404));
      }

      if (/\/sesiones\/\d+$/.test(pathname)) {
        return route.fulfill(jsonResponse(syntheticSession));
      }

      return route.fulfill(
        jsonResponse([], 200, { 'X-Total-Count': '0' }),
      );
    }

    return route.fulfill(jsonResponse({ detail: 'Method not allowed' }, 405));
  });

  return { writes };
}

test.describe('Agenda detalle de cita - lectura de plan clínico largo', () => {
  for (const viewport of [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 360, height: 800 },
  ]) {
    test(`expande plan largo sin columna estrecha ni overflow horizontal y mantiene foco/Escape (${viewport.name})`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const { writes } = await mockTherapistAgendaReadOnlyApi(page);

      await page.goto('/terapeuta/agenda');

      const openAppointmentBtn = page.getByRole('button', { name: /Mateo Q\.|Mateo Quispe/i }).first();
      await expect(openAppointmentBtn).toBeVisible();
      await openAppointmentBtn.click();

      const dialogs = page.getByRole('dialog');
      await expect(dialogs).toHaveCount(1);
      const modal = dialogs.first();
      await expect(modal).toBeVisible();

      // Reporte y acciones de sesión accesibles cuando el plan está cerrado
      await expect(modal.getByText('Informe clínico de sesión')).toBeVisible();
      const openPlanBtn = modal.getByRole('button', { name: /Ver plan completo/i });
      await expect(openPlanBtn).toBeVisible();

      // Desplegar plan largo
      await openPlanBtn.click();

      // No se introduce otro diálogo/modal encima del detalle de cita
      await expect(page.getByRole('dialog')).toHaveCount(1);

      const planRegion = modal.getByRole('region', { name: /Detalle del plan/i });
      await expect(planRegion).toBeVisible();
      await expect(planRegion).toContainText('Objetivo clínico extendido');

      // El botón para cerrar/volver recibe foco
      const backBtn = planRegion.getByRole('button', { name: /Volver al detalle/i });
      await expect(backBtn).toBeFocused();

      // El plan usa el ancho disponible del diálogo sin quedar en columna estrecha
      const metrics = await Promise.all([
        modal.boundingBox(),
        planRegion.boundingBox(),
        page.evaluate(() => ({
          docScrollWidth: document.documentElement.scrollWidth,
          docClientWidth: document.documentElement.clientWidth,
        })),
        planRegion.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        })),
      ]);

      const [modalBox, planBox, docOverflow, regionOverflow] = metrics;
      expect(modalBox).not.toBeNull();
      expect(planBox).not.toBeNull();
      if (modalBox && planBox) {
        expect(planBox.width).toBeGreaterThan(modalBox.width * 0.75);
      }
      expect(docOverflow.docScrollWidth).toBeLessThanOrEqual(docOverflow.docClientWidth + 1);
      expect(regionOverflow.scrollWidth).toBeLessThanOrEqual(regionOverflow.clientWidth + 1);

      // Escape cierra solo el plan embebido, devuelve foco y no cierra el detalle padre
      await page.keyboard.press('Escape');
      await expect(planRegion).toBeHidden();
      await expect(modal).toBeVisible();
      await expect(openPlanBtn).toBeFocused();

      expect(writes).toEqual([]);
    });
  }
});
