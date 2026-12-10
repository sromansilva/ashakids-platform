import type { CookieOptions, Request, Response, NextFunction } from 'express';
import * as argon2 from '@node-rs/argon2';
import {
  loginSchema,
  forgotPasswordSchema,
  login2faSchema,
  verify2faSetupSchema,
  disable2faSchema,
} from '../dtos/auth.dto.js';
import { authService } from '../services/auth.service.js';
import { settings } from '../../../core/config.js';
import { getSessionToken } from '../../../core/middleware/auth.middleware.js';
import { GmailService } from '../../../infrastructure/mailer/gmail.service.js';
import { pool } from '../../../core/database.js';
import {
  createResetToken,
  verifySignedResetToken,
  verifyResetTokenFingerprint,
} from '../../../core/security/password-reset-token.js';

function setSessionCookie(res: Response, token: string, remember = false): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: settings.ENVIRONMENT === 'production',
    sameSite: 'lax',
    path: '/',
  };
  if (remember) {
    options.maxAge = settings.SESSION_TTL_HOURS * 60 * 60 * 1000;
  }
  res.cookie(settings.SESSION_COOKIE_NAME, token, options);
}

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = loginSchema.parse(req.body);
      const result = await authService.login(dto);
      if ('requires_2fa' in result && result.requires_2fa) {
        res.json({
          requires_2fa: true,
          mfa_ticket: result.mfa_ticket,
          message: result.message,
          user: result.user,
        });
        return;
      }
      setSessionCookie(res, (result as { token: string }).token, dto.remember);
      res.json({ message: 'Inicio de sesión exitoso', user: result.user });
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
      const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
      if (!currentPassword || newPassword.length < 12 || newPassword.length > 128) {
        res.status(400).json({ error: 'Ingresa tu contraseña actual y una nueva de 12 a 128 caracteres.' });
        return;
      }
      const result = await authService.changePassword(
        req.user.id_usuario,
        currentPassword,
        newPassword,
        getSessionToken(req),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async verify2faLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = login2faSchema.parse(req.body);
      const result = await authService.verify2faLogin(dto.mfa_ticket, dto.code);
      setSessionCookie(res, result.token, dto.remember);
      res.json({ message: 'Inicio de sesión exitoso', user: result.user });
    } catch (err) {
      next(err);
    }
  }

  async get2faStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      const result = await authService.get2faStatus(req.user.id_usuario);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async setup2fa(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      const result = await authService.setup2fa(
        req.user.id_usuario,
        req.user.codigo_usuario || `USR${req.user.id_usuario}`,
        typeof req.body?.password === 'string' ? req.body.password : '',
        typeof req.body?.current_code === 'string' ? req.body.current_code : undefined
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async confirm2faSetup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      const dto = verify2faSetupSchema.parse(req.body);
      const result = await authService.confirm2faSetup(req.user.id_usuario, dto.code, getSessionToken(req));
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async disable2fa(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autenticado' });
        return;
      }
      const dto = disable2faSchema.parse(req.body);
      const result = await authService.disable2fa(req.user.id_usuario, dto.password, dto.code);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }
    res.json(req.user);
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.revokeSession(getSessionToken(req));
      res.clearCookie(settings.SESSION_COOKIE_NAME, { path: '/' });
      res.json({ message: 'Sesión cerrada correctamente' });
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = forgotPasswordSchema.parse(req.body);
      let recipient = (dto.email || '').trim();
      let userFound: { id_usuario: number; codigo_usuario: string; email: string; password_hash: string } | null = null;

      if (recipient) {
        try {
          const userRes = await pool.query(
            `SELECT id_usuario, codigo_usuario, email, password_hash FROM usuarios WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
            [recipient]
          );
          if (userRes.rows.length > 0 && userRes.rows[0]) {
            userFound = userRes.rows[0] as { id_usuario: number; codigo_usuario: string; email: string; password_hash: string };
          }
        } catch (dbErr) {
          console.warn('[AuthController] Error buscando usuario por email:', dbErr);
        }
      } else if (dto.codigo_usuario) {
        try {
          const userRes = await pool.query(
            `SELECT id_usuario, codigo_usuario, email, password_hash FROM usuarios WHERE UPPER(codigo_usuario) = UPPER($1) LIMIT 1;`,
            [dto.codigo_usuario.trim()]
          );
          if (userRes.rows.length > 0 && userRes.rows[0]) {
            const row = userRes.rows[0] as { id_usuario: number; codigo_usuario: string; email: string; password_hash: string };
            userFound = row;
            recipient = row.email;
          }
        } catch (dbErr) {
          console.warn('[AuthController] Error buscando usuario por codigo_usuario:', dbErr);
        }
      }

      if (recipient && userFound) {
        let targetEmail = recipient;
        if (targetEmail.endsWith('@ashakids.test') && settings.GMAIL_SENDER_EMAIL) {
          targetEmail = settings.GMAIL_SENDER_EMAIL;
        }

        const origin = (settings.PUBLIC_ORIGIN || 'https://ashakids.life').replace(/\/+$/, '');
        let resetUrl = `${origin}/crear-contrasena`;

        if (userFound) {
          const token = createResetToken(userFound.id_usuario, userFound.codigo_usuario, userFound.password_hash);
          resetUrl = `${origin}/crear-contrasena?token=${token}`;
        }

        const mailRes = await GmailService.sendPasswordResetEmail({
          to: targetEmail,
          resetUrl,
        }).catch((e) => {
          console.warn('[AuthController] Error enviando correo de reseteo:', e);
          return null;
        });
        void mailRes;
      }

      res.json({ message: 'Si la cuenta está registrada, recibirás instrucciones de recuperación.' });
    } catch (err) {
      next(err);
    }
  }

  async createPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const token = typeof body.token === 'string' ? body.token.trim() : '';
      const newPassword =
        typeof body.new_password === 'string'
          ? body.new_password
          : typeof body.nueva_password === 'string'
            ? body.nueva_password
            : typeof body.password === 'string'
              ? body.password
              : '';

      if (!token) {
        res.status(400).json({ error: 'Token de recuperación no proporcionado.' });
        return;
      }
      if (newPassword.length < 12 || newPassword.length > 128) {
        res.status(400).json({ error: 'La nueva contraseña debe tener entre 12 y 128 caracteres.' });
        return;
      }

      const invalidTokenMessage = 'El enlace de recuperación no es válido o ha expirado.';
      const signedResult = verifySignedResetToken(token);
      if (!signedResult.valid || !signedResult.payload) {
        res.status(400).json({ error: invalidTokenMessage });
        return;
      }

      const client = await pool.connect();
      let inTransaction = false;
      try {
        await client.query('BEGIN');
        inTransaction = true;

        const userRes = await client.query(
          `SELECT id_usuario, codigo_usuario, email, password_hash, activo
           FROM usuarios
           WHERE id_usuario = $1
           FOR UPDATE;`,
          [signedResult.payload.id_usuario]
        );
        if (userRes.rows.length === 0) {
          await client.query('ROLLBACK');
          inTransaction = false;
          res.status(400).json({ error: invalidTokenMessage });
          return;
        }

        const user = userRes.rows[0];
        if (
          user.codigo_usuario !== signedResult.payload.codigo_usuario ||
          !verifyResetTokenFingerprint(signedResult.payload, user.password_hash)
        ) {
          await client.query('ROLLBACK');
          inTransaction = false;
          res.status(400).json({ error: invalidTokenMessage });
          return;
        }

        // Hash new password with Argon2
        const newHash = await argon2.hash(newPassword, {
          timeCost: 3,
          memoryCost: 65536,
          parallelism: 4,
        });

        await client.query(
          `UPDATE usuarios
           SET password_hash = $1, password_change_required = false, intentos_fallidos = 0, bloqueado_hasta = NULL
           WHERE id_usuario = $2;`,
          [newHash, user.id_usuario]
        );

        await client.query(
          `UPDATE sesiones_autenticacion
           SET revocado = true, fecha_cierre = NOW()
           WHERE id_usuario = $1 AND revocado = false;`,
          [user.id_usuario]
        );

        await client.query('COMMIT');
        inTransaction = false;

        res.json({
          message: '¡Contraseña actualizada con éxito! Ya puedes iniciar sesión.',
          codigo_usuario: user.codigo_usuario,
        });
      } catch (txErr) {
        if (inTransaction) {
          try {
            await client.query('ROLLBACK');
          } catch {
            // Preserve original transaction error
          }
        }
        throw txErr;
      } finally {
        client.release();
      }
    } catch (err) {
      next(err);
    }
  }

  async resendActivation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawInput = (req.body.codigo_usuario || req.body.email || '').trim();
      if (!rawInput) {
        res.status(400).json({ error: 'Ingresa tu código de usuario o correo.' });
        return;
      }

      const userRes = await pool.query(
        `SELECT id_usuario, codigo_usuario, email, password_hash, nombres, apellidos FROM usuarios
         WHERE (UPPER(codigo_usuario) = UPPER($1) OR LOWER(email) = LOWER($1))
           AND activo = true AND password_change_required = true
         LIMIT 1;`,
        [rawInput]
      );

      if (userRes.rows.length > 0) {
        const user = userRes.rows[0];
        let targetEmail = user.email;
        if (targetEmail.endsWith('@ashakids.test') && settings.GMAIL_SENDER_EMAIL) {
          targetEmail = settings.GMAIL_SENDER_EMAIL;
        }
        const token = createResetToken(user.id_usuario, user.codigo_usuario, user.password_hash);
        const origin = (settings.PUBLIC_ORIGIN || 'https://ashakids.life').replace(/\/+$/, '');
        const activationUrl = `${origin}/crear-contrasena?token=${encodeURIComponent(token)}`;
        void GmailService.sendAccountActivationEmail({
          to: targetEmail,
          name: `${user.nombres} ${user.apellidos || ''}`.trim(),
          role: 'Familia o terapeuta',
          code: user.codigo_usuario,
          activationUrl,
        }).catch((e) => console.warn('[AuthController] Error reenviando enlace:', e));
      }

      res.json({
        message: 'Si la cuenta está pendiente de activación, enviaremos un enlace a tu correo.',
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
