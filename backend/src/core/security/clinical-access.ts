import type { Request } from 'express';
import type { AuthenticatedUser } from '../middleware/auth.middleware.js';
import { pool } from '../database.js';

type ScopedUser = Pick<AuthenticatedUser, 'id_usuario' | 'rol'>;

function fail(message: string, status = 404): Error {
  return Object.assign(new Error(message), { status });
}

export function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) throw fail('Acceso no autorizado.', 401);
  return req.user;
}

/** Appends a patient visibility constraint to a query using the caller's DB parameter array. */
export function appendPatientScope(
  params: unknown[],
  user: ScopedUser,
  patientExpression: string,
): string {
  if (user.rol === 'ADMIN') return '';
  params.push(user.id_usuario);
  const userParam = `$${params.length}`;

  if (user.rol === 'PADRE') {
    return ` AND EXISTS (
      SELECT 1 FROM pacientes scope_p
      JOIN tutores scope_tu ON scope_tu.id_tutor = scope_p.id_tutor
      WHERE scope_p.id_paciente = ${patientExpression}
        AND scope_tu.id_usuario = ${userParam}
    )`;
  }

  return ` AND EXISTS (
    SELECT 1 FROM terapeutas scope_ter
    WHERE scope_ter.id_usuario = ${userParam}
      AND (
        EXISTS (
          SELECT 1 FROM reservas scope_r
          WHERE scope_r.id_paciente = ${patientExpression}
            AND scope_r.id_terapeuta = scope_ter.id_terapeuta
            AND UPPER(COALESCE(scope_r.estado_reserva, '')) IN ('PENDIENTE', 'CONFIRMADA')
            AND scope_r.fecha_hora_fin >= NOW()
            AND (
              EXISTS (
                SELECT 1 FROM tratamientos scope_rtr
                WHERE scope_rtr.id_tratamiento = scope_r.id_tratamiento
                  AND scope_rtr.id_terapeuta = scope_ter.id_terapeuta
                  AND UPPER(COALESCE(scope_rtr.estado_tratamiento, '')) = 'ACTIVO'
                  AND NOT EXISTS (
                    SELECT 1 FROM tratamientos scope_r_tr2
                    JOIN expedientes scope_r_e2 ON scope_r_e2.id_expediente = scope_r_tr2.id_expediente
                    WHERE scope_r_e2.id_paciente = ${patientExpression}
                      AND scope_r_tr2.id_terapeuta <> scope_ter.id_terapeuta
                      AND UPPER(COALESCE(scope_r_tr2.estado_tratamiento, '')) IN ('ACTIVO', 'ALTA', 'ABANDONO')
                      AND scope_r_tr2.id_tratamiento > scope_rtr.id_tratamiento
                  )
              )
              OR (
                scope_r.id_tratamiento IS NULL
                AND NOT EXISTS (
                  SELECT 1 FROM tratamientos scope_ctr
                  JOIN expedientes scope_ce ON scope_ce.id_expediente = scope_ctr.id_expediente
                  WHERE scope_ce.id_paciente = ${patientExpression}
                    AND scope_ctr.id_terapeuta = scope_ter.id_terapeuta
                    AND UPPER(COALESCE(scope_ctr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                    AND NOT EXISTS (
                      SELECT 1 FROM tratamientos scope_atr
                      WHERE scope_atr.id_expediente = scope_ce.id_expediente
                        AND scope_atr.id_terapeuta = scope_ter.id_terapeuta
                        AND UPPER(COALESCE(scope_atr.estado_tratamiento, '')) = 'ACTIVO'
                        AND scope_atr.id_tratamiento > scope_ctr.id_tratamiento
                    )
                )
                AND NOT EXISTS (
                  SELECT 1 FROM tratamientos scope_otr
                  JOIN expedientes scope_oe ON scope_oe.id_expediente = scope_otr.id_expediente
                  WHERE scope_oe.id_paciente = ${patientExpression}
                    AND scope_otr.id_terapeuta <> scope_ter.id_terapeuta
                    AND (
                      UPPER(COALESCE(scope_otr.estado_tratamiento, '')) = 'ACTIVO'
                      OR (
                        UPPER(COALESCE(scope_otr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                        AND scope_otr.fecha_inicio > scope_r.fecha_hora_inicio::date
                      )
                    )
                )
              )
            )
            AND NOT EXISTS (
              SELECT 1 FROM reservas scope_r_other
              WHERE scope_r_other.id_paciente = ${patientExpression}
                AND scope_r_other.id_terapeuta <> scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_r_other.estado_reserva, '')) IN ('PENDIENTE', 'CONFIRMADA')
                AND scope_r_other.fecha_hora_fin >= NOW()
                AND (
                  scope_r_other.fecha_hora_inicio > scope_r.fecha_hora_inicio
                  OR (scope_r_other.fecha_hora_inicio = scope_r.fecha_hora_inicio AND scope_r_other.id_reserva > scope_r.id_reserva)
                )
                AND (
                  EXISTS (
                    SELECT 1 FROM tratamientos scope_ro_tr
                    WHERE scope_ro_tr.id_tratamiento = scope_r_other.id_tratamiento
                      AND scope_ro_tr.id_terapeuta = scope_r_other.id_terapeuta
                      AND UPPER(COALESCE(scope_ro_tr.estado_tratamiento, '')) = 'ACTIVO'
                  )
                  OR (
                    scope_r_other.id_tratamiento IS NULL
                    AND NOT EXISTS (
                      SELECT 1 FROM tratamientos scope_ro_ctr
                      JOIN expedientes scope_ro_ce ON scope_ro_ce.id_expediente = scope_ro_ctr.id_expediente
                      WHERE scope_ro_ce.id_paciente = ${patientExpression}
                        AND scope_ro_ctr.id_terapeuta = scope_r_other.id_terapeuta
                        AND UPPER(COALESCE(scope_ro_ctr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                        AND NOT EXISTS (
                          SELECT 1 FROM tratamientos scope_ro_atr
                          WHERE scope_ro_atr.id_expediente = scope_ro_ce.id_expediente
                            AND scope_ro_atr.id_terapeuta = scope_r_other.id_terapeuta
                            AND UPPER(COALESCE(scope_ro_atr.estado_tratamiento, '')) = 'ACTIVO'
                            AND scope_ro_atr.id_tratamiento > scope_ro_ctr.id_tratamiento
                        )
                    )
                  )
                )
            )
        )
        OR EXISTS (
          SELECT 1 FROM tratamientos scope_tr
          JOIN expedientes scope_e ON scope_e.id_expediente = scope_tr.id_expediente
          WHERE scope_e.id_paciente = ${patientExpression}
            AND scope_tr.id_terapeuta = scope_ter.id_terapeuta
            AND UPPER(COALESCE(scope_tr.estado_tratamiento, '')) = 'ACTIVO'
            AND NOT EXISTS (
              SELECT 1 FROM tratamientos scope_tr2
              JOIN expedientes scope_e2 ON scope_e2.id_expediente = scope_tr2.id_expediente
              WHERE scope_e2.id_paciente = ${patientExpression}
                AND scope_tr2.id_terapeuta <> scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_tr2.estado_tratamiento, '')) IN ('ACTIVO', 'ALTA', 'ABANDONO')
                AND scope_tr2.id_tratamiento > scope_tr.id_tratamiento
            )
            AND NOT EXISTS (
              SELECT 1 FROM reservas scope_r2
              WHERE scope_r2.id_paciente = ${patientExpression}
                AND scope_r2.id_terapeuta <> scope_ter.id_terapeuta
                AND (
                  (
                    UPPER(COALESCE(scope_r2.estado_reserva, '')) IN ('PENDIENTE', 'CONFIRMADA')
                    AND scope_r2.fecha_hora_fin >= NOW()
                  )
                  OR (
                    UPPER(COALESCE(scope_r2.estado_reserva, '')) = 'COMPLETADA'
                    AND scope_r2.fecha_hora_inicio > COALESCE(
                      (
                        SELECT scope_orig_r.fecha_hora_inicio
                        FROM sesiones scope_orig_s
                        JOIN reservas scope_orig_r ON scope_orig_r.id_reserva = scope_orig_s.id_reserva
                        WHERE scope_orig_s.id_sesion = scope_tr.id_sesion_origen
                      ),
                      scope_tr.fecha_inicio::timestamp
                    )
                  )
                )
                AND (
                  EXISTS (
                    SELECT 1 FROM tratamientos scope_r2tr
                    WHERE scope_r2tr.id_tratamiento = scope_r2.id_tratamiento
                      AND scope_r2tr.id_terapeuta = scope_r2.id_terapeuta
                      AND UPPER(COALESCE(scope_r2tr.estado_tratamiento, '')) = 'ACTIVO'
                  )
                  OR (
                    scope_r2.id_tratamiento IS NULL
                    AND NOT EXISTS (
                      SELECT 1 FROM tratamientos scope_r2ctr
                      JOIN expedientes scope_r2ce ON scope_r2ce.id_expediente = scope_r2ctr.id_expediente
                      WHERE scope_r2ce.id_paciente = ${patientExpression}
                        AND scope_r2ctr.id_terapeuta = scope_r2.id_terapeuta
                        AND UPPER(COALESCE(scope_r2ctr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                        AND NOT EXISTS (
                          SELECT 1 FROM tratamientos scope_r2atr
                          WHERE scope_r2atr.id_expediente = scope_r2ce.id_expediente
                            AND scope_r2atr.id_terapeuta = scope_r2.id_terapeuta
                            AND UPPER(COALESCE(scope_r2atr.estado_tratamiento, '')) = 'ACTIVO'
                            AND scope_r2atr.id_tratamiento > scope_r2ctr.id_tratamiento
                        )
                    )
                  )
                )
            )
        )
        OR EXISTS (
          SELECT 1 FROM sesiones scope_s
          JOIN reservas scope_ir ON scope_ir.id_reserva = scope_s.id_reserva
          WHERE scope_ir.id_paciente = ${patientExpression}
            AND scope_ir.id_terapeuta = scope_ter.id_terapeuta
            AND scope_ir.id_tratamiento IS NULL
            AND UPPER(COALESCE(scope_s.estado_sesion, '')) IN ('FINALIZADA', 'COMPLETADA')
            AND NOT EXISTS (
              SELECT 1 FROM tratamientos scope_any_act
              JOIN expedientes scope_any_e ON scope_any_e.id_expediente = scope_any_act.id_expediente
              WHERE scope_any_e.id_paciente = ${patientExpression}
                AND scope_any_act.id_terapeuta = scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_any_act.estado_tratamiento, '')) = 'ACTIVO'
            )
            AND NOT EXISTS (
              SELECT 1 FROM tratamientos scope_other_tr
              JOIN expedientes scope_other_e ON scope_other_e.id_expediente = scope_other_tr.id_expediente
              WHERE scope_other_e.id_paciente = ${patientExpression}
                AND scope_other_tr.id_terapeuta <> scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_other_tr.estado_tratamiento, '')) IN ('ACTIVO', 'ALTA', 'ABANDONO')
                AND COALESCE(
                  (
                    SELECT scope_other_orig_r.fecha_hora_inicio
                    FROM sesiones scope_other_orig_s
                    JOIN reservas scope_other_orig_r ON scope_other_orig_r.id_reserva = scope_other_orig_s.id_reserva
                    WHERE scope_other_orig_s.id_sesion = scope_other_tr.id_sesion_origen
                  ),
                  scope_other_tr.fecha_inicio::timestamp
                ) > scope_ir.fecha_hora_inicio
            )
            AND NOT EXISTS (
              SELECT 1 FROM tratamientos scope_self_ctr
              JOIN expedientes scope_self_ce ON scope_self_ce.id_expediente = scope_self_ctr.id_expediente
              WHERE scope_self_ce.id_paciente = ${patientExpression}
                AND scope_self_ctr.id_terapeuta = scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_self_ctr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                AND (
                  scope_self_ctr.fecha_fin IS NULL
                  OR scope_self_ctr.fecha_fin >= scope_ir.fecha_hora_inicio::date
                )
            )
            AND NOT EXISTS (
              SELECT 1 FROM reservas scope_newer_r
              WHERE scope_newer_r.id_paciente = ${patientExpression}
                AND scope_newer_r.id_terapeuta <> scope_ter.id_terapeuta
                AND UPPER(COALESCE(scope_newer_r.estado_reserva, '')) IN ('PENDIENTE', 'CONFIRMADA', 'COMPLETADA')
                AND (
                  scope_newer_r.fecha_hora_inicio > scope_ir.fecha_hora_inicio
                  OR (scope_newer_r.fecha_hora_inicio = scope_ir.fecha_hora_inicio AND scope_newer_r.id_reserva > scope_ir.id_reserva)
                )
                AND (
                  EXISTS (
                    SELECT 1 FROM tratamientos scope_nr_tr
                    WHERE scope_nr_tr.id_tratamiento = scope_newer_r.id_tratamiento
                      AND scope_nr_tr.id_terapeuta = scope_newer_r.id_terapeuta
                      AND UPPER(COALESCE(scope_nr_tr.estado_tratamiento, '')) = 'ACTIVO'
                  )
                  OR (
                    scope_newer_r.id_tratamiento IS NULL
                    AND NOT EXISTS (
                      SELECT 1 FROM tratamientos scope_nr_ctr
                      JOIN expedientes scope_nr_ce ON scope_nr_ce.id_expediente = scope_nr_ctr.id_expediente
                      WHERE scope_nr_ce.id_paciente = ${patientExpression}
                        AND scope_nr_ctr.id_terapeuta = scope_newer_r.id_terapeuta
                        AND UPPER(COALESCE(scope_nr_ctr.estado_tratamiento, '')) IN ('ALTA', 'ABANDONO')
                        AND NOT EXISTS (
                          SELECT 1 FROM tratamientos scope_nr_atr
                          WHERE scope_nr_atr.id_expediente = scope_nr_ce.id_expediente
                            AND scope_nr_atr.id_terapeuta = scope_newer_r.id_terapeuta
                            AND UPPER(COALESCE(scope_nr_atr.estado_tratamiento, '')) = 'ACTIVO'
                            AND scope_nr_atr.id_tratamiento > scope_nr_ctr.id_tratamiento
                        )
                    )
                  )
                )
            )
        )
      )
  )`;
}

/** Appends session visibility: current patient access OR therapist ownership of that session. */
export function appendSessionScope(
  params: unknown[],
  user: ScopedUser,
  reservationAlias = 'r',
): string {
  if (user.rol === 'ADMIN') return '';
  if (user.rol === 'PADRE') {
    return appendPatientScope(params, user, `${reservationAlias}.id_paciente`);
  }
  const patientScope = appendPatientScope(params, user, `${reservationAlias}.id_paciente`).replace(/^\s*AND\s+/, '');
  params.push(user.id_usuario);
  const ownerParam = `$${params.length}`;
  return ` AND (
    (${patientScope})
    OR EXISTS (
      SELECT 1 FROM terapeutas scope_st
      WHERE scope_st.id_usuario = ${ownerParam}
        AND scope_st.id_terapeuta = ${reservationAlias}.id_terapeuta
    )
  )`;
}

/** Appends appointment visibility; appointment ownership never follows client-supplied query IDs. */
export function appendReservationScope(
  params: unknown[],
  user: ScopedUser,
  reservationAlias = 'r',
): string {
  if (user.rol === 'ADMIN') return '';
  params.push(user.id_usuario);
  const userParam = `$${params.length}`;

  if (user.rol === 'PADRE') {
    return ` AND EXISTS (
      SELECT 1 FROM pacientes scope_p
      JOIN tutores scope_tu ON scope_tu.id_tutor = scope_p.id_tutor
      WHERE scope_p.id_paciente = ${reservationAlias}.id_paciente
        AND scope_tu.id_usuario = ${userParam}
    )`;
  }

  return ` AND EXISTS (
    SELECT 1 FROM terapeutas scope_ter
    WHERE scope_ter.id_usuario = ${userParam}
      AND scope_ter.id_terapeuta = ${reservationAlias}.id_terapeuta
  )`;
}

export async function getTherapistId(userId: number): Promise<number | null> {
  const result = await pool.query(
    `SELECT t.id_terapeuta
     FROM terapeutas t
     JOIN usuarios u ON u.id_usuario = t.id_usuario
     JOIN usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = true
     JOIN roles role ON role.id_rol = ur.id_rol AND role.nombre_rol = 'TERAPEUTA'
     WHERE t.id_usuario = $1 AND u.activo = true
     LIMIT 1;`,
    [userId],
  );
  return result.rows[0] ? Number(result.rows[0].id_terapeuta) : null;
}

export async function isActiveTherapist(therapistId: number): Promise<boolean> {
  if (!Number.isInteger(therapistId) || therapistId <= 0) return false;
  const result = await pool.query(
    `SELECT 1
     FROM terapeutas t
     JOIN usuarios u ON u.id_usuario = t.id_usuario AND u.activo = true
     LEFT JOIN usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = true
     LEFT JOIN roles role ON role.id_rol = ur.id_rol
     WHERE t.id_terapeuta = $1
       AND (role.nombre_rol = 'TERAPEUTA' OR u.codigo_usuario LIKE 't%')
     LIMIT 1;`,
    [therapistId],
  );
  return result.rows.length > 0;
}

export async function canAccessPatient(user: AuthenticatedUser, patientId: number): Promise<boolean> {
  if (!Number.isInteger(patientId) || patientId <= 0) return false;
  if (user.rol === 'ADMIN') {
    const result = await pool.query('SELECT 1 FROM pacientes WHERE id_paciente = $1 LIMIT 1;', [patientId]);
    return result.rows.length > 0;
  }
  const params: unknown[] = [patientId];
  const scope = appendPatientScope(params, user, 'p.id_paciente');
  const result = await pool.query(
    `SELECT 1 FROM pacientes p WHERE p.id_paciente = $1${scope} LIMIT 1;`,
    params,
  );
  return result.rows.length > 0;
}

export async function assertPatientAccess(user: AuthenticatedUser, patientId: number): Promise<void> {
  if (!(await canAccessPatient(user, patientId))) throw fail('Paciente no encontrado.');
}

export async function assertTherapistHasOwnSessionForPatient(user: AuthenticatedUser, patientId: number): Promise<void> {
  if (!Number.isInteger(patientId) || patientId <= 0) throw fail('Paciente no encontrado.');
  if (user.rol !== 'TERAPEUTA') throw fail('Paciente no encontrado.');
  const result = await pool.query(
    `SELECT 1
     FROM sesiones s
     JOIN reservas r ON r.id_reserva = s.id_reserva
     JOIN terapeutas t ON t.id_terapeuta = r.id_terapeuta
     WHERE r.id_paciente = $1
       AND t.id_usuario = $2
     LIMIT 1;`,
    [patientId, user.id_usuario],
  );
  if (!result.rows.length) throw fail('Paciente no encontrado.');
}

export async function assertPatientOwner(user: AuthenticatedUser, patientId: number): Promise<void> {
  if (!Number.isInteger(patientId) || patientId <= 0) throw fail('Paciente no encontrado.');
  if (user.rol === 'ADMIN') {
    const exists = await pool.query('SELECT 1 FROM pacientes WHERE id_paciente = $1 LIMIT 1;', [patientId]);
    if (!exists.rows.length) throw fail('Paciente no encontrado.');
    return;
  }
  if (user.rol !== 'PADRE') throw fail('Solo el padre o administración pueden reservar para este paciente.', 403);
  const result = await pool.query(
    `SELECT 1 FROM pacientes p
     JOIN tutores tu ON tu.id_tutor = p.id_tutor
     WHERE p.id_paciente = $1 AND tu.id_usuario = $2
     LIMIT 1;`,
    [patientId, user.id_usuario],
  );
  if (!result.rows.length) throw fail('Paciente no encontrado.');
}

export async function assertReservationAccess(user: AuthenticatedUser, reservationId: number): Promise<void> {
  if (!Number.isInteger(reservationId) || reservationId <= 0) throw fail('Cita no encontrada.');
  const params: unknown[] = [reservationId];
  const scope = appendReservationScope(params, user, 'r');
  const result = await pool.query(
    `SELECT 1 FROM reservas r WHERE r.id_reserva = $1${scope} LIMIT 1;`,
    params,
  );
  if (!result.rows.length) throw fail('Cita no encontrada.');
}

export async function assertSessionReadAccess(
  user: AuthenticatedUser,
  sessionId: number,
  options: { allowAdminReport?: boolean } = {},
): Promise<void> {
  if (!Number.isInteger(sessionId) || sessionId <= 0) throw fail('Sesión no encontrada.');
  if (user.rol === 'ADMIN' && !options.allowAdminReport) {
    throw fail('Administración solo puede consultar reportes clínicos disponibles.', 403);
  }
  const params: unknown[] = [sessionId];
  const scope = appendSessionScope(params, user, 'r');
  const result = await pool.query(
    `SELECT 1 FROM sesiones s
     JOIN reservas r ON r.id_reserva = s.id_reserva
     WHERE s.id_sesion = $1${scope}
     LIMIT 1;`,
    params,
  );
  if (!result.rows.length) throw fail('Sesión no encontrada.');
}

export async function canEditSession(user: AuthenticatedUser, sessionId: number): Promise<boolean> {
  if (!Number.isInteger(sessionId) || sessionId <= 0) return false;
  if (user.rol !== 'TERAPEUTA') return false;
  const params: unknown[] = [sessionId, user.id_usuario];
  const patientScope = appendPatientScope(params, user, 'r.id_paciente');
  const result = await pool.query(
    `SELECT 1 FROM sesiones s
     JOIN reservas r ON r.id_reserva = s.id_reserva
     JOIN terapeutas t ON t.id_terapeuta = r.id_terapeuta
     WHERE s.id_sesion = $1 AND t.id_usuario = $2${patientScope}
     LIMIT 1;`,
    params,
  );
  return result.rows.length > 0;
}

export async function assertSessionEditAccess(user: AuthenticatedUser, sessionId: number): Promise<void> {
  if (user.rol !== 'TERAPEUTA') throw fail('Solo el terapeuta asignado puede modificar esta sesión.', 403);
  if (!(await canEditSession(user, sessionId))) throw fail('Sesión no encontrada.');
}

export async function hasConsentForAI(
  patientId: number,
  tipo = 'EVALUACION_FONOLOGICA_IA',
): Promise<boolean> {
  if (!Number.isInteger(patientId) || patientId <= 0) return false;
  try {
    const result = await pool.query(
      `SELECT estado FROM public.consentimientos_ia
       WHERE id_paciente = $1 AND tipo_consentimiento = $2
       ORDER BY fecha_concesion DESC, id_consentimiento DESC
       LIMIT 1;`,
      [patientId, tipo],
    );
    return result.rows[0]?.estado === 'CONCEDIDO';
  } catch {
    return false;
  }
}
export async function getSessionPatientId(sessionId: number): Promise<number | null> {
  if (!Number.isInteger(sessionId) || sessionId <= 0) return null;
  const result = await pool.query(
    `SELECT r.id_paciente
     FROM sesiones s
     JOIN reservas r ON r.id_reserva = s.id_reserva
     WHERE s.id_sesion = $1
     LIMIT 1;`,
    [sessionId],
  );
  return result.rows[0] ? Number(result.rows[0].id_paciente) : null;
}

export async function assertConsentAccess(
  patientId: number,
  tipo = 'EVALUACION_FONOLOGICA_IA',
): Promise<void> {
  const granted = await hasConsentForAI(patientId, tipo);
  if (!granted) {
    throw Object.assign(
      new Error('CONSENT_REQUIRED: Se requiere la autorización explícita del tutor para evaluación asistida por IA (Ley 29733).'),
      { status: 403, code: 'CONSENT_REQUIRED' },
    );
  }
}
