import * as argon2 from '@node-rs/argon2';
import QRCode from 'qrcode';
import { pool } from '../../../core/database.js';
import { settings, isDevelopmentAuthBypassActive } from '../../../core/config.js';
import { createSessionToken, hashSessionToken } from '../../../core/security/session-token.js';
import { generateTotpSecret, verifyTotpCode, generateTotpUri } from '../../../core/security/totp.js';
import type { LoginDTO } from '../dtos/auth.dto.js';

const sessionLifetimeMs = settings.SESSION_TTL_HOURS * 60 * 60 * 1000;

async function persistSession(queryable: { query: (query: string, values?: unknown[]) => Promise<unknown> }, userId: number) {
  const { token, tokenHash } = createSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + sessionLifetimeMs);
  await queryable.query(
    `INSERT INTO sesiones_autenticacion
       (id_usuario, token_hash, fecha_emision, fecha_expiracion, ultima_actividad, mfa_verificado, revocado)
     VALUES ($1, $2, NOW(), $3, NOW(), false, false);`,
    [userId, tokenHash, expiresAt],
  );
  return token;
}

export class AuthService {
  async changePassword(userId: number, currentPassword: string, newPassword: string, sessionToken?: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `SELECT password_hash FROM usuarios WHERE id_usuario = $1 AND activo = true FOR UPDATE;`,
        [userId],
      );
      const passwordHash = result.rows[0]?.password_hash;
      let passwordMatches = false;
      if (passwordHash) {
        try { passwordMatches = await argon2.verify(passwordHash, currentPassword); } catch { /* fall through to generic rejection */ }
      }
      if (!passwordMatches) {
        const err = new Error('La contraseña actual no es correcta.');
        (err as any).status = 401;
        throw err;
      }
      if (await argon2.verify(passwordHash, newPassword)) {
        const err = new Error('La nueva contraseña debe ser diferente de la actual.');
        (err as any).status = 400;
        throw err;
      }

      const newHash = await argon2.hash(newPassword);
      await client.query(
        `UPDATE usuarios
         SET password_hash = $1, password_change_required = false, intentos_fallidos = 0, bloqueado_hasta = NULL
         WHERE id_usuario = $2;`,
        [newHash, userId],
      );
      const currentTokenHash = sessionToken ? hashSessionToken(sessionToken) : null;
      await client.query(
        `UPDATE sesiones_autenticacion
         SET revocado = true, fecha_cierre = NOW(), ultima_actividad = NOW()
         WHERE id_usuario = $1 AND revocado = false AND ($2::text IS NULL OR token_hash <> $2);`,
        [userId, currentTokenHash],
      );
      await client.query('COMMIT');
      return { success: true, message: 'Contraseña actualizada. Se cerraron las demás sesiones activas.' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async login(dto: LoginDTO) {
    const rawId = (dto.codigo_usuario || dto.email || '').trim();
    if (!rawId) {
      const err = new Error('Código de usuario o correo electrónico es requerido.');
      (err as any).status = 400;
      throw err;
    }

    try {
      const query = `
        SELECT u.id_usuario, u.codigo_usuario, u.email, u.password_hash,
               u.nombres, u.apellidos, u.activo, u.password_change_required,
               u.intentos_fallidos, u.bloqueado_hasta, u.totp_activado,
               u.intentos_mfa_fallidos, u.mfa_bloqueado_hasta,
               r.nombre_rol
        FROM usuarios u
        LEFT JOIN usuario_roles ur ON u.id_usuario = ur.id_usuario AND ur.activo = true
        LEFT JOIN roles r ON ur.id_rol = r.id_rol
        WHERE (UPPER(u.codigo_usuario) = UPPER($1) OR LOWER(u.email) = LOWER($1));
      `;
      const result = await pool.query(query, [rawId]);
      if (result.rows.length === 0) {
        const err = new Error('Credenciales inválidas.');
        (err as any).status = 401;
        throw err;
      }

      const firstRow = result.rows[0];
      if (!firstRow.activo) {
        // Solo quien acredita la contraseña correcta conoce el estado de la cuenta; el resto recibe la respuesta uniforme.
        let ownerProven = false;
        try {
          ownerProven = Boolean(firstRow.password_hash && await argon2.verify(firstRow.password_hash, dto.password));
        } catch { /* se trata como credencial inválida */ }
        const err = new Error(ownerProven ? 'Cuenta inactiva. Comuníquese con el administrador.' : 'Credenciales inválidas.');
        (err as any).status = ownerProven ? 403 : 401;
        throw err;
      }

      const now = new Date();
      if (firstRow.bloqueado_hasta && new Date(firstRow.bloqueado_hasta) > now) {
        const diffMs = new Date(firstRow.bloqueado_hasta).getTime() - now.getTime();
        const diffMinutes = Math.max(1, Math.ceil(diffMs / 60000));
        const err = new Error(`Demasiados intentos fallidos. Tu cuenta está temporalmente bloqueada por seguridad. Inténtalo de nuevo en ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}.`);
        (err as any).status = 429;
        throw err;
      }

      let passwordMatches = false;
      if (firstRow.password_hash) {
        try {
          passwordMatches = await argon2.verify(firstRow.password_hash, dto.password);
        } catch (verifErr) {
          console.warn('[AuthService] No se pudo verificar el hash de contraseña:', verifErr);
        }
      }

      // Local development convenience only. Requires explicit gate (loopback DB + _dev/_test/_e2e).
      const isSupport = result.rows.some((row) => row.nombre_rol === 'SOPORTE_TECNICO');
      if (!passwordMatches && !isSupport && isDevelopmentAuthBypassActive()) {
        if (dto.password === '12345' || dto.password === 'admin123') passwordMatches = true;
      }
      if (!passwordMatches) {
        const updated = await pool.query(`UPDATE usuarios SET intentos_fallidos = intentos_fallidos + 1,
          bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= $2 THEN NOW() + ($3 * interval '1 minute') ELSE bloqueado_hasta END
          WHERE id_usuario = $1 RETURNING intentos_fallidos;`,
          [firstRow.id_usuario, settings.AUTH_MAX_FAILED_ATTEMPTS, settings.AUTH_LOCKOUT_MINUTES]);
        const locked = Number(updated.rows[0].intentos_fallidos) >= settings.AUTH_MAX_FAILED_ATTEMPTS;
        const err = new Error(locked ? 'Demasiados intentos fallidos. Inténtalo de nuevo más tarde.' : 'Credenciales inválidas.');
        (err as any).status = locked ? 429 : 401;
        throw err;
      }

      if (firstRow.intentos_fallidos > 0 || firstRow.bloqueado_hasta) {
        await pool.query(
          `UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_usuario = $1;`,
          [firstRow.id_usuario]
        );
      }

      const roles: string[] = Array.from(new Set(
        result.rows
          .map((row: any) => row.nombre_rol)
          .filter((role: any): role is string => role === 'ADMIN' || role === 'TERAPEUTA' || role === 'PADRE' || role === 'SOPORTE_TECNICO'),
      ));

      if (roles.length === 0) {
        const err = new Error('La cuenta no tiene un rol activo asignado. Comuníquese con el administrador.');
        (err as any).status = 403;
        throw err;
      }

      let primaryRole: 'ADMIN' | 'TERAPEUTA' | 'PADRE' | 'SOPORTE_TECNICO' = 'PADRE';
      if (roles.includes('SOPORTE_TECNICO')) primaryRole = 'SOPORTE_TECNICO';
      else if (roles.includes('ADMIN')) primaryRole = 'ADMIN';
      else if (roles.includes('TERAPEUTA')) primaryRole = 'TERAPEUTA';
      else primaryRole = 'PADRE';

      const user = {
        id_usuario: Number(firstRow.id_usuario),
        codigo_usuario: firstRow.codigo_usuario,
        email: firstRow.email,
        nombres: firstRow.nombres,
        apellidos: firstRow.apellidos,
        rol: primaryRole,
        roles,
        activo: Boolean(firstRow.activo),
        password_change_required: Boolean(firstRow.password_change_required),
        totp_activado: Boolean(firstRow.totp_activado),
      };

      if (firstRow.totp_activado) {
        const { token, tokenHash } = createSessionToken();
        const ticketExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
        const client = await pool.connect();
        try {
          await client.query('BEGIN;');
          const lockRes = await client.query(
            `SELECT mfa_bloqueado_hasta, NOW() AS db_now FROM usuarios WHERE id_usuario = $1 FOR UPDATE;`,
            [user.id_usuario],
          );
          const lockedUntilRaw = lockRes.rows[0]?.mfa_bloqueado_hasta;
          const dbNow = lockRes.rows[0]?.db_now ? new Date(lockRes.rows[0].db_now) : new Date();
          const mfaLockUntil = lockedUntilRaw ? new Date(lockedUntilRaw) : null;

          if (mfaLockUntil && mfaLockUntil > dbNow) {
            await client.query('ROLLBACK;');
            const diffMs = mfaLockUntil.getTime() - dbNow.getTime();
            const diffMinutes = Math.max(1, Math.ceil(diffMs / 60000));
            const err = new Error(
              `Demasiados intentos fallidos de verificación en dos pasos. Tu cuenta está temporalmente bloqueada por seguridad. Inténtalo de nuevo en ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}.`,
            );
            (err as any).status = 429;
            throw err;
          }

          if (mfaLockUntil && mfaLockUntil <= dbNow) {
            await client.query(
              `UPDATE usuarios
               SET intentos_mfa_fallidos = 0, mfa_bloqueado_hasta = NULL
               WHERE id_usuario = $1;`,
              [user.id_usuario],
            );
            await client.query(
              `UPDATE sesiones_autenticacion
               SET revocado = true
               WHERE id_usuario = $1 AND mfa_verificado = false AND revocado = false;`,
              [user.id_usuario],
            );
          }

          // Generar un ticket provisional de desafío (validez de 5 minutos, mfa_verificado = false)
          await client.query(
            `INSERT INTO sesiones_autenticacion
               (id_usuario, token_hash, fecha_emision, fecha_expiracion, ultima_actividad, mfa_verificado, revocado)
             VALUES ($1, $2, NOW(), $3, NOW(), false, false);`,
            [user.id_usuario, tokenHash, ticketExpiresAt],
          );
          await client.query('COMMIT;');
        } catch (txErr) {
          await client.query('ROLLBACK;').catch(() => undefined);
          throw txErr;
        } finally {
          client.release();
        }
        return {
          requires_2fa: true,
          mfa_ticket: token,
          user,
          usuario: user,
          message: 'Se requiere código de verificación en dos pasos (2FA)',
        };
      }

      // The client receives a random opaque credential; only its SHA-256 hash is stored.
      const token = await persistSession(pool, user.id_usuario);
      return { token, user, usuario: user, message: 'Inicio de sesión exitoso' };
    } catch (err: any) {
      if (err.status) throw err;
      console.error('[AuthService] Error de conexión a PostgreSQL:', err);

      // Account identity and roles must come from persistence, including during outages.
      throw err;
    }
  }

  async verify2faLogin(mfaTicket: string, code: string) {
    const tokenHash = hashSessionToken(mfaTicket);
    const sessionRes = await pool.query(
      `SELECT s.id_sesion_auth, s.id_usuario, s.fecha_expiracion, s.mfa_verificado, s.revocado,
              u.codigo_usuario, u.email, u.nombres, u.apellidos, u.activo, u.password_change_required,
              u.intentos_fallidos, u.bloqueado_hasta, u.totp_secret, u.totp_activado,
              u.intentos_mfa_fallidos, u.mfa_bloqueado_hasta,
              r.nombre_rol
       FROM sesiones_autenticacion s
       JOIN usuarios u ON u.id_usuario = s.id_usuario
       LEFT JOIN usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = true
       LEFT JOIN roles r ON ur.id_rol = r.id_rol
       WHERE s.token_hash = $1
         AND s.revocado = false
         AND s.mfa_verificado = false
         AND s.fecha_expiracion > NOW()
         AND u.activo = true;`,
      [tokenHash],
    );

    if (sessionRes.rows.length === 0) {
      const err = new Error('Desafío de verificación expirado o inválido. Por favor inicia sesión nuevamente.');
      (err as any).status = 401;
      throw err;
    }

    const row = sessionRes.rows[0];
    const now = new Date();
    if (row.bloqueado_hasta && new Date(row.bloqueado_hasta) > now) {
      const diffMs = new Date(row.bloqueado_hasta).getTime() - now.getTime();
      const diffMinutes = Math.max(1, Math.ceil(diffMs / 60000));
      const err = new Error(`Demasiados intentos fallidos. Tu cuenta está temporalmente bloqueada por seguridad. Inténtalo de nuevo en ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}.`);
      (err as any).status = 429;
      throw err;
    }

    if (row.mfa_bloqueado_hasta && new Date(row.mfa_bloqueado_hasta) > now) {
      const diffMs = new Date(row.mfa_bloqueado_hasta).getTime() - now.getTime();
      const diffMinutes = Math.max(1, Math.ceil(diffMs / 60000));
      const err = new Error(
        `Demasiados intentos fallidos de verificación en dos pasos. Tu cuenta está temporalmente bloqueada por seguridad. Inténtalo de nuevo en ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}.`,
      );
      (err as any).status = 429;
      throw err;
    }

    if (!row.totp_secret || !row.totp_activado) {
      const err = new Error('La cuenta no tiene configurado el segundo factor.');
      (err as any).status = 400;
      throw err;
    }

    const valid = verifyTotpCode(row.totp_secret, code, 1);
    if (!valid) {
      const updated = await pool.query(`UPDATE sesiones_autenticacion SET intentos_mfa = intentos_mfa + 1,
        revocado = CASE WHEN intentos_mfa + 1 >= 5 THEN true ELSE revocado END
        WHERE token_hash = $1 AND revocado = false AND mfa_verificado = false RETURNING revocado;`, [tokenHash]);
      if (!updated.rowCount) {
        const err = new Error('Desafío de verificación expirado o inválido. Por favor inicia sesión nuevamente.');
        (err as any).status = 401;
        throw err;
      }
      const accountUpdated = await pool.query(
        `UPDATE usuarios
         SET intentos_mfa_fallidos = CASE
               WHEN mfa_bloqueado_hasta IS NOT NULL AND mfa_bloqueado_hasta > NOW() THEN intentos_mfa_fallidos
               ELSE intentos_mfa_fallidos + 1
             END,
             mfa_bloqueado_hasta = CASE
               WHEN mfa_bloqueado_hasta IS NOT NULL AND mfa_bloqueado_hasta > NOW() THEN mfa_bloqueado_hasta
               WHEN intentos_mfa_fallidos + 1 >= 5 THEN NOW() + ($2 * interval '1 minute')
               ELSE mfa_bloqueado_hasta
             END
         WHERE id_usuario = $1
         RETURNING intentos_mfa_fallidos, (mfa_bloqueado_hasta IS NOT NULL AND mfa_bloqueado_hasta > NOW()) AS mfa_locked;`,
        [row.id_usuario, settings.AUTH_LOCKOUT_MINUTES],
      );
      const accountLocked = Boolean(accountUpdated.rows[0]?.mfa_locked) || Number(accountUpdated.rows[0]?.intentos_mfa_fallidos ?? 0) >= 5;
      if (accountLocked) {
        await pool.query(
          `UPDATE sesiones_autenticacion
           SET revocado = true
           WHERE id_usuario = $1 AND mfa_verificado = false AND revocado = false;`,
          [row.id_usuario],
        );
        const err = new Error('Demasiados intentos fallidos de verificación en dos pasos. Tu cuenta está temporalmente bloqueada por seguridad. Inténtalo de nuevo más tarde.');
        (err as any).status = 429;
        throw err;
      }
      const err = new Error(updated.rows[0]?.revocado ? 'Demasiados intentos. Inicia sesión nuevamente.' : 'Código 2FA incorrecto o expirado.');
      (err as any).status = updated.rows[0]?.revocado ? 429 : 401;
      throw err;
    }

    // Éxito: extender la expiración a la duración normal configurada y marcar MFA verificado
    const fullExpiresAt = new Date(Date.now() + sessionLifetimeMs);
    const verified = await pool.query(
      `UPDATE sesiones_autenticacion
       SET mfa_verificado = true, fecha_expiracion = $1, ultima_actividad = NOW()
       WHERE token_hash = $2 AND revocado = false AND mfa_verificado = false AND fecha_expiracion > NOW() RETURNING id_sesion_auth;`,
      [fullExpiresAt, tokenHash],
    );

    if (!verified.rowCount) throw Object.assign(new Error('Desafío de verificación expirado o inválido.'), { status: 401 });

    if (row.intentos_fallidos > 0 || row.bloqueado_hasta || row.intentos_mfa_fallidos > 0 || row.mfa_bloqueado_hasta) {
      await pool.query(
        `UPDATE usuarios
         SET intentos_fallidos = 0, bloqueado_hasta = NULL,
             intentos_mfa_fallidos = 0, mfa_bloqueado_hasta = NULL
         WHERE id_usuario = $1;`,
        [row.id_usuario],
      );
    }

    const roles: string[] = Array.from(new Set(
      sessionRes.rows
        .map((r: any) => r.nombre_rol)
        .filter((role: any): role is string => role === 'ADMIN' || role === 'TERAPEUTA' || role === 'PADRE' || role === 'SOPORTE_TECNICO'),
    ));

    let primaryRole: 'ADMIN' | 'TERAPEUTA' | 'PADRE' | 'SOPORTE_TECNICO' = 'PADRE';
    if (roles.includes('SOPORTE_TECNICO')) primaryRole = 'SOPORTE_TECNICO';
    else if (roles.includes('ADMIN')) primaryRole = 'ADMIN';
    else if (roles.includes('TERAPEUTA')) primaryRole = 'TERAPEUTA';

    const user = {
      id_usuario: Number(row.id_usuario),
      codigo_usuario: row.codigo_usuario,
      email: row.email,
      nombres: row.nombres,
      apellidos: row.apellidos,
      rol: primaryRole,
      roles,
      activo: Boolean(row.activo),
      password_change_required: Boolean(row.password_change_required),
      totp_activado: true,
    };

    return { token: mfaTicket, user, usuario: user, message: 'Inicio de sesión exitoso' };
  }

  async setup2fa(userId: number, codigoUsuario: string, password: string, currentCode?: string) {
    const result = await pool.query(`SELECT password_hash, totp_activado, totp_secret FROM usuarios WHERE id_usuario = $1 AND activo = true;`, [userId]);
    const user = result.rows[0];
    let matches = false;
    try { matches = Boolean(user?.password_hash && password && await argon2.verify(user.password_hash, password)); } catch { /* reject */ }
    if (!matches || (user.totp_activado && (!currentCode || !user.totp_secret || !verifyTotpCode(user.totp_secret, currentCode, 1)))) {
      throw Object.assign(new Error('La contraseña actual y, si corresponde, el código 2FA vigente son obligatorios.'), { status: 403 });
    }
    const secret = generateTotpSecret(20);
    await pool.query(`UPDATE usuarios SET totp_temp_secret = $1 WHERE id_usuario = $2;`, [secret, userId]);

    const uri = generateTotpUri(`ASHAKids (${codigoUsuario})`, 'ASHAKids', secret);
    const qrCode = await QRCode.toDataURL(uri, {
      width: 256,
      margin: 2,
      color: { dark: '#1C1135', light: '#FFFFFF' },
    });

    const manualCode = secret.match(/.{1,4}/g)?.join(' ') || secret;
    return {
      qr_code: qrCode,
      secret,
      manual_code: manualCode,
      uri,
    };
  }

  async confirm2faSetup(userId: number, code: string, sessionToken?: string) {
    const res = await pool.query(`SELECT totp_temp_secret FROM usuarios WHERE id_usuario = $1;`, [userId]);
    const tempSecret = res.rows[0]?.totp_temp_secret;
    if (!tempSecret) {
      const err = new Error('No se ha iniciado un proceso de configuración 2FA.');
      (err as any).status = 400;
      throw err;
    }

    const isValid = verifyTotpCode(tempSecret, code, 1);
    if (!isValid) {
      const err = new Error('Código incorrecto. Verifica el reloj de tu dispositivo e ingresa el código actual de 6 dígitos.');
      (err as any).status = 400;
      throw err;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const changed = await client.query(`UPDATE usuarios SET totp_secret = totp_temp_secret, totp_activado = true, totp_temp_secret = NULL
        WHERE id_usuario = $1 AND totp_temp_secret = $2 RETURNING id_usuario;`, [userId, tempSecret]);
      if (!changed.rowCount) throw Object.assign(new Error('La configuración cambió. Inicia el proceso nuevamente.'), { status: 400 });
      const tokenHash = sessionToken ? hashSessionToken(sessionToken) : null;
      await client.query(`UPDATE sesiones_autenticacion SET revocado = true, fecha_cierre = NOW()
        WHERE id_usuario = $1 AND revocado = false AND ($2::text IS NULL OR token_hash <> $2);`, [userId, tokenHash]);
      await client.query(`UPDATE sesiones_autenticacion SET mfa_verificado = true WHERE id_usuario = $1 AND token_hash = $2 AND revocado = false;`, [userId, tokenHash]);
      await client.query('COMMIT');
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }

    return { message: 'Autenticación en dos pasos (2FA) activada correctamente.', totp_activado: true };
  }

  async disable2fa(userId: number, password?: string, code?: string) {
    const userRes = await pool.query(
      `SELECT password_hash, totp_secret, totp_activado FROM usuarios WHERE id_usuario = $1;`,
      [userId],
    );
    if (userRes.rows.length === 0) {
      const err = new Error('Usuario no encontrado.');
      (err as any).status = 404;
      throw err;
    }

    const u = userRes.rows[0];
    let authorized = false;

    if (code && u.totp_secret) {
      authorized = verifyTotpCode(u.totp_secret, code, 1);
    }
    if (!authorized && password && u.password_hash) {
      try {
        authorized = await argon2.verify(u.password_hash, password);
      } catch {
        // Continuar
      }
    }

    if (!authorized) {
      const err = new Error('Debes ingresar tu contraseña actual o tu código 2FA para desactivar la autenticación en dos pasos.');
      (err as any).status = 401;
      throw err;
    }

    await pool.query(
      `UPDATE usuarios
       SET totp_secret = NULL, totp_activado = false, totp_temp_secret = NULL
       WHERE id_usuario = $1;`,
      [userId],
    );

    return { message: 'Autenticación en dos pasos desactivada correctamente.', totp_activado: false };
  }

  async get2faStatus(userId: number) {
    const res = await pool.query(`SELECT totp_activado FROM usuarios WHERE id_usuario = $1;`, [userId]);
    return { totp_activado: Boolean(res.rows[0]?.totp_activado) };
  }

  async revokeSession(token?: string): Promise<void> {
    if (!token) return;
    await pool.query(
      `UPDATE sesiones_autenticacion
       SET revocado = true, fecha_cierre = NOW(), ultima_actividad = NOW()
       WHERE token_hash = $1 AND revocado = false;`,
      [hashSessionToken(token)],
    );
  }

  async getCurrentUser(user: any) {
    return user;
  }
}

export const authService = new AuthService();
