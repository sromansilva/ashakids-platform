import { pool } from '../../../core/database.js';
import type { NotaIncidencia } from '../domain/nota.js';

export const notasRepository = {
  async listar(id: number, includeInternal: boolean) {
    const result = await pool.query<NotaIncidencia>(`SELECT n.id_nota, n.contenido, n.interna, n.fecha_creacion,
      CASE
        WHEN n.interna THEN 'Nota interna de soporte'
        WHEN EXISTS (
          SELECT 1
          FROM public.usuario_roles ur
          JOIN public.roles r ON r.id_rol = ur.id_rol
          WHERE ur.id_usuario = n.id_autor
            AND ur.activo = true
            AND UPPER(r.nombre_rol) = 'ADMIN'
        ) THEN 'Respuesta de Administración'
        ELSE 'Respuesta de soporte'
      END AS autor
      FROM incidencia_notas n
      WHERE n.id_incidencia = $1 AND ($2::boolean OR n.interna = false) ORDER BY n.id_nota`, [id, includeInternal]);
    return result.rows;
  },
  async agregar(id: number, autorId: number, contenido: string, interna: boolean) {
    const result = await pool.query<NotaIncidencia>(`WITH inserted AS (
      INSERT INTO incidencia_notas (id_incidencia, id_autor, contenido, interna)
      VALUES ($1, $2, $3, $4) RETURNING id_nota, id_autor, contenido, interna, fecha_creacion
    ) SELECT i.id_nota, i.contenido, i.interna, i.fecha_creacion,
      CASE
        WHEN i.interna THEN 'Nota interna de soporte'
        WHEN EXISTS (
          SELECT 1
          FROM public.usuario_roles ur
          JOIN public.roles r ON r.id_rol = ur.id_rol
          WHERE ur.id_usuario = i.id_autor
            AND ur.activo = true
            AND UPPER(r.nombre_rol) = 'ADMIN'
        ) THEN 'Respuesta de Administración'
        ELSE 'Respuesta de soporte'
      END AS autor
    FROM inserted i`,
    [id, autorId, contenido, interna]);
    return result.rows[0];
  },
  async listarSoporte(id: number): Promise<NotaIncidencia[] | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const lock = await client.query(
        `SELECT id_incidencia FROM incidencias WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' FOR UPDATE`,
        [id],
      );
      if (lock.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const result = await client.query<NotaIncidencia>(`SELECT n.id_nota, n.contenido, n.interna, n.fecha_creacion,
        CASE
          WHEN n.interna THEN 'Nota interna de soporte'
          WHEN EXISTS (
            SELECT 1
            FROM public.usuario_roles ur
            JOIN public.roles r ON r.id_rol = ur.id_rol
            WHERE ur.id_usuario = n.id_autor
              AND ur.activo = true
              AND UPPER(r.nombre_rol) = 'ADMIN'
          ) THEN 'Respuesta de Administración'
          ELSE 'Respuesta de soporte'
        END AS autor
        FROM incidencia_notas n
        WHERE n.id_incidencia = $1 ORDER BY n.id_nota`, [id]);
      await client.query('COMMIT');
      return result.rows;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
  async agregarSoporte(id: number, autorId: number, contenido: string, interna: boolean): Promise<NotaIncidencia | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const lock = await client.query(
        `SELECT id_incidencia FROM incidencias WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' FOR UPDATE`,
        [id],
      );
      if (lock.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const result = await client.query<NotaIncidencia>(`WITH inserted AS (
        INSERT INTO incidencia_notas (id_incidencia, id_autor, contenido, interna)
        VALUES ($1, $2, $3, $4) RETURNING id_nota, id_autor, contenido, interna, fecha_creacion
      ) SELECT i.id_nota, i.contenido, i.interna, i.fecha_creacion,
        CASE
          WHEN i.interna THEN 'Nota interna de soporte'
          WHEN EXISTS (
            SELECT 1
            FROM public.usuario_roles ur
            JOIN public.roles r ON r.id_rol = ur.id_rol
            WHERE ur.id_usuario = i.id_autor
              AND ur.activo = true
              AND UPPER(r.nombre_rol) = 'ADMIN'
          ) THEN 'Respuesta de Administración'
          ELSE 'Respuesta de soporte'
        END AS autor
      FROM inserted i`,
      [id, autorId, contenido, interna]);
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
  async listarEscalamientoSoporte(id: number, idUsuario: number): Promise<NotaIncidencia[] | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const lock = await client.query(
        `SELECT id_incidencia FROM incidencias
         WHERE id_incidencia = $1 AND id_usuario = $2 AND rol_solicitante = 'SOPORTE_TECNICO' AND area_destino = 'ADMINISTRACION'
         FOR UPDATE`,
        [id, idUsuario],
      );
      if (lock.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const result = await client.query<NotaIncidencia>(`SELECT n.id_nota, n.contenido, n.interna, n.fecha_creacion,
        CASE
          WHEN n.interna THEN 'Nota interna de soporte'
          WHEN EXISTS (
            SELECT 1
            FROM public.usuario_roles ur
            JOIN public.roles r ON r.id_rol = ur.id_rol
            WHERE ur.id_usuario = n.id_autor
              AND ur.activo = true
              AND UPPER(r.nombre_rol) = 'ADMIN'
          ) THEN 'Respuesta de Administración'
          ELSE 'Respuesta de soporte'
        END AS autor
        FROM incidencia_notas n
        WHERE n.id_incidencia = $1 AND n.interna = false ORDER BY n.id_nota`, [id]);
      await client.query('COMMIT');
      return result.rows;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
  async agregarEscalamientoSoporte(id: number, idUsuario: number, autorId: number, contenido: string): Promise<NotaIncidencia | null> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const lock = await client.query(
        `SELECT id_incidencia FROM incidencias
         WHERE id_incidencia = $1 AND id_usuario = $2 AND rol_solicitante = 'SOPORTE_TECNICO' AND area_destino = 'ADMINISTRACION'
         FOR UPDATE`,
        [id, idUsuario],
      );
      if (lock.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const result = await client.query<NotaIncidencia>(`WITH inserted AS (
        INSERT INTO incidencia_notas (id_incidencia, id_autor, contenido, interna)
        VALUES ($1, $2, $3, false) RETURNING id_nota, id_autor, contenido, interna, fecha_creacion
      ) SELECT i.id_nota, i.contenido, i.interna, i.fecha_creacion,
        CASE
          WHEN i.interna THEN 'Nota interna de soporte'
          WHEN EXISTS (
            SELECT 1
            FROM public.usuario_roles ur
            JOIN public.roles r ON r.id_rol = ur.id_rol
            WHERE ur.id_usuario = i.id_autor
              AND ur.activo = true
              AND UPPER(r.nombre_rol) = 'ADMIN'
          ) THEN 'Respuesta de Administración'
          ELSE 'Respuesta de soporte'
        END AS autor
      FROM inserted i`,
      [id, autorId, contenido]);
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
};
