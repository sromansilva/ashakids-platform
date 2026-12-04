import { test } from 'node:test';
import assert from 'node:assert/strict';

const { pool } = await import('../../backend/dist/core/database.js');
const { sesionesService } = await import('../../backend/dist/modules/sesiones/sesiones.service.js');
const { pacientesService } = await import('../../backend/dist/modules/pacientes/services/pacientes.service.js');
const { stripFamilyHiddenPlanSections } = await import('../../backend/dist/modules/clinica/domain/planNarrative.js');

const description = '[LÍNEA BASE CONFIRMADA]\nSimilitud fonética: 80%\n[OBJETIVOS TRABAJADOS EN INTRODUCTORIA]\nContexto clínico\n[RESULTADOS PREVIOS REVISADOS]\nResultado revisado: avance\n[OBJETIVOS DEL PLAN]\nPracticar';
const expected = '[OBJETIVOS DEL PLAN]\nPracticar';
const fallback = '[RECOMENDACIONES PARA LA FAMILIA]\nTu terapeuta te explicará el plan en la próxima sesión.';
const user = { id_usuario: 1, rol: 'PADRE', roles: ['PADRE'], nombres: 'Test', apellidos: '', email: 'test@example.invalid' };

test('ambas lecturas filtran planes estructurados y antiguos solo para PADRE', async (t) => {
  let current = description;
  t.mock.method(pool, 'query', async () => ({ rows: [{ id_tratamiento: 1, descripcion: current }] }));
  for (const [input, family] of [[description, expected], ['Notas clínicas antiguas', fallback]]) {
    current = input;
    for (const role of ['PADRE', 'TERAPEUTA', 'ADMIN'] as const) {
    const actor = { ...user, rol: role, roles: [role] };
    const expectedDescription = role === 'PADRE' ? family : input;
    assert.equal((await sesionesService.plan(1, actor))?.descripcion, expectedDescription);
    assert.equal((await pacientesService.tratamientos(1, { user: actor })).items[0].descripcion, expectedDescription);
    }
  }
});

test('el filtro descarta texto sin clasificar y secciones desconocidas o repetidas', () => {
  assert.equal(stripFamilyHiddenPlanSections(null), null);
  assert.equal(stripFamilyHiddenPlanSections('Texto anterior'), fallback);
  assert.equal(stripFamilyHiddenPlanSections('Preámbulo privado\n[OBJETIVOS DEL PLAN]\nMeta\n[SECCIÓN DESCONOCIDA]\nPrivado\n[RESULTADOS PREVIOS REVISADOS]\nUno\n[RESULTADOS PREVIOS REVISADOS]\nDos'), '[OBJETIVOS DEL PLAN]\nMeta');
  assert.equal(stripFamilyHiddenPlanSections('[LÍNEA BASE CONFIRMADA]\nUno\n[LÍNEA BASE CONFIRMADA]\nDos'), fallback);
});
