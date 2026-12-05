import { assertReaperturaPermitida } from '../../incidencias/incidencias.service.js';
import { registrarAuditoria } from '../../../core/audit/audit.service.js';
import { pool } from '../../../core/database.js';
import type { FiltrosSoporte, TicketSoporte, EstadoSoporte } from '../domain/soporte.js';

const normalizedState = `CASE
  WHEN estado IN ('NUEVA', 'ABIERTA') THEN 'RECIBIDA'
  WHEN estado IN ('EN ATENCION', 'LEIDA', 'LEÍDA', 'EN PROCESO', 'EN_PROCESO', 'EN_REVISION') THEN 'EN ATENCIÓN'
  WHEN estado IN ('ATENDIDA', 'SOLUCIONADA') THEN 'RESUELTA'
  ELSE estado END`;
const projection = `id_incidencia, ticket, tipo, COALESCE(NULLIF(titulo, ''), tipo) AS titulo, solicitud AS descripcion, rol_solicitante,
  prioridad, ${normalizedState} AS estado, fecha_creacion, fecha_actualizacion`;

export const soporteRepository = {
  async listar(filters: FiltrosSoporte) {
    const values: unknown[] = [];
    const where = ["area_destino = 'SOPORTE_TECNICO'"];
    for (const [column, value] of [['estado', filters.estado], ['prioridad', filters.prioridad]] as const) {
      if (value !== undefined) { values.push(value); where.push(`${column === 'estado' ? normalizedState : column} = $${values.length}`); }
    }
    if (filters.search) {
      values.push(`%${filters.search.replace(/[\\%_]/g, '\\$&')}%`);
      where.push(`(ticket ILIKE $${values.length} OR tipo ILIKE $${values.length} OR solicitud ILIKE $${values.length})`);
    }
    const predicate = where.join(' AND ');
    const total = await pool.query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM incidencias WHERE ${predicate}`, values);
    const result = await pool.query<TicketSoporte>(`SELECT ${projection} FROM incidencias WHERE ${predicate}
      ORDER BY fecha_creacion DESC, id_incidencia DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, filters.limit, filters.offset]);
    return { items: result.rows, total: total.rows[0].total };
  },
  async obtener(id: number) {
    const result = await pool.query<TicketSoporte>(`SELECT ${projection} FROM incidencias
      WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO'`, [id]);
    return result.rows[0];
  },
  async estado(id: number, estado: EstadoSoporte, idUsuarioActor: number) {
    if (!Number.isSafeInteger(idUsuarioActor) || idUsuarioActor <= 0) {
      throw new Error('Actor autenticado inválido.');
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const current = await client.query(`SELECT estado, fecha_actualizacion, fecha_creacion FROM incidencias WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' FOR UPDATE`, [id]);
      if (!current.rows[0]) { await client.query('COMMIT'); return undefined; }
      assertReaperturaPermitida(current.rows[0], estado);
      const result = await client.query<TicketSoporte>(`UPDATE incidencias SET estado = $2, fecha_actualizacion = now()
        WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' RETURNING ${projection}`, [id, estado]);
      await registrarAuditoria(client, {
        idUsuarioActor,
        tabla: 'incidencias',
        entidad: 'SOPORTE_INCIDENCIA',
        accion: 'UPDATE',
        datosAnteriores: {
          id_incidencia: id,
          estado: current.rows[0].estado,
          fecha_actualizacion: current.rows[0].fecha_actualizacion,
        },
        detalle: {
          id_incidencia: id,
          estado: result.rows[0].estado,
          fecha_actualizacion: result.rows[0].fecha_actualizacion,
        },
        enTransaccion: true,
      });
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  },
  async listarEscalamientos(idUsuario: number, pagination: { offset: number; limit: number }) {
    const predicate = "id_usuario = $1 AND rol_solicitante = 'SOPORTE_TECNICO' AND area_destino = 'ADMINISTRACION'";
    const total = await pool.query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM incidencias WHERE ${predicate}`, [idUsuario]);
    const result = await pool.query<TicketSoporte>(`SELECT ${projection} FROM incidencias WHERE ${predicate}
      ORDER BY fecha_creacion DESC, id_incidencia DESC LIMIT $2 OFFSET $3`,
    [idUsuario, pagination.limit, pagination.offset]);
    return { items: result.rows, total: total.rows[0].total };
  },
  async obtenerEscalamiento(id: number, idUsuario: number) {
    const result = await pool.query<TicketSoporte>(`SELECT ${projection} FROM incidencias
      WHERE id_incidencia = $1 AND id_usuario = $2 AND rol_solicitante = 'SOPORTE_TECNICO' AND area_destino = 'ADMINISTRACION'`,
    [id, idUsuario]);
    return result.rows[0];
  },
};
