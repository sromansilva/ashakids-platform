import { pool } from '../../core/database.js';
import { registrarAuditoria } from '../../core/audit/audit.service.js';
import { adminService } from '../admin/services/admin.service.js';

export interface UserAccount {
  id_usuario: number;
  nombres: string;
  apellidos: string;
  email: string;
  codigo_usuario: string;
  activo: boolean;
  roles: string[];
  id_tutor: number | null;
  id_terapeuta: number | null;
  correo_bienvenida?: 'ENVIADO' | 'PENDIENTE' | 'NO_CONFIGURADO' | null;
}

export type UserCreateInput = {
  nombres: string;
  apellidos: string;
  email: string;
  rol: 'PADRE' | 'TERAPEUTA';
};

export type UserEditInput = Partial<Pick<UserAccount, 'nombres' | 'apellidos' | 'email' | 'activo'>>;

type UserFilters = { q?: string; rol?: string; activo?: boolean; limit?: number; offset?: number };

const accountSelect = `
  SELECT
    u.id_usuario,
    u.nombres,
    u.apellidos,
    u.email,
    u.codigo_usuario,
    u.activo,
    COALESCE((
      SELECT array_agg(DISTINCT r.nombre_rol ORDER BY r.nombre_rol)
      FROM usuario_roles ur
      JOIN roles r ON r.id_rol = ur.id_rol
      WHERE ur.id_usuario = u.id_usuario AND ur.activo = TRUE
    ), ARRAY['PADRE']::text[]) AS roles,
    tut.id_tutor,
    ter.id_terapeuta
  FROM usuarios u
  LEFT JOIN tutores tut ON u.id_usuario = tut.id_usuario
  LEFT JOIN terapeutas ter ON u.id_usuario = ter.id_usuario`;

function addFilters(filters: UserFilters, params: unknown[]): string {
  const clauses: string[] = [];
  if (filters.q) {
    params.push(`%${filters.q.toLowerCase()}%`);
    const placeholder = `$${params.length}`;
    clauses.push(`(LOWER(u.nombres) LIKE ${placeholder} OR LOWER(u.apellidos) LIKE ${placeholder} OR LOWER(u.email) LIKE ${placeholder} OR LOWER(u.codigo_usuario) LIKE ${placeholder})`);
  }
  if (filters.rol) {
    params.push(filters.rol.toUpperCase());
    const placeholder = `$${params.length}`;
    clauses.push(`EXISTS (
      SELECT 1 FROM usuario_roles ur_filter
      JOIN roles r_filter ON r_filter.id_rol = ur_filter.id_rol
      WHERE ur_filter.id_usuario = u.id_usuario AND ur_filter.activo = TRUE
        AND UPPER(r_filter.nombre_rol) = ${placeholder}
    )`);
  }
  if (filters.activo !== undefined) {
    params.push(filters.activo);
    clauses.push(`u.activo = $${params.length}`);
  }
  return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
}

function httpError(message: string, status: number): Error & { status: number } {
  return Object.assign(new Error(message), { status });
}

export class UsuariosService {
  async listar(filters: UserFilters = {}): Promise<{ items: UserAccount[]; total: number }> {
    const params: unknown[] = [];
    const where = addFilters(filters, params);
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;
    const pageParams = [...params, limit, offset];
    const [result, totalResult] = await Promise.all([
      pool.query(
        `${accountSelect} ${where} ORDER BY u.id_usuario ASC LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length};`,
        pageParams,
      ),
      pool.query(
        `SELECT COUNT(DISTINCT u.id_usuario) AS total FROM usuarios u ${where};`,
        params,
      ),
    ]);

    return {
      items: result.rows as UserAccount[],
      total: Number(totalResult.rows[0]?.total ?? 0),
    };
  }

  async detalle(key: number): Promise<UserAccount | null> {
    const result = await pool.query(`${accountSelect} WHERE u.id_usuario = $1 LIMIT 1;`, [key]);
    return (result.rows[0] as UserAccount | undefined) ?? null;
  }

  async crear(data: UserCreateInput, actorId?: number): Promise<UserAccount> {
    const invitation = data.rol === 'PADRE'
      ? await adminService.crearPadre(data, actorId)
      : await adminService.crearTerapeuta(data, actorId);
    const invitedAccount: unknown = invitation.cuenta;
    if (typeof invitedAccount !== 'object' || invitedAccount === null || !('id_usuario' in invitedAccount)) {
      throw new Error('La invitación se completó, pero no devolvió un identificador de cuenta válido.');
    }
    const rawId = invitedAccount.id_usuario;
    const id = typeof rawId === 'number' || typeof rawId === 'string' ? Number(rawId) : Number.NaN;
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error('La invitación se completó, pero no devolvió un identificador de cuenta válido.');
    }
    const account = await this.detalle(id);
    if (!account) throw new Error('La cuenta se creó, pero no se pudo recuperar su registro.');
    return { ...account, correo_bienvenida: invitation.correo_bienvenida };
  }

  async editar(key: number, data: UserEditInput, actorId?: number): Promise<UserAccount | null> {
    if (actorId !== undefined && actorId === key && data.activo === false) {
      throw httpError('No puedes desactivar tu propia cuenta.', 409);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const currentResult = await client.query(
        'SELECT id_usuario, activo FROM usuarios WHERE id_usuario = $1 LIMIT 1;',
        [key],
      );
      const current = currentResult.rows[0] as { id_usuario: number; activo: boolean } | undefined;
      if (!current) {
        await client.query('ROLLBACK');
        return null;
      }

      const email = data.email?.trim().toLowerCase();
      if (email) {
        const existing = await client.query(
          'SELECT id_usuario FROM usuarios WHERE LOWER(email) = LOWER($1) AND id_usuario <> $2 LIMIT 1;',
          [email, key],
        );
        if (existing.rows.length) throw httpError('Ese correo ya está asociado a otra cuenta.', 409);
      }

      const updated = await client.query(
        `UPDATE usuarios
         SET nombres = COALESCE($1, nombres),
             apellidos = COALESCE($2, apellidos),
             email = COALESCE($3, email),
             activo = COALESCE($4, activo)
         WHERE id_usuario = $5
         RETURNING id_usuario;`,
        [data.nombres, data.apellidos, email, data.activo, key],
      );
      if (!updated.rows.length) {
        await client.query('ROLLBACK');
        return null;
      }

      const camposModificados = (Object.keys(data) as Array<keyof UserEditInput>)
        .filter(field => data[field] !== undefined);
      const datosAnteriores = data.activo !== undefined ? { activo: current.activo } : null;
      const detalle: Record<string, unknown> = {
        campos_modificados: camposModificados,
        ...(data.activo !== undefined ? { activo: data.activo } : {}),
      };

      await registrarAuditoria(client, {
        idUsuarioActor: actorId ?? null,
        tabla: 'usuarios',
        entidad: key,
        accion: 'UPDATE',
        datosAnteriores,
        detalle,
        enTransaccion: true,
      });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return this.detalle(key);
  }
}

export const usuariosService = new UsuariosService();
