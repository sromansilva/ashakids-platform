import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { pool } from '../../backend/dist/core/database.js';
import {
  assertTherapistHasOwnSessionForPatient,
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

describe('therapist phoneme analytics scope (PGlite)', () => {
  const therapistA = { id_usuario: 101, rol: 'TERAPEUTA' as const };
  const therapistB = { id_usuario: 202, rol: 'TERAPEUTA' as const };
  const therapistC = { id_usuario: 303, rol: 'TERAPEUTA' as const };

  it('scopes evolucion-fonologica to own confirmed CLINICO evaluations in own sessions, preserves ex-therapist own-session read after handoff, and returns 404 without own session', async () => {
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
        id_tutor INT NOT NULL
      );
      CREATE TABLE expedientes (
        id_expediente INT PRIMARY KEY,
        id_paciente INT NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento INT PRIMARY KEY,
        id_expediente INT NOT NULL,
        id_terapeuta INT,
        estado_tratamiento TEXT NOT NULL,
        fecha_inicio TIMESTAMP NOT NULL DEFAULT now(),
        fecha_fin TIMESTAMP,
        id_sesion_origen INT
      );
      CREATE TABLE reservas (
        id_reserva INT PRIMARY KEY,
        id_paciente INT NOT NULL,
        id_terapeuta INT NOT NULL,
        id_tratamiento INT,
        fecha_hora_inicio TIMESTAMP NOT NULL,
        fecha_hora_fin TIMESTAMP NOT NULL,
        estado_reserva TEXT NOT NULL DEFAULT 'CONFIRMADA'
      );
      CREATE TABLE sesiones (
        id_sesion INT PRIMARY KEY,
        id_reserva INT NOT NULL,
        estado_sesion TEXT NOT NULL DEFAULT 'FINALIZADA'
      );
      CREATE TABLE evaluaciones_fonologicas (
        id_evaluacion INT PRIMARY KEY,
        id_sesion INT NOT NULL,
        id_paciente INT NOT NULL,
        origen_evaluacion TEXT NOT NULL,
        estado TEXT NOT NULL,
        resultado_clinico TEXT,
        id_usuario_revision INT,
        transcripcion_detectada TEXT,
        transcripcion_revisada TEXT,
        observacion_terapeuta TEXT,
        nota_rapida TEXT
      );
    `);

    await db.exec(`
      INSERT INTO roles (id_rol, nombre_rol) VALUES (1, 'TERAPEUTA');
      INSERT INTO usuarios (id_usuario, codigo_usuario, activo) VALUES
        (101, 't101', true),
        (202, 't202', true),
        (303, 't303', true);
      INSERT INTO usuario_roles (id_usuario, id_rol, activo) VALUES
        (101, 1, true),
        (202, 1, true),
        (303, 1, true);
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES
        (11, 101),
        (22, 202),
        (33, 303);
      INSERT INTO tutores (id_tutor, id_usuario) VALUES (1, 900);
      INSERT INTO pacientes (id_paciente, id_tutor) VALUES (1, 1), (2, 1);
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES (10, 1), (20, 2);

      -- Handoff: patient 1 was with A, now has ACTIVO plan with B
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, estado_tratamiento, fecha_inicio, fecha_fin, id_sesion_origen) VALUES
        (100, 10, 11, 'CERRADO', '2026-01-01T10:00:00Z', '2026-01-31T10:00:00Z', NULL),
        (101, 10, 22, 'ACTIVO', '2026-02-01T10:00:00Z', NULL, NULL);

      -- Session 1: A's own completed session for patient 1; B has current ACTIVO plan/reservation
      INSERT INTO reservas (id_reserva, id_paciente, id_terapeuta, id_tratamiento, fecha_hora_inicio, fecha_hora_fin, estado_reserva) VALUES
        (1001, 1, 11, 100, '2026-01-10T10:00:00Z', '2026-01-10T11:00:00Z', 'COMPLETADA'),
        (1002, 1, 22, 101, '2026-02-10T10:00:00Z', '2026-02-10T11:00:00Z', 'CONFIRMADA'),
        (1003, 2, 22, NULL, '2026-02-12T10:00:00Z', '2026-02-12T11:00:00Z', 'COMPLETADA');
      INSERT INTO sesiones (id_sesion, id_reserva) VALUES
        (501, 1001),
        (502, 1002),
        (503, 1003);

      -- Evaluations in A's session (501)
      INSERT INTO evaluaciones_fonologicas
        (id_evaluacion, id_sesion, id_paciente, origen_evaluacion, estado, resultado_clinico, id_usuario_revision, transcripcion_detectada, transcripcion_revisada, observacion_terapeuta, nota_rapida)
      VALUES
        (1, 501, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', 'ALCANZADO', 101, 'secret-raw-1', 'secret-rev-1', 'secret-obs-1', 'secret-note-1'),
        (2, 501, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', 'EN_PROCESO', 101, 'secret-raw-2', 'secret-rev-2', 'secret-obs-2', 'secret-note-2'),
        -- Excluded: PENDIENTE_REVISION
        (3, 501, 1, 'CLINICO', 'PENDIENTE_REVISION', 'ALCANZADO', 101, 'secret-raw-3', null, null, null),
        -- Excluded: LUDICO
        (4, 501, 1, 'LUDICO', 'CONFIRMADO_TERAPEUTA', 'ALCANZADO', 101, null, null, null, null),
        -- Excluded: reviewed by B in A's session
        (5, 501, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', 'ALCANZADO', 202, null, null, null, null),
        -- Excluded: NULL resultado_clinico
        (6, 501, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', NULL, 101, null, null, null, null);

      -- Evaluations in B's session (502)
      INSERT INTO evaluaciones_fonologicas
        (id_evaluacion, id_sesion, id_paciente, origen_evaluacion, estado, resultado_clinico, id_usuario_revision, transcripcion_detectada, observacion_terapeuta)
      VALUES
        (7, 502, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', 'ALCANZADO', 202, 'secret-b', 'obs-b'),
        -- Excluded for A: reviewed by A but in B's session
        (8, 502, 1, 'CLINICO', 'CONFIRMADO_TERAPEUTA', 'ALCANZADO', 101, 'secret-a-in-b', 'obs-a-in-b');
    `);

    const origQuery = pool.query.bind(pool);
    (pool as { query: typeof pool.query }).query = ((sql: string, params?: unknown[]) =>
      db.query(sql, params)) as typeof pool.query;

    try {
      // After handoff, A cannot open patient 1's full chart via canAccessPatient
      assert.equal(await canAccessPatient(therapistA, 1), false);

      // But A CAN pass assertTherapistHasOwnSessionForPatient for patient 1
      await assert.doesNotReject(() => assertTherapistHasOwnSessionForPatient(therapistA, 1));

      // A sees only their own confirmed CLINICO evaluations in session 501 (2 total, 1 alcanzado -> 50%)
      const resA = await pacientesService.getEvolucionFonologica(1, therapistA.id_usuario);
      assert.equal(resA.id_paciente, 1);
      assert.equal(resA.limite, 100);
      assert.equal(resA.limitado, false);
      assert.equal(resA.sesiones.length, 1);
      assert.deepEqual(
        {
          id_sesion: resA.sesiones[0].id_sesion,
          total: resA.sesiones[0].total,
          alcanzados: resA.sesiones[0].alcanzados,
          porcentaje_alcanzado: resA.sesiones[0].porcentaje_alcanzado,
        },
        {
          id_sesion: 501,
          total: 2,
          alcanzados: 1,
          porcentaje_alcanzado: 50,
        },
      );

      // Ensure no transcript or observations are serialized
      const serialized = JSON.stringify(resA);
      assert.equal(serialized.includes('secret-'), false);
      assert.equal(serialized.includes('transcripcion'), false);
      assert.equal(serialized.includes('observacion'), false);
      assert.equal(serialized.includes('nota_rapida'), false);

      // B sees only their own confirmed CLINICO evaluations in session 502 (1 total, 1 alcanzado -> 100%)
      await assert.doesNotReject(() => assertTherapistHasOwnSessionForPatient(therapistB, 1));
      const resB = await pacientesService.getEvolucionFonologica(1, therapistB.id_usuario);
      assert.equal(resB.sesiones.length, 1);
      assert.equal(resB.sesiones[0].id_sesion, 502);
      assert.equal(resB.sesiones[0].total, 1);
      assert.equal(resB.sesiones[0].alcanzados, 1);
      assert.equal(resB.sesiones[0].porcentaje_alcanzado, 100);

      // Therapist A has NO own session for patient 2 -> generic 404
      await assert.rejects(
        () => assertTherapistHasOwnSessionForPatient(therapistA, 2),
        (err: unknown) =>
          Boolean(err && typeof err === 'object' && (err as { status?: number }).status === 404 && (err as Error).message === 'Paciente no encontrado.'),
      );

      // Therapist C has NO own session for patient 1 -> generic 404
      await assert.rejects(
        () => assertTherapistHasOwnSessionForPatient(therapistC, 1),
        (err: unknown) =>
          Boolean(err && typeof err === 'object' && (err as { status?: number }).status === 404 && (err as Error).message === 'Paciente no encontrado.'),
      );
    } finally {
      (pool as { query: typeof pool.query }).query = origQuery;
      await db.close();
    }
  });
});
