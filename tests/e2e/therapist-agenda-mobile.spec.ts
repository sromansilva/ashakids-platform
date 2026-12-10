import { expect, test } from '@playwright/test';

test.use({ headless: false });

const SYNTHETIC_USER = {
  id_usuario: 901,
  codigo_usuario: 'TER-901',
  email: 'terapeuta.demo@example.test',
  nombres: 'Terapeuta',
  apellidos: 'Demo',
  rol: 'TERAPEUTA',
  roles: ['TERAPEUTA'],
  activo: true,
  estado_cuenta: 'ACTIVA',
};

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

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

test.describe('TerapeutaAgenda mobile responsive', () => {
  test('muestra 7 días incluyendo domingo sin scroll horizontal a 360px y permite seleccionar día y abrir cita', async ({ page }) => {
    const mondayIso = currentMondayIso();
    const tuesdayIso = addDaysIso(mondayIso, 1);
    const sundayIso = addDaysIso(mondayIso, 6);

    const syntheticAppointments = [
      {
        id_reserva: 501,
        fecha_hora_inicio: `${mondayIso}T09:00:00-05:00`,
        fecha_hora_fin: `${mondayIso}T09:45:00-05:00`,
        modalidad: 'PRESENCIAL',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Mateo Quispe',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
      {
        id_reserva: 502,
        fecha_hora_inicio: `${tuesdayIso}T11:00:00-05:00`,
        fecha_hora_fin: `${tuesdayIso}T11:45:00-05:00`,
        modalidad: 'VIRTUAL',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Valentina Rojas',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
      {
        id_reserva: 503,
        fecha_hora_inicio: `${tuesdayIso}T14:00:00-05:00`,
        fecha_hora_fin: `${tuesdayIso}T14:45:00-05:00`,
        modalidad: 'VIRTUAL',
        estado_reserva: 'PENDIENTE',
        paciente_nombre: 'Lucía Paredes',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
      {
        id_reserva: 504,
        fecha_hora_inicio: `${sundayIso}T10:00:00-05:00`,
        fecha_hora_fin: `${sundayIso}T10:45:00-05:00`,
        modalidad: 'VIRTUAL',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Sofía Domingo',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: null,
      },
    ];

    await page.route('**/api/v1/**', async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;

      if (path.endsWith('/auth/me') || path.endsWith('/auth/session')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(SYNTHETIC_USER),
        });
      }

      if (path.includes('/citas') || path.includes('/reservas')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(syntheticAppointments),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/terapeuta/agenda');

    const mobileWeek = page.getByTestId('agenda-mobile-week');
    await expect(mobileWeek).toBeVisible();

    await expect(page.getByText('1 pendiente', { exact: true })).toBeVisible();

    // Sin scroll horizontal en 360px
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // 7 días de la semana con área táctil >= 44x44px
    const dayButtons = mobileWeek.locator('button[aria-pressed]');
    await expect(dayButtons).toHaveCount(7);
    for (let i = 0; i < 7; i++) {
      const box = await dayButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // El contenedor scrollable de los 7 días no requiere scroll horizontal y todos los botones caben en el ancho visible inicial
    const weekStripMetrics = await dayButtons.first().evaluate((firstButton) => {
      const scrollContainer = firstButton.closest('[class~="overflow-x-auto"]');
      const gridContainer = firstButton.parentElement;
      if (!scrollContainer || !gridContainer) return null;
      const containerRect = scrollContainer.getBoundingClientRect();
      const buttons = Array.from(gridContainer.querySelectorAll('button[aria-pressed]')).map((btn) => {
        const rect = btn.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      });
      return {
        scrollWidth: scrollContainer.scrollWidth,
        clientWidth: scrollContainer.clientWidth,
        containerLeft: containerRect.left,
        containerRight: containerRect.right,
        buttons,
      };
    });
    expect(weekStripMetrics).not.toBeNull();
    expect(weekStripMetrics!.scrollWidth).toBeLessThanOrEqual(weekStripMetrics!.clientWidth);
    expect(weekStripMetrics!.buttons).toHaveLength(7);
    for (const rect of weekStripMetrics!.buttons) {
      expect(rect.left).toBeGreaterThanOrEqual(weekStripMetrics!.containerLeft);
      expect(rect.right).toBeLessThanOrEqual(weekStripMetrics!.containerRight);
    }

    // Seleccionar lunes (índice 0) y verificar cita de Mateo Quispe con >= 44px
    await dayButtons.nth(0).click();
    const mateoCard = mobileWeek.getByRole('button', { name: /Mateo Quispe/i });
    await expect(mateoCard).toBeVisible();
    const cardBox = await mateoCard.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(cardBox!.height).toBeGreaterThanOrEqual(44);

    // Abrir detalle de la cita
    await mateoCard.click();
    await expect(page.getByText('Detalle de la atención')).toBeVisible();
    await page.keyboard.press('Escape');

    // Seleccionar miércoles (índice 2) y verificar estado vacío
    await dayButtons.nth(2).click();
    await expect(mobileWeek.getByText('Sin citas este día')).toBeVisible();

    // Seleccionar domingo (índice 6) y abrir cita sintética de domingo
    const sundayButton = dayButtons.nth(6);
    await sundayButton.scrollIntoViewIfNeeded();
    await sundayButton.click();
    await expect(sundayButton).toHaveAttribute('aria-pressed', 'true');
    const sofiaCard = mobileWeek.getByRole('button', { name: /Sofía Domingo/i });
    await expect(sofiaCard).toBeVisible();
    await sofiaCard.click();
    await expect(page.getByText('Detalle de la atención')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('sin desbordamiento horizontal a 375px', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      if (path.endsWith('/auth/me') || path.endsWith('/auth/session')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(SYNTHETIC_USER),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/terapeuta/agenda');

    const mobileWeek = page.getByTestId('agenda-mobile-week');
    await expect(mobileWeek).toBeVisible();

    const dayButtons = mobileWeek.locator('button[aria-pressed]');
    await expect(dayButtons).toHaveCount(7);
    for (let i = 0; i < 7; i++) {
      const box = await dayButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 768, height: 900 },
    { width: 1440, height: 900 },
  ]) {
    test(`detalle de agenda y modal de plan sin overflow en ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
      const mondayIso = currentMondayIso();
      const appointment = {
        id_reserva: 501,
        id_paciente: 12,
        fecha_hora_inicio: `${mondayIso}T09:00:00-05:00`,
        fecha_hora_fin: `${mondayIso}T09:45:00-05:00`,
        modalidad: 'PRESENCIAL',
        tipo_cita: 'SEGUIMIENTO',
        estado_reserva: 'CONFIRMADA',
        paciente_nombre: 'Mateo Quispe',
        terapeuta_nombre: 'Terapeuta Demo',
        id_sesion: 801,
      };
      const syntheticSession = {
        id_sesion: 801,
        estado_sesion: 'EN_CURSO',
        asistencia: 'ASISTIO',
        puede_editar: true,
        reporte_disponible: false,
        cita: appointment,
      };
      const syntheticPlan = {
        id_tratamiento: 301,
        id_expediente: 401,
        id_paciente: 12,
        id_terapeuta: 901,
        nombre_tratamiento: 'Plan de articulación funcional y fluidez inicial',
        descripcion: [
          '[OBJETIVOS DEL PLAN]',
          'Mejorar la precisión articulatoria de fonemas objetivo en habla espontánea y lectura guiada, favoreciendo la inteligibilidad en contextos cotidianos. Lograr producción aislada estable con apoyo visual y propioceptivo en series de diez repeticiones consecutivas e integrar los fonemas en sílabas directas y palabras bisílabas de uso frecuente.',
          '',
          '[ACTIVIDADES DEL PLAN]',
          'Repetición guiada frente al espejo con tarjetas ilustradas y retroalimentación táctil suave. Juego de clasificación fonológica por posición inicial y medial en palabras cotidianas, seguido de lectura compartida de oraciones breves con énfasis en pausas respiratorias.',
          '',
          '[RECOMENDACIONES PARA LA FAMILIA]',
          'Practicar 10 minutos al día en un ambiente tranquilo, reforzando los intentos positivos con modelado natural sin corregir de forma punitiva y registrando palabras nuevas que resulten difíciles para comentarlas en la siguiente sesión.',
        ].join('\n'),
        area: 'HABLA',
        mundos_asignados: ['HABLA', 'LENGUAJE'],
        sesiones_recomendadas: 12,
        frecuencia_semanal: 2,
        fonemas_priorizados: ['/r/', '/s/'],
        estado_tratamiento: 'ACTIVO',
        paciente_nombre: 'Mateo Quispe',
        terapeuta_nombre: 'Terapeuta Demo',
        fecha_inicio: mondayIso,
        fecha_fin: null,
        id_sesion_origen: 801,
      };

      await page.route('**/api/v1/**', async (route) => {
        const url = new URL(route.request().url());
        const path = url.pathname;

        if (path.endsWith('/auth/me') || path.endsWith('/auth/session')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(SYNTHETIC_USER),
          });
        }

        if (/\/(citas|reservas)\/501$/.test(path)) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(appointment),
          });
        }

        if (path.includes('/citas') || path.includes('/reservas')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([appointment]),
          });
        }

        if (/\/sesiones\/801\/plan$/.test(path)) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(syntheticPlan),
          });
        }

        if (/\/sesiones\/801$/.test(path)) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(syntheticSession),
          });
        }

        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      });

      await page.setViewportSize(viewport);
      await page.goto('/terapeuta/agenda');

      let mateoCard = page.getByTitle('Mateo Quispe').first();
      if (viewport.width < 640) {
        const mobileWeek = page.getByTestId('agenda-mobile-week');
        await expect(mobileWeek).toBeVisible();
        await mobileWeek.locator('button[aria-pressed]').nth(0).click();
        mateoCard = mobileWeek.getByRole('button', { name: /Mateo Quispe/i });
      }
      await expect(mateoCard).toBeVisible();
      await mateoCard.click();

      await expect(page.getByText('Detalle de la atención')).toBeVisible();

      const planButton = page.getByRole('button', { name: 'Ver plan completo' });
      await expect(planButton).toBeVisible();

      const overflowInDetail = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflowInDetail).toBe(false);

      await planButton.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toHaveCount(1);
      const planPanel = page.getByRole('region', { name: 'Detalle del plan' });
      await expect(planPanel).toBeVisible();
      await expect(planButton).toBeHidden();

      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).not.toBeNull();

      const modalBody = dialog.locator(':scope > header + div');
      const modalBodyBox = await modalBody.boundingBox();
      expect(modalBodyBox).not.toBeNull();

      const modalBodyPadding = await modalBody.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return (
          parseFloat(style.paddingLeft || '0') +
          parseFloat(style.paddingRight || '0')
        );
      });
      const usableWidth = modalBodyBox!.width - modalBodyPadding;
      expect(usableWidth).toBeGreaterThan(0);

      const planPanelBox = await planPanel.boundingBox();
      expect(planPanelBox).not.toBeNull();
      expect(planPanelBox!.width).toBeGreaterThanOrEqual(usableWidth * 0.9);

      const overflowInPlan = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflowInPlan).toBe(false);

      await page.screenshot({
        path: testInfo.outputPath(`plan-modal-${viewport.width}x${viewport.height}.png`),
      });

      await page.keyboard.press('Escape');
      await expect(planPanel).toBeHidden();
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await expect(page.getByText('Detalle de la atención')).toBeVisible();
      await expect(planButton).toBeVisible();
      await expect(planButton).toBeFocused();
    });
  }
});
