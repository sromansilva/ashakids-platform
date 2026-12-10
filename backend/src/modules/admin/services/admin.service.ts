import * as argon2 from '@node-rs/argon2';
import { randomBytes, randomInt } from 'node:crypto';
import { pool } from '../../../core/database.js';
import { settings } from '../../../core/config.js';
import { GmailService } from '../../../infrastructure/mailer/gmail.service.js';
import { createResetToken } from '../../../core/security/password-reset-token.js';
import { registrarAuditoria } from '../../../core/audit/audit.service.js';
import { projectSafeAuditChanges } from '../audit-details.js';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export interface CuentaItem {
  id_usuario: number;
  codigo_usuario: string;
  nombres: string;
  apellidos: string;
  email: string;
  activo: boolean;
  rol: string;
  creado_en?: string;
  id_tutor?: number | null;
  id_terapeuta?: number | null;
  tutor?: {
    id_tutor: number;
    parentesco: string | null;
    telefono: string | null;
    direccion: string | null;
  } | null;
  terapeuta?: {
    id_terapeuta: number;
    especialidad: string | null;
    anios_experiencia: number | null;
    idiomas: string | null;
  } | null;
}

export class AdminService {
  async getMe(userId: number) {
    const res = await pool.query(
      `SELECT id_usuario, codigo_usuario, email, nombres, apellidos, activo
       FROM usuarios WHERE id_usuario = $1 LIMIT 1;`,
      [userId]
    );
    if (res.rows.length === 0) {
      return null;
    }
    const u = res.rows[0];
    return {
      user: {
        id_usuario: u.id_usuario,
        codigo_usuario: u.codigo_usuario,
        email: u.email,
        nombres: u.nombres,
        apellidos: u.apellidos,
        activo: u.activo,
        roles: ['ADMIN'],
        id_tutor: null,
        id_terapeuta: null,
      },
      perfil_admin: null,
    };
  }

  async getCuentas(query?: { rol?: string; search?: string; activo?: boolean }) {
    let sql = `
      SELECT
        u.id_usuario,
        u.codigo_usuario,
        u.nombres,
        u.apellidos,
        u.email,
        u.activo,
        COALESCE(r.nombre_rol, 'PADRE') as rol,
        u.fecha_creacion as creado_en,
        tut.id_tutor,
        tut.parentesco,
        tut.telefono,
        tut.direccion,
        ter.id_terapeuta,
        ter.especialidad,
        ter.anios_experiencia,
        ter.idiomas
      FROM usuarios u
      LEFT JOIN usuario_roles ur ON u.id_usuario = ur.id_usuario AND ur.activo = true
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      LEFT JOIN tutores tut ON u.id_usuario = tut.id_usuario
      LEFT JOIN terapeutas ter ON u.id_usuario = ter.id_usuario
      WHERE 1=1
    `;
    const params: any[] = [];

    if (query?.rol) {
      params.push(query.rol.toUpperCase());
      sql += ` AND UPPER(COALESCE(r.nombre_rol, 'PADRE')) = $${params.length}`;
    }
    if (query?.activo !== undefined) {
      params.push(query.activo);
      sql += ` AND u.activo = $${params.length}`;
    }
    if (query?.search) {
      params.push(`%${query.search.toLowerCase()}%`);
      sql += ` AND (LOWER(u.nombres) LIKE $${params.length} OR LOWER(u.apellidos) LIKE $${params.length} OR LOWER(u.email) LIKE $${params.length} OR LOWER(u.codigo_usuario) LIKE $${params.length})`;
    }

    sql += ` ORDER BY u.id_usuario ASC;`;

    const result = await pool.query(sql, params);
    return {
      items: result.rows.map(r => ({
        id_usuario: r.id_usuario,
        codigo_usuario: r.codigo_usuario,
        nombres: r.nombres,
        apellidos: r.apellidos,
        email: r.email,
        activo: r.activo,
        rol: r.rol,
        creado_en: r.creado_en ? new Date(r.creado_en).toISOString() : new Date().toISOString(),
        id_tutor: r.id_tutor ?? null,
        id_terapeuta: r.id_terapeuta ?? null,
        tutor: r.id_tutor != null ? {
          id_tutor: r.id_tutor,
          parentesco: r.parentesco ?? null,
          telefono: r.telefono ?? null,
          direccion: r.direccion ?? null,
        } : null,
        terapeuta: r.id_terapeuta != null ? {
          id_terapeuta: r.id_terapeuta,
          especialidad: r.especialidad ?? null,
          anios_experiencia: r.anios_experiencia ?? null,
          idiomas: r.idiomas ?? null,
        } : null,
      })),
      total: result.rows.length,
    };
  }

  async getCuenta(id: number): Promise<CuentaItem | null> {
    const result = await pool.query(
      `SELECT
        u.id_usuario,
        u.codigo_usuario,
        u.nombres,
        u.apellidos,
        u.email,
        u.activo,
        COALESCE(r.nombre_rol, 'PADRE') as rol,
        u.fecha_creacion as creado_en,
        tut.id_tutor,
        tut.parentesco,
        tut.telefono,
        tut.direccion,
        ter.id_terapeuta,
        ter.especialidad,
        ter.anios_experiencia,
        ter.idiomas
      FROM usuarios u
      LEFT JOIN usuario_roles ur ON u.id_usuario = ur.id_usuario AND ur.activo = true
      LEFT JOIN roles r ON ur.id_rol = r.id_rol
      LEFT JOIN tutores tut ON u.id_usuario = tut.id_usuario
      LEFT JOIN terapeutas ter ON u.id_usuario = ter.id_usuario
      WHERE u.id_usuario = $1
      LIMIT 1;`,
      [id]
    );
    if (result.rows.length === 0) {
      return null;
    }
    const r = result.rows[0];
    return {
      id_usuario: r.id_usuario,
      codigo_usuario: r.codigo_usuario,
      nombres: r.nombres,
      apellidos: r.apellidos,
      email: r.email,
      activo: r.activo,
      rol: r.rol,
      creado_en: r.creado_en ? new Date(r.creado_en).toISOString() : new Date().toISOString(),
      id_tutor: r.id_tutor ?? null,
      id_terapeuta: r.id_terapeuta ?? null,
      tutor: r.id_tutor != null ? {
        id_tutor: r.id_tutor,
        parentesco: r.parentesco ?? null,
        telefono: r.telefono ?? null,
        direccion: r.direccion ?? null,
      } : null,
      terapeuta: r.id_terapeuta != null ? {
        id_terapeuta: r.id_terapeuta,
        especialidad: r.especialidad ?? null,
        anios_experiencia: r.anios_experiencia ?? null,
        idiomas: r.idiomas ?? null,
      } : null,
    };
  }

  async crearCuenta(data: any) {
    if (data.rol === 'TERAPEUTA') {
      const res = await this.crearTerapeuta(data);
      return res.cuenta;
    }
    const res = await this.crearPadre(data);
    return res.cuenta;
  }

  private async createInvitedAccount(
    data: any,
    role: 'PADRE' | 'TERAPEUTA' | 'SOPORTE_TECNICO',
    children: any[] = [],
    actorId?: number | null
  ) {
    const prefix = role === 'PADRE' ? 'p' : role === 'TERAPEUTA' ? 't' : 's';
    const codigo_usuario = `${prefix}${randomInt(10000, 100000)}`;
    const oneTimePassword = randomBytes(48);
    let password_hash: string;
    try {
      password_hash = await argon2.hash(oneTimePassword, { timeCost: 3, memoryCost: 65536, parallelism: 4 });
    } finally {
      oneTimePassword.fill(0);
    }
    const client = await pool.connect();
    let user: Record<string, unknown>;
    try {
      await client.query('BEGIN;');

      const emailNorm = String(data.email).trim().toLowerCase();
      const existing = await client.query(
        `SELECT id_usuario, codigo_usuario, email, activo FROM public.usuarios WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
        [emailNorm]
      );
      if (existing.rows.length > 0) {
        const userEx = existing.rows[0];
        if (userEx.activo) {
          throw Object.assign(
            new Error(`El correo '${emailNorm}' ya está registrado con el código ${userEx.codigo_usuario}. Puedes buscarlo en la lista de cuentas.`),
            { status: 409 }
          );
        } else {
          throw Object.assign(
            new Error(`El correo '${emailNorm}' ya pertenece a una cuenta suspendida o inactiva (${userEx.codigo_usuario}). Puedes reactivarla o eliminarla permanentemente desde la lista de cuentas.`),
            { status: 409 }
          );
        }
      }

      const userResult = await client.query(
        `INSERT INTO public.usuarios
          (nombres, apellidos, codigo_usuario, email, password_hash, activo, password_change_required, fecha_creacion)
         VALUES ($1, $2, $3, $4, $5, TRUE, TRUE, NOW())
         RETURNING id_usuario, codigo_usuario, email, nombres, apellidos, activo;`,
        [data.nombres, data.apellidos, codigo_usuario, emailNorm, password_hash],
      );
      user = userResult.rows[0] as Record<string, unknown>;
      const roleResult = await client.query(`SELECT id_rol FROM public.roles WHERE nombre_rol = $1 LIMIT 1;`, [role]);
      if (!roleResult.rows[0]) throw new Error(`No existe el rol requerido: ${role}.`);
      await client.query(
        `INSERT INTO public.usuario_roles (id_usuario, id_rol, fecha_asignacion, activo) VALUES ($1, $2, NOW(), TRUE);`,
        [user.id_usuario, roleResult.rows[0].id_rol],
      );

      if (role === 'PADRE') {
        const tutorResult = await client.query(
          `INSERT INTO public.tutores (id_usuario, parentesco, telefono, direccion)
           VALUES ($1, $2, $3, $4) RETURNING id_tutor;`,
          [user.id_usuario, data.parentesco || 'Padre', data.telefono || null, data.direccion || null],
        );
        const tutorId = Number(tutorResult.rows[0].id_tutor);
        for (const child of children) {
          if (!child.nombres_paciente || !child.apellidos_paciente || !child.fecha_nacimiento) {
            throw Object.assign(new Error('Completa los datos obligatorios de cada niño.'), { status: 400 });
          }
          await client.query(
            `INSERT INTO public.pacientes
              (id_tutor, nombres_paciente, apellidos_paciente, fecha_nacimiento, sexo, avatar_nombre, activo, fecha_registro)
             VALUES ($1, $2, $3, $4::date, COALESCE($5, 'M'), COALESCE($6, 'zorro'), TRUE, NOW());`,
            [tutorId, child.nombres_paciente, child.apellidos_paciente, child.fecha_nacimiento, child.sexo, child.avatar_nombre],
          );
        }
      } else if (role === 'TERAPEUTA') {
        const terRes = await client.query(
          `INSERT INTO public.terapeutas (id_usuario, especialidad, anios_experiencia, idiomas, descripcion_profesional)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id_terapeuta;`,
          [user.id_usuario, data.especialidad || 'Fonoaudiología', data.anios_experiencia ?? 3, data.idiomas || 'Español', data.descripcion_profesional || ''],
        );
        const newTerId = terRes.rows[0]?.id_terapeuta;
        if (newTerId) {
          await client.query(`
            INSERT INTO turnos_semanales (id_terapeuta, dia, hora)
            SELECT $1, d.dia, h.hora
            FROM (VALUES (1), (2), (3), (4), (5)) AS d(dia)
            CROSS JOIN (VALUES (9), (10), (11), (14), (15), (16)) AS h(hora)
            ON CONFLICT (id_terapeuta, dia, hora) DO NOTHING;
          `, [newTerId]);
        }
      }

      // Registro de auditoría dentro de la transacción de creación
      const accionCreacion = role === 'PADRE' ? 'CREAR_PADRE' : role === 'TERAPEUTA' ? 'CREAR_TERAP' : 'CREAR_SOP';
      await registrarAuditoria(
        client,
        {
          idUsuarioActor: actorId,
          tabla: 'usuarios',
          entidad: String(user.id_usuario),
          accion: accionCreacion,
          detalle: {
            id_usuario: Number(user.id_usuario),
            codigo_usuario: String(user.codigo_usuario),
            rol: role,
            ...(role === 'PADRE' ? { total_hijos: children.length } : {}),
          },
        },
        true
      );

      await client.query('COMMIT;');
    } catch (error: any) {
      await client.query('ROLLBACK;');
      if (error?.status) throw error;
      if (error?.code === '23505') {
        const constraint = error?.constraint;
        if (constraint === 'usuarios_email_key') {
          throw Object.assign(
            new Error(`El correo electrónico '${data.email}' ya se encuentra registrado en el sistema.`),
            { status: 409 }
          );
        }
        if (constraint === 'usuarios_codigo_usuario_key') {
          throw Object.assign(
            new Error('Conflicto con el código de usuario generado. Por favor, intenta de nuevo.'),
            { status: 409 }
          );
        }
        throw Object.assign(new Error('El registro ya existe en el sistema.'), { status: 409 });
      }
      throw error;
    } finally {
      client.release();
    }

    const token = createResetToken(Number(user.id_usuario), String(user.codigo_usuario), password_hash, 2);
    const origin = settings.PUBLIC_ORIGIN.replace(/\/+$/, '');
    const activationUrl = `${origin}/crear-contrasena?token=${encodeURIComponent(token)}`;
    let recipient = String(user.email ?? '').trim();
    if (recipient.endsWith('@ashakids.test') && settings.GMAIL_SENDER_EMAIL) recipient = settings.GMAIL_SENDER_EMAIL;
    let correo_bienvenida: 'ENVIADO' | 'PENDIENTE' | 'NO_CONFIGURADO' = 'PENDIENTE';
    if (recipient) {
      const mailResult = await GmailService.sendAccountActivationEmail({
        to: recipient,
        name: `${data.nombres} ${data.apellidos || ''}`.trim(),
        role: role === 'PADRE' ? 'Familia' : role === 'TERAPEUTA' ? 'Terapeuta' : 'Soporte Técnico',
        code: String(user.codigo_usuario),
        activationUrl,
      }).catch((error: unknown) => {
        console.warn('[AdminService] No se pudo enviar el enlace de activación:', error instanceof Error ? error.message : String(error));
        return null;
      });
      if (mailResult?.status === 'ENVIADO') correo_bienvenida = 'ENVIADO';
      else if (mailResult?.status === 'NO_CONFIGURADO') correo_bienvenida = 'NO_CONFIGURADO';
    }

    const shouldLogActivationLink = process.env.ENVIRONMENT === 'development' && process.env.DEV_LOG_ACTIVATION_LINKS === 'true';
    if (settings.ENVIRONMENT !== 'production') {
      console.log(`\n======================================================`);
      console.log(`[DEV ENLACE DE ACTIVACIÓN ASHAKIDS]`);
      console.log(`Cuenta: ${maskEmail(String(user.email))} (Código: ${user.codigo_usuario})`);
      if (shouldLogActivationLink) {
        console.log(`URL de activación: ${activationUrl}`);
      }
      console.log(`======================================================\n`);
    }

    return {
      message: role === 'PADRE' ? 'Cuenta familiar creada con éxito' : role === 'TERAPEUTA' ? 'Cuenta de terapeuta creada con éxito' : 'Cuenta de soporte técnico creada con éxito',
      cuenta: { ...user, rol: role },
      correo_bienvenida,
      activation_url: settings.ENVIRONMENT !== 'production' ? activationUrl : undefined,
    };
  }

  async reenviarActivacion(id: number, actorId?: number | null) {
    const result = await pool.query(`SELECT u.id_usuario, u.codigo_usuario, u.email, u.password_hash, u.nombres, u.apellidos, u.activo, u.password_change_required, r.nombre_rol
      FROM usuarios u LEFT JOIN usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = true
      LEFT JOIN roles r ON r.id_rol = ur.id_rol
      WHERE u.id_usuario = $1 AND r.nombre_rol IN ('PADRE', 'TERAPEUTA') LIMIT 1`, [id]);
    const user = result.rows[0];
    if (!user) { const err = new Error('Cuenta no encontrada.'); (err as any).status = 404; throw err; }
    if (user.activo !== true || user.password_change_required !== true) {
      const err = new Error('La cuenta no tiene una activacion pendiente.'); (err as any).status = 409; throw err;
    }
    const token = createResetToken(Number(user.id_usuario), String(user.codigo_usuario), String(user.password_hash), 2);
    const activationUrl = `${settings.PUBLIC_ORIGIN.replace(/\/+$/, '')}/crear-contrasena?token=${encodeURIComponent(token)}`;
    let recipient = String(user.email ?? '').trim();
    if (recipient.endsWith('@ashakids.test') && settings.GMAIL_SENDER_EMAIL) recipient = settings.GMAIL_SENDER_EMAIL;
    let correo_estado: 'ENVIADO' | 'PENDIENTE' | 'NO_CONFIGURADO' = 'PENDIENTE';
    if (recipient) {
      const mail = await GmailService.sendAccountActivationEmail({ to: recipient, name: `${user.nombres} ${user.apellidos || ''}`.trim(), role: user.nombre_rol === 'PADRE' ? 'Familia' : 'Terapeuta', code: String(user.codigo_usuario), activationUrl }).catch(() => null);
      if (mail?.status === 'ENVIADO' || mail?.status === 'NO_CONFIGURADO') correo_estado = mail.status;
    }

    const shouldLogActivationLink = process.env.ENVIRONMENT === 'development' && process.env.DEV_LOG_ACTIVATION_LINKS === 'true';
    if (settings.ENVIRONMENT !== 'production') {
      console.log(`\n======================================================`);
      console.log(`[DEV REENVÍO DE ACTIVACIÓN ASHAKIDS]`);
      console.log(`Cuenta: ${maskEmail(String(user.email))} (Código: ${user.codigo_usuario})`);
      if (shouldLogActivationLink) {
        console.log(`URL de activación: ${activationUrl}`);
      }
      console.log(`======================================================\n`);
    }

    await pool.query("UPDATE public.solicitudes_acceso_familia SET correo_estado = $2 WHERE id_usuario_creado = $1 AND estado = 'APROBADA'", [id, correo_estado]);

    await registrarAuditoria(
      pool,
      {
        idUsuarioActor: actorId,
        tabla: 'usuarios',
        entidad: String(id),
        accion: 'REENVIAR_ACT',
        detalle: {
          id_usuario: id,
          codigo_usuario: String(user.codigo_usuario),
          estado_envio: correo_estado,
        },
      },
      false
    );

    return {
      correo_estado,
      activation_url: settings.ENVIRONMENT !== 'production' ? activationUrl : undefined,
    };
  }

  async crearPadre(data: any, actorId?: number | null) {
    return this.createInvitedAccount(data, 'PADRE', [], actorId);
  }

  async crearTerapeuta(data: any, actorId?: number | null) {
    return this.createInvitedAccount(data, 'TERAPEUTA', [], actorId);
  }

  async crearSoporte(data: { nombres: string; apellidos: string; email: string }, actorId?: number | null) {
    return this.createInvitedAccount(data, 'SOPORTE_TECNICO', [], actorId);
  }

  async registrarFamilia(data: any, actorId?: number | null) {
    const result = await this.createInvitedAccount(data, 'PADRE', Array.isArray(data.hijos) ? data.hijos : [], actorId);
    return { ...result, message: 'Familia registrada con éxito' };
  }

  async actualizarCuenta(id: number, data: any, actorId?: number | null) {
    if (actorId === id && data.activo === false) {
      throw Object.assign(new Error('No puedes desactivar tu propia cuenta'), { status: 409 });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const currentRes = await client.query(
        `SELECT
          u.id_usuario,
          u.nombres,
          u.apellidos,
          u.email,
          u.activo,
          COALESCE(r.nombre_rol, 'PADRE') as rol
        FROM usuarios u
        LEFT JOIN usuario_roles ur ON u.id_usuario = ur.id_usuario AND ur.activo = true
        LEFT JOIN roles r ON ur.id_rol = r.id_rol
        WHERE u.id_usuario = $1
        FOR UPDATE OF u;`,
        [id]
      );
      if (currentRes.rows.length === 0) {
        throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
      }

      const currentUser = currentRes.rows[0];
      const currentRol = String(currentUser.rol || 'PADRE').toUpperCase();

      const hasTutorFields = data.parentesco !== undefined || data.telefono !== undefined || data.direccion !== undefined;
      const hasTerapeutaFields = data.especialidad !== undefined || data.anios_experiencia !== undefined || data.idiomas !== undefined;

      if (hasTutorFields && currentRol !== 'PADRE') {
        throw Object.assign(new Error('Los campos de tutor solo aplican a cuentas con rol PADRE.'), { status: 400 });
      }
      if (hasTerapeutaFields && currentRol !== 'TERAPEUTA') {
        throw Object.assign(new Error('Los campos de terapeuta solo aplican a cuentas con rol TERAPEUTA.'), { status: 400 });
      }

      let emailNorm: string | undefined;
      if (data.email !== undefined) {
        emailNorm = String(data.email).trim().toLowerCase();
        const existing = await client.query(
          `SELECT id_usuario FROM usuarios WHERE LOWER(email) = LOWER($1) AND id_usuario != $2 LIMIT 1;`,
          [emailNorm, id]
        );
        if (existing.rows.length > 0) {
          throw Object.assign(new Error(`El correo '${emailNorm}' ya está en uso por otra cuenta.`), { status: 409 });
        }
      }

      if (data.rol !== undefined) {
        const rolUpper = String(data.rol).trim().toUpperCase();
        if (actorId && actorId === id && rolUpper !== 'ADMIN') {
          throw Object.assign(
            new Error('Un administrador no puede retirarse a sí mismo el rol ADMIN.'),
            { status: 403 }
          );
        }
        if (rolUpper !== currentRol) {
          if (hasTutorFields || hasTerapeutaFields) {
            throw Object.assign(
              new Error('No se puede combinar un cambio de rol con campos de perfil en la misma solicitud.'),
              { status: 400 }
            );
          }
          const roleRes = await client.query(
            `SELECT id_rol FROM roles WHERE UPPER(nombre_rol) = $1 LIMIT 1;`,
            [rolUpper]
          );
          if (roleRes.rows.length === 0) {
            throw Object.assign(new Error('El rol especificado no existe.'), { status: 400 });
          }
          if (rolUpper === 'TERAPEUTA') {
            const therapistProfile = await client.query(
              `SELECT id_terapeuta FROM terapeutas WHERE id_usuario = $1 LIMIT 1;`,
              [id]
            );
            if (therapistProfile.rows.length === 0) {
              throw Object.assign(
                new Error('No se puede asignar el rol TERAPEUTA porque la cuenta no tiene un perfil de terapeuta registrado.'),
                { status: 409 }
              );
            }
          } else if (rolUpper === 'PADRE') {
            const tutorProfile = await client.query(
              `SELECT id_tutor FROM tutores WHERE id_usuario = $1 LIMIT 1;`,
              [id]
            );
            if (tutorProfile.rows.length === 0) {
              throw Object.assign(
                new Error('No se puede asignar el rol PADRE porque la cuenta no tiene un perfil de tutor registrado.'),
                { status: 409 }
              );
            }
          }
          await client.query(`UPDATE usuario_roles SET activo = false WHERE id_usuario = $1;`, [id]);
          await client.query(
            `INSERT INTO usuario_roles (id_usuario, id_rol, activo)
             VALUES ($1, $2, true)
             ON CONFLICT (id_usuario, id_rol) DO UPDATE SET activo = true, fecha_asignacion = NOW();`,
            [id, roleRes.rows[0].id_rol]
          );
          await registrarAuditoria(
            client,
            {
              idUsuarioActor: actorId,
              tabla: 'usuario_roles',
              entidad: String(id),
              accion: 'UPDATE',
              datosAnteriores: { rol: currentRol },
              detalle: { id_usuario: id, rol: rolUpper },
            },
            true
          );
        }
      }

      const changedUserFields: string[] = [];
      if (data.nombres !== undefined && data.nombres !== currentUser.nombres) changedUserFields.push('nombres');
      if (data.apellidos !== undefined && data.apellidos !== currentUser.apellidos) changedUserFields.push('apellidos');
      if (emailNorm !== undefined && emailNorm !== String(currentUser.email).toLowerCase()) changedUserFields.push('email');
      if (data.activo !== undefined && data.activo !== currentUser.activo) changedUserFields.push('activo');

      if (changedUserFields.length > 0) {
        await client.query(
          `UPDATE usuarios
           SET nombres = COALESCE($1, nombres),
               apellidos = COALESCE($2, apellidos),
               email = COALESCE($3, email),
               activo = COALESCE($4, activo)
           WHERE id_usuario = $5;`,
          [data.nombres ?? null, data.apellidos ?? null, emailNorm ?? null, data.activo ?? null, id]
        );
        await registrarAuditoria(
          client,
          {
            idUsuarioActor: actorId,
            tabla: 'usuarios',
            entidad: String(id),
            accion: 'UPDATE',
            detalle: { id_usuario: id, campos_modificados: changedUserFields },
          },
          true
        );
      }

      if (currentRol === 'PADRE' && hasTutorFields) {
        const tutorRes = await client.query(
          `SELECT id_tutor, parentesco, telefono, direccion FROM tutores WHERE id_usuario = $1 FOR UPDATE;`,
          [id]
        );
        if (tutorRes.rows.length === 0) {
          throw Object.assign(new Error('El perfil de tutor no existe para esta cuenta.'), { status: 404 });
        }
        const tutor = tutorRes.rows[0];
        const changedTutorFields: string[] = [];
        if (data.parentesco !== undefined && data.parentesco !== tutor.parentesco) changedTutorFields.push('parentesco');
        if (data.telefono !== undefined && data.telefono !== tutor.telefono) changedTutorFields.push('telefono');
        if (data.direccion !== undefined && data.direccion !== tutor.direccion) changedTutorFields.push('direccion');

        if (changedTutorFields.length > 0) {
          await client.query(
            `UPDATE tutores
             SET parentesco = CASE WHEN $1::boolean THEN $2 ELSE parentesco END,
                 telefono = CASE WHEN $3::boolean THEN $4 ELSE telefono END,
                 direccion = CASE WHEN $5::boolean THEN $6 ELSE direccion END
             WHERE id_tutor = $7;`,
            [
              data.parentesco !== undefined, data.parentesco ?? null,
              data.telefono !== undefined, data.telefono ?? null,
              data.direccion !== undefined, data.direccion ?? null,
              tutor.id_tutor,
            ]
          );
          await registrarAuditoria(
            client,
            {
              idUsuarioActor: actorId,
              tabla: 'tutores',
              entidad: String(tutor.id_tutor),
              accion: 'UPDATE',
              detalle: { id_usuario: id, id_tutor: tutor.id_tutor, campos_modificados: changedTutorFields },
            },
            true
          );
        }
      }

      if (currentRol === 'TERAPEUTA' && hasTerapeutaFields) {
        const terapeutaRes = await client.query(
          `SELECT id_terapeuta, especialidad, anios_experiencia, idiomas FROM terapeutas WHERE id_usuario = $1 FOR UPDATE;`,
          [id]
        );
        if (terapeutaRes.rows.length === 0) {
          throw Object.assign(new Error('El perfil de terapeuta no existe para esta cuenta.'), { status: 404 });
        }
        const terapeuta = terapeutaRes.rows[0];
        const changedTerapeutaFields: string[] = [];
        if (data.especialidad !== undefined && data.especialidad !== terapeuta.especialidad) changedTerapeutaFields.push('especialidad');
        if (data.anios_experiencia !== undefined && data.anios_experiencia !== terapeuta.anios_experiencia) changedTerapeutaFields.push('anios_experiencia');
        if (data.idiomas !== undefined && data.idiomas !== terapeuta.idiomas) changedTerapeutaFields.push('idiomas');

        if (changedTerapeutaFields.length > 0) {
          await client.query(
            `UPDATE terapeutas
             SET especialidad = CASE WHEN $1::boolean THEN $2 ELSE especialidad END,
                 anios_experiencia = CASE WHEN $3::boolean THEN $4 ELSE anios_experiencia END,
                 idiomas = CASE WHEN $5::boolean THEN $6 ELSE idiomas END
             WHERE id_terapeuta = $7;`,
            [
              data.especialidad !== undefined, data.especialidad ?? null,
              data.anios_experiencia !== undefined, data.anios_experiencia ?? null,
              data.idiomas !== undefined, data.idiomas ?? null,
              terapeuta.id_terapeuta,
            ]
          );
          await registrarAuditoria(
            client,
            {
              idUsuarioActor: actorId,
              tabla: 'terapeutas',
              entidad: String(terapeuta.id_terapeuta),
              accion: 'UPDATE',
              detalle: { id_usuario: id, id_terapeuta: terapeuta.id_terapeuta, campos_modificados: changedTerapeutaFields },
            },
            true
          );
        }
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    const cuenta = await this.getCuenta(id);
    return { message: 'Cuenta actualizada correctamente', cuenta };
  }

  async cambiarRol(id: number, nuevoRol: string, actorId?: number | null) {
    const rolUpper = nuevoRol.trim().toUpperCase();
    if (!['ADMIN', 'TERAPEUTA', 'PADRE', 'SOPORTE_TECNICO'].includes(rolUpper)) {
      throw Object.assign(new Error(`Rol inválido: ${nuevoRol}. Debe ser ADMIN, TERAPEUTA, PADRE o SOPORTE_TECNICO.`), { status: 400 });
    }
    if (actorId && actorId === id && rolUpper !== 'ADMIN') {
      throw Object.assign(
        new Error('Un administrador no puede retirarse a sí mismo el rol ADMIN.'),
        { status: 403 }
      );
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const userRes = await client.query(
        `SELECT u.id_usuario, r.nombre_rol AS rol_actual
         FROM usuarios u
         LEFT JOIN usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = true
         LEFT JOIN roles r ON r.id_rol = ur.id_rol
         WHERE u.id_usuario = $1
         ORDER BY ur.fecha_asignacion DESC NULLS LAST, ur.id_usuario_rol DESC NULLS LAST
         LIMIT 1
         FOR UPDATE OF u;`,
        [id]
      );
      if (!userRes.rows[0]) {
        throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
      }
      const rolAnterior = userRes.rows[0].rol_actual ? String(userRes.rows[0].rol_actual).toUpperCase() : null;

      const rolRes = await client.query(`SELECT id_rol FROM roles WHERE UPPER(nombre_rol) = $1 LIMIT 1;`, [rolUpper]);
      if (!rolRes.rows[0]) {
        throw Object.assign(new Error(`Rol no encontrado en el sistema: ${nuevoRol}`), { status: 400 });
      }
      const idRol = Number(rolRes.rows[0].id_rol);

      await client.query(`UPDATE usuario_roles SET activo = false WHERE id_usuario = $1;`, [id]);
      await client.query(
        `INSERT INTO usuario_roles (id_usuario, id_rol, fecha_asignacion, activo)
         VALUES ($1, $2, NOW(), true)
         ON CONFLICT (id_usuario, id_rol) DO UPDATE SET activo = true, fecha_asignacion = NOW();`,
        [id, idRol]
      );

      await registrarAuditoria(
        client,
        {
          idUsuarioActor: actorId,
          tabla: 'usuario_roles',
          entidad: String(id),
          accion: 'CAMBIAR_ROL',
          datosAnteriores: { id_usuario: id, rol: rolAnterior },
          detalle: { id_usuario: id, rol: rolUpper },
        },
        true
      );

      await client.query('COMMIT');
      return { message: `Rol actualizado a ${rolUpper}`, id_usuario: id, rol: rolUpper };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async suspenderCuenta(id: number, actorId?: number | null) {
    if (actorId === id) {
      throw Object.assign(new Error('No puedes desactivar tu propia cuenta'), { status: 409 });
    }
    const res = await pool.query(`UPDATE usuarios SET activo = false WHERE id_usuario = $1 RETURNING id_usuario;`, [id]);
    if (!res.rows.length) {
      throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
    }
    await registrarAuditoria(
      pool,
      {
        idUsuarioActor: actorId,
        tabla: 'usuarios',
        entidad: String(id),
        accion: 'DESACTIVAR',
        detalle: { id_usuario: id, activo: false },
      },
      false
    );
    const cuenta = await this.getCuenta(id);
    if (!cuenta) {
      throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
    }
    return { message: 'Cuenta suspendida correctamente', cuenta: { ...cuenta, activo: false } };
  }

  async activarCuenta(id: number, actorId?: number | null) {
    const res = await pool.query(`UPDATE usuarios SET activo = true WHERE id_usuario = $1 RETURNING id_usuario;`, [id]);
    if (!res.rows.length) {
      throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
    }
    await registrarAuditoria(
      pool,
      {
        idUsuarioActor: actorId,
        tabla: 'usuarios',
        entidad: String(id),
        accion: 'ACTIVAR',
        detalle: { id_usuario: id, activo: true },
      },
      false
    );
    const cuenta = await this.getCuenta(id);
    if (!cuenta) {
      throw Object.assign(new Error('La cuenta no existe o fue eliminada.'), { status: 404 });
    }
    return { message: 'Cuenta activada correctamente', cuenta: { ...cuenta, activo: true } };
  }

  async eliminarCuenta(id: number, actorId?: number | null) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN;');

      // 1. Verificar existencia
      const userRes = await client.query(
        `SELECT id_usuario, codigo_usuario, email, nombres, apellidos FROM usuarios WHERE id_usuario = $1;`,
        [id]
      );
      if (!userRes.rows.length) {
        throw Object.assign(new Error('La cuenta no existe o ya fue eliminada.'), { status: 404 });
      }

      // 2. Si es Padre/Tutor, verificar y limpiar dependencias
      const tutorRes = await client.query(`SELECT id_tutor FROM tutores WHERE id_usuario = $1;`, [id]);
      if (tutorRes.rows.length > 0) {
        const idTutor = tutorRes.rows[0].id_tutor;
        const resCheck = await client.query(
          `SELECT COUNT(*) AS total FROM reservas r
           JOIN pacientes p ON r.id_paciente = p.id_paciente
           WHERE p.id_tutor = $1;`,
          [idTutor]
        );
        const totalReservas = Number(resCheck.rows[0]?.total ?? 0);
        if (totalReservas > 0) {
          throw Object.assign(
            new Error('No es posible eliminar la cuenta permanentemente porque sus pacientes tienen citas o historial clínico registrado. Puedes suspender la cuenta para desactivar su acceso conservando la integridad clínica.'),
            { status: 409 }
          );
        }

        // Eliminar pacientes asociados (cascada actividades, perfiles, etc.) y el tutor
        await client.query(`DELETE FROM pacientes WHERE id_tutor = $1;`, [idTutor]);
        await client.query(`DELETE FROM tutores WHERE id_tutor = $1;`, [idTutor]);
      }

      // 3. Si es Terapeuta, verificar reservas y limpiar tratamientos huérfanos
      const terapeutaRes = await client.query(`SELECT id_terapeuta FROM terapeutas WHERE id_usuario = $1;`, [id]);
      if (terapeutaRes.rows.length > 0) {
        const idTerapeuta = terapeutaRes.rows[0].id_terapeuta;
        const resCheck = await client.query(`SELECT COUNT(*) AS total FROM reservas WHERE id_terapeuta = $1;`, [idTerapeuta]);
        const totalReservas = Number(resCheck.rows[0]?.total ?? 0);
        if (totalReservas > 0) {
          throw Object.assign(
            new Error('No es posible eliminar la cuenta del profesional porque tiene citas o historial clínico registrado. Puedes suspender la cuenta para desactivarla.'),
            { status: 409 }
          );
        }
        await client.query(`DELETE FROM tratamientos WHERE id_terapeuta = $1;`, [idTerapeuta]);
        await client.query(`DELETE FROM terapeutas WHERE id_terapeuta = $1;`, [idTerapeuta]);
      }

      // 4. Limpiar referencias foráneas que admiten NULL
      await client.query(`UPDATE solicitudes_acceso_familia SET id_usuario_creado = NULL WHERE id_usuario_creado = $1;`, [id]);
      await client.query(`UPDATE solicitudes_acceso_familia SET revisado_por = NULL WHERE revisado_por = $1;`, [id]);

      // 5. Eliminar usuario (cascada roles, sesiones_autenticacion, notificaciones, etc.)
      await client.query(`DELETE FROM usuarios WHERE id_usuario = $1;`, [id]);

      // 6. Registrar auditoría de eliminación dentro de la transacción usando client
      await registrarAuditoria(
        client,
        {
          idUsuarioActor: actorId,
          tabla: 'usuarios',
          entidad: String(id),
          accion: 'ELIMINAR',
          detalle: {
            id_usuario: id,
            codigo_usuario: String(userRes.rows[0].codigo_usuario),
            eliminado: true,
          },
        },
        true
      );

      await client.query('COMMIT;');
      return { message: 'Cuenta eliminada permanentemente con éxito' };
    } catch (err: any) {
      await client.query('ROLLBACK;');
      if (err.status) throw err;
      if (err.code === '23503' || err.code === '23001') {
        throw Object.assign(
          new Error('No se pudo eliminar la cuenta debido a registros asociados. Para preservar la integridad clínica, suspende la cuenta.'),
          { status: 409 }
        );
      }
      console.error('[AdminService] Error al eliminarCuenta:', err);
      throw Object.assign(new Error('Error interno al eliminar la cuenta.'), { status: 500 });
    } finally {
      client.release();
    }
  }

  async getHijosDePadre(idUsuario: number) {
    const res = await pool.query(
      `SELECT p.id_paciente, p.id_tutor, p.nombres_paciente, p.apellidos_paciente,
              p.fecha_nacimiento, p.sexo, p.avatar_nombre, p.activo, p.fecha_registro
       FROM pacientes p
       JOIN tutores t ON p.id_tutor = t.id_tutor
       WHERE t.id_usuario = $1;`,
      [idUsuario]
    );
    const items = res.rows.map(r => ({
      id_paciente: r.id_paciente,
      id_tutor: r.id_tutor,
      nombres_paciente: r.nombres_paciente,
      apellidos_paciente: r.apellidos_paciente,
      fecha_nacimiento: r.fecha_nacimiento ? new Date(r.fecha_nacimiento).toISOString().split('T')[0] : null,
      sexo: r.sexo,
      avatar_nombre: r.avatar_nombre,
      activo: r.activo,
      fecha_registro: new Date(r.fecha_registro).toISOString(),
    }));
    return { items, total: items.length };
  }

  async reactivarHijo(idPaciente: number) {
    const result = await pool.query(
      `UPDATE pacientes SET activo = true WHERE id_paciente = $1 RETURNING id_paciente;`,
      [idPaciente]
    );
    if (!result.rows[0]) {
      throw Object.assign(new Error('Paciente no encontrado.'), { status: 404 });
    }
    return { message: 'Paciente reactivado con éxito' };
  }

  async getAuditoria(params?: { limit?: number; cursor_fecha?: string; cursor_id?: number }) {
    const limit = Math.min(100, Math.max(1, Math.trunc(params?.limit ?? 100)));
    const hasCursor = Boolean(params?.cursor_fecha && params?.cursor_id !== undefined);

    const dataQuery = hasCursor
      ? pool.query(
          `SELECT a.id_auditoria, a.id_usuario_actor, a.nombre_tabla, a.nombre_entidad, a.accion, a.fecha_evento,
                  a.datos_anteriores, a.datos_nuevos,
                  u.nombres, u.apellidos, u.codigo_usuario
           FROM public.auditoria_cambios a
           LEFT JOIN public.usuarios u ON a.id_usuario_actor = u.id_usuario
           WHERE (a.fecha_evento, a.id_auditoria) < ($1::timestamptz, $2::bigint)
           ORDER BY a.fecha_evento DESC, a.id_auditoria DESC
           LIMIT $3;`,
          [params!.cursor_fecha, params!.cursor_id, limit + 1]
        )
      : pool.query(
          `SELECT a.id_auditoria, a.id_usuario_actor, a.nombre_tabla, a.nombre_entidad, a.accion, a.fecha_evento,
                  a.datos_anteriores, a.datos_nuevos,
                  u.nombres, u.apellidos, u.codigo_usuario
           FROM public.auditoria_cambios a
           LEFT JOIN public.usuarios u ON a.id_usuario_actor = u.id_usuario
           ORDER BY a.fecha_evento DESC, a.id_auditoria DESC
           LIMIT $1;`,
          [limit + 1]
        );

    const [countRes, res] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM public.auditoria_cambios;`),
      dataQuery,
    ]);

    const total = Number(countRes.rows[0]?.total ?? 0);
    const hasMore = res.rows.length > limit;
    const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
    const items = rows.map(r => ({
      id_auditoria: Number(r.id_auditoria),
      actor: r.id_usuario_actor
        ? (r.nombres ? `${r.nombres} ${r.apellidos || ''}`.trim() + (r.codigo_usuario ? ` (${r.codigo_usuario})` : '') : `Usuario #${r.id_usuario_actor}`)
        : 'Sistema',
      nombre_tabla: r.nombre_tabla,
      nombre_entidad: r.nombre_entidad || '1',
      accion: r.accion,
      fecha_evento: new Date(r.fecha_evento).toISOString(),
      cambios_seguros: projectSafeAuditChanges(r.nombre_tabla, r.datos_anteriores, r.datos_nuevos),
    }));
    const lastItem = items[items.length - 1];
    const nextCursor = hasMore && lastItem
      ? { cursor_fecha: lastItem.fecha_evento, cursor_id: lastItem.id_auditoria }
      : null;

    return { items, total, hasMore, nextCursor };
  }
}

export const adminService = new AdminService();
