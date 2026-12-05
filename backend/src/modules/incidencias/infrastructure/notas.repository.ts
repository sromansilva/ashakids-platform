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
};
