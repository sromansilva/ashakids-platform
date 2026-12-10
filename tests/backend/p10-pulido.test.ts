import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';

const { settings } = await import('../../backend/dist/core/config.js');
const { pool } = await import('../../backend/dist/core/database.js');
const { app } = await import('../../backend/dist/app.js');
const { incidenciasService } = await import('../../backend/dist/modules/incidencias/incidencias.service.js');
const { soporteRepository } = await import('../../backend/dist/modules/soporte/infrastructure/soporte.repository.js');
const { adminService } = await import('../../backend/dist/modules/admin/services/admin.service.js');
const { terapeutaService } = await import('../../backend/dist/modules/terapeuta/services/terapeuta.service.js');
const { puntuacionFinalFecha } = await import('../../backend/dist/modules/citas/citas.service.js');

test('incident title persists on creation and is returned to requester and support', async (t) => {
  const now = new Date();
  const row = { id_incidencia: 1, id_usuario: 1, ticket: 'INC-1', tipo: 'Funcional', titulo: 'No abre', solicitud: 'Detalle', solicitante: 'Usuario', rol_solicitante: 'PADRE', area_destino: 'SOPORTE_TECNICO', responsable: 'soporte_tecnico', id_terapeuta: null, prioridad: 2, estado: 'RECIBIDA', es_prueba: false, fecha_creacion: now, fecha_actualizacion: now };
  const query = t.mock.method(pool, 'query', async (sql: string, values?: unknown[]) => {
    if (sql.includes('INSERT INTO public.incidencias')) { assert.equal(values?.[10], 'No abre'); assert.match(sql, /titulo = EXCLUDED.titulo/); return { rows: [row] }; }
    if (sql.includes('COUNT(*)')) return { rows: [{ total: 1 }] };
    if (sql.includes('FROM incidencias')) { assert.match(sql, /AS titulo/); return { rows: [{ ...row, descripcion: row.solicitud }] }; }
    return { rows: [row] };
  });
  assert.equal((await incidenciasService.crear(1, 'PADRE', 'Usuario', { tipo: 'Funcional', titulo: 'No abre', descripcion: 'Detalle' })).titulo, 'No abre');
  assert.equal((await incidenciasService.listarMisIncidencias(1))[0].titulo, 'No abre');
  const user = { id_usuario: 1, rol: 'PADRE', roles: ['PADRE'], nombres: 'U', apellidos: '', email: 'u@test.invalid' };
  assert.equal((await incidenciasService.obtenerPorId(1, user)).titulo, 'No abre');
  assert.equal((await soporteRepository.listar({ limit: 10, offset: 0 })).items[0].titulo, 'No abre');
  assert.equal((await soporteRepository.obtener(1)).titulo, 'No abre');
  assert.ok(query.mock.callCount() >= 5);
});

test('self deactivation fails before any database mutation on both paths', async (t) => {
  const query = t.mock.method(pool, 'query', async () => { throw new Error('unexpected query'); });
  for (const action of [() => adminService.suspenderCuenta(4, 4), () => adminService.actualizarCuenta(4, { activo: false }, 4)]) {
    await assert.rejects(action(), { status: 409, message: 'No puedes desactivar tu propia cuenta' });
  }
  assert.equal(query.mock.callCount(), 0);
});

test('directory applies identical eligibility to page and total', async (t) => {
  t.mock.method(terapeutaService, 'syncTherapists', async () => {});
  const sqls: string[] = [];
  t.mock.method(pool, 'query', async (sql: string) => { sqls.push(sql); return { rows: sql.includes('COUNT(*)') ? [{ total: 0 }] : [] }; });
  assert.deepEqual(await terapeutaService.getDirectorio(), { items: [], total: 0 });
  assert.equal(sqls.length, 2);
  for (const sql of sqls) for (const condition of ['u.activo = true', '%sin datos%', '%demostracion%']) assert.ok(sql.includes(condition));
});

test('appointment labels have one terminal point', () => {
  assert.equal(puntuacionFinalFecha('4:00 p. m.'), '4:00 p. m.');
  assert.equal(puntuacionFinalFecha('16:00'), '16:00.');
});

test('family pending route checks ownership before returning null and restricts clinical tracking', async (t) => {
  const prevEnv = settings.ENVIRONMENT;
  const prevHost = settings.DB_HOST;
  const prevDb = settings.DB_NAME;
  settings.ENVIRONMENT = 'test';
  settings.DB_HOST = '127.0.0.1';
  settings.DB_NAME = 'ashakids_test';
  t.after(() => {
    settings.ENVIRONMENT = prevEnv;
    settings.DB_HOST = prevHost;
    settings.DB_NAME = prevDb;
  });

  let owner = true;
  t.mock.method(pool, 'query', async (sql: string, values?: unknown[]) => {
    assert.match(sql, /scope_tu\.id_usuario/);
    assert.deepEqual(values, [42, 1]);
    return { rows: owner ? [{}] : [] };
  });
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/v1/sesiones/42`;
  const headers = { 'x-mock-role': 'PADRE' };
  const pending = await fetch(`${base}/evaluacion-fonema/capturas-familia/pendiente`, { headers });
  assert.equal(pending.status, 200);
  assert.equal(await pending.json(), null);
  owner = false;
  assert.equal((await fetch(`${base}/evaluacion-fonema/capturas-familia/pendiente`, { headers })).status, 403);
  assert.equal((await fetch(`${base}/seguimiento-articulacion`, { headers })).status, 403);
});

test('PADRE incident creation ignores client area_destino/id_terapeuta and never falls back to arbitrary therapist', async (t) => {
  const now = new Date();
  let relacionados: { previos: Array<{ id_terapeuta: number; nombre: string; especialidad: string }>; disponibles: Array<{ id_terapeuta: number; nombre: string; especialidad: string }> } = {
    previos: [],
    disponibles: [{ id_terapeuta: 88, nombre: 'Otro', especialidad: 'Lenguaje' }],
  };
  t.mock.method(incidenciasService, 'obtenerTerapeutasRelacionados', async () => relacionados);

  const inserted: Array<{ area_destino: unknown; id_terapeuta: unknown }> = [];
  t.mock.method(pool, 'query', async (sql: string, values?: unknown[]) => {
    assert.ok(!sql.includes('SELECT id_terapeuta FROM terapeutas LIMIT 1'), 'must not fall back to arbitrary therapist');
    if (sql.includes('INSERT INTO public.incidencias')) {
      inserted.push({ area_destino: values?.[6], id_terapeuta: values?.[7] });
      return {
        rows: [{
          id_incidencia: inserted.length,
          id_usuario: 1,
          ticket: `INC-${inserted.length}`,
          tipo: values?.[1],
          titulo: values?.[10],
          solicitud: values?.[2],
          solicitante: values?.[3],
          rol_solicitante: values?.[4],
          responsable: values?.[5],
          area_destino: values?.[6],
          id_terapeuta: values?.[7],
          prioridad: values?.[8],
          estado: 'RECIBIDA',
          es_prueba: false,
          fecha_creacion: now,
          fecha_actualizacion: now,
        }],
      };
    }
    return { rows: [] };
  });

  const withoutTherapist = await incidenciasService.crear(1, 'PADRE', 'Familia', {
    tipo: 'Mundo ASHA',
    titulo: 'Caso privado',
    descripcion: 'Detalle clínico sensible',
    area_destino: 'TERAPEUTA',
    id_terapeuta: 999,
  });
  assert.equal(withoutTherapist.area_destino, 'ADMINISTRACION');
  assert.equal(withoutTherapist.id_terapeuta, null);

  relacionados = {
    previos: [{ id_terapeuta: 7, nombre: 'Asignado', especialidad: 'Habla' }],
    disponibles: [],
  };
  const withServerTherapist = await incidenciasService.crear(1, 'PADRE', 'Familia', {
    tipo: 'Mundo ASHA',
    titulo: 'Seguimiento',
    descripcion: 'Consulta con su terapeuta',
    area_destino: 'SOPORTE_TECNICO',
    id_terapeuta: 999,
  });
  assert.equal(withServerTherapist.area_destino, 'TERAPEUTA');
  assert.equal(withServerTherapist.id_terapeuta, 7);
  assert.deepEqual(inserted, [
    { area_destino: 'ADMINISTRACION', id_terapeuta: null },
    { area_destino: 'TERAPEUTA', id_terapeuta: 7 },
  ]);
});

test('PADRE incident creation filters inactive prior therapists and falls back to ADMINISTRACION', async (t) => {
  const now = new Date();
  const sqls: string[] = [];
  const inserted: Array<{ area_destino: unknown; id_terapeuta: unknown }> = [];
  t.mock.method(pool, 'query', async (sql: string, values?: unknown[]) => {
    sqls.push(sql);
    if (sql.includes('FROM public.reservas r')) {
      assert.match(sql, /u\.activo = true/);
      return { rows: [] };
    }
    if (sql.includes('FROM public.terapeutas t')) {
      return { rows: [] };
    }
    if (sql.includes('INSERT INTO public.incidencias')) {
      inserted.push({ area_destino: values?.[6], id_terapeuta: values?.[7] });
      return {
        rows: [{
          id_incidencia: 1,
          id_usuario: 1,
          ticket: 'INC-1',
          tipo: values?.[1],
          titulo: values?.[10],
          solicitud: values?.[2],
          solicitante: values?.[3],
          rol_solicitante: values?.[4],
          responsable: values?.[5],
          area_destino: values?.[6],
          id_terapeuta: values?.[7],
          prioridad: values?.[8],
          estado: 'RECIBIDA',
          es_prueba: false,
          fecha_creacion: now,
          fecha_actualizacion: now,
        }],
      };
    }
    return { rows: [] };
  });

  const created = await incidenciasService.crear(1, 'PADRE', 'Familia', {
    tipo: 'Mundo ASHA',
    titulo: 'Seguimiento',
    descripcion: 'Consulta con terapeuta inactivo',
  });
  assert.ok(sqls.some((sql) => sql.includes('FROM public.reservas r') && sql.includes('u.activo = true')));
  assert.equal(created.area_destino, 'ADMINISTRACION');
  assert.equal(created.id_terapeuta, null);
  assert.deepEqual(inserted, [{ area_destino: 'ADMINISTRACION', id_terapeuta: null }]);
});
