import { test } from 'node:test';
import assert from 'node:assert/strict';

const { pool } = await import('../../backend/dist/core/database.js');
const { sesionesService } = await import('../../backend/dist/modules/sesiones/sesiones.service.js');

test('family availability counts signed reports only; professionals count any report', async (t) => {
  const reports = ['BORRADOR', 'FIRMADO', null];
  const date = '2026-01-01T12:00:00Z';
  const user = { id_usuario: 1, rol: 'PADRE', roles: ['PADRE'], nombres: 'Test', apellidos: '', email: 'test@example.invalid' };
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.startsWith('SELECT COUNT(DISTINCT')) return { rows: [{ total: '3' }] };
    const signedOnly = sql.includes("rep.estado_reporte = 'FIRMADO'");
    return { rows: reports.map((state, index) => ({
      id_sesion: index + 1, id_reserva: index + 1, id_paciente: 1, id_terapeuta: 1,
      id_terapeuta_user_id: 1, fecha_hora_inicio: date, fecha_hora_fin: date,
      estado_sesion: 'FINALIZADA', count_reporte: state && (!signedOnly || state === 'FIRMADO') ? '1' : '0',
    })) };
  });
  for (const [role, expected] of [
    ['PADRE', [false, true, false]],
    ['TERAPEUTA', [true, true, false]],
    ['ADMIN', [true, true, false]],
  ] as const) {
    const result = await sesionesService.listar({}, { ...user, rol: role, roles: [role] });
    assert.deepEqual(result.items.map((item) => item.reporte_disponible), expected, role);
  }
});
