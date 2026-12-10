import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { pool } from '../../backend/dist/core/database.js';
import {
  appendPatientScope,
  appendSessionScope,
  canAccessPatient,
} from '../../backend/dist/core/security/clinical-access.js';
import { pacientesService } from '../../backend/dist/modules/pacientes/services/pacientes.service.js';

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const { PGlite } = requireFromBackend('@electric-sql/pglite') as {
  PGlite: new () => {
    exec: (sql: string) => Promise<unknown>;
    query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; affectedRows?: number }>;
    close: () => Promise<void>;
  };
};

describe('clinical-access handoff authorization (PGlite)', () => {
  const adminUser = { id_usuario: 1, rol: 'ADMIN' as const };
  const therapistA = { id_usuario: 101, rol: 'TERAPEUTA' as const };
  const therapistB = { id_usuario: 202, rol: 'TERAPEUTA' as const };
  const parentUser = { id_usuario: 303, rol: 'PADRE' as const };

  it('revokes A patient/roster/plan-creation access after handoff to B with ACTIVO plan, while preserving A own-session read', async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE TABLE roles (
        id_rol INT PRIMARY KEY,
        nombre_rol TEXT NOT NULL
      );
      CREATE TABLE usuarios (
        id_usuario INT PRIMARY KEY,
        codigo_usuario TEXT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE usuario_roles (
        id_usuario INT NOT NULL,
        id_rol INT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE tutores (
        id_tutor INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE terapeutas (
        id_terapeuta INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE pacientes (
        id_paciente INT PRIMARY KEY,
        id_tutor INT NOT NULL,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL
      );
      CREATE TABLE expedientes (
        id_expediente INT PRIMARY KEY,
        id_paciente INT NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento SERIAL PRIMARY KEY,
        id_expediente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        estado_tratamiento TEXT NOT NULL,
        fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
        fecha_fin DATE NULL,
        id_sesion_origen INT NULL
      );
      CREATE TABLE reservas (
        id_reserva INT PRIMARY KEY,
        id_paciente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        id_tratamiento INT NULL,
        estado_reserva TEXT NOT NULL,
        fecha_hora_inicio TIMESTAMP NOT NULL,
        fecha_hora_fin TIMESTAMP NOT NULL
      );
      CREATE TABLE sesiones (
        id_sesion INT PRIMARY KEY,
        id_reserva INT NOT NULL,
        estado_sesion TEXT NOT NULL
      );

      INSERT INTO roles (id_rol, nombre_rol) VALUES (1, 'ADMIN'), (2, 'TERAPEUTA'), (3, 'PADRE');
      INSERT INTO usuarios (id_usuario, codigo_usuario, activo) VALUES
        (1, 'a001', true),
        (101, 't101', true),
        (202, 't202', true),
        (303, 'p303', true);
      INSERT INTO usuario_roles (id_usuario, id_rol, activo) VALUES
        (1, 1, true),
        (101, 2, true),
        (202, 2, true),
        (303, 3, true);
      INSERT INTO tutores (id_tutor, id_usuario) VALUES (30, 303);
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES (10, 101), (20, 202);
      INSERT INTO pacientes (id_paciente, id_tutor, nombres, apellidos) VALUES
        (55, 30, 'Lucia', 'Perez'),
        (56, 30, 'Mateo', 'Perez');
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES (500, 55), (501, 56);

      -- Terapeuta A tuvo una sesión introductoria FINALIZADA con id_tratamiento NULL para paciente 55
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, estado_reserva, fecha_hora_inicio, fecha_hora_fin)
      VALUES (1001, 55, 10, NULL, 'COMPLETADA', '2026-01-10 10:00:00', '2026-01-10 10:45:00');
      INSERT INTO sesiones (id_sesion, id_reserva, estado_sesion)
      VALUES (2001, 1001, 'FINALIZADA');

      -- Terapeuta B tiene un plan ACTIVO para paciente 55 y no hay reserva posterior de B para paciente 55
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio)
      VALUES (3001, 500, 20, 'ACTIVO', '2026-01-15');

      -- Reserva/sesión propia de B (en otro paciente) para verificar que A no ve sesiones de B
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, estado_reserva, fecha_hora_inicio, fecha_hora_fin)
      VALUES (1002, 56, 20, NULL, 'COMPLETADA', '2026-01-12 11:00:00', '2026-01-12 11:45:00');
      INSERT INTO sesiones (id_sesion, id_reserva, estado_sesion)
      VALUES (2002, 1002, 'FINALIZADA');
    `);

    const mutablePool = pool as unknown as {
      query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number }>;
    };
    const originalQuery = mutablePool.query;
    const executedQueries: string[] = [];

    mutablePool.query = async (sql: string, params?: unknown[]) => {
      executedQueries.push(sql);
      const res = await db.query(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    };

    try {
      // 1. appendPatientScope + canAccessPatient: A no puede leer roster/ficha de paciente 55; B sí puede
      assert.equal(await canAccessPatient(therapistA as never, 55), false);
      assert.equal(await canAccessPatient(therapistB as never, 55), true);
      assert.equal(await canAccessPatient(adminUser as never, 55), true);
      assert.equal(await canAccessPatient(parentUser as never, 55), true);

      const rosterParamsA: unknown[] = [];
      const rosterScopeA = appendPatientScope(rosterParamsA, therapistA, 'p.id_paciente');
      const rosterA = await mutablePool.query(
        `SELECT p.id_paciente FROM pacientes p WHERE p.id_paciente = 55${rosterScopeA}`,
        rosterParamsA,
      );
      assert.equal(rosterA.rows.length, 0);

      const rosterParamsB: unknown[] = [];
      const rosterScopeB = appendPatientScope(rosterParamsB, therapistB, 'p.id_paciente');
      const rosterB = await mutablePool.query(
        `SELECT p.id_paciente FROM pacientes p WHERE p.id_paciente = 55${rosterScopeB}`,
        rosterParamsB,
      );
      assert.deepEqual(rosterB.rows, [{ id_paciente: 55 }]);

      // 2. appendSessionScope: A conserva lectura solo de su propia reserva/sesión (1001) y no ve la de B (1002)
      const sessionParamsA: unknown[] = [];
      const sessionScopeA = appendSessionScope(sessionParamsA, therapistA, 'r');
      const sessionsA = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE 1=1${sessionScopeA} ORDER BY r.id_reserva`,
        sessionParamsA,
      );
      assert.deepEqual(sessionsA.rows, [{ id_reserva: 1001 }]);

      const sessionParamsB: unknown[] = [];
      const sessionScopeB = appendSessionScope(sessionParamsB, therapistB, 'r');
      const sessionsB = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE 1=1${sessionScopeB} ORDER BY r.id_reserva`,
        sessionParamsB,
      );
      assert.deepEqual(sessionsB.rows, [{ id_reserva: 1001 }, { id_reserva: 1002 }]);

      const sessionParamsAdmin: unknown[] = [];
      const sessionScopeAdmin = appendSessionScope(sessionParamsAdmin, adminUser, 'r');
      const sessionsAdmin = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE 1=1${sessionScopeAdmin} ORDER BY r.id_reserva`,
        sessionParamsAdmin,
      );
      assert.deepEqual(sessionsAdmin.rows, [{ id_reserva: 1001 }, { id_reserva: 1002 }]);

      const sessionParamsParent: unknown[] = [];
      const sessionScopeParent = appendSessionScope(sessionParamsParent, parentUser, 'r');
      const sessionsParent = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE 1=1${sessionScopeParent} ORDER BY r.id_reserva`,
        sessionParamsParent,
      );
      assert.deepEqual(sessionsParent.rows, [{ id_reserva: 1001 }, { id_reserva: 1002 }]);

      // 3. Ruta de servicio real usada por POST /api/v1/tratamientos: debe rechazar antes del INSERT
      await assert.rejects(
        () =>
          pacientesService.crearTratamiento(
            {
              id_paciente: 55,
              objetivo_general: 'Plan duplicado tras traspaso',
            },
            therapistA as never,
          ),
        /Paciente no encontrado/i,
      );

      const insertQueries = executedQueries.filter((sql) => /^\s*INSERT\s+INTO\s+tratamientos/i.test(sql));
      assert.equal(insertQueries.length, 0, 'No debe ejecutarse INSERT INTO tratamientos para el terapeuta anterior');
    } finally {
      mutablePool.query = originalQuery;
      await db.close();
    }
  });

  it('revokes A patient/roster/plan-creation access after closing own plan (ALTA), while preserving A own-session read', async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE TABLE roles (
        id_rol INT PRIMARY KEY,
        nombre_rol TEXT NOT NULL
      );
      CREATE TABLE usuarios (
        id_usuario INT PRIMARY KEY,
        codigo_usuario TEXT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE usuario_roles (
        id_usuario INT NOT NULL,
        id_rol INT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE tutores (
        id_tutor INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE terapeutas (
        id_terapeuta INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE pacientes (
        id_paciente INT PRIMARY KEY,
        id_tutor INT NOT NULL,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL
      );
      CREATE TABLE expedientes (
        id_expediente INT PRIMARY KEY,
        id_paciente INT NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento SERIAL PRIMARY KEY,
        id_expediente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        estado_tratamiento TEXT NOT NULL,
        fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
        fecha_fin DATE NULL,
        id_sesion_origen INT NULL
      );
      CREATE TABLE reservas (
        id_reserva INT PRIMARY KEY,
        id_paciente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        id_tratamiento INT NULL,
        estado_reserva TEXT NOT NULL,
        fecha_hora_inicio TIMESTAMP NOT NULL,
        fecha_hora_fin TIMESTAMP NOT NULL
      );
      CREATE TABLE sesiones (
        id_sesion INT PRIMARY KEY,
        id_reserva INT NOT NULL,
        estado_sesion TEXT NOT NULL
      );

      INSERT INTO roles (id_rol, nombre_rol) VALUES (1, 'ADMIN'), (2, 'TERAPEUTA'), (3, 'PADRE');
      INSERT INTO usuarios (id_usuario, codigo_usuario, activo) VALUES
        (101, 't101', true),
        (303, 'p303', true);
      INSERT INTO usuario_roles (id_usuario, id_rol, activo) VALUES
        (101, 2, true),
        (303, 3, true);
      INSERT INTO tutores (id_tutor, id_usuario) VALUES (30, 303);
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES (10, 101);
      INSERT INTO pacientes (id_paciente, id_tutor, nombres, apellidos) VALUES
        (57, 30, 'Sofia', 'Perez');
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES (502, 57);

      -- Terapeuta A tuvo una sesión introductoria FINALIZADA con id_tratamiento NULL para paciente 57
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, estado_reserva, fecha_hora_inicio, fecha_hora_fin)
      VALUES (1003, 57, 10, NULL, 'COMPLETADA', '2026-01-10 10:00:00', '2026-01-10 10:45:00');
      INSERT INTO sesiones (id_sesion, id_reserva, estado_sesion)
      VALUES (2003, 1003, 'FINALIZADA');

      -- Plan propio terminal ALTA de A cuya fecha_fin es posterior a la sesión introductoria
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio, fecha_fin)
      VALUES (3002, 502, 10, 'ALTA', '2026-01-11', '2026-01-20');
    `);

    const mutablePool = pool as unknown as {
      query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number }>;
    };
    const originalQuery = mutablePool.query;
    const executedQueries: string[] = [];

    mutablePool.query = async (sql: string, params?: unknown[]) => {
      executedQueries.push(sql);
      const res = await db.query(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    };

    try {
      assert.equal(await canAccessPatient(therapistA as never, 57), false);

      const sessionParamsA: unknown[] = [];
      const sessionScopeA = appendSessionScope(sessionParamsA, therapistA, 'r');
      const sessionsA = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE r.id_paciente = 57${sessionScopeA} ORDER BY r.id_reserva`,
        sessionParamsA,
      );
      assert.deepEqual(sessionsA.rows, [{ id_reserva: 1003 }]);

      await assert.rejects(
        () =>
          pacientesService.crearTratamiento(
            {
              id_paciente: 57,
              objetivo_general: 'Plan nuevo tras alta',
            },
            therapistA as never,
          ),
        /Paciente no encontrado/i,
      );

      const insertQueries = executedQueries.filter((sql) => /^\s*INSERT\s+INTO\s+tratamientos/i.test(sql));
      assert.equal(insertQueries.length, 0, 'No debe ejecutarse INSERT INTO tratamientos tras cierre ALTA');
    } finally {
      mutablePool.query = originalQuery;
      await db.close();
    }
  });

  it('keeps A revoked when B closes handoff plan with ALTA or ABANDONO while A plan stays ACTIVO, and restores A on newer ACTIVO plan', async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE TABLE roles (
        id_rol INT PRIMARY KEY,
        nombre_rol TEXT NOT NULL
      );
      CREATE TABLE usuarios (
        id_usuario INT PRIMARY KEY,
        codigo_usuario TEXT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE usuario_roles (
        id_usuario INT NOT NULL,
        id_rol INT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE tutores (
        id_tutor INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE terapeutas (
        id_terapeuta INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE pacientes (
        id_paciente INT PRIMARY KEY,
        id_tutor INT NOT NULL,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL
      );
      CREATE TABLE expedientes (
        id_expediente INT PRIMARY KEY,
        id_paciente INT NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento SERIAL PRIMARY KEY,
        id_expediente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        estado_tratamiento TEXT NOT NULL,
        fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
        fecha_fin DATE NULL,
        id_sesion_origen INT NULL
      );
      CREATE TABLE reservas (
        id_reserva INT PRIMARY KEY,
        id_paciente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        id_tratamiento INT NULL,
        estado_reserva TEXT NOT NULL,
        fecha_hora_inicio TIMESTAMP NOT NULL,
        fecha_hora_fin TIMESTAMP NOT NULL
      );
      CREATE TABLE sesiones (
        id_sesion INT PRIMARY KEY,
        id_reserva INT NOT NULL,
        estado_sesion TEXT NOT NULL
      );

      INSERT INTO roles (id_rol, nombre_rol) VALUES (1, 'ADMIN'), (2, 'TERAPEUTA'), (3, 'PADRE');
      INSERT INTO usuarios (id_usuario, codigo_usuario, activo) VALUES
        (101, 't101', true),
        (202, 't202', true),
        (303, 'p303', true);
      INSERT INTO usuario_roles (id_usuario, id_rol, activo) VALUES
        (101, 2, true),
        (202, 2, true),
        (303, 3, true);
      INSERT INTO tutores (id_tutor, id_usuario) VALUES (30, 303);
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES (10, 101), (20, 202);
      INSERT INTO pacientes (id_paciente, id_tutor, nombres, apellidos) VALUES
        (58, 30, 'Diego', 'Perez');
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES (503, 58);

      -- Plan inicial ACTIVO de A (3010) y sesión propia de A (1010)
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio)
      VALUES (3010, 503, 10, 'ACTIVO', '2026-01-05');
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, estado_reserva, fecha_hora_inicio, fecha_hora_fin)
      VALUES (1010, 58, 10, 3010, 'COMPLETADA', '2026-01-06 10:00:00', '2026-01-06 10:45:00');
      INSERT INTO sesiones (id_sesion, id_reserva, estado_sesion)
      VALUES (2010, 1010, 'FINALIZADA');

      -- Handoff a B con plan ACTIVO más nuevo (3011)
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio)
      VALUES (3011, 503, 20, 'ACTIVO', '2026-01-10');
    `);

    const mutablePool = pool as unknown as {
      query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number }>;
    };
    const originalQuery = mutablePool.query;

    mutablePool.query = async (sql: string, params?: unknown[]) => {
      const res = await db.query(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    };

    try {
      // 1. Handoff B activo: A sin acceso general, B con acceso, A conserva lectura de su sesión 1010
      assert.equal(await canAccessPatient(therapistA as never, 58), false);
      assert.equal(await canAccessPatient(therapistB as never, 58), true);

      // 2. B cierra su plan con ALTA mientras el plan 3010 de A sigue ACTIVO: A no recupera acceso
      await db.query(`UPDATE tratamientos SET estado_tratamiento = 'ALTA', fecha_fin = '2026-01-20' WHERE id_tratamiento = 3011`);
      assert.equal(await canAccessPatient(therapistA as never, 58), false);
      assert.equal(await canAccessPatient(therapistB as never, 58), false);

      const sessionParamsAlta: unknown[] = [];
      const sessionScopeAlta = appendSessionScope(sessionParamsAlta, therapistA, 'r');
      const sessionsAlta = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE r.id_paciente = 58${sessionScopeAlta} ORDER BY r.id_reserva`,
        sessionParamsAlta,
      );
      assert.deepEqual(sessionsAlta.rows, [{ id_reserva: 1010 }]);

      await assert.rejects(
        () =>
          pacientesService.crearTratamiento(
            { id_paciente: 58, objetivo_general: 'Reabrir tras ALTA de B' },
            therapistA as never,
          ),
        /Paciente no encontrado/i,
      );

      // 3. B cierra su plan con ABANDONO mientras el plan 3010 de A sigue ACTIVO: A tampoco recupera acceso
      await db.query(`UPDATE tratamientos SET estado_tratamiento = 'ABANDONO', fecha_fin = '2026-01-21' WHERE id_tratamiento = 3011`);
      assert.equal(await canAccessPatient(therapistA as never, 58), false);

      const sessionParamsAbandono: unknown[] = [];
      const sessionScopeAbandono = appendSessionScope(sessionParamsAbandono, therapistA, 'r');
      const sessionsAbandono = await mutablePool.query(
        `SELECT r.id_reserva FROM reservas r WHERE r.id_paciente = 58${sessionScopeAbandono} ORDER BY r.id_reserva`,
        sessionParamsAbandono,
      );
      assert.deepEqual(sessionsAbandono.rows, [{ id_reserva: 1010 }]);

      await assert.rejects(
        () =>
          pacientesService.crearTratamiento(
            { id_paciente: 58, objetivo_general: 'Reabrir tras ABANDONO de B' },
            therapistA as never,
          ),
        /Paciente no encontrado/i,
      );

      // 4. Retorno posterior a A con un plan ACTIVO más nuevo (3012): se restaura el acceso normal de A
      await db.query(
        `INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio)
         VALUES (3012, 503, 10, 'ACTIVO', '2026-02-01')`,
      );
      assert.equal(await canAccessPatient(therapistA as never, 58), true);
      const rosterParamsA: unknown[] = [];
      const rosterScopeA = appendPatientScope(rosterParamsA, therapistA, 'p.id_paciente');
      const rosterA = await mutablePool.query(
        `SELECT p.id_paciente FROM pacientes p WHERE p.id_paciente = 58${rosterScopeA}`,
        rosterParamsA,
      );
      assert.deepEqual(rosterA.rows, [{ id_paciente: 58 }]);
    } finally {
      mutablePool.query = originalQuery;
      await db.close();
    }
  });

  it('allows new therapist first intro session after prior terminal plan of another therapist, but blocks intro session when other therapist has posterior terminal plan', async () => {
    const db = new PGlite();
    await db.exec(`
      CREATE TABLE roles (
        id_rol INT PRIMARY KEY,
        nombre_rol TEXT NOT NULL
      );
      CREATE TABLE usuarios (
        id_usuario INT PRIMARY KEY,
        codigo_usuario TEXT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE usuario_roles (
        id_usuario INT NOT NULL,
        id_rol INT NOT NULL,
        activo BOOLEAN NOT NULL DEFAULT true
      );
      CREATE TABLE tutores (
        id_tutor INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE terapeutas (
        id_terapeuta INT PRIMARY KEY,
        id_usuario INT NOT NULL
      );
      CREATE TABLE pacientes (
        id_paciente INT PRIMARY KEY,
        id_tutor INT NOT NULL,
        nombres TEXT NOT NULL,
        apellidos TEXT NOT NULL
      );
      CREATE TABLE expedientes (
        id_expediente INT PRIMARY KEY,
        id_paciente INT NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento SERIAL PRIMARY KEY,
        id_expediente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        estado_tratamiento TEXT NOT NULL,
        fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
        fecha_fin DATE NULL,
        id_sesion_origen INT NULL
      );
      CREATE TABLE reservas (
        id_reserva INT PRIMARY KEY,
        id_paciente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        id_tratamiento INT NULL,
        estado_reserva TEXT NOT NULL,
        fecha_hora_inicio TIMESTAMP NOT NULL,
        fecha_hora_fin TIMESTAMP NOT NULL
      );
      CREATE TABLE sesiones (
        id_sesion INT PRIMARY KEY,
        id_reserva INT NOT NULL,
        estado_sesion TEXT NOT NULL
      );

      INSERT INTO roles (id_rol, nombre_rol) VALUES (1, 'ADMIN'), (2, 'TERAPEUTA'), (3, 'PADRE');
      INSERT INTO usuarios (id_usuario, codigo_usuario, activo) VALUES
        (101, 't101', true),
        (202, 't202', true),
        (303, 'p303', true);
      INSERT INTO usuario_roles (id_usuario, id_rol, activo) VALUES
        (101, 2, true),
        (202, 2, true),
        (303, 3, true);
      INSERT INTO tutores (id_tutor, id_usuario) VALUES (30, 303);
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES (10, 101), (20, 202);
      INSERT INTO pacientes (id_paciente, id_tutor, nombres, apellidos) VALUES
        (59, 30, 'Elena', 'Perez');
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES (504, 59);

      -- Plan terminal ANTERIOR de A (fecha_inicio 2026-01-02, ALTA)
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio, fecha_fin)
      VALUES (3020, 504, 10, 'ALTA', '2026-01-02', '2026-01-08');

      -- Primera sesión introductoria de B (posterior al plan terminal de A: 2026-01-15)
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, estado_reserva, fecha_hora_inicio, fecha_hora_fin)
      VALUES (1020, 59, 20, NULL, 'COMPLETADA', '2026-01-15 10:00:00', '2026-01-15 10:45:00');
      INSERT INTO sesiones (id_sesion, id_reserva, estado_sesion)
      VALUES (2020, 1020, 'FINALIZADA');
    `);

    const mutablePool = pool as unknown as {
      query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number }>;
    };
    const originalQuery = mutablePool.query;

    mutablePool.query = async (sql: string, params?: unknown[]) => {
      const res = await db.query(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    };

    try {
      // B tiene acceso por su primera sesión introductoria aunque A tuviera un plan terminal anterior
      assert.equal(await canAccessPatient(therapistB as never, 59), true);
      assert.equal(await canAccessPatient(therapistA as never, 59), false);

      // Si A crea un plan posterior (2026-01-20) y lo cierra en ABANDONO, B pierde acceso general
      await db.query(
        `INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio, fecha_fin)
         VALUES (3021, 504, 10, 'ABANDONO', '2026-01-20', '2026-01-25')`,
      );
      assert.equal(await canAccessPatient(therapistB as never, 59), false);
    } finally {
      mutablePool.query = originalQuery;
      await db.close();
    }
  });
});
