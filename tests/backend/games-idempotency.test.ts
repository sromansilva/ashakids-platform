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
  world = 'HABLA',
): Promise<void> {
  const originalQuery = pool.query.bind(pool);
  const originalConnect = pool.connect.bind(pool);

  (pool as any).query = async (sql: string) => {
    if (sql.includes('FROM tratamientos t')) {
      return { rows: [{ mundos_asignados: [world] }] };
    }
    if (sql.includes('SELECT codigo_juego FROM actividades')) {
      return { rows: [{ codigo_juego: world }] };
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
      if (sql.includes('SELECT id_actividad FROM actividades')) {
        return { rows: [{ id_actividad: 1 }] };
      }
      if (sql.includes('SELECT id_mundo FROM mundos')) {
        return { rows: [{ id_mundo: 10 }] };
      }
      if (sql.includes('SELECT 1 FROM niveles')) {
        return { rows: [{ '?column?': 1 }] };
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

test('registrarActividadLudica accepts voice:breath in VOZ and gesture:blow in OROFACIAL', async () => {
  await withMockedPool(
    {
      id_resultado_nivel: 43,
      id_nivel: 99,
      id_paciente: 7,
      actividad: 'voice:breath',
    },
    async () => {
      const result = await juegosService.registrarActividadLudica(7, 'VOZ', {
        actividad: 'voice:breath',
        duracion_segundos: 25,
        completada: true,
        clave_intento: VALID_UUID,
      });
      assert.deepEqual(result, { id_actividad: 43, repetida: true });
    },
    'VOZ',
  );

  await withMockedPool(
    {
      id_resultado_nivel: 44,
      id_nivel: 99,
      id_paciente: 7,
      actividad: 'gesture:blow',
    },
    async () => {
      const result = await juegosService.registrarActividadLudica(7, 'OROFACIAL', {
        actividad: 'gesture:blow',
        duracion_segundos: 25,
        completada: true,
        clave_intento: VALID_UUID,
      });
      assert.deepEqual(result, { id_actividad: 44, repetida: true });
    },
    'OROFACIAL',
  );
});

test('registrarActividadLudica rejects voice:breath, gesture:blow in wrong worlds and unknown IDs with 400', async () => {
  await withMockedPool(
    null,
    async () => {
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'OROFACIAL', {
            actividad: 'voice:breath',
            duracion_segundos: 25,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 400,
      );
    },
    'OROFACIAL',
  );

  await withMockedPool(
    null,
    async () => {
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'VOZ', {
            actividad: 'gesture:blow',
            duracion_segundos: 25,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 400,
      );
      await assert.rejects(
        () =>
          juegosService.registrarActividadLudica(7, 'VOZ', {
            actividad: 'voice:unknown',
            duracion_segundos: 25,
            completada: true,
            clave_intento: VALID_UUID,
          }),
        (err: any) => err?.status === 400,
      );
    },
    'VOZ',
  );
});
