import assert from 'node:assert/strict';
import test from 'node:test';
import { pool } from '../../backend/dist/core/database.js';
import { juegosService } from '../../backend/dist/modules/juegos/juegos.service.js';

type MockPriorRow = {
  id_resultado_nivel: number;
  id_nivel: number;
  id_paciente: number;
  actividad: string | null;
};

function withMockedPool(
  priorRow: MockPriorRow | null,
  fn: () => Promise<void>,
): Promise<void> {
  const originalQuery = pool.query.bind(pool);
  const originalConnect = pool.connect.bind(pool);

  (pool as any).query = async (sql: string) => {
    if (sql.includes('FROM tratamientos t')) {
      return { rows: [{ mundos_asignados: ['HABLA'] }] };
    }
    if (sql.includes('SELECT codigo_juego FROM actividades')) {
      return { rows: [{ codigo_juego: 'HABLA' }] };
    }
    return { rows: [] };
  };

  (pool as any).connect = async () => ({
    query: async (sql: string) => {
      if (sql.startsWith('BEGIN') || sql.startsWith('COMMIT') || sql.startsWith('ROLLBACK')) {
        return { rows: [] };
      }
      if (sql.includes('pg_advisory_xact_lock')) {
        return { rows: [] };
      }
      if (sql.includes('SELECT n.id_nivel FROM niveles n')) {
        return { rows: [{ id_nivel: 99 }] };
      }
      if (sql.includes('FROM resultados_nivel WHERE clave_intento = $1')) {
        return { rows: priorRow ? [priorRow] : [] };
      }
      throw new Error(`Unexpected client.query in isolated test: ${sql}`);
    },
    release: () => {},
  });

  return fn().finally(() => {
    (pool as any).query = originalQuery;
    (pool as any).connect = originalConnect;
  });
}

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

test('registrarActividadLudica returns repetida=true when clave_intento, paciente, nivel and actividad match', async () => {
  await withMockedPool(
    {
      id_resultado_nivel: 42,
      id_nivel: 99,
      id_paciente: 7,
      actividad: 'sound:explore',
    },
    async () => {
      const result = await juegosService.registrarActividadLudica(7, 'HABLA', {
        actividad: 'sound:explore',
        duracion_segundos: 30,
        completada: true,
        clave_intento: VALID_UUID,
      });
      assert.deepEqual(result, { id_actividad: 42, repetida: true });
    },
  );
});

test('registrarActividadLudica rejects with 409 when clave_intento is reused for a different actividad in the same level', async () => {
  await withMockedPool(
    {
      id_resultado_nivel: 42,
      id_nivel: 99,
      id_paciente: 7,
      actividad: 'sound:explore',
    },
    async () => {
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'HABLA', {
            actividad: 'sound:identify',
            duracion_segundos: 30,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 409,
      );
    },
  );
});

test('registrarActividadLudica rejects with 409 when clave_intento is reused for a different paciente or nivel', async () => {
  await withMockedPool(
    {
      id_resultado_nivel: 42,
      id_nivel: 100,
      id_paciente: 7,
      actividad: 'sound:explore',
    },
    async () => {
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'HABLA', {
            actividad: 'sound:explore',
            duracion_segundos: 30,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 409,
      );
    },
  );

  await withMockedPool(
    {
      id_resultado_nivel: 42,
      id_nivel: 99,
      id_paciente: 8,
      actividad: 'sound:explore',
    },
    async () => {
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'HABLA', {
            actividad: 'sound:explore',
            duracion_segundos: 30,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 409,
      );
    },
  );
});
